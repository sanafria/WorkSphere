/**
 * Admin Service
 * System-level management: Overview statistics, users, roles, and administrative activities.
 */

const db = require('../config/db');
const adminConfigService = require('./adminConfig.service');

/**
 * Get high-level system overview metrics for Admin Dashboard
 */
const getAdminOverview = async () => {
  try {
    // 1. Total Student Count
    const studentCountRes = await db.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE status = 'Active')::int AS active,
              COUNT(*) FILTER (WHERE status != 'Active')::int AS inactive
       FROM students`
    );
    const students = studentCountRes.rows[0] || { total: 0, active: 0, inactive: 0 };

    // 2. Total Faculty Count
    const facultyCountRes = await db.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE status = 'Active')::int AS active,
              COUNT(*) FILTER (WHERE status != 'Active')::int AS inactive
       FROM faculty`
    );
    const faculty = facultyCountRes.rows[0] || { total: 0, active: 0, inactive: 0 };

    // 3. User Account Statistics
    const userStatsRes = await db.query(
      `SELECT role,
              COUNT(*)::int AS count,
              COUNT(*) FILTER (WHERE is_active = true)::int AS active
       FROM users
       GROUP BY role`
    );
    const usersByRole = userStatsRes.rows;

    // 4. ISE Course Subjects Summary
    let subjectsSummary = [];
    try {
      const subRes = await db.query(
        `SELECT subject_id, code, name, semester, COALESCE(credits, 4) AS credits, COALESCE(hours_per_week, credits, 4) AS hours_per_week, COALESCE(course_type, 'Core') AS course_type
         FROM subjects
         ORDER BY semester ASC, code ASC`
      );
      if (subRes.rows.length > 0) subjectsSummary = subRes.rows;
      else subjectsSummary = adminConfigService.getInMemorySubjects();
    } catch (_) {
      subjectsSummary = adminConfigService.getInMemorySubjects();
    }

    // 5. Recent Administrative Activities (from audit_log)
    let recentActivities = [];
    try {
      const auditRes = await db.query(
        `SELECT audit_id, user_identifier, action, affected_record, timestamp
         FROM audit_log
         ORDER BY timestamp DESC
         LIMIT 8`
      );
      recentActivities = auditRes.rows;
    } catch (_) {
      recentActivities = [];
    }

    // 6. Recent Bulk Import Summaries (from import_history)
    let recentImports = [];
    try {
      const importRes = await db.query(
        `SELECT import_id, import_type, filename, total_rows, success_count, failure_count, status, created_at
         FROM import_history
         ORDER BY created_at DESC
         LIMIT 5`
      );
      recentImports = importRes.rows;
    } catch (_) {
      recentImports = [];
    }

    const totalStudents = students.total !== undefined ? parseInt(students.total, 10) : 0;
    const totalFaculty = faculty.total !== undefined ? parseInt(faculty.total, 10) : 0;
    const activeStudents = students.active !== undefined ? parseInt(students.active, 10) : 0;
    const inactiveStudents = students.inactive !== undefined ? parseInt(students.inactive, 10) : 0;
    const activeFaculty = faculty.active !== undefined ? parseInt(faculty.active, 10) : 0;
    const inactiveFaculty = faculty.inactive !== undefined ? parseInt(faculty.inactive, 10) : 0;
    const activeCount = activeStudents + activeFaculty;
    const inactiveCount = inactiveStudents + inactiveFaculty;

    return {
      department: 'Information Science & Engineering',
      stats: {
        total_students: totalStudents,
        active_students: activeStudents,
        inactive_students: inactiveStudents,
        total_faculty: totalFaculty,
        active_faculty: activeFaculty,
        inactive_faculty: inactiveFaculty,
        total_subjects: subjectsSummary.length,
        active_accounts: activeCount,
        inactive_accounts: inactiveCount,
        total_users: usersByRole.reduce((sum, r) => sum + r.count, 0) || (totalStudents + totalFaculty)
      },
      users_by_role: usersByRole,
      academic_config: adminConfigService.getActiveConfigSync(),
      subjects_summary: subjectsSummary,
      recent_activities: recentActivities,
      recent_imports: recentImports
    };
  } catch (error) {
    console.warn('[admin.service] getAdminOverview DB error, falling back:', error.message);
    const fallbackCfg = adminConfigService.getActiveConfigSync();
    const fallbackSubjects = adminConfigService.getInMemorySubjects();
    const adminStudentService = require('./adminStudent.service');
    const adminFacultyService = require('./adminFaculty.service');
    const adminImportService = require('./adminImport.service');

    const stList = adminStudentService.fallbackStudents || [];
    const facList = adminFacultyService.fallbackFaculty || [];
    const importList = adminImportService.fallbackImportHistory || [];

    const activeSt = stList.filter(s => s.status === 'Active').length;
    const inactiveSt = stList.length - activeSt;
    const activeFac = facList.filter(f => f.status === 'Active').length;
    const inactiveFac = facList.length - activeFac;

    return {
      department: 'Information Science & Engineering',
      academic_config: fallbackCfg,
      stats: {
        total_students: stList.length,
        active_students: activeSt,
        inactive_students: inactiveSt,
        total_faculty: facList.length,
        active_faculty: activeFac,
        inactive_faculty: inactiveFac,
        total_subjects: fallbackSubjects.length,
        active_accounts: activeSt + activeFac,
        inactive_accounts: inactiveSt + inactiveFac,
        total_users: stList.length + facList.length + 1
      },
      users_by_role: [
        { role: 'admin', count: 1, active: 1 },
        { role: 'hod', count: 1, active: 1 },
        { role: 'faculty', count: facList.length, active: activeFac },
        { role: 'student', count: stList.length, active: activeSt }
      ],
      subjects_summary: fallbackSubjects,
      recent_activities: [],
      recent_imports: importList.slice(0, 5)
    };
  }
};

