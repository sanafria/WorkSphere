/**
 * Admin Bulk Data Import Service
 * Handles Excel (.xlsx, .xls) and CSV parsing, intelligent column mapping,
 * duplicate verification, cohort semester resolution, database transaction execution,
 * and seamless fallback synchronization.
 */

const XLSX = require('xlsx');
const bcrypt = require('bcrypt');
const db = require('../config/db');
const adminStudentService = require('./adminStudent.service');
const adminFacultyService = require('./adminFaculty.service');
const { normalizeAcademicYear, parseSemesterValue } = require('../utils/academicYear');

const SALT_ROUNDS = 10;
const DEFAULT_STUDENT_PWD = 'Student@123';
const DEFAULT_FACULTY_PWD = 'dev123';

// In-memory fallback import history
let fallbackImportHistory = [];

/**
 * Standardize and normalize CSV/Excel header keys
 */
/**
 * Format Date of Birth value into clean DD-MM-YYYY or YYYY-MM-DD string
 */
const parseDateOfBirth = (raw) => {
  if (!raw) return '';
  const str = String(raw).trim();
  if (!str) return '';

  // Excel numeric serial date code
  if (/^\d{4,5}(\.\d+)?$/.test(str)) {
    const num = parseFloat(str);
    const date = new Date(Math.round((num - 25569) * 86400 * 1000));
    if (!isNaN(date.getTime())) {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      const d = String(date.getDate()).padStart(2, '0');
      return `${d}-${m}-${y}`;
    }
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const dmyMatch = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, '0');
    const m = dmyMatch[2].padStart(2, '0');
    const y = dmyMatch[3];
    return `${d}-${m}-${y}`;
  }

  // YYYY-MM-DD
  const ymdMatch = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (ymdMatch) {
    const y = ymdMatch[1];
    const m = ymdMatch[2].padStart(2, '0');
    const d = ymdMatch[3].padStart(2, '0');
    return `${d}-${m}-${y}`;
  }

  return str;
};

const normalizeKey = (key) => {
  if (!key) return '';
  const cleaned = key.toString().trim().toLowerCase().replace(/[\s\-_.]+/g, '');
  // Date of Birth (including "Date of Birth (As per 10th Markscard)")
  if (
    cleaned.includes('dob') || 
    cleaned.includes('dateofbirth') || 
    cleaned.includes('birthdate') || 
    cleaned.includes('bday') || 
    cleaned.includes('10thmarkscard') || 
    cleaned.includes('10thmarks') || 
    cleaned.includes('markscard') ||
    cleaned.includes('birth') ||
    key.toString().toLowerCase().includes('date of birth') || 
    key.toString().toLowerCase().includes('dob') || 
    key.toString().toLowerCase().includes('10th markscard') || 
    key.toString().toLowerCase().includes('10th marks card')
  ) return 'dob';

  // Date of Joining
  if (
    cleaned.includes('joiningdate') ||
    cleaned.includes('dateofjoining') ||
    cleaned.includes('doj') ||
    cleaned.includes('joining') ||
    key.toString().toLowerCase().includes('date of joining') ||
    key.toString().toLowerCase().includes('joining date')
  ) return 'joining_date';

  if (cleaned.includes('usn') || cleaned.includes('rollno') || cleaned.includes('rollnumber') || cleaned.includes('regno') || cleaned.includes('registrationno') || cleaned.includes('seatno') || cleaned.includes('studentid')) return 'usn';
  if (cleaned.includes('facid') || cleaned.includes('facultyid') || cleaned.includes('empid') || cleaned.includes('empcode') || cleaned.includes('employeecode') || cleaned.includes('employeeid') || cleaned.includes('teacherid') || cleaned === 'fid') return 'faculty_id';
  if (cleaned.includes('facultydept') || cleaned.includes('instructor_dept')) return 'faculty_dept';
  if (cleaned.includes('courseinstructorname') || cleaned.includes('instructorname') || cleaned.includes('nameoffaculty') || cleaned.includes('facultyhandling') || cleaned.includes('facultyname')) return 'faculty_name';
  if (cleaned.includes('professionalcore') || cleaned.includes('coursetype') || cleaned.includes('subjecttype') || cleaned.includes('category')) return 'course_type';
  if (cleaned.includes('ug/pg') || cleaned === 'ugpg' || cleaned.includes('programlevel')) return 'program_level';
  if (cleaned.includes('seeduration')) return 'see_duration_hrs';
  if (cleaned.includes('seemaxmarks') || cleaned.includes('maxmarks')) return 'see_max_marks';
  if (cleaned.includes('studentsregistered') || cleaned.includes('noofstudents')) return 'registered_students_count';
  if (cleaned.includes('coursecode') || cleaned.includes('subjectcode') || cleaned === 'subcode' || cleaned === 'code') return 'code';
  if (cleaned.includes('coursetitle') || cleaned.includes('subjecttitle') || cleaned.includes('coursename') || cleaned.includes('subjectname') || cleaned === 'title') return 'name';
  if (cleaned.includes('credit')) return 'credits';
  if (cleaned.includes('hour') || cleaned.includes('weeklyhour') || cleaned.includes('hoursperweek') || cleaned === 'hpw') return 'hours_per_week';
  if (cleaned === 'name' || cleaned.includes('studentname')) return 'name';
  if (cleaned.includes('email') || cleaned.includes('mail')) return 'email';
  if (cleaned.includes('phone') || cleaned.includes('mobile') || cleaned.includes('contact') || cleaned.includes('cell')) return 'phone';
  if (cleaned.includes('academicyear') || cleaned.includes('batch') || cleaned.includes('session') || cleaned === 'ay') return 'academic_year';
  if (cleaned.includes('sem') || cleaned.includes('term')) return 'semester';
  if (cleaned.includes('year') || cleaned === 'yr') return 'year';
  if (cleaned === 'sec' || cleaned === 'section' || cleaned === 'div' || cleaned === 'division') return 'section';
  if (cleaned.includes('dept') || cleaned.includes('branch') || cleaned.includes('stream') || cleaned.includes('program') || cleaned.includes('department')) return 'department';
  if (cleaned.includes('capacity') || cleaned.includes('menteecapacity')) return 'mentee_capacity';
  if (cleaned.includes('desig') || cleaned.includes('post') || cleaned.includes('role')) return 'designation';
  if (cleaned.includes('qualif') || cleaned.includes('degree')) return 'qualification';
  if (cleaned.includes('exp')) return 'experience_years';

  return cleaned;
};

