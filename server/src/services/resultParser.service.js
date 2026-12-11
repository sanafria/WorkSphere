/**
 * Result Parser & Academic CGPA Extraction Service
 * Parses university results PDFs (VTU / Autonomous / SDMCET) and Excel/CSV result sheets.
 * Extracts student USN, SGPA, CGPA, and updates the database.
 */

const path = require('path');
const zlib = require('zlib');
const XLSX = require('xlsx');
const db = require('../config/db');

/**
 * Pure Node.js fallback PDF text extractor (zero external deps, uses built-in zlib)
 */
const extractTextFallback = (buffer) => {
  const raw = buffer.toString('latin1');
  const chunks = [];

  // Extract uncompressed text blocks
  const collectTextOps = (content) => {
    const btRe = /BT([\s\S]*?)ET/g;
    let m;
    while ((m = btRe.exec(content)) !== null) {
      const block = m[1];
      const strRe = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
      let sm;
      const lineParts = [];
      while ((sm = strRe.exec(block)) !== null) {
        lineParts.push(
          sm[1]
            .replace(/\\n/g, '\n')
            .replace(/\\r/g, '\r')
            .replace(/\\t/g, '\t')
            .replace(/\\\(/g, '(')
            .replace(/\\\)/g, ')')
            .replace(/\\\\/g, '\\')
        );
      }
      if (lineParts.length) chunks.push(lineParts.join(' '));
    }
  };

  collectTextOps(raw);

  // Decompress FlateDecode streams
  const streamRe = /stream[\r\n]+([\s\S]*?)[\r\n]*endstream/g;
  let sm;
  while ((sm = streamRe.exec(raw)) !== null) {
    try {
      const streamBuf = Buffer.from(sm[1], 'latin1');
      const inflated = zlib.inflateSync(streamBuf).toString('latin1');
      collectTextOps(inflated);
    } catch (_) {}
  }

  return { text: chunks.join('\n'), numpages: 1 };
};

/**
 * Universal PDF Text Extractor supporting pdf-parse v1/v2 with built-in fallback
 */
const extractTextFromPdf = async (buffer) => {
  let pdfPkg = null;
  const candidates = [
    'pdf-parse',
    path.join(__dirname, '../../../node_modules/pdf-parse'),
    path.join(__dirname, '../../node_modules/pdf-parse')
  ];
  for (const modPath of candidates) {
    try {
      pdfPkg = require(modPath);
      if (pdfPkg) break;
    } catch (_) {}
  }

  if (pdfPkg) {
    if (typeof pdfPkg === 'function') {
      const res = await pdfPkg(buffer);
      return { text: res.text, numpages: res.numpages || 1 };
    } else if (pdfPkg.PDFParse) {
      const parser = new pdfPkg.PDFParse({ data: buffer });
      try {
        const res = await parser.getText();
        const numpages = res.total || (res.pages && res.pages.length) || 1;
        return { text: res.text, numpages };
      } finally {
        try { await parser.destroy(); } catch (_) {}
      }
    }
  }

  // Fallback to pure Node.js zlib PDF text extractor
  return extractTextFallback(buffer);
};

// Universal USN Pattern (including common OCR confusions like 5/S, 1/I, O/0, l/I)
const USN_REGEX = /\b(2[S5]D[\dO]{2}[A-Z1I5]{2}[\dOIS]{3}|\d[A-Z]{2}\d{2}[A-Z]{2}\d{3})\b/gi;

const normalizeOcrUsn = (raw) => {
  let u = String(raw || '').toUpperCase().trim();
  // Fix common OCR confusion: 25D241S046 -> 2SD24IS046, 2SD24IS0O1 -> 2SD24IS001
  if (/^2[S5]D/.test(u) && u.length === 10) {
    const yr = u.slice(3, 5).replace(/O/g, '0');
    const dept = u.slice(5, 7).replace(/1/g, 'I').replace(/5/g, 'S');
    const num = u.slice(7, 10).replace(/O/g, '0').replace(/I/g, '1').replace(/S/g, '5');
    u = `2SD${yr}${dept}${num}`;
  }
  return u;
};

/**
 * Clean & normalize decimal string to number (handles OCR comma-as-dot like "9,93" -> 9.93)
 */
const parseGradeNumber = (val) => {
  if (val == null) return null;
  const cleaned = String(val).replace(/,/g, '.').replace(/[^0-9.]/g, '');
  const num = parseFloat(cleaned);
  if (isNaN(num) || num < 0 || num > 10.0) return null;
  return parseFloat(num.toFixed(2));
};

