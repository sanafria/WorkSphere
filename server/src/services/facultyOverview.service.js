/**
 * Faculty Overview Service
 * Business logic for GET /api/faculty/me/overview
 * Accurately aligns with PostgreSQL Schema (sql/schema.sql & sql/seed.sql) & Fig 8.3
 */

const db = require('../config/db');

// Fallback seed data matching Fig 8.3 & seed.sql for resilient dev/demo rendering
const FALLBACK_FACULTY_DATA = {
  profile: {
    faculty_id: 'FAC-01',
    user_id: 3,
    name: 'Faculty Member',
    email: 'faculty@sdmcet.ac.in',
    department: 'Information Science & Engineering',
    role: 'faculty'
  },
  kpis: {
    assigned_tasks_count: 0,
    mentees_count: 0,
    concessions_awaiting_update: 0,
    unread_notifications: 0,
    allocated_subjects_count: 0
  },
  assigned_tasks: [],
  mentees: [],
  approved_concessions: [],
  concessions_awaiting_update: [],
  my_documents: [],
  latest_notifications: [],
  announcements: [],
  recent_announcements: [],
  allocated_subjects: [],
  allocated_by_semester: { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 8: [] },
  active_semesters: [],
  total_teaching_credits: 0,
  total_weekly_hours: 0
};

/**
 * Get the full overview for a logged-in faculty/HOD member.
 * @param {number|string} userId - req.user.user_id from JWT
 * @param {string} [requestedFacultyId] - Optional faculty_id override for HOD/Admin inspection
 * @returns {Promise<object>}
 */
