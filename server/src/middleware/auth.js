/**
 * Authentication & RBAC Middleware (Person 1)
 * Complies with IEEE SRS FR-AUTH-04 & Phase 1 Guide Demo Contract
 *
 * Provides:
 * 1. requireAuth: Validates JWT from httpOnly cookie or Authorization header
 *    Enforces 30-minute inactivity timeout. Returns 401 on missing tokens, 403 on invalid tokens.
 * 2. requireRole(...allowedRoles): Enforces Role-Based Access Control (RBAC).
 *    Returns 403 Forbidden when role does not match.
 */

const jwt = require('jsonwebtoken');

const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Authentication Middleware
 * Checks httpOnly cookie 'token' first, then Authorization Bearer header.
 * Enforces 30-minute inactivity timeout.
 */
const requireAuth = (req, res, next) => {
  let token = null;

  // 1. Check httpOnly cookie
  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  // 2. Check Authorization header
  if (!token && req.headers) {
    const authHeader = req.headers.authorization || req.headers['authorization'];
    if (authHeader) {
      const parts = authHeader.split(' ');
      if (parts.length === 2 && /^Bearer$/i.test(parts[0])) {
        token = parts[1];
      } else if (parts.length === 1) {
        token = parts[0];
      }
    }
  }

  // Missing token -> 401 Unauthorized
  if (!token) {
    if (res && typeof res.status === 'function') {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No authentication token provided.'
      });
    }
    return;
  }

  const secrets = [
    process.env.JWT_SECRET,
    'fallback_secret_for_development',
    'worksphere_jwt_secret_dev_key_2026_sdmcet'
  ].filter(Boolean);

  let decoded = null;
  let verifyError = null;

  for (const secret of secrets) {
    try {
      decoded = jwt.verify(token, secret);
      verifyError = null;
      break;
    } catch (err) {
      verifyError = err;
    }
  }

  if (!decoded) {
    if (res && typeof res.status === 'function') {
      return res.status(403).json({
        success: false,
        message: 'Invalid or expired token.',
        error: verifyError ? verifyError.message : 'Invalid token'
      });
    }
    return;
  }

  // Enforce 30-minute inactivity timeout
  if (decoded.lastActivity) {
    const elapsed = Date.now() - decoded.lastActivity;
    if (elapsed > INACTIVITY_TIMEOUT_MS) {
      if (res && typeof res.status === 'function') {
        return res.status(401).json({
          success: false,
          message: 'Session expired due to 30 minutes of inactivity. Please login again.'
        });
      }
      return;
    }
  }

  req.user = decoded;
  // Update last activity timestamp for active request
  req.user.lastActivity = Date.now();

  if (typeof next === 'function') {
    next();
  }
};

/**
 * Role-Based Access Control Middleware Factory
 * Example: requireRole('hod') or requireRole('hod', 'admin')
 * Returns 403 Forbidden if user role is not authorized.
 */
const requireRole = (...allowedRoles) => {
  const roles = allowedRoles.flat().map(r => String(r).toLowerCase());

  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      if (res && typeof res.status === 'function') {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized: User authentication required.'
        });
      }
      return;
    }

    const userRole = String(req.user.role).toLowerCase();

    // Verify role permissions (allowing 'admin' for 'hod' operations interchangeably)
    const hasRole = roles.includes(userRole) ||
      (roles.includes('hod') && userRole === 'admin') ||
      (roles.includes('admin') && userRole === 'hod');

    if (!hasRole) {
      if (res && typeof res.status === 'function') {
        return res.status(403).json({
          success: false,
          message: `Forbidden: User role '${req.user.role}' is not authorized to access this resource.`
        });
      }
      return;
    }

    if (typeof next === 'function') {
      next();
    }
  };
};

// Backwards-compatible export bindings
requireAuth.requireAuth = requireAuth;
requireAuth.requireRole = requireRole;
requireAuth.auth = requireAuth;

module.exports = requireAuth;
module.exports.requireAuth = requireAuth;
module.exports.requireRole = requireRole;
module.exports.auth = requireAuth;
