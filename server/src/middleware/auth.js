/**
 * Authentication Middleware
 * Validates JSON Web Token (JWT) from Authorization header.
 * Attaches decoded user payload (user_id, role, etc.) to req.user.
 */

const jwt = require('jsonwebtoken');

const auth = (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers['authorization'];

  if (!authHeader) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. No token provided.'
    });
  }

  const parts = authHeader.split(' ');
  const token = (parts.length === 2 && /^Bearer$/i.test(parts[0])) ? parts[1] : (parts.length === 1 ? parts[0] : null);

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. Malformed authorization header.'
    });
  }

  try {
    const secret = process.env.JWT_SECRET || 'fallback_secret_for_development';
    const decoded = jwt.verify(token, secret);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.',
      error: error.message
    });
  }
};

module.exports = auth;
