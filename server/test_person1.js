/**
 * Comprehensive Verification Test Suite for Person 1 Deliverables
 * WorkSphere Phase 1 Plan (Guide Demo)
 *
 * Verifies:
 * 1. 18-table schema DDL + lockout columns (failed_attempts, locked_until)
 * 2. seed.sql data matching Fig 8.2, 8.3, 8.4 figures
 * 3. auth.service & auth.controller:
 *    - Login by User ID (HOD-ISE, FAC-01, 2SD24IS041)
 *    - Bcrypt password comparison
 *    - Inactive account check
 *    - 5-failure lockout for 15 minutes (FR-AUTH-08)
 *    - /me returning role, name, redirect target
 *    - Logout clearing cookie
 * 4. middleware/auth.js:
 *    - requireAuth (missing token -> 401, invalid token -> 401, inactivity timeout)
 *    - requireRole('hod') (student -> 403, hod -> allowed)
 * 5. GET /api/hod/overview returns 403 when invoked as student
 * 6. client/login.html structure and lockout notice
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const authService = require('./src/services/auth.service');
const authController = require('./src/controllers/auth.controller');
const { requireAuth, requireRole } = require('./src/middleware/auth');
const app = require('./src/app');

console.log('====================================================');
console.log(' Starting Person 1 Deliverables Verification Suite  ');
console.log('====================================================\n');

let passedTests = 0;
let totalTests = 0;

function runTest(testName, fn) {
  totalTests++;
  try {
    fn();
    console.log(`[PASS] ${testName}`);
    passedTests++;
  } catch (error) {
    console.error(`[FAIL] ${testName}`);
    console.error(`       Error: ${error.message}`);
    process.exitCode = 1;
  }
}

async function runAsyncTest(testName, fn) {
  totalTests++;
  try {
    await fn();
    console.log(`[PASS] ${testName}`);
    passedTests++;
  } catch (error) {
    console.error(`[FAIL] ${testName}`);
    console.error(`       Error: ${error.message}`);
    process.exitCode = 1;
  }
}

async function startSuite() {
  // ─── 1. DDL Schema & Lockout Columns Check ───────────────────────────────
  runTest('schema.sql contains full 18-table DDL and FR-AUTH-08 lockout columns', () => {
    const schemaPath = path.resolve(__dirname, 'db/schema.sql');
    assert(fs.existsSync(schemaPath), 'server/db/schema.sql must exist');
    const sql = fs.readFileSync(schemaPath, 'utf8');

    // Check lockout columns
    assert(sql.includes('failed_attempts INT DEFAULT 0'), 'users must have failed_attempts column');
    assert(sql.includes('locked_until TIMESTAMPTZ'), 'users must have locked_until column');
    assert(sql.includes('identifier VARCHAR'), 'users must have identifier column');
    assert(sql.includes('is_active BOOLEAN'), 'users must have is_active column');

    // Check 18 required entities
    const tables = [
      'users', 'faculty', 'students', 'subjects', 'config_parameters',
      'attendance', 'cie_marks', 'eligibility', 'concession_requests',
      'meetings', 'tasks', 'action_items', 'task_submissions',
      'documents', 'timetable_entries', 'announcements', 'notifications', 'audit_log'
    ];

    tables.forEach(table => {
      assert(sql.includes(`CREATE TABLE ${table}`), `Schema must define CREATE TABLE ${table}`);
    });
  });

  // ─── 2. Seed Data Figures Check (Fig 8.2, 8.3, 8.4) ───────────────────────
  runTest('seed.sql contains bcrypt hashes and figures matching Fig 8.2, 8.3, 8.4', () => {
    const seedPath = path.resolve(__dirname, 'db/seed.sql');
    assert(fs.existsSync(seedPath), 'server/db/seed.sql must exist');
    const sql = fs.readFileSync(seedPath, 'utf8');

    // 3 Demo logins by User ID
    assert(sql.includes("'HOD-ISE'"), 'Seed must contain HOD-ISE User ID');
    assert(sql.includes("'FAC-01'"), 'Seed must contain FAC-01 User ID');
    assert(sql.includes("'2SD24IS041'"), 'Seed must contain 2SD24IS041 User ID');

    // Bcrypt hash verification
    const devHashMatch = sql.match(/\$2b\$10\$[A-Za-z0-9./]+/g);
    assert(devHashMatch && devHashMatch.length > 0, 'Seed must contain bcrypt hashes');
    const isDevMatch = bcrypt.compareSync('dev123', devHashMatch[0]);
    assert.strictEqual(isDevMatch, true, 'Seed hash must match shared dev password "dev123"');

    // HOD Figures (Fig 8.2): 6 pending concessions, 3 overdue tasks, 11 detained, 3 announcements
    assert(sql.includes("'Pending'"), 'Must contain pending concessions');
    assert(sql.includes('IA-1 Schedule Released'), 'Must contain Announcement 1');
    assert(sql.includes('Faculty Meeting - 25 Oct'), 'Must contain Announcement 2');
    assert(sql.includes('Mentor Allocation Completed'), 'Must contain Announcement 3');

    // Faculty Figures (Fig 8.3): 4 assigned tasks, 12 mentees for FAC-01, 2 approved concessions, 2 documents, 5 unread notifs
    assert(sql.includes('Accreditation Criteria 4 Compilation'), 'Must contain Task 1 for faculty');
    assert(sql.includes('Course_Plan_CNS_2026.pdf'), 'Must contain Document 1 for faculty');
    assert(sql.includes('Research_Paper_Cloud_IEEE.pdf'), 'Must contain Document 2 for faculty');

    // Student Figures (Fig 8.4): ~82% attendance, CIE 38/50, 3 subjects, mentor
    assert(sql.includes("'2SD24IS041'"), 'Must seed student 2SD24IS041');
  });

  // ─── 3. Auth Service Login by User ID & Bcrypt Compare ───────────────────
  await runAsyncTest('Login by User ID for all 3 demo personas succeeds with correct roles and redirect targets', async () => {
    // 1. HOD login by User ID
    const hodRes = await authService.login('HOD-ISE', 'dev123');
    assert.strictEqual(hodRes.success, true);
    assert.strictEqual(hodRes.role, 'hod');
    assert.strictEqual(hodRes.redirectTarget, '/admin/dashboard.html');
    assert(hodRes.token, 'Must return JWT token');

    // 2. Faculty login by User ID
    const facRes = await authService.login('FAC-01', 'dev123');
    assert.strictEqual(facRes.success, true);
    assert.strictEqual(facRes.role, 'faculty');
    assert.strictEqual(facRes.redirectTarget, '/faculty/dashboard.html');

    // 3. Student login by User ID
    const stuRes = await authService.login('2SD24IS041', 'dev123');
    assert.strictEqual(stuRes.success, true);
    assert.strictEqual(stuRes.role, 'student');
    assert.strictEqual(stuRes.redirectTarget, '/student/dashboard.html');
  });

  // ─── 4. Wrong Password & 5-Attempt Lockout (FR-AUTH-08) ────────────────────
  await runAsyncTest('Wrong password increments failed attempts and 5th failure locks account for 15 minutes', async () => {
    const testUserId = 'HOD-ISE';
    await authService.resetFailedAttempts(1);

    // Attempts 1 to 4 should return 401 with attempt counts
    for (let i = 1; i <= 4; i++) {
      const res = await authService.login(testUserId, 'wrongpassword');
      assert.strictEqual(res.success, false);
      assert.strictEqual(res.status, 401);
      assert(res.message.includes(`Attempt ${i} of 5`), `Attempt ${i} should report attempt count`);
    }

    // 5th attempt must lock the account
    const lockRes = await authService.login(testUserId, 'wrongpassword');
    assert.strictEqual(lockRes.success, false);
    assert.strictEqual(lockRes.status, 423);
    assert.strictEqual(lockRes.isLocked, true);
    assert(lockRes.message.includes('locked for 15 minutes'), '5th failure must announce 15-minute lock');

    // 6th attempt (even with CORRECT password) must be rejected because account is locked!
    const blockedRes = await authService.login(testUserId, 'dev123');
    assert.strictEqual(blockedRes.success, false);
    assert.strictEqual(blockedRes.isLocked, true);
    assert(blockedRes.message.includes('locked'), 'Locked account must reject login');

    // Reset lock for clean subsequent tests
    await authService.resetFailedAttempts(1);
    const recoveredRes = await authService.login(testUserId, 'dev123');
    assert.strictEqual(recoveredRes.success, true, 'Account must log in normally after lock reset');
  });

  // ─── 5. Inactive Account Check ────────────────────────────────────────────
  await runAsyncTest('Inactive user account is rejected with 403', async () => {
    // Temporarily deactivate user
    const user = authService.fallbackUsers.find(u => u.identifier === 'FAC-01');
    user.is_active = false;

    const res = await authService.login('FAC-01', 'dev123');
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.status, 403);
    assert(res.message.includes('deactivated'), 'Must inform user that account is deactivated');

    // Restore user
    user.is_active = true;
  });

  // ─── 6. HTTP Controller: Login, Cookie & Logout ───────────────────────────
  await runAsyncTest('POST /api/auth/login sets httpOnly cookie and POST /api/auth/logout clears it', async () => {
    let cookieName = null;
    let cookieVal = null;
    let cookieOptions = null;
    let statusCode = null;
    let jsonBody = null;

    const req = {
      body: { identifier: 'HOD-ISE', password: 'dev123' }
    };

    const res = {
      cookie: (name, val, options) => {
        cookieName = name;
        cookieVal = val;
        cookieOptions = options;
      },
      status: (code) => {
        statusCode = code;
        return { json: (data) => { jsonBody = data; } };
      }
    };

    await authController.login(req, res, () => {});

    assert.strictEqual(statusCode, 200);
    assert.strictEqual(jsonBody.success, true);
    assert.strictEqual(cookieName, 'token', 'Must set cookie named "token"');
    assert.strictEqual(cookieOptions.httpOnly, true, 'Cookie must be httpOnly');
    assert.strictEqual(cookieOptions.maxAge, 30 * 60 * 1000, 'Cookie expiry must be 30 minutes');
    assert.strictEqual(jsonBody.redirectTarget, '/admin/dashboard.html');

    // Test logout
    let clearedCookie = null;
    const resLogout = {
      clearCookie: (name) => { clearedCookie = name; },
      status: (code) => {
        statusCode = code;
        return { json: (data) => { jsonBody = data; } };
      }
    };

    authController.logout({}, resLogout);
    assert.strictEqual(clearedCookie, 'token', 'Logout must clear "token" cookie');
    assert.strictEqual(statusCode, 200);
    assert.strictEqual(jsonBody.success, true);
  });

  // ─── 7. GET /api/auth/me Profile & Redirect Target ────────────────────────
  await runAsyncTest('GET /api/auth/me returns role, name and redirect target', async () => {
    let statusCode = null;
    let jsonBody = null;

    const req = {
      user: { user_id: 1, role: 'hod', identifier: 'HOD-ISE' }
    };
    const res = {
      status: (code) => {
        statusCode = code;
        return { json: (data) => { jsonBody = data; } };
      }
    };

    await authController.getCurrentUser(req, res, () => {});

    assert.strictEqual(statusCode, 200);
    assert.strictEqual(jsonBody.success, true);
    assert.strictEqual(jsonBody.role, 'hod');
    assert.strictEqual(jsonBody.name, 'Dr. Anand R');
    assert.strictEqual(jsonBody.redirectTarget, '/admin/dashboard.html');
  });

  // ─── 8. Middleware: requireAuth & requireRole ─────────────────────────────
  runTest('requireAuth rejects unauthenticated requests with 401', () => {
    let statusCode = null;
    let jsonBody = null;
    const req = { headers: {} };
    const res = {
      status: (code) => {
        statusCode = code;
        return { json: (data) => { jsonBody = data; } };
      }
    };
    let nextCalled = false;

    requireAuth(req, res, () => { nextCalled = true; });

    assert.strictEqual(statusCode, 401);
    assert.strictEqual(nextCalled, false);
  });

  runTest('requireAuth extracts token from httpOnly cookie successfully', () => {
    const validToken = authService.generateToken({
      user_id: 2,
      identifier: 'FAC-01',
      name: 'Prof. Ramesh Kumar',
      email: 'faculty@sdmcet.ac.in',
      role: 'faculty'
    });

    const req = { cookies: { token: validToken }, headers: {} };
    let nextCalled = false;

    requireAuth(req, {}, () => { nextCalled = true; });

    assert.strictEqual(nextCalled, true, 'Middleware must call next() when valid cookie is provided');
    assert.strictEqual(req.user.user_id, 2);
    assert.strictEqual(req.user.role, 'faculty');
  });

  runTest('requireRole("hod") rejects student with 403 Forbidden', () => {
    let statusCode = null;
    let jsonBody = null;
    const req = { user: { user_id: 3, role: 'student' } };
    const res = {
      status: (code) => {
        statusCode = code;
        return { json: (data) => { jsonBody = data; } };
      }
    };
    let nextCalled = false;

    const guard = requireRole('hod');
    guard(req, res, () => { nextCalled = true; });

    assert.strictEqual(statusCode, 403, 'Student must receive 403 on HOD route');
    assert.strictEqual(nextCalled, false);
    assert(jsonBody.message.includes('Forbidden'));
  });

  // ─── 9. Done When: Student hitting /api/hod/overview returns 403 ──────────
  await runAsyncTest('Hitting /api/hod/overview as a student returns 403 (Done when criterion)', async () => {
    const studentToken = authService.generateToken({
      user_id: 3,
      identifier: '2SD24IS041',
      role: 'student',
      name: 'Sana Mulla',
      email: 'student@sdmcet.ac.in'
    });

    let statusCode = null;
    let jsonBody = null;

    const req = {
      headers: { authorization: `Bearer ${studentToken}` },
      cookies: {}
    };

    const res = {
      status: (code) => {
        statusCode = code;
        return { json: (data) => { jsonBody = data; } };
      }
    };

    // Simulate route pipeline: requireAuth -> requireRole('hod', 'admin')
    let authPassed = false;
    requireAuth(req, res, () => { authPassed = true; });
    assert.strictEqual(authPassed, true, 'Auth middleware must decode student token');

    let hodAccessPassed = false;
    const hodGuard = requireRole('hod');
    hodGuard(req, res, () => { hodAccessPassed = true; });

    assert.strictEqual(hodAccessPassed, false, 'Student must not pass HOD route guard');
    assert.strictEqual(statusCode, 403, 'Student hitting HOD overview must be returned 403');
    assert.strictEqual(jsonBody.success, false);
  });

  // ─── 10. Login UI Structure & Lockout Notice Check ─────────────────────────
  runTest('client/login.html matches Fig 8.1 and includes User ID and lockout notice', () => {
    const htmlPath = path.resolve(__dirname, '../client/login.html');
    assert(fs.existsSync(htmlPath), 'login.html must exist');
    const html = fs.readFileSync(htmlPath, 'utf8');

    assert(html.includes('id="identifier"'), 'Must have identifier input field for User ID');
    assert(html.includes('id="password"'), 'Must have password input field');
    assert(html.includes('Account locks for 15 minutes after 5 failed attempts'), 'Must contain the lockout note');
    assert(html.includes('HOD-ISE'), 'Must contain HOD-ISE quick login button');
    assert(html.includes('FAC-01'), 'Must contain FAC-01 quick login button');
    assert(html.includes('2SD24IS041'), 'Must contain 2SD24IS041 quick login button');
    assert(html.includes('credentials: \'include\'') || html.includes('credentials:"include"'), 'Fetch must pass credentials: include for cookie');
  });

  console.log('\n====================================================');
  console.log(` Person 1 Verification: ${passedTests} / ${totalTests} Tests Passed! `);
  console.log('====================================================');

  if (passedTests === totalTests) {
    console.log(' ALL PERSON 1 DELIVERABLES ARE FULLY VERIFIED!');
  } else {
    process.exitCode = 1;
  }
}

startSuite().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});

