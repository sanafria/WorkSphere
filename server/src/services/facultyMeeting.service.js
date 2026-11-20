/**
 * Faculty Meetings & Action Items Service (Member 2 - Phase 3)
 * Handles:
 * 1. Department meeting minutes and agendas browsing
 * 2. Detailed meeting view with associated action items
 * 3. Individual assigned action items retrieval
 * 4. Action item status updates (Pending -> In Progress -> Completed)
 * 5. Strict ownership guardrails (Faculty can only update action items assigned to them)
 */

const db = require('../config/db');
const facultyMockStore = require('./facultyMockStore');
let logAuditEvent;
try {
  logAuditEvent = require('../middleware/auditLogger').logAuditEvent;
} catch (e) {
  logAuditEvent = async () => {};
}

class FacultyMeetingService {
  /**
   * Resolve faculty_id from JWT user
   */
  async resolveFacultyId(user) {
    if (!user) return 'FAC-01';
    const userId = user.id || user.user_id;
    const identifier = user.identifier;

    try {
      const res = await db.query(
        'SELECT faculty_id FROM faculty WHERE user_id = $1 OR faculty_id = $2 LIMIT 1',
        [userId, identifier]
      );
      if (res && res.rows && res.rows.length > 0) {
        return res.rows[0].faculty_id;
      }
    } catch (err) {
      // Fallback
    }

    return facultyMockStore.resolveFacultyId(userId, identifier);
  }

  /**
   * Check action item ownership
   */
  async checkActionItemOwnership(facultyId, actionItemId, role) {
    const isHodOrAdmin = ['hod', 'admin'].includes((role || '').toLowerCase());
    if (isHodOrAdmin) {
      return { allowed: true };
    }

    try {
      const res = await db.query(
        `SELECT ai.action_item_id, ai.responsible_faculty_id, ai.description, ai.status, f.faculty_id, f.name 
         FROM action_items ai
         LEFT JOIN faculty f ON (
           ai.responsible_faculty_id = f.faculty_id OR 
           ai.responsible_faculty_id = f.user_id::text OR 
           LOWER(ai.responsible_faculty_id) = LOWER(f.name)
         )
         WHERE ai.action_item_id = $1`,
        [actionItemId]
      );
      if (res && res.rows && res.rows.length > 0) {
        const item = res.rows[0];
        const match = (
          item.responsible_faculty_id === facultyId ||
          item.faculty_id === facultyId ||
          (item.name && item.name.toLowerCase() === String(facultyId).toLowerCase())
        );
        if (!match) {
          return {
            allowed: false,
            reason: `Access denied: Action item #${actionItemId} is assigned to ${item.responsible_faculty_id}, not ${facultyId}.`
          };
        }
        return { allowed: true, action_item: item };
      }
    } catch (err) {
      // Fallback to in-memory check
    }

    try {
      const ai = facultyMockStore.actionItems.find(a => a.action_item_id === parseInt(actionItemId, 10));
      if (!ai) return { allowed: false, reason: 'Action item not found', notFound: true };
      if (ai.responsible_faculty_id !== facultyId) {
        return {
          allowed: false,
          reason: `Access denied: Action item #${actionItemId} is assigned to ${ai.responsible_faculty_id}, not ${facultyId}.`
        };
      }
      return { allowed: true, action_item: ai };
    } catch (e) {
      return { allowed: false, reason: e.message };
    }
  }

  /**
   * Get departmental meetings
   */
  async getFacultyMeetings(facultyId, role = 'faculty') {
    try {
      const query = `
        SELECT 
          m.meeting_id,
          m.title,
          m.meeting_date,
          m.start_time,
          m.end_time,
          m.venue,
          COALESCE(m.meeting_called_by, 'Dr. J.D. Pujari, HOD-ISE') AS meeting_called_by,
          COALESCE(m.invitees, 'All Teaching Faculty Members, Dept. of Information Science & Engineering') AS invitees,
          COALESCE(m.deliberations, '[]'::jsonb) AS deliberations,
          COALESCE(m.members_present, '[]'::jsonb) AS members_present,
          m.agenda,
          m.minutes,
          m.decisions,
          m.attendees,
          m.created_at,
          COALESCE(COUNT(ai.action_item_id), 0)::int AS action_items_count,
          COALESCE(COUNT(ai.action_item_id), 0)::int AS total_action_items,
          COUNT(CASE WHEN ai.responsible_faculty_id = $1 THEN 1 END)::int AS my_action_items_count
        FROM meetings m
        LEFT JOIN action_items ai ON m.meeting_id = ai.meeting_id
        GROUP BY m.meeting_id, m.title, m.meeting_date, m.start_time, m.end_time, m.venue, m.meeting_called_by, m.invitees, m.deliberations, m.members_present, m.agenda, m.minutes, m.decisions, m.attendees, m.created_at
        ORDER BY m.meeting_date DESC
      `;
      const res = await db.query(query, [facultyId]);
      if (res && res.rows) {
        return res.rows;
      }
    } catch (err) {
      console.warn('[FacultyMeetingService] Live query failed, falling back to mock store:', err.message);
    }

    return facultyMockStore.getFacultyMeetings(facultyId, role);
  }

