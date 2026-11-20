/**
 * Faculty Routes
 * Mount point: /api/faculty
 */

const express = require('express');
const facultyController = require('../controllers/faculty.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const router = express.Router();

/**
 * @route   GET /api/faculty/me/overview
 * @desc    Get logged-in faculty member's dashboard overview:
 *          KPIs, allocated subjects by semester, assigned tasks, mentees,
 *          approved concessions, my documents, and latest notifications.
 * @access  Private (faculty, hod, admin)
 */
router.get('/me/overview', auth, roleCheck('faculty', 'hod', 'admin'), facultyController.getMyOverview);

/**
 * @route   GET /api/faculty/me/allocations
 * @desc    Get curriculum course allocations grouped by semester for the faculty
 * @access  Private (faculty, hod, admin)
 */
router.get('/me/allocations', auth, roleCheck('faculty', 'hod', 'admin'), facultyController.getMyAllocations);

/**
 * @route   GET /api/faculty/me/timetable
 * @desc    Get weekly timetable schedule for the logged-in faculty
 * @access  Private (faculty, hod, admin)
 */
router.get('/me/timetable', auth, roleCheck('faculty', 'hod', 'admin'), facultyController.getMyTimetable);

/**
 * @route   GET /api/faculty/list
 * @desc    Get all faculty members for selection dropdowns
 * @access  Private
 */
router.get('/list', auth, facultyController.getFacultyList);

/**
 * @route   GET /api/faculty/profile/:facultyId or /api/faculty/:facultyId
 * @desc    Get live, accurate academic profile, allocated subjects and mentees
 * @access  Private (all authenticated users: students, faculty, hod, admin)
 */
router.get('/profile/:facultyId', auth, facultyController.getFacultyProfileById);
router.get('/:facultyId', auth, facultyController.getFacultyProfileById);

module.exports = router;
