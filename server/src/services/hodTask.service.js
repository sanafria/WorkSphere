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
        task_id,
        title,
        description,
        assigned_to,
        COALESCE(assigned_role, 'faculty') AS assigned_role,
        COALESCE(priority, 'Medium') AS priority,
        status,
        deadline,
        created_at
      FROM tasks
      WHERE 1=1
    `;
    const params = [];
    if (status) {
      params.push(status);
      query += ` AND status = $${params.length}`;
    }
    if (priority) {
      params.push(priority);
      query += ` AND priority = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (title ILIKE $${params.length} OR assigned_to ILIKE $${params.length})`;
    }
    query += ` ORDER BY deadline ASC`;

    const res = await db.query(query, params);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[HOD Task Service] Tasks query failed, falling back:', err.message);
  }

  let filtered = [...fallbackTasks];
  if (status) filtered = filtered.filter(t => t.status.toLowerCase() === status.toLowerCase());
  if (priority) filtered = filtered.filter(t => t.priority.toLowerCase() === priority.toLowerCase());
  if (search) filtered = filtered.filter(t => t.title.toLowerCase().includes(search.toLowerCase()) || t.assigned_to.toLowerCase().includes(search.toLowerCase()));
  return filtered;
}

async function createTask(data) {
  const { title, description, assigned_to, assigned_role = 'faculty', priority = 'Medium', deadline } = data;
  if (!title || !assigned_to || !deadline) {
    throw new Error('Title, assigned_to, and deadline are required');
  }

  try {
    const query = `
      INSERT INTO tasks (title, description, assigned_to, assigned_role, priority, status, deadline, created_at)
      VALUES ($1, $2, $3, $4, $5, 'Assigned', $6, NOW())
      RETURNING *
    `;
    const res = await db.query(query, [title, description, assigned_to, assigned_role, priority, deadline]);
    return res.rows[0];
  } catch (err) {
    console.warn('[HOD Task Service] DB insert failed, using fallback:', err.message);
    const newTask = {
      task_id: fallbackTasks.length + 1,
      title,
      description,
      assigned_to,
      assigned_role,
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
