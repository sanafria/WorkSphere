/**
 * CIE Marks Routes (Member 2 - Phase 1)
 * Mount point: /api/faculty
 */

const express = require('express');
const router = express.Router();
const cieController = require('../controllers/cie.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);
router.use(roleCheck('faculty', 'hod', 'admin'));

// CIE Marks roster & save endpoints
router.get('/subjects/:subjectId/cie', cieController.getSubjectCie);
router.post('/subjects/:subjectId/cie', cieController.saveBatchCie);
router.put('/subjects/:subjectId/cie/:usn', cieController.updateStudentCie);

module.exports = router;

