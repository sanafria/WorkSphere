/**
 * Admin Student Management Controller
 * Handles:
 * - GET /api/admin/students
 * - GET /api/admin/students/:usn
 * - POST /api/admin/students
 * - PUT /api/admin/students/:usn
 * - PATCH /api/admin/students/:usn/status
 */

const adminStudentService = require('../services/adminStudent.service');
const resultParserService = require('../services/resultParser.service');

const getAllStudents = async (req, res, next) => {
  try {
    const { semester, year, section, academic_year, search, status } = req.query;
    const data = await adminStudentService.getAllStudents({ semester, year, section, academic_year, search, status });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getStudentByUsn = async (req, res, next) => {
  try {
    const { usn } = req.params;
    const student = await adminStudentService.getStudentByUsn(usn);
    if (!student) {
      return res.status(404).json({ success: false, message: `Student with USN ${usn} not found` });
    }
    return res.status(200).json({ success: true, data: student });
  } catch (error) {
    next(error);
  }
};

const createStudent = async (req, res, next) => {
  try {
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const student = await adminStudentService.createStudent(req.body, adminUser);
    return res.status(201).json({ success: true, message: 'Student created successfully', data: student });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const updateStudent = async (req, res, next) => {
  try {
    const { usn } = req.params;
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const updated = await adminStudentService.updateStudent(usn, req.body, adminUser);
    return res.status(200).json({ success: true, message: 'Student updated successfully', data: updated });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const updateStudentStatus = async (req, res, next) => {
  try {
    const { usn } = req.params;
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ success: false, message: 'Status is required' });
    }
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const result = await adminStudentService.updateStudentStatus(usn, status, adminUser);
    return res.status(200).json({ success: true, message: `Student status set to ${status}`, data: result });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const deleteStudent = async (req, res, next) => {
  try {
    const { usn } = req.params;
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    await adminStudentService.deleteStudent(usn, adminUser);
    return res.status(200).json({ success: true, message: `Student ${usn} deleted successfully` });
  } catch (error) {
    return res.status(error.status || 400).json({ success: false, message: error.message });
  }
};

/**
 * POST /api/admin/students/bulk-delete
 * Delete multiple students at once
 */
const bulkDeleteStudents = async (req, res, next) => {
  try {
    const { usns } = req.body;
    if (!Array.isArray(usns) || usns.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide an array of USNs to delete.' });
    }
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const result = await adminStudentService.bulkDeleteStudents(usns, adminUser);
    return res.status(200).json({
      success: true,
      message: `Successfully deleted ${result.deletedCount} student record(s).`,
      deletedCount: result.deletedCount,
      deletedUsns: result.deletedUsns
    });
  } catch (error) {
    return res.status(error.status || 400).json({ success: false, message: error.message });
  }
};


const deleteAllStudents = async (req, res, next) => {
  try {
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const result = await adminStudentService.deleteAllStudents(adminUser);
    return res.status(200).json({
      success: true,
      message: `Successfully deleted all (${result.deletedCount}) student records`,
      deletedCount: result.deletedCount
    });
  } catch (error) {
    return res.status(error.status || 400).json({ success: false, message: error.message });
  }
};

/**
 * POST /api/admin/students/upload-results-pdf
 * and POST /api/hod/students/upload-results-pdf
 * Upload university results PDF or Excel, parse USNs & CGPA/SGPA, and update students
 */
const uploadResultsPdf = async (req, res, next) => {
  try {
    let fileBuffer = null;
    let filename = 'results.pdf';

    const ocrText = (req.body && typeof req.body.ocr_text === 'string') ? req.body.ocr_text : null;

    if (req.file && req.file.buffer) {
      fileBuffer = req.file.buffer;
      filename = req.file.originalname || 'results.pdf';
    } else if (req.body && req.body.file_base64) {
      fileBuffer = Buffer.from(req.body.file_base64, 'base64');
      filename = req.body.filename || 'results.pdf';
    } else if (ocrText) {
      filename = (req.body && req.body.filename) || 'scanned_results.pdf';
    }

    if (!fileBuffer && !ocrText) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded. Please attach a results PDF or Excel file using form-data field "results_pdf" or "file".'
      });
    }

    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const dryRun = req.body.dry_run === 'true' || req.body.dry_run === true;

    const result = await resultParserService.processResultsFile(
      fileBuffer,
      filename,
      adminUser,
      { dryRun, ocrText }
    );

    return res.status(200).json({
      success: true,
      message: `Processed ${result.total_detected} student records from ${filename}. Successfully matched and updated CGPA for ${result.updated_count} students.`,
      data: result
    });
  } catch (error) {
    const status = error.scannedPdf ? 422 : 400;
    return res.status(status).json({
      success: false,
      scannedPdf: !!error.scannedPdf,
      message: error.message
    });
  }
};

module.exports = {
  getAllStudents,
  getStudentByUsn,
  createStudent,
  updateStudent,
  updateStudentStatus,
  deleteStudent,
  bulkDeleteStudents,
  deleteAllStudents,
  uploadResultsPdf
};
