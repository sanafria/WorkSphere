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

module.exports = router;
