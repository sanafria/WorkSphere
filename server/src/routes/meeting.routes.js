/**
 * Meeting (MoM) Routes (Person 1 - Phase 5)
 */

const express = require('express');
const router = express.Router();
const meetingController = require('../controllers/meeting.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);

// Faculty & HOD can view meetings
router.get('/', roleCheck(['faculty', 'hod', 'admin']), meetingController.getMeetings);
router.get('/:id', roleCheck(['faculty', 'hod', 'admin']), meetingController.getMeetingById);
router.post('/:id/sign', roleCheck(['faculty', 'hod', 'admin']), meetingController.signMeetingAttendance);

// HOD & Admin actions
router.post('/', roleCheck(['hod', 'admin']), meetingController.createMeeting);
router.put('/:id', roleCheck(['hod', 'admin']), meetingController.updateMeetingExcerpts);
router.put('/:id/excerpts', roleCheck(['hod', 'admin']), meetingController.updateMeetingExcerpts);
router.post('/:id/excerpts', roleCheck(['hod', 'admin']), meetingController.updateMeetingExcerpts);
router.post('/action-items/:actionItemId/convert-to-task', roleCheck(['hod', 'admin']), meetingController.convertActionItemToTask);

module.exports = router;

