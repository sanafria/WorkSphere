/**
 * Audit Trail Service (Person 3 - Phase 6)
 * Queries append-only immutable audit_log table with offline fallback.
 */

const db = require('../config/db');

const fallbackAuditLogs = [
  {
    audit_id: 1,
    user_identifier: 'admin',
    action: 'SYSTEM_BOOT',
    affected_record: 'system:config',
    previous_value: null,
    new_value: JSON.stringify({ status: 'Initialized in demo mode' }),
    timestamp: new Date().toISOString()
  }
];

class AuditService {
  /**
   * Get audit logs with multi-field filtering
   */
  async getLogs(filters = {}) {
    const { actor, action, search, limit = 100 } = filters;
    try {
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
    } catch (err) {
      console.warn('[AuditService] Live query failed, using fallback logs:', err.message || err.code);
      let logs = [...fallbackAuditLogs];
      if (actor) {
        logs = logs.filter(l => l.user_identifier.toLowerCase().includes(actor.toLowerCase()));
      }
      if (action && action !== 'ALL') {
        logs = logs.filter(l => l.action === action);
      }
      if (search) {
        logs = logs.filter(l => 
          (l.affected_record && l.affected_record.toLowerCase().includes(search.toLowerCase())) ||
          l.user_identifier.toLowerCase().includes(search.toLowerCase())
        );
      }
      return logs.slice(0, parseInt(limit, 10));
    }
  }
}

module.exports = new AuditService();


