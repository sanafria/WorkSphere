/**
 * Timetable Import & Export Service
 * Supports:
 * - Importing timetables from Excel (.xlsx, .xls, .csv), PDF (.pdf), and Word (.docx, Word HTML/XML .doc)
 * - Auto-detecting both Row-List tables and Weekly Matrix grids (Days x Periods)
 * - Exporting filtered/full timetables to PDF (pdfkit), Excel (.xlsx), and Word (.doc)
 */

const zlib = require('zlib');
const path = require('path');
const XLSX = require('xlsx');
const PDFDocument = require('pdfkit');
const db = require('../config/db');
const timetableService = require('./timetable.service');
const { normalizeAcademicYear, parseSemesterValue } = require('../utils/academicYear');
const { matchFacultyList } = require('../utils/facultyMatcher');

/**
 * Pure-Node fallback PDF text extractor for FlateDecode / uncompressed PDF text operators
 * Used automatically when the optional `pdf-parse` dependency is not installed.
 */
function extractPdfTextFallback(buffer) {
  const chunks = [];
  const raw = buffer.toString('latin1');
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let m;
  const decodeOps = (str) => {
    const tokens = [];
    const litRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
    let tm;
    while ((tm = litRegex.exec(str)) !== null) {
      const cleaned = tm[1]
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, '\r')
        .replace(/\\t/g, '\t')
        .replace(/\\([()\\])/g, '$1');
      if (cleaned.trim()) tokens.push(cleaned);
    }
    return tokens.join(' ');
  };

  while ((m = streamRegex.exec(raw)) !== null) {
    const streamBuf = Buffer.from(m[1], 'latin1');
    let textStream = '';
    try {
      textStream = zlib.inflateSync(streamBuf).toString('latin1');
    } catch (_) {
      try {
        textStream = zlib.inflateRawSync(streamBuf).toString('latin1');
      } catch (__) {
        textStream = m[1];
      }
    }
    if (textStream.includes('Tj') || textStream.includes('TJ')) {
      const extracted = decodeOps(textStream);
      if (extracted) chunks.push(extracted);
    }
  }
  return chunks.join('\n');
}

async function extractPdfText(buffer) {
  try {
    const pdfParse = require('pdf-parse');
    const pdfData = await pdfParse(buffer);
    if (pdfData && pdfData.text && pdfData.text.trim()) {
      return pdfData.text;
    }
  } catch (err) {
    // Fallback to pure-Node FlateDecode stream parser if pdf-parse is missing
  }
  return extractPdfTextFallback(buffer);
}

const DAY_ALIASES = {
  mon: 'Monday', monday: 'Monday',
  tue: 'Tuesday', tues: 'Tuesday', tuesday: 'Tuesday',
  wed: 'Wednesday', weds: 'Wednesday', wednesday: 'Wednesday',
  thu: 'Thursday', thur: 'Thursday', thurs: 'Thursday', thursday: 'Thursday',
  fri: 'Friday', friday: 'Friday',
  sat: 'Saturday', saturday: 'Saturday'
};

const STANDARD_PERIOD_WINDOWS = [
  { start: '08:00', end: '09:00', slot: '08:00 - 09:00' },
  { start: '09:00', end: '10:00', slot: '09:00 - 10:00' },
  { start: '10:30', end: '11:30', slot: '10:30 - 11:30' },
  { start: '11:30', end: '12:30', slot: '11:30 - 12:30' },
  { start: '12:30', end: '13:30', slot: '12:30 - 13:30' },
  { start: '14:30', end: '15:30', slot: '14:30 - 15:30' },
  { start: '15:30', end: '16:30', slot: '15:30 - 16:30' },
  { start: '16:30', end: '17:00', slot: '16:30 - 17:00' }
];

function normalizeDay(raw) {
  if (!raw) return null;
  const cleaned = String(raw).trim().toLowerCase().replace(/[^a-z]/g, '');
  return DAY_ALIASES[cleaned] || null;
}

function to24HrTime(hourStr, minStr, ampmHint = '') {
  let h = parseInt(hourStr, 10);
  const m = (minStr || '00').padStart(2, '0');
  if (Number.isNaN(h)) return null;
  const hint = (ampmHint || '').toLowerCase();
  if (hint.includes('p') && h < 12) h += 12;
  else if (!hint.includes('a') && h >= 1 && h <= 6) h += 12; // College afternoon classes 1:30 - 5:00 -> 13:30 - 17:00
  return `${String(h).padStart(2, '0')}:${m}`;
}

function parseTimeRange(raw) {
  if (!raw) return null;
  const str = String(raw).replace(/\s+/g, ' ').trim();
  const m = str.match(/(\d{1,2})[:.](\d{2})\s*(am|pm)?\s*(?:-|to|–|—)\s*(\d{1,2})[:.](\d{2})\s*(am|pm)?/i);
  if (!m) return null;
  const endHint = m[6] || m[3] || '';
  const startHint = m[3] || (parseInt(m[1], 10) >= 1 && parseInt(m[1], 10) <= 6 ? 'pm' : '');
  const start = to24HrTime(m[1], m[2], startHint);
  const end = to24HrTime(m[4], m[5], endHint);
  if (!start || !end) return null;
  return { start, end, slot: `${start} - ${end}` };
}

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)));
}

/**
 * Minimal pure-Node ZIP entry reader (for extracting word/document.xml from .docx buffers)
 */
