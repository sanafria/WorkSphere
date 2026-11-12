/**
 * CIE & Academic Eligibility Mathematical Calculation Engine (Person 2 - Phase 3)
 * Implements strict SRS formulas:
 * 1. CIE = ((Best 2 of 3 IA) / 2) * (30 / 50) + CTA = (IA_best1 + IA_best2) * 0.3 + CTA (0 to 50 scale)
 * 2. Effective Attendance % = ((Attended + Concession) / Held) * 100
 * 3. 4-State Eligibility Classifier:
 *    - 'Eligible'
 *    - 'Detained (CIE)'
 *    - 'Detained (Attendance)'
 *    - 'Detained (Both)'
 * 4. High-performance batch evaluation (< 5s for 100 students)
 */

/**
 * Calculate CIE from IA1, IA2, IA3, and CTA
 * @param {number} ia1 - Internal Assessment 1 (0-50)
 * @param {number} ia2 - Internal Assessment 2 (0-50)
 * @param {number} ia3 - Internal Assessment 3 (0-50)
 * @param {number} cta - Continuous Teacher Assessment (0-20)
 * @returns {number} Final CIE marks rounded to 2 decimal places (0-50)
 */
function calculateCie(ia1 = 0, ia2 = 0, ia3 = 0, cta = 0) {
  const v1 = Math.max(0, Math.min(50, Number(ia1) || 0));
  const v2 = Math.max(0, Math.min(50, Number(ia2) || 0));
  const v3 = Math.max(0, Math.min(50, Number(ia3) || 0));
  const c = Math.max(0, Math.min(20, Number(cta) || 0));

  // Sort descending to find the top 2 marks
  const sorted = [v1, v2, v3].sort((a, b) => b - a);
  const best1 = sorted[0];
  const best2 = sorted[1];

  // Best 2 average scaled to 30: ((best1 + best2) / 2) * (30 / 50) = (best1 + best2) * 0.3
  const iaComponent = (best1 + best2) * 0.3;
  const total = iaComponent + c;

  return Math.min(50, Math.max(0, Math.round(total * 100) / 100));
}

/**
 * Calculate effective attendance percentage
 * @param {number} held - Total classes held
 * @param {number} attended - Classes attended by student
 * @param {number} concession - Approved concession classes
 * @returns {number} Percentage rounded to 2 decimal places (0-100)
 */
function calculateAttendancePercentage(held = 0, attended = 0, concession = 0) {
  const h = Math.max(0, parseInt(held, 10) || 0);
  const a = Math.max(0, parseInt(attended, 10) || 0);
  const c = Math.max(0, parseInt(concession, 10) || 0);

  if (h === 0) return 0.0;

  const effectiveAttended = Math.min(h, a + c);
  const pct = (effectiveAttended / h) * 100;
  return Math.min(100, Math.max(0, Math.round(pct * 100) / 100));
}

/**
 * Classify student eligibility based on attendance and CIE marks
 * @param {number} attendancePct - Attendance percentage (0-100)
 * @param {number} cieMarks - Calculated CIE marks (0-50)
 * @param {number} minAttendance - Minimum required attendance threshold (default 75.0)
 * @param {number} minCie - Minimum required CIE threshold (default 20.0)
 * @returns {'Eligible'|'Detained (CIE)'|'Detained (Attendance)'|'Detained (Both)'}
 */
function classifyEligibility(attendancePct, cieMarks, minAttendance = 75.0, minCie = 20.0) {
  const attOk = attendancePct >= minAttendance;
  const cieOk = cieMarks >= minCie;

  if (attOk && cieOk) {
    return 'Eligible';
  } else if (attOk && !cieOk) {
    return 'Detained (CIE)';
  } else if (!attOk && cieOk) {
    return 'Detained (Attendance)';
  } else {
    return 'Detained (Both)';
  }
}

/**
 * Determine classes needed to reach 75% or classes student can miss
 * @param {number} held
 * @param {number} attended
 * @param {number} concession
 * @param {number} targetPct (default 75.0)
 */
function calculateAttendanceBuffer(held = 0, attended = 0, concession = 0, targetPct = 75.0) {
  const h = Math.max(0, parseInt(held, 10) || 0);
  const a = Math.max(0, parseInt(attended, 10) || 0);
  const c = Math.max(0, parseInt(concession, 10) || 0);
  const eff = a + c;

  if (h === 0) return { classesNeeded: 0, canMiss: 0 };

  const currentPct = (eff / h) * 100;

  if (currentPct >= targetPct) {
    // Can miss: eff / (h + x) >= targetPct / 100 => eff >= (targetPct/100)*(h + x) => x <= (eff * 100 / targetPct) - h
    const canMiss = Math.floor((eff * 100) / targetPct) - h;
    return { classesNeeded: 0, canMiss: Math.max(0, canMiss) };
  } else {
    // Need: (eff + x) / (h + x) >= targetPct / 100 => (100 * eff + 100x) >= 75h + 75x => 25x >= 75h - 100eff => x >= (targetPct*h - 100*eff) / (100 - targetPct)
    const factor = 100 - targetPct;
    if (factor <= 0) return { classesNeeded: 0, canMiss: 0 };
    const needed = Math.ceil((targetPct * h - 100 * eff) / factor);
    return { classesNeeded: Math.max(0, needed), canMiss: 0 };
  }
}

module.exports = {
  calculateCie,
  calculateAttendancePercentage,
  classifyEligibility,
  calculateAttendanceBuffer
};