/**
 * Detect academic year mentioned in top banner rows of a sheet (e.g. "Academic Year: 2025 - 26")
 */
const extractBannerAcademicYear = (matrixRows) => {
  for (let i = 0; i < Math.min(matrixRows.length, 8); i++) {
    const line = (matrixRows[i] || []).map(c => String(c || '')).join(' ');
    const m = line.match(/academic\s*year\s*[:\-]?\s*(\d{4}\s*[-/]\s*\d{2,4})/i);
    if (m && m[1]) {
      return normalizeAcademicYear(m[1]);
    }
  }
  return null;
};

/**
 * Find the real header row index in a sheet matrix (handles banner rows before headers)
 */
const findHeaderRowIndex = (matrixRows) => {
  const headerKeywords = ['usn', 'rollno', 'coursecode', 'subjectcode', 'empcode', 'facultyid', 'nameofthestudent', 'coursetitle', 'slno'];
  for (let i = 0; i < Math.min(matrixRows.length, 12); i++) {
    const cells = (matrixRows[i] || []).map(c => String(c || '').toLowerCase().replace(/[\s\-_.]+/g, ''));
    const nonEmpty = cells.filter(Boolean);
    if (nonEmpty.length < 2) continue;
    const hits = cells.filter(c => headerKeywords.some(kw => c.includes(kw))).length;
    if (hits >= 2 || (hits >= 1 && nonEmpty.length >= 4)) {
      return i;
    }
  }
  return 0;
};

/**
 * Parse rows from buffer, raw string, or JSON records array
 */
const parseInputRows = (input) => {
  if (Array.isArray(input)) {
    return input.map(row => {
      const cleaned = {};
      for (const [k, v] of Object.entries(row)) {
        const normKey = normalizeKey(k);
        const valStr = (v !== null && v !== undefined) ? String(v).trim() : '';
        if (valStr || !cleaned[normKey]) {
          cleaned[normKey] = valStr;
        }
      }
      return cleaned;
    });
  }

  if (!input) return [];

  try {
    let workbook;
    if (typeof input === 'string') {
      // Check if binary / zip (xlsx) string
      if (input.startsWith('PK') || input.includes('\0')) {
        workbook = XLSX.read(Buffer.from(input, 'binary'), { type: 'buffer' });
      } else {
        // Plain CSV or text
        workbook = XLSX.read(input, { type: 'string' });
      }
    } else {
      workbook = XLSX.read(input, { type: 'buffer' });
    }

    const firstSheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[firstSheetName];
    const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    if (!matrix || matrix.length === 0) return [];

    const bannerAY = extractBannerAcademicYear(matrix);
    const headerIdx = findHeaderRowIndex(matrix);
    const headers = (matrix[headerIdx] || []).map(h => normalizeKey(h));
    const parsed = [];

    for (let r = headerIdx + 1; r < matrix.length; r++) {
      const rowArr = matrix[r] || [];
      const nonEmptyCount = rowArr.filter(c => String(c || '').trim() !== '').length;
      if (nonEmptyCount === 0) continue;

      const joined = rowArr.map(c => String(c || '').trim()).join(' ').toLowerCase();
      if (nonEmptyCount <= 2 && (joined.includes('hod signature') || joined.includes('hod ise'))) continue;

      const cleaned = {};
      headers.forEach((normKey, idx) => {
        if (!normKey) return;
        const val = rowArr[idx];
        const valStr = (val !== null && val !== undefined) ? String(val).trim() : '';
        if (valStr || !cleaned[normKey]) {
          cleaned[normKey] = valStr;
        }
      });
      if (bannerAY && !cleaned.academic_year) {
        cleaned.academic_year = bannerAY;
      }
      parsed.push(cleaned);
    }

    return parsed;
  } catch (err) {
    // Plain line-split CSV fallback
    if (typeof input === 'string') {
      const lines = input.trim().split(/\r?\n/).filter(l => l.trim().length > 0);
      if (lines.length <= 1) return [];
      const headers = lines[0].split(',').map(h => normalizeKey(h.trim().replace(/^"|"$/g, '')));
      return lines.slice(1).map(line => {
        const cols = line.split(',').map(c => c.trim().replace(/^"|"$/g, ''));
        const obj = {};
        headers.forEach((h, idx) => {
          obj[h] = cols[idx] !== undefined ? String(cols[idx]).trim() : '';
        });
        return obj;
      });
    }
    throw new Error(`Failed to parse file: ${err.message}`);
  }
};