/**
 * Parse text extracted from PDF
 * Handles block format, key-value format, and ledger tables
 * @param {string} fullText
 * @returns {Array<{ usn: string, name?: string, cgpa: number, sgpa: number, rawSnippet?: string }>}
 */
const parseResultText = (fullText) => {
  if (!fullText || typeof fullText !== 'string') return [];

  const resultsMap = new Map();

  // Strategy 1: Find all USN occurrences and examine surrounding context (block format)
  const matches = [];
  let match;
  const re = new RegExp(USN_REGEX.source, 'gi');
  while ((match = re.exec(fullText)) !== null) {
    const cleanUsn = normalizeOcrUsn(match[1]);
    if (/^[0-9][A-Z]{2}\d{2}[A-Z]{2}\d{3}$/.test(cleanUsn)) {
      matches.push({ usn: cleanUsn, index: match.index });
    }
  }

  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const nextIndex = i + 1 < matches.length ? matches[i + 1].index : Math.min(cur.index + 2000, fullText.length);
    const block = fullText.slice(cur.index, nextIndex);

    let cgpa = null;
    let sgpa = null;
    let studentName = null;

    // Look for explicit CGPA label
    const cgpaMatch = block.match(/(?:CGPA|C\.G\.P\.A\.?|Cumulative\s*Grade\s*Point\s*Average)\s*[:=\-]?\s*([0-9]+(?:\.[0-9]+)?)/i);
    if (cgpaMatch) cgpa = parseGradeNumber(cgpaMatch[1]);

    // Look for explicit SGPA label
    const sgpaMatch = block.match(/(?:SGPA|S\.G\.P\.A\.?|Semester\s*Grade\s*Point\s*Average)\s*[:=\-]?\s*([0-9]+(?:\.[0-9]+)?)/i);
    if (sgpaMatch) sgpa = parseGradeNumber(sgpaMatch[1]);

    // Look for Student Name if labeled
    const nameMatch = block.match(/(?:Name|Student\s*Name|Candidate\s*Name)\s*[:=\-]?\s*([A-Za-z\s\.\,\-]+?)(?:\r?\n|Course|Sub|Sem|Father|Mother|College|$)/i);
    if (nameMatch) {
      const candidateName = nameMatch[1].trim();
      if (candidateName.length > 2 && candidateName.length < 60) {
        studentName = candidateName;
      }
    }

    // Strategy 1b: SDMCET Provisional Result Sheet trailing 4-column pattern:
    // ... <SGPA> <Total Crs> <Earned Crd> <CGPA> (handles OCR commas like 9,93 and trailing noise)
    if (cgpa === null || sgpa === null) {
      const rowLine = (block.split(/\r?\n/)[0] || block).replace(/,/g, '.');
      const tailMatch = rowLine.match(/(\d+(?:\.\d{1,2})?)\s+(\d{1,2}(?:\.\d)?)\s+(\d{1,2})\s+(\d+(?:\.\d{1,2})?)\s*[^0-9]*$/);
      if (tailMatch) {
        const candSgpa = parseGradeNumber(tailMatch[1]);
        const candTotalCrs = parseFloat(tailMatch[2]);
        const candEarnedCrd = parseFloat(tailMatch[3]);
        const candCgpa = parseGradeNumber(tailMatch[4]);
        if (candCgpa !== null && candSgpa !== null && candTotalCrs >= 1 && candTotalCrs <= 40 && candEarnedCrd >= 0 && candEarnedCrd <= 40) {
          if (sgpa === null) sgpa = candSgpa;
          if (cgpa === null) cgpa = candCgpa;
        }
      }
    }

    // If explicit labels weren't found or only one was found, check for tabular decimal patterns
    if (cgpa === null || sgpa === null) {
      // Look for decimals like "8.50" or "9.20" or "1.74" in the block
      const decimalMatches = block.match(/\b([0-9]\.[0-9]{1,2}|10(?:\.00?)?)\b/g);
      if (decimalMatches && decimalMatches.length > 0) {
        const validDecimals = decimalMatches.map(Number).filter(n => n >= 0 && n <= 10.0);
        if (validDecimals.length >= 2) {
          if (sgpa === null) sgpa = parseFloat(validDecimals[validDecimals.length - 2].toFixed(2));
          if (cgpa === null) cgpa = parseFloat(validDecimals[validDecimals.length - 1].toFixed(2));
        } else if (validDecimals.length === 1) {
          if (cgpa === null) cgpa = parseFloat(validDecimals[0].toFixed(2));
        }
      }
    }

    if (cgpa !== null || sgpa !== null) {
      const finalCgpa = cgpa ?? sgpa ?? 0.00;
      const finalSgpa = sgpa ?? cgpa ?? 0.00;

      // Keep the most complete entry for this USN
      if (!resultsMap.has(cur.usn) || (resultsMap.get(cur.usn).cgpa === 0 && finalCgpa > 0)) {
        resultsMap.set(cur.usn, {
          usn: cur.usn,
          name: studentName || null,
          cgpa: finalCgpa,
          sgpa: finalSgpa,
          rawSnippet: block.slice(0, 120).replace(/\s+/g, ' ').trim()
        });
      }
    }
  }

  // Strategy 2: Line-by-line tabular parsing for ledger formats (e.g. "1 2SD22IS001 John Doe 8.5 8.9")
  const lines = fullText.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    const usnLineMatch = trimmed.match(USN_REGEX);
    if (usnLineMatch) {
      const usn = normalizeOcrUsn(usnLineMatch[0]);
      const decimals = trimmed.match(/\b([0-9]\.[0-9]{1,2}|10(?:\.00?)?)\b/g);
      if (decimals && decimals.length >= 2) {
        const lastTwo = decimals.slice(-2).map(Number).filter(n => n >= 2.0 && n <= 10.0);
        if (lastTwo.length === 2 && (!resultsMap.has(usn) || resultsMap.get(usn).cgpa === 0)) {
          resultsMap.set(usn, {
            usn,
            name: null,
            sgpa: parseFloat(lastTwo[0].toFixed(2)),
            cgpa: parseFloat(lastTwo[1].toFixed(2)),
            rawSnippet: trimmed
          });
        }
      }
    }
  }

  return Array.from(resultsMap.values());
};