/**
 * List all users with roles and status
 */
const getAllUsers = async (filters = {}) => {
  const { role, search, status } = filters;
  let queryStr = `
    SELECT u.user_id, u.identifier, u.name, u.email, u.role, u.is_active, u.created_at, u.last_activity
    FROM users u
    WHERE 1=1
  `;
  const params = [];

  if (role) {
    params.push(role.toLowerCase());
    queryStr += ` AND LOWER(u.role) = $${params.length}`;
  }

  if (status !== undefined && status !== '') {
    params.push(status === 'active' || status === true || status === 'true');
    queryStr += ` AND u.is_active = $${params.length}`;
  }

  if (search) {
    params.push(`%${search}%`);
    queryStr += ` AND (u.name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR u.identifier ILIKE $${params.length})`;
  }

  queryStr += ` ORDER BY u.user_id ASC`;

  try {
    const res = await db.query(queryStr, params);
    return res.rows;
  } catch (err) {
    console.warn('[admin.service] getAllUsers error:', err.message);
    return [];
  }
};

/**
 * Update user role
 */
const updateUserRole = async (userId, newRole, adminIdentifier = 'admin') => {
  const validRoles = ['admin', 'hod', 'faculty', 'student'];
  const normalized = (newRole || '').toLowerCase();
  if (!validRoles.includes(normalized)) {
    throw new Error(`Invalid role '${newRole}'. Allowed roles: ${validRoles.join(', ')}`);
  }

  const prevRes = await db.query(`SELECT user_id, role, identifier FROM users WHERE user_id = $1`, [userId]);
  if (prevRes.rows.length === 0) {
    throw new Error('User not found.');
  }
  const prevUser = prevRes.rows[0];

  const updateRes = await db.query(
    `UPDATE users SET role = $1, updated_at = NOW() WHERE user_id = $2 RETURNING user_id, identifier, name, email, role, is_active`,
    [normalized, userId]
  );

  // Log to audit trail
  try {
    await db.query(
      `INSERT INTO audit_log (user_identifier, action, affected_record, previous_value, new_value)
       VALUES ($1, 'UPDATE_USER_ROLE', $2, $3, $4)`,
      [
        adminIdentifier,
        `users:${userId}`,
        JSON.stringify({ role: prevUser.role }),
        JSON.stringify({ role: normalized })
      ]
    );
  } catch (_) {}

  return updateRes.rows[0];
};

/**
 * Update user active status
 */
