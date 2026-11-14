/**
 * Student Elective Service
 * Manages Program Elective and Open Elective course choices for 5th-8th semester students.
 * Enforces permanent lock once chosen.
 */

const db = require('../config/db');

/**
 * Get available and selected electives for a student
 * @param {string|number} userIdOrUsn - User ID or USN from auth token
 */
async function getStudentElectives(userIdOrUsn) {
  // 1. Fetch student info
  const studentRes = await db.query(
    `SELECT usn, name, semester, department, section, academic_year 
     FROM students 
     WHERE user_id = $1 OR usn = $2
     LIMIT 1`,
    [typeof userIdOrUsn === 'number' ? userIdOrUsn : 0, String(userIdOrUsn)]
  );

  if (studentRes.rows.length === 0) {
    throw new Error('Student profile not found');
  }

  const student = studentRes.rows[0];
  const sem = parseInt(student.semester, 10);

  // Electives are available for semesters 5 through 8
  if (sem < 5) {
    return {
      eligible_for_electives: false,
      semester: sem,
      student_usn: student.usn,
      student_name: student.name,
      message: 'Elective course selection is configured for 5th through 8th semester cohorts.'
    };
  }

  // 2. Fetch all elective subjects for this semester
  const subjectsRes = await db.query(
    `SELECT 
       subject_id, 
       code, 
       name, 
       semester, 
       credits, 
       hours_per_week, 
       course_type,
       academic_year
     FROM subjects
     WHERE semester = $1 AND course_type IN ('Program Elective', 'Open Elective')
     ORDER BY course_type ASC, code ASC`,
    [sem]
  );

  const availableSubjects = subjectsRes.rows;
  const programElectives = availableSubjects.filter(s => s.course_type === 'Program Elective');
  const openElectives = availableSubjects.filter(s => s.course_type === 'Open Elective');

  // 3. Fetch any existing chosen electives
  const chosenRes = await db.query(
    `SELECT 
       se.id,
       se.usn,
       se.semester,
       se.subject_id,
       se.elective_type,
       se.is_locked,
       se.selected_at,
       s.code AS subject_code,
       s.name AS subject_name,
       s.credits
     FROM student_electives se
     JOIN subjects s ON se.subject_id = s.subject_id
     WHERE se.usn = $1 AND se.semester = $2`,
    [student.usn, sem]
  );

  const selectedElectives = chosenRes.rows;
  const isLocked = selectedElectives.length > 0 && selectedElectives.some(e => e.is_locked);

  return {
    eligible_for_electives: true,
    semester: sem,
    student_usn: student.usn,
    student_name: student.name,
    has_submitted: selectedElectives.length > 0,
    is_locked: isLocked,
    program_electives: programElectives,
    open_electives: openElectives,
    selected_electives: selectedElectives
  };
}

/**
 * Submit elective selection for a student
 * Enforces rule: "once they choose they can't change"
 * @param {string|number} userIdOrUsn
 * @param {object} payload - { subject_ids: number[] }
 */
async function submitStudentElectives(userIdOrUsn, payload) {
  const { subject_ids } = payload;
  if (!subject_ids || !Array.isArray(subject_ids) || subject_ids.length === 0) {
    throw new Error('Please select at least one elective course.');
  }

  // 1. Fetch student info
  const studentRes = await db.query(
    `SELECT usn, semester, academic_year FROM students 
     WHERE user_id = $1 OR usn = $2 LIMIT 1`,
    [typeof userIdOrUsn === 'number' ? userIdOrUsn : 0, String(userIdOrUsn)]
  );

  if (studentRes.rows.length === 0) {
    throw new Error('Student profile not found');
  }

  const student = studentRes.rows[0];
  const sem = parseInt(student.semester, 10);
  const acadYear = student.academic_year || '2026-2027';

  // 2. Check if student has already locked selections
  const existingRes = await db.query(
    `SELECT id, is_locked FROM student_electives WHERE usn = $1 AND semester = $2`,
    [student.usn, sem]
  );

  if (existingRes.rows.length > 0) {
    throw new Error('Elective selections are already locked. Modification is not permitted.');
  }

  // 3. Validate selected subjects
  const validSubjectsRes = await db.query(
    `SELECT subject_id, code, name, course_type 
     FROM subjects 
     WHERE subject_id = ANY($1::int[]) AND semester = $2 AND course_type IN ('Program Elective', 'Open Elective')`,
    [subject_ids, sem]
  );

  if (validSubjectsRes.rows.length !== subject_ids.length) {
    throw new Error('One or more selected subjects are invalid for your semester elective curriculum.');
  }

  // 4. Insert each elective selection with is_locked = true
  const inserted = [];
  for (const sub of validSubjectsRes.rows) {
    const res = await db.query(
      `INSERT INTO student_electives (usn, semester, academic_year, subject_id, elective_type, is_locked, selected_at)
       VALUES ($1, $2, $3, $4, $5, TRUE, NOW())
       RETURNING *`,
      [student.usn, sem, acadYear, sub.subject_id, sub.course_type]
    );
    inserted.push({ ...res.rows[0], subject_code: sub.code, subject_name: sub.name });
  }

  return {
    success: true,
    message: 'Elective courses confirmed and locked successfully. Changes are now restricted.',
    data: inserted
  };
}

module.exports = {
  getStudentElectives,
  submitStudentElectives
};

