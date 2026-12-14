/**
 * HOD Student Service
 * Department-level student monitoring: View profiles, attendance, CIE, eligibility, at-risk identification.
 */

const db = require('../config/db');
const {
  getFallbackStudents,
  getFallbackFaculty,
  getFallbackStudentByUsnOrUserId,
  getParentPhoneForUsn
} = require('../data/parentPhoneSeeds');
const { filterStudentSubjectsByElective } = require('../utils/electiveFilter');
const adminConfigService = require('./adminConfig.service');
const { normalizeAcademicYear } = require('../utils/academicYear');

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
      COALESCE(s.phone, '') AS phone,
      COALESCE(NULLIF(TRIM(s.parent_phone), ''), '') AS parent_phone,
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
        parent_phone: row.parent_phone || getParentPhoneForUsn(row.usn) || '',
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
    const facMap = new Map(getFallbackFaculty().map(f => [f.faculty_id, f.name]));
    let list = getFallbackStudents();
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(s =>
        String(s.name || '').toLowerCase().includes(q) ||
        String(s.usn || '').toLowerCase().includes(q)
      );
    }
    if (semester) {
      const semNum = parseInt(semester, 10);
      list = list.filter(s => Number(s.semester) === semNum);
    }
    if (section) {
      list = list.filter(s => String(s.section || '').toUpperCase() === section.toUpperCase());
    }
    return list.map(s => {
      const att = parseFloat(s.attendance_pct || 0);
      const eligStatus = s.status || 'Eligible';
      return {
        ...s,
        mentor_name: facMap.get(s.mentor_id) || s.mentor_id || null,
        overall_attendance: att,
        attendance_percentage: att,
        average_cie: 0,
        status: eligStatus,
        academic_status: eligStatus,
        cgpa: parseFloat(s.cgpa || 0).toFixed(2),
        sgpa: parseFloat(s.sgpa || 0).toFixed(2),
        is_at_risk: att < 75 || String(eligStatus).startsWith('Detained')
      };
    });
  }
};

/**
 * Get individual student academic details
 */
const getStudentDetails = async (usn) => {
  try {
    const studentRes = await db.query(
      `SELECT s.*, f.name AS mentor_name, f.email AS mentor_email, u.is_active
       FROM students s
       JOIN users u ON s.user_id = u.user_id
       LEFT JOIN faculty f ON s.mentor_id = f.faculty_id
       WHERE UPPER(s.usn) = UPPER($1)
       LIMIT 1`,
      [usn]
    );
    if (studentRes.rows.length === 0) {
      const err = new Error(`Student '${usn}' not found.`);
      err.status = 404;
      throw err;
    }
    const row = studentRes.rows[0];
    let parentPhone = (row.parent_phone || '').trim();
    if (!parentPhone) {
      try {
        const smdRes = await db.query(
          `SELECT father_contact, mother_contact FROM student_mentorship_details WHERE UPPER(usn) = UPPER($1) LIMIT 1`,
          [row.usn]
        );
        if (smdRes.rows.length > 0) {
          parentPhone = (smdRes.rows[0].father_contact || smdRes.rows[0].mother_contact || '').trim();
        }
      } catch (_) {}
    }
    if (!parentPhone) {
      parentPhone = getParentPhoneForUsn(row.usn);
    }
    return {
      ...row,
      parent_phone: parentPhone
    };
  } catch (err) {
    if (err.status === 404) throw err;
    const fb = getFallbackStudentByUsnOrUserId(usn);
    if (fb) {
      const mentor = getFallbackFaculty().find(f => f.faculty_id === fb.mentor_id);
      return {
        ...fb,
        mentor_name: mentor ? mentor.name : (fb.mentor_id || null),
        mentor_email: mentor ? mentor.email : '',
        is_active: true
      };
    }
    throw err;
  }
};

/**
 * Get student's subject-wise attendance breakdown (strictly for the student's current semester)
 */