function extractZipEntry(buffer, targetFileName) {
  // Find End of Central Directory (PK\x05\x06)
  let eocdOffset = -1;
  const minOffset = Math.max(0, buffer.length - 65557);
  for (let i = buffer.length - 22; i >= minOffset; i--) {
    if (buffer[i] === 0x50 && buffer[i + 1] === 0x4b && buffer[i + 2] === 0x05 && buffer[i + 3] === 0x06) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) throw new Error('Invalid .docx archive (ZIP directory not found).');

  const cdEntries = buffer.readUInt16LE(eocdOffset + 10);
  let offset = buffer.readUInt32LE(eocdOffset + 16);

  for (let i = 0; i < cdEntries; i++) {
    if (offset + 46 > buffer.length) break;
    const sig = buffer.readUInt32LE(offset);
    if (sig !== 0x02014b50) break;

    const method = buffer.readUInt16LE(offset + 10);
    const compSize = buffer.readUInt32LE(offset + 20);
    const nameLen = buffer.readUInt16LE(offset + 28);
    const extraLen = buffer.readUInt16LE(offset + 30);
    const commentLen = buffer.readUInt16LE(offset + 32);
    const localHeaderOffset = buffer.readUInt32LE(offset + 42);

    const fileName = buffer.toString('utf8', offset + 46, offset + 46 + nameLen);
    if (fileName === targetFileName) {
      const lfhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
      const lfhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
      const compressed = buffer.subarray(dataStart, dataStart + compSize);
      if (method === 0) return compressed.toString('utf8');
      if (method === 8) return zlib.inflateRawSync(compressed).toString('utf8');
      throw new Error(`Unsupported ZIP compression method ${method} in .docx`);
    }

    offset += 46 + nameLen + extraLen + commentLen;
  }

  throw new Error(`Could not find '${targetFileName}' inside .docx file.`);
}

/**
 * Extract table rows (preserving gridSpan) and paragraphs from Word XML
 */
function parseDocxTablesAndText(xml) {
  const tables = [];
  const tblMatches = xml.match(/<w:tbl\b[\s\S]*?<\/w:tbl>/g) || [];
  for (const tbl of tblMatches) {
    const rows = [];
    const trMatches = tbl.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) || [];
    for (const tr of trMatches) {
      const cells = [];
      const tcMatches = tr.match(/<w:tc\b[\s\S]*?<\/w:tc>/g) || [];
      for (const tc of tcMatches) {
        const spanMatch = tc.match(/<w:gridSpan\s+w:val="(\d+)"/);
        const span = spanMatch ? parseInt(spanMatch[1], 10) : 1;
        const paras = tc.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [tc];
        const lines = paras.map(p => {
          const texts = (p.match(/<w:t\b[^>]*>[\s\S]*?<\/w:t>/g) || [])
            .map(t => decodeXmlEntities(t.replace(/<[^>]+>/g, '')));
          return texts.join('');
        }).map(l => l.trim()).filter(Boolean);
        const text = lines.join('\n').trim();
        cells.push({ text, span });
      }
      if (cells.length > 0) rows.push(cells);
    }
    if (rows.length > 0) tables.push(rows);
  }

  const allParas = (xml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || []).map(p => {
    const texts = (p.match(/<w:t\b[^>]*>[\s\S]*?<\/w:t>/g) || [])
      .map(t => decodeXmlEntities(t.replace(/<[^>]+>/g, '')));
    return texts.join('').trim();
  }).filter(Boolean);

  return { tables, textLines: allParas };
}

