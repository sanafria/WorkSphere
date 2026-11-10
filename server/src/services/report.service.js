/**
 * Report Generation Service (Admin & HOD Modules)
 * Handles aggregations, metrics, and structured reports for both administrative and departmental reporting.
 */

const db = require('../config/db');

// --- Admin Reports ---

async function getAdminUserReports() {
  try {
    const roleStatsRes = await db.query(`
      SELECT role, COUNT(*)::int AS count 
      FROM users 
      GROUP BY role
    `);
    const statusStatsRes = await db.query(`
      SELECT 
        SUM(CASE WHEN is_active = true THEN 1 ELSE 0 END)::int AS active_count,
        SUM(CASE WHEN is_active = false THEN 1 ELSE 0 END)::int AS inactive_count
      FROM users
    `);
    return {
      role_breakdown: roleStatsRes.rows,
      status_summary: statusStatsRes.rows[0] || { active_count: 0, inactive_count: 0 },
      generated_at: new Date().toISOString()
    };
  } catch (err) {
    console.warn('[Report Service] Admin users report failed, using fallback:', err.message);
  }

  return {
    role_breakdown: [],
    status_summary: { active_count: 0, inactive_count: 0 },
    generated_at: new Date().toISOString()
  };
}

async function getAdminDepartmentReports() {
  try {
    const res = await db.query(`
      SELECT 
        d.department_id,
        d.code,
        d.name,
        d.status,
        COALESCE(COUNT(DISTINCT s.usn), 0)::int AS total_students,
        COALESCE(COUNT(DISTINCT f.faculty_id), 0)::int AS total_faculty
      FROM departments d
      LEFT JOIN students s ON s.department ILIKE '%' || d.name || '%' OR s.department ILIKE '%' || d.code || '%'
      LEFT JOIN faculty f ON f.department ILIKE '%' || d.name || '%' OR f.department ILIKE '%' || d.code || '%'
      GROUP BY d.department_id, d.code, d.name, d.status
      ORDER BY d.code ASC
    `);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[Report Service] Admin department report failed, using fallback:', err.message);
  }

  return [];
}

async function getAdminImportReports() {
  try {
    const res = await db.query(`
      SELECT 
        import_id,
        import_type,
        filename,
        total_rows,
        success_count,
        failure_count,
        status,
        imported_at
      FROM import_history
      ORDER BY imported_at DESC
      LIMIT 20
    `);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[Report Service] Admin import report failed, using fallback:', err.message);
  }

  return [];
}

async function getAdminActivityReports() {
  try {
    const res = await db.query(`
      SELECT 
        audit_id AS log_id,
        action,
        'users' AS target_entity,
        affected_record AS target_id,
        COALESCE(new_value, action) AS details,
        user_identifier AS user_id,
        timestamp AS created_at
      FROM audit_log
      ORDER BY timestamp DESC
      LIMIT 50
    `);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[Report Service] Admin activity report failed, using fallback:', err.message);
  }

  return [];
}

// --- HOD Reports ---

async function getHodAttendanceReport(semester = '') {
  const { getAttendanceMonitoring } = require('./academicMonitoring.service');
  return getAttendanceMonitoring({ semester });
}

async function getHodCieReport(semester = '') {
  const { getCieMonitoring } = require('./academicMonitoring.service');
  return getCieMonitoring({ semester });
}

async function getHodEligibilityReport(semester = '') {
  const { getEligibilityRegister } = require('./academicMonitoring.service');
  return getEligibilityRegister({ semester });
}

async function getHodWorkloadReport() {
  const { getDepartmentWorkload } = require('./facultyWorkload.service');
  return getDepartmentWorkload();
}

async function getHodConcessionReport() {
  const { getAllConcessions } = require('./concessionApproval.service');
  return getAllConcessions();
}

module.exports = {
  getAdminUserReports,
  getAdminDepartmentReports,
  getAdminImportReports,
  getAdminActivityReports,
  getHodAttendanceReport,
  getHodCieReport,
  getHodEligibilityReport,
  getHodWorkloadReport,
  getHodConcessionReport
};
