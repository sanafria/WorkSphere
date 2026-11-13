/**
 * Departmental Task State Machine Service (Person 3 - Phase 5)
 * Implements strict 6-state progression engine:
 * Assigned -> In Progress -> Submitted -> Under Review -> (Correction Required -> Submitted) -> Approved -> Completed
 * Enforces valid state transitions and generates real-time notifications.
 */

const db = require('../config/db');
const { logAuditEvent } = require('../middleware/auditLogger');

// Valid state machine transitions
const ALLOWED_TRANSITIONS = {
  'Assigned': ['In Progress'],
  'In Progress': ['Submitted'],
  'Submitted': ['Under Review'],
  'Under Review': ['Correction Required', 'Approved'],
  'Correction Required': ['Submitted'],
  'Approved': ['Completed'],
  'Completed': [] // Terminal state
};

class TaskService {
  /**
   * Create a new task (HOD only)
   */
  async createTask(data, creatorUserId = null, creatorIdentifier = 'HOD') {
    const { title, description, assigned_faculty_id, priority, deadline, action_item_id } = data;

    if (!title || !assigned_faculty_id || !priority || !deadline) {
      throw new Error('Title, assigned faculty, priority, and deadline are required');
    }

    if (!['High', 'Medium', 'Low'].includes(priority)) {
      throw new Error('Priority must be High, Medium, or Low');
    }

    // Verify faculty exists
    const fac = await db.query('SELECT faculty_id, name, user_id FROM faculty WHERE faculty_id = $1', [assigned_faculty_id]);
    if (fac.rows.length === 0) {
      throw new Error(`Faculty ${assigned_faculty_id} not found`);
    }

    const res = await db.query(
      `INSERT INTO tasks (title, description, assigned_faculty_id, priority, deadline, status, action_item_id)
       VALUES ($1, $2, $3, $4, $5, 'Assigned', $6)
       RETURNING *`,
      [title.trim(), description ? description.trim() : null, assigned_faculty_id, priority, deadline, action_item_id || null]
    );

    const created = res.rows[0];

    // Notify assigned faculty
    await db.query(
      `INSERT INTO notifications (user_id, event, message)
       VALUES ($1, 'TASK_ASSIGNED', $2)`,
      [
        fac.rows[0].user_id,
        `New departmental task assigned: "${title}". Priority: ${priority}. Deadline: ${deadline}.`
      ]
    );

    await logAuditEvent(
      creatorIdentifier,
      'CREATE_TASK',
      `tasks:${created.task_id}`,
      null,
      created
    );

    return created;
  }

  /**
   * Get all tasks (HOD view or Faculty view)
   */
  async getTasks(filters = {}) {
    const { facultyId, status, priority, search } = filters;
    try {
      let query = `
        SELECT 
          t.*,
          f.name AS faculty_name,
          f.email AS faculty_email,
          (CURRENT_DATE > t.deadline AND t.status != 'Completed') AS is_overdue,
          sub.submission_id,
          sub.remarks AS latest_remarks,
          sub.attachment_path,
          sub.reviewer_comment,
          sub.decision,
          sub.submitted_at
        FROM tasks t
        JOIN faculty f ON t.assigned_faculty_id = f.faculty_id
        LEFT JOIN LATERAL (
          SELECT * FROM task_submissions 
          WHERE task_id = t.task_id 
          ORDER BY submitted_at DESC LIMIT 1
        ) sub ON true
        WHERE 1=1
      `;
      const params = [];

      if (facultyId) {
        params.push(facultyId);
        query += ` AND t.assigned_faculty_id = $${params.length}`;
      }

      if (status && status !== 'ALL') {
        params.push(status);
        query += ` AND t.status = $${params.length}`;
      }

      if (priority && priority !== 'ALL') {
        params.push(priority);
        query += ` AND t.priority = $${params.length}`;
      }

      if (search) {
        params.push(`%${search.trim()}%`);
        query += ` AND (t.title ILIKE $${params.length} OR f.name ILIKE $${params.length})`;
      }

      query += ` ORDER BY t.deadline ASC, t.created_at DESC`;

      const res = await db.query(query, params);
      return res.rows;
    } catch (err) {
      console.warn('[TaskService] Live query failed, falling back to mock tasks:', err.message || err.code);
      const hodTaskService = require('./hodTask.service');
      return await hodTaskService.getAllTasks({ status, priority, search });
    }
  }

  /**
   * Get task details with full submission history
   */
  async getTaskById(taskId) {
    const taskRes = await db.query(
      `SELECT t.*, f.name AS faculty_name, f.email AS faculty_email,
              (CURRENT_DATE > t.deadline AND t.status != 'Completed') AS is_overdue
       FROM tasks t
       JOIN faculty f ON t.assigned_faculty_id = f.faculty_id
       WHERE t.task_id = $1`,
      [taskId]
    );

    if (taskRes.rows.length === 0) return null;

    const task = taskRes.rows[0];

    const submissionsRes = await db.query(
      `SELECT * FROM task_submissions WHERE task_id = $1 ORDER BY submitted_at DESC`,
      [taskId]
    );

    task.submissions = submissionsRes.rows;
    return task;
  }

