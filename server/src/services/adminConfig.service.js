/**
 * Admin Config Service
 * Subjects creation, editing, credits, and global academic configuration parameters.
 */

const db = require('../config/db');
const { normalizeAcademicYear } = require('../utils/academicYear');
const { SUBJECT_ALLOTMENTS_SEED } = require('../data/spreadsheetSeeds');

// In-memory persistent state (keeps UI & Dashboard in sync even without full DB)
let inMemoryConfig = {
  academic_year: '2026-2027',
  semester_term: 'Odd Semester (1, 3, 5, 7)',
  minimum_attendance: 85.00,
  minimum_cie: 20.00,
  min_attendance_percentage: 85.00,
  min_cie_marks: 20.00,
  max_ia_score: 20.00,
  max_cta_score: 10.00
};

let inMemorySubjects = SUBJECT_ALLOTMENTS_SEED.map((s, idx) => ({
  subject_id: idx + 1,
  code: s.code,
  name: s.name,
  semester: s.semester,
  section: s.section || 'A',
  credits: s.credits,
  credits_display: s.credits_display,
  is_audit: Boolean(s.is_audit),
  hours_per_week: s.hours_per_week,
  academic_year: s.academic_year,
  course_type: s.course_type || 'Core',
  program_level: s.program_level || 'UG',
  see_duration_hrs: s.see_duration_hrs,
  see_max_marks: s.see_max_marks,
  faculty_dept: s.faculty_dept,
  registered_students_count: s.registered_students_count,
  assigned_faculty_id: s.assigned_faculty_id,
  assigned_faculty_name: s.primary_faculty_name
}));

/**
 * List all subjects with assigned faculty and credits
 */
const getSubjects = async (filters = {}) => {
  const { semester, section, search, course_type, academic_year } = filters;
  const normAY = normalizeAcademicYear(academic_year);
  let queryStr = `
    SELECT 
      sub.subject_id,
      sub.code,
      sub.name,
      sub.semester,
      sub.section,
      COALESCE(sub.credits, 4) AS credits,
      sub.credits_display,
      COALESCE(sub.is_audit, FALSE) AS is_audit,
      COALESCE(sub.hours_per_week, sub.credits, 4) AS hours_per_week,
      COALESCE(sub.academic_year, '2026-2027') AS academic_year,
      COALESCE(sub.course_type, 'Core') AS course_type,
      COALESCE(sub.program_level, 'UG') AS program_level,
      sub.see_duration_hrs,
      sub.see_max_marks,
      sub.faculty_dept,
      sub.registered_students_count,
      sub.assigned_faculty_id,
      f.name AS assigned_faculty_name
    FROM subjects sub
    LEFT JOIN faculty f ON sub.assigned_faculty_id = f.faculty_id
    WHERE 1=1
  `;
  const params = [];

  if (semester && String(semester).toUpperCase() !== 'ALL') {
    params.push(parseInt(semester, 10));
    queryStr += ` AND sub.semester = $${params.length}`;
  }

  if (section && String(section).toUpperCase() !== 'ALL') {
    params.push(section.toUpperCase());
    queryStr += ` AND sub.section = $${params.length}`;
  }

  if (normAY) {
    params.push(normAY);
    queryStr += ` AND COALESCE(sub.academic_year, '2026-2027') = $${params.length}`;
  }

  if (course_type) {
    params.push(course_type);
    queryStr += ` AND sub.course_type = $${params.length}`;
  }

  if (search) {
    params.push(`%${search}%`);
    queryStr += ` AND (sub.code ILIKE $${params.length} OR sub.name ILIKE $${params.length})`;
  }

  queryStr += ` ORDER BY COALESCE(sub.academic_year, '2026-2027') DESC, sub.semester ASC, sub.code ASC, sub.section ASC`;

  try {
    const res = await db.query(queryStr, params);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[adminConfig.service] getSubjects error, using fallback:', err.message);
  }

  // Filter in-memory fallback
  let list = [...inMemorySubjects];
  if (semester && String(semester).toUpperCase() !== 'ALL') list = list.filter(s => Number(s.semester) === Number(semester));
  if (section && String(section).toUpperCase() !== 'ALL') list = list.filter(s => s.section.toUpperCase() === section.toUpperCase());
  if (normAY) list = list.filter(s => (normalizeAcademicYear(s.academic_year) || '2026-2027') === normAY);
  if (search) {
    const sLow = search.toLowerCase();
    list = list.filter(s => s.code.toLowerCase().includes(sLow) || s.name.toLowerCase().includes(sLow));
  }
  return list;
};

