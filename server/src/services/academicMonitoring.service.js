/**
 * Academic Monitoring Service (HOD Module)
 * Attendance, CIE performance, Eligibility/Detention register, and At-Risk student tracking.
 */

const db = require('../config/db');

const FALLBACK_ATTENDANCE = [];
const FALLBACK_CIE = [];
const FALLBACK_ELIGIBILITY = [];

async function getAttendanceMonitoring(options = {}) {
  const { semester, section, subject_code } = options;
  try {
    let query = `
      SELECT 
        a.usn,
        st.name,
        st.semester,
        st.section,
        sub.code AS subject_code,
        sub.name AS subject_name,
        a.classes_held,
        a.classes_attended,
        a.concession_added,
        ROUND(((a.classes_attended + a.concession_added)::numeric / NULLIF(a.classes_held, 0)::numeric) * 100, 1) AS percentage,
        CASE 
          WHEN COALESCE(a.classes_held, 0) = 0 THEN 'No Classes Held'
          WHEN ((a.classes_attended + a.concession_added)::numeric / NULLIF(a.classes_held, 0)::numeric) >= 0.85 THEN 'Satisfactory'
          WHEN ((a.classes_attended + a.concession_added)::numeric / NULLIF(a.classes_held, 0)::numeric) >= 0.75 THEN 'Satisfactory (Marginal)'
          ELSE 'Shortage'
        END AS status
      FROM attendance a
      JOIN students st ON a.usn = st.usn
      JOIN subjects sub ON a.subject_id = sub.subject_id
      WHERE COALESCE(a.classes_held, 0) > 0
    `;
    const params = [];
    if (semester) {
      params.push(semester);
      query += ` AND st.semester = $${params.length}`;
    }
    if (section) {
      params.push(section);
      query += ` AND st.section = $${params.length}`;
    }
    if (subject_code) {
      params.push(subject_code);
      query += ` AND sub.code = $${params.length}`;
    }
    query += ` ORDER BY st.usn ASC, sub.code ASC`;

    const res = await db.query(query, params);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[Academic Monitoring Service] Attendance query failed, falling back:', err.message);
  }

  return [];
}

async function getCieMonitoring(options = {}) {
  const { semester, section, subject_code } = options;
  try {
    let query = `
      SELECT 
        c.usn,
        st.name,
        st.semester,
        st.section,
        sub.code AS subject_code,
        sub.name AS subject_name,
        COALESCE(c.ia1, 0) AS ia1,
        COALESCE(c.ia2, 0) AS ia2,
        COALESCE(c.ia3, 0) AS ia3,
        COALESCE(c.cta, 0) AS cta,
        COALESCE(c.calculated_cie, 0) AS total_cie,
        50 AS max_cie,
        CASE 
          WHEN COALESCE(c.calculated_cie, 0) >= 45 THEN 'A+'
          WHEN COALESCE(c.calculated_cie, 0) >= 38 THEN 'A'
          WHEN COALESCE(c.calculated_cie, 0) >= 30 THEN 'B'
          ELSE 'C (At-Risk)'
        END AS grade
      FROM cie_marks c
      JOIN students st ON c.usn = st.usn
      JOIN subjects sub ON c.subject_id = sub.subject_id
      WHERE 1=1
    `;
    const params = [];
    if (semester) {
      params.push(semester);
      query += ` AND st.semester = $${params.length}`;
    }
    if (section) {
      params.push(section);
      query += ` AND st.section = $${params.length}`;
    }
    if (subject_code) {
      params.push(subject_code);
      query += ` AND sub.code = $${params.length}`;
    }
    query += ` ORDER BY c.usn ASC, sub.code ASC`;

    const res = await db.query(query, params);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[Academic Monitoring Service] CIE query failed, falling back:', err.message);
  }

  return [];
}

async function getEligibilityRegister(options = {}) {
  const { semester, section } = options;
  try {
    let query = `
      SELECT 
        e.usn,
        s.name,
        s.semester,
        s.section,
        COALESCE(e.attendance_percentage, 0) AS overall_attendance,
        COALESCE(e.cie_marks, 0) AS average_cie,
        COALESCE(e.status, 'Eligible') AS status,
        CASE 
          WHEN e.status LIKE 'Detained%' THEN 'High'
          WHEN e.status LIKE 'Condonation%' THEN 'Medium'
          ELSE 'None'
        END AS detention_risk
      FROM eligibility e
      JOIN students s ON e.usn = s.usn
      WHERE 1=1
    `;
    const params = [];
    if (semester) {
      params.push(semester);
      query += ` AND s.semester = $${params.length}`;
    }
    if (section) {
      params.push(section);
      query += ` AND s.section = $${params.length}`;
    }
    query += ` ORDER BY e.usn ASC`;

    const res = await db.query(query, params);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[Academic Monitoring Service] Eligibility query failed, falling back:', err.message);
  }

  return [];
}

async function getAtRiskStudents(options = {}) {
  const allEligibility = await getEligibilityRegister(options);
  return allEligibility.filter(e => e.status !== 'Eligible' || e.detention_risk !== 'None');
}

module.exports = {
  getAttendanceMonitoring,
  getCieMonitoring,
  getEligibilityRegister,
  getAtRiskStudents
};
