/**
 * Medical Concession Service (Person 2 - Phase 4)
 * Handles:
 * 1. Student concession submission with PDF certificate (<= 10MB) & overlap check
 * 2. HOD review (Approve / Reject with mandatory reason)
 * 3. Faculty attendance incrementation (concession_added + re-evaluation)
 * 4. Automatic notification dispatching
 */

const db = require('../config/db');
const path = require('path');
const fs = require('fs');
const { calculateAttendancePercentage, classifyEligibility } = require('./cieEngine');
const { logAuditEvent } = require('../middleware/auditLogger');

class ConcessionService {
  /**
   * Submit medical concession request
   */
  async applyConcession(usn, data, file) {
    const { subject_id, from_date, to_date, reason, classes_to_add } = data;

    if (!subject_id || !from_date || !to_date || !reason) {
      throw new Error('Subject, from date, to date, and reason are required');
    }

    if (new Date(to_date) < new Date(from_date)) {
      throw new Error('To Date must be equal to or after From Date');
    }

    const subjId = parseInt(subject_id, 10);
    const requestedClasses = Math.max(1, parseInt(classes_to_add, 10) || 1);

    // Overlap prevention: check active/approved requests for same student, same subject, and date range
    const overlapCheck = await db.query(
      `SELECT request_id FROM concession_requests 
       WHERE usn = $1 AND subject_id = $2
         AND status IN ('Pending', 'Approved', 'Attendance Updated')
         AND NOT (to_date < $3 OR from_date > $4)`,
      [usn, subjId, from_date, to_date]
    );

    if (overlapCheck.rows.length > 0) {
      throw new Error('A concession request already exists for this subject covering this date range');
    }

    const certPath = file ? file.path.replace(/\\/g, '/') : null;

    const res = await db.query(
      `INSERT INTO concession_requests 
        (usn, subject_id, from_date, to_date, reason, certificate_path, classes_to_add, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'Pending')
       RETURNING *`,
      [usn, subjId, from_date, to_date, reason.trim(), certPath, requestedClasses]
    );

    const created = res.rows[0];

    // Notify respective subject faculty directly (no HOD bottleneck required)
    try {
      const facUsers = await db.query(
        `SELECT DISTINCT u.user_id
         FROM faculty f
         JOIN users u ON f.user_id = u.user_id
         WHERE f.faculty_id IN (
           SELECT assigned_faculty_id FROM subjects WHERE subject_id = $1 AND assigned_faculty_id IS NOT NULL
           UNION
           SELECT faculty_id FROM subject_allocations WHERE subject_id = $1 AND faculty_id IS NOT NULL
           UNION
           SELECT assistant_faculty_id FROM subject_allocations WHERE subject_id = $1 AND assistant_faculty_id IS NOT NULL
           UNION
           SELECT faculty_id FROM timetable_entries WHERE subject_id = $1 AND faculty_id IS NOT NULL
         )`,
        [subjId]
      );
      for (const fu of (facUsers.rows || [])) {
        await db.query(
          `INSERT INTO notifications (user_id, event, message)
           VALUES ($1, 'NEW_CONCESSION', $2)`,
          [
            fu.user_id,
            `New concession request submitted by ${usn} (${from_date} to ${to_date}, ${requestedClasses} class(es)). Review & approve to auto-update attendance.`
          ]
        );
      }
    } catch (notifyErr) {
      console.warn('[ConcessionService] Faculty notify warning:', notifyErr.message);
    }

    await logAuditEvent(
      usn,
      'APPLY_CONCESSION',
      `concession_requests:${created.request_id}`,
      null,
      created
    );

    return created;
  }

