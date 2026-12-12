/**
 * Announcement Management Service
 * Supports both HOD Extended Management and Targeted Notifications
 */

const db = require('../config/db');
let logAuditEvent;
try {
  logAuditEvent = require('../middleware/auditLogger').logAuditEvent;
} catch (e) {
  logAuditEvent = async () => { };
}

let fallbackAnnouncements = [];

// Ensure attachments column exists in announcements table if DB is online
(async () => {
  try {
    await db.query("ALTER TABLE announcements ADD COLUMN IF NOT EXISTS attachments JSONB DEFAULT '[]'::jsonb");
  } catch (_) { }
})();

async function getAllAnnouncements(target = '') {
  try {
    let query = `
      SELECT 
        a.announcement_id,
        a.title,
        a.message,
        a.target_audience,
        COALESCE(a.status, 'Active') AS status,
        COALESCE(a.attachments, '[]'::jsonb) AS attachments,
        a.published_at,
        a.published_at AS created_at,
        COALESCE(u.name, 'Department of ISE') AS published_by_name,
        u.email AS published_by_email
      FROM announcements a
      LEFT JOIN users u ON a.published_by = u.user_id
      WHERE 1=1
    `;
    const params = [];
    if (target && target.toUpperCase() !== 'ALL') {
      const cleanTarget = target.toLowerCase().trim();
      if (cleanTarget.includes('fac')) {
        query += ` AND (LOWER(a.target_audience) = 'all' OR LOWER(a.target_audience) LIKE '%fac%')`;
      } else if (cleanTarget.includes('stud')) {
        query += ` AND (LOWER(a.target_audience) = 'all' OR LOWER(a.target_audience) LIKE '%stud%' OR LOWER(a.target_audience) LIKE '%sem%')`;
      } else if (cleanTarget.startsWith('sem')) {
        params.push(`%${cleanTarget}%`);
        query += ` AND (LOWER(a.target_audience) = 'all' OR LOWER(a.target_audience) LIKE '%stud%' OR LOWER(a.target_audience) LIKE $${params.length})`;
      } else {
        params.push(`%${cleanTarget}%`);
        query += ` AND (LOWER(a.target_audience) = 'all' OR LOWER(a.target_audience) LIKE $${params.length})`;
      }
    }
    query += ` ORDER BY a.published_at DESC`;

    const res = await db.query(query, params);
    if (res && res.rows) return res.rows;
  } catch (err) {
    // If column attachments failed, attempt simpler query
    try {
      let queryNoAtt = `
        SELECT 
          a.announcement_id,
          a.title,
          a.message,
          a.target_audience,
          COALESCE(a.status, 'Active') AS status,
          '[]'::jsonb AS attachments,
          a.published_at,
          a.published_at AS created_at,
          COALESCE(u.name, 'Department of ISE') AS published_by_name,
          u.email AS published_by_email
        FROM announcements a
        LEFT JOIN users u ON a.published_by = u.user_id
        WHERE 1=1
        ORDER BY a.published_at DESC
      `;
      const resFallback = await db.query(queryNoAtt);
      if (resFallback && resFallback.rows) return resFallback.rows;
    } catch (_) { }
    console.warn('[Announcement Service] Live query failed, falling back:', err.message);
  }

  if (target && target.toUpperCase() !== 'ALL') {
    const cleanTarget = target.toLowerCase().trim();
    return fallbackAnnouncements.filter(a => {
      const aud = (a.target_audience || '').toLowerCase();
      if (aud === 'all') return true;
      if (cleanTarget.includes('fac') && aud.includes('fac')) return true;
      if (cleanTarget.includes('stud') && (aud.includes('stud') || aud.includes('sem'))) return true;
      return aud.includes(cleanTarget);
    });
  }
  return fallbackAnnouncements;
}

async function getAnnouncements(filters = {}) {
  const { audience } = filters;
  return getAllAnnouncements(audience);
}

