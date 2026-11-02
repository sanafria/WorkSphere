/**
 * HOD Routes (Person 2 - Shared Shell and HOD Dashboard)
 * Mount point: /api/hod
 */

const express = require('express');
const router = express.Router();
const hodController = require('../controllers/hod.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

/**
 * @route   GET /api/hod/overview
 * @desc    Fetch HOD Dashboard metrics (4 KPIs, tasks by status, announcements, pending concessions)
 * @access  Private (HOD or Admin)
 */
router.get('/overview', auth, roleCheck('hod', 'admin'), hodController.getOverview);

module.exports = router;

