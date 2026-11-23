/**
 * Student Service
 * Handles business logic, file parsing (CSV & Excel), validation,
 * duplicate detection, and database transactions for student onboarding.
 */

const { Readable } = require('stream');
const csvParser = require('csv-parser');
const xlsx = require('xlsx');
const bcrypt = require('bcrypt');
const db = require('../config/db');

const SALT_ROUNDS = 10;
const DEFAULT_PASSWORD = 'Student@123';

/**
 * Normalize header/key names to standard fields
 * @param {string} key
 * @returns {string}
 */
const normalizeKey = (key) => {
  if (!key) return '';
  const cleaned = key.toString().trim().toLowerCase().replace(/[\s\-_]+/g, '');
  
  if (['name', 'studentname', 'fullname'].includes(cleaned)) return 'name';
  if (['email', 'emailid', 'emailaddress', 'mail'].includes(cleaned)) return 'email';
  if (['rollnumber', 'rollno', 'rollnum', 'usn', 'registrationno'].includes(cleaned)) return 'roll_number';
  if (['department', 'dept', 'branch', 'stream'].includes(cleaned)) return 'department';
  if (['semester', 'sem', 'currentsemester'].includes(cleaned)) return 'semester';
  
  return cleaned;
};

/**
 * Parse an uploaded CSV buffer using csv-parser
 * @param {Buffer} buffer
 * @returns {Promise<Array<object>>}
 */
const parseCSV = (buffer) => {
  return new Promise((resolve, reject) => {
    const rows = [];
    const stream = Readable.from(buffer);

    stream
      .pipe(csvParser({
        mapHeaders: ({ header }) => normalizeKey(header)
      }))
      .on('data', (data) => {
        // Trim string values
        const cleanRow = {};
        for (const [k, v] of Object.entries(data)) {
          cleanRow[k] = typeof v === 'string' ? v.trim() : v;
        }
        rows.push(cleanRow);
      })
      .on('end', () => resolve(rows))
      .on('error', (err) => reject(new Error(`CSV Parsing Failed: ${err.message}`)));
  });
};

/**
 * Parse an uploaded Excel buffer (.xlsx / .xls) using xlsx
 * @param {Buffer} buffer
 * @returns {Array<object>}
 */
const parseExcel = (buffer) => {
  try {
    const workbook = xlsx.read(buffer, { type: 'buffer' });
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('Excel workbook contains no sheets.');
    }

    const firstSheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[firstSheetName];
    const rawRows = xlsx.utils.sheet_to_json(sheet, { defval: '' });

    // Normalize keys for each row
    return rawRows.map((row) => {
      const cleanRow = {};
      for (const [k, v] of Object.entries(row)) {
        const normKey = normalizeKey(k);
        cleanRow[normKey] = typeof v === 'string' ? v.trim() : (v !== null && v !== undefined ? String(v).trim() : '');
      }
      return cleanRow;
    });
  } catch (err) {
    throw new Error(`Excel Parsing Failed: ${err.message}`);
  }
};

/**
 * Validate a student record row
 * @param {object} row
 * @param {number} rowNumber
 * @returns {{ isValid: boolean, error?: string, studentData?: object }}
 */
const validateStudentRow = (row, rowNumber) => {
  const name = (row.name || '').toString().trim();
  const email = (row.email || '').toString().trim().toLowerCase();
  const roll_number = (row.roll_number || '').toString().trim().toUpperCase();
  const department = (row.department || '').toString().trim();
  const semesterRaw = (row.semester !== undefined && row.semester !== null) ? String(row.semester).trim() : '';

  // Required field checks
  if (!name) {
    return { isValid: false, error: `Row ${rowNumber}: 'name' is required.` };
  }
  if (!email) {
    return { isValid: false, error: `Row ${rowNumber}: 'email' is required.` };
  }
  if (!roll_number) {
    return { isValid: false, error: `Row ${rowNumber}: 'roll_number' is required.` };
  }
  if (!department) {
    return { isValid: false, error: `Row ${rowNumber}: 'department' is required.` };
  }
  if (!semesterRaw) {
    return { isValid: false, error: `Row ${rowNumber}: 'semester' is required.` };
  }

  // Email format validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { isValid: false, error: `Row ${rowNumber}: Invalid email format '${email}'.` };
  }

  // Semester validation (1 to 8)
  const semester = parseInt(semesterRaw, 10);
  if (isNaN(semester) || semester < 1 || semester > 8) {
    return { isValid: false, error: `Row ${rowNumber}: 'semester' must be an integer between 1 and 8 (received '${semesterRaw}').` };
  }

  return {
    isValid: true,
    studentData: {
      name,
      email,
      roll_number,
      department,
      semester,
      rowNumber
    }
  };
};

