/**
 * Test Suite: Member 2 - Faculty Module (Phase 1)
 * Direct In-Process Controller & Service Verification
 */

const assert = require('assert');
const attendanceController = require('./src/controllers/attendance.controller');
const cieController = require('./src/controllers/cie.controller');
const facultyAcademicController = require('./src/controllers/facultyAcademic.controller');
const attendanceService = require('./src/services/attendance.service');
const cieService = require('./src/services/cie.service');
const facultyAcademicService = require('./src/services/facultyAcademic.service');
const { calculateCie, calculateAttendancePercentage, classifyEligibility, calculateAttendanceBuffer } = require('./src/services/cieEngine');
const facultyMockStore = require('./src/services/facultyMockStore');
const { requireAuth, requireRole } = require('./src/middleware/auth');

console.log('================================================================');
console.log(' Starting Member 2 - Faculty Module Phase 1 Verification Tests  ');
console.log('================================================================\n');

let passedTests = 0;
let totalTests = 0;

function runTest(testName, fn) {
  totalTests++;
  try {
    fn();
    console.log(`[PASS] ${testName}`);
    passedTests++;
  } catch (err) {
    console.error(`[FAIL] ${testName}`);
    console.error(`       ${err.message}`);
    process.exitCode = 1;
  }
}

async function runAsyncTest(testName, fn) {
  totalTests++;
  try {
    await fn();
    console.log(`[PASS] ${testName}`);
    passedTests++;
  } catch (err) {
    console.error(`[FAIL] ${testName}`);
    console.error(`       ${err.message}`);
    process.exitCode = 1;
  }
}

// Helper to create mock req and res
function createMockHttp(options = {}) {
  let statusCode = 200;
  let jsonBody = null;
  let nextCalled = false;
  let nextError = null;

  const req = {
    user: options.user || null,
    headers: options.headers || {},
    cookies: options.cookies || {},
    params: options.params || {},
    query: options.query || {},
    body: options.body || {}
  };

  const res = {
    status: (code) => {
      statusCode = code;
      return res;
    },
    json: (data) => {
      jsonBody = data;
      return res;
    }
  };

  const next = (err) => {
    nextCalled = true;
    nextError = err;
    if (err && err.status) {
      statusCode = err.status;
      jsonBody = { success: false, message: err.message };
    }
  };

  return { req, res, next, getStatus: () => statusCode, getBody: () => jsonBody, isNextCalled: () => nextCalled, getError: () => nextError };
}

