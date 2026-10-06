/**
 * Student Controller
 * HTTP handlers for single student creation, bulk CSV/Excel onboarding,
 * student listing, and individual profile retrieval.
 */

const path = require('path');
const studentService = require('../services/student.service');

/**
 * POST /api/students
 * Admin creates a single student in a transaction.
 */
const createStudent = async (req, res, next) => {
  try {
    const { name, email, roll_number, department, semester, password, mentor_id } = req.body;

    const student = await studentService.createSingleStudent({
      name,
      email,
      roll_number,
      department,
      semester,
      password,
      mentor_id
    });

    return res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      student
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/students/bulk
 * Admin uploads CSV or Excel file to onboard multiple students in a transaction.
 * Returns { inserted: N, skipped: [...], errors: [...] }
 */
const bulkOnboard = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'File is required. Please upload a .csv or .xlsx file using form-data key "file".'
      });
    }

    const fileExt = path.extname(req.file.originalname).toLowerCase();
    let parsedRows = [];

    if (fileExt === '.csv' || req.file.mimetype.includes('csv')) {
      parsedRows = await studentService.parseCSV(req.file.buffer);
    } else if (['.xlsx', '.xls'].includes(fileExt) || req.file.mimetype.includes('spreadsheet') || req.file.mimetype.includes('excel')) {
      parsedRows = studentService.parseExcel(req.file.buffer);
    } else {
      return res.status(400).json({
        success: false,
        message: 'Unsupported file type. Please upload a .csv, .xlsx, or .xls file.'
      });
    }

    if (!parsedRows || parsedRows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Uploaded file is empty or contains no readable data rows.'
      });
    }

    const summary = await studentService.bulkOnboardStudents(parsedRows);

    return res.status(200).json({
      success: true,
      message: `Bulk onboarding completed. ${summary.inserted} students registered.`,
      inserted: summary.inserted,
      skipped: summary.skipped,
      errors: summary.errors
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/students
 * List all students (admin, faculty, hod only).
 */
const getStudents = async (req, res, next) => {
  try {
    const students = await studentService.getAllStudents(req.query);

    return res.status(200).json({
      success: true,
      count: students.length,
      students
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/students/:id
 * Retrieve single student profile.
 * Student can view own profile; faculty, hod, admin can view any.
 */
const getStudentById = async (req, res, next) => {
  try {
    const student = await studentService.getStudentById(req.params.id, req.user);

    return res.status(200).json({
      success: true,
      student
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createStudent,
  bulkOnboard,
  getStudents,
  getStudentById
};
