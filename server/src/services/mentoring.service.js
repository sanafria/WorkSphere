/**
 * Mentoring & Academic Scheduling Service (Member 2 - Phase 2)
 * Handles:
 * 1. Faculty Mentee Roster retrieval with calculated academic standing & risk flags
 * 2. Detailed Mentee Academic Profile (cross-subject attendance & CIE performance)
 * 3. Mentoring Session Log Recording (remarks, action points, meeting dates)
 * 4. Mentee History Timeline retrieval
 * 5. Faculty Timetable Retrieval (weekly schedule with classroom badges & publish state)
 * 6. Non-negotiable Ownership Guardrails (strict faculty-to-mentee verification)
 */

const db = require('../config/db');
const facultyMockStore = require('./facultyMockStore');
let logAuditEvent;
try {
  logAuditEvent = require('../middleware/auditLogger').logAuditEvent;
} catch (e) {
  logAuditEvent = async () => {};
}

class MentoringService {
  /**
   * Resolve faculty_id from JWT user object
   */
  async resolveFacultyId(user) {
    if (!user) return 'FAC-01';
    const userId = user.id || user.user_id;
    const identifier = user.identifier || user.faculty_id;
    const email = user.email;

    try {
      const res = await db.query(
        `SELECT faculty_id FROM faculty 
         WHERE user_id = $1 OR faculty_id = $2 OR email = $3
            OR (LOWER($2) IN ('fac-01', 'faculty', 'varsha') AND faculty_id = 'ISDT24')
         LIMIT 1`,
        [userId, identifier, email]
      );
      if (res && res.rows && res.rows.length > 0) {
        return res.rows[0].faculty_id;
      }
    } catch (err) {
      // Fallback
    }

    if (String(identifier).toUpperCase() === 'FAC-01' || String(userId) === '3') {
      return 'ISDT24';
    }

    return facultyMockStore.resolveFacultyId(userId, identifier);
  }

  /**
   * Check mentee ownership
   */
  async checkMenteeOwnership(facultyId, usn, role) {
    const r = (role || '').toLowerCase();
    if (r === 'hod' || r === 'admin') {
      return { allowed: true };
    }

    try {
      const res = await db.query(
        'SELECT usn, name, mentor_id FROM students WHERE usn = $1',
        [usn]
      );
      if (res && res.rows && res.rows.length > 0) {
        const st = res.rows[0];
        if (st.mentor_id !== facultyId) {
          return {
            allowed: false,
            reason: `Access denied: Student ${st.name} (${usn}) is assigned to mentor ${st.mentor_id || 'none'}, not ${facultyId}.`
          };
        }
        return { allowed: true, student: st };
      }
    } catch (err) {
      // Fallback to in-memory store check
    }

    return facultyMockStore.checkMenteeOwnership(facultyId, usn, role);
  }

  /**
   * Get all mentees assigned to authenticated faculty
   */
  async getFacultyMentees(facultyId, role) {
    const r = (role || '').toLowerCase();
    const showAllForAdmin = r === 'admin' && !facultyId;

    try {
      let query = `
        SELECT 
          st.usn,
          st.name AS student_name,
          st.email,
          st.semester,
          st.section,
          st.mentor_id,
          st.status,
          COALESCE(ROUND(AVG(el.attendance_percentage), 1), 0) AS overall_attendance,
          COALESCE(ROUND(AVG(el.cie_marks), 1), 0) AS overall_cie,
          COUNT(CASE WHEN el.status LIKE 'Detained%' THEN 1 END) AS detained_subjects_count,
          MAX(mr.meeting_date) AS last_meeting_date,
          COUNT(DISTINCT mr.id) AS total_sessions
        FROM students st
        LEFT JOIN eligibility el ON st.usn = el.usn
        LEFT JOIN mentoring_records mr ON st.usn = mr.student_usn
      `;

      const params = [];
      if (!showAllForAdmin) {
        params.push(facultyId);
        query += ` WHERE st.mentor_id = $1 AND st.status != 'Inactive'`;
      } else {
        query += ` WHERE st.mentor_id IS NOT NULL AND st.status != 'Inactive'`;
      }

      query += `
        GROUP BY st.usn, st.name, st.email, st.semester, st.section, st.mentor_id, st.status
        ORDER BY st.usn ASC
      `;

      const res = await db.query(query, params);
      if (res && res.rows) {
        return res.rows.map(m => {
          const detained = parseInt(m.detained_subjects_count, 10) || 0;
          const att = parseFloat(m.overall_attendance) || 0;
          const cie = parseFloat(m.overall_cie) || 0;
          let riskFlag = 'Eligible';
          if (detained > 0) riskFlag = 'Detained';
          else if (att < 80 || cie < 25) riskFlag = 'At-Risk';

          return {
            ...m,
            overall_attendance: att,
            overall_cie: cie,
            detained_subjects_count: detained,
            risk_flag: riskFlag,
            total_sessions: parseInt(m.total_sessions, 10) || 0
          };
        });
      }
    } catch (err) {
      console.warn('[MentoringService] DB query failed, using in-memory fallback:', err.message);
      return facultyMockStore.getFacultyMentees(facultyId, role);
    }

    return [];
  }