/**
 * Helper to compute semester and year of study
 */
const resolveStudentYearAndSemester = (row, targetYear = null) => {
  let semester = parseInt(row.semester, 10);
  const yearRaw = (row.year || targetYear || '').toString().toLowerCase().trim();

  if (!semester || isNaN(semester)) {
    if (yearRaw.includes('1') || yearRaw.includes('first')) semester = 1;
    else if (yearRaw.includes('2') || yearRaw.includes('second')) semester = 3;
    else if (yearRaw.includes('3') || yearRaw.includes('third')) semester = 5;
    else if (yearRaw.includes('4') || yearRaw.includes('fourth')) semester = 7;
    else semester = 1;
  }

  // Ensure semester within 1 to 8
  if (semester < 1 || semester > 8) semester = 1;

  let yearLabel = '1st Year';
  if (semester === 1 || semester === 2) yearLabel = '1st Year';
  else if (semester === 3 || semester === 4) yearLabel = '2nd Year';
  else if (semester === 5 || semester === 6) yearLabel = '3rd Year';
  else if (semester === 7 || semester === 8) yearLabel = '4th Year';

  return { semester, yearLabel };
};

/**
 * Bulk import students (supports Excel sheets, CSV, or records array)
 */
const importStudents = async (fileInput, filename = 'students_upload.xlsx', adminUser = 'admin', options = {}) => {
  const targetYear = options.targetYear || null;
  const rows = parseInputRows(fileInput);

  if (rows.length === 0) {
    throw new Error('Uploaded file is empty or contains no parseable records.');
  }

  const validRows = [];
  const errors = [];
  const seenUsns = new Set();
  const seenEmails = new Set();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2;
    const usn = String(row.usn || row.roll_number || '').toUpperCase().trim();
    const email = String(row.email || (usn ? `${usn.toLowerCase()}@sdmcet.ac.in` : '')).toLowerCase().trim();
    const name = String(row.name || '').trim();
    const phone = String(row.phone || '').trim();
    const section = String(row.section || 'A').toUpperCase().trim();
    const department = String(row.department || 'Information Science & Engineering').trim();
    const academic_year = String(row.academic_year || '2026-2027').trim();
    const dob = parseDateOfBirth(row.dob || row.date_of_birth || row['date of birth'] || '');

    const { semester, yearLabel } = resolveStudentYearAndSemester(row, targetYear);

    if (!usn || !name) {
      errors.push({ row: rowNum, error: 'Missing required USN or Name' });
      continue;
    }

    // Phone number validation: if provided, must be exactly 10 digits
    let cleanPhone = '';
    if (phone) {
      const digits = phone.replace(/\D/g, '');
      const normalized = (digits.length === 12 && digits.startsWith('91')) ? digits.slice(2) : digits;
      if (normalized.length !== 10) {
        errors.push({ row: rowNum, usn, error: `Invalid Phone Number '${phone}': must be exactly 10 digits.` });
        continue;
      }
      cleanPhone = normalized;
    }

    if (seenUsns.has(usn)) {
      errors.push({ row: rowNum, usn, error: `Duplicate USN in file: '${usn}'` });
      continue;
    }
    if (seenEmails.has(email)) {
      errors.push({ row: rowNum, usn, error: `Duplicate Email in file: '${email}'` });
      continue;
    }

    seenUsns.add(usn);
    seenEmails.add(email);
    validRows.push({
      usn,
      name,
      email,
      phone: cleanPhone,
      dob,
      semester,
      section,
      department,
      academic_year,
      year_of_study: yearLabel
    });
  }

  let dbSuccessCount = 0;
  let dbFailureCount = errors.length;
  let newImportId = fallbackImportHistory.length + 1;

  // Try DB persistence
  try {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const defaultHash = await bcrypt.hash(DEFAULT_STUDENT_PWD, SALT_ROUNDS);

      for (const item of validRows) {
        const dbCheck = await client.query(
          `SELECT identifier, email FROM users WHERE identifier = $1 OR email = $2`,
          [item.usn, item.email]
        );

        if (dbCheck.rows.length > 0) {
          // Already exists in DB - update semester/section
          await client.query(
            `UPDATE students 
             SET name = $1, semester = $2, section = $3, academic_year = $4, phone = COALESCE(NULLIF($5, ''), phone), dob = COALESCE(NULLIF($6, ''), dob) 
             WHERE usn = $7`,
            [item.name, item.semester, item.section, item.academic_year, item.phone || '', item.dob || '', item.usn]
          );
          dbSuccessCount++;
          continue;
        }

        const userRes = await client.query(
          `INSERT INTO users (identifier, name, email, password_hash, role, is_active)
           VALUES ($1, $2, $3, $4, 'student', true)
           RETURNING user_id`,
          [item.usn, item.name, item.email, defaultHash]
        );
        const userId = userRes.rows[0].user_id;

        await client.query(
          `INSERT INTO students (usn, roll_number, user_id, name, department, semester, section, email, phone, dob, status, academic_year)
           VALUES ($1, $1, $2, $3, $4, $5, $6, $7, $8, $9, 'Active', $10)`,
          [item.usn, userId, item.name, item.department, item.semester, item.section, item.email, item.phone || '', item.dob || '', item.academic_year]
        );

        dbSuccessCount++;
      }

      const historyStatus = dbFailureCount === 0 ? 'Completed' : (dbSuccessCount > 0 ? 'Partial' : 'Failed');
      const histRes = await client.query(
        `INSERT INTO import_history (import_type, filename, total_rows, success_count, failure_count, status, errors)
         VALUES ('students', $1, $2, $3, $4, $5, $6)
         RETURNING import_id`,
        [filename, rows.length, dbSuccessCount, dbFailureCount, historyStatus, JSON.stringify(errors)]
      );

      if (histRes.rows.length > 0) {
        newImportId = histRes.rows[0].import_id;
      }

      await client.query('COMMIT');
    } catch (dbErr) {
      await client.query('ROLLBACK');
      console.warn('[adminImport.service] DB commit error, continuing with fallback sync:', dbErr.message);
    } finally {
      client.release();
    }
  } catch (poolErr) {
    console.warn('[adminImport.service] DB pool offline, proceeding with fallback sync:', poolErr.message);
  }

  // Sync with in-memory student cohort in adminStudent.service
  adminStudentService.addFallbackStudents(validRows);

  const finalSuccess = dbSuccessCount > 0 ? dbSuccessCount : validRows.length;
  const finalStatus = errors.length === 0 ? 'Completed' : (finalSuccess > 0 ? 'Partial' : 'Failed');

  // Record in fallback history
  const historyRecord = {
    import_id: newImportId,
    import_type: 'students',
    filename,
    total_rows: rows.length,
    success_count: finalSuccess,
    failure_count: errors.length,
    status: finalStatus,
    created_at: new Date().toISOString(),
    imported_at: new Date().toISOString(),
    imported_by_name: typeof adminUser === 'string' ? adminUser : (adminUser?.name || 'System Administrator')
  };
  fallbackImportHistory.unshift(historyRecord);

  return {
    import_id: newImportId,
    total_rows: rows.length,
    success_count: finalSuccess,
    failure_count: errors.length,
    status: finalStatus,
    records: validRows,
    errors
  };
};