function parseHtmlTablesAndText(html) {
  const tables = [];
  const tblMatches = html.match(/<table\b[\s\S]*?<\/table>/gi) || [];
  for (const tbl of tblMatches) {
    const rows = [];
    const trMatches = tbl.match(/<tr\b[\s\S]*?<\/tr>/gi) || [];
    for (const tr of trMatches) {
      const cells = [];
      const tdMatches = tr.match(/<t[dh]\b[\s\S]*?<\/t[dh]>/gi) || [];
      for (const td of tdMatches) {
        const spanMatch = td.match(/colspan=["']?(\d+)/i);
        const span = spanMatch ? parseInt(spanMatch[1], 10) : 1;
        const text = decodeXmlEntities(
          td.replace(/<br\s*\/?>/gi, '\n')
            .replace(/<\/(p|div|li)>/gi, '\n')
            .replace(/<[^>]+>/g, ' ')
        ).replace(/[ \t]+/g, ' ').replace(/\n\s+/g, '\n').trim();
        cells.push({ text, span });
      }
      if (cells.length > 0) rows.push(cells);
    }
    if (rows.length > 0) tables.push(rows);
  }
  const textLines = decodeXmlEntities(html.replace(/<[^>]+>/g, '\n'))
    .split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  return { tables, textLines };
}

/**
 * Parse a cell string from a Matrix timetable (e.g., "22UISC501\nHall 32\nProf. Pratibha" or "DBMS LAB - B1 (22UISL503)")
 */
function extractCellParts(cellText, defaultRoom = '') {
  const clean = String(cellText || '').trim();
  if (!clean || clean === '-' || clean === '--' || /^(break|tea\s*break|lunch(\s*break)?)$/i.test(clean)) {
    return [];
  }

  // Split parallel electives / parallel lab batches if separated by '/' or newline blocks containing distinct codes
  const codeRegex = /\b(\d{2}[A-Z]{2,6}\d{2,3}[A-Z]?)\b/g;
  const lines = clean.split(/\r?\n|;/).map(l => l.trim()).filter(Boolean);

  // Check if multiple distinct subject codes appear on separate lines (e.g. parallel labs B1/B2/B3 or electives)
  const codeLines = lines.filter(l => /\b\d{2}[A-Z]{2,6}\d{2,3}[A-Z]?\b/.test(l));
  if (codeLines.length > 1 && lines.length === codeLines.length) {
    return lines.map(line => parseSingleCellChunk(line, defaultRoom)).filter(Boolean);
  }

  const single = parseSingleCellChunk(clean, defaultRoom);
  return single ? [single] : [];
}

function parseSingleCellChunk(chunk, defaultRoom = '') {
  const clean = String(chunk || '').trim();
  if (!clean || clean === '-') return null;

  const codeMatch = clean.match(/\b(\d{2}[A-Z]{2,6}\d{2,3}[A-Z]?)\b/i);
  const batchMatch = clean.match(/\b(B[123])\b/i);
  const roomMatch = clean.match(/\b((?:Hall|LH|Room|CC|Lab)[\s\-]*[A-Za-z0-9\-()]+(?:\s*Lab)?)\b/i);

  let subject_code = codeMatch ? codeMatch[1].toUpperCase() : '';
  const batch = batchMatch ? batchMatch[1].toUpperCase() : 'All';
  const room_number = roomMatch ? roomMatch[1].trim() : defaultRoom;

  // Heuristic for subject name / label when code is omitted or mixed
  const lines = clean.split(/\r?\n|\|/).map(s => s.trim()).filter(Boolean);
  let subject_name = '';
  let faculty_name = '';

  for (const l of lines) {
    if (subject_code && l.toUpperCase() === subject_code) continue;
    if (roomMatch && l === roomMatch[0]) continue;
    if (/^(dr\.|prof\.|mr\.|ms\.|mrs\.)/i.test(l)) {
      faculty_name = l;
    } else if (!subject_name) {
      subject_name = l.replace(subject_code, '').replace(/\(\s*B[123]\s*\)/gi, '').trim();
    } else if (!faculty_name) {
      faculty_name = l;
    }
  }

  if (!subject_code && !subject_name) {
    subject_name = lines[0] || clean;
  }

  return {
    subject_code,
    subject_name: subject_name || subject_code,
    faculty_name,
    room_number,
    batch
  };
}

/**
 * Convert a 2D table (array of {text, span} or strings) into candidate timetable entries
 */
function parseTableToCandidates(rawRows, defaults = {}) {
  const rows = rawRows.map(r => r.map(c => (typeof c === 'object' && c !== null) ? c : { text: String(c || ''), span: 1 }));
  if (rows.length < 2) return [];

  const defaultSem = defaults.semester ? parseSemesterValue(defaults.semester) : null;
  const defaultSec = (defaults.section || 'A').toUpperCase().slice(0, 1);
  const defaultAY = normalizeAcademicYear(defaults.academic_year) || '2026-2027';

  // Detect if this is a Row-List table (header has Day + Time/Slot + Subject/Course)
  let rowListHeaderIdx = -1;
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const joined = rows[i].map(c => c.text.toLowerCase()).join(' | ');
    if (joined.includes('day') && (joined.includes('subject') || joined.includes('course') || joined.includes('code')) && (joined.includes('time') || joined.includes('slot') || joined.includes('start'))) {
      rowListHeaderIdx = i;
      break;
    }
  }

  if (rowListHeaderIdx !== -1) {
    const headers = rows[rowListHeaderIdx].map(c => c.text.toLowerCase().replace(/[\s\-_.]+/g, ''));
    const colIdx = (patterns) => headers.findIndex(h => patterns.some(p => h.includes(p)));
    const iDay = colIdx(['day']);
    const iSlot = headers.findIndex(h => h === 'time' || h.includes('timeslot') || h.includes('slot') || h.includes('timing'));
    const iStart = colIdx(['starttime', 'start', 'from']);
    const iEnd = colIdx(['endtime', 'end', 'to']);
    const iSem = colIdx(['sem']);
    const iSec = colIdx(['sec', 'div']);
    const iCode = colIdx(['subjectcode', 'coursecode', 'code']);
    const iName = colIdx(['subjectname', 'coursename', 'coursetitle', 'subject', 'course']);
    const iFac = colIdx(['faculty', 'instructor', 'teacher']);
    const iRoom = colIdx(['room', 'hall', 'lab', 'venue']);
    const iBatch = colIdx(['batch']);
    const iAY = colIdx(['academicyear', 'year', 'ay']);

    const out = [];
    for (let r = rowListHeaderIdx + 1; r < rows.length; r++) {
      const cells = rows[r].map(c => c.text.trim());
      if (cells.every(x => !x)) continue;
      const day = normalizeDay(cells[iDay]);
      if (!day) continue;

      let timeInfo = iSlot >= 0 ? parseTimeRange(cells[iSlot]) : null;
      if (!timeInfo && iStart >= 0 && iEnd >= 0) {
        timeInfo = parseTimeRange(`${cells[iStart]} - ${cells[iEnd]}`);
      }
      if (!timeInfo) continue;

      const sem = (iSem >= 0 ? parseSemesterValue(cells[iSem]) : null) || defaultSem || 5;
      const sec = (iSec >= 0 && cells[iSec] ? cells[iSec].toUpperCase().slice(0, 1) : defaultSec);
      const ay = (iAY >= 0 && cells[iAY] ? normalizeAcademicYear(cells[iAY]) : null) || defaultAY;
      const code = iCode >= 0 ? cells[iCode].toUpperCase().trim() : '';
      const name = iName >= 0 ? cells[iName].trim() : code;
      const fac = iFac >= 0 ? cells[iFac].trim() : '';
      const room = iRoom >= 0 ? cells[iRoom].trim() : '';
      const batch = iBatch >= 0 && cells[iBatch] ? cells[iBatch].trim() : 'All';

      if (!code && !name) continue;
      out.push({
        day_of_week: day,
        start_time: timeInfo.start,
        end_time: timeInfo.end,
        time_slot: timeInfo.slot,
        semester: sem,
        section: sec,
        academic_year: ay,
        subject_code: code,
        subject_name: name,
        faculty_name: fac,
        room_number: room || 'TBA',
        batch: batch || 'All'
      });
    }
    return out;
  }

  // Otherwise check for Matrix Grid format (Header has time ranges like "8:00 to 9:00", rows start with Monday..Saturday)
  let matrixHeaderIdx = -1;
  let colTimeWindows = [];
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const windows = [];
    let timeHits = 0;
    let colCursor = 0;
    for (const cell of rows[i]) {
      const tr = parseTimeRange(cell.text);
      const isBreakCol = /break|lunch/i.test(cell.text);
      for (let s = 0; s < (cell.span || 1); s++) {
        windows[colCursor] = isBreakCol ? { isBreak: true } : tr;
        if (tr && !isBreakCol) timeHits++;
        colCursor++;
      }
    }
    const hasDayHdr = rows[i].some(c => /\bday/i.test(c.text));
    if (timeHits >= 2 || (timeHits >= 1 && hasDayHdr)) {
      matrixHeaderIdx = i;
      colTimeWindows = windows;
      break;
    }
  }

  if (matrixHeaderIdx === -1) return [];

  // Scan top banner rows for semester / academic year / hall hints if not explicitly set
  let bannerSem = defaultSem;
  let bannerAY = defaultAY;
  let bannerRoom = '';
  for (let i = 0; i < matrixHeaderIdx; i++) {
    const line = rows[i].map(c => c.text).join(' ');
    const ayMatch = line.match(/academic\s*year\s*[:\-]?\s*(\d{4}\s*[-/]\s*\d{2,4})/i);
    if (ayMatch && ayMatch[1] && !defaults.academic_year) bannerAY = normalizeAcademicYear(ayMatch[1]) || bannerAY;
    const semMatch = line.match(/sem(?:ester)?\s*[:\-]?\s*(VIII|VII|VI|IV|V|III|II|I|\d)/i);
    if (semMatch && semMatch[1] && !defaults.semester) bannerSem = parseSemesterValue(semMatch[1]) || bannerSem;
    const hallMatch = line.match(/hall\s*(?:no\.?)?\s*[:\-]?\s*([A-Za-z0-9\-]+)/i);
    if (hallMatch && hallMatch[1]) bannerRoom = `Hall ${hallMatch[1]}`;
  }

  const out = [];
  for (let r = matrixHeaderIdx + 1; r < rows.length; r++) {
    const rowCells = rows[r];
    if (!rowCells || rowCells.length === 0) continue;
    const day = normalizeDay(rowCells[0].text);
    if (!day) continue;

    let colCursor = 1;
    for (let cIdx = 1; cIdx < rowCells.length; cIdx++) {
      const cell = rowCells[cIdx];
      const span = cell.span || 1;
      const startWin = colTimeWindows[colCursor];
      const endWin = colTimeWindows[colCursor + span - 1];

      if (startWin && !startWin.isBreak) {
        const sTime = startWin.start;
        const eTime = (endWin && !endWin.isBreak) ? endWin.end : startWin.end;
        const slot = `${sTime} - ${eTime}`;
        const items = extractCellParts(cell.text, bannerRoom);
        for (const item of items) {
          out.push({
            day_of_week: day,
            start_time: sTime,
            end_time: eTime,
            time_slot: slot,
            semester: bannerSem || 5,
            section: defaultSec,
            academic_year: bannerAY,
            subject_code: item.subject_code,
            subject_name: item.subject_name,
            faculty_name: item.faculty_name,
            room_number: item.room_number || bannerRoom || 'TBA',
            batch: item.batch || 'All'
          });
        }
      }
      colCursor += span;
    }
  }
  return out;
}

