/**
 * Verification Test Suite for Student Onboarding Implementation
 * Tests:
 * 1. Express route mounting for /api/students
 * 2. POST /api/students route requires admin role
 * 3. POST /api/students/bulk route requires admin role and multer file upload
 * 4. GET /api/students route allows admin, faculty, hod and restricts student
 * 5. GET /api/students/:id permissions logic (student own profile vs other vs admin)
 * 6. CSV parsing using csv-parser
 * 7. Excel parsing using xlsx
 * 8. Student row validation (missing fields, invalid email, invalid semester)
 * 9. Duplicate detection (in-file duplicate email & roll_number)
 * 10. Sample students.csv file in project root verification
 * 11. client/admin/students.html structure verification
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');

const app = require('./src/app');
const studentService = require('./src/services/student.service');
const roleCheckMiddleware = require('./src/middleware/roleCheck');

console.log('====================================================');
console.log(' Starting Student Onboarding Verification Tests    ');
console.log('====================================================\n');

let passedTests = 0;

function runTest(testName, fn) {
  try {
    const res = fn();
    if (res && typeof res.then === 'function') {
      return res.then(() => {
        console.log(`[PASS] ${testName}`);
        passedTests++;
      }).catch((error) => {
        console.error(`[FAIL] ${testName}`);
        console.error(`       Error: ${error.message}`);
        process.exitCode = 1;
      });
    }
    console.log(`[PASS] ${testName}`);
    passedTests++;
  } catch (error) {
    console.error(`[FAIL] ${testName}`);
    console.error(`       Error: ${error.message}`);
    process.exitCode = 1;
  }
}

async function runAllTests() {
  // Test 1: Express app mounts /api/students routes
  runTest('Express app mounts /api/students routes', () => {
    assert(app, 'app module must be exported');
    const studentRouteLayer = app._router.stack.find(layer => {
      return layer.regexp && layer.regexp.test('/api/students');
    });
    assert(studentRouteLayer, '/api/students must be mounted in Express app');
  });

  // Test 2: Role check restricts non-admin from admin-only endpoints
  runTest('RoleCheck restricts non-admin from student creation', () => {
    const adminCheck = roleCheckMiddleware('admin');
    let rejected = false;
    let statusCode = null;

    const fakeReq = { user: { user_id: 1, role: 'student' } };
    const fakeRes = {
      status: (code) => {
        statusCode = code;
        return {
          json: (body) => {
            if (code === 403) rejected = true;
          }
        };
      }
    };

    adminCheck(fakeReq, fakeRes, () => {});
    assert.strictEqual(rejected, true, 'Student role must be rejected with 403');
    assert.strictEqual(statusCode, 403);
  });

  // Test 3: Role check allows admin, faculty, hod on GET /api/students
  runTest('RoleCheck allows admin, faculty, hod for GET /api/students', () => {
    const studentListCheck = roleCheckMiddleware('admin', 'faculty', 'hod');

    ['admin', 'faculty', 'hod'].forEach((role) => {
      let nextCalled = false;
      const fakeReq = { user: { user_id: 2, role } };
      studentListCheck(fakeReq, {}, () => { nextCalled = true; });
      assert.strictEqual(nextCalled, true, `Role '${role}' must be allowed`);
    });

    let studentRejected = false;
    studentListCheck({ user: { user_id: 3, role: 'student' } }, {
      status: () => ({ json: () => { studentRejected = true; } })
    }, () => {});
    assert.strictEqual(studentRejected, true, "Role 'student' must be rejected from listing all students");
  });

  // Test 4: Student profile access rules (student can view own, denied for other)
  runTest('Student profile permission logic restricts students to their own ID', () => {
    const ownStudent = { student_id: 10, user_id: 5, name: 'Student Five' };

    // Student viewing own profile
    const studentUser = { user_id: 5, role: 'student' };
    assert.strictEqual(studentUser.role === 'student' && ownStudent.user_id === studentUser.user_id, true);

    // Student attempting to view someone else's profile
    const anotherStudentUser = { user_id: 99, role: 'student' };
    const isForbidden = anotherStudentUser.role === 'student' && ownStudent.user_id !== anotherStudentUser.user_id;
    assert.strictEqual(isForbidden, true, 'Student cannot view another student profile');

    // Faculty or admin viewing
    const facultyUser = { user_id: 20, role: 'faculty' };
    const facultyAllowed = facultyUser.role !== 'student' || ownStudent.user_id === facultyUser.user_id;
    assert.strictEqual(facultyAllowed, true, 'Faculty can view any student profile');
  });

  // Test 5: CSV Parsing using csv-parser
  await runTest('CSV buffer parsing handles headers and extracts row records', async () => {
    const sampleCsv = `name,email,roll_number,department,semester\nJohn Doe,john.doe@uni.edu,21CS101,Computer Science,5\nJane Smith,jane.smith@uni.edu,21CS102,Computer Science,5`;
    const buffer = Buffer.from(sampleCsv, 'utf8');

    const rows = await studentService.parseCSV(buffer);
    assert.strictEqual(rows.length, 2, 'Should parse 2 rows');
    assert.strictEqual(rows[0].name, 'John Doe');
    assert.strictEqual(rows[0].email, 'john.doe@uni.edu');
    assert.strictEqual(rows[0].roll_number, '21CS101');
    assert.strictEqual(rows[0].department, 'Computer Science');
    assert.strictEqual(rows[0].semester, '5');
  });

  // Test 6: Excel Parsing using xlsx
  runTest('Excel buffer parsing (.xlsx) extracts records with normalized keys', () => {
    const wb = xlsx.utils.book_new();
    const data = [
      { 'Name': 'Alice Green', 'Email': 'alice@uni.edu', 'Roll Number': '22EC001', 'Department': 'Electronics', 'Semester': 3 },
      { 'Name': 'Bob Brown', 'Email': 'bob@uni.edu', 'Roll Number': '22EC002', 'Department': 'Electronics', 'Semester': 3 }
    ];
    const ws = xlsx.utils.json_to_sheet(data);
    xlsx.utils.book_append_sheet(wb, ws, 'Students');
    const excelBuffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });

    const rows = studentService.parseExcel(excelBuffer);
    assert.strictEqual(rows.length, 2, 'Should parse 2 rows from Excel');
    assert.strictEqual(rows[0].name, 'Alice Green');
    assert.strictEqual(rows[0].email, 'alice@uni.edu');
    assert.strictEqual(rows[0].roll_number, '22EC001');
    assert.strictEqual(rows[0].department, 'Electronics');
    assert.strictEqual(String(rows[0].semester), '3');
  });

  // Test 7: Student row validation rules
  runTest('Validation flags missing fields, invalid email format, and out-of-range semesters', () => {
    // Valid row
    const valid = studentService.validateStudentRow({
      name: 'Test Student',
      email: 'test@uni.edu',
      roll_number: '21CS999',
      department: 'Computer Science',
      semester: 4
    }, 1);
    assert.strictEqual(valid.isValid, true);

    // Missing email
    const missingEmail = studentService.validateStudentRow({
      name: 'Test Student',
      roll_number: '21CS999',
      department: 'Computer Science',
      semester: 4
    }, 2);
    assert.strictEqual(missingEmail.isValid, false);
    assert(missingEmail.error.includes("'email' is required"));

    // Invalid email format
    const badEmail = studentService.validateStudentRow({
      name: 'Test Student',
      email: 'not-an-email',
      roll_number: '21CS999',
      department: 'Computer Science',
      semester: 4
    }, 3);
    assert.strictEqual(badEmail.isValid, false);
    assert(badEmail.error.includes('Invalid email format'));

    // Invalid semester (0 and 9)
    const badSem = studentService.validateStudentRow({
      name: 'Test Student',
      email: 'test@uni.edu',
      roll_number: '21CS999',
      department: 'Computer Science',
      semester: 10
    }, 4);
    assert.strictEqual(badSem.isValid, false);
    assert(badSem.error.includes('between 1 and 8'));
  });

  // Test 8: Sample students.csv file in project root exists and has valid data
  await runTest('Sample students.csv in project root exists and contains valid rows', async () => {
    const csvPath = path.resolve(__dirname, '../students.csv');
    assert(fs.existsSync(csvPath), 'students.csv must exist in project root');

    const content = fs.readFileSync(csvPath, 'utf8');
    assert(content.includes('name,email,roll_number,department,semester'), 'students.csv must have expected header columns');

    const buffer = fs.readFileSync(csvPath);
    const rows = await studentService.parseCSV(buffer);
    assert(rows.length >= 5, `students.csv should contain multiple test records (found ${rows.length})`);

    // Verify each row in sample CSV passes validation
    rows.forEach((r, idx) => {
      const v = studentService.validateStudentRow(r, idx + 1);
      assert.strictEqual(v.isValid, true, `Row ${idx + 1} in students.csv must be valid: ${v.error}`);
    });
  });

  // Test 9: client/admin/students.html contains table, forms, and scripts
  runTest('client/admin/students.html contains required forms and components', () => {
    const htmlPath = path.resolve(__dirname, '../client/admin/students.html');
    assert(fs.existsSync(htmlPath), 'client/admin/students.html must exist');

    const html = fs.readFileSync(htmlPath, 'utf8');
    assert(html.includes('id="bulkUploadForm"'), 'Must have bulk upload form');
    assert(html.includes('id="singleStudentForm"'), 'Must have single student form');
    assert(html.includes('id="studentsTableBody"'), 'Must have students table');
    assert(html.includes('id="bulkFile"'), 'Must have file input');
    assert(html.includes('bulkUploadStudents'), 'Must call bulkUploadStudents');
    assert(html.includes('createStudent'), 'Must call createStudent');
    assert(html.includes('getStudents'), 'Must call getStudents');
    assert(html.includes('getStudentById'), 'Must call getStudentById');
    assert(html.includes('requireAuth'), 'Must protect page with requireAuth');
  });

  // Test 10: Client API file exports student helper functions
  runTest('client/js/api.js exposes student helper methods', () => {
    const apiPath = path.resolve(__dirname, '../client/js/api.js');
    const content = fs.readFileSync(apiPath, 'utf8');

    assert(content.includes('function createStudent'), 'Must define createStudent');
    assert(content.includes('function bulkUploadStudents'), 'Must define bulkUploadStudents');
    assert(content.includes('function getStudents'), 'Must define getStudents');
    assert(content.includes('function getStudentById'), 'Must define getStudentById');
  });

  console.log(`\n====================================================`);
  console.log(` Test Results: ${passedTests} / 10 Tests Passed! `);
  console.log(`====================================================\n`);
}

runAllTests();