/**
 * Create a new subject
 */
const createSubject = async (data, adminIdentifier = 'admin') => {
  const { code, name, semester, section = 'A', credits = 4 } = data;
  const academic_year = normalizeAcademicYear(data.academic_year) || normalizeAcademicYear(inMemoryConfig.academic_year) || '2026-2027';

  if (!code || !name || !semester || !section) {
    const err = new Error('Subject code, name, semester, and section are required.');
    err.status = 400;
    throw err;
  }

  const cleanCode = code.trim().toUpperCase();
  const cleanName = name.trim();
  const semNum = parseInt(semester, 10);
  const cleanSec = section.trim().toUpperCase();
  const isAudit = String(credits).toLowerCase() === 'audit' || Boolean(data.is_audit);
  const parsedCred = isAudit ? 0 : parseInt(credits, 10);
  const credNum = isNaN(parsedCred) ? 4 : parsedCred;
  const parsedHrs = parseInt(data.weekly_hours !== undefined ? data.weekly_hours : data.hours_per_week, 10);
  const hoursNum = isNaN(parsedHrs) ? credNum : parsedHrs;
  const courseType = data.course_type || (cleanCode.includes('UISL') ? 'Laboratory' : (cleanCode.includes('UISE') ? 'Program Elective' : ((cleanCode.includes('UISO') || cleanCode.includes('UIS0')) ? 'Open Elective' : 'Core')));

  const newSub = {
    subject_id: inMemorySubjects.length + 1,
    code: cleanCode,
    name: cleanName,
    semester: semNum,
    section: cleanSec,
    credits: credNum,
    is_audit: isAudit,
    credits_display: data.credits_display || (isAudit ? 'Audit' : String(credNum)),
    hours_per_week: hoursNum,
    academic_year,
    course_type: courseType,
    assigned_faculty_id: null,
    assigned_faculty_name: null
  };

  try {
    const check = await db.query(
      `SELECT subject_id FROM subjects
       WHERE code = $1 AND semester = $2 AND section = $3 AND COALESCE(course_type, 'Core') = $4 AND COALESCE(academic_year, '2026-2027') = $5`,
      [cleanCode, semNum, cleanSec, courseType, academic_year]
    );
    if (check.rows.length > 0) {
      const err = new Error(`Subject '${cleanCode}' (${courseType}) for Semester ${semNum} Section ${cleanSec} in ${academic_year} already exists.`);
      err.status = 409;
      throw err;
    }

    const res = await db.query(
      `INSERT INTO subjects (code, name, semester, section, credits, hours_per_week, academic_year, course_type, is_audit, credits_display)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [cleanCode, cleanName, semNum, cleanSec, credNum, hoursNum, academic_year, courseType, isAudit, newSub.credits_display]
    );

    if (res && res.rows && res.rows[0]) {
      newSub.subject_id = res.rows[0].subject_id;
    }
  } catch (err) {
    if (err.status === 409 || err.code === '23505') {
      const dupErr = new Error(err.message || `Subject '${cleanCode}' for Semester ${semNum} Section ${cleanSec} in ${academic_year} already exists.`);
      dupErr.status = 409;
      throw dupErr;
    }
    throw err;
  }

  // Always keep inMemorySubjects updated so main dashboard reflects it immediately
  const existingIdx = inMemorySubjects.findIndex(s => s.code === cleanCode && Number(s.semester) === semNum && s.section === cleanSec && (s.academic_year || '2026-2027') === academic_year);
  if (existingIdx >= 0) {
    inMemorySubjects[existingIdx] = newSub;
  } else {
    inMemorySubjects.push(newSub);
  }

  return newSub;
};

/**
 * Edit subject details
 */
const updateSubject = async (subjectId, data, adminIdentifier = 'admin') => {
  const current = inMemorySubjects.find(s => String(s.subject_id) === String(subjectId)) || {
    code: '18CS51', name: 'Subject', semester: 5, section: 'A', credits: 4, academic_year: '2026-2027'
  };

  const code = (data.code || current.code).trim().toUpperCase();
  const name = (data.name || current.name).trim();
  const semester = data.semester ? parseInt(data.semester, 10) : current.semester;
  const section = (data.section || current.section).trim().toUpperCase();
  const credits = data.credits ? parseInt(data.credits, 10) : (current.credits || 4);
  const hours_per_week = data.hours_per_week ? parseInt(data.hours_per_week, 10) : (data.weekly_hours ? parseInt(data.weekly_hours, 10) : (data.credits ? parseInt(data.credits, 10) : (current.hours_per_week || credits)));
  const academic_year = normalizeAcademicYear(data.academic_year) || normalizeAcademicYear(current.academic_year) || normalizeAcademicYear(inMemoryConfig.academic_year) || '2026-2027';
  const course_type = data.course_type || current.course_type || (code.includes('UISL') ? 'Laboratory' : (code.includes('UISE') ? 'Program Elective' : ((code.includes('UISO') || code.includes('UIS0')) ? 'Open Elective' : 'Core')));

  const updatedObj = {
    ...current,
    subject_id: Number(subjectId),
    code,
    name,
    semester,
    section,
    credits,
    hours_per_week,
    academic_year,
    course_type
  };

  try {
    const res = await db.query(
      `UPDATE subjects
       SET code = $1, name = $2, semester = $3, section = $4, credits = $5, hours_per_week = $6, academic_year = $7, course_type = $8
       WHERE subject_id = $9
       RETURNING *`,
      [code, name, semester, section, credits, hours_per_week, academic_year, course_type, subjectId]
    );
    if (res && res.rows && res.rows.length > 0) Object.assign(updatedObj, res.rows[0]);
  } catch (err) {
    console.warn('[adminConfig.service] updateSubject DB error, updated in-memory store:', err.message);
  }

  const idx = inMemorySubjects.findIndex(s => String(s.subject_id) === String(subjectId));
  if (idx >= 0) inMemorySubjects[idx] = updatedObj;

  return updatedObj;
};

/**
 * Retrieve system academic parameters
 */
const getConfigParameters = async () => {
  try {
    const res = await db.query(
      `SELECT config_key, config_value, description FROM config_parameters ORDER BY config_key ASC`
    );
    if (res && res.rows && res.rows.length > 0) {
      res.rows.forEach(r => {
        inMemoryConfig[r.config_key] = r.config_value;
      });
    }
  } catch (err) {
    console.warn('[adminConfig.service] getConfigParameters error, using in-memory store:', err.message);
  }

  return [
    { config_key: 'academic_year', config_value: inMemoryConfig.academic_year, description: 'Current Active Academic Year' },
    { config_key: 'semester_term', config_value: inMemoryConfig.semester_term, description: 'Active Semester Term (Odd / Even)' },
    { config_key: 'min_attendance_percentage', config_value: inMemoryConfig.minimum_attendance || inMemoryConfig.min_attendance_percentage, description: 'Progressive attendance threshold: 65% IA1, 75% IA2, 85% IA3 (Minor/Major Projects exempt)' },
    { config_key: 'min_cie_marks', config_value: inMemoryConfig.minimum_cie || inMemoryConfig.min_cie_marks, description: 'Minimum CIE score out of 50 for exam eligibility' },
    { config_key: 'max_ia_score', config_value: inMemoryConfig.max_ia_score || '20.00', description: 'Maximum score scale per Internal Assessment (20 marks; Best 2 of 3 = 40)' },
    { config_key: 'max_cta_score', config_value: inMemoryConfig.max_cta_score || '10.00', description: 'Maximum score scale for Continuous Topic Assessment (10 marks)' }
  ];
};

/**
 * Update system academic parameters
 */
const updateConfigParameters = async (parameters, adminIdentifier = 'admin') => {
  // 1. Immediately update inMemoryConfig so dashboard & overview pick it up
  if (parameters.academic_year) inMemoryConfig.academic_year = parameters.academic_year;
  if (parameters.semester_term) inMemoryConfig.semester_term = parameters.semester_term;
  if (parameters.minimum_attendance !== undefined) {
    inMemoryConfig.minimum_attendance = parseFloat(parameters.minimum_attendance);
    inMemoryConfig.min_attendance_percentage = parseFloat(parameters.minimum_attendance);
  }
  if (parameters.minimum_cie !== undefined) {
    inMemoryConfig.minimum_cie = parseFloat(parameters.minimum_cie);
    inMemoryConfig.min_cie_marks = parseFloat(parameters.minimum_cie);
  }

  const updated = [
    { config_key: 'academic_year', config_value: inMemoryConfig.academic_year },
    { config_key: 'semester_term', config_value: inMemoryConfig.semester_term },
    { config_key: 'min_attendance_percentage', config_value: inMemoryConfig.minimum_attendance },
    { config_key: 'min_cie_marks', config_value: inMemoryConfig.minimum_cie }
  ];

  // 2. Persist to DB if accessible
  let client = null;
  try {
    client = await db.pool.connect();
    await client.query('BEGIN');

    const dbPairs = [
      ['academic_year', inMemoryConfig.academic_year, 'Current Active Academic Year'],
      ['semester_term', inMemoryConfig.semester_term, 'Active Semester Term (Odd / Even)'],
      ['min_attendance_percentage', String(inMemoryConfig.minimum_attendance), 'Minimum mandatory attendance threshold per SRS'],
      ['min_cie_marks', String(inMemoryConfig.minimum_cie), 'Minimum CIE score out of 50 for exam eligibility']
    ];

    for (const [key, val, desc] of dbPairs) {
      if (val !== undefined && val !== null && val !== 'NaN') {
        await client.query(
          `INSERT INTO config_parameters (config_key, config_value, description)
           VALUES ($1, $2, $3)
           ON CONFLICT (config_key) DO UPDATE
           SET config_value = EXCLUDED.config_value`,
          [key, String(val), desc]
        );
      }
    }

    try {
      await client.query(
        `INSERT INTO audit_log (user_identifier, action, affected_record, new_value)
         VALUES ($1, 'UPDATE_CONFIG_PARAMS', 'config_parameters', $2)`,
        [adminIdentifier, JSON.stringify(parameters)]
      );
    } catch (_) { }

    await client.query('COMMIT');
  } catch (err) {
    if (client) {
      try { await client.query('ROLLBACK'); } catch (_) {}
    }
    console.warn('[adminConfig.service] updateConfigParameters DB write skipped, saved in-memory:', err.message);
  } finally {
    if (client) client.release();
  }

  return updated;
};

/**
 * Permanently delete a subject and unassign related records
 */
const deleteSubject = async (subjectId, adminIdentifier = 'admin') => {
  if (!subjectId) {
    const err = new Error('Subject ID is required for deletion.');
    err.status = 400;
    throw err;
  }

  try {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      // Find target numeric subject IDs
      let targetIds = [];
      if (!isNaN(Number(subjectId))) {
        targetIds = [parseInt(subjectId, 10)];
      } else {
        const findRes = await client.query('SELECT subject_id FROM subjects WHERE code = $1', [subjectId.trim().toUpperCase()]);
        targetIds = findRes.rows.map(r => r.subject_id);
      }

      for (const sId of targetIds) {
        // Unlink or delete related child records
        try { await client.query('DELETE FROM attendance WHERE subject_id = $1', [sId]); } catch (_) {}
        try { await client.query('DELETE FROM cie_marks WHERE subject_id = $1', [sId]); } catch (_) {}
        try { await client.query('DELETE FROM eligibility WHERE subject_id = $1', [sId]); } catch (_) {}
        try { await client.query('DELETE FROM concession_requests WHERE subject_id = $1', [sId]); } catch (_) {}
        try { await client.query('DELETE FROM timetable_entries WHERE subject_id = $1', [sId]); } catch (_) {}
        try { await client.query('DELETE FROM subject_allocations WHERE subject_id = $1', [sId]); } catch (_) {}

        await client.query('DELETE FROM subjects WHERE subject_id = $1', [sId]);
      }

      try {
        await client.query(
          `INSERT INTO audit_log (user_identifier, action, affected_record)
           VALUES ($1, 'SUBJECT_DELETED', $2)`,
          [adminIdentifier, `subjects:${subjectId}`]
        );
      } catch (_) {}

      await client.query('COMMIT');
    } catch (txErr) {
      await client.query('ROLLBACK');
      throw txErr;
    } finally {
      client.release();
    }
  } catch (dbErr) {
    console.warn('[adminConfig.service] DB delete error, syncing fallback:', dbErr.message);
  }

  const idx = inMemorySubjects.findIndex(s => String(s.subject_id) === String(subjectId) || String(s.code).toUpperCase() === String(subjectId).toUpperCase());
  if (idx !== -1) {
    inMemorySubjects.splice(idx, 1);
  }

  return { success: true, subject_id: subjectId };
};

/**
 * Bulk delete subjects by array of IDs
 */
const bulkDeleteSubjects = async (subjectIds = [], adminIdentifier = 'admin') => {
  if (!Array.isArray(subjectIds) || subjectIds.length === 0) {
    const err = new Error('No subject IDs provided for bulk deletion.');
    err.status = 400;
    throw err;
  }

  const ids = subjectIds.map(id => parseInt(id, 10)).filter(id => !isNaN(id) && id > 0);
  if (ids.length === 0) {
    const err = new Error('Valid numeric subject IDs are required.');
    err.status = 400;
    throw err;
  }

  let deletedCount = 0;
  try {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      try { await client.query('DELETE FROM attendance WHERE subject_id = ANY($1)', [ids]); } catch (_) {}
      try { await client.query('DELETE FROM cie_marks WHERE subject_id = ANY($1)', [ids]); } catch (_) {}
      try { await client.query('DELETE FROM eligibility WHERE subject_id = ANY($1)', [ids]); } catch (_) {}
      try { await client.query('DELETE FROM concession_requests WHERE subject_id = ANY($1)', [ids]); } catch (_) {}
      try { await client.query('DELETE FROM timetable_entries WHERE subject_id = ANY($1)', [ids]); } catch (_) {}
      try { await client.query('DELETE FROM subject_allocations WHERE subject_id = ANY($1)', [ids]); } catch (_) {}

      const res = await client.query('DELETE FROM subjects WHERE subject_id = ANY($1) RETURNING subject_id', [ids]);
      deletedCount = res.rowCount || 0;

      try {
        await client.query(
          `INSERT INTO audit_log (user_identifier, action, affected_record)
           VALUES ($1, 'BULK_SUBJECTS_DELETED', $2)`,
          [adminIdentifier, `Deleted ${deletedCount} subjects`]
        );
      } catch (_) {}

      await client.query('COMMIT');
    } catch (txErr) {
      await client.query('ROLLBACK');
      throw txErr;
    } finally {
      client.release();
    }
  } catch (dbErr) {
    console.warn('[adminConfig.service] bulkDeleteSubjects DB error, syncing fallback:', dbErr.message);
  }

  const idSet = new Set(ids.map(String));
  const beforeLen = inMemorySubjects.length;
  inMemorySubjects = inMemorySubjects.filter(s => !idSet.has(String(s.subject_id)));
  if (!deletedCount) deletedCount = beforeLen - inMemorySubjects.length;

  return { success: true, deletedCount };
};

/**
 * Delete all subjects, optionally filtered by semester
 */
const deleteAllSubjects = async (adminIdentifier = 'admin', options = {}) => {
  const semester = options.semester ? parseInt(options.semester, 10) : null;
  let deletedCount = 0;

  try {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      let targetIds = [];
      if (semester && !isNaN(semester)) {
        const check = await client.query('SELECT subject_id FROM subjects WHERE semester = $1', [semester]);
        targetIds = check.rows.map(r => r.subject_id);
      } else {
        const check = await client.query('SELECT subject_id FROM subjects');
        targetIds = check.rows.map(r => r.subject_id);
      }

      if (targetIds.length > 0) {
        try { await client.query('DELETE FROM attendance WHERE subject_id = ANY($1)', [targetIds]); } catch (_) {}
        try { await client.query('DELETE FROM cie_marks WHERE subject_id = ANY($1)', [targetIds]); } catch (_) {}
        try { await client.query('DELETE FROM eligibility WHERE subject_id = ANY($1)', [targetIds]); } catch (_) {}
        try { await client.query('DELETE FROM concession_requests WHERE subject_id = ANY($1)', [targetIds]); } catch (_) {}
        try { await client.query('DELETE FROM timetable_entries WHERE subject_id = ANY($1)', [targetIds]); } catch (_) {}
        try { await client.query('DELETE FROM subject_allocations WHERE subject_id = ANY($1)', [targetIds]); } catch (_) {}

        const delRes = await client.query('DELETE FROM subjects WHERE subject_id = ANY($1)', [targetIds]);
        deletedCount = delRes.rowCount || targetIds.length;
      }

      try {
        await client.query(
          `INSERT INTO audit_log (user_identifier, action, affected_record)
           VALUES ($1, 'ALL_SUBJECTS_DELETED', $2)`,
          [adminIdentifier, semester ? `Semester: ${semester}, Count: ${deletedCount}` : `All Semesters, Count: ${deletedCount}`]
        );
      } catch (_) {}

      await client.query('COMMIT');
    } catch (txErr) {
      await client.query('ROLLBACK');
      throw txErr;
    } finally {
      client.release();
    }
  } catch (dbErr) {
    console.warn('[adminConfig.service] deleteAllSubjects DB error, syncing fallback:', dbErr.message);
  }

  if (semester && !isNaN(semester)) {
    const beforeLen = inMemorySubjects.length;
    inMemorySubjects = inMemorySubjects.filter(s => Number(s.semester) !== Number(semester));
    if (!deletedCount) deletedCount = beforeLen - inMemorySubjects.length;
  } else {
    if (!deletedCount) deletedCount = inMemorySubjects.length;
    inMemorySubjects = [];
  }

  return { success: true, deletedCount };
};

/**
 * Direct synchronous getter for Admin Overview dashboard
 */
const getActiveConfigSync = () => ({ ...inMemoryConfig });

const getActiveSemesterTermInfo = async () => {
  try {
    const res = await db.query(
      `SELECT config_value FROM config_parameters WHERE config_key = 'semester_term' LIMIT 1`
    );
    if (res && res.rows && res.rows[0] && res.rows[0].config_value) {
      inMemoryConfig.semester_term = res.rows[0].config_value;
    }
  } catch (e) {}
  const raw = String(inMemoryConfig.semester_term || 'Odd').trim().toLowerCase();
  const isEven = raw.startsWith('even');
  return {
    term: isEven ? 'Even' : 'Odd',
    semesters: isEven ? [2, 4, 6, 8] : [1, 3, 5, 7]
  };
};

const getInMemorySubjects = () => [...inMemorySubjects];

module.exports = {
  getSubjects,
  getAllSubjects: getSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
  bulkDeleteSubjects,
  deleteAllSubjects,
  getConfigParameters,
  getConfig: getConfigParameters,
  updateConfigParameters,
  updateConfig: updateConfigParameters,
  getActiveConfigSync,
  getActiveSemesterTermInfo,
  getInMemorySubjects
};
