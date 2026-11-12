/**
 * Mentoring & Academic Scheduling Routes (Member 2 - Phase 2)
 * Mount point: /api/faculty
 */

const express = require('express');
const router = express.Router();
const mentoringController = require('../controllers/mentoring.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// Require authentication and appropriate role
router.use(auth);
router.use(roleCheck('faculty', 'hod', 'admin'));

// Mentor-Mentee endpoints
router.get('/me/mentees', mentoringController.getFacultyMentees);
router.get('/me/mentees/:usn', mentoringController.getMenteeProfile);
router.post('/me/mentees/:usn/remarks', mentoringController.addMentoringRemark);
router.get('/me/mentees/:usn/history', mentoringController.getMenteeHistory);

// Timetable endpoint (Read-only weekly schedule)
router.get('/me/timetable', mentoringController.getFacultyTimetable);

module.exports = router;