/**
 * Fallback line-by-line parser for PDFs or plain text documents
 */
function parseTextLinesToCandidates(lines, defaults = {}) {
  const defaultSem = defaults.semester ? parseSemesterValue(defaults.semester) : 5;
  const defaultSec = (defaults.section || 'A').toUpperCase().slice(0, 1);
  const defaultAY = normalizeAcademicYear(defaults.academic_year) || '2026-2027';

  let activeSem = defaultSem;
  let activeAY = defaultAY;
  let activeDay = null;
  const out = [];

  for (const rawLine of lines) {
    const line = String(rawLine || '').trim();
    if (!line) continue;

    const ayMatch = line.match(/academic\s*year\s*[:\-]?\s*(\d{4}\s*[-/]\s*\d{2,4})/i);
    if (ayMatch && ayMatch[1] && !defaults.academic_year) activeAY = normalizeAcademicYear(ayMatch[1]) || activeAY;
    const semMatch = line.match(/\bsem(?:ester)?\s*[:\-]?\s*(VIII|VII|VI|IV|V|III|II|I|\d)\b/i);
    if (semMatch && semMatch[1] && !defaults.semester) activeSem = parseSemesterValue(semMatch[1]) || activeSem;

    const dayPrefix = line.match(/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Mon|Tue|Wed|Thu|Fri|Sat)\b/i);
    if (dayPrefix) {
      activeDay = normalizeDay(dayPrefix[1]);
    }

    const tr = parseTimeRange(line);
    const codeMatch = line.match(/\b(\d{2}[A-Z]{2,6}\d{2,3}[A-Z]?)\b/i);

    if (activeDay && tr && codeMatch) {
      const rest = line
        .replace(dayPrefix ? dayPrefix[0] : '', '')
        .replace(/(\d{1,2})[:.](\d{2})\s*(am|pm)?\s*(?:-|to|–|—)\s*(\d{1,2})[:.](\d{2})\s*(am|pm)?/i, '')
        .trim();
      const parts = extractCellParts(rest);
      const item = parts[0] || { subject_code: codeMatch[1].toUpperCase(), subject_name: codeMatch[1].toUpperCase(), faculty_name: '', room_number: 'TBA', batch: 'All' };
      out.push({
        day_of_week: activeDay,
        start_time: tr.start,
        end_time: tr.end,
        time_slot: tr.slot,
        semester: activeSem,
        section: defaultSec,
        academic_year: activeAY,
        subject_code: item.subject_code || codeMatch[1].toUpperCase(),
        subject_name: item.subject_name,
        faculty_name: item.faculty_name,
        room_number: item.room_number || 'TBA',
        batch: item.batch || 'All'
      });
    }
  }

  return out;
}

