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
 *          4 KPIs, assigned tasks, mentees, approved concessions,
 *          my documents, and latest notifications.
 * @access  Private (faculty, hod)
 */
router.get('/me/overview', auth, roleCheck('faculty', 'hod'), facultyController.getMyOverview);

module.exports = router;
