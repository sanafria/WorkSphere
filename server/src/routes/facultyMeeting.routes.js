/**
 * Faculty Meetings & Action Items Routes (Member 2 - Phase 3)
 * Mount point: /api/faculty
 */

const express = require('express');
const router = express.Router();
const facultyMeetingController = require('../controllers/facultyMeeting.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);
router.use(roleCheck('faculty', 'hod', 'admin'));

router.get('/me/meetings', facultyMeetingController.getFacultyMeetings);
router.get('/me/meetings/:meetingId', facultyMeetingController.getMeetingById);
router.get('/me/action-items', facultyMeetingController.getFacultyActionItems);
router.patch('/me/action-items/:actionItemId/status', facultyMeetingController.updateActionItemStatus);

module.exports = router;