const getFacultyOverview = async (userId, requestedFacultyId = null) => {
  let facultyId = requestedFacultyId || 'FAC-01';
  let profile = { ...FALLBACK_FACULTY_DATA.profile };
  let assignedTasks = null;
  let mentees = null;
  let approvedConcessions = null;
  let concessionsAwaitingUpdate = null;
  let myDocuments = null;
  let latestNotifications = null;
  let allocatedSubjects = null;
  let facultyUserRes = null;

  try {
    // 1. Identify faculty user
    if (requestedFacultyId) {
      facultyUserRes = await db.query(
        `SELECT u.user_id, u.identifier, COALESCE(f.name, u.name) AS name, COALESCE(f.email, u.email) AS email, COALESCE(u.role, 'faculty') AS role,
                f.faculty_id, f.department, f.phone, f.dob, f.joining_date, f.designation, f.qualification, f.experience_years
         FROM faculty f
         LEFT JOIN users u ON f.user_id = u.user_id
         WHERE f.faculty_id = $1
         LIMIT 1`,
        [requestedFacultyId]
      );
    }
    if (!facultyUserRes || facultyUserRes.rows.length === 0) {
      facultyUserRes = await db.query(
        `SELECT u.user_id, u.identifier, u.name, u.email, u.role,
                f.faculty_id, f.department, f.phone, f.dob, f.joining_date, f.designation, f.qualification, f.experience_years
         FROM users u
         LEFT JOIN faculty f ON f.user_id = u.user_id
         WHERE (CAST(u.user_id AS VARCHAR) = $1 OR u.identifier = $1 OR f.faculty_id = $1)
         LIMIT 1`,
        [String(userId || requestedFacultyId || 'FAC-01')]
      );
    }

    let numericUserId = null;
    if (facultyUserRes.rows.length > 0) {
      const u = facultyUserRes.rows[0];
      facultyId = u.faculty_id || u.identifier || 'FAC-01';
      numericUserId = u.user_id ? parseInt(u.user_id, 10) : null;
      profile = {
        faculty_id: facultyId,
        user_id: u.user_id,
        name: u.name,
        email: u.email,
        phone: u.phone || '',
        dob: u.dob || '',
        joining_date: u.joining_date || '',
        designation: u.designation || 'Assistant Professor',
        qualification: u.qualification || 'M.Tech / Ph.D',
        experience_years: u.experience_years || 5,
        department: u.department || 'Information Science & Engineering',
        role: u.role
      };
    } else if (Number.isInteger(Number(userId))) {
      numericUserId = parseInt(userId, 10);
    }

    if (!facultyUserRes || facultyUserRes.rows.length === 0) {
      try {
        const adminFacultyService = require('./adminFaculty.service');
        const fac = adminFacultyService.fallbackFaculty.find(f =>
          (f.faculty_id && (f.faculty_id.toUpperCase() === String(requestedFacultyId || userId || '').toUpperCase())) ||
          (f.employee_id && (f.employee_id.toUpperCase() === String(requestedFacultyId || userId || '').toUpperCase())) ||
          (String(requestedFacultyId || userId || '').toUpperCase() === 'ISDT24' && f.faculty_id === 'FAC-01') ||
          (f.email && String(userId).includes('@') && f.email.toLowerCase() === String(userId).toLowerCase()) ||
          (f.user_id && String(f.user_id) === String(userId)) ||
          f.faculty_id === 'FAC-01'
        );
        if (fac) {
          facultyId = fac.faculty_id || facultyId;
          numericUserId = fac.user_id || numericUserId;
          profile = {
            ...profile,
            faculty_id: facultyId,
            user_id: numericUserId,
            name: fac.name || profile.name,
            email: fac.email || profile.email,
            phone: fac.phone || '',
            dob: fac.dob || '',
            joining_date: fac.joining_date || '',
            designation: fac.designation || 'Assistant Professor',
            qualification: fac.qualification || 'M.Tech / Ph.D',
            experience_years: fac.experience_years || 5,
            department: fac.department || profile.department
          };
        }
      } catch (_) { }
    }

    // 2. Query assigned tasks
    const tasksRes = await db.query(
      `SELECT
         task_id,
         title,
         description,
         deadline,
         status,
         priority,
         (deadline < CURRENT_DATE AND status NOT IN ('Completed', 'Approved')) AS is_overdue
       FROM tasks
       WHERE (CAST($1 AS INTEGER) IS NOT NULL AND assigned_to = CAST($1 AS INTEGER)) OR assigned_faculty_id = $2
       ORDER BY deadline ASC
       LIMIT 20`,
      [numericUserId, facultyId]
    );
    if (tasksRes.rows.length > 0) {
      assignedTasks = tasksRes.rows.map(t => ({
        task_id: t.task_id,
        title: t.title,
        description: t.description,
        deadline: t.deadline,
        status: t.status,
        priority: t.priority,
        is_overdue: Boolean(t.is_overdue)
      }));
    }

    // 3. Query mentees (students under this faculty mentor)
    const menteesRes = await db.query(
      `SELECT
         s.usn,
         COALESCE(s.roll_number, s.usn) AS roll_number,
         s.name,
         s.name AS student_name,
         s.department,
         s.semester,
         s.section,
         s.email,
         s.status,
         ROUND(COALESCE(AVG(CASE WHEN a.classes_held > 0 THEN ((a.classes_attended + a.concession_added)::numeric / a.classes_held) * 100 ELSE NULL END), 0), 1) AS attendance_percentage,
         ROUND(COALESCE(AVG(cm.calculated_cie), 0), 1) AS cie_score
       FROM students s
       LEFT JOIN attendance a ON s.usn = a.usn
       LEFT JOIN cie_marks cm ON s.usn = cm.usn
       WHERE s.mentor_id = $1
       GROUP BY s.usn, s.roll_number, s.name, s.department, s.semester, s.section, s.email, s.status
       ORDER BY s.name ASC`,
      [facultyId]
    );
    mentees = menteesRes.rows || [];

    // 4. Query concessions awaiting update and approved concessions
    const concRes = await db.query(
      `SELECT
         cr.request_id,
         cr.usn,
         COALESCE(s.name, 'Student') AS student_name,
         COALESCE(sub.code, '18CS51') AS course_code,
         COALESCE(sub.name, 'Subject') AS course_name,
         cr.from_date,
         cr.to_date,
         cr.reason,
         cr.status,
         COALESCE(cr.classes_to_add, 0) AS classes_to_add,
         (cr.to_date - cr.from_date + 1) AS days
       FROM concession_requests cr
       JOIN students s ON cr.usn = s.usn
       LEFT JOIN subjects sub ON cr.subject_id = sub.subject_id
       WHERE s.mentor_id = $1 AND cr.status IN ('Approved', 'Pending')
       ORDER BY cr.created_at DESC
       LIMIT 20`,
      [facultyId]
    );
    if (concRes.rows.length > 0) {
      approvedConcessions = concRes.rows.filter(c => c.status === 'Approved');
      concessionsAwaitingUpdate = approvedConcessions;
    }

    // 5. Query private documents
    const docsRes = await db.query(
      `SELECT document_id, title, category, file_path AS file_url, upload_date AS uploaded_at
       FROM documents
       WHERE (CAST($1 AS INTEGER) IS NOT NULL AND user_id = CAST($1 AS INTEGER)) OR faculty_id = $2
       ORDER BY upload_date DESC
       LIMIT 10`,
      [numericUserId, facultyId]
    );
    if (docsRes.rows.length > 0) {
      myDocuments = docsRes.rows;
    }

    // 6. Query notifications
    const notifRes = await db.query(
      `SELECT notification_id, event AS title, message AS body, is_read, created_at
       FROM notifications
       WHERE (CAST($1 AS INTEGER) IS NOT NULL AND user_id = CAST($1 AS INTEGER))
       ORDER BY created_at DESC
       LIMIT 10`,
      [numericUserId]
    );
    if (notifRes.rows.length > 0) {
      latestNotifications = notifRes.rows;
    }

    // 7. Query allocated subjects across all semesters for this faculty member
    let allocRes = await db.query(
      `SELECT 
         sa.allocation_id,
         sa.subject_id,
         s.code,
         s.name,
         s.semester,
         sa.section,
         'Core' AS course_type,
         COALESCE(s.credits, 4) AS credits,
         COALESCE(s.hours_per_week, s.credits, 4) AS hours_per_week,
         sa.academic_year,
         'Course Incharge' AS teaching_role,
         NULL AS partner_faculty_name,
         NULL AS partner_faculty_id,
         ROUND(COALESCE(AVG(CASE WHEN a.classes_held > 0 THEN ((a.classes_attended + a.concession_added)::numeric / a.classes_held) * 100 ELSE NULL END), 0), 1) AS avg_attendance,
         ROUND(COALESCE(AVG(cm.calculated_cie), 0), 1) AS avg_cie
       FROM subject_allocations sa
       JOIN subjects s ON sa.subject_id = s.subject_id
       JOIN faculty f1 ON sa.faculty_id = f1.faculty_id
       LEFT JOIN attendance a ON s.subject_id = a.subject_id
       LEFT JOIN cie_marks cm ON s.subject_id = cm.subject_id
       WHERE sa.faculty_id = $1
       GROUP BY sa.allocation_id, sa.subject_id, s.code, s.name, s.semester, sa.section, s.credits, s.hours_per_week, sa.academic_year
       ORDER BY s.semester ASC, sa.section ASC, s.code ASC`,
      [facultyId]
    );

    if (allocRes.rows.length === 0) {
      allocRes = await db.query(
        `SELECT 
           s.subject_id,
           s.code,
           s.name,
           s.semester,
           s.section,
           'Core' AS course_type,
           COALESCE(s.credits, 4) AS credits,
           COALESCE(s.hours_per_week, s.credits, 4) AS hours_per_week,
           COALESCE(s.academic_year, '2026-2027') AS academic_year,
           'Course Incharge' AS teaching_role,
           NULL AS partner_faculty_name,
           NULL AS partner_faculty_id,
           ROUND(COALESCE(AVG(CASE WHEN a.classes_held > 0 THEN ((a.classes_attended + a.concession_added)::numeric / a.classes_held) * 100 ELSE NULL END), 0), 1) AS avg_attendance,
           ROUND(COALESCE(AVG(cm.calculated_cie), 0), 1) AS avg_cie
         FROM subjects s
         LEFT JOIN attendance a ON s.subject_id = a.subject_id
         LEFT JOIN cie_marks cm ON s.subject_id = cm.subject_id
         WHERE s.assigned_faculty_id = $1
         GROUP BY s.subject_id, s.code, s.name, s.semester, s.section, s.credits, s.hours_per_week, s.academic_year
         ORDER BY s.semester ASC, s.section ASC, s.code ASC`,
        [facultyId]
      );
    }
    allocatedSubjects = allocRes.rows || [];

  } catch (error) {
    console.warn('[FacultyOverview] Database query error, using reference seed data:', error.message);
  }

  // Ensure profile has complete details from fallbackFaculty if DB is offline or returned incomplete
  if (!facultyUserRes || facultyUserRes.rows.length === 0) {
    try {
      const adminFacultyService = require('./adminFaculty.service');
      const fac = adminFacultyService.fallbackFaculty.find(f =>
        (f.faculty_id && (f.faculty_id.toUpperCase() === String(requestedFacultyId || facultyId || userId || '').toUpperCase())) ||
        (f.employee_id && (f.employee_id.toUpperCase() === String(requestedFacultyId || facultyId || userId || '').toUpperCase())) ||
        (String(requestedFacultyId || facultyId || userId || '').toUpperCase() === 'ISDT24' && f.faculty_id === 'FAC-01') ||
        (f.email && String(userId).includes('@') && f.email.toLowerCase() === String(userId).toLowerCase()) ||
        (f.user_id && String(f.user_id) === String(userId)) ||
        f.faculty_id === 'FAC-01'
      );
      if (fac) {
        facultyId = fac.faculty_id || facultyId;
        numericUserId = fac.user_id || numericUserId;
        profile = {
          ...profile,
          faculty_id: facultyId,
          user_id: numericUserId,
          name: fac.name || profile.name,
          email: fac.email || profile.email,
          phone: fac.phone || profile.phone || '',
          dob: fac.dob || profile.dob || '',
          joining_date: fac.joining_date || profile.joining_date || '',
          designation: fac.designation || profile.designation || 'Assistant Professor',
          qualification: fac.qualification || profile.qualification || 'M.Tech / Ph.D',
          experience_years: fac.experience_years || profile.experience_years || 5,
          department: fac.department || profile.department || 'Information Science & Engineering'
        };
      }
    } catch (_) { }
  }

  // Use genuine data directly from live queries (no dummy data fallbacks)
  const finalTasks = assignedTasks || [];
  const finalMentees = mentees || [];
  const finalApprovedConcessions = approvedConcessions || [];
  const finalAwaitingConcessions = concessionsAwaitingUpdate || [];
  const finalDocuments = myDocuments || [];
  const finalNotifications = latestNotifications || [];
  const adminConfigService = require('./adminConfig.service');
  const termInfo = await adminConfigService.getActiveSemesterTermInfo();
  const activeTermSet = new Set(termInfo.semesters);
  const finalAllocations = (allocatedSubjects || []).filter(sub => activeTermSet.has(Number(sub.semester)));

  // Organize allocations by semester
  const allocatedBySemester = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 8: [] };
  finalAllocations.forEach(sub => {
    const sem = Number(sub.semester) || 1;
    if (!allocatedBySemester[sem]) allocatedBySemester[sem] = [];
    allocatedBySemester[sem].push(sub);
  });

  const activeSemesters = Object.keys(allocatedBySemester)
    .filter(k => allocatedBySemester[k].length > 0)
    .map(Number)
    .sort((a, b) => a - b);

  const totalTeachingCredits = finalAllocations.reduce((sum, s) => sum + (Number(s.credits) || 0), 0);
  const totalWeeklyHours = finalAllocations.reduce((sum, s) => sum + (Number(s.hours_per_week) || 0), 0);
  const unreadCount = finalNotifications.filter(n => !n.is_read).length;

  const validAtt = finalAllocations.filter(s => s.avg_attendance !== undefined && Number(s.avg_attendance) > 0);
  const facultyAttRate = validAtt.length > 0
    ? parseFloat((validAtt.reduce((sum, s) => sum + Number(s.avg_attendance), 0) / validAtt.length).toFixed(1))
    : 0;

  // 8. Query recent department announcements targeted to Faculty or All
  let recentAnnouncements = [];
  try {
    const annRes = await db.query(
      `SELECT 
         a.announcement_id,
         a.title,
         a.message,
         a.message AS body,
         COALESCE(a.target_audience, 'Faculty') AS target_audience,
         COALESCE(a.status, 'Active') AS status,
         COALESCE(a.attachments, '[]'::jsonb) AS attachments,
         a.published_at,
         a.published_at AS created_at,
         COALESCE(u.name, 'Dr. Jagadeesh D. Pujari (HOD)') AS published_by_name,
         u.email AS published_by_email,
         (LOWER(a.target_audience) = 'faculty' OR a.title ILIKE '%Urgent%' OR a.title ILIKE '%Important%' OR a.title ILIKE '%Directive%') AS is_pinned
       FROM announcements a
       LEFT JOIN users u ON a.published_by = u.user_id
       WHERE (LOWER(a.target_audience) IN ('all', 'faculty') OR a.target_audience ILIKE '%faculty%')
         AND COALESCE(a.status, 'Active') = 'Active'
       ORDER BY is_pinned DESC, a.published_at DESC
       LIMIT 6`
    );
    if (annRes && annRes.rows && annRes.rows.length > 0) {
      recentAnnouncements = annRes.rows;
    }
  } catch (annErr) {
    try {
      const annResFallback = await db.query(
        `SELECT 
           a.announcement_id, a.title, a.message, a.message AS body,
           COALESCE(a.target_audience, 'Faculty') AS target_audience,
           COALESCE(a.status, 'Active') AS status,
           a.published_at, a.published_at AS created_at,
           COALESCE(u.name, 'Dr. Jagadeesh D. Pujari (HOD)') AS published_by_name,
           u.email AS published_by_email,
           (LOWER(a.target_audience) = 'faculty' OR a.title ILIKE '%Urgent%' OR a.title ILIKE '%Important%' OR a.title ILIKE '%Directive%') AS is_pinned
         FROM announcements a
         LEFT JOIN users u ON a.published_by = u.user_id
         WHERE (LOWER(a.target_audience) IN ('all', 'faculty') OR a.target_audience ILIKE '%faculty%')
           AND COALESCE(a.status, 'Active') = 'Active'
         ORDER BY is_pinned DESC, a.published_at DESC
         LIMIT 6`
      );
      if (annResFallback && annResFallback.rows && annResFallback.rows.length > 0) {
        recentAnnouncements = annResFallback.rows;
      }
    } catch (_) { }
    console.warn('[FacultyOverview] Announcements query fallback:', annErr.message);
  }

  return {
    profile,
    kpis: {
      allocated_subjects_count: finalAllocations.length,
      assigned_tasks_count: finalTasks.length,
      mentees_count: finalMentees.length,
      concessions_awaiting_update: finalAwaitingConcessions.length,
      unread_notifications: unreadCount,
      total_credits: totalTeachingCredits,
      total_weekly_hours: totalWeeklyHours,
      attendance_rate: facultyAttRate,
      avg_attendance: facultyAttRate
    },
    assigned_tasks: finalTasks,
    mentees: finalMentees,
    assigned_mentees: finalMentees,
    approved_concessions: finalApprovedConcessions,
    concessions_awaiting_update: finalAwaitingConcessions,
    my_documents: finalDocuments,
    latest_notifications: finalNotifications,
    announcements: recentAnnouncements,
    recent_announcements: recentAnnouncements,
    allocated_subjects: finalAllocations,
    allocated_by_semester: allocatedBySemester,
    active_semesters: activeSemesters,
    total_teaching_credits: totalTeachingCredits,
    total_weekly_hours: totalWeeklyHours
  };
};

