/**
 * Audit Logger Middleware & Utility (Person 3 - Phase 2)
 * Captures actor, action, target entity, old state, new state.
 * Inserts into append-only audit_log table.
 * JSON sanitization prevents password_hash and sensitive credential leaks.
 */

const db = require('../config/db');

// Keys to strip from audit JSON to prevent credential leaks
const SENSITIVE_KEYS = ['password_hash', 'password', 'token', 'jwt', 'secret', 'credential'];

/**
 * Recursively sanitize an object by removing sensitive keys
 * @param {any} obj
 * @returns {any}
 */
function sanitize(obj) {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(sanitize);

  const cleaned = {};
  for (const [key, value] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.some(sk => key.toLowerCase().includes(sk))) {
      cleaned[key] = '[REDACTED]';
    } else {
      cleaned[key] = sanitize(value);
    }
  }
  return cleaned;
}

/**
 * Log an audit event to the audit_log table
 * @param {string} userIdentifier - Actor's identifier (e.g., 'HOD-ISE', 'FAC-01')
 * @param {string} action - Action performed (e.g., 'CREATE_SUBJECT', 'UPDATE_CONFIG')
 * @param {string} affectedRecord - Target entity (e.g., 'subjects:5', 'config:min_attendance_percentage')
 * @param {object|null} previousValue - State before change (null for CREATE)
 * @param {object|null} newValue - State after change (null for DELETE)
 * @returns {Promise<void>}
 */
async function logAuditEvent(userIdentifier, action, affectedRecord, previousValue = null, newValue = null) {
  try {
    const sanitizedPrev = previousValue ? sanitize(previousValue) : null;
    const sanitizedNew = newValue ? sanitize(newValue) : null;

    await db.query(
      `INSERT INTO audit_log (user_identifier, action, affected_record, previous_value, new_value)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        userIdentifier || 'SYSTEM',
        action,
        affectedRecord,
        sanitizedPrev ? JSON.stringify(sanitizedPrev) : null,
        sanitizedNew ? JSON.stringify(sanitizedNew) : null
      ]
    );
  } catch (err) {
    console.error('[AuditLogger] Failed to write audit log:', err.message);
    // Audit logging failure should NOT break the main operation
  }
}

/**
 * Express middleware that auto-logs write operations (POST, PUT, PATCH, DELETE)
 * Attach after auth middleware so req.user is available
 */
function auditMiddleware(req, res, next) {
  // Only log write operations
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const originalSend = res.json.bind(res);

  res.json = function (body) {
    // Only audit successful responses
    if (res.statusCode >= 200 && res.statusCode < 300 && body && body.success !== false) {
      const userIdentifier = (req.user && (req.user.identifier || req.user.email)) || 'ANONYMOUS';
      const action = `${req.method}_${req.baseUrl}${req.route ? req.route.path : req.path}`.toUpperCase().replace(/\//g, '_').replace(/:/g, '');
      const affectedRecord = `${req.baseUrl}${req.path}`;

      // Fire and forget — don't await
      logAuditEvent(userIdentifier, action, affectedRecord, null, sanitize(body.data || body)).catch(() => {});
    }

    return originalSend(body);
  };

  next();
}

module.exports = {
  logAuditEvent,
  auditMiddleware,
  sanitize
};
