/**
 * Shared Elective Roster Filter Utility
 * Ensures students who selected an elective (e.g. ADS) do NOT appear in
 * other electives of the same elective_type (e.g. HCI) across attendance,
 * CIE gradebooks, eligibility registers, and mobile app rosters.
 */

const db = require('../config/db');

function detectElectiveType(subject) {
  if (!subject) return null;
  const ct = String(subject.course_type || '').trim();
  if (ct === 'Program Elective' || ct === 'Open Elective') return ct;
  const code = String(subject.code || subject.subject_code || '').toUpperCase();
  if (/UISE/.test(code)) return 'Program Elective';
  if (/UISO|UIS0/.test(code)) return 'Open Elective';
  return null;
}

/**
 * Filter a subject's student roster rows by student_electives choices.
 * @param {Array} rows - Student rows (each containing `usn` or `roll_number`)
 * @param {object} subject - Subject row (`subject_id`, `code`, `course_type`, `semester`)
 * @returns {Promise<Array>}
 */
async function filterRosterByElective(rows, subject) {
  if (!Array.isArray(rows) || rows.length === 0) return rows;
  const electiveType = detectElectiveType(subject);
  if (!electiveType) return rows;

  const subjectId = Number(subject.subject_id || subject.id);
  const semester = Number(subject.semester);
  if (!subjectId || !semester) return rows;

  try {
    const selRes = await db.query(
      `SELECT UPPER(usn) AS usn, subject_id, elective_type
       FROM student_electives
       WHERE semester = $1 AND elective_type = $2`,
      [semester, electiveType]
    );
    if (!selRes.rows || selRes.rows.length === 0) return rows;

    const chosenByUsn = new Map();
    for (const r of selRes.rows) {
      const u = String(r.usn || '').toUpperCase();
      if (!chosenByUsn.has(u)) chosenByUsn.set(u, new Set());
      chosenByUsn.get(u).add(Number(r.subject_id));
    }

    return rows.filter((st) => {
      const u = String(st.usn || st.roll_number || '').toUpperCase();
      const chosen = chosenByUsn.get(u);
      if (chosen && chosen.size > 0) {
        return chosen.has(subjectId);
      }
      return true;
    });
  } catch (_) {
    return rows;
  }
}

/**
 * Filter a student's list of subjects to exclude unchosen electives.
 * @param {Array} subjectRows - Subject rows (each containing `subject_id`, `code`, `course_type`)
 * @param {string} usn - Student USN
 * @param {number} semester - Student semester
 * @returns {Promise<Array>}
 */
async function filterStudentSubjectsByElective(subjectRows, usn, semester) {
  if (!Array.isArray(subjectRows) || subjectRows.length === 0 || !usn || !semester) return subjectRows;
  try {
    const elRes = await db.query(
      `SELECT subject_id, elective_type
       FROM student_electives
       WHERE UPPER(usn) = UPPER($1) AND semester = $2`,
      [usn, Number(semester)]
    );
    if (!elRes.rows || elRes.rows.length === 0) return subjectRows;

    const chosenIds = new Set(elRes.rows.map(r => Number(r.subject_id)));
    const chosenTypes = new Set(elRes.rows.map(r => r.elective_type).filter(Boolean));

    return subjectRows.filter((row) => {
      const eType = detectElectiveType(row);
      if (!eType) return true;
      if (chosenTypes.has(eType)) {
        return chosenIds.has(Number(row.subject_id || row.id));
      }
      return true;
    });
  } catch (_) {
    return subjectRows;
  }
}

module.exports = {
  detectElectiveType,
  filterRosterByElective,
  filterStudentSubjectsByElective
};