  /**
   * Transition task state with strict validation
   */
  async transitionState(taskId, newStatus, userIdentifier = 'SYSTEM', options = {}) {
    const task = await this.getTaskById(taskId);
    if (!task) {
      throw new Error('Task not found');
    }

    const currentStatus = task.status;
    const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];

    // Allow HOD override directly to 'Under Review' or 'Completed' if needed, but validate sequence
    if (!allowed.includes(newStatus)) {
      throw new Error(`Invalid state transition from '${currentStatus}' to '${newStatus}'. Allowed: [${allowed.join(', ')}]`);
    }

    const res = await db.query(
      `UPDATE tasks SET status = $1 WHERE task_id = $2 RETURNING *`,
      [newStatus, taskId]
    );

    const updated = res.rows[0];

    await logAuditEvent(
      userIdentifier,
      'TASK_STATE_TRANSITION',
      `tasks:${taskId}`,
      { status: currentStatus },
      { status: newStatus }
    );

    return updated;
  }

  /**
   * Submit task work with optional attachment & remarks (Faculty action)
   */
  async submitTask(taskId, remarks, file = null, userIdentifier = 'FACULTY') {
    const task = await this.getTaskById(taskId);
    if (!task) throw new Error('Task not found');

    if (!['In Progress', 'Correction Required'].includes(task.status)) {
      throw new Error(`Cannot submit task in status '${task.status}'. Must be 'In Progress' or 'Correction Required'.`);
    }

    const filePath = file ? file.path.replace(/\\/g, '/') : null;

    // Record submission
    const subRes = await db.query(
      `INSERT INTO task_submissions (task_id, remarks, attachment_path)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [taskId, remarks ? remarks.trim() : null, filePath]
    );

    // Update task status to 'Submitted'
    await db.query(`UPDATE tasks SET status = 'Submitted' WHERE task_id = $1`, [taskId]);

    // Notify HOD
    const hodUser = await db.query(`SELECT user_id FROM users WHERE role = 'hod' LIMIT 1`);
    if (hodUser.rows.length > 0) {
      await db.query(
        `INSERT INTO notifications (user_id, event, message)
         VALUES ($1, 'TASK_SUBMITTED', $2)`,
        [
          hodUser.rows[0].user_id,
          `Task "${task.title}" submitted by ${userIdentifier}. Awaiting review.`
        ]
      );
    }

    await logAuditEvent(
      userIdentifier,
      'SUBMIT_TASK_WORK',
      `tasks:${taskId}`,
      { status: task.status },
      { status: 'Submitted', submission_id: subRes.rows[0].submission_id }
    );

    return subRes.rows[0];
  }

  /**
   * HOD Review: Approve or Request Correction
   */
  async reviewTaskSubmission(taskId, decision, reviewerComment, userIdentifier = 'HOD') {
    if (!['Approved', 'Correction Required'].includes(decision)) {
      throw new Error('Decision must be Approved or Correction Required');
    }

    if (decision === 'Correction Required' && (!reviewerComment || !reviewerComment.trim())) {
      throw new Error('Mandatory correction remarks must be provided when requesting rework');
    }

    const task = await this.getTaskById(taskId);
    if (!task) throw new Error('Task not found');

    if (!['Submitted', 'Under Review'].includes(task.status)) {
      throw new Error(`Cannot review task in status '${task.status}'`);
    }

    // Update latest submission
    await db.query(
      `UPDATE task_submissions 
       SET decision = $1, reviewer_comment = $2 
       WHERE task_id = $3 AND submission_id = (
         SELECT submission_id FROM task_submissions WHERE task_id = $3 ORDER BY submitted_at DESC LIMIT 1
       )`,
      [decision, reviewerComment ? reviewerComment.trim() : null, taskId]
    );

    // Update task status
    await db.query(`UPDATE tasks SET status = $1 WHERE task_id = $2`, [decision, taskId]);

    // Notify Faculty
    const fac = await db.query('SELECT user_id FROM faculty WHERE faculty_id = $1', [task.assigned_faculty_id]);
    if (fac.rows.length > 0) {
      await db.query(
        `INSERT INTO notifications (user_id, event, message)
         VALUES ($1, 'TASK_REVIEWED', $2)`,
        [
          fac.rows[0].user_id,
          `Task "${task.title}" was ${decision.toUpperCase()} by HOD${reviewerComment ? ': ' + reviewerComment : '.'}`
        ]
      );
    }

    await logAuditEvent(
      userIdentifier,
      `TASK_${decision.toUpperCase().replace(/\s+/g, '_')}`,
      `tasks:${taskId}`,
      { status: task.status },
      { status: decision, comment: reviewerComment }
    );

    return { success: true, status: decision };
  }

  /**
   * Mark task Completed (HOD final sign-off)
   */
  async completeTask(taskId, userIdentifier = 'HOD') {
    const task = await this.getTaskById(taskId);
    if (!task) throw new Error('Task not found');

    if (task.status !== 'Approved') {
      throw new Error(`Task must be in 'Approved' state before completing. Current: '${task.status}'`);
    }

    const res = await db.query(`UPDATE tasks SET status = 'Completed' WHERE task_id = $1 RETURNING *`, [taskId]);

    await logAuditEvent(
      userIdentifier,
      'COMPLETE_TASK',
      `tasks:${taskId}`,
      { status: 'Approved' },
      { status: 'Completed' }
    );

    return res.rows[0];
  }
}

module.exports = new TaskService();