/**
 * Bulk import faculty (supports Excel sheets, CSV, or records array)
 */
const importFaculty = async (fileInput, filename = 'faculty_upload.xlsx', adminUser = 'admin') => {
  const rows = parseInputRows(fileInput);

  if (rows.length === 0) {
    throw new Error('Uploaded file is empty or contains no parseable records.');
  }

  const validRows = [];
  const errors = [];
  const seenIds = new Set();
  const seenEmails = new Set();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2;
    let facId = String(row.faculty_id || row.facid || row.employee_id || row.empid || '').toUpperCase().trim();
    const email = String(row.email || '').toLowerCase().trim();
    const name = String(row.name || '').trim();
    const phone = String(row.phone || '').trim();
    const dob = parseDateOfBirth(row.dob || row.date_of_birth || '');
    const joining_date = parseDateOfBirth(row.joining_date || row.date_of_joining || '');
    const department = String(row.department || 'Information Science & Engineering').trim();
    const designation = String(row.designation || 'Assistant Professor').trim();
    const qualification = String(row.qualification || 'M.Tech').trim();
    const experience_years = parseInt(row.experience_years, 10) || 5;
    const capacity = parseInt(row.mentee_capacity, 10) || 15;

    if (!name || !email) {
      errors.push({ row: rowNum, error: 'Missing required Name or Email' });
      continue;
    }

    if (!facId) {
      facId = `FAC-${String(validRows.length + 10).padStart(2, '0')}`;
    }

    if (seenIds.has(facId)) {
      errors.push({ row: rowNum, faculty_id: facId, error: `Duplicate Faculty ID in file: '${facId}'` });
      continue;
    }
    if (seenEmails.has(email)) {
      errors.push({ row: rowNum, faculty_id: facId, error: `Duplicate Email in file: '${email}'` });
      continue;
    }

    seenIds.add(facId);
    seenEmails.add(email);
    validRows.push({
      faculty_id: facId,
      name,
      email,
      phone,
      dob,
      joining_date,
      department,
      designation,
      qualification,
      experience_years,
      mentee_capacity: capacity
    });
  }

  let dbSuccessCount = 0;
  let dbFailureCount = errors.length;
  let newImportId = fallbackImportHistory.length + 1;

  try {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const defaultHash = await bcrypt.hash(DEFAULT_FACULTY_PWD, SALT_ROUNDS);

      for (const item of validRows) {
        const dbCheck = await client.query(
          `SELECT identifier, email FROM users WHERE identifier = $1 OR email = $2`,
          [item.faculty_id, item.email]
        );

        if (dbCheck.rows.length > 0) {
          dbSuccessCount++;
          continue;
        }

        const userRes = await client.query(
          `INSERT INTO users (identifier, name, email, password_hash, role, is_active)
           VALUES ($1, $2, $3, $4, 'faculty', true)
           RETURNING user_id`,
          [item.faculty_id, item.name, item.email, defaultHash]
        );
        const userId = userRes.rows[0].user_id;

        await client.query(
          `INSERT INTO faculty (faculty_id, user_id, name, email, department, phone, dob, joining_date, designation, qualification, experience_years, mentee_capacity, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'Active')`,
          [item.faculty_id, userId, item.name, item.email, item.department, item.phone || '', item.dob || '', item.joining_date || '', item.designation || 'Assistant Professor', item.qualification || 'M.Tech / Ph.D', item.experience_years || 5, item.mentee_capacity || 15]
        );

        dbSuccessCount++;
      }

      const historyStatus = dbFailureCount === 0 ? 'Completed' : (dbSuccessCount > 0 ? 'Partial' : 'Failed');
      const histRes = await client.query(
        `INSERT INTO import_history (import_type, filename, total_rows, success_count, failure_count, status, errors)
         VALUES ('faculty', $1, $2, $3, $4, $5, $6)
         RETURNING import_id`,
        [filename, rows.length, dbSuccessCount, dbFailureCount, historyStatus, JSON.stringify(errors)]
      );

      if (histRes.rows.length > 0) {
        newImportId = histRes.rows[0].import_id;
      }

      await client.query('COMMIT');
    } catch (dbErr) {
      await client.query('ROLLBACK');
      console.warn('[adminImport.service] DB faculty import error, fallback sync:', dbErr.message);
    } finally {
      client.release();
    }
  } catch (poolErr) {
    console.warn('[adminImport.service] DB pool offline, proceeding with fallback sync:', poolErr.message);
  }

  // Sync with in-memory faculty roster if helper exists
  if (adminFacultyService && typeof adminFacultyService.addFallbackFaculty === 'function') {
    adminFacultyService.addFallbackFaculty(validRows);
  }

  const finalSuccess = dbSuccessCount > 0 ? dbSuccessCount : validRows.length;
  const finalStatus = errors.length === 0 ? 'Completed' : (finalSuccess > 0 ? 'Partial' : 'Failed');

  const historyRecord = {
    import_id: newImportId,
    import_type: 'faculty',
    filename,
    total_rows: rows.length,
    success_count: finalSuccess,
    failure_count: errors.length,
    status: finalStatus,
    created_at: new Date().toISOString(),
    imported_at: new Date().toISOString(),
    imported_by_name: typeof adminUser === 'string' ? adminUser : (adminUser?.name || 'System Administrator')
  };
  fallbackImportHistory.unshift(historyRecord);

  return {
    import_id: newImportId,
    total_rows: rows.length,
    success_count: finalSuccess,
    failure_count: errors.length,
    status: finalStatus,
    records: validRows,
    errors
  };
};

