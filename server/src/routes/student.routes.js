/**
 * Student Routes
 * Mount point: /api/students
 */

const express = require('express');
const multer = require('multer');
const studentController = require('../controllers/student.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const router = express.Router();

// Configure multer memory storage for CSV / Excel uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10 MB maximum file size
  },
  fileFilter: (req, file, cb) => {
    const isAllowedExt = /\.(csv|xlsx|xls)$/i.test(file.originalname);
    const isAllowedMime = 
      file.mimetype === 'text/csv' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      file.mimetype.includes('csv') ||
      file.mimetype.includes('spreadsheet') ||
      file.mimetype.includes('excel');

    if (isAllowedExt || isAllowedMime) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only CSV (.csv) and Excel (.xlsx, .xls) files are supported.'));
    }
  }
});

// Middleware wrapper for multer to catch and format upload errors cleanly
const uploadSingleFile = (req, res, next) => {
  const singleUpload = upload.single('file');
  singleUpload(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'File upload error.'
      });
    }
    next();
  });
};

/**
 * @route   POST /api/students
 * @desc    Create a single student profile (users + students tables in a transaction)
 * @access  Private (Admin only)
 */
router.post('/', auth, roleCheck('admin'), studentController.createStudent);

/**
 * @route   POST /api/students/bulk
 * @desc    Upload CSV or Excel file and onboard students in a transaction
 * @access  Private (Admin only)
 */
router.post('/bulk', auth, roleCheck('admin'), uploadSingleFile, studentController.bulkOnboard);

/**
 * @route   GET /api/students
 * @desc    List all students with academic details
 * @access  Private (Admin, Faculty, HOD only)
 */
router.get('/', auth, roleCheck('admin', 'faculty', 'hod'), studentController.getStudents);

/**
 * @route   GET /api/students/:id
 * @desc    Retrieve individual student profile (student views own; admin/faculty/hod views any)
 * @access  Private
 */
router.get('/:id', auth, studentController.getStudentById);

module.exports = router;