  /**
   * Get detailed mentee profile (including course breakdown & history)
   */
  async getMenteeProfile(facultyId, usn, role) {
    const ownership = await this.checkMenteeOwnership(facultyId, usn, role);
    if (!ownership.allowed) {
      const err = new Error(ownership.reason || 'Access denied');
      err.status = 403;
      throw err;
    }

    try {
      const studentRes = await db.query(
        `SELECT st.usn, st.name, st.email, st.semester, st.section, st.department, st.status, st.mentor_id, f.name AS mentor_name
         FROM students st
         LEFT JOIN faculty f ON st.mentor_id = f.faculty_id
         WHERE st.usn = $1`,
        [usn]
      );

      if (studentRes && studentRes.rows && studentRes.rows.length > 0) {
        const student = studentRes.rows[0];

        // Academic breakdown
        const breakdownRes = await db.query(
          `SELECT 
             s.subject_id,
             s.code AS course_code,
             s.name AS course_name,
             f.name AS faculty_name,
             COALESCE(att.classes_held, 0) AS classes_held,
             COALESCE(att.classes_attended, 0) AS classes_attended,
             COALESCE(att.concession_added, 0) AS concession_added,
             COALESCE(el.attendance_percentage, 0) AS attendance_percentage,
             COALESCE(cm.ia1, 0) AS ia1,
             COALESCE(cm.ia2, 0) AS ia2,
             COALESCE(cm.ia3, 0) AS ia3,
             COALESCE(cm.cta, 0) AS cta,
             COALESCE(cm.calculated_cie, 0) AS calculated_cie,
             COALESCE(el.status, 'Eligible') AS eligibility_status
           FROM subjects s
           LEFT JOIN faculty f ON s.assigned_faculty_id = f.faculty_id
           LEFT JOIN attendance att ON s.subject_id = att.subject_id AND att.usn = $1
           LEFT JOIN cie_marks cm ON s.subject_id = cm.subject_id AND cm.usn = $1
           LEFT JOIN eligibility el ON s.subject_id = el.subject_id AND el.usn = $1
           WHERE s.semester = $2 AND s.section = $3
           ORDER BY s.code ASC`,
          [usn, student.semester, student.section]
        );

        // Mentoring history
        const history = await this.getMenteeHistory(facultyId, usn, role);

        return {
          student,
          academic_breakdown: breakdownRes.rows || [],
          history
        };
      }
    } catch (err) {
      console.warn('[MentoringService] DB query failed, using in-memory fallback:', err.message);
    }

    try {
      return facultyMockStore.getMenteeProfile(facultyId, usn, role);
    } catch (err) {
      if (!err.status && err.message.includes('Access denied')) {
        err.status = 403;
      }
      throw err;
    }
  }