const getStudentAttendance = async (usn) => {
  try {
    const stuRes = await db.query(
      'SELECT semester, section FROM students WHERE usn = $1 LIMIT 1',
      [usn]
    );
    if (stuRes.rows.length === 0) return [];
    const stuSem = Number(stuRes.rows[0].semester);
    const activeAY = normalizeAcademicYear(adminConfigService.getActiveConfigSync().academic_year) || '2026-2027';

    const res = await db.query(
      `SELECT DISTINCT ON (sub.code)
         sub.subject_id,
         sub.code AS subject_code,
         sub.name AS subject_name,
         sub.semester,
         COALESCE(sub.course_type, 'Core') AS course_type,
         COALESCE(a.classes_held, 0)::int AS classes_held,
         COALESCE(a.classes_attended, 0)::int AS classes_attended,
         COALESCE(a.concession_added, 0)::int AS concession_added,
         ROUND(
           COALESCE((a.classes_attended + a.concession_added) * 100.0 / NULLIF(a.classes_held, 0), 0.0),
           1
         ) AS percentage
       FROM subjects sub
       LEFT JOIN attendance a ON sub.subject_id = a.subject_id AND a.usn = $1
       WHERE sub.semester = $2
       ORDER BY sub.code ASC,
         CASE WHEN COALESCE(sub.academic_year, '2026-2027') = $3 THEN 0 ELSE 1 END,
         COALESCE(a.classes_held, 0) DESC`,
      [usn, stuSem, activeAY]
    );

    const filtered = await filterStudentSubjectsByElective(res.rows || [], usn, stuSem);
    return filtered.map(row => {
      const held = Number(row.classes_held || 0);
      const pct = parseFloat(row.percentage || 0);
      const status = held === 0 ? 'Not Started' : (pct >= 75 ? 'Eligible' : 'Shortage');
      return {
        ...row,
        classes_held: held,
        classes_attended: Number(row.classes_attended || 0),
        percentage: pct,
        status
      };
    });
  } catch (err) {
    console.warn('[hodStudent.service] getStudentAttendance error:', err.message);
    return [];
  }
};

/**
 * Get student's CIE marks breakdown (strictly for the student's current semester)
 */
const getStudentCie = async (usn) => {
  try {
    const stuRes = await db.query(
      'SELECT semester, section FROM students WHERE usn = $1 LIMIT 1',
      [usn]
    );
    if (stuRes.rows.length === 0) return [];
    const stuSem = Number(stuRes.rows[0].semester);
    const activeAY = normalizeAcademicYear(adminConfigService.getActiveConfigSync().academic_year) || '2026-2027';

    const res = await db.query(
      `SELECT DISTINCT ON (sub.code)
         sub.subject_id,
         sub.code AS subject_code,
         sub.name AS subject_name,
         sub.semester,
         COALESCE(sub.course_type, 'Core') AS course_type,
         COALESCE(cm.ia1, 0) AS ia1,
         COALESCE(cm.ia2, 0) AS ia2,
         COALESCE(cm.ia3, 0) AS ia3,
         COALESCE(cm.cta, 0) AS cta,
         COALESCE(cm.cta, 0) AS assignment,
         COALESCE(cm.calculated_cie, 0) AS calculated_cie,
         COALESCE(cm.calculated_cie, 0) AS total_cie
       FROM subjects sub
       LEFT JOIN cie_marks cm ON sub.subject_id = cm.subject_id AND cm.usn = $1
       WHERE sub.semester = $2
       ORDER BY sub.code ASC,
         CASE WHEN COALESCE(sub.academic_year, '2026-2027') = $3 THEN 0 ELSE 1 END,
         COALESCE(cm.calculated_cie, 0) DESC`,
      [usn, stuSem, activeAY]
    );

    return await filterStudentSubjectsByElective(res.rows || [], usn, stuSem);
  } catch (err) {
    console.warn('[hodStudent.service] getStudentCie error:', err.message);
    return [];
  }
};

/**
 * Get student eligibility status (for the student's current semester)
 */
const getStudentEligibility = async (usn) => {
  try {
    const res = await db.query(
      `SELECT e.*, sub.code AS subject_code, sub.name AS subject_name, sub.semester
       FROM eligibility e
       JOIN subjects sub ON e.subject_id = sub.subject_id
       JOIN students st ON e.usn = st.usn
       WHERE e.usn = $1 AND sub.semester = st.semester`,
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
