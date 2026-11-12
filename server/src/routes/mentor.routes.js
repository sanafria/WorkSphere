/**
 * Mentor Allocation Routes (Person 1 - Phase 4)
 */

const express = require('express');
const router = express.Router();
const mentorController = require('../controllers/mentor.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);

// HOD / Admin actions
router.get('/overview', roleCheck(['hod', 'admin']), mentorController.getOverview);
router.get('/students', roleCheck(['hod', 'admin']), mentorController.getStudents);
router.post('/auto-allocate', roleCheck(['hod', 'admin']), mentorController.autoAllocate);
router.post('/reassign', roleCheck(['hod', 'admin']), mentorController.reassignMentor);

// Faculty mentees action
router.get('/my-mentees', roleCheck(['faculty', 'hod', 'admin']), mentorController.getFacultyMentees);

module.exports = router;

