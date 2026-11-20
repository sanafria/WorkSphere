/**
 * Meeting & Minutes of Meeting (MoM) Management Service
 * Supports both HOD Extended Management and Task Conversion Workflow
 */

const db = require('../config/db');
let logAuditEvent;
try {
  logAuditEvent = require('../middleware/auditLogger').logAuditEvent;
} catch (e) {
  logAuditEvent = async () => {};
}

let fallbackMeetings = [];
let fallbackActionItems = [];

const DEFAULT_DEPARTMENT_MEMBERS = [
  { sl_no: 1, faculty_id: 'ISDT15', name: 'Dr. J.D.Pujari', designation: 'Head of Department', status: 'Present', signed: true, sign_date: '2026-11-20' },
  { sl_no: 2, faculty_id: 'ISDT37', name: 'Dr. S.R.Biradar', designation: 'Professor', status: 'Present', signed: true, sign_date: '2026-11-20' },
  { sl_no: 3, faculty_id: 'ISDT09', name: 'Dr. Pushpalatha S. Nikkam', designation: 'Assistant Professor', status: 'Present', signed: true, sign_date: '2026-11-20' },
  { sl_no: 4, faculty_id: 'ISDT24', name: 'Dr. Varsha S. Jadhav', designation: 'Assistant Professor', status: 'Present', signed: true, sign_date: '2026-11-20' },
  { sl_no: 5, faculty_id: 'ISDT28', name: 'Dr. Deepa Kalasad', designation: 'Assistant Professor', status: 'Present', signed: true, sign_date: '2026-11-20' },
  { sl_no: 6, faculty_id: 'ISDT31', name: 'Dr. Anita Dixit', designation: 'Assistant Professor', status: 'Present', signed: true, sign_date: '2026-11-20' },
  { sl_no: 7, faculty_id: 'ISDT32', name: 'Ms. Arati S. Nayak', designation: 'Assistant Professor', status: 'Present', signed: true, sign_date: '2026-11-20' },
  { sl_no: 8, faculty_id: 'ISDT33', name: 'Dr. S.S.Joshi', designation: 'Assistant Professor', status: 'Present', signed: true, sign_date: '2026-11-20' },
  { sl_no: 9, faculty_id: 'ISDT34', name: 'Dr. Rajashekarappa', designation: 'Assistant Professor', status: 'Present', signed: true, sign_date: '2026-11-20' },
  { sl_no: 10, faculty_id: 'ISDT42', name: 'Ms. Pratibha A. Nadiger', designation: 'Assistant Professor', status: 'Present', signed: true, sign_date: '2026-11-20' },
  { sl_no: 11, faculty_id: 'ISDT16', name: 'Mr. Tanweer Ahmed', designation: 'Visiting Faculty', status: 'Present', signed: true, sign_date: '2026-11-20' }
];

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
        m.agenda,
        m.attendees,
        m.decisions,
        COALESCE(m.meeting_called_by, 'Dr. J.D. Pujari, HOD-ISE') AS meeting_called_by,
        COALESCE(m.invitees, 'All Teaching Faculty Members, Dept. of Information Science & Engineering') AS invitees,
        COALESCE(m.deliberations, '[]'::jsonb) AS deliberations,
        COALESCE(m.members_present, '[]'::jsonb) AS members_present,
        u.email AS creator_email,
        COALESCE(COUNT(a.action_item_id), 0)::int AS action_items_count,
        COALESCE(COUNT(a.action_item_id), 0)::int AS total_action_items,
        COUNT(CASE WHEN a.converted_to_task THEN 1 END)::int AS converted_tasks_count
      FROM meetings m
      LEFT JOIN users u ON m.created_by = u.user_id
      LEFT JOIN action_items a ON m.meeting_id = a.meeting_id
      GROUP BY m.meeting_id, m.title, m.meeting_date, m.start_time, m.end_time, m.venue, m.status, m.minutes, m.agenda, m.attendees, m.decisions, m.meeting_called_by, m.invitees, m.deliberations, m.members_present, u.email
      ORDER BY m.meeting_date DESC
    `;
    const res = await db.query(query);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[Meeting Service] Meetings query failed, falling back:', err.message);
  }
  return fallbackMeetings;
}

async function getMeetings() {
  return getAllMeetings();
}

async function getMeetingById(meetingId) {
  try {
    const mRes = await db.query('SELECT * FROM meetings WHERE meeting_id = $1', [meetingId]);
    if (mRes.rows.length === 0) return null;

    const meeting = mRes.rows[0];

    let aiRows = [];
    try {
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
      aiRows = aiRes.rows;
    } catch (_) {
      aiRows = await getActionItems(meetingId);
    }

    meeting.action_items = aiRows;
    return meeting;
  } catch (err) {
    const m = fallbackMeetings.find(item => String(item.meeting_id) === String(meetingId));
    if (m) {
      m.action_items = fallbackActionItems.filter(ai => String(ai.meeting_id) === String(meetingId));
      return m;
    }
    return null;
  }
}

async function createMeeting(data, creatorUserId = null, userIdentifier = 'HOD') {
  const {
    title,
    meeting_date,
    start_time = '15:00:00',
    end_time = '16:30:00',
    venue = 'HOD-ISE OFFICE',
    meeting_called_by = 'Dr. J.D. Pujari, HOD-ISE',
    invitees = 'All Teaching Faculty Members, Dept. of Information Science & Engineering',
    attendees = '',
    agenda = '',
    deliberations = [],
    members_present = null,
    minutes = '',
    decisions = '',
    action_items = []
  } = data;

  if (!title || !meeting_date || !venue) {
    throw new Error('Title, meeting_date, and venue are required');
  }

  let userId = creatorUserId;
  if (!userId) {
    try {
      const uRes = await db.query("SELECT user_id FROM users WHERE LOWER(role) IN ('hod', 'admin') LIMIT 1");
      if (uRes.rows.length > 0) userId = uRes.rows[0].user_id;
    } catch (_) {}
  }

  const finalMembers = (Array.isArray(members_present) && members_present.length > 0)
    ? members_present
    : DEFAULT_DEPARTMENT_MEMBERS;

  const finalDeliberations = Array.isArray(deliberations) ? deliberations : [];

  try {
    const query = `
      INSERT INTO meetings (
        title, meeting_date, start_time, end_time, venue, status,
        meeting_called_by, invitees, attendees, agenda, deliberations, members_present,
        minutes, decisions, created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12::jsonb, $13, $14, $15)
      RETURNING *
    `;
    const res = await db.query(query, [
      title.trim(),
      meeting_date,
      start_time,
      end_time,
      venue.trim(),
      minutes ? 'Completed' : 'Scheduled',
      meeting_called_by.trim(),
      invitees.trim(),
      attendees ? attendees.trim() : null,
      agenda ? agenda.trim() : null,
      JSON.stringify(finalDeliberations),
      JSON.stringify(finalMembers),
      minutes ? minutes.trim() : null,
      decisions ? decisions.trim() : null,
      userId
    ]);
    const meeting = res.rows[0];

    const savedItems = [];
    if (Array.isArray(action_items)) {
      for (const item of action_items) {
        if (!item.description) continue;
        const saved = await addActionItem(meeting.meeting_id, item);
        savedItems.push(saved);
      }
    }
    meeting.action_items = savedItems;

    if (logAuditEvent) {
      await logAuditEvent(
        userIdentifier,
        'CREATE_MEETING',
        `meetings:${meeting.meeting_id}`,
        null,
        { meeting_id: meeting.meeting_id, title, action_items_count: savedItems.length }
      );
    }

    return meeting;
  } catch (err) {
    console.warn('[Meeting Service] DB insert failed, using fallback:', err.message);
    const newMeeting = {
      meeting_id: fallbackMeetings.length + 1,
      title: title.trim(),
      meeting_date,
      start_time,
      end_time,
      venue: venue.trim(),
      meeting_called_by,
      invitees,
      status: minutes ? 'Completed' : 'Scheduled',
      attendees,
      agenda,
      deliberations: finalDeliberations,
      members_present: finalMembers,
      minutes: minutes || null,
      decisions: decisions || null,
      action_items_count: action_items.length
    };
    fallbackMeetings.unshift(newMeeting);
    return newMeeting;
  }
}

async function updateMeetingExcerpts(meetingId, data) {
  const {
    title,
    meeting_date,
    start_time,
    end_time,
    venue,
    meeting_called_by,
    invitees,
    agenda,
    deliberations,
    members_present,
    minutes,
    decisions
  } = data;

  const res = await db.query(
    `UPDATE meetings SET
       title = COALESCE($1, title),
       meeting_date = COALESCE($2, meeting_date),
       start_time = COALESCE($3, start_time),
       end_time = COALESCE($4, end_time),
       venue = COALESCE($5, venue),
       meeting_called_by = COALESCE($6, meeting_called_by),
       invitees = COALESCE($7, invitees),
       agenda = COALESCE($8, agenda),
       deliberations = COALESCE($9::jsonb, deliberations),
       members_present = COALESCE($10::jsonb, members_present),
       minutes = COALESCE($11, minutes),
       decisions = COALESCE($12, decisions),
       status = 'Completed'
     WHERE meeting_id = $13
     RETURNING *`,
    [
      title || null,
      meeting_date || null,
      start_time || null,
      end_time || null,
      venue || null,
      meeting_called_by || null,
      invitees || null,
      agenda || null,
      deliberations ? JSON.stringify(deliberations) : null,
      members_present ? JSON.stringify(members_present) : null,
      minutes || null,
      decisions || null,
      meetingId
    ]
  );
  return res.rows[0];
}

async function signMeetingAttendance(meetingId, user) {
  const meeting = await getMeetingById(meetingId);
  if (!meeting) throw new Error('Meeting not found');

  let members = meeting.members_present;
  if (!Array.isArray(members) || members.length === 0) {
    members = JSON.parse(JSON.stringify(DEFAULT_DEPARTMENT_MEMBERS));
  }

  const userId = user ? (user.user_id || user.id) : null;
  const userIdent = user ? (user.identifier || user.email || '') : '';
  const userName = user ? (user.name || '') : '';

  let userFacultyId = '';
  try {
    const fRes = await db.query(
      `SELECT faculty_id, name FROM faculty WHERE user_id = $1 OR faculty_id = $2 OR email = $3 LIMIT 1`,
      [userId, userIdent, user ? user.email : '']
    );
    if (fRes.rows.length > 0) {
      userFacultyId = fRes.rows[0].faculty_id;
    }
  } catch (e) {}

  const today = new Date().toISOString().split('T')[0];
  let matched = false;

  members = members.map(m => {
    const isMatch = (userFacultyId && m.faculty_id === userFacultyId) ||
                    (userIdent && m.faculty_id === userIdent) ||
                    (userName && m.name && m.name.toLowerCase().includes(userName.toLowerCase()));
    if (isMatch) {
      matched = true;
      return {
        ...m,
        status: 'Present',
        signed: true,
        sign_date: today
      };
    }
    return m;
  });

  if (!matched && userFacultyId) {
    members.push({
      sl_no: members.length + 1,
      faculty_id: userFacultyId,
      name: userName || userIdent,
      status: 'Present',
      signed: true,
      sign_date: today
    });
  }

  const res = await db.query(
    `UPDATE meetings SET members_present = $1::jsonb WHERE meeting_id = $2 RETURNING *`,
    [JSON.stringify(members), meetingId]
  );

  return res.rows[0];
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

async function deleteMeeting(meetingId) {
  try {
    await db.query('DELETE FROM action_items WHERE meeting_id = $1', [meetingId]);
    await db.query('DELETE FROM meetings WHERE meeting_id = $1', [meetingId]);
  } catch (err) {
    console.warn('[Meeting Service] DB delete failed:', err.message);
  }

  const idx = fallbackMeetings.findIndex(m => String(m.meeting_id) === String(meetingId));
  if (idx !== -1) fallbackMeetings.splice(idx, 1);
  return { success: true, meeting_id: meetingId };
}

async function getActionItems(meetingId) {
  try {
    const res = await db.query(
      `SELECT 
         action_item_id,
         action_item_id AS item_id,
         meeting_id,
         description,
         responsible_faculty_id,
         responsible_faculty_id AS assigned_to,
         deadline AS due_date,
         converted_to_task,
         linked_task_id,
         COALESCE(status, 'Pending') AS status 
       FROM action_items WHERE meeting_id = $1 ORDER BY action_item_id ASC`,
      [meetingId]
    );
    if (res.rows.length > 0) return res.rows;
  } catch (err) {
    // fallback
  }
  return fallbackActionItems.filter(a => String(a.meeting_id) === String(meetingId));
}

async function addActionItem(meetingId, data) {
  const {
    description,
    assigned_to,
    responsible_faculty_id,
    due_date,
    deadline
  } = data;

  const faculty = responsible_faculty_id || assigned_to || 'FAC-01';
  const targetDeadline = deadline || due_date || new Date().toISOString().split('T')[0];

  try {
    const res = await db.query(
      `INSERT INTO action_items (meeting_id, description, responsible_faculty_id, deadline, status)
       VALUES ($1, $2, $3, $4, 'Pending')
       RETURNING *`,
      [meetingId, description, faculty, targetDeadline]
    );
    const row = res.rows[0];
    row.item_id = row.action_item_id;
    row.assigned_to = row.responsible_faculty_id;
    row.due_date = row.deadline;

    // Dispatch real-time in-app notification to the assigned faculty member
    try {
      const fRes = await db.query(
        `SELECT u.user_id, f.name 
         FROM faculty f 
         JOIN users u ON f.user_id = u.user_id 
         WHERE f.faculty_id = $1 OR f.user_id::text = $1 OR LOWER(f.name) LIKE $2
         LIMIT 1`,
        [faculty, `%${String(faculty).trim().toLowerCase()}%`]
      );
      if (fRes.rows.length > 0) {
        await db.query(
          `INSERT INTO notifications (user_id, event, message)
           VALUES ($1, 'ACTION_ITEM_ASSIGNED', $2)`,
          [
            fRes.rows[0].user_id,
            `New action item assigned from Department Meeting: "${description}". Deadline: ${targetDeadline}.`
          ]
        );
      }
    } catch (notifErr) {
      console.warn('[Meeting Service] Notification dispatch error:', notifErr.message);
    }

    return row;
  } catch (err) {
    console.warn('[Meeting Service] addActionItem failed, using fallback:', err.message);
    const newItem = {
      action_item_id: fallbackActionItems.length + 1,
      item_id: fallbackActionItems.length + 1,
      meeting_id: Number(meetingId),
      description,
      responsible_faculty_id: faculty,
      assigned_to: faculty,
      deadline: targetDeadline,
      due_date: targetDeadline,
      status: 'Pending',
      converted_to_task: false
    };
    fallbackActionItems.push(newItem);
    return newItem;
  }
}

async function updateActionItemStatus(itemId, status) {
  try {
    const res = await db.query(
      `UPDATE action_items SET status = $1 WHERE action_item_id = $2 RETURNING *`,
      [status, itemId]
    );
    if (res.rows.length > 0) return res.rows[0];
  } catch (err) {
    console.warn('[Meeting Service] updateActionItemStatus failed:', err.message);
  }

  const item = fallbackActionItems.find(i => String(i.item_id || i.action_item_id) === String(itemId));
  if (item) {
    item.status = status;
    return item;
  }
  return { item_id: itemId, status };
}

async function convertActionItemToTask(actionItemId, userIdentifier = 'HOD') {
  let taskService;
  try {
    taskService = require('./task.service');
  } catch (e) {
    taskService = null;
  }

  const aiRes = await db.query(
    `SELECT ai.*, m.title AS meeting_title 
     FROM action_items ai
     JOIN meetings m ON ai.meeting_id = m.meeting_id
     WHERE ai.action_item_id = $1`,
    [actionItemId]
  );

  if (aiRes.rows.length === 0) {
    throw new Error('Action item not found');
  }

  const ai = aiRes.rows[0];

  if (ai.converted_to_task) {
    throw new Error(`Action item already converted to Task #${ai.linked_task_id}`);
  }

  const taskData = {
    title: `[MoM Item] ${ai.description.substring(0, 60)}...`,
    description: `Action item originated from meeting "${ai.meeting_title}":\n\n${ai.description}`,
    assigned_faculty_id: ai.responsible_faculty_id,
    priority: 'Medium',
    deadline: ai.deadline,
    action_item_id: ai.action_item_id
  };

  let task = { task_id: 999 };
  if (taskService && typeof taskService.createTask === 'function') {
    task = await taskService.createTask(taskData, null, userIdentifier);
  }

  await db.query(
    `UPDATE action_items 
     SET converted_to_task = TRUE, linked_task_id = $1 
     WHERE action_item_id = $2`,
    [task.task_id, actionItemId]
  );

  if (logAuditEvent) {
    await logAuditEvent(
      userIdentifier,
      'CONVERT_ACTION_ITEM_TO_TASK',
      `action_items:${actionItemId}`,
      { converted_to_task: false },
      { converted_to_task: true, task_id: task.task_id }
    );
  }

  return {
    success: true,
    message: `Action item successfully converted to Departmental Task #${task.task_id}`,
    task
  };
}

const service = {
  getAllMeetings,
  getMeetings,
  getMeetingById,
  createMeeting,
  updateMeetingExcerpts,
  signMeetingAttendance,
  deleteMeeting,
  recordMinutes,
  getActionItems,
  addActionItem,
  updateActionItemStatus,
  convertActionItemToTask,
  DEFAULT_DEPARTMENT_MEMBERS
};

module.exports = service;
