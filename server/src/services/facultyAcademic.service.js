/**
 * Faculty Academic & Concession Service (Member 2 - Phase 1)
 * Handles:
 * 1. Eligibility computation and detention register for assigned subjects
 * 2. Real-time at-risk student monitoring (attendance 75-80% or CIE 20-25)
 * 3. HOD approved concession review listing
 * 4. One-click concession application to attendance & immediate eligibility recalculation
 * 5. Strict ownership and status guardrails
 */

const db = require('../config/db');
const { calculateAttendancePercentage, classifyEligibility, calculateAttendanceBuffer } = require('./cieEngine');
const { filterRosterByElective } = require('../utils/electiveFilter');
const facultyMockStore = require('./facultyMockStore');

class FacultyAcademicService {
  /**
   * Helper to resolve faculty_id from user credentials
   */
  async resolveFacultyId(userId, identifier) {
    try {
      const res = await db.query(
        `SELECT faculty_id FROM faculty WHERE user_id = $1 OR faculty_id = $2 LIMIT 1`,
        [userId, identifier]
      );
      if (res.rows.length > 0) {
        return res.rows[0].faculty_id;
      }
    } catch (e) {
      // DB offline fallback
    }
    return facultyMockStore.resolveFacultyId(userId, identifier);
  }

  /**
   * Verify subject assignment ownership.
   */
  async verifySubjectOwnership(subjectId, facultyId, role) {
    const r = (role || '').toLowerCase();
    if (r === 'hod' || r === 'admin') {
      return true;
    }

    try {
      const res = await db.query(
        `SELECT s.subject_id, s.code, s.name, s.assigned_faculty_id,
                sa.faculty_id AS alloc_faculty_id, sa.assistant_faculty_id,
                te.faculty_id AS tt_faculty_id, te.assistant_faculty_id AS tt_asst_faculty_id
         FROM subjects s
         LEFT JOIN subject_allocations sa ON s.subject_id = sa.subject_id
         LEFT JOIN timetable_entries te ON s.subject_id = te.subject_id
         WHERE s.subject_id = $1`,
        [subjectId]
      );
      if (res.rows.length === 0) {
        const notFoundErr = new Error('Subject not found');
        notFoundErr.status = 404;
        throw notFoundErr;
      }

      const isOwner = res.rows.some(row => 
        row.assigned_faculty_id === facultyId || 
        row.alloc_faculty_id === facultyId || 
        row.assistant_faculty_id === facultyId ||
        row.tt_faculty_id === facultyId ||
        row.tt_asst_faculty_id === facultyId
      );

      const hasAnyAssignment = res.rows.some(row => 
        row.assigned_faculty_id || row.alloc_faculty_id || row.assistant_faculty_id ||
        row.tt_faculty_id || row.tt_asst_faculty_id
      );
      if (hasAnyAssignment && !isOwner) {
        const err = new Error(`Access denied: Subject is allocated to another faculty member`);
        err.status = 403;
        throw err;
      }
      return true;
    } catch (e) {
      if (e.status) throw e;
      const check = facultyMockStore.checkOwnership(subjectId, facultyId, role);
      if (!check.allowed) {
        const err = new Error(check.reason);
        err.status = check.reason.includes('not found') ? 404 : 403;
        throw err;
      }
      return true;
    }
  }

