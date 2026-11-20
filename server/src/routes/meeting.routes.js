/**
 * Meeting (MoM) Routes (Person 1 - Phase 5)
 */

const express = require('express');
const router = express.Router();
const meetingController = require('../controllers/meeting.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);

// Faculty & HOD can view and update live meeting excerpts / sign attendance during meetings
router.get('/', roleCheck(['faculty', 'hod', 'admin']), meetingController.getMeetings);
router.get('/:id', roleCheck(['faculty', 'hod', 'admin']), meetingController.getMeetingById);
router.post('/:id/sign', roleCheck(['faculty', 'hod', 'admin']), meetingController.signMeetingAttendance);
router.put('/:id/excerpts', roleCheck(['faculty', 'hod', 'admin']), meetingController.updateMeetingExcerpts);
router.post('/:id/excerpts', roleCheck(['faculty', 'hod', 'admin']), meetingController.updateMeetingExcerpts);

// HOD & Admin scheduling and task conversion
router.post('/', roleCheck(['hod', 'admin']), meetingController.createMeeting);
router.put('/:id', roleCheck(['hod', 'admin']), meetingController.updateMeetingExcerpts);
router.delete('/:id', roleCheck(['hod', 'admin']), meetingController.deleteMeeting);
router.post('/action-items/:actionItemId/convert-to-task', roleCheck(['hod', 'admin']), meetingController.convertActionItemToTask);

module.exports = router;

