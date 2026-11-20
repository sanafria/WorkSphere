/**
 * Student Overview Routes
 * Mount point: /api/student
 */

const express = require('express');
const studentOverviewController = require('../controllers/studentOverview.controller');
const studentElectiveController = require('../controllers/studentElective.controller');
const mentoringController = require('../controllers/mentoring.controller');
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

/**
 * @route   GET /api/student/mentorship-details
 * @desc    Get student's own mentorship details dossier (Image 1)
 */
router.get('/mentorship-details', auth, roleCheck('student'), mentoringController.getStudentOwnMentorshipDetails);

/**
 * @route   POST /api/student/mentorship-details
 * @desc    Save/update student's own mentorship details dossier (Image 1)
 */
router.post('/mentorship-details', auth, roleCheck('student'), mentoringController.saveStudentOwnMentorshipDetails);

/**
 * @route   GET /api/student/mentorship-records
 * @desc    Get meeting records logged by mentor for this student (Image 2)
 */
router.get('/mentorship-records', auth, roleCheck('student'), mentoringController.getStudentOwnMentoringRecords);

/**
 * @route   POST /api/student/mentorship-records/:recordId/sign
 * @desc    Student acknowledges / signs a meeting record (Image 2)
 */
router.post('/mentorship-records/:recordId/sign', auth, roleCheck('student'), mentoringController.signStudentMentoringRecord);

module.exports = router;
