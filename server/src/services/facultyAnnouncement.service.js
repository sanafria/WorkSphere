/**
 * Faculty Announcements Service (Member 2 - Phase 3)
 * Handles:
 * 1. Broadcast department circulars and announcements feed
 * 2. High-priority and pinned notices ordering
 * 3. Search and audience targeting filtering
 */

const db = require('../config/db');
const facultyMockStore = require('./facultyMockStore');

class FacultyAnnouncementService {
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
   * Get faculty announcements
   */
  async getFacultyAnnouncements(facultyId, filters = {}, role = 'faculty') {
    try {
      let query = `
        SELECT 
          a.announcement_id,
          a.title,
          a.message,
          a.target_audience,
          COALESCE(a.status, 'Active') AS status,
          a.published_at,
          COALESCE(a.created_at, a.published_at) AS created_at,
          COALESCE(u.name, 'Department of ISE') AS published_by_name,
          u.email AS published_by_email,
          (LOWER(a.target_audience) = 'faculty' OR a.title ILIKE '%Urgent%' OR a.title ILIKE '%Important%' OR a.title ILIKE '%Directive%') AS is_pinned
        FROM announcements a
        LEFT JOIN users u ON a.published_by = u.user_id
        WHERE (LOWER(a.target_audience) IN ('all', 'faculty') OR a.target_audience ILIKE '%faculty%')
          AND COALESCE(a.status, 'Active') = 'Active'
      `;
      const params = [];

      if (filters.search) {
        params.push(`%${filters.search.trim()}%`);
        query += ` AND (a.title ILIKE $${params.length} OR a.message ILIKE $${params.length})`;
      }

      query += ` ORDER BY is_pinned DESC, a.published_at DESC`;

      const res = await db.query(query, params);
      if (res && res.rows) {
        return res.rows;
      }
    } catch (err) {
      console.warn('[FacultyAnnouncementService] Live query failed, falling back to mock store:', err.message);
    }

    return facultyMockStore.getFacultyAnnouncements(facultyId, filters, role);
  }
}

module.exports = new FacultyAnnouncementService();

