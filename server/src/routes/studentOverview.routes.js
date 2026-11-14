/**
 * Student Overview Routes
 * Mount point: /api/student
 */

const express = require('express');
const studentOverviewController = require('../controllers/studentOverview.controller');
const studentElectiveController = require('../controllers/studentElective.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const router = express.Router();

/**
 * @route   GET /api/student/me/overview
 * @desc    Get logged-in student's own academic overview
 */
router.get('/me/overview', auth, roleCheck('student'), studentOverviewController.getMyOverview);

/**
 * @route   GET /api/student/electives
 * @desc    Get available and selected electives for 5th-8th semester student
 */
router.get('/electives', auth, roleCheck('student'), studentElectiveController.getElectives);

/**
 * @route   POST /api/student/electives
 * @desc    Submit and permanently lock student elective course selection
 */
router.post('/electives', auth, roleCheck('student'), studentElectiveController.submitElectives);

module.exports = router;
