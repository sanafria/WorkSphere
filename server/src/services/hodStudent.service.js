/**
 * HOD Student Service
 * Department-level student monitoring: View profiles, attendance, CIE, eligibility, at-risk identification.
 */

const db = require('../config/db');

/**
 * List department students with academic metrics
 */
const getDepartmentStudents = async (departmentOrFilters = 'Information Science', maybeFilters = {}) => {
  let department = 'Information Science';
  let filters = {};

  if (typeof departmentOrFilters === 'object' && departmentOrFilters !== null) {
    filters = departmentOrFilters;
    department = filters.department || 'Information Science';
  } else {
    department = departmentOrFilters || 'Information Science';
    filters = maybeFilters || {};
  }

  const { search, semester, section } = filters;
  let queryStr = `
    SELECT 
      s.usn,
      s.name,
      s.email,
      s.department,
      s.semester,
      s.section,
      s.status,
      s.mentor_id,
      COALESCE(s.cgpa, 0.00) AS cgpa,
      COALESCE(s.sgpa, 0.00) AS sgpa,
      f.name AS mentor_name,
      COALESCE(
        ROUND((
          SELECT SUM(a.classes_attended + a.concession_added) * 100.0 / NULLIF(SUM(a.classes_held), 0)
          FROM attendance a WHERE a.usn = s.usn
        ), 1),
        0.0
      ) AS attendance_percentage,
      COALESCE(
        ROUND((
          SELECT AVG(cm.calculated_cie)
          FROM cie_marks cm WHERE cm.usn = s.usn
        ), 1),
        0.0
      ) AS average_cie,
      COALESCE(
        (SELECT e.status FROM eligibility e WHERE e.usn = s.usn LIMIT 1),
        'Eligible'
      ) AS eligibility_status
    FROM students s
    LEFT JOIN faculty f ON s.mentor_id = f.faculty_id
    WHERE 1=1
  `;
  const params = [];

  if (department && department !== 'ALL') {
    // Normalize department search to handle variations ('&', 'and', 'ISE', 'Information Science')
    const cleanDept = department.replace(/\s*(?:and|&)\s*/gi, '%').trim();
    params.push(`%${cleanDept}%`);
    queryStr += ` AND (s.department ILIKE $${params.length} OR s.department ILIKE '%Information Science%' OR s.department = 'ISE')`;
  }

  if (search) {
    params.push(`%${search}%`);
    queryStr += ` AND (s.name ILIKE $${params.length} OR s.usn ILIKE $${params.length})`;
  }

  if (semester) {
    params.push(parseInt(semester, 10));
    queryStr += ` AND s.semester = $${params.length}`;
  }

  if (section) {
    params.push(section.toUpperCase());
    queryStr += ` AND s.section = $${params.length}`;
  }

  queryStr += ` ORDER BY s.usn ASC`;

  try {
    const res = await db.query(queryStr, params);
    return res.rows.map(row => {
      const att = parseFloat(row.attendance_percentage || 0);
      const cie = parseFloat(row.average_cie || 0);
      const eligStatus = (row.eligibility_status && row.eligibility_status !== 'N/A') ? row.eligibility_status : 'Eligible';
      return {
        ...row,
        overall_attendance: att,
        attendance_percentage: att,
        average_cie: cie,
        status: eligStatus,
        academic_status: eligStatus,
        cgpa: parseFloat(row.cgpa || 0).toFixed(2),
        sgpa: parseFloat(row.sgpa || 0).toFixed(2),
        is_at_risk: att < 75 || cie < 20 || String(eligStatus).startsWith('Detained')
      };
    });
  } catch (err) {
    console.warn('[hodStudent.service] getDepartmentStudents error, falling back:', err.message);
    return [];
  }
};

/**
 * Get individual student academic details
 */
const getStudentDetails = async (usn) => {
  const studentRes = await db.query(
    `SELECT s.*, f.name AS mentor_name, f.email AS mentor_email, u.is_active
     FROM students s
     JOIN users u ON s.user_id = u.user_id
     LEFT JOIN faculty f ON s.mentor_id = f.faculty_id
     WHERE s.usn = $1`,
    [usn]
  );
  if (studentRes.rows.length === 0) {
    const err = new Error(`Student '${usn}' not found.`);
    err.status = 404;
    throw err;
  }
  return studentRes.rows[0];
};

/**
 * Get student's subject-wise attendance breakdown
 */
const getStudentAttendance = async (usn) => {
  try {
    const res = await db.query(
      `SELECT 
         sub.code AS subject_code,
         sub.name AS subject_name,
         COALESCE(a.classes_held, 0) AS classes_held,
         COALESCE(a.classes_attended, 0) AS classes_attended,
         COALESCE(a.concession_added, 0) AS concession_added,
         ROUND(
           COALESCE((a.classes_attended + a.concession_added) * 100.0 / NULLIF(a.classes_held, 0), 0.0),
           1
         ) AS percentage
       FROM subjects sub
       LEFT JOIN attendance a ON sub.subject_id = a.subject_id AND a.usn = $1
       ORDER BY sub.code ASC`,
      [usn]
    );
    return res.rows;
  } catch (err) {
    console.warn('[hodStudent.service] getStudentAttendance error:', err.message);
    return [];
  }
};

/**
 * Get student's CIE marks breakdown
 */
const getStudentCie = async (usn) => {
  try {
    const res = await db.query(
      `SELECT 
         sub.code AS subject_code,
         sub.name AS subject_name,
         COALESCE(cm.ia1, 0) AS ia1,
         COALESCE(cm.ia2, 0) AS ia2,
         COALESCE(cm.ia3, 0) AS ia3,
         COALESCE(cm.cta, 0) AS cta,
         COALESCE(cm.calculated_cie, 0) AS calculated_cie
       FROM subjects sub
       LEFT JOIN cie_marks cm ON sub.subject_id = cm.subject_id AND cm.usn = $1
       ORDER BY sub.code ASC`,
      [usn]
    );
    return res.rows;
  } catch (err) {
    console.warn('[hodStudent.service] getStudentCie error:', err.message);
    return [];
  }
};

/**
 * Get student eligibility status
 */
const getStudentEligibility = async (usn) => {
  try {
    const res = await db.query(
      `SELECT e.*, sub.code AS subject_code, sub.name AS subject_name
       FROM eligibility e
       JOIN subjects sub ON e.subject_id = sub.subject_id
       WHERE e.usn = $1`,
      [usn]
    );
    return res.rows;
  } catch (err) {
    console.warn('[hodStudent.service] getStudentEligibility error:', err.message);
    return [];
  }
};

/**
 * Identify students at risk (< 75% attendance or < 20 CIE)
 */
const getAtRiskStudents = async (departmentOrFilters = 'Information Science', maybeFilters = {}) => {
  const students = await getDepartmentStudents(departmentOrFilters, maybeFilters);
  return students.filter(s => s.is_at_risk);
};

module.exports = {
  getDepartmentStudents,
  getStudentDetails,
  getStudentAttendance,
  getStudentCie,
  getStudentEligibility,
  getAtRiskStudents
};
