/**
 * CIE & Academic Eligibility Mathematical Calculation Engine (Person 2 - Phase 3)
 * Implements strict departmental formulas:
 * 1. CIE = Best 2 of 3 IA (20 marks each) + CTA (10 marks) = IA_best1 + IA_best2 + CTA (0 to 50 scale)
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
 * @param {number} ia1 - Internal Assessment 1 (0-20)
 * @param {number} ia2 - Internal Assessment 2 (0-20)
 * @param {number} ia3 - Internal Assessment 3 (0-20)
 * @param {number} cta - Continuous Teacher Assessment (0-10)
 * @returns {number} Final CIE marks rounded to 2 decimal places (0-50)
 */
function calculateCie(ia1 = 0, ia2 = 0, ia3 = 0, cta = 0) {
  const v1 = Math.max(0, Math.min(20, Number(ia1) || 0));
  const v2 = Math.max(0, Math.min(20, Number(ia2) || 0));
  const v3 = Math.max(0, Math.min(20, Number(ia3) || 0));
  const c = Math.max(0, Math.min(10, Number(cta) || 0));

  // Sort descending to find the top 2 IA marks (max 20 each = 40)
  const sorted = [v1, v2, v3].sort((a, b) => b - a);
  const best1 = sorted[0];
  const best2 = sorted[1];

  // Best 2 of 3 IAs (max 40) + CTA (max 10) = 50 total CIE
  const total = best1 + best2 + c;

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

const IA_ATTENDANCE_THRESHOLDS = { ia1: 65, ia2: 75, ia3: 85 };

/**
 * Detect whether a subject is a Minor Project or Major Project (exempt from attendance thresholds)
 */
function isProjectSubject(subject) {
  if (!subject) return false;
  const name = String(subject.name || subject.subject_name || subject.course_name || '').toLowerCase();
  const code = String(subject.code || subject.subject_code || subject.course_code || '').toUpperCase();
  if (/minor\s*project|major\s*project/.test(name)) return true;
  if (/22UISL505|22UISL605|22UISL702|22UISL801/.test(code)) return true;
  return false;
}

/**
 * Evaluate progressive IA attendance eligibility:
 * IA-1 >= 65%, IA-2 >= 75%, IA-3 >= 85% (Exempt for Minor & Major Projects)
 */
function evaluateIaAttendance(attendancePct = 0, subject = null) {
  const exempt = isProjectSubject(subject);
  const pct = Number(attendancePct) || 0;
  return {
    exempt,
    ia1_eligible: exempt || pct >= IA_ATTENDANCE_THRESHOLDS.ia1,
    ia2_eligible: exempt || pct >= IA_ATTENDANCE_THRESHOLDS.ia2,
    ia3_eligible: exempt || pct >= IA_ATTENDANCE_THRESHOLDS.ia3,
    thresholds: IA_ATTENDANCE_THRESHOLDS
  };
}

/**
 * Classify student eligibility based on attendance and CIE marks
 * @param {number} attendancePct - Attendance percentage (0-100)
 * @param {number} cieMarks - Calculated CIE marks (0-50)
 * @param {number} minAttendance - Minimum required final attendance threshold (default 85.0 for IA-3)
 * @param {number} minCie - Minimum required CIE threshold (default 20.0)
 * @param {object|null} subject - Optional subject object to check Minor/Major project exemption
 * @returns {'Eligible'|'Detained (CIE)'|'Detained (Attendance)'|'Detained (Both)'}
 */
function classifyEligibility(attendancePct, cieMarks, minAttendance = 85.0, minCie = 20.0, subject = null) {
  const attOk = isProjectSubject(subject) ? true : (attendancePct >= minAttendance);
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
 * Determine classes needed to reach target attendance % or classes student can miss
 */
function calculateAttendanceBuffer(held = 0, attended = 0, concession = 0, targetPct = 85.0, subject = null) {
  if (isProjectSubject(subject)) return { classesNeeded: 0, canMiss: 0, exempt: true };
  const h = Math.max(0, parseInt(held, 10) || 0);
  const a = Math.max(0, parseInt(attended, 10) || 0);
  const c = Math.max(0, parseInt(concession, 10) || 0);
  const eff = a + c;

  if (h === 0) return { classesNeeded: 0, canMiss: 0 };

  const currentPct = (eff / h) * 100;

  if (currentPct >= targetPct) {
    const canMiss = Math.floor((eff * 100) / targetPct) - h;
    return { classesNeeded: 0, canMiss: Math.max(0, canMiss) };
  } else {
    const factor = 100 - targetPct;
    if (factor <= 0) return { classesNeeded: 0, canMiss: 0 };
    const needed = Math.ceil((targetPct * h - 100 * eff) / factor);
    return { classesNeeded: Math.max(0, needed), canMiss: 0 };
  }
}

/**
 * Compute single IA score (0-20) from question-wise breakdown:
 *   Q1 = q1a + q1b, Q2 = q2a + q2b, Q3 (compulsory) = q3a + q3b
 *   IA Score = min(20, max(Q1, Q2) + Q3); or 0 if marked Absent (AB)
 */
function normalizeIaDetail(detail, fallbackScore = 0) {
  if (!detail || typeof detail !== 'object') {
    const sc = Math.max(0, Math.min(20, parseFloat(fallbackScore) || 0));
    return { score: Math.round(sc * 100) / 100, detail: null };
  }
  if (detail.absent === true || detail.absent === 'true' || detail.absent === 'AB') {
    return {
      score: 0,
      detail: { absent: true, q1a: 0, q1b: 0, q2a: 0, q2b: 0, q3a: 0, q3b: 0, q1: 0, q2: 0, q3: 0, total: 0 }
    };
  }
  const hasQuestions = ['q1a', 'q1b', 'q2a', 'q2b', 'q3a', 'q3b'].some(k => detail[k] !== undefined && detail[k] !== null && detail[k] !== '');
  if (hasQuestions) {
    const q1a = Math.max(0, parseFloat(detail.q1a) || 0);
    const q1b = Math.max(0, parseFloat(detail.q1b) || 0);
    const q2a = Math.max(0, parseFloat(detail.q2a) || 0);
    const q2b = Math.max(0, parseFloat(detail.q2b) || 0);
    const q3a = Math.max(0, parseFloat(detail.q3a) || 0);
    const q3b = Math.max(0, parseFloat(detail.q3b) || 0);
    const q1 = Math.round((q1a + q1b) * 100) / 100;
    const q2 = Math.round((q2a + q2b) * 100) / 100;
    const q3 = Math.round((q3a + q3b) * 100) / 100;
    const total = Math.min(20, Math.round((Math.max(q1, q2) + q3) * 100) / 100);
    return {
      score: total,
      detail: { absent: false, q1a, q1b, q2a, q2b, q3a, q3b, q1, q2, q3, best_1_2: Math.max(q1, q2), total }
    };
  }
  const sc = Math.max(0, Math.min(20, parseFloat(fallbackScore) || 0));
  return { score: Math.round(sc * 100) / 100, detail: { ...detail, absent: false, total: Math.round(sc * 100) / 100 } };
}

module.exports = {
  calculateCie,
  calculateAttendancePercentage,
  classifyEligibility,
  calculateAttendanceBuffer,
  isProjectSubject,
  evaluateIaAttendance,
  normalizeIaDetail,
  IA_ATTENDANCE_THRESHOLDS
};

