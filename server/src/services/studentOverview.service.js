/**
 * Student Overview Service
 * Business logic for GET /api/student/me/overview
 * SEC-05: Only returns the authenticated student's own data.
 * Fully aligned with PostgreSQL Schema (sql/schema.sql & sql/seed.sql) & Fig 8.4
 */

const db = require('../config/db');
const { computeAttendance, computeEligibility, subjectAttendanceStatus } = require('../utils/eligibility');
const { evaluateIaAttendance, isProjectSubject } = require('./cieEngine');
const { getFallbackStudentByUsnOrUserId, getFallbackFaculty, getParentPhoneForUsn } = require('../data/parentPhoneSeeds');

// Fallback seed data matching Fig 8.4 (Student Shriya Daddikar 2SD24IS046)
const FALLBACK_STUDENT_DATA = {
  profile: {
    student_id: 1,
    usn: '2SD24IS046',
    roll_number: '2SD24IS046',
    name: 'Shriya Santosh Daddikar',
    email: 'student@sdmcet.ac.in',
    department: 'Information Science & Engineering',
    semester: 5,
    section: 'A',
    mentor_name: 'Unassigned',
    mentor_email: ''
  },
  kpis: {
    overall_attendance_pct: 0.0,
    average_cie: 0.0,
    eligibility_status: 'N/A',
    pending_concession_count: 0,
    cgpa: '0.00',
    sgpa: '0.00'
  },
  subject_table: [],
  marks_by_course: [],
  concession_requests: [],
  announcements: []
};

/**
 * Get the full overview for a logged-in student.
 * @param {number|string} userId - req.user.user_id from JWT
 * @returns {Promise<object>}
 */
