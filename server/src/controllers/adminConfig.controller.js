/**
 * Admin Configuration Controller
 * Handles Subjects and Academic System Configuration:
 * - GET /api/admin/subjects
 * - POST /api/admin/subjects
 * - PUT /api/admin/subjects/:subjectId
 * - GET /api/admin/config
 * - PUT /api/admin/config
 */

const adminConfigService = require('../services/adminConfig.service');

const getAllSubjects = async (req, res, next) => {
  try {
    const { semester, academic_year, search } = req.query;
    const data = await adminConfigService.getAllSubjects({ semester, academic_year, search });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const createSubject = async (req, res, next) => {
  try {
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const subject = await adminConfigService.createSubject(req.body, adminUser);
    return res.status(201).json({ success: true, message: 'Subject created successfully', data: subject });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const updateSubject = async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const updated = await adminConfigService.updateSubject(subjectId, req.body, adminUser);
    return res.status(200).json({ success: true, message: 'Subject updated successfully', data: updated });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const getConfig = async (req, res, next) => {
  try {
    const data = await adminConfigService.getConfig();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const updateConfig = async (req, res, next) => {
  try {
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const updated = await adminConfigService.updateConfig(req.body, adminUser);
    return res.status(200).json({ success: true, message: 'Configuration parameters updated successfully', data: updated });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const deleteSubject = async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    await adminConfigService.deleteSubject(subjectId, adminUser);
    return res.status(200).json({ success: true, message: `Subject deleted successfully` });
  } catch (error) {
    return res.status(error.status || 400).json({ success: false, message: error.message });
  }
};

const bulkDeleteSubjects = async (req, res, next) => {
  try {
    const subjectIds = req.body.subjectIds || req.body.ids || [];
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const result = await adminConfigService.bulkDeleteSubjects(subjectIds, adminUser);
    return res.status(200).json({
      success: true,
      message: `Successfully deleted ${result.deletedCount || subjectIds.length} subject(s)`,
      deletedCount: result.deletedCount
    });
  } catch (error) {
    return res.status(error.status || 400).json({ success: false, message: error.message });
  }
};

const deleteAllSubjects = async (req, res, next) => {
  try {
    const semester = req.query.semester || req.body.semester || null;
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const result = await adminConfigService.deleteAllSubjects(adminUser, { semester });
    return res.status(200).json({
      success: true,
      message: semester 
        ? `All Semester ${semester} subjects deleted successfully (${result.deletedCount} removed)` 
        : `All curriculum subject records deleted successfully (${result.deletedCount} removed)`,
      deletedCount: result.deletedCount
    });
  } catch (error) {
    return res.status(error.status || 400).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAllSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
  bulkDeleteSubjects,
  deleteAllSubjects,
  getConfig,
  updateConfig
};