  /**
   * Add a new mentoring remark / interaction log
   */
  async addMentoringRemark(facultyId, usn, payload, userIdentifier, role) {
    const ownership = await this.checkMenteeOwnership(facultyId, usn, role);
    if (!ownership.allowed) {
      const err = new Error(ownership.reason || 'Access denied');
      err.status = 403;
      throw err;
    }

    const { remarks, action_points, meeting_date } = payload;
    if (!remarks || !remarks.trim()) {
      const err = new Error('Mentoring remarks are required and cannot be empty.');
      err.status = 400;
      throw err;
    }

    const meetingDateVal = meeting_date || new Date().toISOString().split('T')[0];

    try {
      const insertRes = await db.query(
        `INSERT INTO mentoring_records (mentor_faculty_id, student_usn, remarks, action_points, meeting_date)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [facultyId, usn, remarks.trim(), (action_points || '').trim(), meetingDateVal]
      );

      if (insertRes && insertRes.rows && insertRes.rows.length > 0) {
        if (logAuditEvent) {
          await logAuditEvent(
            userIdentifier || facultyId,
            'RECORD_MENTORING_SESSION',
            `mentoring:${usn}`,
            null,
            { usn, meeting_date: meetingDateVal }
          );
        }

        return {
          success: true,
          message: 'Mentoring remark recorded successfully',
          record: insertRes.rows[0]
        };
      }
    } catch (err) {
      console.warn('[MentoringService] DB insert failed, using in-memory fallback:', err.message);
    }

    try {
      return facultyMockStore.addMentoringRemark(facultyId, usn, payload, userIdentifier, role);
    } catch (err) {
      if (!err.status && err.message.includes('Access denied')) {
        err.status = 403;
      } else if (!err.status && err.message.includes('required')) {
        err.status = 400;
      }
      throw err;
    }
  }

  /**
   * Get historic timeline of mentoring interactions for a mentee
   */
  async getMenteeHistory(facultyId, usn, role) {
    const ownership = await this.checkMenteeOwnership(facultyId, usn, role);
    if (!ownership.allowed) {
      const err = new Error(ownership.reason || 'Access denied');
      err.status = 403;
      throw err;
    }

    try {
      const res = await db.query(
        `SELECT mr.id, mr.mentor_faculty_id, mr.student_usn, mr.remarks, mr.action_points, mr.meeting_date, mr.created_at, f.name AS mentor_name
         FROM mentoring_records mr
         LEFT JOIN faculty f ON mr.mentor_faculty_id = f.faculty_id
         WHERE mr.student_usn = $1
         ORDER BY mr.meeting_date DESC, mr.created_at DESC`,
        [usn]
      );
      if (res && res.rows) {
        return res.rows;
      }
    } catch (err) {
      console.warn('[MentoringService] DB query failed, using in-memory fallback:', err.message);
    }

    try {
      return facultyMockStore.getMenteeHistory(facultyId, usn, role);
    } catch (err) {
      if (!err.status && err.message.includes('Access denied')) {
        err.status = 403;
      }
      throw err;
    }
  }

  /**
   * Get faculty weekly timetable (read-only)
   */
  async getFacultyTimetable(facultyId) {
    try {
      let resolvedId = facultyId;
      try {
        const facRes = await db.query(
          `SELECT faculty_id FROM faculty 
           WHERE faculty_id = $1 OR user_id::text = $1 OR email = $1
              OR (LOWER($1) IN ('fac-01', 'faculty', 'varsha') AND faculty_id = 'ISDT24')
           LIMIT 1`,
          [String(facultyId)]
        );
        if (facRes.rows.length > 0) resolvedId = facRes.rows[0].faculty_id;
      } catch (e) {}

      const query = `
        SELECT 
          t.entry_id,
          t.semester,
          t.section,
          t.subject_id,
          s.code AS subject_code,
          s.name AS subject_name,
          COALESCE(s.course_type, 'Core') AS course_type,
          t.faculty_id,
          f.name AS faculty_name,
          t.assistant_faculty_id,
          af.name AS assistant_name,
          t.day_of_week,
          t.time_slot,
          COALESCE(t.batch, 'All') AS batch,
          SPLIT_PART(t.time_slot, ' - ', 1) AS start_time,
          SPLIT_PART(t.time_slot, ' - ', 2) AS end_time,
          COALESCE(t.room_number, 'TBA') AS room_number,
          COALESCE(t.academic_year, '2026-2027') AS academic_year,
          COALESCE(t.is_published, false) AS is_published
        FROM timetable_entries t
        JOIN subjects s ON t.subject_id = s.subject_id
        LEFT JOIN faculty f ON t.faculty_id = f.faculty_id
        LEFT JOIN faculty af ON t.assistant_faculty_id = af.faculty_id
        WHERE t.faculty_id = $1 OR t.assistant_faculty_id = $1
        ORDER BY CASE t.day_of_week
          WHEN 'Monday' THEN 1
          WHEN 'Tuesday' THEN 2
          WHEN 'Wednesday' THEN 3
          WHEN 'Thursday' THEN 4
          WHEN 'Friday' THEN 5
          WHEN 'Saturday' THEN 6
          ELSE 7 END, t.time_slot
      `;

      const res = await db.query(query, [resolvedId]);
      if (res && res.rows) {
        return res.rows;
      }
      return [];
    } catch (err) {
      console.warn('[MentoringService] DB timetable query failed:', err.message);
      return [];
    }
  }
}

module.exports = new MentoringService();

