/**
 * Role-Based Access Control (RBAC) Middleware
 * Accepts allowed roles as arguments and returns 403 if user role is not allowed.
 * Supports both roleCheck('admin', 'faculty') and roleCheck(['admin', 'faculty']).
 */

const roleCheck = (...allowedRoles) => {
  const roles = allowedRoles.flat();

  return (req, res, next) => {
    // Ensure user has been authenticated first
    if (!req.user || !req.user.role) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: User authentication required.'
      });
    }

    // Check if user's role matches any allowed role
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: User role '${req.user.role}' is not authorized to access this resource.`
      });
    }

    next();
  };
};

module.exports = roleCheck;
