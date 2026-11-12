/**
 * Audit Trail Service (Person 3 - Phase 6)
 * Queries append-only immutable audit_log table
 */

const db = require('../config/db');

class AuditService {
  /**
   * Get audit logs with multi-field filtering
   */
  async getLogs(filters = {}) {
    const { actor, action, search, limit = 100 } = filters;
    let query = `SELECT * FROM audit_log WHERE 1=1`;
    const params = [];

    if (actor) {
      params.push(`%${actor.trim()}%`);
      query += ` AND user_identifier ILIKE $${params.length}`;
    }

    if (action && action !== 'ALL') {
      params.push(action);
      query += ` AND action = $${params.length}`;
    }

    if (search) {
      params.push(`%${search.trim()}%`);
      query += ` AND (affected_record ILIKE $${params.length} OR user_identifier ILIKE $${params.length})`;
    }

    query += ` ORDER BY timestamp DESC LIMIT $${params.length + 1}`;
    params.push(parseInt(limit, 10));

    const res = await db.query(query, params);
    return res.rows;
  }
}

module.exports = new AuditService();

