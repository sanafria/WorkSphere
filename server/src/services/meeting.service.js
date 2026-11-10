/**
 * Meeting & MoM Management Service (HOD Module)
 * Meetings, minutes of meetings, decisions, and action items with status tracking.
 */

const db = require('../config/db');

let fallbackMeetings = [];
let fallbackActionItems = [];

async function getAllMeetings() {
  try {
    const query = `
      SELECT 
        m.meeting_id,
        m.title,
        m.meeting_date,
        m.start_time,
        m.end_time,
        m.venue,
        COALESCE(m.status, 'Scheduled') AS status,
        m.minutes,
        COALESCE(COUNT(a.item_id), 0)::int AS action_items_count
      FROM meetings m
      LEFT JOIN action_items a ON m.meeting_id = a.meeting_id
      GROUP BY m.meeting_id, m.title, m.meeting_date, m.start_time, m.end_time, m.venue, m.status, m.minutes
      ORDER BY m.meeting_date DESC
    `;
    const res = await db.query(query);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[Meeting Service] Meetings query failed, falling back:', err.message);
  }
  return fallbackMeetings;
}

async function createMeeting(data) {
  const { title, meeting_date, start_time, end_time, venue } = data;
  if (!title || !meeting_date || !venue) {
    throw new Error('Title, meeting_date, and venue are required');
  }

  try {
    const query = `
      INSERT INTO meetings (title, meeting_date, start_time, end_time, venue, status)
      VALUES ($1, $2, $3, $4, $5, 'Scheduled')
      RETURNING *
    `;
    const res = await db.query(query, [title, meeting_date, start_time, end_time, venue]);
    return res.rows[0];
  } catch (err) {
    console.warn('[Meeting Service] DB insert failed, using fallback:', err.message);
    const newMeeting = {
      meeting_id: fallbackMeetings.length + 1,
      title,
      meeting_date,
      start_time,
      end_time,
      venue,
      status: 'Scheduled',
      minutes: null,
      action_items_count: 0
    };
    fallbackMeetings.unshift(newMeeting);
    return newMeeting;
  }
}

async function recordMinutes(meetingId, minutes) {
  try {
    const res = await db.query(
      `UPDATE meetings SET minutes = $1, status = 'Completed' WHERE meeting_id = $2 RETURNING *`,
      [minutes, meetingId]
    );
    if (res.rows.length > 0) return res.rows[0];
  } catch (err) {
    console.warn('[Meeting Service] Record minutes failed:', err.message);
  }

  const meeting = fallbackMeetings.find(m => String(m.meeting_id) === String(meetingId));
  if (meeting) {
    meeting.minutes = minutes;
    meeting.status = 'Completed';
    return meeting;
  }
  return { meeting_id: meetingId, minutes, status: 'Completed' };
}

async function getActionItems(meetingId) {
  try {
    const res = await db.query(
      `SELECT item_id, meeting_id, description, assigned_to, due_date, COALESCE(status, 'Pending') AS status 
       FROM action_items WHERE meeting_id = $1 ORDER BY item_id ASC`,
      [meetingId]
    );
    if (res.rows.length > 0) return res.rows;
  } catch (err) {
    // fallback
  }
  return fallbackActionItems.filter(a => String(a.meeting_id) === String(meetingId));
}

async function addActionItem(meetingId, data) {
  const { description, assigned_to, due_date } = data;
  try {
    const res = await db.query(
      `INSERT INTO action_items (meeting_id, description, assigned_to, due_date, status)
       VALUES ($1, $2, $3, $4, 'Pending')
       RETURNING *`,
      [meetingId, description, assigned_to, due_date]
    );
    return res.rows[0];
  } catch (err) {
    console.warn('[Meeting Service] addActionItem failed, using fallback:', err.message);
    const newItem = {
      item_id: fallbackActionItems.length + 1,
      meeting_id: Number(meetingId),
      description,
      assigned_to,
      due_date,
      status: 'Pending'
    };
    fallbackActionItems.push(newItem);
    return newItem;
  }
}

async function updateActionItemStatus(itemId, status) {
  try {
    const res = await db.query(
      `UPDATE action_items SET status = $1 WHERE item_id = $2 RETURNING *`,
      [status, itemId]
    );
    if (res.rows.length > 0) return res.rows[0];
  } catch (err) {
    console.warn('[Meeting Service] updateActionItemStatus failed:', err.message);
  }

  const item = fallbackActionItems.find(i => String(i.item_id) === String(itemId));
  if (item) {
    item.status = status;
    return item;
  }
  return { item_id: itemId, status };
}

async function deleteMeeting(meetingId) {
  try {
    await db.query('DELETE FROM action_items WHERE meeting_id = $1', [meetingId]);
    await db.query('DELETE FROM meetings WHERE meeting_id = $1', [meetingId]);
  } catch (err) {
    console.warn('[Meeting Service] DB delete meeting error:', err.message);
  }
  const idx = fallbackMeetings.findIndex(m => String(m.meeting_id) === String(meetingId));
  if (idx !== -1) fallbackMeetings.splice(idx, 1);
  return { success: true, meeting_id: meetingId };
}

module.exports = {
  getAllMeetings,
  createMeeting,
  deleteMeeting,
  recordMinutes,
  getActionItems,
  addActionItem,
  updateActionItemStatus
};