  /**
   * Get all concessions for HOD / Admin review
   */
  async getAllConcessions(filters = {}) {
    const { status, semester, search } = filters;
    let query = `
      SELECT 
        cr.*,
        st.name AS student_name,
        st.semester,
        st.section,
        s.code AS subject_code,
        s.name AS subject_name,
        s.assigned_faculty_id,
        f.name AS faculty_name
      FROM concession_requests cr
      JOIN students st ON cr.usn = st.usn
      JOIN subjects s ON cr.subject_id = s.subject_id
      LEFT JOIN faculty f ON s.assigned_faculty_id = f.faculty_id
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'ALL') {
      params.push(status);
      query += ` AND cr.status = $${params.length}`;
    }

    if (semester) {
      params.push(parseInt(semester, 10));
      query += ` AND st.semester = $${params.length}`;
    }

    if (search) {
      params.push(`%${search.trim()}%`);
      query += ` AND (cr.usn ILIKE $${params.length} OR st.name ILIKE $${params.length} OR s.code ILIKE $${params.length})`;
    }

    query += ` ORDER BY cr.created_at DESC`;

    const res = await db.query(query, params);
    return res.rows;
  }

  /**
   * Get concessions for a specific student
   */
  async getStudentConcessions(usn) {
    const res = await db.query(
      `SELECT 
         cr.*,
         s.code AS subject_code,
         s.name AS subject_name,
         f.name AS faculty_name
       FROM concession_requests cr
       JOIN subjects s ON cr.subject_id = s.subject_id
       LEFT JOIN faculty f ON s.assigned_faculty_id = f.faculty_id
       WHERE cr.usn = $1
       ORDER BY cr.created_at DESC`,
      [usn]
    );
    return res.rows;
  }

  /**
   * Get approved concessions awaiting faculty attendance update
   */
  async getFacultyPendingUpdates(facultyId) {
    const res = await db.query(
      `SELECT 
         cr.*,
         st.name AS student_name,
         st.semester,
         st.section,
         s.code AS subject_code,
         s.name AS subject_name,
         att.classes_held,
         att.classes_attended,
         att.concession_added
       FROM concession_requests cr
       JOIN students st ON cr.usn = st.usn
       JOIN subjects s ON cr.subject_id = s.subject_id
       LEFT JOIN attendance att ON cr.usn = att.usn AND cr.subject_id = att.subject_id
       WHERE s.assigned_faculty_id = $1 AND cr.status = 'Approved'
       ORDER BY cr.reviewed_at DESC`,
      [facultyId]
    );
    return res.rows;
  }

  /**
   * HOD Review: Approve or Reject
   */
  async reviewConcession(requestId, decision, decisionReason, classesToAdd = 0, reviewerIdentifier = 'HOD') {
    if (!['Approved', 'Rejected'].includes(decision)) {
      throw new Error('Decision must be Approved or Rejected');
    }

    if (decision === 'Rejected' && (!decisionReason || !decisionReason.trim())) {
      throw new Error('Mandatory rejection remarks must be provided');
    }

    const currentRes = await db.query('SELECT * FROM concession_requests WHERE request_id = $1', [requestId]);
    if (currentRes.rows.length === 0) {
      throw new Error('Concession request not found');
    }

    const current = currentRes.rows[0];
    if (current.status !== 'Pending') {
      throw new Error(`Cannot review concession with status '${current.status}'`);
    }

    const addClasses = decision === 'Approved' ? Math.max(1, parseInt(classesToAdd, 10) || parseInt(current.classes_to_add, 10) || 1) : 0;

    const res = await db.query(
      `UPDATE concession_requests
       SET status = $1,
           decision_reason = $2,
           classes_to_add = $3,
           reviewed_at = CURRENT_TIMESTAMP
       WHERE request_id = $4
       RETURNING *`,
      [decision, decisionReason ? decisionReason.trim() : (decision === 'Approved' ? `Approved by ${reviewerIdentifier}` : null), addClasses, requestId]
    );

    const updated = res.rows[0];

    // When Approved (by Faculty or HOD), AUTOMATICALLY update the student's attendance immediately
    if (decision === 'Approved') {
      const attResult = await this.updateAttendanceForConcession(requestId, reviewerIdentifier);
      await logAuditEvent(
        reviewerIdentifier,
        'CONCESSION_APPROVED_AND_APPLIED',
        `concession_requests:${requestId}`,
        current,
        { ...updated, status: 'Attendance Updated', ...attResult }
      );
      return { ...updated, status: 'Attendance Updated', ...attResult };
    }

    // Notify Student on Rejection
    const studentUser = await db.query('SELECT user_id FROM students WHERE usn = $1', [updated.usn]);
    if (studentUser.rows.length > 0) {
      await db.query(
        `INSERT INTO notifications (user_id, event, message)
         VALUES ($1, 'CONCESSION_DECISION', $2)`,
        [
          studentUser.rows[0].user_id,
          `Your concession request for subject ID ${updated.subject_id} was REJECTED: ${decisionReason}`
        ]
      );
    }

    await logAuditEvent(
      reviewerIdentifier,
      `CONCESSION_${decision.toUpperCase()}`,
      `concession_requests:${requestId}`,
      current,
      updated
    );

    return updated;
  }

  /**
   * Direct In-Person Concession Update by Faculty (no prior student online request needed)
   */
  async directGrantConcession(facultyIdentifier, data, file = null) {
    const { usn, subject_id, classes_to_add, reason, from_date, to_date } = data;
    if (!usn || !subject_id) {
      throw new Error('Student USN and Subject are required');
    }
    const cleanUsn = String(usn).trim().toUpperCase();
    const subjId = parseInt(subject_id, 10);
    const toAdd = Math.max(1, parseInt(classes_to_add, 10) || 1);
    const today = new Date().toISOString().split('T')[0];
    const fDate = from_date || today;
    const tDate = to_date || fDate;
    const cleanReason = (reason && String(reason).trim()) || 'In-person concession approved by faculty';
    const certPath = file ? file.path.replace(/\\/g, '/') : null;

    // 1. Insert approved concession record
    const insRes = await db.query(
      `INSERT INTO concession_requests
        (usn, subject_id, from_date, to_date, reason, certificate_path, status, decision_reason, classes_to_add, reviewed_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'Approved', $7, $8, CURRENT_TIMESTAMP)
       RETURNING *`,
      [cleanUsn, subjId, fDate, tDate, cleanReason, certPath, `Direct in-person concession by ${facultyIdentifier}`, toAdd]
    );
    const created = insRes.rows[0];

    // 2. Immediately credit attendance & recalculate eligibility
    const attResult = await this.updateAttendanceForConcession(created.request_id, facultyIdentifier);
    return {
      ...created,
      status: 'Attendance Updated',
      ...attResult,
      message: `Added +${toAdd} concession class(es) for ${cleanUsn}. New attendance: ${attResult.attendance_percentage.toFixed(1)}%.`
    };
  }

  /**
   * Faculty updates attendance for approved concession
   */
  async updateAttendanceForConcession(requestId, userIdentifier = 'FACULTY') {
    const reqRes = await db.query('SELECT * FROM concession_requests WHERE request_id = $1', [requestId]);
    if (reqRes.rows.length === 0) {
      throw new Error('Concession request not found');
    }

    const concession = reqRes.rows[0];
    if (concession.status !== 'Approved') {
      throw new Error(`Concession is in status '${concession.status}'. Can only update attendance for Approved concessions.`);
    }

    const { usn, subject_id, classes_to_add } = concession;
    const toAdd = Math.max(1, parseInt(classes_to_add, 10) || 1);

    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Increment concession_added in attendance table
      const attRes = await client.query(
        `UPDATE attendance
         SET concession_added = concession_added + $1
         WHERE usn = $2 AND subject_id = $3
         RETURNING *`,
        [toAdd, usn, subject_id]
      );

      let attRecord = attRes.rows[0];
      if (!attRecord) {
        // If no attendance record existed, insert one
        const ins = await client.query(
          `INSERT INTO attendance (usn, subject_id, classes_held, classes_attended, concession_added)
           VALUES ($1, $2, $3, 0, $3)
           RETURNING *`,
          [usn, subject_id, toAdd]
        );
        attRecord = ins.rows[0];
      }

      // 2. Recalculate attendance percentage & eligibility
      const held = parseInt(attRecord.classes_held, 10) || 0;
      const attended = parseInt(attRecord.classes_attended, 10) || 0;
      const concessionAdded = parseInt(attRecord.concession_added, 10) || 0;
      const attPct = calculateAttendancePercentage(held, attended, concessionAdded);

      // Get CIE marks
      const cieRes = await client.query(
        `SELECT calculated_cie FROM cie_marks WHERE usn = $1 AND subject_id = $2`,
        [usn, subject_id]
      );
      const cie = cieRes.rows[0] ? parseFloat(cieRes.rows[0].calculated_cie) || 0 : 0;

      // Global thresholds
      const cfgRes = await client.query('SELECT config_key, config_value FROM config_parameters');
      let minAtt = 75.0;
      let minCie = 20.0;
      cfgRes.rows.forEach(r => {
        if (r.config_key === 'min_attendance_percentage') minAtt = parseFloat(r.config_value);
        if (r.config_key === 'min_cie_marks') minCie = parseFloat(r.config_value);
      });

      const newEligibility = classifyEligibility(attPct, cie, minAtt, minCie);

      await client.query(
        `INSERT INTO eligibility (usn, subject_id, attendance_percentage, cie_marks, status, last_evaluated)
         VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
         ON CONFLICT (usn, subject_id) DO UPDATE
         SET attendance_percentage = EXCLUDED.attendance_percentage,
             status = EXCLUDED.status,
             last_evaluated = CURRENT_TIMESTAMP`,
        [usn, subject_id, attPct, cie, newEligibility]
      );

      // 3. Update concession status to 'Attendance Updated'
      await client.query(
        `UPDATE concession_requests 
         SET status = 'Attendance Updated' 
         WHERE request_id = $1`,
        [requestId]
      );

      // 4. Notify student of updated attendance
      const studentUser = await client.query('SELECT user_id FROM students WHERE usn = $1', [usn]);
      if (studentUser.rows.length > 0) {
        await client.query(
          `INSERT INTO notifications (user_id, event, message)
           VALUES ($1, 'ATTENDANCE_INCREMENTED', $2)`,
          [
            studentUser.rows[0].user_id,
            `Attendance concession updated: +${toAdd} classes added. New attendance is ${attPct.toFixed(1)}% (${newEligibility}).`
          ]
        );
      }

      await client.query('COMMIT');

      await logAuditEvent(
        userIdentifier,
        'CONCESSION_ATTENDANCE_UPDATED',
        `concession_requests:${requestId}`,
        concession,
        { status: 'Attendance Updated', classes_added: toAdd, new_attendance_pct: attPct, eligibility: newEligibility }
      );

      return {
        success: true,
        message: 'Attendance incremented and eligibility recalculated successfully',
        attendance_percentage: attPct,
        eligibility_status: newEligibility
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Get single concession by ID
   */
  async getConcessionById(requestId) {
    const res = await db.query(
      `SELECT cr.*, st.name AS student_name, s.code AS subject_code, s.name AS subject_name
       FROM concession_requests cr
       JOIN students st ON cr.usn = st.usn
       JOIN subjects s ON cr.subject_id = s.subject_id
       WHERE cr.request_id = $1`,
      [requestId]
    );
    return res.rows[0] || null;
  }
}

module.exports = new ConcessionService();