/**
 * Parse an Excel or CSV buffer
 * @param {Buffer} buffer
 * @returns {Array<{ usn: string, name?: string, cgpa: number, sgpa: number }>}
 */
const parseResultExcel = (buffer) => {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const firstSheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  const results = [];
  for (const r of rows) {
    // Find keys matching USN, CGPA, SGPA, Name
    const keys = Object.keys(r);
    const usnKey = keys.find(k => /usn|roll|reg|student\s*id/i.test(k));
    const cgpaKey = keys.find(k => /cgpa|cumulative/i.test(k));
    const sgpaKey = keys.find(k => /sgpa|sem/i.test(k));
    const nameKey = keys.find(k => /name|student\s*name/i.test(k));

    if (usnKey && r[usnKey]) {
      const usnRaw = String(r[usnKey]).trim().toUpperCase();
      const usnMatch = usnRaw.match(USN_REGEX);
      const usn = usnMatch ? usnMatch[0] : usnRaw;

      const cgpa = parseGradeNumber(cgpaKey ? r[cgpaKey] : null);
      const sgpa = parseGradeNumber(sgpaKey ? r[sgpaKey] : null);
      const name = nameKey ? String(r[nameKey]).trim() : null;

      if (usn && (cgpa !== null || sgpa !== null)) {
        results.push({
          usn,
          name,
          cgpa: cgpa ?? sgpa ?? 0.00,
          sgpa: sgpa ?? cgpa ?? 0.00
        });
      }
    }
  }
  return results;
};

/**
 * Main Service Handler: Process results file, extract USN & CGPA, update DB
 * @param {Buffer} fileBuffer - File binary data
 * @param {string} filename - Uploaded file name
 * @param {string} userIdentifier - Admin or HOD identifier
 * @param {object} options - { dryRun: boolean }
 */
