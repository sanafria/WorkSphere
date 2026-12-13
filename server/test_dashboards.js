const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const jwt = require('jsonwebtoken');
const pool = require('./src/config/db');
const app = require('./src/app');
const http = require('http');

async function runTests() {
  console.log('====================================================');
  console.log('   WORKSPHERE POSTGRESQL & DASHBOARD API TEST SUITE  ');
  console.log('====================================================\n');

  // 1. VERIFY DATABASE TABLE COUNTS
  console.log('--- 1. DATABASE RECORD COUNTS ---');
  const tables = [
    'users',
    'students',
    'faculty',
    'departments',
    'config_parameters',
    'subjects',
    'subject_allocations',
    'attendance',
    'cie_marks',
    'eligibility',
    'announcements',
    'tasks',
    'concession_requests',
    'mentoring_records',
    'timetable_entries',
    'notifications'
  ];

  for (const t of tables) {
    const res = await pool.query(`SELECT COUNT(*) AS count FROM ${t}`);
    console.log(`Table [${t.padEnd(22)}]: ${res.rows[0].count} records`);
  }

  // 2. FETCH REAL PERSONAS FROM LIVE DATABASE
  const hodRow = (await pool.query("SELECT user_id, identifier FROM users WHERE role = 'hod' LIMIT 1")).rows[0];
  const facRow = (await pool.query("SELECT u.user_id, u.identifier, f.faculty_id FROM users u JOIN faculty f ON f.user_id = u.user_id WHERE u.role = 'faculty' ORDER BY f.faculty_id LIMIT 1")).rows[0];
  const stuRow = (await pool.query("SELECT u.user_id, u.identifier, s.usn FROM users u JOIN students s ON s.user_id = u.user_id WHERE s.usn = '2SD24IS046' LIMIT 1")).rows[0]
    || (await pool.query("SELECT u.user_id, u.identifier, s.usn FROM users u JOIN students s ON s.user_id = u.user_id LIMIT 1")).rows[0];

  // 3. START HTTP TEST SERVER
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`\n--- 3. TEST SERVER RUNNING ON PORT ${port} ---`);

  const JWT_SECRET = process.env.JWT_SECRET || 'academic_automation_secret';

  // Helper function for fetch
  async function apiGet(endpoint, token) {
    const res = await fetch(`${baseUrl}${endpoint}`, {
      headers: {
        'Authorization': token ? `Bearer ${token}` : '',
        'Content-Type': 'application/json'
      }
    });
    const body = await res.json().catch(() => null);
    return { status: res.status, body };
  }

  // 4. TEST HOD DASHBOARD
  console.log('\n--- 4. TESTING HOD DASHBOARD API (/api/hod/overview) ---');
  const hodToken = jwt.sign(
    { user_id: hodRow.user_id, userId: hodRow.user_id, identifier: hodRow.identifier, role: 'hod', departmentId: 'ISE' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const hodRes = await apiGet('/api/hod/overview', hodToken);
  const hodData = hodRes.body?.data || hodRes.body;
  console.log('Status:', hodRes.status);

  if (
    hodRes.status === 200 &&
    hodData?.kpis &&
    typeof hodData.kpis.total_students === 'number' && hodData.kpis.total_students > 0 &&
    typeof hodData.kpis.total_faculty === 'number' && hodData.kpis.total_faculty > 0 &&
    Array.isArray(hodData.recent_announcements) &&
    Array.isArray(hodData.pending_concessions)
  ) {
    console.log('>>> [PASS] HOD Dashboard API verified against live PostgreSQL data.');
  } else {
    console.error('>>> [FAIL] HOD Dashboard returned unexpected data:', hodData);
    process.exitCode = 1;
  }

  // 5. TEST FACULTY DASHBOARD
  console.log('\n--- 5. TESTING FACULTY DASHBOARD API (/api/faculty/me/overview) ---');
  const facToken = jwt.sign(
    { user_id: facRow.user_id, userId: facRow.user_id, identifier: facRow.identifier, role: 'faculty', departmentId: 'ISE' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const facRes = await apiGet('/api/faculty/me/overview', facToken);
  const facData = facRes.body?.data || facRes.body;
  console.log('Status:', facRes.status);

  if (
    facRes.status === 200 &&
    facData?.profile &&
    facData?.kpis &&
    Array.isArray(facData.allocated_subjects)
  ) {
    console.log('>>> [PASS] Faculty Dashboard API verified against live PostgreSQL data.');
  } else {
    console.error('>>> [FAIL] Faculty Dashboard returned unexpected data:', facData);
    process.exitCode = 1;
  }

  // 6. TEST STUDENT DASHBOARD
  console.log('\n--- 6. TESTING STUDENT DASHBOARD API (/api/student/me/overview) ---');
  const studentToken = jwt.sign(
    { user_id: stuRow.user_id, userId: stuRow.user_id, identifier: stuRow.identifier, role: 'student', departmentId: 'ISE' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const studentRes = await apiGet('/api/student/me/overview', studentToken);
  console.log('Status:', studentRes.status);
  const studentData = studentRes.body?.data || studentRes.body;

  if (
    studentRes.status === 200 &&
    studentData?.profile?.usn === stuRow.usn &&
    studentData?.kpis &&
    Array.isArray(studentData.subject_table) &&
    Array.isArray(studentData.announcements)
  ) {
    console.log('>>> [PASS] Student Dashboard API verified against live PostgreSQL data.');
  } else {
    console.error('>>> [FAIL] Student Dashboard returned unexpected data:', studentRes.body);
    process.exitCode = 1;
  }

  // 7. TEST ROLE-BASED ACCESS CONTROL (RBAC)
  console.log('\n--- 7. TESTING ROLE-BASED ACCESS CONTROL (RBAC) ---');
  const studentTryingHod = await apiGet('/api/hod/overview', studentToken);
  console.log(`Student accessing HOD endpoint: Status ${studentTryingHod.status} (Expected: 403)`);

  const facTryingHod = await apiGet('/api/hod/overview', facToken);
  console.log(`Faculty accessing HOD endpoint: Status ${facTryingHod.status} (Expected: 403)`);

  const noTokenReq = await apiGet('/api/hod/overview', null);
  console.log(`Unauthenticated access to HOD endpoint: Status ${noTokenReq.status} (Expected: 401)`);

  if (studentTryingHod.status === 403 && facTryingHod.status === 403 && noTokenReq.status === 401) {
    console.log('>>> [PASS] Role-based access control and JWT authentication strictly enforced.');
  } else {
    console.error('>>> [FAIL] RBAC test failed!');
  }

  server.close();
  await pool.pool.end();
  console.log('\n====================================================');
  console.log('              ALL TESTS COMPLETED!                  ');
  console.log('====================================================');
}

runTests().catch(err => {
  console.error('Test Suite Error:', err);
  process.exit(1);
});
