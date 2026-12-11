/**
 * Student Academic Service
 * Database operations and business logic for Attendance and CIE Marks & CTA.
 * Students have READ-ONLY access to their own academic records.
 */

const db = require('../config/db');
const { computeAttendance, subjectAttendanceStatus } = require('../utils/eligibility');
const { filterStudentSubjectsByElective } = require('../utils/electiveFilter');
const { isProjectSubject, evaluateIaAttendance } = require('./cieEngine');

/**
 * Fetch authenticated student profile
 * @param {number} userId
 * @returns {Promise<object>}
 */
const getStudentByUserId = async (userId) => {
  const query = `
    SELECT 
      s.usn,
      s.student_id,
      s.roll_number,
      s.name,
      s.email,
      s.department,
      s.semester,
      s.section,
      s.status
    FROM students s
    JOIN users u ON s.user_id = u.user_id
    WHERE u.user_id = $1
    LIMIT 1
  `;
  const result = await db.query(query, [userId]);
  if (result.rows.length === 0) {
    const err = new Error('Student profile not found.');
    err.status = 404;
    throw err;
  }
  return result.rows[0];
};

/**
 * 1. Get Subject-Wise and Overall Attendance for Authenticated Student
 * @param {number} userId
 * @returns {Promise<object>}
 */
const getMyAttendance = async (userId) => {
  const student = await getStudentByUserId(userId);

  // Fetch minimum attendance threshold config
  let minAttendancePct = 75.00;
  try {
    const configRes = await db.query(
      "SELECT config_value FROM config_parameters WHERE config_key = 'min_attendance_percentage' LIMIT 1"
    );
    if (configRes.rows.length > 0) {
      minAttendancePct = parseFloat(configRes.rows[0].config_value) || 75.00;
    }
  } catch (_) {
    minAttendancePct = 75.00;
  }

  // Fetch subject-wise attendance for student's semester and section
  const query = `
    SELECT 
      sub.subject_id,
      sub.code AS subject_code,
      sub.name AS subject_name,
      sub.semester,
      sub.section,
      COALESCE(sub.course_type, 'Core') AS course_type,
      COALESCE(f.name, 'Faculty Not Assigned') AS faculty_name,
      COALESCE(a.classes_held, 0) AS classes_held,
      COALESCE(a.classes_attended, 0) AS classes_attended,
      COALESCE(a.concession_added, 0) AS concession_added
    FROM subjects sub
    LEFT JOIN attendance a ON a.subject_id = sub.subject_id AND a.usn = $1
    LEFT JOIN faculty f ON sub.assigned_faculty_id = f.faculty_id
    WHERE sub.semester = $2 AND sub.section = $3
    ORDER BY sub.code ASC
  `;
  const result = await db.query(query, [student.usn, student.semester, student.section]);
  const filteredAttRows = await filterStudentSubjectsByElective(result.rows, student.usn, student.semester);

  let totalHeld = 0;
  let totalAttended = 0;
  let totalConcessions = 0;
  let safeCount = 0;
  let shortageCount = 0;

  const subjects = filteredAttRows.map((row) => {
    const held = parseInt(row.classes_held, 10) || 0;
    const attended = parseInt(row.classes_attended, 10) || 0;
    const concession = parseInt(row.concession_added, 10) || 0;
    const effectiveAttended = attended + concession;

    const { percentage } = computeAttendance(attended, concession, held);
    const isProject = isProjectSubject(row);
    const iaEligibility = evaluateIaAttendance(percentage, row);
    const status = isProject
      ? 'Exempt (Project)'
      : (held === 0 ? 'Pending' : (percentage >= 85 ? 'IA3 Eligible (≥85%)' : (percentage >= 75 ? 'IA2 Eligible (≥75%)' : (percentage >= 65 ? 'IA1 Eligible (≥65%)' : 'Shortage (<65%)'))));

    totalHeld += held;
    totalAttended += effectiveAttended;
    totalConcessions += concession;

    if (held > 0) {
      if (percentage >= minAttendancePct) {
        safeCount++;
      } else {
        shortageCount++;
      }
    }

    // Attendance margin calculation:
    // How many more classes needed to reach threshold OR how many can be missed
    let classesNeeded = 0;
    let classesCanMiss = 0;
    const thresholdFraction = minAttendancePct / 100.0;

    if (held > 0) {
      if (percentage < minAttendancePct) {
        // (effectiveAttended + x) / (held + x) >= thresholdFraction
        // x >= (thresholdFraction * held - effectiveAttended) / (1 - thresholdFraction)
        classesNeeded = Math.max(0, Math.ceil((thresholdFraction * held - effectiveAttended) / (1 - thresholdFraction)));
      } else {
        // effectiveAttended / (held + y) >= thresholdFraction
        // y <= (effectiveAttended / thresholdFraction) - held
        classesCanMiss = Math.max(0, Math.floor((effectiveAttended / thresholdFraction) - held));
      }
    }

    return {
      subject_id: row.subject_id,
      subject_code: row.subject_code,
      subject_name: row.subject_name,
      faculty_name: row.faculty_name,
      classes_held: held,
      classes_attended: attended,
      concession_added: concession,
      total_attended: effectiveAttended,
      attendance_percentage: percentage,
      is_project_exempt: isProject,
      ia_eligibility: iaEligibility,
      status,
      classes_needed: classesNeeded,
      classes_can_miss: classesCanMiss
    };
  });

  const overallPercentage = totalHeld > 0
    ? parseFloat(((totalAttended / totalHeld) * 100).toFixed(2))
    : 0;

  const overallStatus = totalHeld === 0
    ? 'Pending'
    : (overallPercentage >= minAttendancePct ? 'Safe' : 'Critical (Shortage)');

  return {
    student: {
      usn: student.usn,
      name: student.name,
      roll_number: student.roll_number,
      semester: student.semester,
      section: student.section,
      department: student.department
    },
    summary: {
      total_classes_held: totalHeld,
      total_classes_attended: totalAttended,
      total_concessions: totalConcessions,
      overall_percentage: overallPercentage,
      overall_status: overallStatus,
      threshold_percentage: minAttendancePct,
      safe_subjects_count: safeCount,
      shortage_subjects_count: shortageCount,
      total_enrolled_subjects: subjects.length
    },
    subjects
  };
};

