/**
 * Admin Controller (System-Level Management)
 * Handles:
 * - GET /api/admin/overview
 * - GET /api/admin/users
 * - GET /api/admin/roles
 * - PATCH /api/admin/users/:userId/role
 * - PATCH /api/admin/users/:userId/status
 */

const adminService = require('../services/admin.service');

const getOverview = async (req, res, next) => {
  try {
    const data = await adminService.getAdminOverview();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const { role, status, search } = req.query;
    const data = await adminService.getAllUsers({ role, status, search });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const getRoles = async (req, res, next) => {
  try {
    const data = await adminService.getRoles();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const updateUserRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;
    if (!role) {
      return res.status(400).json({ success: false, message: 'Role is required' });
    }
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const data = await adminService.updateUserRole(userId, role, adminUser);
    return res.status(200).json({ success: true, message: 'User role updated successfully', data });
  } catch (error) {
    next(error);
  }
};

const updateUserStatus = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { is_active } = req.body;
    if (typeof is_active !== 'boolean') {
      return res.status(400).json({ success: false, message: 'is_active boolean is required' });
    }
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const data = await adminService.updateUserStatus(userId, is_active, adminUser);
    return res.status(200).json({ success: true, message: `User status set to ${is_active ? 'Active' : 'Inactive'}`, data });
  } catch (error) {
    next(error);
  }
};

const purgeMockData = async (req, res, next) => {
  try {
    const adminUser = req.user ? req.user.email || req.user.role : 'admin';
    const result = await adminService.purgeAllMockData(adminUser);
    return res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOverview,
  getAllUsers,
  getRoles,
  updateUserRole,
  updateUserStatus,
  purgeMockData
};
