/**
 * Student Academic Routes
 * Mount point: /api/student
 * Enforces SEC-05: Authenticated student role only.
 */

const express = require('express');
const studentAcademicController = require('../controllers/studentAcademic.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const router = express.Router();

// Apply auth + student role check to all routes in this router
router.use(auth, roleCheck('student'));

/**
 * @route   GET /api/student/me/attendance
 * @desc    Get logged-in student's subject-wise and overall attendance
 * @access  Private (student only, read-only)
 */
router.get('/me/attendance', studentAcademicController.getMyAttendance);

/**
 * @route   GET /api/student/me/cie
 * @desc    Get logged-in student's subject-wise IA1, IA2, IA3, CTA, calculated CIE
 * @access  Private (student only, read-only)
 */
router.get('/me/cie', studentAcademicController.getMyCIE);

/**
 * @route   GET /api/student/me/cie/:subjectId
 * @desc    Get individual subject CIE breakdown
 * @access  Private (student only, read-only)
 */
router.get('/me/cie/:subjectId', studentAcademicController.getMyCIEBySubject);

module.exports = router;