/**
 * 2. Get Subject-Wise CIE Marks & Overall Performance Summary
 * @param {number} userId
 * @returns {Promise<object>}
 */
const getMyCIE = async (userId) => {
  const student = await getStudentByUserId(userId);

  // Fetch minimum CIE passing score config
  let minCieThreshold = 20.00;
  try {
    const configRes = await db.query(
      "SELECT config_value FROM config_parameters WHERE config_key = 'min_cie_marks' LIMIT 1"
    );
    if (configRes.rows.length > 0) {
      minCieThreshold = parseFloat(configRes.rows[0].config_value) || 20.00;
    }
  } catch (_) {
    minCieThreshold = 20.00;
  }

  const query = `
    SELECT 
      sub.subject_id,
      sub.code AS subject_code,
      sub.name AS subject_name,
      sub.semester,
      sub.section,
      COALESCE(sub.course_type, 'Core') AS course_type,
      COALESCE(f.name, 'Faculty Not Assigned') AS faculty_name,
      COALESCE(cm.ia1, 0) AS ia1,
      COALESCE(cm.ia2, 0) AS ia2,
      COALESCE(cm.ia3, 0) AS ia3,
      COALESCE(cm.cta, 0) AS cta,
      COALESCE(cm.calculated_cie, 0) AS calculated_cie,
      e.status AS eligibility_status
    FROM subjects sub
    LEFT JOIN cie_marks cm ON cm.subject_id = sub.subject_id AND cm.usn = $1
    LEFT JOIN eligibility e ON e.subject_id = sub.subject_id AND e.usn = $1
    LEFT JOIN faculty f ON sub.assigned_faculty_id = f.faculty_id
    WHERE sub.semester = $2 AND sub.section = $3
    ORDER BY sub.code ASC
  `;
  const result = await db.query(query, [student.usn, student.semester, student.section]);
  const filteredCieRows = await filterStudentSubjectsByElective(result.rows, student.usn, student.semester);

  let sumCie = 0;
  let scoredSubjectsCount = 0;
  let passedCount = 0;
  let atRiskCount = 0;
  let highestSubject = null;
  let lowestSubject = null;

  const subjects = filteredCieRows.map((row) => {
    const ia1 = parseFloat(row.ia1) || 0;
    const ia2 = parseFloat(row.ia2) || 0;
    const ia3 = parseFloat(row.ia3) || 0;
    const cta = parseFloat(row.cta) || 0;
    const calculatedCie = parseFloat(row.calculated_cie) || 0;
    const isPassing = calculatedCie >= minCieThreshold;

    if (calculatedCie > 0 || ia1 > 0 || ia2 > 0) {
      sumCie += calculatedCie;
      scoredSubjectsCount++;
      if (isPassing) passedCount++;
      else atRiskCount++;

      if (!highestSubject || calculatedCie > highestSubject.score) {
        highestSubject = { code: row.subject_code, name: row.subject_name, score: calculatedCie };
      }
      if (!lowestSubject || calculatedCie < lowestSubject.score) {
        lowestSubject = { code: row.subject_code, name: row.subject_name, score: calculatedCie };
      }
    }

    return {
      subject_id: row.subject_id,
      subject_code: row.subject_code,
      subject_name: row.subject_name,
      faculty_name: row.faculty_name,
      ia1,
      ia2,
      ia3,
      cta,
      calculated_cie: calculatedCie,
      percentage: parseFloat(((calculatedCie / 50.0) * 100).toFixed(2)),
      status: calculatedCie === 0 && ia1 === 0 ? 'Pending' : (isPassing ? 'Passed' : 'At Risk (< 20)'),
      eligibility_status: row.eligibility_status || (isPassing ? 'Eligible' : 'Detained (CIE)')
    };
  });

  const averageCie = scoredSubjectsCount > 0
    ? parseFloat((sumCie / scoredSubjectsCount).toFixed(2))
    : 0;

  const academicStanding = atRiskCount > 0
    ? 'Academic Alert: Review Subjects Below 20 CIE'
    : (averageCie >= 35 ? 'Excellent Academic Performance' : 'Satisfactory Academic Performance');

  return {
    student: {
      usn: student.usn,
      name: student.name,
      roll_number: student.roll_number,
      semester: student.semester,
      section: student.section,
      department: student.department
    },
    summary: {
      average_cie: averageCie,
      max_cie_scale: 50.00,
      min_cie_threshold: minCieThreshold,
      total_subjects: subjects.length,
      scored_subjects_count: scoredSubjectsCount,
      passed_subjects_count: passedCount,
      at_risk_subjects_count: atRiskCount,
      academic_standing: academicStanding,
      highest_scoring_subject: highestSubject,
      lowest_scoring_subject: lowestSubject
    },
    subjects
  };
};

