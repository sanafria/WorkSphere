/**
 * Admin Department Management Controller
 * Handles:
 * - GET /api/admin/departments
 * - POST /api/admin/departments
 * - PUT /api/admin/departments/:departmentId
 * - PATCH /api/admin/departments/:departmentId/status
 */

const adminDepartmentService = require('../services/adminDepartment.service');

const getAllDepartments = async (req, res, next) => {
  try {
    const data = await adminDepartmentService.getAllDepartments();
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const createDepartment = async (req, res, next) => {
  try {
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const dept = await adminDepartmentService.createDepartment(req.body, adminUser);
    return res.status(201).json({ success: true, message: 'Department created successfully', data: dept });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const updateDepartment = async (req, res, next) => {
  try {
    const { departmentId } = req.params;
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const updated = await adminDepartmentService.updateDepartment(departmentId, req.body, adminUser);
    return res.status(200).json({ success: true, message: 'Department updated successfully', data: updated });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const updateDepartmentStatus = async (req, res, next) => {
  try {
    const { departmentId } = req.params;
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ success: false, message: 'Status is required' });
    }
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const result = await adminDepartmentService.updateDepartmentStatus(departmentId, status, adminUser);
    return res.status(200).json({ success: true, message: `Department status set to ${status}`, data: result });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const deleteDepartment = async (req, res, next) => {
  try {
    const { departmentId } = req.params;
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    await adminDepartmentService.deleteDepartment(departmentId, adminUser);
    return res.status(200).json({ success: true, message: `Department ${departmentId} deleted successfully` });
  } catch (error) {
    return res.status(error.status || 400).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAllDepartments,
  createDepartment,
  updateDepartment,
  updateDepartmentStatus,
  deleteDepartment
};

