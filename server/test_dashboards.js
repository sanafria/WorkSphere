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

  // 2. CHECK UNTOUCHED EXISTING RECORDS
  console.log('\n--- 2. VERIFY CORE EXISTING RECORDS INTEGRITY ---');
  const usersRes = await pool.query('SELECT user_id, identifier, name, email, role, is_active FROM users ORDER BY user_id ASC');
  console.log('Users in database:');
  console.table(usersRes.rows);

  const studentsRes = await pool.query('SELECT * FROM students ORDER BY usn ASC');
  console.log('Students in database:');
  console.table(studentsRes.rows);

  const facultyRes = await pool.query('SELECT * FROM faculty ORDER BY faculty_id ASC');
  console.log('Faculty in database:');
  console.table(facultyRes.rows);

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
    { user_id: 2, userId: 2, identifier: 'HOD-ISE', role: 'hod', departmentId: 'ISE' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const hodRes = await apiGet('/api/hod/overview', hodToken);
  const hodData = hodRes.body?.data || hodRes.body;
  console.log('Status:', hodRes.status);
  console.log('KPIs:', JSON.stringify(hodData?.kpis, null, 2));
  console.log('Recent Announcements Count:', hodData?.recent_announcements?.length);
  console.log('Pending Concessions Count:', hodData?.pending_concessions?.length);
  
  if (
    hodRes.status === 200 &&
    hodData?.kpis?.total_students === 2 &&
    hodData?.kpis?.total_faculty === 2 &&
    hodData?.kpis?.total_subjects === 5 &&
    hodData?.recent_announcements?.length >= 4 &&
    hodData?.pending_concessions?.length >= 1
  ) {
    console.log('>>> [PASS] HOD Dashboard API verified against live PostgreSQL data.');
  } else {
    console.error('>>> [FAIL] HOD Dashboard returned unexpected data:', hodData);
  }

  // 5. TEST FACULTY DASHBOARD
  console.log('\n--- 5. TESTING FACULTY DASHBOARD API (/api/faculty/me/overview) ---');
  const facToken = jwt.sign(
    { user_id: 3, userId: 3, identifier: 'FAC-01', role: 'faculty', departmentId: 'ISE' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const facRes = await apiGet('/api/faculty/me/overview', facToken);
  const facData = facRes.body?.data || facRes.body;
  console.log('Status:', facRes.status);
  console.log('Faculty Profile:', facData?.profile);
  console.log('KPIs:', JSON.stringify(facData?.kpis, null, 2));
  console.log('Assigned Mentees Count:', (facData?.assigned_mentees || facData?.mentees)?.length);
  console.log('Sample Mentee Data:', (facData?.assigned_mentees || facData?.mentees)?.[0]);
  console.log('Assigned Tasks Count:', facData?.assigned_tasks?.length);
  console.log('Allocated Subjects Count:', facData?.allocated_subjects?.length);

  if (
    facRes.status === 200 &&
    facData?.kpis?.mentees_count === 2 &&
    facData?.kpis?.allocated_subjects_count === 4 &&
    facData?.assigned_tasks?.length >= 4 &&
    (facData?.assigned_mentees || facData?.mentees)?.length === 2 &&
    (facData?.assigned_mentees || facData?.mentees)?.[0]?.attendance_percentage !== undefined
  ) {
    console.log('>>> [PASS] Faculty Dashboard API verified against live PostgreSQL data.');
  } else {
    console.error('>>> [FAIL] Faculty Dashboard returned unexpected data:', facData);
  }

  // 6. TEST STUDENT DASHBOARD
  console.log('\n--- 6. TESTING STUDENT DASHBOARD API (/api/student/me/overview) ---');
  const studentToken = jwt.sign(
    { user_id: 4, userId: 4, identifier: '2SD24IS046', role: 'student', departmentId: 'ISE' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const studentRes = await apiGet('/api/student/me/overview', studentToken);
  console.log('Status:', studentRes.status);
  const studentData = studentRes.body?.data || studentRes.body;
  console.log('Student Profile:', studentData?.profile);
  console.log('KPIs:', JSON.stringify(studentData?.kpis, null, 2));
  console.log('Subject Table (Courses):', studentData?.subject_table?.length, 'records');
  console.log('Sample Course Data:', studentData?.subject_table?.[0]);
  console.log('Marks Breakdown:', studentData?.marks_by_course?.length, 'records');
  console.log('Announcements:', studentData?.announcements?.length, 'records');

  if (
    studentRes.status === 200 &&
    studentData?.profile?.usn === '2SD24IS046' &&
    studentData?.kpis?.overall_attendance_pct > 80 &&
    studentData?.kpis?.average_cie > 40 &&
    studentData?.kpis?.eligibility_status === 'Eligible' &&
    studentData?.subject_table?.length === 5 &&
    studentData?.announcements?.length >= 2
  ) {
    console.log('>>> [PASS] Student Dashboard API verified against live PostgreSQL data.');
  } else {
    console.error('>>> [FAIL] Student Dashboard returned unexpected data:', studentRes.body);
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