async function createAnnouncement(data, publisherUserId = null, userIdentifier = 'HOD') {
  const { title, message, target_audience = 'All', attachments = [] } = data;
  if (!title || !message) {
    throw new Error('Title and message are required');
  }

  const userId = publisherUserId || data.published_by || 2;
  const parsedAttachments = Array.isArray(attachments)
    ? attachments
    : (typeof attachments === 'string' ? (JSON.parse(attachments || '[]')) : []);

  try {
    let created;
    try {
      const query = `
        INSERT INTO announcements (title, message, target_audience, status, published_by, attachments, published_at, created_at)
        VALUES ($1, $2, $3, 'Active', $4, $5, NOW(), NOW())
        RETURNING *
      `;
      const res = await db.query(query, [title.trim(), message.trim(), target_audience.trim(), userId, JSON.stringify(parsedAttachments)]);
      created = res.rows[0];
    } catch (insertErr) {
      // If table lacks attachments column, add it and retry
      try {
        await db.query("ALTER TABLE announcements ADD COLUMN IF NOT EXISTS attachments JSONB DEFAULT '[]'::jsonb");
        const res = await db.query(
          `INSERT INTO announcements (title, message, target_audience, status, published_by, attachments, published_at, created_at)
           VALUES ($1, $2, $3, 'Active', $4, $5, NOW(), NOW())
           RETURNING *`,
          [title.trim(), message.trim(), target_audience.trim(), userId, JSON.stringify(parsedAttachments)]
        );
        created = res.rows[0];
      } catch (retryErr) {
        // Fallback to insertion without attachments column
        const query = `
          INSERT INTO announcements (title, message, target_audience, status, published_by, published_at, created_at)
          VALUES ($1, $2, $3, 'Active', $4, NOW(), NOW())
          RETURNING *
        `;
        const res = await db.query(query, [title.trim(), message.trim(), target_audience.trim(), userId]);
        created = { ...res.rows[0], attachments: parsedAttachments };
      }
    }

    // Trigger notifications if targeted
    try {
      let userQuery = 'SELECT user_id FROM users WHERE is_active = TRUE';
      const params = [];

      const audLower = String(target_audience || 'All').toLowerCase().trim();
      if (audLower.includes('fac')) {
        userQuery += ` AND LOWER(role) IN ('faculty', 'hod')`;
      } else if (audLower.includes('stud')) {
        userQuery += ` AND LOWER(role) = 'student'`;
      } else if (audLower.startsWith('sem')) {
        const semNum = parseInt(target_audience.replace(/\D/g, ''), 10);
        if (semNum) {
          userQuery = `SELECT u.user_id FROM users u JOIN students st ON u.user_id = st.user_id WHERE st.semester = $1`;
          params.push(semNum);
        }
      }

      const recipientUsers = await db.query(userQuery, params);
      for (const u of recipientUsers.rows) {
        await db.query(
          `INSERT INTO notifications (user_id, event, message)
           VALUES ($1, 'ANNOUNCEMENT', $2)`,
          [u.user_id, `Announcement: ${title}`]
        );
      }
    } catch (notifErr) {
      // Non-blocking notification delivery
    }

    if (logAuditEvent) {
      await logAuditEvent(
        userIdentifier,
        'PUBLISH_ANNOUNCEMENT',
        `announcements:${created.announcement_id}`,
        null,
        created
      );
    }

    return created;
  } catch (err) {
    console.warn('[Announcement Service] DB insert failed, using fallback:', err.message);
    const newAnn = {
      announcement_id: fallbackAnnouncements.length + 1,
      title: title.trim(),
      message: message.trim(),
      target_audience: target_audience.trim(),
      status: 'Active',
      attachments: parsedAttachments,
      published_at: new Date().toISOString(),
      created_at: new Date().toISOString()
    };
    fallbackAnnouncements.unshift(newAnn);
    return newAnn;
  }
}

async function updateAnnouncement(announcementId, data) {
  const { title, message, target_audience } = data;
  try {
    const query = `
      UPDATE announcements
      SET title = COALESCE($1, title),
          message = COALESCE($2, message),
          target_audience = COALESCE($3, target_audience)
      WHERE announcement_id = $4
      RETURNING *
    `;
    const res = await db.query(query, [title, message, target_audience, announcementId]);
    if (res.rows.length > 0) return res.rows[0];
  } catch (err) {
    console.warn('[Announcement Service] DB update failed, using fallback:', err.message);
  }

  const idx = fallbackAnnouncements.findIndex(a => String(a.announcement_id) === String(announcementId));
  if (idx !== -1) {
    Object.assign(fallbackAnnouncements[idx], data);
    return fallbackAnnouncements[idx];
  }
  return { announcement_id: announcementId, ...data };
}

async function toggleAnnouncementStatus(announcementId, status) {
  try {
    const res = await db.query(
      `UPDATE announcements SET status = $1 WHERE announcement_id = $2 RETURNING *`,
      [status, announcementId]
    );
    if (res.rows.length > 0) return res.rows[0];
  } catch (err) {
    console.warn('[Announcement Service] Status toggle failed:', err.message);
  }

  const ann = fallbackAnnouncements.find(a => String(a.announcement_id) === String(announcementId));
  if (ann) {
    ann.status = status;
    return ann;
  }
  return { announcement_id: announcementId, status };
}

async function deleteAnnouncement(announcementId) {
  try {
    await db.query('DELETE FROM announcements WHERE announcement_id = $1', [announcementId]);
  } catch (err) {
    console.warn('[Announcement Service] Delete failed in DB:', err.message);
  }

  const idx = fallbackAnnouncements.findIndex(a => String(a.announcement_id) === String(announcementId));
  if (idx !== -1) {
    fallbackAnnouncements.splice(idx, 1);
  }
  return { success: true, announcement_id: announcementId };
}

const service = {
  getAllAnnouncements,
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  toggleAnnouncementStatus,
  deleteAnnouncement
};

module.exports = service;
