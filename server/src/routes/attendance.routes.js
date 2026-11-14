/**
 * Attendance Routes (Member 2 - Phase 1)
 * Mount point: /api/faculty
 */

const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendance.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// Require authentication and appropriate role for all attendance endpoints
router.use(auth);
router.use(roleCheck('faculty', 'hod', 'admin'));

// Assigned subjects
router.get('/me/subjects', attendanceController.getFacultySubjects);

// Subject enrollment & attendance roster
router.get('/subjects/:subjectId/students', attendanceController.getSubjectStudents);
router.get('/subjects/:subjectId/attendance', attendanceController.getSubjectAttendance);

// Save attendance records
router.post('/subjects/:subjectId/attendance', attendanceController.saveBatchAttendance);
router.put('/subjects/:subjectId/attendance/:usn', attendanceController.updateStudentAttendance);

// Daily date-wise attendance (take & edit whenever class occurs)
router.get('/subjects/:subjectId/daily-attendance', attendanceController.getDailyAttendance);
router.post('/subjects/:subjectId/daily-attendance', attendanceController.saveDailyAttendance);
router.delete('/subjects/:subjectId/daily-attendance', attendanceController.deleteDailyAttendance);
router.get('/subjects/:subjectId/attendance-dates', attendanceController.getAttendanceDates);

module.exports = router;

