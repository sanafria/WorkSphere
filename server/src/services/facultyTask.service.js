/**
 * Department Tasks Service (Member 2 - Phase 3)
 * Handles:
 * 1. Retrieving tasks assigned to faculty by HOD with overdue detection
 * 2. Task status transitions (Assigned -> In Progress -> Submitted -> Under Review -> Correction Required -> Approved -> Completed)
 * 3. Deliverable submission with file attachments and remarks
 * 4. Submission history retrieval
 * 5. Strict ownership guardrails (Faculty cannot modify or submit for unassigned tasks)
 */

const db = require('../config/db');
const facultyMockStore = require('./facultyMockStore');
let logAuditEvent;
try {
  logAuditEvent = require('../middleware/auditLogger').logAuditEvent;
} catch (e) {
  logAuditEvent = async () => {};
}

class FacultyTaskService {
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
   * Check task ownership
   */
  async checkTaskOwnership(facultyId, taskId, role) {
    const isHodOrAdmin = ['hod', 'admin'].includes((role || '').toLowerCase());
    if (isHodOrAdmin) {
      return { allowed: true };
    }

    try {
      const res = await db.query(
        'SELECT task_id, title, assigned_faculty_id, status FROM tasks WHERE task_id = $1',
        [taskId]
      );
      if (res && res.rows && res.rows.length > 0) {
        const t = res.rows[0];
        if (t.assigned_faculty_id !== facultyId) {
          return {
            allowed: false,
            reason: `Access denied: Task #${taskId} is assigned to ${t.assigned_faculty_id}, not ${facultyId}.`
          };
        }
        return { allowed: true, task: t };
      }
    } catch (err) {
      // Fallback to in-memory store
    }

    try {
      const task = facultyMockStore.tasks.find(t => t.task_id === parseInt(taskId, 10));
      if (!task) return { allowed: false, reason: 'Task not found', notFound: true };
      if (task.assigned_faculty_id !== facultyId) {
        return {
          allowed: false,
          reason: `Access denied: Task #${taskId} is assigned to ${task.assigned_faculty_id}, not ${facultyId}.`
        };
      }
      return { allowed: true, task };
    } catch (e) {
      return { allowed: false, reason: e.message };
    }
  }

  /**
   * Get faculty tasks
   */
  async getFacultyTasks(facultyId, filters = {}, role = 'faculty') {
    const isHodOrAdmin = ['hod', 'admin'].includes((role || '').toLowerCase());

    try {
      let query = `
        SELECT 
          t.task_id,
          t.title,
          t.description,
          t.assigned_faculty_id,
          f.name AS faculty_name,
          f.email AS faculty_email,
          t.priority,
          t.deadline,
          t.status,
          t.action_item_id,
          t.created_at,
          (CURRENT_DATE > t.deadline AND t.status NOT IN ('Approved', 'Completed')) AS is_overdue,
          sub.submission_id,
          sub.remarks AS latest_remarks,
          sub.attachment_path,
          sub.reviewer_comment,
          sub.decision,
          sub.submitted_at,
          COALESCE(sub_cnt.total_submissions, 0) AS submissions_count
        FROM tasks t
        JOIN faculty f ON t.assigned_faculty_id = f.faculty_id
        LEFT JOIN LATERAL (
          SELECT * FROM task_submissions 
          WHERE task_id = t.task_id 
          ORDER BY submitted_at DESC LIMIT 1
        ) sub ON true
        LEFT JOIN (
          SELECT task_id, COUNT(*) AS total_submissions
          FROM task_submissions
          GROUP BY task_id
        ) sub_cnt ON t.task_id = sub_cnt.task_id
        WHERE 1=1
      `;
      const params = [];

      if (!isHodOrAdmin) {
        params.push(facultyId);
        query += ` AND t.assigned_faculty_id = $${params.length}`;
      }

      if (filters.status && filters.status !== 'ALL') {
        params.push(filters.status);
        query += ` AND LOWER(t.status) = LOWER($${params.length})`;
      }

      if (filters.priority && filters.priority !== 'ALL') {
        params.push(filters.priority);
        query += ` AND LOWER(t.priority) = LOWER($${params.length})`;
      }

      if (filters.search) {
        params.push(`%${filters.search.trim()}%`);
        query += ` AND (t.title ILIKE $${params.length} OR t.description ILIKE $${params.length})`;
      }

      query += ` ORDER BY t.created_at DESC`;

      const res = await db.query(query, params);
      if (res && res.rows) {
        return res.rows;
      }
    } catch (err) {
      console.warn('[FacultyTaskService] Live query failed, falling back to mock store:', err.message);
    }

    return facultyMockStore.getFacultyTasks(facultyId, filters, role);
  }

