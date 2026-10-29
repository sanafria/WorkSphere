/**
 * Student Overview Routes
 * Mount point: /api/student
 */

const express = require('express');
const studentOverviewController = require('../controllers/studentOverview.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const router = express.Router();

/**
 * @route   GET /api/student/me/overview
 * @desc    Get logged-in student's own academic overview:
 *          Overall attendance %, average CIE, eligibility status,
 *          pending concession count, subject-wise table, mentor info,
 *          concession requests, and announcements.
 * @access  Private (student only)
 * @security SEC-05: Identity from JWT; student can never access another student's data.
 */
router.get('/me/overview', auth, roleCheck('student'), studentOverviewController.getMyOverview);

module.exports = router;
