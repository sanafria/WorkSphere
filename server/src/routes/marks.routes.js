/**
 * Marks & Attendance Routes (Person 1 & Person 2 - Phase 3)
 */

const express = require('express');
const router = express.Router();
const marksController = require('../controllers/marks.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);

// View eligibility / detention register (all authenticated roles can view, students restricted to their own at service/UI level)
router.get('/eligibility', marksController.getDetentionRegister);

// Subject marks roster & saving (Faculty & HOD/Admin)
router.get('/subject/:subjectId', roleCheck(['faculty', 'hod', 'admin']), marksController.getSubjectRoster);
router.post('/subject/:subjectId/save', roleCheck(['faculty', 'hod', 'admin']), marksController.saveBatchMarks);

module.exports = router;