  /**
   * Get single task with submissions
   */
  async getTaskById(facultyId, taskId, role = 'faculty') {
    const ownership = await this.checkTaskOwnership(facultyId, taskId, role);
    if (!ownership.allowed) {
      const err = new Error(ownership.reason);
      err.status = ownership.notFound ? 404 : 403;
      throw err;
    }

    try {
      const taskRes = await db.query(
        `SELECT 
          t.*,
          f.name AS faculty_name,
          f.email AS faculty_email,
          (CURRENT_DATE > t.deadline AND t.status NOT IN ('Approved', 'Completed')) AS is_overdue
         FROM tasks t
         JOIN faculty f ON t.assigned_faculty_id = f.faculty_id
         WHERE t.task_id = $1`,
        [taskId]
      );

      if (taskRes && taskRes.rows && taskRes.rows.length > 0) {
        const task = taskRes.rows[0];
        const subsRes = await db.query(
          'SELECT * FROM task_submissions WHERE task_id = $1 ORDER BY submitted_at DESC',
          [taskId]
        );
        task.submissions = subsRes ? subsRes.rows : [];
        return task;
      }
    } catch (err) {
      console.warn('[FacultyTaskService] Task detail query failed, falling back:', err.message);
    }

    return facultyMockStore.getTaskById(facultyId, taskId, role);
  }

  /**
   * Update task status
   */
  async updateTaskStatus(facultyId, taskId, status, role = 'faculty', userIdentifier = 'FACULTY') {
    const ownership = await this.checkTaskOwnership(facultyId, taskId, role);
    if (!ownership.allowed) {
      const err = new Error(ownership.reason);
      err.status = ownership.notFound ? 404 : 403;
      throw err;
    }

    // Normalize status
    let normalized = status;
    if (typeof status === 'string') {
      const s = status.trim().toLowerCase();
      if (s === 'pending' || s === 'assigned') normalized = 'Assigned';
      else if (s === 'in_progress' || s === 'in progress') normalized = 'In Progress';
      else if (s === 'submitted') normalized = 'Submitted';
      else if (s === 'under_review' || s === 'under review') normalized = 'Under Review';
      else if (s === 'correction_required' || s === 'correction required') normalized = 'Correction Required';
      else if (s === 'approved') normalized = 'Approved';
      else if (s === 'completed' || s === 'done') normalized = 'Completed';
    }

    try {
      const res = await db.query(
        `UPDATE tasks
         SET status = $1
         WHERE task_id = $2
         RETURNING *`,
        [normalized, taskId]
      );
      if (res && res.rows && res.rows.length > 0) {
        const updated = res.rows[0];
        await logAuditEvent(
          userIdentifier,
          'UPDATE_FACULTY_TASK_STATUS',
          `tasks:${taskId}`,
          null,
          { task_id: taskId, new_status: normalized }
        );
        return updated;
      }
    } catch (err) {
      console.warn('[FacultyTaskService] Status update DB failed, using mock fallback:', err.message);
    }

    return facultyMockStore.updateTaskStatus(facultyId, taskId, normalized, role);
  }

  /**
   * Submit task deliverable
   */
  async submitTaskDeliverable(facultyId, taskId, payload = {}, file = null, role = 'faculty', userIdentifier = 'FACULTY') {
    const ownership = await this.checkTaskOwnership(facultyId, taskId, role);
    if (!ownership.allowed) {
      const err = new Error(ownership.reason);
      err.status = ownership.notFound ? 404 : 403;
      throw err;
    }

    const remarks = (payload.remarks || '').trim();
    let attachmentPath = null;
    if (file) {
      attachmentPath = file.path ? file.path.replace(/\\/g, '/') : `uploads/tasks/${file.filename || file.originalname}`;
    } else if (payload.attachment_path) {
      attachmentPath = payload.attachment_path;
    }

    try {
      const subRes = await db.query(
        `INSERT INTO task_submissions (task_id, remarks, attachment_path, submitted_at)
         VALUES ($1, $2, $3, NOW())
         RETURNING *`,
        [taskId, remarks, attachmentPath]
      );

      await db.query(
        `UPDATE tasks SET status = 'Submitted' WHERE task_id = $1`,
        [taskId]
      );

      const submission = subRes.rows[0];

      await logAuditEvent(
        userIdentifier,
        'SUBMIT_FACULTY_TASK',
        `tasks:${taskId}`,
        null,
        { task_id: taskId, remarks, attachment_path: attachmentPath }
      );

      return {
        success: true,
        message: 'Task deliverable submitted successfully for review',
        submission,
        status: 'Submitted'
      };
    } catch (err) {
      console.warn('[FacultyTaskService] Submit DB failed, using mock fallback:', err.message);
    }

    return facultyMockStore.submitTaskDeliverable(facultyId, taskId, payload, file, role);
  }

  /**
   * Get task submissions
   */
  async getTaskSubmissions(facultyId, taskId, role = 'faculty') {
    const ownership = await this.checkTaskOwnership(facultyId, taskId, role);
    if (!ownership.allowed) {
      const err = new Error(ownership.reason);
      err.status = ownership.notFound ? 404 : 403;
      throw err;
    }

    try {
      const res = await db.query(
        `SELECT * FROM task_submissions WHERE task_id = $1 ORDER BY submitted_at DESC`,
        [taskId]
      );
      if (res && res.rows) {
        return res.rows;
      }
    } catch (err) {
      console.warn('[FacultyTaskService] Submissions DB query failed, using mock fallback:', err.message);
    }

    return facultyMockStore.getTaskSubmissions(facultyId, taskId, role);
  }
}

module.exports = new FacultyTaskService();