const normalizeImportedCourseType = (rawType, code, name) => {
  const t = String(rawType || '').toLowerCase().trim();
  const c = String(code || '').toUpperCase();
  const n = String(name || '').toLowerCase();
  if (t.includes('lab') || c.includes('UISL') || n.includes('laboratory') || n.endsWith(' lab')) return 'Laboratory';
  if (t.includes('open') || c.includes('UISO') || c.includes('UIS0')) return 'Open Elective';
  if (t.includes('program') || t.includes('professional elective') || c.includes('UISE')) return 'Program Elective';
  if (t.includes('core')) return 'Core';
  return 'Core';
};

/**
 * Bulk Import Subjects / Course Catalog (Multi-Year + Optional Faculty Allocation Sync)
 * Fields: Course Code, Title, Credits (numeric / Audit / weeks), Sem (Arabic or Roman),
 *         Academic Year, Emp. Code, Course Instructor Name, SEE Duration/Marks, Faculty Dept.
 */
const importSubjects = async (input, filename = 'subjects_upload.xlsx', adminUser = 'admin', options = {}) => {
  const rows = parseInputRows(input);
  if (!rows || rows.length === 0) {
    throw new Error('No valid subject rows found in file');
  }

  const validRows = [];
  const errors = [];
  const seenKeys = new Set();
  const defaultYear = normalizeAcademicYear(options.academicYear) || '2026-2027';
  const targetSem = options.targetSemester ? parseSemesterValue(options.targetSemester) : null;
  const targetSec = options.targetSection ? String(options.targetSection).toUpperCase().trim().slice(0, 1) : null;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2;

    const code = String(row.code || row.course_code || row.subject_code || '').toUpperCase().replace(/\s+/g, ' ').trim();
    const name = String(row.name || row.title || row.course_title || row.subject_name || '').replace(/\s+/g, ' ').trim();

    if (!code && !name) continue;
    if (!code) {
      errors.push({ row: rowNum, error: 'Missing Course Code' });
      continue;
    }
    if (!name) {
      errors.push({ row: rowNum, code, error: 'Missing Course Title / Name' });
      continue;
    }

    // Credits (supports numeric, 'Audit', '12 weeks', '4 weeks', '-')
    const rawCreditStr = String(row.credits || row.credit || '').trim();
    const isAudit = /audit/i.test(rawCreditStr);
    const hasWeeks = /week/i.test(rawCreditStr);
    let credits = 4;
    let credits_display = rawCreditStr || '4';
    if (isAudit) {
      credits = 0;
      credits_display = 'Audit';
    } else if (hasWeeks) {
      credits = 0;
      credits_display = rawCreditStr;
    } else if (rawCreditStr && !Number.isNaN(parseInt(rawCreditStr, 10))) {
      credits = Math.max(0, parseInt(rawCreditStr, 10));
      credits_display = String(credits);
    } else if (!rawCreditStr) {
      credits = 0;
      credits_display = '0';
    }

    // Hours per week: defaults to credits (or 1 for audit/weeks if unspecified)
    const rawHours = parseInt(row.hours_per_week || row.weekly_hours || '', 10);
    const hours_per_week = !Number.isNaN(rawHours) ? rawHours : (credits > 0 ? credits : 1);

    // Determine Semester (Arabic 1-8 or Roman I-VIII, fallback to code pattern)
    let semester = parseSemesterValue(row.semester || row.sem);
    if (!semester) {
      if (targetSem && targetSem >= 1 && targetSem <= 8) {
        semester = targetSem;
      } else {
        const match = code.match(/[A-Z]+(\d)[0-9]/i);
        semester = (match && match[1]) ? parseInt(match[1], 10) : 5;
      }
    }
    // Auto-correct Sem 8 codes like 22UISL800/801/802 if labeled VII in sheet
    if (semester === 7 && /UISL?80\d/i.test(code)) {
      semester = 8;
    }

    // Section: defaults to targetSec or 'A'
    const section = String(row.section || targetSec || 'A').toUpperCase().trim().slice(0, 1) || 'A';
    const academic_year = normalizeAcademicYear(row.academic_year) || defaultYear;
    const course_type = normalizeImportedCourseType(row.course_type, code, name);
    const program_level = String(row.program_level || 'UG').trim().toUpperCase().slice(0, 20) || 'UG';
    const seeDurParsed = parseFloat(row.see_duration_hrs);
    const see_duration_hrs = !Number.isNaN(seeDurParsed) ? seeDurParsed : null;
    const seeMarksParsed = parseInt(row.see_max_marks, 10);
    const see_max_marks = !Number.isNaN(seeMarksParsed) ? seeMarksParsed : null;
    const faculty_dept = String(row.faculty_dept || 'Information Science & Engineering').trim().slice(0, 100);
    const regParsed = parseInt(String(row.registered_students_count || '').split('/')[0], 10);
    const registered_students_count = !Number.isNaN(regParsed) ? regParsed : null;

    // Parse instructor IDs and names (supports slash/comma/newline separated co-instructors)
    const rawEmpCodes = String(row.faculty_id || '').split(/[/,\n]+/).map(s => s.trim()).filter(s => s && s !== '-');
    const rawFacNames = String(row.faculty_name || '').split(/[/,\n]+/).map(s => s.replace(/\(\s*I\/C\s*\)/gi, '').trim()).filter(Boolean);

    const uniqueKey = `${code}-${semester}-${section}-${course_type}-${academic_year}`;
    if (seenKeys.has(uniqueKey)) {
      errors.push({ row: rowNum, code, error: `Duplicate subject '${code}' for Sem ${semester} Sec ${section} (${academic_year}) in file` });
      continue;
    }
    seenKeys.add(uniqueKey);

    validRows.push({
      code,
      name,
      credits,
      credits_display,
      is_audit: isAudit,
      hours_per_week,
      semester,
      section,
      academic_year,
      course_type,
      program_level,
      see_duration_hrs,
      see_max_marks,
      faculty_dept,
      registered_students_count,
      faculty_ids: rawEmpCodes,
      faculty_names: rawFacNames
    });
  }

  let dbSuccessCount = 0;
  let dbFailureCount = errors.length;
  let newImportId = fallbackImportHistory.length + 1;

  // DB persistence
  try {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const defaultFacHash = await bcrypt.hash(DEFAULT_FACULTY_PWD, SALT_ROUNDS);

      for (const item of validRows) {
        const primaryFacId = item.faculty_ids[0] || null;

        // Ensure referenced faculty IDs exist (creates lightweight service-dept profile for external faculty like MATT13, CHDT12)
        for (let idx = 0; idx < item.faculty_ids.length; idx++) {
          const fid = item.faculty_ids[idx];
          const fname = item.faculty_names[idx] || item.faculty_names[0] || fid;
          const facCheck = await client.query('SELECT faculty_id FROM faculty WHERE faculty_id = $1 LIMIT 1', [fid]);
          if (facCheck.rows.length === 0) {
            const safeEmail = `${fid.toLowerCase().replace(/[^a-z0-9]/g, '')}@sdmcet.ac.in`;
            let uid;
            const uCheck = await client.query('SELECT user_id FROM users WHERE identifier = $1 OR email = $2 LIMIT 1', [fid, safeEmail]);
            if (uCheck.rows.length > 0) {
              uid = uCheck.rows[0].user_id;
            } else {
              const uIns = await client.query(
                `INSERT INTO users (identifier, name, email, password_hash, role, is_active)
                 VALUES ($1, $2, $3, $4, 'faculty', true) RETURNING user_id`,
                [fid, fname, safeEmail, defaultFacHash]
              );
              uid = uIns.rows[0].user_id;
            }
            await client.query(
              `INSERT INTO faculty (faculty_id, user_id, name, email, department, designation, status)
               VALUES ($1, $2, $3, $4, $5, 'External / Service Dept Faculty', 'Active')
               ON CONFLICT (faculty_id) DO NOTHING`,
              [fid, uid, fname, safeEmail, item.faculty_dept || 'Other Department']
            );
          }
        }

        const subRes = await client.query(
          `INSERT INTO subjects (code, name, semester, section, credits, credits_display, is_audit, hours_per_week, academic_year, course_type, program_level, see_duration_hrs, see_max_marks, faculty_dept, registered_students_count, assigned_faculty_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
           ON CONFLICT (code, semester, section, course_type, academic_year)
           DO UPDATE SET
             name = EXCLUDED.name,
             credits = EXCLUDED.credits,
             credits_display = EXCLUDED.credits_display,
             is_audit = EXCLUDED.is_audit,
             hours_per_week = EXCLUDED.hours_per_week,
             program_level = EXCLUDED.program_level,
             see_duration_hrs = COALESCE(EXCLUDED.see_duration_hrs, subjects.see_duration_hrs),
             see_max_marks = COALESCE(EXCLUDED.see_max_marks, subjects.see_max_marks),
             faculty_dept = COALESCE(EXCLUDED.faculty_dept, subjects.faculty_dept),
             registered_students_count = COALESCE(EXCLUDED.registered_students_count, subjects.registered_students_count),
             assigned_faculty_id = COALESCE(EXCLUDED.assigned_faculty_id, subjects.assigned_faculty_id)
           RETURNING subject_id`,
          [
            item.code, item.name, item.semester, item.section, item.credits, item.credits_display,
            item.is_audit, item.hours_per_week, item.academic_year, item.course_type,
            item.program_level, item.see_duration_hrs, item.see_max_marks, item.faculty_dept,
            item.registered_students_count, primaryFacId
          ]
        );

        const subjectId = subRes.rows[0]?.subject_id;
        if (subjectId && item.faculty_ids.length > 0) {
          const primaryId = item.faculty_ids[0];
          const secondId = item.faculty_ids[1] || null;
          await client.query(
            `INSERT INTO subject_allocations (subject_id, faculty_id, assistant_faculty_id, role, faculty_name, faculty_dept, academic_year, semester, section)
             VALUES ($1, $2, $3, 'Course Incharge', $4, $5, $6, $7, $8)
             ON CONFLICT (subject_id, faculty_id, academic_year, semester, section)
             DO UPDATE SET
               assistant_faculty_id = COALESCE(EXCLUDED.assistant_faculty_id, subject_allocations.assistant_faculty_id),
               faculty_name = COALESCE(EXCLUDED.faculty_name, subject_allocations.faculty_name),
               faculty_dept = COALESCE(EXCLUDED.faculty_dept, subject_allocations.faculty_dept)`,
            [subjectId, primaryId, secondId, item.faculty_names[0] || null, item.faculty_dept, item.academic_year, item.semester, item.section]
          );
          for (let idx = 2; idx < item.faculty_ids.length; idx++) {
            await client.query(
              `INSERT INTO subject_allocations (subject_id, faculty_id, assistant_faculty_id, role, faculty_name, faculty_dept, academic_year, semester, section)
               VALUES ($1, $2, NULL, 'Co-Instructor', $3, $4, $5, $6, $7)
               ON CONFLICT (subject_id, faculty_id, academic_year, semester, section) DO NOTHING`,
              [subjectId, item.faculty_ids[idx], item.faculty_names[idx] || null, item.faculty_dept, item.academic_year, item.semester, item.section]
            );
          }
        }
        dbSuccessCount++;
      }

      const historyStatus = dbFailureCount === 0 ? 'Completed' : (dbSuccessCount > 0 ? 'Partial' : 'Failed');
      const histRes = await client.query(
        `INSERT INTO import_history (import_type, filename, total_rows, success_count, failure_count, status, errors)
         VALUES ('subjects', $1, $2, $3, $4, $5, $6)
         RETURNING import_id`,
        [filename, rows.length, dbSuccessCount, dbFailureCount, historyStatus, JSON.stringify(errors)]
      );

      if (histRes.rows.length > 0) {
        newImportId = histRes.rows[0].import_id;
      }

      await client.query('COMMIT');
    } catch (dbErr) {
      await client.query('ROLLBACK');
      throw dbErr;
    } finally {
      client.release();
    }
  } catch (poolErr) {
    console.warn('[adminImport.service] DB pool offline, proceeding with fallback sync:', poolErr.message);
  }

  const finalSuccess = dbSuccessCount > 0 ? dbSuccessCount : validRows.length;
  const finalStatus = errors.length === 0 ? 'Completed' : (finalSuccess > 0 ? 'Partial' : 'Failed');

  const historyRecord = {
    import_id: newImportId,
    import_type: 'subjects',
    filename,
    total_rows: rows.length,
    success_count: finalSuccess,
    failure_count: errors.length,
    status: finalStatus,
    created_at: new Date().toISOString(),
    imported_at: new Date().toISOString(),
    imported_by_name: typeof adminUser === 'string' ? adminUser : (adminUser?.name || 'System Administrator')
  };
  fallbackImportHistory.unshift(historyRecord);

  return {
    import_id: newImportId,
    total_rows: rows.length,
    success_count: finalSuccess,
    failure_count: errors.length,
    status: finalStatus,
    records: validRows,
    errors
  };
};