const processResultsFile = async (fileBuffer, filename = 'results.pdf', userIdentifier = 'admin', options = {}) => {
  const isPdf = filename.toLowerCase().endsWith('.pdf') ||
    (fileBuffer && fileBuffer.length > 4 && fileBuffer.slice(0, 4).toString() === '%PDF');

  let parsedRecords = [];
  let pdfInfo = { numpages: 1 };

  if (options.ocrText && typeof options.ocrText === 'string') {
    parsedRecords = parseResultText(options.ocrText);
  } else if (isPdf) {
    const pdfData = await extractTextFromPdf(fileBuffer);
    pdfInfo.numpages = pdfData.numpages || 1;
    if (!pdfData.text || pdfData.text.trim().length < 20) {
      const err = new Error('This PDF appears to be a scanned image with no selectable text layer. Running automatic OCR...');
      err.scannedPdf = true;
      throw err;
    }
    parsedRecords = parseResultText(pdfData.text);
  } else {
    // Attempt Excel / CSV parse
    parsedRecords = parseResultExcel(fileBuffer);
  }

  if (parsedRecords.length === 0) {
    throw new Error('No valid USN and CGPA / SGPA records could be detected in the uploaded file. Please ensure the document contains student USNs and their corresponding CGPA / SGPA marks.');
  }

  // Cross-reference with existing students in DB and apply updates
  const processedRecords = [];
  let updatedCount = 0;
  let unmatchedCount = 0;

  for (const rec of parsedRecords) {
    const cleanUsn = rec.usn.toUpperCase().trim();
    const cgpa = parseFloat((rec.cgpa || 0).toFixed(2));
    const sgpa = parseFloat((rec.sgpa || 0).toFixed(2));

    let matchedStudent = null;

    try {
      // Check if student exists in DB
      const findRes = await db.query(
        `SELECT usn, name, semester, section, department, cgpa FROM students WHERE UPPER(usn) = $1 LIMIT 1`,
        [cleanUsn]
      );

      if (findRes.rows.length > 0) {
        matchedStudent = findRes.rows[0];

        if (!options.dryRun) {
          // Update CGPA and SGPA in database
          await db.query(
            `UPDATE students 
             SET cgpa = $1, sgpa = $2 
             WHERE UPPER(usn) = $3`,
            [cgpa, sgpa, cleanUsn]
          );
        }
        updatedCount++;
      } else {
        // Check in-memory fallback students if DB does not have this record
        try {
          const adminStudentService = require('./adminStudent.service');
          const fbStudent = options.dryRun
            ? adminStudentService.fallbackStudents.find(s => s.usn && s.usn.toUpperCase() === cleanUsn)
            : adminStudentService.updateStudentCgpaInMemory(cleanUsn, cgpa, sgpa);
          if (fbStudent) {
            matchedStudent = fbStudent;
            updatedCount++;
          } else {
            unmatchedCount++;
          }
        } catch (_) {
          unmatchedCount++;
        }
      }
    } catch (dbErr) {
      // Fallback in-memory update when DB is unreachable
      try {
        const adminStudentService = require('./adminStudent.service');
        const fbStudent = options.dryRun
          ? adminStudentService.fallbackStudents.find(s => s.usn && s.usn.toUpperCase() === cleanUsn)
          : adminStudentService.updateStudentCgpaInMemory(cleanUsn, cgpa, sgpa);
        if (fbStudent) {
          matchedStudent = fbStudent;
          updatedCount++;
        } else {
          unmatchedCount++;
        }
      } catch (_) {
        unmatchedCount++;
      }
    }

    processedRecords.push({
      usn: cleanUsn,
      name: (matchedStudent && matchedStudent.name) || rec.name || 'Student',
      semester: (matchedStudent && matchedStudent.semester) || null,
      section: (matchedStudent && matchedStudent.section) || null,
      department: (matchedStudent && matchedStudent.department) || null,
      previous_cgpa: matchedStudent ? parseFloat(matchedStudent.cgpa || 0).toFixed(2) : '0.00',
      cgpa: cgpa.toFixed(2),
      sgpa: sgpa.toFixed(2),
      matched: !!matchedStudent
    });
  }

  // Record action in audit log if committed
  if (!options.dryRun && updatedCount > 0) {
    try {
      await db.query(
        `INSERT INTO audit_log (user_identifier, action, affected_record)
         VALUES ($1, 'RESULTS_PDF_UPLOADED', $2)`,
        [userIdentifier, `File: ${filename} | Updated CGPA for ${updatedCount} students (${unmatchedCount} unmatched)`]
      );
    } catch (_) {}
  }

  return {
    success: true,
    filename,
    is_pdf: isPdf,
    total_pages: pdfInfo.numpages,
    total_detected: parsedRecords.length,
    updated_count: updatedCount,
    unmatched_count: unmatchedCount,
    dry_run: !!options.dryRun,
    records: processedRecords
  };
};

module.exports = {
  parseResultText,
  parseResultExcel,
  processResultsFile
};
