/**
 * HOD Task Management Service
 * Department task allocation, tracking, submissions, and status updates.
 */

const db = require('../config/db');

let fallbackTasks = [];
const fallbackSubmissions = [];

async function getAllTasks(options = {}) {
  const { status, priority, search } = options;
  try {
    let query = `
      SELECT 
        t.task_id,
        t.title,
        t.description,
        COALESCE(f.name, u.name, 'Faculty') AS assigned_to,
        t.assigned_faculty_id,
        COALESCE(t.priority, 'Medium') AS priority,
        t.status,
        t.deadline,
        t.created_at
      FROM tasks t
      LEFT JOIN faculty f ON t.assigned_faculty_id = f.faculty_id
      LEFT JOIN users u ON t.assigned_to = u.user_id
      WHERE 1=1
    `;
    const params = [];
    if (status) {
      params.push(status);
      query += ` AND t.status = $${params.length}`;
    }
    if (priority) {
      params.push(priority);
      query += ` AND t.priority = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (t.title ILIKE $${params.length} OR f.name ILIKE $${params.length} OR u.name ILIKE $${params.length})`;
    }
    query += ` ORDER BY t.deadline ASC`;

    const res = await db.query(query, params);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[HOD Task Service] Tasks query failed, falling back:', err.message);
  }

  let filtered = [...fallbackTasks];
  if (status) filtered = filtered.filter(t => t.status.toLowerCase() === status.toLowerCase());
  if (priority) filtered = filtered.filter(t => t.priority.toLowerCase() === priority.toLowerCase());
  if (search) filtered = filtered.filter(t => t.title.toLowerCase().includes(search.toLowerCase()) || (t.assigned_to && t.assigned_to.toLowerCase().includes(search.toLowerCase())));
  return filtered;
}

async function createTask(data, creatorUserId = null) {
  const { title, description, assigned_faculty_id, priority = 'Medium', deadline } = data;
  const targetFaculty = assigned_faculty_id || data.assigned_to;
  if (!title || !targetFaculty || !deadline) {
    throw new Error('Title, Assignee (faculty member), and deadline are required');
  }

  // Look up faculty record and associated user_id
  let facultyRecord = null;
  try {
    const fRes = await db.query(
      `SELECT f.faculty_id, f.name, f.user_id, u.email 
       FROM faculty f 
       JOIN users u ON f.user_id = u.user_id 
       WHERE f.faculty_id = $1 OR f.user_id::text = $1 OR LOWER(f.name) LIKE $2
       LIMIT 1`,
      [targetFaculty, `%${String(targetFaculty).trim().toLowerCase()}%`]
    );
    if (fRes.rows.length > 0) {
      facultyRecord = fRes.rows[0];
    }
  } catch (e) {
    console.warn('[HOD Task Service] Faculty lookup warning:', e.message);
  }

  const assignedFacId = facultyRecord ? facultyRecord.faculty_id : targetFaculty;
  const assignedUserId = facultyRecord ? facultyRecord.user_id : null;
  const facultyName = facultyRecord ? facultyRecord.name : (data.assigned_to || targetFaculty);

  try {
    const query = `
      INSERT INTO tasks (title, description, assigned_faculty_id, assigned_to, priority, status, deadline, created_by, created_at)
      VALUES ($1, $2, $3, $4, $5, 'Assigned', $6, $7, NOW())
      RETURNING *
    `;
    const res = await db.query(query, [
      title.trim(),
      description ? description.trim() : null,
      assignedFacId,
      assignedUserId,
      priority,
      deadline,
      creatorUserId
    ]);
    const createdTask = res.rows[0];

    // Deliver notification to the assigned faculty member's user_id
    if (assignedUserId) {
      try {
        await db.query(
          `INSERT INTO notifications (user_id, event, message)
           VALUES ($1, 'TASK_ASSIGNED', $2)`,
          [
            assignedUserId,
            `New departmental task assigned by HOD: "${title.trim()}". Priority: ${priority}. Deadline: ${deadline}.`
          ]
        );
      } catch (notifErr) {
        console.warn('[HOD Task Service] Notification dispatch error:', notifErr.message);
      }
    }

    createdTask.assigned_to = facultyName;
    return createdTask;
  } catch (err) {
    console.warn('[HOD Task Service] DB insert failed, using fallback:', err.message);
    const newTask = {
      task_id: fallbackTasks.length + 1,
      title,
      description,
      assigned_to: facultyName,
      assigned_faculty_id: assignedFacId,
      assigned_role: 'faculty',
      priority,
      status: 'Assigned',
      deadline,
      created_at: new Date().toISOString(),
      submission_count: 0
    };
    fallbackTasks.push(newTask);
    return newTask;
  }
}

async function updateTask(taskId, data) {
  const { title, description, assigned_to, priority, status, deadline } = data;
  try {
    const query = `
      UPDATE tasks
      SET title = COALESCE($1, title),
          description = COALESCE($2, description),
          assigned_to = COALESCE($3, assigned_to),
          priority = COALESCE($4, priority),
          status = COALESCE($5, status),
          deadline = COALESCE($6, deadline)
      WHERE task_id = $7
      RETURNING *
    `;
    const res = await db.query(query, [title, description, assigned_to, priority, status, deadline, taskId]);
    if (res.rows.length > 0) return res.rows[0];
  } catch (err) {
    console.warn('[HOD Task Service] DB update failed, using fallback:', err.message);
  }

  const idx = fallbackTasks.findIndex(t => String(t.task_id) === String(taskId));
  if (idx !== -1) {
    Object.assign(fallbackTasks[idx], data);
    return fallbackTasks[idx];
  }
  return { task_id: taskId, ...data };
}

async function deleteTask(taskId) {
  try {
    await db.query(`DELETE FROM tasks WHERE task_id = $1`, [taskId]);
  } catch (err) {
    console.warn('[HOD Task Service] DB delete failed:', err.message);
  }
  fallbackTasks = fallbackTasks.filter(t => String(t.task_id) !== String(taskId));
  return { success: true, message: 'Task deleted successfully' };
}

async function getTaskSubmissions(taskId) {
  try {
    const res = await db.query(`SELECT * FROM task_submissions WHERE task_id = $1 ORDER BY submitted_at DESC`, [taskId]);
    if (res.rows.length > 0) return res.rows;
  } catch (err) {
    // fallback
  }
  return fallbackSubmissions.filter(s => String(s.task_id) === String(taskId));
}

module.exports = {
  getAllTasks,
  createTask,
  updateTask,
  deleteTask,
  getTaskSubmissions
};
