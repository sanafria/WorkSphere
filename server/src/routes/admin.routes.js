/**
 * Admin Module Routes
 * Base mount point: /api/admin
 * Enforces strict 'admin' role check.
 */

const express = require('express');
const multer = require('multer');
const router = express.Router();
const uploadMem = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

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

const adminController = require('../controllers/admin.controller');
const adminStudentController = require('../controllers/adminStudent.controller');
const adminFacultyController = require('../controllers/adminFaculty.controller');
const adminImportController = require('../controllers/adminImport.controller');
const adminDepartmentController = require('../controllers/adminDepartment.controller');
const adminConfigController = require('../controllers/adminConfig.controller');
const adminReportController = require('../controllers/adminReport.controller');
const graduatedStudentController = require('../controllers/graduatedStudent.controller');

// Allow HOD and Admin to read the master subjects catalog and faculty roster
router.get('/subjects', auth, roleCheck('admin', 'hod'), adminConfigController.getAllSubjects);
router.get('/faculty', auth, roleCheck('admin', 'hod'), adminFacultyController.getAllFaculty);

// Enforce authentication and strict 'admin' role across all remaining /api/admin routes
router.use(auth, roleCheck('admin'));

// --- Overview ---
router.get('/overview', adminController.getOverview);

// --- User & Role Management ---
router.get('/users', adminController.getAllUsers);
router.get('/roles', adminController.getRoles);
router.patch('/users/:userId/role', adminController.updateUserRole);
router.patch('/users/:userId/status', adminController.updateUserStatus);

// --- Student Management ---
router.get('/students', adminStudentController.getAllStudents);
router.post('/students/upload-results-pdf', handleResultsUpload, adminStudentController.uploadResultsPdf);
router.get('/students/progression-preview', graduatedStudentController.getProgressionPreview);
router.post('/students/progress-academic-year', graduatedStudentController.progressAcademicYear);
router.get('/students/:usn', adminStudentController.getStudentByUsn);
router.post('/students', adminStudentController.createStudent);
router.put('/students/:usn', adminStudentController.updateStudent);
router.patch('/students/:usn/status', adminStudentController.updateStudentStatus);
router.delete('/students/all', adminStudentController.deleteAllStudents);
router.post('/students/delete-all', adminStudentController.deleteAllStudents);
router.post('/students/bulk-delete', adminStudentController.bulkDeleteStudents);
router.delete('/students', adminStudentController.bulkDeleteStudents);
router.delete('/students/:usn', adminStudentController.deleteStudent);

// --- Graduated Students Archive (Alumni Directory) ---
router.get('/graduated-students', graduatedStudentController.getGraduatedStudents);
router.get('/graduated-students/stats', graduatedStudentController.getGraduationStats);
router.post('/graduated-students/import/preview', uploadMem.single('file'), graduatedStudentController.previewGraduationImport);
router.post('/graduated-students/import', uploadMem.single('file'), graduatedStudentController.importGraduationList);
router.get('/graduated-students/progression-preview', graduatedStudentController.getProgressionPreview);
router.post('/graduated-students/progress-academic-year', graduatedStudentController.progressAcademicYear);
router.get('/graduated-students/:usn', graduatedStudentController.getGraduatedStudentByUsn);
router.post('/graduated-students/:usn/restore', graduatedStudentController.restoreGraduatedStudent);
router.delete('/graduated-students/:usn', graduatedStudentController.deleteGraduatedStudent);

// --- Faculty Management ---
router.get('/faculty', adminFacultyController.getAllFaculty);
router.get('/faculty/:facultyId', adminFacultyController.getFacultyById);
router.post('/faculty', adminFacultyController.createFaculty);
router.put('/faculty/:facultyId', adminFacultyController.updateFaculty);
router.patch('/faculty/:facultyId/status', adminFacultyController.updateFacultyStatus);
router.delete('/faculty/all', adminFacultyController.deleteAllFaculty);
router.post('/faculty/delete-all', adminFacultyController.deleteAllFaculty);
router.post('/faculty/bulk-delete', adminFacultyController.bulkDeleteFaculty);
router.delete('/faculty', adminFacultyController.bulkDeleteFaculty);
router.delete('/faculty/:facultyId', adminFacultyController.deleteFaculty);

// --- Bulk Import ---
router.post('/import/students', adminImportController.importStudents);
router.post('/import/faculty', adminImportController.importFaculty);
router.post('/import/subjects', adminImportController.importSubjects);
router.post('/import/career', adminImportController.importCareerHistory);
router.get('/import/history', adminImportController.getImportHistory);
router.get('/import/:importId', adminImportController.getImportById);

// --- Department Management ---
router.get('/departments', adminDepartmentController.getAllDepartments);
router.post('/departments', adminDepartmentController.createDepartment);
router.put('/departments/:departmentId', adminDepartmentController.updateDepartment);
router.patch('/departments/:departmentId/status', adminDepartmentController.updateDepartmentStatus);
router.delete('/departments/:departmentId', adminDepartmentController.deleteDepartment);

// --- Subjects & System Configuration ---
router.get('/subjects', adminConfigController.getAllSubjects);
router.post('/subjects', adminConfigController.createSubject);
router.put('/subjects/:subjectId', adminConfigController.updateSubject);
router.delete('/subjects/all', adminConfigController.deleteAllSubjects);
router.post('/subjects/delete-all', adminConfigController.deleteAllSubjects);
router.post('/subjects/bulk-delete', adminConfigController.bulkDeleteSubjects);
router.delete('/subjects', adminConfigController.bulkDeleteSubjects);
router.delete('/subjects/:subjectId', adminConfigController.deleteSubject);
router.get('/config', adminConfigController.getConfig);
router.put('/config', adminConfigController.updateConfig);
router.post('/purge-mock-data', adminController.purgeMockData);

// --- System Reports ---
router.get('/reports/users', adminReportController.getUserReports);
router.get('/reports/departments', adminReportController.getDepartmentReports);
router.get('/reports/imports', adminReportController.getImportReports);
router.get('/reports/activity', adminReportController.getActivityReports);

module.exports = router;

