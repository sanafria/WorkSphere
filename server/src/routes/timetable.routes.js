/**
 * Timetable Routes (Person 1 - Phase 6)
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const timetableController = require('../controllers/timetable.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const uploadTimetableFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/\.(pdf|xlsx|xls|csv|docx|doc)$/i.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Supported formats: .pdf, .xlsx, .xls, .csv, .docx, .doc'));
    }
  }
}).single('file');

router.use(auth);

// View & Export schedules (All roles)
router.get('/', timetableController.getSchedule);
router.get('/export', timetableController.exportTimetable);
router.get('/faculty/:facultyId?', timetableController.getFacultySchedule);

// HOD / Admin schedule modification & import
router.post('/import/preview', roleCheck(['hod', 'admin']), uploadTimetableFile, timetableController.previewTimetableImport);
router.post('/import/commit', roleCheck(['hod', 'admin']), timetableController.commitTimetableImport);
router.post('/', roleCheck(['hod', 'admin']), timetableController.createEntry);
router.put('/:id', roleCheck(['hod', 'admin']), timetableController.updateEntry);
router.patch('/publish', roleCheck(['hod', 'admin']), timetableController.publishTimetable);
router.post('/publish', roleCheck(['hod', 'admin']), timetableController.publishTimetable);
router.post('/generate', roleCheck(['hod', 'admin']), timetableController.generateTimetable);
router.delete('/:id', roleCheck(['hod', 'admin']), timetableController.deleteEntry);

module.exports = router;