  /**
   * GET /api/faculty/subjects/:subjectId/eligibility
   * Full eligibility & detention register for a subject
   */
  async getSubjectEligibility(subjectId, userId, identifier, role) {
    const facultyId = await this.resolveFacultyId(userId, identifier);
    await this.verifySubjectOwnership(subjectId, facultyId, role);

    try {
      const subRes = await db.query(
        `SELECT s.*, f.name AS faculty_name 
         FROM subjects s 
         LEFT JOIN faculty f ON s.assigned_faculty_id = f.faculty_id 
         WHERE s.subject_id = $1`,
        [subjectId]
      );

      if (subRes.rows.length > 0) {
        const subject = subRes.rows[0];
        const res = await db.query(
          `SELECT 
             st.usn,
             st.name AS student_name,
             st.email,
             st.semester,
             st.section,
             COALESCE(a.classes_held, 0) AS classes_held,
             COALESCE(a.classes_attended, 0) AS classes_attended,
             COALESCE(a.concession_added, 0) AS concession_added,
             COALESCE(cm.calculated_cie, 0) AS calculated_cie,
             COALESCE(el.status, NULL) AS stored_status
           FROM students st
           LEFT JOIN attendance a ON st.usn = a.usn AND a.subject_id = $1
           LEFT JOIN cie_marks cm ON st.usn = cm.usn AND cm.subject_id = $1
           LEFT JOIN eligibility el ON st.usn = el.usn AND el.subject_id = $1
           WHERE st.semester = $2 AND st.section = $3 AND st.status != 'Inactive'
           ORDER BY st.usn ASC`,
          [subjectId, subject.semester, subject.section]
        );

        const filteredRows = await filterRosterByElective(res.rows, subject);
        if (filteredRows.length > 0) {
          const students = filteredRows.map(r => {
            const held = parseInt(r.classes_held, 10) || 0;
            const attended = parseInt(r.classes_attended, 10) || 0;
            const concession = parseInt(r.concession_added, 10) || 0;
            const pct = calculateAttendancePercentage(held, attended, concession);
            const buffer = calculateAttendanceBuffer(held, attended, concession);
            const cie = parseFloat(r.calculated_cie) || 0;
            const elStatus = r.stored_status || classifyEligibility(pct, cie);

            let riskFlag = 'Eligible';
            if (elStatus !== 'Eligible') {
              riskFlag = 'Detained';
            } else if (pct < 80 || cie < 25) {
              riskFlag = 'At-Risk';
            }

            return {
              usn: r.usn,
              student_name: r.student_name,
              email: r.email,
              semester: r.semester,
              section: r.section,
              classes_held: held,
              classes_attended: attended,
              concession_added: concession,
              effective_attended: attended + concession,
              attendance_percentage: pct,
              cie_marks: cie,
              classes_needed: buffer.classesNeeded,
              can_miss: buffer.canMiss,
              status: elStatus,
              risk_flag: riskFlag
            };
          });

          return { subject, students };
        }
      }
    } catch (e) {
      if (e.status) throw e;
      console.warn('[FacultyAcademicService] DB query failed, using in-memory fallback:', e.message);
    }

    return facultyMockStore.getEligibilityForSubject(subjectId);
  }

  /**
   * GET /api/faculty/me/at-risk-students
   * Real-time list of all students at-risk or detained across assigned subjects
   */
  async getAtRiskStudents(userId, identifier, role) {
    const facultyId = await this.resolveFacultyId(userId, identifier);
    const r = (role || '').toLowerCase();

    try {
      let query = `
        SELECT 
          st.usn,
          st.name AS student_name,
          st.email,
          s.subject_id,
          s.code AS subject_code,
          s.name AS subject_name,
          s.semester,
          s.section,
          COALESCE(a.classes_held, 0) AS classes_held,
          COALESCE(a.classes_attended, 0) AS classes_attended,
          COALESCE(a.concession_added, 0) AS concession_added,
          COALESCE(cm.calculated_cie, 0) AS calculated_cie,
          COALESCE(el.attendance_percentage, 0) AS attendance_percentage,
          COALESCE(el.status, 'Detained (Both)') AS status
        FROM subjects s
        JOIN students st ON st.semester = s.semester AND st.section = s.section AND st.status != 'Inactive'
        LEFT JOIN attendance a ON st.usn = a.usn AND a.subject_id = s.subject_id
        LEFT JOIN cie_marks cm ON st.usn = cm.usn AND cm.subject_id = s.subject_id
        LEFT JOIN eligibility el ON st.usn = el.usn AND el.subject_id = s.subject_id
      `;
      const params = [];

      if (r !== 'hod' && r !== 'admin') {
        params.push(facultyId);
        query += ` WHERE s.assigned_faculty_id = $1`;
      }

      query += ` ORDER BY s.code ASC, st.usn ASC`;

      const res = await db.query(query, params);
      if (res.rows.length > 0) {
        const atRiskList = [];
        res.rows.forEach(r => {
          const held = parseInt(r.classes_held, 10) || 0;
          const attended = parseInt(r.classes_attended, 10) || 0;
          const conc = parseInt(r.concession_added, 10) || 0;
          const pct = calculateAttendancePercentage(held, attended, conc);
          const cie = parseFloat(r.calculated_cie) || 0;
          const elStatus = classifyEligibility(pct, cie);
          const buffer = calculateAttendanceBuffer(held, attended, conc);

          let riskFlag = 'Eligible';
          let riskReason = '';

          if (elStatus !== 'Eligible') {
            riskFlag = 'Detained';
            riskReason = elStatus;
          } else if (pct < 80 && cie < 25) {
            riskFlag = 'At-Risk';
            riskReason = `Low Attendance (${pct}%) and CIE (${cie})`;
          } else if (pct < 80) {
            riskFlag = 'At-Risk';
            riskReason = `Attendance nearing threshold (${pct}%)`;
          } else if (cie < 25) {
            riskFlag = 'At-Risk';
            riskReason = `CIE nearing cutoff (${cie}/50)`;
          }

          if (riskFlag === 'At-Risk' || riskFlag === 'Detained') {
            atRiskList.push({
              usn: r.usn,
              student_name: r.student_name,
              email: r.email,
              subject_id: r.subject_id,
              subject_code: r.subject_code,
              subject_name: r.subject_name,
              semester: r.semester,
              section: r.section,
              classes_held: held,
              classes_attended: attended,
              concession_added: conc,
              attendance_percentage: pct,
              cie_marks: cie,
              classes_needed: buffer.classesNeeded,
              can_miss: buffer.canMiss,
              eligibility_status: elStatus,
              risk_flag: riskFlag,
              risk_reason: riskReason
            });
          }
        });

        return atRiskList;
      }
    } catch (e) {
      console.warn('[FacultyAcademicService] DB query failed, using in-memory fallback:', e.message);
    }

    return facultyMockStore.getAtRiskStudentsForFaculty(facultyId, role);
  }

