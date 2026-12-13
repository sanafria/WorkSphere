/**
 * Medical Concession Routes (Person 2 - Phase 4)
 */

const express = require('express');
const router = express.Router();
const concessionController = require('../controllers/concession.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);

// Student actions
router.post('/apply', roleCheck(['student']), concessionController.uploadMiddleware, concessionController.applyConcession);
router.get('/my-requests', roleCheck(['student']), concessionController.getStudentConcessions);

// HOD / Admin / Faculty actions
router.get('/all', roleCheck(['hod', 'admin']), concessionController.getAllConcessions);
router.post('/:id/review', roleCheck(['faculty', 'hod', 'admin']), concessionController.reviewConcession);

// Faculty actions (including direct in-person attendance concession update)
router.get('/faculty-pending', roleCheck(['faculty', 'hod', 'admin']), concessionController.getFacultyPendingUpdates);
router.post('/direct', roleCheck(['faculty', 'hod', 'admin']), concessionController.uploadMiddleware, concessionController.directGrantConcession);
router.post('/:id/update-attendance', roleCheck(['faculty', 'hod', 'admin']), concessionController.updateAttendance);

// View/download certificate (all authorized parties)
router.get('/:id/certificate', concessionController.downloadCertificate);

module.exports = router;

