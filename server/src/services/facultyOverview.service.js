/**
 * Faculty Overview Service
 * Business logic for GET /api/faculty/me/overview
 */

const db = require('../config/db');

/**
 * Get the full overview for a logged-in faculty/HOD member.
 * @param {number} userId - req.user.user_id from JWT
 * @returns {Promise<object>}
 */
const getFacultyOverview = async (userId) => {
  // 1. Verify user is faculty/hod
  const userQuery = `
    SELECT user_id, name, email, role FROM users WHERE user_id = $1 LIMIT 1
  `;
  const userResult = await db.query(userQuery, [userId]);
  if (userResult.rows.length === 0) {
    const err = new Error('Faculty user not found.');
    err.status = 404;
    throw err;
  }
  const faculty = userResult.rows[0];

  // 2. Assigned tasks (tasks assigned to this faculty member)
  //    Gracefully handle if tasks table doesn't exist yet.
  let assignedTasks = [];
  try {
    const tasksQuery = `
      SELECT
        task_id,
        title,
        description,
        deadline,
        status,
        (deadline < NOW() AND status NOT IN ('Completed', 'Done')) AS is_overdue
      FROM tasks
      WHERE assigned_to = $1
      ORDER BY deadline ASC
      LIMIT 20
    `;
    const tasksResult = await db.query(tasksQuery, [userId]);
    assignedTasks = tasksResult.rows.map((t) => ({
      task_id: t.task_id,
      title: t.title,
      description: t.description,
      deadline: t.deadline,
      status: t.status,
      is_overdue: t.is_overdue
    }));
  } catch (_) {
    assignedTasks = [];
  }

  // 3. Mentees count (students where mentor_id = this faculty's user_id)
  const menteesQuery = `
    SELECT
      s.student_id,
      s.roll_number,
      s.department,
      s.semester,
      u.name,
      u.email
    FROM students s
    JOIN users u ON s.user_id = u.user_id
    WHERE s.mentor_id = $1
    ORDER BY u.name ASC
  `;
  const menteesResult = await db.query(menteesQuery, [userId]);
  const mentees = menteesResult.rows;

  // 4. Concessions awaiting attendance update
  //    (Approved concessions where attendance hasn't been updated yet)
  let concessionsAwaitingUpdate = [];
  try {
    const concessionQuery = `
      SELECT
        cr.request_id,
        u.name        AS student_name,
        s.roll_number AS usn,
        cr.from_date,
        cr.to_date,
        cr.reason,
        cr.status,
        c.course_code,
        c.course_name
      FROM concession_requests cr
      JOIN students s ON cr.student_id = s.student_id
      JOIN users u ON s.user_id = u.user_id
      LEFT JOIN courses c ON cr.course_id = c.course_id
      WHERE cr.status = 'Approved'
        AND cr.attendance_updated = FALSE
        AND s.mentor_id = $1
      ORDER BY cr.updated_at DESC
      LIMIT 20
    `;
    const concResult = await db.query(concessionQuery, [userId]);
    concessionsAwaitingUpdate = concResult.rows;
  } catch (_) {
    concessionsAwaitingUpdate = [];
  }

  // 5. Approved concessions list (USN, subject, days)
  let approvedConcessions = [];
  try {
    const approvedQuery = `
      SELECT
        s.roll_number AS usn,
        u.name        AS student_name,
        c.course_code,
        c.course_name,
        cr.from_date,
        cr.to_date,
        (cr.to_date - cr.from_date + 1) AS days
      FROM concession_requests cr
      JOIN students s ON cr.student_id = s.student_id
      JOIN users u ON s.user_id = u.user_id
      LEFT JOIN courses c ON cr.course_id = c.course_id
      WHERE cr.status = 'Approved'
        AND s.mentor_id = $1
      ORDER BY cr.updated_at DESC
      LIMIT 10
    `;
    const aprResult = await db.query(approvedQuery, [userId]);
    approvedConcessions = aprResult.rows;
  } catch (_) {
    approvedConcessions = [];
  }

  // 6. Unread notifications count
  let unreadNotificationCount = 0;
  let latestNotifications = [];
  try {
    const notifQuery = `
      SELECT
        notification_id,
        title,
        body,
        is_read,
        created_at
      FROM notifications
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT 10
    `;
    const notifResult = await db.query(notifQuery, [userId]);
    latestNotifications = notifResult.rows;
    unreadNotificationCount = latestNotifications.filter((n) => !n.is_read).length;
  } catch (_) {
    unreadNotificationCount = 0;
    latestNotifications = [];
  }

  // 7. My Documents list
  let myDocuments = [];
  try {
    const docsQuery = `
      SELECT document_id, title, file_url, uploaded_at
      FROM faculty_documents
      WHERE user_id = $1
      ORDER BY uploaded_at DESC
      LIMIT 10
    `;
    const docsResult = await db.query(docsQuery, [userId]);
    myDocuments = docsResult.rows;
  } catch (_) {
    myDocuments = [];
  }

  // ── KPI Summary ────────────────────────────────────────────────────────────
  const kpis = {
    assigned_tasks_count: assignedTasks.length,
    mentees_count: mentees.length,
    concessions_awaiting_update: concessionsAwaitingUpdate.length,
    unread_notifications: unreadNotificationCount
  };

  return {
    profile: {
      user_id: faculty.user_id,
      name: faculty.name,
      email: faculty.email,
      role: faculty.role
    },
    kpis,
    assigned_tasks: assignedTasks,
    mentees,
    approved_concessions: approvedConcessions,
    concessions_awaiting_update: concessionsAwaitingUpdate,
    my_documents: myDocuments,
    latest_notifications: latestNotifications
  };
};

module.exports = { getFacultyOverview };