/**
 * Resolve subject_id & faculty_id from DB for preview validation
 */
async function enrichCandidatesWithDb(candidates) {
  let dbSubjects = [];
  let dbFaculty = [];
  try {
    const sRes = await db.query(`SELECT subject_id, code, name, semester, section, COALESCE(academic_year, '2026-2027') AS academic_year, assigned_faculty_id FROM subjects`);
    dbSubjects = sRes.rows || [];
    const fRes = await db.query(`SELECT faculty_id, name, email FROM faculty`);
    dbFaculty = fRes.rows || [];
  } catch (e) {
    // offline fallback
  }

  return candidates.map((row, idx) => {
    const ay = normalizeAcademicYear(row.academic_year) || '2026-2027';
    const sem = parseInt(row.semester, 10) || 5;
    const sec = (row.section || 'A').toUpperCase().slice(0, 1);
    const codeUpper = (row.subject_code || '').toUpperCase().trim();
    const nameLower = (row.subject_name || '').toLowerCase().trim();

    let matchedSub = dbSubjects.find(s =>
      s.code.toUpperCase() === codeUpper && Number(s.semester) === sem && (s.academic_year || '2026-2027') === ay
    );
    if (!matchedSub && codeUpper) {
      matchedSub = dbSubjects.find(s => s.code.toUpperCase() === codeUpper && Number(s.semester) === sem);
    }
    if (!matchedSub && codeUpper) {
      matchedSub = dbSubjects.find(s => s.code.toUpperCase() === codeUpper);
    }
    if (!matchedSub && nameLower) {
      matchedSub = dbSubjects.find(s => s.name.toLowerCase().includes(nameLower) && Number(s.semester) === sem);
    }

    let matchedFac = null;
    let matchedAsst = null;
    let multiFacLabel = null;
    if (row.faculty_id) {
      matchedFac = dbFaculty.find(f => f.faculty_id.toUpperCase() === String(row.faculty_id).toUpperCase());
    }
    if (!matchedFac && row.faculty_name) {
      const mList = matchFacultyList(row.faculty_name, dbFaculty);
      matchedFac = mList.primary;
      matchedAsst = mList.assistant;
      if (mList.all.length > 1) {
        multiFacLabel = row.faculty_name.trim();
      }
    }
    if (!matchedFac && matchedSub && matchedSub.assigned_faculty_id) {
      matchedFac = dbFaculty.find(f => f.faculty_id === matchedSub.assigned_faculty_id);
    }

    return {
      row_index: idx + 1,
      day_of_week: row.day_of_week,
      start_time: row.start_time,
      end_time: row.end_time,
      time_slot: row.time_slot || `${row.start_time} - ${row.end_time}`,
      semester: sem,
      section: sec,
      academic_year: ay,
      subject_id: matchedSub ? matchedSub.subject_id : null,
      subject_code: matchedSub ? matchedSub.code : (codeUpper || 'CUSTOM'),
      subject_name: matchedSub ? matchedSub.name : (row.subject_name || codeUpper || 'Scheduled Class'),
      faculty_id: matchedFac ? matchedFac.faculty_id : (row.faculty_id || null),
      faculty_name: multiFacLabel || (matchedFac ? matchedFac.name : (row.faculty_name || 'Department Faculty')),
      assistant_faculty_id: matchedAsst ? matchedAsst.faculty_id : (row.assistant_faculty_id || null),
      assistant_name: matchedAsst ? matchedAsst.name : (row.assistant_name || null),
      room_number: row.room_number || 'TBA',
      batch: row.batch || 'All',
      subject_matched: Boolean(matchedSub),
      valid: Boolean(row.day_of_week && row.start_time && row.end_time && (matchedSub || codeUpper || row.subject_name))
    };
  });
}

/**
 * Parse uploaded timetable file (.xlsx, .xls, .csv, .pdf, .docx, .doc)
 */
