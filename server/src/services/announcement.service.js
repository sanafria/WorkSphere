/**
 * Announcement Management Service (HOD Module)
 * Create, update, publish, and toggle status of departmental announcements.
 */

const db = require('../config/db');

let fallbackAnnouncements = [];

async function getAllAnnouncements(target = '') {
  try {
    let query = `
      SELECT 
        announcement_id,
        title,
        message,
        target_audience,
        COALESCE(status, 'Active') AS status,
        published_at,
        created_at
      FROM announcements
      WHERE 1=1
    `;
    const params = [];
    if (target) {
      params.push(target);
      query += ` AND target_audience = $${params.length}`;
    }
    query += ` ORDER BY published_at DESC`;

    const res = await db.query(query, params);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[Announcement Service] Live query failed, falling back:', err.message);
  }

  if (target) return fallbackAnnouncements.filter(a => a.target_audience.toLowerCase() === target.toLowerCase());
  return fallbackAnnouncements;
}

async function createAnnouncement(data) {
  const { title, message, target_audience = 'All' } = data;
  if (!title || !message) {
    throw new Error('Title and message are required');
  }

  try {
    const query = `
      INSERT INTO announcements (title, message, target_audience, status, published_at, created_at)
      VALUES ($1, $2, $3, 'Active', NOW(), NOW())
      RETURNING *
    `;
    const res = await db.query(query, [title, message, target_audience]);
    return res.rows[0];
  } catch (err) {
    console.warn('[Announcement Service] DB insert failed, using fallback:', err.message);
    const newAnn = {
      announcement_id: fallbackAnnouncements.length + 1,
      title,
      message,
      target_audience,
      status: 'Active',
      published_at: new Date().toISOString().split('T')[0],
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

module.exports = {
  getAllAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  toggleAnnouncementStatus,
  deleteAnnouncement
};