const updateUserStatus = async (userId, isActive, adminIdentifier = 'admin') => {
  const activeBool = isActive === true || isActive === 'true' || isActive === 'Active';

  const prevRes = await db.query(`SELECT user_id, is_active, role, identifier FROM users WHERE user_id = $1`, [userId]);
  if (prevRes.rows.length === 0) {
    throw new Error('User not found.');
  }
  const prevUser = prevRes.rows[0];

  const updateRes = await db.query(
    `UPDATE users SET is_active = $1, updated_at = NOW() WHERE user_id = $2 RETURNING user_id, identifier, name, email, role, is_active`,
    [activeBool, userId]
  );

  // If student or faculty, update profile status too
  if (prevUser.role === 'student') {
    await db.query(`UPDATE students SET status = $1 WHERE user_id = $2`, [activeBool ? 'Active' : 'Inactive', userId]);
  } else if (prevUser.role === 'faculty') {
    await db.query(`UPDATE faculty SET status = $1 WHERE user_id = $2`, [activeBool ? 'Active' : 'Inactive', userId]);
  }

  // Audit log
  try {
    await db.query(
      `INSERT INTO audit_log (user_identifier, action, affected_record, previous_value, new_value)
       VALUES ($1, 'UPDATE_USER_STATUS', $2, $3, $4)`,
      [
        adminIdentifier,
        `users:${userId}`,
        JSON.stringify({ is_active: prevUser.is_active }),
        JSON.stringify({ is_active: activeBool })
      ]
    );
  } catch (_) {}

  return updateRes.rows[0];
};

/**
 * Purge all mock data and return system to clean slate
 */
const purgeAllMockData = async (adminIdentifier = 'admin') => {
  try {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM attendance');
      await client.query('DELETE FROM cie_marks');
      await client.query('DELETE FROM eligibility');
      await client.query('DELETE FROM concession_requests');
      await client.query('DELETE FROM task_submissions');
      await client.query('DELETE FROM department_tasks');
      await client.query('DELETE FROM action_items');
      await client.query('DELETE FROM meetings');
      await client.query('DELETE FROM announcements');
      await client.query('DELETE FROM notifications');
      await client.query('DELETE FROM documents');
      try { await client.query('DELETE FROM timetable'); } catch (_) {}
      try { await client.query('DELETE FROM timetable_entries'); } catch (_) {}
      try { await client.query('DELETE FROM subject_allocations'); } catch (_) {}
      try { await client.query('DELETE FROM import_history'); } catch (_) {}
      await client.query('DELETE FROM subjects');
      await client.query("DELETE FROM students WHERE usn NOT IN ('2SD24IS001')");
      await client.query("DELETE FROM faculty WHERE faculty_id NOT IN ('HOD-ISE', 'FAC-01')");
      await client.query("DELETE FROM users WHERE identifier NOT IN ('admin', 'HOD-ISE', 'FAC-01', '2SD24IS001')");
      try {
        await client.query(
          `INSERT INTO audit_log (user_identifier, action, affected_record)
           VALUES ($1, 'PURGE_MOCK_DATA', 'all_tables')`,
          [adminIdentifier]
        );
      } catch (_) {}
      await client.query('COMMIT');
    } catch (txErr) {
      await client.query('ROLLBACK');
      throw txErr;
    } finally {
      client.release();
    }
  } catch (err) {
    console.warn('[admin.service] DB purge error, resetting in-memory fallback stores:', err.message);
  }

  // Clear in-memory fallbacks
  try {
    const adminStudentService = require('./adminStudent.service');
    if (Array.isArray(adminStudentService.fallbackStudents)) adminStudentService.fallbackStudents.length = 0;
  } catch (_) {}
  try {
    const adminFacultyService = require('./adminFaculty.service');
    if (Array.isArray(adminFacultyService.fallbackFaculty)) adminFacultyService.fallbackFaculty.length = 0;
  } catch (_) {}
  try {
    const adminImportService = require('./adminImport.service');
    if (Array.isArray(adminImportService.fallbackImportHistory)) adminImportService.fallbackImportHistory.length = 0;
  } catch (_) {}

  return { success: true, message: 'All mock data and demo records successfully purged.' };
};

module.exports = {
  getAdminOverview,
  getAllUsers,
  updateUserRole,
  updateUserStatus,
  purgeAllMockData
};
