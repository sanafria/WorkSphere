/**
 * Admin Faculty Management Controller
 * Handles:
 * - GET /api/admin/faculty
 * - GET /api/admin/faculty/:facultyId
 * - POST /api/admin/faculty
 * - PUT /api/admin/faculty/:facultyId
 * - PATCH /api/admin/faculty/:facultyId/status
 * - DELETE /api/admin/faculty/:facultyId
 * - POST /api/admin/faculty/bulk-delete
 * - DELETE /api/admin/faculty/all
 */

const adminFacultyService = require('../services/adminFaculty.service');

const getAllFaculty = async (req, res, next) => {
  try {
    const { department, search, status } = req.query;
    const data = await adminFacultyService.getAllFaculty({ department, search, status });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getFacultyById = async (req, res, next) => {
  try {
    const { facultyId } = req.params;
    const faculty = await adminFacultyService.getFacultyById(facultyId);
    if (!faculty) {
      return res.status(404).json({ success: false, message: `Faculty with ID ${facultyId} not found` });
    }
    return res.status(200).json({ success: true, data: faculty });
  } catch (error) {
    next(error);
  }
};

const createFaculty = async (req, res, next) => {
  try {
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const faculty = await adminFacultyService.createFaculty(req.body, adminUser);
    return res.status(201).json({ success: true, message: 'Faculty created successfully', data: faculty });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const updateFaculty = async (req, res, next) => {
  try {
    const { facultyId } = req.params;
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const updated = await adminFacultyService.updateFaculty(facultyId, req.body, adminUser);
    return res.status(200).json({ success: true, message: 'Faculty updated successfully', data: updated });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const updateFacultyStatus = async (req, res, next) => {
  try {
    const { facultyId } = req.params;
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ success: false, message: 'Status is required' });
    }
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const result = await adminFacultyService.updateFacultyStatus(facultyId, status, adminUser);
    return res.status(200).json({ success: true, message: `Faculty status set to ${status}`, data: result });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const deleteFaculty = async (req, res, next) => {
  try {
    const { facultyId } = req.params;
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    await adminFacultyService.deleteFaculty(facultyId, adminUser);
    return res.status(200).json({ success: true, message: `Faculty ${facultyId} deleted successfully` });
  } catch (error) {
    return res.status(error.status || 400).json({ success: false, message: error.message });
  }
};

const bulkDeleteFaculty = async (req, res, next) => {
  try {
    const { facultyIds, ids } = req.body;
    const targets = facultyIds || ids || [];
    if (!Array.isArray(targets) || targets.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide an array of faculty IDs to delete.' });
    }
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const result = await adminFacultyService.bulkDeleteFaculty(targets, adminUser);
    return res.status(200).json({
      success: true,
      message: `Successfully deleted ${result.deletedCount} faculty member(s)`,
      deletedCount: result.deletedCount,
      deletedIds: result.deletedIds
    });
  } catch (error) {
    return res.status(error.status || 400).json({ success: false, message: error.message });
  }
};

const deleteAllFaculty = async (req, res, next) => {
  try {
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const result = await adminFacultyService.deleteAllFaculty(adminUser);
    return res.status(200).json({
      success: true,
      message: `Successfully deleted all (${result.deletedCount}) faculty records`,
      deletedCount: result.deletedCount
    });
  } catch (error) {
    return res.status(error.status || 400).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAllFaculty,
  getFacultyById,
  createFaculty,
  updateFaculty,
  updateFacultyStatus,
  deleteFaculty,
  bulkDeleteFaculty,
  deleteAllFaculty
};