function addFacultyNotification({ userId = 3, facultyId = 'FAC-01', title = 'Attendance Concession Granted', message, usn, student_name, course_code, course_name, classes_to_add = 3, days = 3, request_id }) {
  const notifObj = {
    notification_id: Date.now(),
    title,
    body: message,
    created_at: new Date().toISOString().split('T')[0],
    is_read: false
  };
  FALLBACK_FACULTY_DATA.latest_notifications.unshift(notifObj);

  if (usn) {
    const concObj = {
      request_id: request_id || (FALLBACK_FACULTY_DATA.approved_concessions.length + 10),
      usn,
      student_name: student_name || 'Student',
      course_code: course_code || '18CS51',
      course_name: course_name || 'Course Subject',
      days: Number(days) || Number(classes_to_add) || 3,
      classes_to_add: Number(classes_to_add) || 3,
      from_date: new Date().toISOString().split('T')[0],
      to_date: new Date().toISOString().split('T')[0],
      status: 'Approved'
    };
    FALLBACK_FACULTY_DATA.approved_concessions.unshift(concObj);
    FALLBACK_FACULTY_DATA.concessions_awaiting_update.unshift(concObj);
  }
}

module.exports = { getFacultyOverview, addFacultyNotification, FALLBACK_FACULTY_DATA };