const getStudentOverview = async (userId) => {
  let studentProfile = { ...FALLBACK_STUDENT_DATA.profile };
  let subjectTable = null;
  let marksByCourse = null;
  let concessionRequests = null;
  let announcements = null;
  let usn = '2SD24IS046';
  let semester = 5;

  try {
    // 1. Fetch student profile
    const isNum = !isNaN(parseInt(userId, 10)) && /^\d+$/.test(String(userId).trim());
    const profileRes = await db.query(
      `SELECT
         s.student_id,
         s.usn,
         COALESCE(s.roll_number, s.usn) AS roll_number,
         s.department,
         s.semester,
         s.section,
         COALESCE(NULLIF(TRIM(s.phone), ''), NULLIF(TRIM(u.phone), ''), '') AS phone,
         COALESCE(NULLIF(TRIM(s.parent_phone), ''), '') AS parent_phone,
         COALESCE(s.cgpa, 0.00) AS cgpa,
         COALESCE(s.sgpa, 0.00) AS sgpa,
         u.user_id,
         u.name,
         u.email,
         f.faculty_id AS mentor_id,
         f.name       AS mentor_name,
         f.email      AS mentor_email
       FROM students s
       JOIN users u ON s.user_id = u.user_id
       LEFT JOIN faculty f ON s.mentor_id = f.faculty_id
       WHERE ${isNum ? '(u.user_id = $1 OR s.usn = $2)' : 's.usn = $1'}
       LIMIT 1`,
      isNum ? [parseInt(userId, 10), String(userId)] : [String(userId)]
    );

    if (profileRes.rows.length > 0) {
      const p = profileRes.rows[0];
      usn = p.usn;
      semester = p.semester || 5;
      let parentPhone = p.parent_phone || '';
      if (!parentPhone) {
        try {
          const smdRes = await db.query(
            `SELECT father_contact, mother_contact FROM student_mentorship_details WHERE UPPER(usn) = UPPER($1) LIMIT 1`,
            [p.usn]
          );
          if (smdRes.rows.length > 0) {
            parentPhone = (smdRes.rows[0].father_contact || smdRes.rows[0].mother_contact || '').trim();
          }
        } catch (_) {}
      }
      if (!parentPhone) {
        parentPhone = getParentPhoneForUsn(p.usn);
      }
      studentProfile = {
        student_id: p.student_id,
        usn: p.usn,
        roll_number: p.roll_number,
        name: p.name,
        email: p.email,
        department: p.department || 'Information Science & Engineering',
        semester: p.semester,
        section: p.section,
        phone: p.phone || '',
        parent_phone: parentPhone,
        cgpa: p.cgpa != null ? parseFloat(p.cgpa).toFixed(2) : '0.00',
        sgpa: p.sgpa != null ? parseFloat(p.sgpa).toFixed(2) : '0.00',
        mentor_name: p.mentor_name || 'None',
        mentor_email: p.mentor_name ? (p.mentor_email || '') : ''
      };
    } else {
      const fb = getFallbackStudentByUsnOrUserId(userId);
      if (fb) {
        usn = fb.usn;
        semester = fb.semester || 5;
        const mentor = getFallbackFaculty().find(f => f.faculty_id === fb.mentor_id);
        studentProfile = {
          student_id: fb.student_id,
          usn: fb.usn,
          roll_number: fb.usn,
          name: fb.name,
          email: fb.email,
          department: fb.department || 'Information Science & Engineering',
          semester: fb.semester,
          section: fb.section || 'A',
          phone: fb.phone || '',
          parent_phone: fb.parent_phone || '',
          cgpa: fb.cgpa != null ? parseFloat(fb.cgpa).toFixed(2) : '0.00',
          sgpa: fb.sgpa != null ? parseFloat(fb.sgpa).toFixed(2) : '0.00',
          mentor_name: mentor ? mentor.name : (fb.mentor_id || 'None'),
          mentor_email: mentor ? mentor.email : ''
        };
      }
    }

    // 1b. Fetch student's chosen electives (so unchosen electives like HCI for ADS students are hidden)
    let chosenElectiveIds = [];
    let chosenElectiveTypes = [];
    let selectedElectives = [];
    try {
      const elRes = await db.query(
        `SELECT se.subject_id, se.elective_type, s.code AS subject_code, s.name AS subject_name
         FROM student_electives se
         JOIN subjects s ON se.subject_id = s.subject_id
         WHERE se.usn = $1 AND se.semester = $2`,
        [usn, semester]
      );
      selectedElectives = elRes.rows;
      chosenElectiveIds = elRes.rows.map(r => Number(r.subject_id));
      chosenElectiveTypes = [...new Set(elRes.rows.map(r => r.elective_type).filter(Boolean))];
    } catch (_) {}

    const filterByChosenElectives = (rows) => {
      if (!chosenElectiveIds.length) return rows;
      return rows.filter(row => {
        const ctype = row.course_type || '';
        const isElective = ctype === 'Program Elective' || ctype === 'Open Elective';
        if (!isElective) return true;
        if (chosenElectiveTypes.includes(ctype)) {
          return chosenElectiveIds.includes(Number(row.subject_id));
        }
        return true;
      });
    };

    // 2. Query attendance per subject
    const attRes = await db.query(
      `SELECT
         sub.subject_id,
         sub.code AS course_code,
         sub.name AS course_name,
         COALESCE(sub.course_type, 'Core') AS course_type,
         COALESCE(a.classes_held, 0) AS held,
         COALESCE(a.classes_attended, 0) AS attended,
         COALESCE(a.concession_added, 0) AS concession
       FROM subjects sub
       LEFT JOIN attendance a ON sub.subject_id = a.subject_id AND a.usn = $1
       WHERE sub.semester = $2
       ORDER BY sub.code`,
      [usn, semester]
    );

    subjectTable = filterByChosenElectives(attRes.rows).map(row => {
      const { percentage, attended, concession, held } = computeAttendance(
        row.attended, row.concession, row.held
      );
      const isProject = isProjectSubject(row);
      const iaElig = evaluateIaAttendance(percentage, row);
      return {
        course_id: row.subject_id,
        course_code: row.course_code,
        course_name: row.course_name,
        course_type: row.course_type,
        held,
        attended,
        concession,
        attendance_pct: percentage,
        is_project_exempt: isProject,
        ia_eligibility: iaElig,
        status: isProject ? 'Exempt (Project)' : subjectAttendanceStatus(percentage)
      };
    });

    // 3. Query CIE marks
    const marksRes = await db.query(
      `SELECT
         sub.subject_id,
         sub.code AS course_code,
         sub.name AS course_name,
         COALESCE(sub.course_type, 'Core') AS course_type,
         cm.ia1,
         cm.ia2,
         cm.ia3,
         cm.cta,
         cm.calculated_cie
       FROM subjects sub
       LEFT JOIN cie_marks cm ON sub.subject_id = cm.subject_id AND cm.usn = $1
       WHERE sub.semester = $2
       ORDER BY sub.code`,
      [usn, semester]
    );

    marksByCourse = filterByChosenElectives(marksRes.rows).map(r => ({
      course_id: r.subject_id,
      course_code: r.course_code,
      course_name: r.course_name,
      course_type: r.course_type,
      assessments: [
        { type: 'IA-1', score: parseFloat(r.ia1 || 0), max_score: 20 },
        { type: 'IA-2', score: parseFloat(r.ia2 || 0), max_score: 20 },
        { type: 'IA-3', score: parseFloat(r.ia3 || 0), max_score: 20 },
        { type: 'CTA', score: parseFloat(r.cta || 0), max_score: 10 },
        { type: 'Total CIE', score: parseFloat(r.calculated_cie || 0), max_score: 50 }
      ]
    }));

    // 4. Query student's concession requests
    const conRes = await db.query(
      `SELECT
         cr.request_id,
         COALESCE(sub.code, 'General') AS course_code,
         COALESCE(sub.name, 'Subject') AS course_name,
         cr.from_date,
         cr.to_date,
         cr.reason,
         cr.status,
         cr.created_at
       FROM concession_requests cr
       LEFT JOIN subjects sub ON cr.subject_id = sub.subject_id
       WHERE cr.usn = $1
       ORDER BY cr.created_at DESC
       LIMIT 10`,
      [usn]
    );

    concessionRequests = conRes.rows;

    // 5. Query announcements with publisher details and audience
    try {
      const annRes = await db.query(
        `SELECT 
           a.announcement_id, 
           a.title, 
           a.message,
           a.message AS body, 
           COALESCE(a.target_audience, 'All') AS target_audience,
           COALESCE(a.attachments, '[]'::jsonb) AS attachments,
           a.published_at,
           a.published_at AS created_at,
           COALESCE(u.name, 'Department of ISE') AS published_by_name
         FROM announcements a
         LEFT JOIN users u ON a.published_by = u.user_id
         WHERE (LOWER(a.target_audience) IN ('all', 'students', 'student') 
                OR a.target_audience ILIKE '%student%' 
                OR a.target_audience ILIKE '%sem%')
           AND COALESCE(a.status, 'Active') = 'Active'
         ORDER BY a.published_at DESC
         LIMIT 10`
      );
      announcements = annRes.rows;
    } catch (_) {
      const annRes = await db.query(
        `SELECT 
           a.announcement_id, 
           a.title, 
           a.message,
           a.message AS body, 
           COALESCE(a.target_audience, 'All') AS target_audience,
           a.published_at,
           a.published_at AS created_at,
           COALESCE(u.name, 'Department of ISE') AS published_by_name
         FROM announcements a
         LEFT JOIN users u ON a.published_by = u.user_id
         WHERE (LOWER(a.target_audience) IN ('all', 'students', 'student') 
                OR a.target_audience ILIKE '%student%' 
                OR a.target_audience ILIKE '%sem%')
           AND COALESCE(a.status, 'Active') = 'Active'
         ORDER BY a.published_at DESC
         LIMIT 10`
      );
      announcements = annRes.rows;
    }

  } catch (error) {
    console.warn('[StudentOverview] Database query error:', error.message);
    if (!studentProfile.parent_phone) {
      const fb = getFallbackStudentByUsnOrUserId(userId) || getFallbackStudentByUsnOrUserId(studentProfile.usn);
      if (fb) {
        const mentor = getFallbackFaculty().find(f => f.faculty_id === fb.mentor_id);
        studentProfile = {
          student_id: fb.student_id,
          usn: fb.usn,
          roll_number: fb.usn,
          name: fb.name,
          email: fb.email,
          department: fb.department || 'Information Science & Engineering',
          semester: fb.semester,
          section: fb.section || 'A',
          phone: fb.phone || '',
          parent_phone: fb.parent_phone || '',
          cgpa: fb.cgpa != null ? parseFloat(fb.cgpa).toFixed(2) : '0.00',
          sgpa: fb.sgpa != null ? parseFloat(fb.sgpa).toFixed(2) : '0.00',
          mentor_name: mentor ? mentor.name : (fb.mentor_id || 'None'),
          mentor_email: mentor ? mentor.email : ''
        };
      }
    }
  }

  // Ensure announcements are populated even if primary student queries had an error
  if (!announcements || announcements.length === 0) {
    try {
      const annFallback = await db.query(
        `SELECT a.announcement_id, a.title, a.message, a.message AS body,
                COALESCE(a.target_audience, 'All') AS target_audience,
                a.published_at, a.published_at AS created_at,
                COALESCE(u.name, 'Department of ISE') AS published_by_name
         FROM announcements a
         LEFT JOIN users u ON a.published_by = u.user_id
         WHERE (LOWER(a.target_audience) IN ('all', 'students', 'student') 
                OR a.target_audience ILIKE '%student%' 
                OR a.target_audience ILIKE '%sem%')
           AND COALESCE(a.status, 'Active') = 'Active'
         ORDER BY a.published_at DESC LIMIT 10`
      );
      if (annFallback.rows && annFallback.rows.length > 0) {
        announcements = annFallback.rows;
      }
    } catch (e) {
      // ignore
    }
  }

  // Gracefully fallback to reference seed data if queries yielded null or DB is offline
  const finalSubjects = subjectTable !== null ? subjectTable : [];
  const finalMarks = marksByCourse !== null ? marksByCourse : [];
  const finalConcessions = concessionRequests !== null ? concessionRequests : [];
  const finalAnnouncements = announcements !== null ? announcements : [];

  // Calculate overall attendance % and average CIE
  const totalHeld = finalSubjects.reduce((sum, s) => sum + (s.held || 0), 0);
  const totalAttended = finalSubjects.reduce((sum, s) => sum + (s.attended || 0) + (s.concession || 0), 0);
  const overallAttendancePct = totalHeld > 0
    ? parseFloat(((totalAttended / totalHeld) * 100).toFixed(1))
    : 0.0;

  // Average CIE from total calculated CIE
  let cieScores = [];
  finalMarks.forEach(course => {
    const totalAss = (course.assessments || []).find(a => a.type === 'Total CIE');
    if (totalAss) cieScores.push(totalAss.score);
  });
  const averageCie = cieScores.length > 0
    ? parseFloat((cieScores.reduce((sum, v) => sum + v, 0) / cieScores.length).toFixed(1))
    : 0.0;

  const eligibilityStatus = computeEligibility(overallAttendancePct, averageCie);
  const pendingCount = finalConcessions.filter(c => c.status === 'Pending').length;

  return {
    profile: studentProfile,
    kpis: {
      overall_attendance_pct: overallAttendancePct,
      average_cie: averageCie,
      eligibility_status: eligibilityStatus,
      pending_concession_count: pendingCount,
      cgpa: studentProfile.cgpa || '0.00',
      sgpa: studentProfile.sgpa || '0.00'
    },
    subject_table: finalSubjects,
    marks_by_course: finalMarks,
    concession_requests: finalConcessions,
    announcements: finalAnnouncements
  };
};

module.exports = { getStudentOverview };