  /**
   * GET /api/faculty/me/concessions
   * View all concessions for subjects assigned to this faculty
   */
  async getFacultyConcessions(userId, identifier, role) {
    const facultyId = await this.resolveFacultyId(userId, identifier);
    const r = (role || '').toLowerCase();

    try {
      let query = `
        SELECT 
          cr.request_id,
          cr.usn,
          st.name AS student_name,
          st.semester,
          st.section,
          s.subject_id,
          s.code AS course_code,
          s.name AS course_name,
          cr.from_date,
          cr.to_date,
          cr.reason,
          cr.status,
          cr.decision_reason,
          COALESCE(cr.classes_to_add, 0) AS classes_to_add,
          (cr.to_date - cr.from_date + 1) AS days,
          cr.certificate_path,
          cr.reviewed_at,
          cr.created_at,
          COALESCE(att.classes_held, 0) AS classes_held,
          COALESCE(att.classes_attended, 0) AS classes_attended,
          COALESCE(att.concession_added, 0) AS concession_added
        FROM concession_requests cr
        JOIN students st ON cr.usn = st.usn
        JOIN subjects s ON cr.subject_id = s.subject_id
        LEFT JOIN attendance att ON cr.usn = att.usn AND cr.subject_id = att.subject_id
      `;
      const params = [];

      if (r !== 'hod' && r !== 'admin') {
        params.push(facultyId);
        query += ` WHERE (s.assigned_faculty_id = $1 OR s.subject_id IN (
          SELECT subject_id FROM subject_allocations WHERE faculty_id = $1 OR assistant_faculty_id = $1
          UNION
          SELECT subject_id FROM timetable_entries WHERE faculty_id = $1 OR assistant_faculty_id = $1
        ))`;
      }

      query += ` ORDER BY cr.created_at DESC`;

      const res = await db.query(query, params);
      if (res && res.rows) {
        return res.rows.map(r => ({
          ...r,
          classes_to_add: parseInt(r.classes_to_add, 10) || 0,
          days: parseInt(r.days, 10) || 1
        }));
      }
      return [];
    } catch (e) {
      console.warn('[FacultyAcademicService] DB concessions query failed:', e.message);
      return [];
    }
  }

  /**
   * GET /api/faculty/me/concessions/:requestId
   * View single concession request details
   */
  async getConcessionById(requestId, userId, identifier, role) {
    const facultyId = await this.resolveFacultyId(userId, identifier);
    const r = (role || '').toLowerCase();

    try {
      const res = await db.query(
        `SELECT 
           cr.*,
           st.name AS student_name,
           st.semester,
           st.section,
           s.code AS course_code,
           s.name AS course_name,
           s.assigned_faculty_id,
           COALESCE(att.classes_held, 0) AS classes_held,
           COALESCE(att.classes_attended, 0) AS classes_attended,
           COALESCE(att.concession_added, 0) AS concession_added
         FROM concession_requests cr
         JOIN students st ON cr.usn = st.usn
         JOIN subjects s ON cr.subject_id = s.subject_id
         LEFT JOIN attendance att ON cr.usn = att.usn AND cr.subject_id = att.subject_id
         WHERE cr.request_id = $1`,
        [requestId]
      );

      if (res.rows.length > 0) {
        const concession = res.rows[0];
        if (r !== 'hod' && r !== 'admin' && concession.assigned_faculty_id !== facultyId) {
          const err = new Error('Access denied: You are not assigned to this course.');
          err.status = 403;
          throw err;
        }
        return concession;
      }
    } catch (e) {
      if (e.status) throw e;
      console.warn('[FacultyAcademicService] DB concession query failed:', e.message);
    }

    const err = new Error('Concession request not found');
    err.status = 404;
    throw err;
  }

