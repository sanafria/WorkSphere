/**
 * Shared Eligibility Computation Utility
 * SRS Formula:
 *   attendance% = (attended + concession) ÷ held × 100
 *   Eligible when: attendance% >= 75 AND average CIE >= 20
 *
 * Used by both student overview (Phase 2) and future reporting (Phase 3).
 */

const ATTENDANCE_THRESHOLD = 75;  // %
const CIE_THRESHOLD = 20;         // out of 50

/**
 * Compute attendance percentage using the SRS formula.
 * @param {number} attended  - classes attended (status = 'Present')
 * @param {number} concession - classes with approved concession (status = 'Concession')
 * @param {number} held      - total classes held for the course
 * @returns {{ percentage: number, attended: number, concession: number, held: number }}
 */
function computeAttendance(attended, concession, held) {
  const att = Number(attended) || 0;
  const con = Number(concession) || 0;
  const hld = Number(held) || 0;

  if (hld === 0) {
    return { percentage: 0, attended: att, concession: con, held: hld };
  }

  const percentage = parseFloat((((att + con) / hld) * 100).toFixed(2));
  return { percentage, attended: att, concession: con, held: hld };
}

/**
 * Determine eligibility status for a student.
 * @param {number} overallAttendancePct  - average attendance % across all courses
 * @param {number} averageCIE            - average CIE score (out of 50)
 * @returns {'Eligible' | 'Detained' | 'Pending'}
 *   Pending is returned when there is no attendance data yet.
 */
function computeEligibility(overallAttendancePct, averageCIE) {
  const att = Number(overallAttendancePct) || 0;
  const cie = Number(averageCIE) || 0;

  if (att === 0 && cie === 0) return 'Pending';
  if (att >= ATTENDANCE_THRESHOLD && cie >= CIE_THRESHOLD) return 'Eligible';
  return 'Detained';
}

/**
 * Compute per-subject status badge label.
 * @param {number} attendancePct
 * @returns {'Safe' | 'Detained' | 'Pending'}
 */
function subjectAttendanceStatus(attendancePct) {
  const pct = Number(attendancePct) || 0;
  if (pct === 0) return 'Pending';
  if (pct >= ATTENDANCE_THRESHOLD) return 'Safe';
  return 'Detained';
}

module.exports = {
  computeAttendance,
  computeEligibility,
  subjectAttendanceStatus,
  ATTENDANCE_THRESHOLD,
  CIE_THRESHOLD
};
