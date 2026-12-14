/**
 * Admin Bulk Import Controller
 * Handles:
 * - POST /api/admin/import/students
 * - POST /api/admin/import/faculty
 * - GET /api/admin/import/history
 * - GET /api/admin/import/:importId
 */

const adminImportService = require('../services/adminImport.service');

const importStudents = async (req, res, next) => {
  try {
    const { csv_content, filename, records, target_year } = req.body;
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';

    // Prioritize records array if provided, otherwise csv_content
    const payload = (Array.isArray(records) && records.length > 0) ? records : csv_content;

    if (!payload) {
      return res.status(400).json({ success: false, message: 'File data or records array is required' });
    }

    const result = await adminImportService.importStudents(
      payload,
      filename || 'students_upload.xlsx',
      adminUser,
      { targetYear: target_year }
    );

    return res.status(200).json({
      success: true,
      message: `Processed ${result.total_rows} student records. Success: ${result.success_count}, Errors: ${result.failure_count}`,
      data: result
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const importFaculty = async (req, res, next) => {
  try {
    const { csv_content, filename, records } = req.body;
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';

    const payload = (Array.isArray(records) && records.length > 0) ? records : csv_content;

    if (!payload) {
      return res.status(400).json({ success: false, message: 'File data or records array is required' });
    }

    const result = await adminImportService.importFaculty(
      payload,
      filename || 'faculty_upload.xlsx',
      adminUser
    );

    return res.status(200).json({
      success: true,
      message: `Processed ${result.total_rows} faculty records. Success: ${result.success_count}, Errors: ${result.failure_count}`,
      data: result
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const importSubjects = async (req, res, next) => {
  try {
    const { csv_content, filename, records, target_semester, target_section, academic_year } = req.body;
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';

    const payload = (Array.isArray(records) && records.length > 0) ? records : csv_content;

    if (!payload) {
      return res.status(400).json({ success: false, message: 'File data or records array is required' });
    }

    const result = await adminImportService.importSubjects(
      payload,
      filename || 'subjects_upload.xlsx',
      adminUser,
      {
        targetSemester: target_semester,
        targetSection: target_section,
        academicYear: academic_year
      }
    );

    return res.status(200).json({
      success: true,
      message: `Processed ${result.total_rows} subject records. Success: ${result.success_count}, Errors: ${result.failure_count}`,
      data: result
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const getImportHistory = async (req, res, next) => {
  try {
    const data = await adminImportService.getImportHistory();
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getImportById = async (req, res, next) => {
  try {
    const { importId } = req.params;
    const data = await adminImportService.getImportById(importId);
    if (!data) {
      return res.status(404).json({ success: false, message: `Import log ${importId} not found` });
    }
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const importCareerHistory = async (req, res, next) => {
  try {
    const { csv_content, filename, records } = req.body;
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const payload = (Array.isArray(records) && records.length > 0) ? records : csv_content;
    if (!payload) {
      return res.status(400).json({ success: false, message: 'File data or records array is required' });
    }
    const result = await adminImportService.importCareerHistory(payload, filename || 'career_upload.xlsx', adminUser);
    return res.status(200).json({
      success: true,
      message: result.message || `Imported ${result.success_count} career history entries.`,
      data: result
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  importStudents,
  importFaculty,
  importSubjects,
  importCareerHistory,
  getImportHistory,
  getImportById
};