  /**
   * Get meeting by ID
   */
  async getMeetingById(facultyId, meetingId, role = 'faculty') {
    try {
      const mRes = await db.query(
        'SELECT * FROM meetings WHERE meeting_id = $1',
        [meetingId]
      );
      if (mRes && mRes.rows && mRes.rows.length > 0) {
        const meeting = mRes.rows[0];
        const aiRes = await db.query(
          `SELECT 
             ai.*,
             f.name AS faculty_name,
             t.status AS task_status,
             t.priority AS task_priority
           FROM action_items ai
           LEFT JOIN faculty f ON ai.responsible_faculty_id = f.faculty_id
           LEFT JOIN tasks t ON ai.linked_task_id = t.task_id
           WHERE ai.meeting_id = $1
           ORDER BY ai.action_item_id ASC`,
          [meetingId]
        );
        meeting.action_items = aiRes ? aiRes.rows : [];
        return meeting;
      }
    } catch (err) {
      console.warn('[FacultyMeetingService] Live detail query failed, falling back to mock store:', err.message);
    }

    return facultyMockStore.getMeetingById(facultyId, meetingId, role);
  }

  /**
   * Get faculty action items
   */
  async getFacultyActionItems(facultyId, role = 'faculty') {
    const isHodOrAdmin = ['hod', 'admin'].includes((role || '').toLowerCase());

    try {
      let query = `
        SELECT 
          ai.*,
          m.title AS meeting_title,
          m.meeting_date,
          m.venue,
          f.name AS responsible_faculty_name,
          t.status AS task_status,
          t.priority AS task_priority
        FROM action_items ai
        JOIN meetings m ON ai.meeting_id = m.meeting_id
        LEFT JOIN faculty f ON ai.responsible_faculty_id = f.faculty_id
        LEFT JOIN tasks t ON ai.linked_task_id = t.task_id
        WHERE 1=1
      `;
      const params = [];

      if (!isHodOrAdmin) {
        params.push(facultyId);
        query += ` AND (
          ai.responsible_faculty_id = $${params.length} OR 
          f.faculty_id = $${params.length} OR 
          LOWER(ai.responsible_faculty_id) = LOWER($${params.length})
        )`;
      }

      query += ` ORDER BY ai.deadline ASC`;

      const res = await db.query(query, params);
      if (res && res.rows) {
        return res.rows;
      }
    } catch (err) {
      console.warn('[FacultyMeetingService] Action items live query failed, falling back:', err.message);
    }

    return facultyMockStore.getFacultyActionItems(facultyId, role);
  }

  /**
   * Update action item status
   */
  async updateActionItemStatus(facultyId, actionItemId, status, role = 'faculty', userIdentifier = 'FACULTY') {
    const ownership = await this.checkActionItemOwnership(facultyId, actionItemId, role);
    if (!ownership.allowed) {
      const err = new Error(ownership.reason);
      err.status = ownership.notFound ? 404 : 403;
      throw err;
    }

    // Status normalization
    let normalized = status;
    if (typeof status === 'string') {
      const s = status.trim().toLowerCase();
      if (s === 'pending') normalized = 'Pending';
      else if (s === 'in_progress' || s === 'in progress') normalized = 'In Progress';
      else if (s === 'done' || s === 'completed') normalized = 'Completed';
    }

    try {
      const res = await db.query(
        `UPDATE action_items
         SET status = $1
         WHERE action_item_id = $2
         RETURNING *`,
        [normalized, actionItemId]
      );

      if (res && res.rows && res.rows.length > 0) {
        const updated = res.rows[0];

        // Also update linked task if applicable
        if (updated.linked_task_id && normalized === 'Completed') {
          await db.query(`UPDATE tasks SET status = 'Completed' WHERE task_id = $1`, [updated.linked_task_id]);
        }

        await logAuditEvent(
          userIdentifier,
          'UPDATE_ACTION_ITEM_STATUS',
          `action_items:${actionItemId}`,
          null,
          { action_item_id: actionItemId, new_status: normalized }
        );

        return updated;
      }
    } catch (err) {
      console.warn('[FacultyMeetingService] Status update DB failed, using mock fallback:', err.message);
    }

    return facultyMockStore.updateActionItemStatus(facultyId, actionItemId, normalized, role);
  }
}

module.exports = new FacultyMeetingService();

