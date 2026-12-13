/**
 * Test Suite: Member 2 - Faculty Module (Phase 3)
 * Department Workflow & Institutional Governance Verification
 * (Department Tasks, Minutes of Meeting & Action Items, Private Documents Vault, Department Announcements)
 */

const assert = require('assert');
const db = require('./src/config/db');
// Isolate controller/service unit tests to facultyMockStore so live Neon DB is never mutated
db.query = async () => { throw new Error('MOCK_ISOLATED_TEST_MODE'); };
const facultyTaskController = require('./src/controllers/facultyTask.controller');
const facultyTaskService = require('./src/services/facultyTask.service');
const facultyMeetingController = require('./src/controllers/facultyMeeting.controller');
const facultyMeetingService = require('./src/services/facultyMeeting.service');
const facultyDocumentController = require('./src/controllers/facultyDocument.controller');
const facultyDocumentService = require('./src/services/facultyDocument.service');
const facultyAnnouncementController = require('./src/controllers/facultyAnnouncement.controller');
const facultyAnnouncementService = require('./src/services/facultyAnnouncement.service');
const facultyMockStore = require('./src/services/facultyMockStore');
const { requireAuth, requireRole } = require('./src/middleware/auth');

console.log('================================================================');
console.log(' Starting Member 2 - Faculty Module Phase 3 Verification Tests  ');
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
    body: options.body || {},
    file: options.file || null
  };

  const res = {
    status: (code) => {
      statusCode = code;
      return res;
    },
    json: (data) => {
      jsonBody = data;
      return res;
    },
    setHeader: () => res,
    download: (filePath, fileName) => {
      jsonBody = { downloaded: true, filePath, fileName };
      return res;
    }
  };

  const next = (err) => {
    nextCalled = true;
    nextError = err;
    if (err) {
      statusCode = err.status || 500;
      jsonBody = { success: false, message: err.message };
    }
  };

  return {
    req,
    res,
    next,
    getStatus: () => statusCode,
    getBody: () => jsonBody,
    isNextCalled: () => nextCalled,
    getError: () => nextError
  };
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

  runTest('2. Middleware: requireRole rejects student role on faculty workflow routes with 403', () => {
    const { req, res, next, getStatus } = createMockHttp({ user: studentUser });
    const guard = requireRole('faculty', 'hod', 'admin');
    guard(req, res, next);
    assert.strictEqual(getStatus(), 403);
  });

  runTest('3. Middleware: requireRole permits faculty and hod roles', () => {
    const { req: r1, res: res1, next: n1, getStatus: s1 } = createMockHttp({ user: facultyUser1 });
    const guard = requireRole('faculty', 'hod', 'admin');
    guard(r1, res1, n1);
    assert.strictEqual(s1(), 200);

    const { req: r2, res: res2, next: n2, getStatus: s2 } = createMockHttp({ user: hodUser });
    guard(r2, res2, n2);
    assert.strictEqual(s2(), 200);
  });

  // ============================================================================
  // Feature 6: Department Tasks
  // ============================================================================

  await runAsyncTest('4. GET /api/faculty/me/tasks returns assigned tasks for FAC-01', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({ user: facultyUser1 });
    await facultyTaskController.getFacultyTasks(req, res, next);
    assert.strictEqual(getStatus(), 200);
    const body = getBody();
    assert.strictEqual(body.success, true);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length >= 3);
    // All tasks must belong to FAC-01
    body.data.forEach(t => {
      assert.strictEqual(t.assigned_faculty_id, 'FAC-01');
    });
  });

  await runAsyncTest('5. Task Overdue & Submissions Calculation Engine works properly', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({ user: facultyUser1 });
    await facultyTaskController.getFacultyTasks(req, res, next);
    assert.strictEqual(getStatus(), 200);
    const body = getBody();
    const tasks = body.data;

    // Task 2 has a past deadline and should be flagged or have submission details
    const task2 = tasks.find(t => t.task_id === 2);
    assert.ok(task2);
    assert.ok(task2.submission_id || task2.submissions_count >= 1);
  });

  await runAsyncTest('6. Ownership Guardrail: FAC-01 accessing unassigned Task 4 (FAC-02) returns 403', async () => {
    const { req, res, next, getStatus } = createMockHttp({
      user: facultyUser1,
      params: { taskId: 4 }
    });
    await facultyTaskController.getTaskById(req, res, next);
    assert.strictEqual(getStatus(), 403);
  });

  await runAsyncTest('7. Ownership Guardrail: HOD can view any task (e.g. Task 4)', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: hodUser,
      params: { taskId: 4 }
    });
    await facultyTaskController.getTaskById(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert.strictEqual(getBody().success, true);
    assert.strictEqual(getBody().data.task_id, 4);
  });

  await runAsyncTest('8. PATCH /api/faculty/me/tasks/:taskId/status transitions state', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser1,
      params: { taskId: 3 },
      body: { status: 'In Progress' }
    });
    await facultyTaskController.updateTaskStatus(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert.strictEqual(getBody().success, true);
    assert.strictEqual(getBody().data.status, 'In Progress');
  });

  await runAsyncTest('9. Ownership Guardrail: FAC-01 updating status of unassigned Task 4 returns 403', async () => {
    const { req, res, next, getStatus } = createMockHttp({
      user: facultyUser1,
      params: { taskId: 4 },
      body: { status: 'In Progress' }
    });
    await facultyTaskController.updateTaskStatus(req, res, next);
    assert.strictEqual(getStatus(), 403);
  });

  await runAsyncTest('10. POST /api/faculty/me/tasks/:taskId/submissions submits deliverable & transitions status to Submitted', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser1,
      params: { taskId: 3 },
      body: { remarks: 'Completed final lab exam schedule matrix with instructors.' },
      file: { originalname: 'lab_schedule_final.xlsx', path: 'uploads/tasks/lab_schedule_final.xlsx', size: 120000 }
    });
    await facultyTaskController.submitTaskDeliverable(req, res, next);
    assert.strictEqual(getStatus(), 201);
    assert.strictEqual(getBody().success, true);
    assert.ok(getBody().submission);
    assert.strictEqual(getBody().submission.task_id, 3);

    // Verify task status is now Submitted
    const task3 = facultyMockStore.tasks.find(t => t.task_id === 3);
    assert.strictEqual(task3.status, 'Submitted');
  });

  await runAsyncTest('11. Ownership Guardrail: FAC-01 submitting deliverable for Task 4 returns 403', async () => {
    const { req, res, next, getStatus } = createMockHttp({
      user: facultyUser1,
      params: { taskId: 4 },
      body: { remarks: 'Attempting unauthorized submission' }
    });
    await facultyTaskController.submitTaskDeliverable(req, res, next);
    assert.strictEqual(getStatus(), 403);
  });

  await runAsyncTest('12. GET /api/faculty/me/tasks/:taskId/submissions returns submission history', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser1,
      params: { taskId: 3 }
    });
    await facultyTaskController.getTaskSubmissions(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert.strictEqual(getBody().success, true);
    assert.ok(getBody().count >= 1);
  });

  // ============================================================================
  // Feature 7: Minutes of Meeting (MoM) & Action Items
  // ============================================================================

  await runAsyncTest('13. GET /api/faculty/me/meetings returns departmental meetings archive', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({ user: facultyUser1 });
    await facultyMeetingController.getFacultyMeetings(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert.strictEqual(getBody().success, true);
    assert.ok(getBody().count >= 2);
    const m1 = getBody().data.find(m => m.meeting_id === 1);
    assert.ok(m1);
    assert.ok(m1.agenda);
    assert.ok(m1.minutes);
  });

  await runAsyncTest('14. GET /api/faculty/me/meetings/:id returns meeting detail with action items', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser1,
      params: { meetingId: 1 }
    });
    await facultyMeetingController.getMeetingById(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert.strictEqual(getBody().success, true);
    assert.strictEqual(getBody().data.meeting_id, 1);
    assert.ok(Array.isArray(getBody().data.action_items));
  });

  await runAsyncTest('15. GET /api/faculty/me/action-items returns action items assigned to FAC-01', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({ user: facultyUser1 });
    await facultyMeetingController.getFacultyActionItems(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert.strictEqual(getBody().success, true);
    assert.ok(getBody().count >= 2);
    getBody().data.forEach(ai => {
      assert.strictEqual(ai.responsible_faculty_id, 'FAC-01');
    });
  });

  await runAsyncTest('16. Ownership Guardrail: FAC-01 updating status of unassigned Action Item 3 (FAC-02) returns 403', async () => {
    const { req, res, next, getStatus } = createMockHttp({
      user: facultyUser1,
      params: { actionItemId: 3 },
      body: { status: 'Completed' }
    });
    await facultyMeetingController.updateActionItemStatus(req, res, next);
    assert.strictEqual(getStatus(), 403);
  });

  await runAsyncTest('17. PATCH /api/faculty/me/action-items/:id/status updates status to Completed', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser1,
      params: { actionItemId: 2 },
      body: { status: 'Completed' }
    });
    await facultyMeetingController.updateActionItemStatus(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert.strictEqual(getBody().success, true);
    assert.strictEqual(getBody().data.status, 'Completed');
  });

  // ============================================================================
  // Feature 8: Faculty Documents Repository
  // ============================================================================

  await runAsyncTest('18. GET /api/faculty/me/documents strictly isolates private vault to FAC-01', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({ user: facultyUser1 });
    await facultyDocumentController.getFacultyDocuments(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert.strictEqual(getBody().success, true);
    assert.ok(getBody().count >= 3);
    // Zero cross-faculty leakage: No documents from FAC-02 allowed
    getBody().data.forEach(d => {
      assert.strictEqual(d.faculty_id, 'FAC-01');
    });
  });

  await runAsyncTest('19. POST /api/faculty/me/documents registers document with valid metadata', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser1,
      body: { title: 'NBA Self Assessment Report 2026', category: 'Academic' },
      file: { originalname: 'nba_sar_2026.pdf', path: 'uploads/documents/nba_sar_2026.pdf', size: 850000 }
    });
    await facultyDocumentController.uploadDocument(req, res, next);
    assert.strictEqual(getStatus(), 201);
    assert.strictEqual(getBody().success, true);
    assert.ok(getBody().document);
    assert.strictEqual(getBody().document.faculty_id, 'FAC-01');
    assert.strictEqual(getBody().document.title, 'NBA Self Assessment Report 2026');
  });

  await runAsyncTest('20. POST /api/faculty/me/documents rejects invalid category with 400', async () => {
    const { req, res, next, getStatus } = createMockHttp({
      user: facultyUser1,
      body: { title: 'Unknown Doc', category: 'RandomCategory' }
    });
    await facultyDocumentController.uploadDocument(req, res, next);
    assert.strictEqual(getStatus(), 400);
  });

  await runAsyncTest('21. Ownership Guardrail: FAC-01 downloading unowned Document 4 (FAC-02) returns 403', async () => {
    const { req, res, next, getStatus } = createMockHttp({
      user: facultyUser1,
      params: { documentId: 4 }
    });
    await facultyDocumentController.downloadDocument(req, res, next);
    assert.strictEqual(getStatus(), 403);
  });

  await runAsyncTest('22. Ownership Guardrail: FAC-01 deleting unowned Document 4 (FAC-02) returns 403', async () => {
    const { req, res, next, getStatus } = createMockHttp({
      user: facultyUser1,
      params: { documentId: 4 }
    });
    await facultyDocumentController.deleteDocument(req, res, next);
    assert.strictEqual(getStatus(), 403);
  });

  await runAsyncTest('23. DELETE /api/faculty/me/documents/:id deletes document owned by FAC-01', async () => {
    // Delete document 1 (owned by FAC-01)
    const { req, res, next, getStatus, getBody } = createMockHttp({
      user: facultyUser1,
      params: { documentId: 1 }
    });
    await facultyDocumentController.deleteDocument(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert.strictEqual(getBody().success, true);

    // Verify it is no longer in FAC-01 documents list
    const remaining = facultyMockStore.documents.filter(d => d.faculty_id === 'FAC-01');
    assert.strictEqual(remaining.some(d => d.document_id === 1), false);
  });

  // ============================================================================
  // Feature 9: Department Announcements
  // ============================================================================

  await runAsyncTest('24. GET /api/faculty/me/announcements returns circulars feed', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({ user: facultyUser1 });
    await facultyAnnouncementController.getFacultyAnnouncements(req, res, next);
    assert.strictEqual(getStatus(), 200);
    assert.strictEqual(getBody().success, true);
    assert.ok(getBody().count >= 3);
  });

  await runAsyncTest('25. Announcements Priority Sorting: Pinned / Urgent circulars appear first', async () => {
    const { req, res, next, getStatus, getBody } = createMockHttp({ user: facultyUser1 });
    await facultyAnnouncementController.getFacultyAnnouncements(req, res, next);
    assert.strictEqual(getStatus(), 200);
    const notices = getBody().data;
    assert.ok(notices.length >= 2);
    // The first notice should be the pinned / high-priority announcement
    assert.ok(notices[0].is_pinned || notices[0].priority === 'High');
    assert.strictEqual(notices[0].announcement_id, 1);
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
  console.error('Fatal execution error:', err);
  process.exit(1);
});

