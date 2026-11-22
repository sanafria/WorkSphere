/**
 * Mentoring & Academic Scheduling Routes (Member 2 - Phase 2)
 * Mount point: /api/faculty
 */

const express = require('express');
const router = express.Router();
const mentoringController = require('../controllers/mentoring.controller');
const parentMessageController = require('../controllers/parentMessage.controller');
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

// Student Mentorship Details & Meeting Records (Images 1 & 2)
router.get('/me/mentees/:usn/mentorship-details', mentoringController.getMenteeMentorshipDetails);
router.get('/me/mentees/:usn/mentorship-records', mentoringController.getMenteeRecords);
router.post('/me/mentees/:usn/mentorship-records', mentoringController.addMenteeRecord);
router.delete('/me/mentees/:usn/mentorship-records/:recordId', mentoringController.deleteMenteeRecord);

// Mentor -> Parent Messaging endpoints
router.get('/me/mentees/:usn/parent-messages', parentMessageController.getMenteeParentMessages);
router.post('/me/mentees/:usn/parent-messages', parentMessageController.sendParentMessage);

// Timetable endpoint (Read-only weekly schedule)
router.get('/me/timetable', mentoringController.getFacultyTimetable);

// Department Mentor Allocation endpoints (Coordinated by Tanweer Ahmed & Mentorship Team)
router.get('/mentor-allocations', mentoringController.getMentorAllocations);
router.post('/mentor-allocations', mentoringController.createMentorAllocation);
router.post('/mentor-allocations/auto-allocate', mentoringController.autoAllocateYearWise);
router.delete('/mentor-allocations/:allocationId', mentoringController.deleteMentorAllocation);
router.get('/mentor-allocations/faculty-list', mentoringController.getMentorFacultyList);
router.get('/mentor-allocations/stats', mentoringController.getMentorAllocationStats);

module.exports = router;