/**
 * Get import history log
 */
const getImportHistory = async () => {
  try {
    const res = await db.query(
      `SELECT h.import_id, h.import_type, h.filename, h.total_rows, h.success_count, h.failure_count, h.status, h.created_at,
              COALESCE(u.name, 'System Administrator') AS imported_by_name
       FROM import_history h
       LEFT JOIN users u ON h.imported_by = u.user_id
       ORDER BY h.created_at DESC`
    );
    if (res.rows.length > 0) {
      return res.rows;
    }
  } catch (err) {
    console.warn('[adminImport.service] getImportHistory live query failed, using fallback:', err.message);
  }
  return fallbackImportHistory;
};

/**
 * Get single import details by ID
 */
const getImportById = async (importId) => {
  try {
    const res = await db.query(
      `SELECT h.*, COALESCE(u.name, 'System Administrator') AS imported_by_name
       FROM import_history h
       LEFT JOIN users u ON h.imported_by = u.user_id
       WHERE h.import_id = $1`,
      [importId]
    );
    if (res.rows.length > 0) {
      return res.rows[0];
    }
  } catch (err) {
    console.warn('[adminImport.service] getImportById live query failed:', err.message);
  }

  const found = fallbackImportHistory.find(h => String(h.import_id) === String(importId));
  if (found) return found;

  const err = new Error(`Import record #${importId} not found.`);
  err.status = 404;
  throw err;
};

const importCareerHistory = async (inputData, filename = 'career_upload.xlsx', adminIdentifier = 'admin') => {
  const facultyTimelineService = require('./facultyTimeline.service');
  const rows = Array.isArray(inputData) ? inputData : parseInputRows(inputData, filename);
  const res = await facultyTimelineService.importCareerHistoryRows(rows);
  return {
    total_rows: rows.length,
    success_count: res.importedCount,
    failure_count: res.skippedCount,
    facultyUpdated: res.facultyUpdated,
    message: res.message
  };
};

module.exports = {
  importStudents,
  importStudentsCsv: importStudents,
  importFaculty,
  importFacultyCsv: importFaculty,
  importSubjects,
  importSubjectsCsv: importSubjects,
  importCareerHistory,
  getImportHistory,
  getImportById,
  normalizeKey,
  parseInputRows,
  resolveStudentYearAndSemester,
  fallbackImportHistory
};