async function executeSuite() {
  const facultyUser = { user_id: 3, identifier: 'FAC-01', role: 'faculty', name: 'Dr. Varsha S. Jadhav' };
  const otherFacultyUser = { user_id: 5, identifier: 'FAC-02', role: 'faculty', name: 'Prof. Rajesh M.' };
  const studentUser = { user_id: 4, identifier: '2SD24IS001', role: 'student', name: 'Student Representative' };
  const hodUser = { user_id: 2, identifier: 'HOD-ISE', role: 'hod', name: 'Dr. Jagadeesh D. Pujari' };

  // 1. Math Formula & Calculation Engine Tests
  runTest('1. CIE Calculation Engine: ((best 2 of 3 IA)*0.3) + CTA', () => {
    // Best 2 of (40, 50, 30) = 50, 40 -> (50+40)*0.3 = 27 + 18 (CTA) = 45
    const cie1 = calculateCie(40, 50, 30, 18);
    assert.strictEqual(cie1, 45);

    // Best 2 of (25, 20, 22) = 25, 22 -> (25+22)*0.3 = 14.1 + 10 = 24.1
    const cie2 = calculateCie(25, 20, 22, 10);
    assert.strictEqual(cie2, 24.1);

    // Clamping checks: IA > 50 clamped to 50, CTA > 20 clamped to 20
    const clamped = calculateCie(60, 55, 10, 25);
    assert.strictEqual(clamped, 50); // (50+50)*0.3 = 30 + 20 = 50
  });

  runTest('2. Attendance % Engine: ((Attended + Concession) / Held) * 100', () => {
    // 36 attended, 0 concession, 45 held = 80.00%
    const att1 = calculateAttendancePercentage(45, 36, 0);
    assert.strictEqual(att1, 80);

    // 31 attended, 3 concession, 45 held = (34/45)*100 = 75.56%
    const att2 = calculateAttendancePercentage(45, 31, 3);
    assert.strictEqual(att2, 75.56);

    // 0 held handles division by zero safely
    const zeroHeld = calculateAttendancePercentage(0, 0, 0);
    assert.strictEqual(zeroHeld, 0);
  });

  runTest('3. Eligibility Classifier: 4-State Detection per SRS', () => {
    assert.strictEqual(classifyEligibility(80, 35), 'Eligible');
    assert.strictEqual(classifyEligibility(74.5, 35), 'Detained (Attendance)');
    assert.strictEqual(classifyEligibility(80, 18), 'Detained (CIE)');
    assert.strictEqual(classifyEligibility(70, 15), 'Detained (Both)');
  });

  // 2. Auth & Role Guardrails
  runTest('4. Middleware: requireAuth rejects unauthenticated requests with 401', () => {
    const { req, res, next, getStatus } = createMockHttp();
    requireAuth(req, res, next);
    assert.strictEqual(getStatus(), 401);
  });

  runTest('5. Middleware: requireRole rejects student role on faculty route with 403', () => {
    const { req, res, next, getStatus } = createMockHttp({ user: studentUser });
    const guard = requireRole('faculty', 'hod', 'admin');
    guard(req, res, next);
    assert.strictEqual(getStatus(), 403);
  });

  runTest('6. Middleware: requireRole permits faculty and hod roles', () => {
    let nextFaculty = false;
    let nextHod = false;
    const guard = requireRole('faculty', 'hod', 'admin');
    guard({ user: facultyUser }, {}, () => { nextFaculty = true; });
    guard({ user: hodUser }, {}, () => { nextHod = true; });
    assert(nextFaculty && nextHod, 'Both faculty and hod must be permitted');
  });

  // 3. Subject & Student Endpoints
  await runAsyncTest('7. GET /api/faculty/me/subjects returns assigned subjects for FAC-01', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({ user: facultyUser });
    await attendanceController.getFacultySubjects(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert(getBody().success);
    assert(Array.isArray(getBody().data));
    assert(getBody().data.length >= 2);
    assert(getBody().data.some(s => s.code === '18CS51'));
    assert(getBody().data.some(s => s.code === '18CS52'));
  });

  await runAsyncTest('8. Ownership Guardrail: FAC-01 accessing unassigned Subject 3 returns 403', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser,
      params: { subjectId: '3' }
    });
    await attendanceController.getSubjectStudents(req, res, next);
    assert.strictEqual(getStatus(), 403);
    assert.strictEqual(getBody().success, false);
    assert(getBody().message.includes('Access denied'));
  });

  await runAsyncTest('9. Ownership Guardrail: HOD can access any subject (e.g. Subject 3)', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: hodUser,
      params: { subjectId: '3' }
    });
    await attendanceController.getSubjectStudents(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert.strictEqual(getBody().success, true);
  });

  // 4. Attendance Operations
  await runAsyncTest('10. GET /api/faculty/subjects/1/attendance returns full attendance roster', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser,
      params: { subjectId: '1' }
    });
    await attendanceController.getSubjectAttendance(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert(getBody().success);
    assert(getBody().data.subject);
    assert(Array.isArray(getBody().data.students));
    assert(getBody().data.students.length > 0);
    const st = getBody().data.students[0];
    assert(typeof st.attendance_percentage === 'number');
    assert(st.eligibility_status);
  });

  await runAsyncTest('11. POST /api/faculty/subjects/1/attendance batch saves and recalculates eligibility', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser,
      params: { subjectId: '1' },
      body: {
        records: [
          { usn: '2SD24IS001', classes_held: 50, classes_attended: 45 },
          { usn: '2SD24IS002', classes_held: 50, classes_attended: 43 }
        ]
      }
    });
    await attendanceController.saveBatchAttendance(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert(getBody().success);

    // Verify stored
    const checkHttp = createMockHttp({ user: facultyUser, params: { subjectId: '1' } });
    await attendanceController.getSubjectAttendance(checkHttp.req, checkHttp.res, checkHttp.next);
    const student1 = checkHttp.getBody().data.students.find(s => s.usn === '2SD24IS001');
    assert.strictEqual(student1.classes_held, 50);
    assert.strictEqual(student1.classes_attended, 45);
    assert.strictEqual(student1.attendance_percentage, 90);
  });

  await runAsyncTest('12. POST /api/faculty/subjects/1/attendance rejects invalid counts (attended > held)', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser,
      params: { subjectId: '1' },
      body: {
        records: [{ usn: '2SD24IS001', classes_held: 40, classes_attended: 48 }]
      }
    });
    await attendanceController.saveBatchAttendance(req, res, next);
    assert.strictEqual(getStatus(), 400);
    assert.strictEqual(getBody().success, false);
    assert(getBody().message.includes('cannot exceed'));
  });

  await runAsyncTest('13. PUT /api/faculty/subjects/1/attendance/:usn updates single student attendance', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser,
      params: { subjectId: '1', usn: '2SD24IS003' },
      body: { classes_held: 50, classes_attended: 42 }
    });
    await attendanceController.updateStudentAttendance(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert(getBody().success);
    assert.strictEqual(getBody().data.classes_attended, 42);
  });

  // 5. CIE Marks Operations
  await runAsyncTest('14. GET /api/faculty/subjects/1/cie returns CIE marks gradebook', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser,
      params: { subjectId: '1' }
    });
    await cieController.getSubjectCie(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert(getBody().success);
    assert(Array.isArray(getBody().data.students));
    const st = getBody().data.students[0];
    assert('ia1' in st && 'ia2' in st && 'ia3' in st && 'cta' in st && 'calculated_cie' in st);
  });

  await runAsyncTest('15. POST /api/faculty/subjects/1/cie calculates CIE using formula and saves batch', async () => {
    // 2SD24IS001: IA 40, 50, 30. Best 2 = 50, 40 -> 90 * 0.3 = 27. CTA 18 -> Total 45.
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser,
      params: { subjectId: '1' },
      body: {
        records: [{ usn: '2SD24IS001', ia1: 40, ia2: 50, ia3: 30, cta: 18 }]
      }
    });
    await cieController.saveBatchCie(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert(getBody().success);

    // Verify calculation
    const checkHttp = createMockHttp({ user: facultyUser, params: { subjectId: '1' } });
    await cieController.getSubjectCie(checkHttp.req, checkHttp.res, checkHttp.next);
    const st1 = checkHttp.getBody().data.students.find(s => s.usn === '2SD24IS001');
    assert.strictEqual(st1.calculated_cie, 45);
  });

  await runAsyncTest('16. PUT /api/faculty/subjects/1/cie/:usn updates single student marks', async () => {
    // 2SD24IS002: IA 35, 45, 20. Best 2 = 45, 35 -> 80 * 0.3 = 24. CTA 16 -> Total 40.
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser,
      params: { subjectId: '1', usn: '2SD24IS002' },
      body: { ia1: 35, ia2: 45, ia3: 20, cta: 16 }
    });
    await cieController.updateStudentCie(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert(getBody().success);
    assert.strictEqual(getBody().data.calculated_cie, 40);
  });

  // 6. Eligibility & At-Risk Monitoring
  await runAsyncTest('17. GET /api/faculty/subjects/1/eligibility returns status flags & buffers', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser,
      params: { subjectId: '1' }
    });
    await facultyAcademicController.getSubjectEligibility(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert(getBody().success);
    assert(Array.isArray(getBody().data.students));
    const detainedStudent = getBody().data.students.find(s => s.usn === '2SD24IS007');
    assert(detainedStudent);
    assert.strictEqual(detainedStudent.risk_flag, 'Detained');
    assert(detainedStudent.classes_needed > 0);
  });

  await runAsyncTest('18. GET /api/faculty/me/at-risk-students returns at-risk and detained students', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({ user: facultyUser });
    await facultyAcademicController.getAtRiskStudents(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert(getBody().success);
    assert(Array.isArray(getBody().data));
    assert(getBody().data.length > 0);
    const sample = getBody().data[0];
    assert(sample.risk_flag === 'At-Risk' || sample.risk_flag === 'Detained');
  });

  // 7. Concessions & One-Click Apply Guardrail
  await runAsyncTest('19. GET /api/faculty/me/concessions returns concessions for faculty subjects', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({ user: facultyUser });
    await facultyAcademicController.getFacultyConcessions(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert(getBody().success);
    assert(Array.isArray(getBody().data));
    assert(getBody().data.some(c => c.request_id === 101));
  });

  await runAsyncTest('20. POST /api/faculty/me/concessions/:id/apply REJECTS non-approved request (status: Rejected)', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser,
      params: { requestId: '104' } // Status: Rejected
    });
    await facultyAcademicController.applyConcession(req, res, next);
    assert.strictEqual(getStatus(), 400);
    assert.strictEqual(getBody().success, false);
    assert(getBody().message.includes('Only requests with status \'Approved\''));
  });

  await runAsyncTest('21. POST /api/faculty/me/concessions/:id/apply REJECTS pending request (status: Pending)', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser,
      params: { requestId: '105' } // Status: Pending
    });
    await facultyAcademicController.applyConcession(req, res, next);
    assert.strictEqual(getStatus(), 400);
    assert.strictEqual(getBody().success, false);
  });

  await runAsyncTest('22. POST /api/faculty/me/concessions/:id/apply successfully applies approved concession', async () => {
    // Request 101 for Eshwar Prasad (2SD24IS005), subject 1, classes_to_add: 3
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser,
      params: { requestId: '101' }
    });
    await facultyAcademicController.applyConcession(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert(getBody().success);

    // Verify concession_added has been credited
    const checkHttp = createMockHttp({ user: facultyUser, params: { subjectId: '1' } });
    await attendanceController.getSubjectAttendance(checkHttp.req, checkHttp.res, checkHttp.next);
    const student = checkHttp.getBody().data.students.find(s => s.usn === '2SD24IS005');
    assert(student.concession_added >= 3, `Expected concession_added >= 3, got ${student.concession_added}`);
  });

  console.log('\n================================================================');
  console.log(` Results: ${passedTests} / ${totalTests} Tests Passed`);
  console.log('================================================================\n');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

executeSuite();