async function parseTimetableFile(buffer, originalName, defaults = {}) {
  if (!buffer || !originalName) {
    throw new Error('Timetable file is required.');
  }

  const ext = path.extname(originalName).toLowerCase();
  let candidates = [];
  let detectedFormat = ext.replace('.', '').toUpperCase();

  if (ext === '.xlsx' || ext === '.xls' || ext === '.csv') {
    const wb = XLSX.read(buffer, { type: 'buffer' });
    const hasCanonicalSlotsSheet = wb.SheetNames.includes('Timetable Slots');
    const targetSheets = hasCanonicalSlotsSheet
      ? wb.SheetNames.filter(n => n !== 'Weekly Matrix')
      : wb.SheetNames;

    for (const sheetName of targetSheets) {
      const sheet = wb.Sheets[sheetName];
      const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
      if (!matrix || matrix.length === 0) continue;

      // Also track SheetJS merged cells so 2-hour merged lab columns map accurately!
      const merges = sheet['!merges'] || [];
      const table = matrix.map(r => r.map(c => ({ text: String(c ?? '').trim(), span: 1 })));
      for (const m of merges) {
        if (m.s && m.e && m.s.r === m.e.r && m.e.c > m.s.c && table[m.s.r] && table[m.s.r][m.s.c]) {
          table[m.s.r][m.s.c].span = (m.e.c - m.s.c) + 1;
          for (let c = m.s.c + 1; c <= m.e.c; c++) {
            table[m.s.r][c] = null;
          }
        }
      }
      const normalizedTable = table.map(r => r.filter(Boolean));
      const parsed = parseTableToCandidates(normalizedTable, defaults);
      candidates = candidates.concat(parsed);
    }
  } else if (ext === '.docx') {
    const xml = extractZipEntry(buffer, 'word/document.xml');
    const { tables, textLines } = parseDocxTablesAndText(xml);
    for (const tbl of tables) {
      candidates = candidates.concat(parseTableToCandidates(tbl, defaults));
    }
    if (candidates.length === 0) {
      candidates = parseTextLinesToCandidates(textLines, defaults);
    }
  } else if (ext === '.doc') {
    // Detect binary OLE2 .doc vs HTML/XML .doc
    if (buffer.length >= 4 && buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0) {
      throw new Error('Legacy binary .doc format is not supported directly. Please save the Word file as .docx, .pdf, or .xlsx and upload again.');
    }
    const rawStr = buffer.toString('utf8');
    if (/<w:tbl/i.test(rawStr)) {
      const { tables, textLines } = parseDocxTablesAndText(rawStr);
      for (const tbl of tables) candidates = candidates.concat(parseTableToCandidates(tbl, defaults));
      if (candidates.length === 0) candidates = parseTextLinesToCandidates(textLines, defaults);
    } else {
      const { tables, textLines } = parseHtmlTablesAndText(rawStr);
      for (const tbl of tables) candidates = candidates.concat(parseTableToCandidates(tbl, defaults));
      if (candidates.length === 0) candidates = parseTextLinesToCandidates(textLines, defaults);
    }
  } else if (ext === '.pdf') {
    const pdfText = await extractPdfText(buffer);
    const lines = String(pdfText || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    candidates = parseTextLinesToCandidates(lines, defaults);
  } else {
    throw new Error(`Unsupported file format '${ext}'. Supported formats: .xlsx, .xls, .csv, .pdf, .docx, and Word HTML/XML .doc.`);
  }

  // Deduplicate exact identical slot candidates across sheets/sections
  const seenKeys = new Set();
  const deduped = [];
  for (const c of candidates) {
    const k = `${c.academic_year || ''}|${c.semester || ''}|${c.section || ''}|${c.day_of_week || ''}|${c.start_time || ''}|${c.subject_code || ''}|${c.batch || 'All'}`;
    if (!seenKeys.has(k)) {
      seenKeys.add(k);
      deduped.push(c);
    }
  }

  const enriched = await enrichCandidatesWithDb(deduped);
  return {
    success: true,
    filename: originalName,
    format: detectedFormat,
    count: enriched.length,
    rows: enriched,
    message: enriched.length > 0
      ? `Parsed ${enriched.length} timetable slot(s) from ${originalName}. Review and confirm import.`
      : `No timetable slots could be automatically extracted from ${originalName}. Ensure columns or grid headers include Day, Time Slots (e.g. 08:00 - 09:00), and Course Codes.`
  };
}

/**
 * Commit parsed timetable rows into timetable_entries
 */
async function commitImportedTimetable(rows = [], options = {}, userIdentifier = 'HOD') {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('No timetable rows provided for import.');
  }

  const replaceExisting = Boolean(options.replaceExisting);
  const autoPublish = options.is_published !== undefined ? Boolean(options.is_published) : true;
  const skipConflicts = options.skipConflicts !== undefined ? Boolean(options.skipConflicts) : true;

  if (replaceExisting) {
    const scopePairs = new Set(rows.map(r => `${normalizeAcademicYear(r.academic_year) || '2026-2027'}|${parseInt(r.semester, 10) || 5}|${(r.section || 'A').toUpperCase()}`));
    for (const pair of scopePairs) {
      const [ay, sem, sec] = pair.split('|');
      try {
        await db.query(
          `DELETE FROM timetable_entries WHERE semester = $1 AND section = $2 AND COALESCE(academic_year, '2026-2027') = $3`,
          [parseInt(sem, 10), sec, ay]
        );
      } catch (_) {}
    }
  }

  let importedCount = 0;
  let skippedCount = 0;
  const errors = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    try {
      let subjectId = row.subject_id ? parseInt(row.subject_id, 10) : null;
      const sem = parseInt(row.semester, 10) || 5;
      const sec = (row.section || 'A').toUpperCase().slice(0, 1);
      const ay = normalizeAcademicYear(row.academic_year) || '2026-2027';

      // Auto-create missing subject in catalog if code/name provided so import never stalls
      if (!subjectId && (row.subject_code || row.subject_name)) {
        const code = String(row.subject_code || 'CUSTOM').toUpperCase().trim().slice(0, 30);
        const name = String(row.subject_name || code).trim().slice(0, 150);
        const isLab = code.includes('UISL') || name.toLowerCase().includes('lab');
        const cType = isLab ? 'Laboratory' : (code.includes('UISE') ? 'Program Elective' : (code.includes('UISO') ? 'Open Elective' : 'Core'));
        const res = await db.query(
          `INSERT INTO subjects (code, name, semester, section, academic_year, course_type, credits, hours_per_week)
           VALUES ($1, $2, $3, $4, $5, $6, 3, 3)
           ON CONFLICT (code, semester, section, course_type, academic_year)
           DO UPDATE SET name = EXCLUDED.name
           RETURNING subject_id`,
          [code, name, sem, sec, ay, cType]
        );
        subjectId = res.rows[0]?.subject_id;
      }

      if (!subjectId) {
        skippedCount++;
        errors.push({ row: i + 1, message: 'Missing subject ID / code' });
        continue;
      }

      await timetableService.createTimetableEntry({
        semester: sem,
        section: sec,
        subject_id: subjectId,
        faculty_id: row.faculty_id || null,
        faculty_name: row.faculty_name || 'Department Faculty',
        assistant_faculty_id: row.assistant_faculty_id || null,
        assistant_name: row.assistant_name || null,
        batch: row.batch || 'All',
        day_of_week: row.day_of_week,
        start_time: row.start_time,
        end_time: row.end_time,
        time_slot: row.time_slot || `${row.start_time} - ${row.end_time}`,
        room_number: row.room_number || 'TBA',
        academic_year: ay,
        is_published: autoPublish
      });
      importedCount++;
    } catch (err) {
      skippedCount++;
      errors.push({ row: i + 1, day: row.day_of_week, slot: row.time_slot, code: row.subject_code, message: err.message });
      if (!skipConflicts) break;
    }
  }

  return {
    success: importedCount > 0,
    importedCount,
    skippedCount,
    errors,
    message: `Imported ${importedCount} timetable slot(s)${skippedCount > 0 ? ` (${skippedCount} skipped)` : ''}.`
  };
}

