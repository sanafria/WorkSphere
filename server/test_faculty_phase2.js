/**
 * Test Suite: Member 2 - Faculty Module (Phase 2)
 * Mentoring & Academic Scheduling Direct In-Process Controller & Service Verification
 */

const assert = require('assert');
const db = require('./src/config/db');
// Isolate controller/service unit tests to in-memory fixtures so live Neon DB is never mutated
db.query = async (sql) => {
  if (String(sql).includes('FROM timetable_entries')) {
    return {
      rows: [
        {
          entry_id: 901,
          faculty_id: 'FAC-01',
          day_of_week: 'Monday',
          time_slot: '09:00 AM - 10:00 AM',
          subject_code: '22UISC501',
          subject_name: 'Java Programming',
          room_number: 'Hall 32',
          semester: 5,
          section: 'A'
        }
      ]
    };
  }
  throw new Error('MOCK_ISOLATED_TEST_MODE');
};
const mentoringController = require('./src/controllers/mentoring.controller');
const mentoringService = require('./src/services/mentoring.service');
const facultyMockStore = require('./src/services/facultyMockStore');
const { requireAuth, requireRole } = require('./src/middleware/auth');

console.log('================================================================');
console.log(' Starting Member 2 - Faculty Module Phase 2 Verification Tests  ');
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
  const facultyUser1 = { user_id: 3, identifier: 'FAC-01', role: 'faculty', name: 'Dr. Varsha S. Jadhav' };
  const facultyUser2 = { user_id: 5, identifier: 'FAC-02', role: 'faculty', name: 'Prof. Rajesh M.' };
  const studentUser = { user_id: 4, identifier: '2SD24IS001', role: 'student', name: 'Student Representative' };
  const hodUser = { user_id: 2, identifier: 'HOD-ISE', role: 'hod', name: 'Dr. Jagadeesh D. Pujari' };

  // 1. Middleware Checks
  runTest('1. Middleware: requireAuth rejects unauthenticated requests with 401', () => {
    const { req, res, next, getStatus } = createMockHttp({ user: null });
    requireAuth(req, res, next);
    assert.strictEqual(getStatus(), 401);
  });

  runTest('2. Middleware: requireRole rejects student role on faculty mentoring routes with 403', () => {
    const { req, res, next, getStatus } = createMockHttp({ user: studentUser });
    const guard = requireRole('faculty', 'hod', 'admin');
    guard(req, res, next);
    assert.strictEqual(getStatus(), 403);
  });

  runTest('3. Middleware: requireRole permits faculty and hod roles', () => {
    const { req: r1, res: s1, next: n1, isNextCalled: nc1 } = createMockHttp({ user: facultyUser1 });
    const guard = requireRole('faculty', 'hod', 'admin');
    guard(r1, s1, n1);
    assert.strictEqual(nc1(), true);

    const { req: r2, res: s2, next: n2, isNextCalled: nc2 } = createMockHttp({ user: hodUser });
    guard(r2, s2, n2);
    assert.strictEqual(nc2(), true);
  });

  // 2. Mentee Listing & Metrics
  await runAsyncTest('4. GET /api/faculty/me/mentees returns assigned mentees for FAC-01', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({ user: facultyUser1 });
    await mentoringController.getFacultyMentees(req, res, next);

    assert.strictEqual(getStatus(), 200);
    const body = getBody();
    assert.strictEqual(body.success, true);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.count > 0);

    // Verify all returned mentees belong to FAC-01
    body.data.forEach(m => {
      assert.strictEqual(m.mentor_id, 'FAC-01');
      assert.ok(m.usn);
      assert.ok(m.student_name);
      assert.ok(typeof m.overall_attendance === 'number');
      assert.ok(typeof m.overall_cie === 'number');
      assert.ok(['Eligible', 'At-Risk', 'Detained'].includes(m.risk_flag));
    });
  });

  await runAsyncTest('5. Mentee calculations: Risk flag properly identifies Detained student', async () => {
    const mentees = await mentoringService.getFacultyMentees('FAC-01', 'faculty');
    // 2SD24IS005 has low attendance in initial data (68.89% < 75%)
    const detainedStudent = mentees.find(m => m.usn === '2SD24IS005');
    assert.ok(detainedStudent, 'Student 2SD24IS005 should be in mentees');
    assert.strictEqual(detainedStudent.risk_flag, 'Detained');
    assert.ok(detainedStudent.detained_subjects_count >= 1);
  });

  // 3. Ownership Guardrails (Non-negotiable)
  await runAsyncTest('6. Ownership Guardrail: FAC-01 accessing unassigned mentee 2SD24IS003 (FAC-02) returns 403', async () => {
    const { req, res, next, getStatus } = createMockHttp({
      user: facultyUser1,
      params: { usn: '2SD24IS003' } // Assigned to FAC-02
    });

    await mentoringController.getMenteeProfile(req, res, next);
    assert.strictEqual(getStatus(), 403);
  });

  await runAsyncTest('7. Ownership Guardrail: FAC-01 logging remark for unassigned mentee returns 403', async () => {
    const { req, res, next, getStatus } = createMockHttp({
      user: facultyUser1,
      params: { usn: '2SD24IS003' },
      body: { remarks: 'Trying to counsel student of other faculty', meeting_date: '2026-11-12' }
    });

    await mentoringController.addMentoringRemark(req, res, next);
    assert.strictEqual(getStatus(), 403);
  });

  await runAsyncTest('8. Ownership Guardrail: HOD can access any mentee (e.g. 2SD24IS003)', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: hodUser,
      params: { usn: '2SD24IS003' }
    });

    await mentoringController.getMenteeProfile(req, res, next);
    assert.strictEqual(getStatus(), 200);
    const body = getBody();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.student.usn, '2SD24IS003');
  });

  // 4. Mentee Profile View
  await runAsyncTest('9. GET /api/faculty/me/mentees/:usn returns comprehensive profile & course breakdown', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser1,
      params: { usn: '2SD24IS001' }
    });

    await mentoringController.getMenteeProfile(req, res, next);
    assert.strictEqual(getStatus(), 200);
    const body = getBody();
    assert.strictEqual(body.success, true);
    assert.ok(body.data.student);
    assert.strictEqual(body.data.student.usn, '2SD24IS001');
    assert.ok(Array.isArray(body.data.academic_breakdown));
    assert.ok(body.data.academic_breakdown.length > 0);

    // Verify course breakdown fields
    const course = body.data.academic_breakdown[0];
    assert.ok(course.course_code);
    assert.ok(course.course_name);
    assert.ok(course.attendance_percentage !== undefined);
    assert.ok(course.calculated_cie !== undefined);
    assert.ok(course.eligibility_status);
  });

  // 5. Mentoring Remark Logging & Validation
  await runAsyncTest('10. POST /api/faculty/me/mentees/:usn/remarks rejects empty remarks with 400', async () => {
    const { req, res, next, getStatus } = createMockHttp({
      user: facultyUser1,
      params: { usn: '2SD24IS001' },
      body: { remarks: '   ', action_points: 'Something' }
    });

    await mentoringController.addMentoringRemark(req, res, next);
    assert.strictEqual(getStatus(), 400);
  });

  await runAsyncTest('11. POST /api/faculty/me/mentees/:usn/remarks successfully records mentoring session', async () => {
    const testRemarks = 'Discussed IA-2 preparation and semester Mini Project progress. Advised to focus on socket programming.';
    const testActions = 'Complete tutorial 4 by Monday; review lab experiment 6.';
    const testDate = '2026-11-12';

    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser1,
      params: { usn: '2SD24IS001' },
      body: { remarks: testRemarks, action_points: testActions, meeting_date: testDate }
    });

    await mentoringController.addMentoringRemark(req, res, next);
    assert.strictEqual(getStatus(), 201);
    const body = getBody();
    assert.strictEqual(body.success, true);
    assert.ok(body.record);
    assert.strictEqual(body.record.student_usn, '2SD24IS001');
    assert.strictEqual(body.record.remarks, testRemarks);
    assert.strictEqual(body.record.action_points, testActions);
    assert.strictEqual(body.record.meeting_date, testDate);
  });

  // 6. Mentoring History Timeline
  await runAsyncTest('12. GET /api/faculty/me/mentees/:usn/history returns chronologically ordered history', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser1,
      params: { usn: '2SD24IS001' }
    });

    await mentoringController.getMenteeHistory(req, res, next);
    assert.strictEqual(getStatus(), 200);
    const body = getBody();
    assert.strictEqual(body.success, true);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length >= 2); // Initial session + newly added session

    // Ensure first record is the most recent (2026-11-12)
    assert.strictEqual(body.data[0].meeting_date, '2026-11-12');
  });

  // 7. Faculty Timetable Retrieval (Read-Only)
  await runAsyncTest('13. GET /api/faculty/me/timetable returns weekly instructional schedule for FAC-01', async () => {
    if (facultyMockStore.timetable.length === 0) {
      facultyMockStore.timetable.push({
        entry_id: 901,
        faculty_id: 'FAC-01',
        day_of_week: 'Monday',
        time_slot: '09:00 AM - 10:00 AM',
        subject_code: '22UISC501',
        subject_name: 'Java Programming',
        room_number: 'Hall 32',
        semester: 5,
        section: 'A'
      });
    }
    const { req, res, next, getStatus, getBody } = createMockHttp({ user: facultyUser1 });
    await mentoringController.getFacultyTimetable(req, res, next);

    assert.strictEqual(getStatus(), 200);
    const body = getBody();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.faculty_id, 'FAC-01');
    assert.ok(Array.isArray(body.data));
    assert.ok(body.count > 0);

    // Verify timetable slot attributes
    const entry = body.data[0];
    assert.ok(entry.entry_id);
    assert.ok(entry.day_of_week);
    assert.ok(entry.time_slot);
    assert.ok(entry.subject_code);
    assert.ok(entry.subject_name);
    assert.ok(entry.room_number);
    assert.ok(entry.semester);
    assert.ok(entry.section);
  });

  await runAsyncTest('14. Timetable is read-only for faculty: FAC-01 only receives assigned classes', async () => {
    const timetable = await mentoringService.getFacultyTimetable('FAC-01');
    timetable.forEach(t => {
      assert.strictEqual(t.faculty_id, 'FAC-01');
    });
  });

  // 8. Edge Case: Non-existent USN
  await runAsyncTest('15. Mentee profile with non-existent USN returns 403 or error', async () => {
    const { req, res, next, getStatus } = createMockHttp({
      user: facultyUser1,
      params: { usn: 'NON_EXISTENT_USN_999' }
    });

    await mentoringController.getMenteeProfile(req, res, next);
    assert.ok(getStatus() === 403 || getStatus() === 404 || getStatus() === 500);
  });

  console.log('\n================================================================');
  console.log(` Results: ${passedTests} / ${totalTests} Tests Passed`);
  console.log('================================================================\n');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
  process.exit(0);
}

executeSuite().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});

