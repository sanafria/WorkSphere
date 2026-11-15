/**
 * Timetable Routes (Person 1 - Phase 6)
 */

const express = require('express');
const router = express.Router();
const timetableController = require('../controllers/timetable.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);

// View schedules (All roles)
router.get('/', timetableController.getSchedule);
router.get('/faculty/:facultyId?', timetableController.getFacultySchedule);

// HOD / Admin schedule modification
router.post('/', roleCheck(['hod', 'admin']), timetableController.createEntry);
router.put('/:id', roleCheck(['hod', 'admin']), timetableController.updateEntry);
router.patch('/publish', roleCheck(['hod', 'admin']), timetableController.publishTimetable);
router.post('/publish', roleCheck(['hod', 'admin']), timetableController.publishTimetable);
router.post('/generate', roleCheck(['hod', 'admin']), timetableController.generateTimetable);
router.delete('/:id', roleCheck(['hod', 'admin']), timetableController.deleteEntry);

module.exports = router;