  /**
   * POST /api/faculty/me/concessions/:requestId/apply
   * One-click adjustment to apply approved concessions directly to attendance and eligibility
   */
  async applyConcession(requestId, userId, identifier, role) {
    const facultyId = await this.resolveFacultyId(userId, identifier);
    const r = (role || '').toLowerCase();

    // Fetch concession request first
    let concession = null;
    try {
      const res = await db.query(
        `SELECT cr.*, s.assigned_faculty_id 
         FROM concession_requests cr
         JOIN subjects s ON cr.subject_id = s.subject_id
         WHERE cr.request_id = $1`,
        [requestId]
      );
      if (res.rows.length > 0) {
        concession = res.rows[0];
      }
    } catch (e) {
      console.warn('[FacultyAcademicService] Concession lookup error:', e.message);
    }

    if (!concession) {
      const err = new Error('Concession request not found');
      err.status = 404;
      throw err;
    }

    // Ownership check
    if (r !== 'hod' && r !== 'admin') {
      if (concession.assigned_faculty_id && concession.assigned_faculty_id !== facultyId) {
        const err = new Error('Access denied: You can only apply concessions for your assigned subjects.');
        err.status = 403;
        throw err;
      }
    }

    // Strictly enforce: Status must be Approved
    const currentStatus = (concession.status || '').toUpperCase();
    if (currentStatus !== 'APPROVED') {
      const err = new Error(`Cannot apply concession: request status is '${concession.status}'. Only requests with status 'Approved' by HOD can be applied.`);
      err.status = 400;
      throw err;
    }

    const { usn, subject_id, classes_to_add } = concession;
    const toAdd = Math.max(1, parseInt(classes_to_add, 10) || 1);

    try {
      const client = await db.pool.connect();
      try {
        await client.query('BEGIN');

        // Increment concession_added in attendance
        const attRes = await client.query(
          `UPDATE attendance
           SET concession_added = concession_added + $1
           WHERE usn = $2 AND subject_id = $3
           RETURNING *`,
          [toAdd, usn, subject_id]
        );

        let attRecord = attRes.rows[0];
        if (!attRecord) {
          // If no existing attendance record, insert
          const insRes = await client.query(
            `INSERT INTO attendance (usn, subject_id, classes_held, classes_attended, concession_added)
             VALUES ($1, $2, 45, 30, $3)
             RETURNING *`,
            [usn, subject_id, toAdd]
          );
          attRecord = insRes.rows[0];
        }

        // Update concession_requests status
        await client.query(
          `UPDATE concession_requests
           SET status = 'Attendance Updated'
           WHERE request_id = $1`,
          [requestId]
        );

        // Recalculate eligibility
        const pct = calculateAttendancePercentage(
          attRecord.classes_held,
          attRecord.classes_attended,
          attRecord.concession_added
        );

        const cieRes = await client.query(
          `SELECT calculated_cie FROM cie_marks WHERE usn = $1 AND subject_id = $2`,
          [usn, subject_id]
        );
        const cieScore = parseFloat(cieRes.rows[0]?.calculated_cie) || 0;
        const elStatus = classifyEligibility(pct, cieScore);

        await client.query(
          `INSERT INTO eligibility (usn, subject_id, attendance_percentage, cie_marks, status, last_evaluated)
           VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
           ON CONFLICT (usn, subject_id) DO UPDATE
           SET attendance_percentage = EXCLUDED.attendance_percentage,
               status = EXCLUDED.status,
               last_evaluated = CURRENT_TIMESTAMP`,
          [usn, subject_id, pct, cieScore, elStatus]
        );

        await client.query('COMMIT');

        // Also update in-memory store so states sync
        facultyMockStore.applyConcession(requestId, identifier);

        return {
          success: true,
          message: `Successfully applied concession of ${toAdd} class(es) for ${usn}. Attendance percentage updated to ${pct}%.`,
          data: {
            request_id: requestId,
            usn,
            subject_id,
            status: 'Attendance Updated',
            classes_added: toAdd,
            new_attendance_percentage: pct,
            new_eligibility_status: elStatus
          }
        };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } catch (e) {
      if (e.status) throw e;
      console.error('[FacultyAcademicService] DB concession update failed:', e.message);
      const err = new Error(e.message || 'Failed to apply concession to database');
      err.status = 500;
      throw err;
    }
  }
}

module.exports = new FacultyAcademicService();

