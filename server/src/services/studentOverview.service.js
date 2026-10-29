/**
 * Student Overview Service
 * Business logic for GET /api/student/me/overview
 * SEC-05: Only returns the authenticated student's own data.
 */

const db = require('../config/db');
const { computeAttendance, computeEligibility, subjectAttendanceStatus } = require('../utils/eligibility');

/**
 * Get the full overview for a logged-in student.
 * @param {number} userId - req.user.user_id from JWT
 * @returns {Promise<object>}
 */
const getStudentOverview = async (userId) => {
  // 1. Fetch student profile (SEC-05: WHERE u.user_id = userId, never exposes other students)
  const profileQuery = `
    SELECT
      s.student_id,
      s.roll_number,
      s.department,
      s.semester,
      u.user_id,
      u.name,
      u.email,
      m.user_id   AS mentor_id,
      m.name      AS mentor_name,
      m.email     AS mentor_email
    FROM students s
    JOIN users u ON s.user_id = u.user_id
    LEFT JOIN users m ON s.mentor_id = m.user_id
    WHERE u.user_id = $1
    LIMIT 1
  `;
  const profileResult = await db.query(profileQuery, [userId]);

  if (profileResult.rows.length === 0) {
    const err = new Error('Student profile not found.');
    err.status = 404;
    throw err;
  }

  const profile = profileResult.rows[0];
  const studentId = profile.student_id;

  // 2. Subject-wise attendance breakdown (SRS formula applied per subject)
  const attendanceQuery = `
    SELECT
      c.course_id,
      c.course_code,
      c.course_name,
      COUNT(*) FILTER (WHERE a.status = 'Present')    AS attended,
      COUNT(*) FILTER (WHERE a.status = 'Concession') AS concession,
      COUNT(*)                                          AS held
    FROM enrollments e
    JOIN courses c ON e.course_id = c.course_id
    LEFT JOIN attendance a ON a.student_id = $1 AND a.course_id = c.course_id
    WHERE e.student_id = $1
    GROUP BY c.course_id, c.course_code, c.course_name
    ORDER BY c.course_code
  `;
  const attResult = await db.query(attendanceQuery, [studentId]);

  const subjectTable = attResult.rows.map((row) => {
    const { percentage, attended, concession, held } = computeAttendance(
      row.attended, row.concession, row.held
    );
    return {
      course_id: row.course_id,
      course_code: row.course_code,
      course_name: row.course_name,
      held,
      attended,
      concession,
      attendance_pct: percentage,
      status: subjectAttendanceStatus(percentage)
    };
  });

  // 3. Overall attendance % (average across all enrolled courses)
  const totalHeld    = subjectTable.reduce((s, r) => s + (r.held + 0), 0);
  const totalAttended = subjectTable.reduce((s, r) => s + r.attended + r.concession, 0);
  const overallAttendancePct = totalHeld > 0
    ? parseFloat(((totalAttended / totalHeld) * 100).toFixed(2))
    : 0;

  // 4. CIE marks per subject
  const marksQuery = `
    SELECT
      c.course_id,
      c.course_code,
      m.assessment_type,
      m.score,
      m.max_score
    FROM enrollments e
    JOIN courses c ON e.course_id = c.course_id
    LEFT JOIN marks m ON m.student_id = $1 AND m.course_id = c.course_id
    WHERE e.student_id = $1
    ORDER BY c.course_code, m.assessment_type
  `;
  const marksResult = await db.query(marksQuery, [studentId]);

  // Group marks by course
  const marksByCourse = {};
  for (const row of marksResult.rows) {
    if (!marksByCourse[row.course_id]) {
      marksByCourse[row.course_id] = { course_code: row.course_code, assessments: [] };
    }
    if (row.assessment_type) {
      marksByCourse[row.course_id].assessments.push({
        type: row.assessment_type,
        score: parseFloat(row.score),
        max_score: parseFloat(row.max_score)
      });
    }
  }

  // Compute average CIE (only CIE-type assessments, out of 50)
  const cieScores = [];
  for (const courseData of Object.values(marksByCourse)) {
    for (const a of courseData.assessments) {
      if (/^CIE/i.test(a.type)) {
        cieScores.push(a.score);
      }
    }
  }
  const averageCIE = cieScores.length > 0
    ? parseFloat((cieScores.reduce((s, v) => s + v, 0) / cieScores.length).toFixed(2))
    : 0;

  // 5. Eligibility
  const eligibilityStatus = computeEligibility(overallAttendancePct, averageCIE);

  // 6. Pending concession count
  const pendingConcessionQuery = `
    SELECT COUNT(*) AS cnt
    FROM concession_requests
    WHERE student_id = $1 AND status = 'Pending'
  `;
  let pendingConcessionCount = 0;
  try {
    const conResult = await db.query(pendingConcessionQuery, [studentId]);
    pendingConcessionCount = parseInt(conResult.rows[0].cnt, 10) || 0;
  } catch (_) {
    // concession_requests table may not exist yet
    pendingConcessionCount = 0;
  }

  // 7. Concession requests list
  const concessionQuery = `
    SELECT
      cr.request_id,
      cr.from_date,
      cr.to_date,
      cr.reason,
      cr.status,
      cr.created_at,
      c.course_code,
      c.course_name
    FROM concession_requests cr
    LEFT JOIN courses c ON cr.course_id = c.course_id
    WHERE cr.student_id = $1
    ORDER BY cr.created_at DESC
    LIMIT 10
  `;
  let concessionRequests = [];
  try {
    const crResult = await db.query(concessionQuery, [studentId]);
    concessionRequests = crResult.rows;
  } catch (_) {
    concessionRequests = [];
  }

  // 8. Announcements (latest 5)
  const announcementsQuery = `
    SELECT announcement_id, title, body, created_at
    FROM announcements
    ORDER BY created_at DESC
    LIMIT 5
  `;
  let announcements = [];
  try {
    const annResult = await db.query(announcementsQuery, []);
    announcements = annResult.rows;
  } catch (_) {
    announcements = [];
  }

  return {
    profile: {
      student_id: profile.student_id,
      roll_number: profile.roll_number,
      name: profile.name,
      email: profile.email,
      department: profile.department,
      semester: profile.semester,
      mentor_name: profile.mentor_name,
      mentor_email: profile.mentor_email
    },
    kpis: {
      overall_attendance_pct: overallAttendancePct,
      average_cie: averageCIE,
      eligibility_status: eligibilityStatus,
      pending_concession_count: pendingConcessionCount
    },
    subject_table: subjectTable,
    marks_by_course: Object.values(marksByCourse),
    concession_requests: concessionRequests,
    announcements
  };
};

module.exports = { getStudentOverview };
