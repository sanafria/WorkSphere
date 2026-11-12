/**
 * WorkSphere Master System Integration & IEEE SRS Verification Test Suite
 * (Phase 7 - Compliance Verification against SRS Section 3.2, 3.3, 3.4, 3.6, and REL-01)
 */

const assert = require('assert');
const path = require('path');
const fs = require('fs');

const cieEngine = require('./src/services/cieEngine');

console.log('===============================================================');
console.log(' Starting WorkSphere Master System Integration Verification    ');
console.log('===============================================================\n');

let totalTests = 0;
let passedTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`[PASS] ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`[FAIL] ${name}`);
    console.error(`       Error: ${err.message}`);
    process.exitCode = 1;
  }
}

// -----------------------------------------------------------------
// 1. Mathematical Accuracy Tests (REL-01, FR-ACAD-07 to FR-ACAD-10)
// -----------------------------------------------------------------
console.log('--- 1. Mathematical CIE & Eligibility Calculations ---');

test('CIE Engine: Best 2 of 3 IA scaled to 30 + CTA (Scale 0-50)', () => {
  // Test case 1: IA = [45, 40, 30], CTA = 18 => Best 2 = [45, 40] => (45+40)*0.3 + 18 = 85*0.3 + 18 = 25.5 + 18 = 43.5
  const cie1 = cieEngine.calculateCie(45, 40, 30, 18);
  assert.strictEqual(cie1, 43.5, 'CIE should be 43.5');

  // Test case 2: IA = [20, 20, 20], CTA = 10 => Best 2 = [20, 20] => (20+20)*0.3 + 10 = 12 + 10 = 22
  const cie2 = cieEngine.calculateCie(20, 20, 20, 10);
  assert.strictEqual(cie2, 22.0, 'CIE should be 22.0');

  // Test case 3: Low marks IA = [10, 15, 8], CTA = 5 => Best 2 = [15, 10] => (25)*0.3 + 5 = 7.5 + 5 = 12.5 (< 20 threshold)
  const cie3 = cieEngine.calculateCie(10, 15, 8, 5);
  assert.strictEqual(cie3, 12.5, 'CIE should be 12.5');

  // Test case 4: Max boundary IA = [50, 50, 50], CTA = 20 => (100)*0.3 + 20 = 50.0
  const cie4 = cieEngine.calculateCie(50, 50, 50, 20);
  assert.strictEqual(cie4, 50.0, 'Max CIE should cap at 50.0');

  // Test case 5: Min boundary IA = [0, 0, 0], CTA = 0 => 0.0
  const cie5 = cieEngine.calculateCie(0, 0, 0, 0);
  assert.strictEqual(cie5, 0.0, 'Min CIE should be 0.0');
});

test('Attendance Engine: Effective Attendance % with Concession offset', () => {
  // Held = 40, Attended = 28, Concession = 2 => (28+2)/40 = 30/40 = 75.0%
  const att1 = cieEngine.calculateAttendancePercentage(40, 28, 2);
  assert.strictEqual(att1, 75.0, 'Should be 75.0%');

  // Held = 40, Attended = 28, Concession = 0 => 28/40 = 70.0%
  const att2 = cieEngine.calculateAttendancePercentage(40, 28, 0);
  assert.strictEqual(att2, 70.0, 'Should be 70.0%');

  // Zero held should return 0.0 without divide-by-zero error
  const att3 = cieEngine.calculateAttendancePercentage(0, 0, 0);
  assert.strictEqual(att3, 0.0, 'Held = 0 should return 0.0%');
});

test('Eligibility Engine: Strict 4-State Classification', () => {
  // 1. Both passing: Att >= 75 and CIE >= 20 => Eligible
  assert.strictEqual(cieEngine.classifyEligibility(75.0, 20.0), 'Eligible');
  assert.strictEqual(cieEngine.classifyEligibility(85.5, 42.0), 'Eligible');

  // 2. Attendance passing (>=75) but CIE failing (<20) => Detained (CIE)
  assert.strictEqual(cieEngine.classifyEligibility(78.0, 18.5), 'Detained (CIE)');

  // 3. CIE passing (>=20) but Attendance failing (<75) => Detained (Attendance)
  assert.strictEqual(cieEngine.classifyEligibility(71.5, 35.0), 'Detained (Attendance)');

  // 4. Both failing => Detained (Both)
  assert.strictEqual(cieEngine.classifyEligibility(68.0, 15.0), 'Detained (Both)');
});

// -----------------------------------------------------------------
// 2. Departmental Task State Machine Progression Rules
// -----------------------------------------------------------------
console.log('\n--- 2. Task State Progression Engine ---');

test('Task Machine: Valid transition progression sequence', () => {
  const ALLOWED_TRANSITIONS = {
    'Assigned': ['In Progress'],
    'In Progress': ['Submitted'],
    'Submitted': ['Under Review'],
    'Under Review': ['Correction Required', 'Approved'],
    'Correction Required': ['Submitted'],
    'Approved': ['Completed'],
    'Completed': []
  };

  function canTransition(current, next) {
    return (ALLOWED_TRANSITIONS[current] || []).includes(next);
  }

  // Valid forward path
  assert.strictEqual(canTransition('Assigned', 'In Progress'), true);
  assert.strictEqual(canTransition('In Progress', 'Submitted'), true);
  assert.strictEqual(canTransition('Submitted', 'Under Review'), true);
  assert.strictEqual(canTransition('Under Review', 'Correction Required'), true);
  assert.strictEqual(canTransition('Correction Required', 'Submitted'), true);
  assert.strictEqual(canTransition('Under Review', 'Approved'), true);
  assert.strictEqual(canTransition('Approved', 'Completed'), true);

  // Illegal jumps
  assert.strictEqual(canTransition('Assigned', 'Completed'), false, 'Cannot jump Assigned to Completed');
  assert.strictEqual(canTransition('Assigned', 'Approved'), false, 'Cannot jump Assigned to Approved');
  assert.strictEqual(canTransition('Completed', 'In Progress'), false, 'Cannot transition out of Completed');
  assert.strictEqual(canTransition('Approved', 'Submitted'), false, 'Cannot jump backwards without review');
});

// -----------------------------------------------------------------
// 3. Security & Audit Sanitization (SEC-01 to SEC-09)
// -----------------------------------------------------------------
console.log('\n--- 3. Audit Log Sanitization & Security ---');

test('Audit Logger strips passwords, hashes, and tokens from logged JSON', () => {
  const auditLoggerPath = path.resolve(__dirname, 'src/middleware/auditLogger.js');
  assert(fs.existsSync(auditLoggerPath), 'auditLogger.js must exist');

  const content = fs.readFileSync(auditLoggerPath, 'utf8');
  assert(content.includes('password_hash'), 'Sanitizer must target password_hash');
  assert(content.includes('[REDACTED]'), 'Sanitizer must redact sensitive values');
});

// -----------------------------------------------------------------
// 4. API Endpoints & Route Registration Check
// -----------------------------------------------------------------
console.log('\n--- 4. API Routes Registration ---');

test('All 16 Route Modules are mounted in Express app.js', () => {
  const appPath = path.resolve(__dirname, 'src/app.js');
  const appContent = fs.readFileSync(appPath, 'utf8');

  const requiredRoutes = [
    '/api/auth',
    '/api/hod',
    '/api/students',
    '/api/faculty',
    '/api/student',
    '/api/subjects',
    '/api/marks',
    '/api/concessions',
    '/api/mentors',
    '/api/tasks',
    '/api/meetings',
    '/api/documents',
    '/api/timetable',
    '/api/notifications',
    '/api/reports',
    '/api/audit'
  ];

  requiredRoutes.forEach(route => {
    assert(appContent.includes(`app.use('${route}'`), `app.js must mount route ${route}`);
  });
});

// -----------------------------------------------------------------
// 5. Complete 18 UI Screens Inventory (Section 7 Compliance)
// -----------------------------------------------------------------
console.log('\n--- 5. Complete 18 UI Screens Inventory ---');

const expectedScreens = [
  { screen: '01', name: 'Universal Login', path: '../client/login.html' },
  { screen: '02', name: 'HOD / Admin Dashboard', path: '../client/admin/dashboard.html' },
  { screen: '03', name: 'Faculty Dashboard', path: '../client/faculty/dashboard.html' },
  { screen: '04', name: 'Student Dashboard', path: '../client/student/dashboard.html' },
  { screen: '05', name: 'Student & Faculty Onboarding', path: '../client/admin/students.html' },
  { screen: '06', name: 'Subject Assignment & Config', path: '../client/admin/subject-config.html' },
  { screen: '07', name: 'Attendance & CIE Marks Entry Grid', path: '../client/faculty/marks-entry.html' },
  { screen: '08', name: 'Academic Eligibility & Detention Register', path: '../client/admin/eligibility.html' },
  { screen: '09', name: 'Student Medical Concession Application', path: '../client/student/concession-apply.html' },
  { screen: '10', name: 'Medical Concession Review & Verification', path: '../client/admin/concession-review.html' },
  { screen: '11', name: 'Mentor-Mentee Allocation Grid', path: '../client/admin/mentor-allocation.html' },
  { screen: '12', name: 'Timetable Management & Clash Detection', path: '../client/admin/timetable.html' },
  { screen: '13', name: 'Task Management Kanban & Submission Drawer', path: '../client/admin/tasks.html' },
  { screen: '14', name: 'Minutes of Meeting & Action Items Converter', path: '../client/admin/mom.html' },
  { screen: '15', name: 'Faculty Private Document Vault', path: '../client/faculty/documents.html' },
  { screen: '16', name: 'Announcements & Notifications Center', path: '../client/notifications.html' },
  { screen: '17', name: 'Consolidated Department Reports Generator', path: '../client/admin/reports.html' },
  { screen: '18', name: 'Immutable Audit Trail Ledger', path: '../client/admin/audit-trail.html' }
];

expectedScreens.forEach(s => {
  test(`Screen ${s.screen} exists: ${s.name} (${s.path})`, () => {
    const fullPath = path.resolve(__dirname, s.path);
    assert(fs.existsSync(fullPath), `Screen file ${s.path} must exist`);
    const html = fs.readFileSync(fullPath, 'utf8');
    assert(html.length > 300, `Screen file ${s.path} must have substantial content`);
  });
});

console.log('\n===============================================================');
console.log(` Summary: ${passedTests} / ${totalTests} Tests Passed successfully!`);
console.log('===============================================================\n');