/**
 * 3. Get CIE Marks for a Single Subject
 * @param {number} userId
 * @param {number} subjectId
 * @returns {Promise<object>}
 */
const getMyCIEBySubject = async (userId, subjectId) => {
  const student = await getStudentByUserId(userId);
  const parsedSubjectId = parseInt(subjectId, 10);
  if (isNaN(parsedSubjectId)) {
    const err = new Error('Invalid subject ID.');
    err.status = 400;
    throw err;
  }

  const query = `
    SELECT 
      sub.subject_id,
      sub.code AS subject_code,
      sub.name AS subject_name,
      sub.semester,
      sub.section,
      COALESCE(f.name, 'Faculty Not Assigned') AS faculty_name,
      COALESCE(f.email, '—') AS faculty_email,
      COALESCE(cm.ia1, 0) AS ia1,
      COALESCE(cm.ia2, 0) AS ia2,
      COALESCE(cm.ia3, 0) AS ia3,
      COALESCE(cm.cta, 0) AS cta,
      COALESCE(cm.calculated_cie, 0) AS calculated_cie,
      e.status AS eligibility_status
    FROM subjects sub
    LEFT JOIN cie_marks cm ON cm.subject_id = sub.subject_id AND cm.usn = $1
    LEFT JOIN eligibility e ON e.subject_id = sub.subject_id AND e.usn = $1
    LEFT JOIN faculty f ON sub.assigned_faculty_id = f.faculty_id
    WHERE sub.subject_id = $2 AND sub.semester = $3 AND sub.section = $4
    LIMIT 1
  `;
  const result = await db.query(query, [student.usn, parsedSubjectId, student.semester, student.section]);

  if (result.rows.length === 0) {
    const err = new Error('Subject record not found for your current semester and section.');
    err.status = 404;
    throw err;
  }

  const row = result.rows[0];
  const ia1 = parseFloat(row.ia1) || 0;
  const ia2 = parseFloat(row.ia2) || 0;
  const ia3 = parseFloat(row.ia3) || 0;
  const cta = parseFloat(row.cta) || 0;
  const calculatedCie = parseFloat(row.calculated_cie) || 0;

  return {
    subject_id: row.subject_id,
    subject_code: row.subject_code,
    subject_name: row.subject_name,
    faculty_name: row.faculty_name,
    faculty_email: row.faculty_email,
    semester: row.semester,
    section: row.section,
    scores: {
      ia1: { score: ia1, max: 50 },
      ia2: { score: ia2, max: 50 },
      ia3: { score: ia3, max: 50 },
      cta: { score: cta, max: 20 },
      calculated_cie: { score: calculatedCie, max: 50, passing_threshold: 20 }
    },
    percentage: parseFloat(((calculatedCie / 50.0) * 100).toFixed(2)),
    status: calculatedCie >= 20 ? 'Passed' : 'At Risk (< 20)',
    eligibility_status: row.eligibility_status || (calculatedCie >= 20 ? 'Eligible' : 'Detained (CIE)')
  };
};

module.exports = {
  getMyAttendance,
  getMyCIE,
  getMyCIEBySubject
};

