/**
 * Admin Reports Controller
 * Handles:
 * - GET /api/admin/reports/users
 * - GET /api/admin/reports/departments
 * - GET /api/admin/reports/imports
 * - GET /api/admin/reports/activity
 */

const reportService = require('../services/report.service');

const getUserReports = async (req, res, next) => {
  try {
    const data = await reportService.getAdminUserReports();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const getDepartmentReports = async (req, res, next) => {
  try {
    const data = await reportService.getAdminDepartmentReports();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const getImportReports = async (req, res, next) => {
  try {
    const data = await reportService.getAdminImportReports();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const getActivityReports = async (req, res, next) => {
  try {
    const data = await reportService.getAdminActivityReports();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUserReports,
  getDepartmentReports,
  getImportReports,
  getActivityReports
};

