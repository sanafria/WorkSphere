/**
 * Faculty Academic & Concession Routes (Member 2 - Phase 1)
 * Mount point: /api/faculty
 */

const express = require('express');
const router = express.Router();
const facultyAcademicController = require('../controllers/facultyAcademic.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);
router.use(roleCheck('faculty', 'hod', 'admin'));

// Eligibility & At-Risk routes
router.get('/subjects/:subjectId/eligibility', facultyAcademicController.getSubjectEligibility);
router.get('/me/at-risk-students', facultyAcademicController.getAtRiskStudents);

// Concession routes
router.get('/me/concessions', facultyAcademicController.getFacultyConcessions);
router.get('/me/concessions/:requestId', facultyAcademicController.getConcessionById);
router.post('/me/concessions/:requestId/apply', facultyAcademicController.applyConcession);

module.exports = router;

