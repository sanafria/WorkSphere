/**
 * HOD Module Routes
 * Base mount point: /api/hod
 * Enforces strict 'hod' role check.
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const hodController = require('../controllers/hod.controller');
const hodExt = require('../controllers/hodExtended.controller');
const hodBudget = require('../controllers/hodBudget.controller');
const adminStudentController = require('../controllers/adminStudent.controller');

const uploadResultPdf = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/\.(pdf|xlsx|xls|csv)$/i.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF (.pdf) and Excel/CSV (.xlsx, .xls, .csv) result files are supported.'));
    }
  }
});

const handleResultsUpload = (req, res, next) => {
  uploadResultPdf.any()(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    if (req.files && req.files.length > 0) req.file = req.files[0];
    next();
  });
};

const uploadTimetableImport = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/\.(pdf|xlsx|xls|csv|docx|doc)$/i.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF (.pdf), Excel/CSV (.xlsx, .xls, .csv), and Word (.docx, .doc) files are supported.'));
    }
  }
});

const handleTimetableUpload = (req, res, next) => {
  uploadTimetableImport.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    next();
  });
};

// Enforce authentication and allow 'hod' and 'admin' roles across /api/hod routes
router.use(auth, roleCheck('hod', 'admin'));

// --- Overview ---
router.get('/overview', hodController.getOverview);
router.get('/cgpa-trend', hodController.getCgpaTrend);

// --- Department Budget & Financial Governance ---
router.get('/budget/overview', hodBudget.getBudgetOverview);
router.get('/budget/expenses', hodBudget.getExpenses);
router.post('/budget/expenses', hodBudget.createExpense);
router.patch('/budget/expenses/:id/status', hodBudget.updateExpenseStatus);
router.delete('/budget/expenses/:id', hodBudget.deleteExpense);
router.put('/budget/sanction', hodBudget.setSanctionedBudget);
router.post('/budget/sanction', hodBudget.setSanctionedBudget);

// --- Student Management ---
router.get('/students/at-risk', hodExt.getAtRiskStudents);
router.get('/students', hodExt.getDepartmentStudents);
router.post('/students/upload-results-pdf', handleResultsUpload, adminStudentController.uploadResultsPdf);
router.get('/students/:usn/attendance', hodExt.getStudentAttendance);
router.get('/students/:usn/cie', hodExt.getStudentCie);
router.get('/students/:usn/eligibility', hodExt.getStudentEligibility);
router.get('/students/:usn', hodExt.getStudentDetails);

// --- Faculty Management ---
router.get('/faculty', hodExt.getDepartmentFaculty);
router.get('/faculty/:facultyId/subjects', hodExt.getFacultySubjects);
router.get('/faculty/:facultyId/workload', hodExt.getFacultyWorkloadById);
router.get('/faculty/:facultyId', hodExt.getFacultyById);

// --- Subject Allocation & Catalog ---
router.get('/subjects', hodExt.getAllSubjects);
router.get('/subject-allocations', hodExt.getSubjectAllocations);
router.post('/subject-allocations', hodExt.createSubjectAllocation);
router.put('/subject-allocations/:allocationId', hodExt.updateSubjectAllocation);
router.delete('/subject-allocations/:allocationId', hodExt.deleteSubjectAllocation);

// --- Mentor Allocation ---
router.get('/mentor-allocations', hodExt.getMentorAllocations);
router.post('/mentor-allocations', hodExt.createMentorAllocation);
router.delete('/mentor-allocations/:allocationId', hodExt.deleteMentorAllocation);

// --- Faculty Workload ---
router.get('/faculty-workload', hodExt.getDepartmentFacultyWorkload);
router.put('/faculty-workload/:facultyId', hodExt.updateFacultyWorkloadProfile);
router.get('/active-term', hodExt.getActiveTerm);

// --- Academic Monitoring ---
router.get('/academic/attendance', hodExt.getAcademicAttendance);
router.get('/academic/cie', hodExt.getAcademicCie);
router.get('/academic/eligibility', hodExt.getAcademicEligibility);
router.get('/academic/at-risk', hodExt.getAcademicAtRisk);

// --- Concession Approval & Grant ---
router.get('/concessions', hodExt.getConcessions);
router.post('/concessions', hodExt.grantConcession);
router.get('/concessions/:requestId', hodExt.getConcessionById);
router.patch('/concessions/:requestId/approve', hodExt.approveConcession);
router.patch('/concessions/:requestId/reject', hodExt.rejectConcession);

// --- Timetable Management ---
router.get('/timetable', hodExt.getTimetable);
router.get('/timetable/export', hodExt.exportTimetable);
router.post('/timetable/import/preview', handleTimetableUpload, hodExt.previewTimetableImport);
router.post('/timetable/import/commit', hodExt.commitTimetableImport);
router.post('/timetable', hodExt.createTimetableEntry);
router.post('/timetable/generate', hodExt.generateConflictFreeTimetable);
router.put('/timetable/:entryId', hodExt.updateTimetableEntry);
router.delete('/timetable/:entryId', hodExt.deleteTimetableEntry);
router.patch('/timetable/publish', hodExt.publishTimetable);

// --- Department Tasks ---
router.get('/tasks', hodExt.getTasks);
router.post('/tasks', hodExt.createTask);
router.put('/tasks/:taskId', hodExt.updateTask);
router.delete('/tasks/:taskId', hodExt.deleteTask);
router.get('/tasks/:taskId/submissions', hodExt.getTaskSubmissions);

// --- Meetings & Minutes ---
router.get('/meetings', hodExt.getMeetings);
router.post('/meetings', hodExt.createMeeting);
router.delete('/meetings/:meetingId', hodExt.deleteMeeting);
router.put('/meetings/:meetingId/excerpts', hodExt.updateMeetingExcerpts);
router.post('/meetings/:meetingId/excerpts', hodExt.updateMeetingExcerpts);
router.post('/meetings/:meetingId/sign', hodExt.signMeetingAttendance);
router.post('/meetings/:meetingId/minutes', hodExt.recordMinutes);
router.put('/meetings/:meetingId/minutes', hodExt.recordMinutes);
router.patch('/meetings/:meetingId/minutes', hodExt.recordMinutes);
router.get('/meetings/:meetingId/action-items', hodExt.getActionItems);
router.post('/meetings/:meetingId/action-items', hodExt.addActionItem);
router.patch('/action-items/:itemId/status', hodExt.updateActionItemStatus);
router.put('/action-items/:itemId/status', hodExt.updateActionItemStatus);
router.post('/action-items/:itemId/status', hodExt.updateActionItemStatus);
router.get('/action-items/:itemId/status', hodExt.updateActionItemStatus);
router.patch('/meetings/:meetingId/action-items/:itemId/status', hodExt.updateActionItemStatus);
router.put('/meetings/:meetingId/action-items/:itemId/status', hodExt.updateActionItemStatus);

// --- Announcements ---
router.get('/announcements', hodExt.getAnnouncements);
router.post('/announcements', hodExt.uploadAnnouncementMiddleware, hodExt.createAnnouncement);
router.put('/announcements/:announcementId', hodExt.updateAnnouncement);
router.patch('/announcements/:announcementId/status', hodExt.toggleAnnouncementStatus);
router.delete('/announcements/:announcementId', hodExt.deleteAnnouncement);

// --- Department Reports ---
router.get('/reports/attendance', hodExt.getHodAttendanceReport);
router.get('/reports/cie', hodExt.getHodCieReport);
router.get('/reports/eligibility', hodExt.getHodEligibilityReport);
router.get('/reports/workload', hodExt.getHodWorkloadReport);
router.get('/reports/concessions', hodExt.getHodConcessionReport);

module.exports = router;
