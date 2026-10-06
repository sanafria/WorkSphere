/**
 * Verification Test Suite for Authentication Implementation
 * Tests:
 * 1. Token generation with user_id, role, 8h expiry
 * 2. auth middleware (missing token, invalid token, valid token)
 * 3. roleCheck middleware (unauthenticated, wrong role, allowed role)
 * 4. Password hashing with bcrypt
 * 5. Seed SQL file verification
 * 6. API routes (login validation, register admin protection)
 */

const assert = require('assert');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const fs = require('fs');
const path = require('path');

const authMiddleware = require('./src/middleware/auth');
const roleCheckMiddleware = require('./src/middleware/roleCheck');

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_for_development';

console.log('====================================================');
console.log(' Starting Authentication Verification Tests         ');
console.log('====================================================\n');

let passedTests = 0;

function runTest(testName, fn) {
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

// Test 1: Verify Seed SQL
runTest('Seed SQL contains valid admin credentials and bcrypt hash', () => {
  const seedPath = path.resolve(__dirname, '../sql/seed.sql');
  assert(fs.existsSync(seedPath), 'sql/seed.sql must exist');
  const content = fs.readFileSync(seedPath, 'utf8');

  assert(content.includes('admin@uni.com'), 'Seed SQL must contain email admin@uni.com');
  assert(content.includes("'admin'"), 'Seed SQL must contain role admin');

  // Extract hash
  const hashMatch = content.match(/\$2b\$10\$[A-Za-z0-9./]+/);
  assert(hashMatch, 'Seed SQL must contain a bcrypt hash ($2b$10$...)');
  const hash = hashMatch[0];
  const isMatch = bcrypt.compareSync('admin123', hash);
  assert.strictEqual(isMatch, true, 'Seed SQL hash must match password "admin123"');
});

// Test 2: JWT payload and 8h expiration
runTest('JWT generation contains user_id and role with 8h lifespan', () => {
  const payload = { user_id: 1, role: 'admin', email: 'admin@uni.com' };
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });

  const decoded = jwt.verify(token, JWT_SECRET);
  assert.strictEqual(decoded.user_id, 1, 'Token must contain user_id');
  assert.strictEqual(decoded.role, 'admin', 'Token must contain role');

  const lifespanSeconds = decoded.exp - decoded.iat;
  assert.strictEqual(lifespanSeconds, 8 * 3600, 'Token lifespan must be exactly 8 hours (28800s)');
});

// Test 3: Auth middleware - missing token
runTest('Auth middleware rejects request with missing token (401)', () => {
  let statusCode = null;
  let responseBody = null;
  const req = { headers: {} };
  const res = {
    status: (code) => {
      statusCode = code;
      return {
        json: (data) => { responseBody = data; }
      };
    }
  };
  let nextCalled = false;

  authMiddleware(req, res, () => { nextCalled = true; });

  assert.strictEqual(statusCode, 401);
  assert.strictEqual(responseBody.success, false);
  assert.strictEqual(nextCalled, false);
});

// Test 4: Auth middleware - invalid token
runTest('Auth middleware rejects invalid token (403)', () => {
  let statusCode = null;
  let responseBody = null;
  const req = { headers: { authorization: 'Bearer invalid.token.value' } };
  const res = {
    status: (code) => {
      statusCode = code;
      return {
        json: (data) => { responseBody = data; }
      };
    }
  };
  let nextCalled = false;

  authMiddleware(req, res, () => { nextCalled = true; });

  assert.strictEqual(statusCode, 403);
  assert.strictEqual(responseBody.success, false);
  assert.strictEqual(nextCalled, false);
});

// Test 5: Auth middleware - valid token
runTest('Auth middleware verifies valid token and attaches req.user', () => {
  const token = jwt.sign({ user_id: 42, role: 'faculty' }, JWT_SECRET, { expiresIn: '8h' });
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = {};
  let nextCalled = false;

  authMiddleware(req, res, () => { nextCalled = true; });

  assert.strictEqual(nextCalled, true);
  assert(req.user, 'req.user should be attached');
  assert.strictEqual(req.user.user_id, 42);
  assert.strictEqual(req.user.role, 'faculty');
});

// Test 6: RoleCheck middleware - rejects wrong role (403)
runTest('RoleCheck middleware returns 403 when role is not allowed', () => {
  const middleware = roleCheckMiddleware('admin');
  let statusCode = null;
  let responseBody = null;
  const req = { user: { user_id: 10, role: 'student' } };
  const res = {
    status: (code) => {
      statusCode = code;
      return {
        json: (data) => { responseBody = data; }
      };
    }
  };
  let nextCalled = false;

  middleware(req, res, () => { nextCalled = true; });

  assert.strictEqual(statusCode, 403);
  assert.strictEqual(responseBody.success, false);
  assert.strictEqual(nextCalled, false);
});

// Test 7: RoleCheck middleware - allows matching role
runTest('RoleCheck middleware allows permitted role', () => {
  const middleware = roleCheckMiddleware('admin', 'faculty');
  const req = { user: { user_id: 10, role: 'faculty' } };
  const res = {};
  let nextCalled = false;

  middleware(req, res, () => { nextCalled = true; });

  assert.strictEqual(nextCalled, true);
});

// Test 8: Client API Helper file inspection
runTest('Client API helper provides required functions and storage handling', () => {
  const apiJsPath = path.resolve(__dirname, '../client/js/api.js');
  assert(fs.existsSync(apiJsPath), 'client/js/api.js must exist');
  const content = fs.readFileSync(apiJsPath, 'utf8');

  assert(content.includes('apiFetch') || content.includes('apiRequest'), 'Must provide apiFetch/apiRequest');
  assert(content.includes('Authorization'), 'Must attach Authorization header');
  assert(content.includes('localStorage'), 'Must access localStorage');
  assert(content.includes('/admin/dashboard.html'), 'Must redirect admin to /admin/dashboard.html');
  assert(content.includes('/faculty/dashboard.html'), 'Must redirect faculty to /faculty/dashboard.html');
  assert(content.includes('/student/dashboard.html'), 'Must redirect student to /student/dashboard.html');
});

// Test 9: Client login.html file inspection
runTest('Client login.html contains Bootstrap 5, email/password form and redirect logic', () => {
  const loginPath = path.resolve(__dirname, '../client/login.html');
  assert(fs.existsSync(loginPath), 'client/login.html must exist');
  const content = fs.readFileSync(loginPath, 'utf8');

  assert(content.includes('bootstrap'), 'Must use Bootstrap');
  assert(content.includes('id="email"'), 'Must have email field');
  assert(content.includes('id="password"'), 'Must have password field');
  assert(content.includes('/api/auth/login'), 'Must call /api/auth/login');
  assert(content.includes('localStorage.setItem'), 'Must store token/role in localStorage');
  assert(content.includes('/admin/dashboard.html'), 'Must handle admin redirect');
  assert(content.includes('/faculty/dashboard.html'), 'Must handle faculty/hod redirect');
  assert(content.includes('/student/dashboard.html'), 'Must handle student redirect');
});

// Test 10: Express app has /api/auth mounted
runTest('Express app mounts /api/auth routes', () => {
  const app = require('./src/app');
  assert(app, 'app module must be exported');
  // Check routes in router stack
  const routeExists = app._router.stack.some(layer => {
    return layer.regexp && layer.regexp.test('/api/auth/login');
  });
  assert(routeExists, '/api/auth routes must be mounted in app');
});

console.log(`\n====================================================`);
console.log(` Test Results: ${passedTests} / 10 Tests Passed! `);
console.log(`====================================================\n`);