/**
 * Export Timetable to Excel (.xlsx), PDF (.pdf), or Word (.doc)
 */
async function exportTimetable(filters = {}, format = 'pdf') {
  const entries = await timetableService.getTimetable(filters);
  const fmt = String(format || 'pdf').toLowerCase();
  const titleSuffix = [
    filters.academic_year && filters.academic_year !== 'ALL' ? `AY ${filters.academic_year}` : 'All Years',
    filters.semester && filters.semester !== 'all' ? `Sem ${filters.semester}` : 'All Semesters',
    filters.faculty_name ? filters.faculty_name : (filters.faculty_id && filters.faculty_id !== 'all' ? `Faculty ${filters.faculty_id}` : null)
  ].filter(Boolean).join(' | ');

  if (fmt === 'xlsx' || fmt === 'excel') {
    const wb = XLSX.utils.book_new();
    const slotRows = entries.map(e => ({
      'Academic Year': e.academic_year || '2026-2027',
      'Semester': e.semester,
      'Section': e.section || 'A',
      'Day': e.day_of_week,
      'Time Slot': e.time_slot || `${e.start_time} - ${e.end_time}`,
      'Course Code': e.subject_code,
      'Course Title': e.subject_name,
      'Faculty': e.faculty_name || 'TBA',
      'Co-Instructor': e.assistant_name || '',
      'Classroom / Lab': e.room_number || 'TBA',
      'Batch': e.batch || 'All',
      'Status': e.is_published ? 'Published' : 'Draft'
    }));
    const ws1 = XLSX.utils.json_to_sheet(slotRows.length > 0 ? slotRows : [{ Message: 'No timetable entries matching filter' }]);
    XLSX.utils.book_append_sheet(wb, ws1, 'Timetable Slots');

    // Matrix sheet
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const matrixAoA = [
      ['SDM College of Engineering & Technology, Dharwad - Department of ISE'],
      [`Timetable Export (${titleSuffix})`],
      ['Day', ...STANDARD_PERIOD_WINDOWS.map(p => p.slot)]
    ];
    for (const day of days) {
      const row = [day];
      for (const p of STANDARD_PERIOD_WINDOWS) {
        const matches = entries.filter(e =>
          (e.day_of_week || '').toLowerCase() === day.toLowerCase() &&
          ((e.start_time || '').startsWith(p.start) || (e.time_slot || '').startsWith(p.start))
        );
        row.push(matches.map(m => `S${m.semester} ${m.subject_code} (${m.room_number || 'TBA'}) - ${m.faculty_name || 'TBA'}`).join('\n') || '-');
      }
      matrixAoA.push(row);
    }
    const ws2 = XLSX.utils.aoa_to_sheet(matrixAoA);
    XLSX.utils.book_append_sheet(wb, ws2, 'Weekly Matrix');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    return {
      buffer,
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename: `WorkSphere_Timetable_${Date.now()}.xlsx`
    };
  }

  if (fmt === 'doc' || fmt === 'docx' || fmt === 'word') {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const semColors = {
      1: '#dbeafe', 2: '#cffafe', 3: '#d1fae5', 4: '#ecfccb',
      5: '#fce7f3', 6: '#fef3c7', 7: '#ede9fe', 8: '#e2e8f0'
    };
    const headerCells = STANDARD_PERIOD_WINDOWS.map(p => `<th>${p.slot}</th>`).join('');
    const bodyRows = days.map(day => {
      const cells = STANDARD_PERIOD_WINDOWS.map(p => {
        const matches = entries.filter(e =>
          (e.day_of_week || '').toLowerCase() === day.toLowerCase() &&
          ((e.start_time || '').startsWith(p.start) || (e.time_slot || '').startsWith(p.start))
        );
        if (matches.length === 0) return '<td style="text-align:center;color:#94a3b8;">-</td>';
        const html = matches.map(m => {
          const bg = semColors[Number(m.semester)] || '#f1f5f9';
          return `<div style="background:${bg};border-left:3px solid #334155;padding:3px 4px;margin-bottom:3px;font-size:9pt;">
            <strong>S${m.semester}-${m.section} ${m.subject_code}</strong><br/>
            <span>${m.subject_name}</span><br/>
            <span style="color:#475569;">${m.room_number || 'TBA'} | ${m.faculty_name || 'TBA'}</span>
          </div>`;
        }).join('');
        return `<td style="vertical-align:top;">${html}</td>`;
      }).join('');
      return `<tr><td style="font-weight:bold;background:#f8fafc;">${day}</td>${cells}</tr>`;
    }).join('');

    const htmlDoc = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>WorkSphere Timetable</title>
<style>
  body { font-family: Calibri, Arial, sans-serif; font-size: 10pt; }
  h2, h4 { margin: 2px 0; text-align: center; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  th, td { border: 1px solid #94a3b8; padding: 4px; }
  th { background: #f1f5f9; font-size: 9pt; text-align: center; }
</style></head>
<body>
  <h2>SDM College of Engineering &amp; Technology, Dharwad</h2>
  <h4>Department of Information Science &amp; Engineering — Timetable (${titleSuffix})</h4>
  <table>
    <thead><tr><th>Day</th>${headerCells}</tr></thead>
    <tbody>${bodyRows}</tbody>
  </table>
</body></html>`;

    return {
      buffer: Buffer.from(htmlDoc, 'utf8'),
      contentType: 'application/msword',
      filename: `WorkSphere_Timetable_${Date.now()}.doc`
    };
  }

  // Default: PDF using pdfkit (Landscape A4)
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 28 });
  const chunks = [];
  doc.on('data', chunk => chunks.push(chunk));

  const pdfDone = new Promise(resolve => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
  });

  doc.fontSize(13).font('Helvetica-Bold').text('SDM College of Engineering & Technology, Dharwad', { align: 'center' });
  doc.fontSize(10).font('Helvetica').text(`Department of Information Science & Engineering — Timetable (${titleSuffix})`, { align: 'center' });
  doc.moveDown(0.7);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const startX = 28;
  const dayColW = 58;
  const colW = (doc.page.width - 56 - dayColW) / STANDARD_PERIOD_WINDOWS.length;
  let y = doc.y;

  // Header row
  doc.fontSize(7.5).font('Helvetica-Bold');
  doc.rect(startX, y, dayColW, 22).fillAndStroke('#f1f5f9', '#cbd5e1');
  doc.fillColor('#0f172a').text('Day', startX + 4, y + 7, { width: dayColW - 8, align: 'center' });

  STANDARD_PERIOD_WINDOWS.forEach((p, idx) => {
    const x = startX + dayColW + idx * colW;
    doc.rect(x, y, colW, 22).fillAndStroke('#f1f5f9', '#cbd5e1');
    doc.fillColor('#0f172a').text(p.slot, x + 2, y + 7, { width: colW - 4, align: 'center' });
  });
  y += 22;

  doc.font('Helvetica').fontSize(6.5);
  for (const day of days) {
    const rowHeight = 68;
    if (y + rowHeight > doc.page.height - 30) {
      doc.addPage({ size: 'A4', layout: 'landscape', margin: 28 });
      y = 28;
    }

    doc.rect(startX, y, dayColW, rowHeight).fillAndStroke('#f8fafc', '#cbd5e1');
    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(7.5).text(day.slice(0, 3).toUpperCase(), startX + 4, y + 26, { width: dayColW - 8, align: 'center' });

    doc.font('Helvetica').fontSize(6.2);
    STANDARD_PERIOD_WINDOWS.forEach((p, idx) => {
      const x = startX + dayColW + idx * colW;
      doc.rect(x, y, colW, rowHeight).stroke('#cbd5e1');
      const matches = entries.filter(e =>
        (e.day_of_week || '').toLowerCase() === day.toLowerCase() &&
        ((e.start_time || '').startsWith(p.start) || (e.time_slot || '').startsWith(p.start))
      );
      if (matches.length === 0) {
        doc.fillColor('#94a3b8').text('-', x + 2, y + 28, { width: colW - 4, align: 'center' });
      } else {
        const text = matches.map(m => `S${m.semester} ${m.subject_code} (${m.room_number || 'TBA'})`).join('\n');
        doc.fillColor('#0f172a').text(text, x + 3, y + 4, { width: colW - 6, height: rowHeight - 8, ellipsis: true });
      }
    });
    y += rowHeight;
  }

  doc.end();
  const buffer = await pdfDone;
  return {
    buffer,
    contentType: 'application/pdf',
    filename: `WorkSphere_Timetable_${Date.now()}.pdf`
  };
}

module.exports = {
  parseTimetableFile,
  commitImportedTimetable,
  exportTimetable
};
