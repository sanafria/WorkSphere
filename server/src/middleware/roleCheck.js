/**
 * Role-Based Access Control (RBAC) Middleware
 * Accepts allowed roles as arguments and returns 403 if user role is not allowed.
 * Supports both roleCheck('admin', 'faculty') and roleCheck(['admin', 'faculty']).
 */

const { requireRole } = require('./auth');

module.exports = requireRole;