/**
 * 1. Create a single student in a transaction
 * @param {object} params - { name, email, roll_number, department, semester, password, mentor_id }
 * @returns {Promise<object>} Created student record
 */
const createSingleStudent = async ({ name, email, roll_number, department, semester, password, mentor_id }) => {
  // Validate inputs
  if (!name || !email || !roll_number || !department || semester === undefined) {
    const error = new Error('Name, email, roll_number, department, and semester are required.');
    error.status = 400;
    throw error;
  }

  const trimmedName = name.trim();
  const trimmedEmail = email.trim().toLowerCase();
  const trimmedRollNumber = roll_number.trim().toUpperCase();
  const trimmedDept = department.trim();
  const parsedSemester = parseInt(semester, 10);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmedEmail)) {
    const error = new Error(`Invalid email format: ${trimmedEmail}`);
    error.status = 400;
    throw error;
  }

  if (isNaN(parsedSemester) || parsedSemester < 1 || parsedSemester > 8) {
    const error = new Error('Semester must be an integer between 1 and 8.');
    error.status = 400;
    throw error;
  }

  // Check for duplicate email in users table
  const emailCheck = await db.query(
    'SELECT user_id FROM users WHERE LOWER(email) = $1',
    [trimmedEmail]
  );
  if (emailCheck.rows.length > 0) {
    const error = new Error(`A user with email '${trimmedEmail}' already exists.`);
    error.status = 409;
    throw error;
  }

  // Check for duplicate roll_number in students table
  const rollCheck = await db.query(
    'SELECT student_id FROM students WHERE UPPER(roll_number) = $1',
    [trimmedRollNumber]
  );
  if (rollCheck.rows.length > 0) {
    const error = new Error(`A student with roll number '${trimmedRollNumber}' already exists.`);
    error.status = 409;
    throw error;
  }

  // Check mentor_id if provided
  if (mentor_id) {
    const mentorCheck = await db.query(
      'SELECT user_id, role FROM users WHERE user_id = $1',
      [mentor_id]
    );
    if (mentorCheck.rows.length === 0) {
      const error = new Error(`Designated mentor user with ID ${mentor_id} does not exist.`);
      error.status = 400;
      throw error;
    }
  }

  // Hash password
  const plainPassword = password && password.trim().length >= 6 ? password.trim() : DEFAULT_PASSWORD;
  const passwordHash = await bcrypt.hash(plainPassword, SALT_ROUNDS);

  // Execute in a single transaction
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Insert into users
    const userInsertQuery = `
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, $2, $3, 'student')
      RETURNING user_id, name, email, role, created_at
    `;
    const userResult = await client.query(userInsertQuery, [
      trimmedName,
      trimmedEmail,
      passwordHash
    ]);
    const user = userResult.rows[0];

    // 2. Insert into students
    const studentInsertQuery = `
      INSERT INTO students (user_id, roll_number, department, semester, mentor_id)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING student_id, roll_number, department, semester, mentor_id, created_at
    `;
    const studentResult = await client.query(studentInsertQuery, [
      user.user_id,
      trimmedRollNumber,
      trimmedDept,
      parsedSemester,
      mentor_id || null
    ]);
    const student = studentResult.rows[0];

    await client.query('COMMIT');

    return {
      student_id: student.student_id,
      user_id: user.user_id,
      name: user.name,
      email: user.email,
      role: user.role,
      roll_number: student.roll_number,
      department: student.department,
      semester: student.semester,
      mentor_id: student.mentor_id,
      created_at: student.created_at
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

/**
 * 2. Bulk onboard students from parsed rows
 * @param {Array<object>} rawRows
 * @returns {Promise<{ inserted: number, skipped: Array<object>, errors: Array<object> }>}
 */
const bulkOnboardStudents = async (rawRows) => {
  const errors = [];
  const skipped = [];
  const validCandidates = [];

  // In-batch duplicate tracking
  const seenEmails = new Set();
  const seenRollNumbers = new Set();

  // Step 1: Validate each row and check for in-batch duplicates
  rawRows.forEach((row, idx) => {
    const rowNumber = idx + 1;
    const validation = validateStudentRow(row, rowNumber);

    if (!validation.isValid) {
      errors.push({
        row: rowNumber,
        roll_number: row.roll_number || '',
        email: row.email || '',
        error: validation.error
      });
      return;
    }

    const { studentData } = validation;
    const lowerEmail = studentData.email.toLowerCase();
    const upperRoll = studentData.roll_number.toUpperCase();

    // Check duplicate within the uploaded file
    if (seenEmails.has(lowerEmail)) {
      skipped.push({
        row: rowNumber,
        roll_number: studentData.roll_number,
        email: studentData.email,
        reason: `Duplicate email '${studentData.email}' within the uploaded file.`
      });
      return;
    }

    if (seenRollNumbers.has(upperRoll)) {
      skipped.push({
        row: rowNumber,
        roll_number: studentData.roll_number,
        email: studentData.email,
        reason: `Duplicate roll number '${studentData.roll_number}' within the uploaded file.`
      });
      return;
    }

    seenEmails.add(lowerEmail);
    seenRollNumbers.add(upperRoll);
    validCandidates.push(studentData);
  });

  if (validCandidates.length === 0) {
    return {
      inserted: 0,
      skipped,
      errors
    };
  }

  // Step 2: Query database for existing emails and roll numbers
  const candidateEmails = validCandidates.map((c) => c.email.toLowerCase());
  const candidateRolls = validCandidates.map((c) => c.roll_number.toUpperCase());

  const existingEmailsResult = await db.query(
    'SELECT LOWER(email) AS email FROM users WHERE LOWER(email) = ANY($1)',
    [candidateEmails]
  );
  const existingEmails = new Set(existingEmailsResult.rows.map((r) => r.email));

  const existingRollsResult = await db.query(
    'SELECT UPPER(roll_number) AS roll_number FROM students WHERE UPPER(roll_number) = ANY($1)',
    [candidateRolls]
  );
  const existingRolls = new Set(existingRollsResult.rows.map((r) => r.roll_number));

  // Step 3: Filter candidates against database duplicates
  const finalToInsert = [];
  validCandidates.forEach((item) => {
    const lowerEmail = item.email.toLowerCase();
    const upperRoll = item.roll_number.toUpperCase();

    if (existingEmails.has(lowerEmail)) {
      skipped.push({
        row: item.rowNumber,
        roll_number: item.roll_number,
        email: item.email,
        reason: `Email '${item.email}' already exists in database.`
      });
      return;
    }

    if (existingRolls.has(upperRoll)) {
      skipped.push({
        row: item.rowNumber,
        roll_number: item.roll_number,
        email: item.email,
        reason: `Roll number '${item.roll_number}' already exists in database.`
      });
      return;
    }

    finalToInsert.push(item);
  });

  if (finalToInsert.length === 0) {
    return {
      inserted: 0,
      skipped,
      errors
    };
  }

  // Step 4: Pre-hash the default password for maximum transaction speed
  const defaultPasswordHash = await bcrypt.hash(DEFAULT_PASSWORD, SALT_ROUNDS);

  // Step 5: Insert all valid rows in a single database transaction
  const client = await db.pool.connect();
  let insertedCount = 0;

  try {
    await client.query('BEGIN');

    for (const student of finalToInsert) {
      // Insert user
      const userRes = await client.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, 'student')
         RETURNING user_id`,
        [student.name, student.email.toLowerCase(), defaultPasswordHash]
      );
      const userId = userRes.rows[0].user_id;

      // Insert student profile
      await client.query(
        `INSERT INTO students (user_id, roll_number, department, semester)
         VALUES ($1, $2, $3, $4)`,
        [userId, student.roll_number.toUpperCase(), student.department, student.semester]
      );

      insertedCount++;
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  return {
    inserted: insertedCount,
    skipped,
    errors
  };
};

/**
 * 3. List all students with user & mentor details
 * @param {object} filters - { department, semester, search }
 * @returns {Promise<Array<object>>}
 */
const getAllStudents = async (filters = {}) => {
  const { department, semester, search } = filters;
  const conditions = [];
  const params = [];

  let queryText = `
    SELECT 
      s.student_id,
      s.roll_number,
      s.department,
      s.semester,
      s.created_at,
      u.user_id,
      u.name,
      u.email,
      u.role,
      m.user_id AS mentor_id,
      m.name AS mentor_name,
      m.email AS mentor_email
    FROM students s
    JOIN users u ON s.user_id = u.user_id
    LEFT JOIN users m ON s.mentor_id = m.user_id
  `;

  if (department && department.trim() !== '') {
    params.push(department.trim());
    conditions.push(`s.department ILIKE $${params.length}`);
  }

  if (semester && semester.toString().trim() !== '') {
    const semInt = parseInt(semester, 10);
    if (!isNaN(semInt)) {
      params.push(semInt);
      conditions.push(`s.semester = $${params.length}`);
    }
  }

  if (search && search.trim() !== '') {
    params.push(`%${search.trim()}%`);
    conditions.push(`(u.name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR s.roll_number ILIKE $${params.length})`);
  }

  if (conditions.length > 0) {
    queryText += ` WHERE ${conditions.join(' AND ')}`;
  }

  queryText += ` ORDER BY s.roll_number ASC`;

  const result = await db.query(queryText, params);
  return result.rows;
};

/**
 * 4. Get a single student by student_id or user_id
 * @param {string|number} identifier
 * @param {object} currentUser - { user_id, role }
 * @returns {Promise<object>}
 */
const getStudentById = async (identifier, currentUser) => {
  const queryText = `
    SELECT 
      s.student_id,
      s.roll_number,
      s.department,
      s.semester,
      s.created_at,
      s.updated_at,
      u.user_id,
      u.name,
      u.email,
      u.role,
      m.user_id AS mentor_id,
      m.name AS mentor_name,
      m.email AS mentor_email
    FROM students s
    JOIN users u ON s.user_id = u.user_id
    LEFT JOIN users m ON s.mentor_id = m.user_id
    WHERE s.student_id = $1 OR s.user_id = $1
    LIMIT 1
  `;

  const parsedId = parseInt(identifier, 10);
  if (isNaN(parsedId)) {
    const err = new Error('Invalid student ID format.');
    err.status = 400;
    throw err;
  }

  const result = await db.query(queryText, [parsedId]);

  if (result.rows.length === 0) {
    const err = new Error('Student profile not found.');
    err.status = 404;
    throw err;
  }

  const student = result.rows[0];

  // Role permissions check:
  // Student can view own profile only; faculty, hod, admin can view any.
  if (currentUser.role === 'student' && student.user_id !== currentUser.user_id) {
    const err = new Error('Access denied. You can only view your own student profile.');
    err.status = 403;
    throw err;
  }

  return student;
};

module.exports = {
  normalizeKey,
  parseCSV,
  parseExcel,
  validateStudentRow,
  createSingleStudent,
  bulkOnboardStudents,
  getAllStudents,
  getStudentById,
  DEFAULT_PASSWORD
};
