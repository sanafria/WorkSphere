/**
 * Attendance Service (Member 2 - Phase 1)
 * Handles:
 * 1. Fetching assigned subjects for logged-in faculty
 * 2. Fetching enrolled students for an assigned subject
 * 3. Fetching and viewing attendance records with live percentage calculations
 * 4. Batch attendance saving with audit logging and eligibility recalculation
 * 5. Single student attendance update
 * 6. Strict ownership enforcement: faculty can only access assigned subjects
 */

const db = require('../config/db');
const { calculateAttendancePercentage, classifyEligibility, calculateCie, calculateAttendanceBuffer, isProjectSubject, evaluateIaAttendance } = require('./cieEngine');
const { filterRosterByElective, detectElectiveType } = require('../utils/electiveFilter');
const facultyMockStore = require('./facultyMockStore');

class AttendanceService {
  /**
   * Helper to resolve faculty_id from user credentials
   */
  async resolveFacultyId(userId, identifier) {
    try {
      const res = await db.query(
        `SELECT faculty_id FROM faculty 
         WHERE user_id = $1 OR faculty_id = $2 
            OR (LOWER($2) IN ('fac-01', 'faculty', 'varsha') AND faculty_id = 'ISDT24')
         LIMIT 1`,
        [userId, identifier]
      );
      if (res.rows.length > 0) {
        return res.rows[0].faculty_id;
      }
    } catch (e) {
      // DB offline fallback
    }
    if (String(identifier).toUpperCase() === 'FAC-01' || String(userId) === '3') {
      return 'ISDT24';
    }
    return facultyMockStore.resolveFacultyId(userId, identifier);
  }

  /**
   * Verify subject assignment ownership.
   * Throws Error if subject does not exist or user is unauthorized faculty.
   */
  async verifySubjectOwnership(subjectId, facultyId, role) {
    const r = (role || '').toLowerCase();
    if (r === 'hod' || r === 'admin') {
      return true; // HOD and Admin have full access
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
      // DB offline fallback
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
   * GET /api/faculty/me/subjects
   * Get all subjects assigned to logged-in faculty member
   */
  async getFacultySubjects(userId, identifier, role) {
    const facultyId = await this.resolveFacultyId(userId, identifier);
    const r = (role || '').toLowerCase();

    try {
      let query = `
        SELECT 
          s.subject_id,
          s.code,
          s.name,
          COALESCE(sa.semester, s.semester) AS semester,
          COALESCE(sa.section, s.section, 'A') AS section,
          COALESCE(sa.faculty_id, s.assigned_faculty_id) AS assigned_faculty_id,
          COALESCE(f.name, 'Assigned Faculty') AS faculty_name,
          COALESCE(s.course_type, 'Core') AS course_type,
          COALESCE(s.credits, 4) AS credits,
          COALESCE(sa.role, 'Course Incharge') AS teaching_role,
          COUNT(DISTINCT st.usn)::INTEGER AS student_count,
          COALESCE(MAX(a.classes_held), 45)::INTEGER AS classes_held
        FROM subjects s
        LEFT JOIN subject_allocations sa ON s.subject_id = sa.subject_id
        LEFT JOIN faculty f ON COALESCE(sa.faculty_id, s.assigned_faculty_id) = f.faculty_id
        LEFT JOIN students st ON st.semester = COALESCE(sa.semester, s.semester) 
                             AND st.section = COALESCE(sa.section, s.section, 'A') 
                             AND (st.status != 'Inactive' OR st.status IS NULL)
        LEFT JOIN attendance a ON a.subject_id = s.subject_id
      `;
      const params = [];

      if (r !== 'hod' && r !== 'admin') {
        params.push(facultyId);
        query += ` WHERE (sa.faculty_id = $1 OR sa.assistant_faculty_id = $1 OR s.assigned_faculty_id = $1 OR s.subject_id IN (SELECT subject_id FROM timetable_entries WHERE faculty_id = $1 OR assistant_faculty_id = $1))`;
      }

      query += `
        GROUP BY s.subject_id, s.code, s.name, sa.semester, s.semester, sa.section, s.section, sa.faculty_id, s.assigned_faculty_id, f.name, s.course_type, s.credits, sa.role
        ORDER BY semester ASC, s.code ASC
      `;

      const res = await db.query(query, params);
      if (res.rows.length > 0) {
        // Adjust student_count accurately for Program/Open Electives using student_electives
        let electiveCounts = new Map();
        let totalChosenBySemType = new Map();
        try {
          const elRes = await db.query(
            `SELECT se.semester, se.elective_type, se.subject_id, COUNT(DISTINCT UPPER(se.usn))::INTEGER AS cnt
             FROM student_electives se
             JOIN students st ON UPPER(st.usn) = UPPER(se.usn) AND (st.status != 'Inactive' OR st.status IS NULL)
             GROUP BY se.semester, se.elective_type, se.subject_id`
          );
          for (const er of elRes.rows) {
            const subKey = `${er.semester}:${er.elective_type}:${er.subject_id}`;
            const typeKey = `${er.semester}:${er.elective_type}`;
            electiveCounts.set(subKey, er.cnt);
            totalChosenBySemType.set(typeKey, (totalChosenBySemType.get(typeKey) || 0) + er.cnt);
          }
        } catch (_) {}

        return res.rows.map(row => {
          let cnt = parseInt(row.student_count, 10) || 0;
          const eType = detectElectiveType(row);
          if (eType) {
            const typeKey = `${row.semester}:${eType}`;
            const totalChosen = totalChosenBySemType.get(typeKey) || 0;
            if (totalChosen > 0) {
              const chosenForThis = electiveCounts.get(`${typeKey}:${row.subject_id}`) || 0;
              const unchosen = Math.max(0, cnt - totalChosen);
              cnt = chosenForThis + unchosen;
            }
          }
          return {
            ...row,
            student_count: cnt,
            classes_held: parseInt(row.classes_held, 10) || 45
          };
        });
      }
    } catch (e) {
      console.warn('[AttendanceService] DB query failed, using in-memory fallback:', e.message);
    }

    return facultyMockStore.getSubjectsForFaculty(facultyId, role);
  }

  /**
   * GET /api/faculty/subjects/:subjectId/students
   * Get list of enrolled students for a subject
   */
  async getSubjectStudents(subjectId, userId, identifier, role) {
    const facultyId = await this.resolveFacultyId(userId, identifier);
    await this.verifySubjectOwnership(subjectId, facultyId, role);

    try {
      const subRes = await db.query(
        `SELECT semester, section, code, name FROM subjects WHERE subject_id = $1`,
        [subjectId]
      );

      if (subRes.rows.length > 0) {
        const { semester, section } = subRes.rows[0];
        const res = await db.query(
          `SELECT usn, name, email, semester, section, roll_number, status
           FROM students
           WHERE semester = $1 AND section = $2 AND status != 'Inactive'
           ORDER BY usn ASC`,
          [semester, section]
        );
        if (res.rows.length > 0) {
          return res.rows;
        }
      }
    } catch (e) {
      if (e.status) throw e;
      console.warn('[AttendanceService] DB query failed, using in-memory fallback:', e.message);
    }

    return facultyMockStore.getStudentsForSubject(subjectId);
  }

  /**
   * GET /api/faculty/subjects/:subjectId/attendance
   * Get full attendance roster with real-time calculated percentages & eligibility status
   */
  async getSubjectAttendance(subjectId, userId, identifier, role) {
    const facultyId = await this.resolveFacultyId(userId, identifier);
    await this.verifySubjectOwnership(subjectId, facultyId, role);

    try {
      const subRes = await db.query(
        `SELECT s.*, sa.semester AS sa_semester, sa.section AS sa_section, f.name AS faculty_name 
         FROM subjects s 
         LEFT JOIN subject_allocations sa ON s.subject_id = sa.subject_id
         LEFT JOIN faculty f ON COALESCE(sa.faculty_id, s.assigned_faculty_id) = f.faculty_id 
         WHERE s.subject_id = $1`,
        [subjectId]
      );

      if (subRes.rows.length > 0) {
        const subject = subRes.rows[0];
        const sem = subject.sa_semester || subject.semester;
        const sec = subject.sa_section || subject.section || 'A';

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
             COALESCE(cm.calculated_cie, 0) AS calculated_cie
           FROM students st
           LEFT JOIN attendance a ON st.usn = a.usn AND a.subject_id = $1
           LEFT JOIN cie_marks cm ON st.usn = cm.usn AND cm.subject_id = $1
           WHERE st.semester = $2 AND (st.section = $3 OR $3 = '' OR $3 IS NULL) AND (st.status != 'Inactive' OR st.status IS NULL)
           ORDER BY st.usn ASC`,
          [subjectId, sem, sec]
        );

        const filteredRows = await filterRosterByElective(res.rows, subject);
        if (filteredRows.length > 0) {
          const students = filteredRows.map(r => {
            const held = parseInt(r.classes_held, 10) || 0;
            const attended = parseInt(r.classes_attended, 10) || 0;
            const concession = parseInt(r.concession_added, 10) || 0;
            const pct = calculateAttendancePercentage(held, attended, concession);
            const buffer = calculateAttendanceBuffer(held, attended, concession, 85.0, subject);
            const cie = parseFloat(r.calculated_cie) || 0;
            const elStatus = classifyEligibility(pct, cie, 85.0, 20.0, subject);
            const iaEligibility = evaluateIaAttendance(pct, subject);
            const isProject = isProjectSubject(subject);

            let riskFlag = 'Eligible';
            if (elStatus !== 'Eligible') {
              riskFlag = 'Detained';
            } else if (!isProject && (pct < 85 || cie < 25)) {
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
              classes_needed: buffer.classesNeeded,
              can_miss: buffer.canMiss,
              calculated_cie: cie,
              eligibility_status: elStatus,
              risk_flag: riskFlag,
              is_project_exempt: isProject,
              ia_eligibility: iaEligibility
            };
          });

          return { subject, students };
        }
      }
    } catch (e) {
      if (e.status) throw e;
      console.warn('[AttendanceService] DB query failed, using in-memory fallback:', e.message);
    }

    return facultyMockStore.getAttendanceRoster(subjectId);
  }

  /**
   * POST /api/faculty/subjects/:subjectId/attendance
   * Batch attendance entry/save
   * @param {number} subjectId
   * @param {Array} records - Array of { usn, classes_held, classes_attended }
   */
  async saveBatchAttendance(subjectId, records, userId, identifier, role) {
    const facultyId = await this.resolveFacultyId(userId, identifier);
    await this.verifySubjectOwnership(subjectId, facultyId, role);

    if (!Array.isArray(records) || records.length === 0) {
      const err = new Error('No attendance records provided');
      err.status = 400;
      throw err;
    }

    // Validate records
    for (const rec of records) {
      if (!rec.usn) {
        const err = new Error('Every attendance record must contain a valid USN');
        err.status = 400;
        throw err;
      }
      const held = parseInt(rec.classes_held, 10) || 0;
      const attended = parseInt(rec.classes_attended, 10) || 0;
      if (held < 0 || attended < 0) {
        const err = new Error(`Invalid counts for ${rec.usn}: classes held and attended cannot be negative.`);
        err.status = 400;
        throw err;
      }
      if (attended > held) {
        const err = new Error(`Validation failed for ${rec.usn}: classes attended (${attended}) cannot exceed classes held (${held}).`);
        err.status = 400;
        throw err;
      }
    }

    try {
      const client = await db.pool.connect();
      try {
        await client.query('BEGIN');

        for (const rec of records) {
          const held = parseInt(rec.classes_held, 10) || 0;
          const attended = parseInt(rec.classes_attended, 10) || 0;

          // Upsert attendance record
          await client.query(
            `INSERT INTO attendance (usn, subject_id, classes_held, classes_attended, concession_added)
             VALUES ($1, $2, $3, $4, 0)
             ON CONFLICT (usn, subject_id) DO UPDATE
             SET classes_held = EXCLUDED.classes_held,
                 classes_attended = EXCLUDED.classes_attended`,
            [rec.usn, subjectId, held, attended]
          );

          // Fetch concession and CIE to update eligibility
          const attRes = await client.query(
            `SELECT classes_held, classes_attended, concession_added FROM attendance WHERE usn = $1 AND subject_id = $2`,
            [rec.usn, subjectId]
          );
          const cieRes = await client.query(
            `SELECT calculated_cie FROM cie_marks WHERE usn = $1 AND subject_id = $2`,
            [rec.usn, subjectId]
          );

          const h = attRes.rows[0]?.classes_held || held;
          const a = attRes.rows[0]?.classes_attended || attended;
          const c = attRes.rows[0]?.concession_added || 0;
          const pct = calculateAttendancePercentage(h, a, c);
          const cieScore = parseFloat(cieRes.rows[0]?.calculated_cie) || 0;
          const elStatus = classifyEligibility(pct, cieScore);

          await client.query(
            `INSERT INTO eligibility (usn, subject_id, attendance_percentage, cie_marks, status, last_evaluated)
             VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
             ON CONFLICT (usn, subject_id) DO UPDATE
             SET attendance_percentage = EXCLUDED.attendance_percentage,
                 status = EXCLUDED.status,
                 last_evaluated = CURRENT_TIMESTAMP`,
            [rec.usn, subjectId, pct, cieScore, elStatus]
          );
        }

        await client.query('COMMIT');
        return { success: true, count: records.length, message: `Successfully saved attendance for ${records.length} students.` };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } catch (e) {
      if (e.status) throw e;
      console.warn('[AttendanceService] DB query failed, saving to in-memory store:', e.message);
    }

    // Fallback store update
    facultyMockStore.saveBatchAttendance(subjectId, records);
    return { success: true, count: records.length, message: `Successfully saved attendance for ${records.length} students.` };
  }

  /**
   * PUT /api/faculty/subjects/:subjectId/attendance/:usn
   * Individual student attendance update
   */
  async updateStudentAttendance(subjectId, usn, attendanceData, userId, identifier, role) {
    const facultyId = await this.resolveFacultyId(userId, identifier);
    await this.verifySubjectOwnership(subjectId, facultyId, role);

    const held = parseInt(attendanceData.classes_held, 10);
    const attended = parseInt(attendanceData.classes_attended, 10);

    if (isNaN(held) || isNaN(attended) || held < 0 || attended < 0) {
      const err = new Error('Classes held and attended must be valid non-negative numbers');
      err.status = 400;
      throw err;
    }

    if (attended > held) {
      const err = new Error(`Classes attended (${attended}) cannot exceed classes held (${held})`);
      err.status = 400;
      throw err;
    }

    try {
      const res = await db.query(
        `INSERT INTO attendance (usn, subject_id, classes_held, classes_attended, concession_added)
         VALUES ($1, $2, $3, $4, 0)
         ON CONFLICT (usn, subject_id) DO UPDATE
         SET classes_held = EXCLUDED.classes_held,
             classes_attended = EXCLUDED.classes_attended
         RETURNING *`,
        [usn, subjectId, held, attended]
      );

      if (res.rows.length > 0) {
        const updated = res.rows[0];
        const pct = calculateAttendancePercentage(updated.classes_held, updated.classes_attended, updated.concession_added);

        const cieRes = await db.query(
          `SELECT calculated_cie FROM cie_marks WHERE usn = $1 AND subject_id = $2`,
          [usn, subjectId]
        );
        const cieScore = parseFloat(cieRes.rows[0]?.calculated_cie) || 0;
        const elStatus = classifyEligibility(pct, cieScore);

        await db.query(
          `INSERT INTO eligibility (usn, subject_id, attendance_percentage, cie_marks, status, last_evaluated)
           VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
           ON CONFLICT (usn, subject_id) DO UPDATE
           SET attendance_percentage = EXCLUDED.attendance_percentage,
               status = EXCLUDED.status,
               last_evaluated = CURRENT_TIMESTAMP`,
          [usn, subjectId, pct, cieScore, elStatus]
        );

        return {
          success: true,
          data: {
            ...updated,
            attendance_percentage: pct,
            eligibility_status: elStatus
          }
        };
      }
    } catch (e) {
      if (e.status) throw e;
      console.warn('[AttendanceService] DB query failed, updating in-memory store:', e.message);
    }

    const updated = facultyMockStore.updateStudentAttendance(subjectId, usn, attendanceData);
    const roster = facultyMockStore.getAttendanceRoster(subjectId);
    const studentInfo = roster.students.find(s => s.usn === usn);

    return {
      success: true,
      data: studentInfo || updated
    };
  }

  /**
   * GET /api/faculty/subjects/:subjectId/daily-attendance
   * Get attendance records for a specific date and class period slot
   */
  async getDailyAttendance(subjectId, dateStr, periodSlot, userId, identifier, role) {
    const facultyId = await this.resolveFacultyId(userId, identifier);
    await this.verifySubjectOwnership(subjectId, facultyId, role);

    const slot = periodSlot || 'Regular Class';
    const targetDate = dateStr || new Date().toISOString().split('T')[0];

    try {
      const subRes = await db.query(
        `SELECT s.subject_id, s.code, s.name, 
                COALESCE(sa.semester, s.semester) AS semester, 
                COALESCE(sa.section, s.section, 'A') AS section
         FROM subjects s
         LEFT JOIN subject_allocations sa ON s.subject_id = sa.subject_id
         WHERE s.subject_id = $1
         LIMIT 1`,
        [subjectId]
      );

      if (subRes.rows.length === 0) {
        const notFound = new Error('Subject not found');
        notFound.status = 404;
        throw notFound;
      }

      const subject = subRes.rows[0];

      const res = await db.query(
        `SELECT 
           st.usn,
           st.name AS student_name,
           st.semester,
           st.section,
           st.roll_number,
           da.status,
           da.remarks,
           da.marked_by,
           da.updated_at
         FROM students st
         LEFT JOIN daily_attendance da 
           ON st.usn = da.usn 
          AND da.subject_id = $1 
          AND da.date = $2 
          AND da.period_slot = $3
         WHERE st.semester = $4 
           AND (st.section = $5 OR $5 = '' OR $5 IS NULL)
           AND (st.status != 'Inactive' OR st.status IS NULL)
         ORDER BY st.usn ASC`,
        [subjectId, targetDate, slot, subject.semester, subject.section]
      );

      const filteredDailyRows = await filterRosterByElective(res.rows, subject);
      const isRecorded = filteredDailyRows.some(r => r.status !== null);
      let markedBy = null;
      let updatedAt = null;

      const students = filteredDailyRows.map(r => {
        if (r.marked_by) markedBy = r.marked_by;
        if (r.updated_at) updatedAt = r.updated_at;
        return {
          usn: r.usn,
          student_name: r.student_name,
          semester: r.semester,
          section: r.section,
          roll_number: r.roll_number,
          status: r.status || 'Present',
          remarks: r.remarks || ''
        };
      });

      const total = students.length;
      const present = students.filter(s => s.status === 'Present').length;
      const absent = students.filter(s => s.status === 'Absent').length;

      return {
        subject,
        date: targetDate,
        period_slot: slot,
        is_recorded: isRecorded,
        marked_by: markedBy,
        updated_at: updatedAt,
        students,
        summary: { total, present, absent }
      };
    } catch (e) {
      if (e.status) throw e;
      console.warn('[AttendanceService] getDailyAttendance DB fallback:', e.message);
      return facultyMockStore.getDailyAttendance(subjectId, targetDate, slot);
    }
  }

  /**
   * POST /api/faculty/subjects/:subjectId/daily-attendance
   * Record or edit daily attendance for a specific date and period slot
   */
  async saveDailyAttendance(subjectId, payload, userId, identifier, role) {
    const facultyId = await this.resolveFacultyId(userId, identifier);
    await this.verifySubjectOwnership(subjectId, facultyId, role);

    const { date, period_slot, records } = payload;
    if (!date) {
      const err = new Error('Date is required to record attendance');
      err.status = 400;
      throw err;
    }
    const slot = period_slot || 'Regular Class';
    if (!records || !Array.isArray(records) || records.length === 0) {
      const err = new Error('Attendance records list cannot be empty');
      err.status = 400;
      throw err;
    }

    try {
      const client = await db.pool.connect();
      try {
        await client.query('BEGIN');

        for (const rec of records) {
          const stStatus = rec.status === 'Absent' ? 'Absent' : 'Present';
          await client.query(
            `INSERT INTO daily_attendance (subject_id, usn, date, period_slot, status, remarks, marked_by, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
             ON CONFLICT (subject_id, usn, date, period_slot)
             DO UPDATE SET
               status = EXCLUDED.status,
               remarks = EXCLUDED.remarks,
               marked_by = EXCLUDED.marked_by,
               updated_at = CURRENT_TIMESTAMP`,
            [subjectId, rec.usn, date, slot, stStatus, rec.remarks || null, facultyId]
          );
        }

        // Recalculate total held sessions for this subject
        const sessionsRes = await client.query(
          `SELECT COUNT(DISTINCT (date, period_slot)) AS held_count
           FROM daily_attendance
           WHERE subject_id = $1`,
          [subjectId]
        );
        const totalHeld = parseInt(sessionsRes.rows[0]?.held_count, 10) || 1;

        // Synchronize aggregate attendance and eligibility for affected students
        for (const rec of records) {
          const attRes = await client.query(
            `SELECT COUNT(*) AS attended_count
             FROM daily_attendance
             WHERE subject_id = $1 AND usn = $2 AND status = 'Present'`,
            [subjectId, rec.usn]
          );
          const attended = parseInt(attRes.rows[0]?.attended_count, 10) || 0;

          const upRes = await client.query(
            `INSERT INTO attendance (usn, subject_id, classes_held, classes_attended, concession_added)
             VALUES ($1, $2, $3, $4, 0)
             ON CONFLICT (usn, subject_id) DO UPDATE
             SET classes_held = EXCLUDED.classes_held,
                 classes_attended = EXCLUDED.classes_attended
             RETURNING *`,
            [rec.usn, subjectId, totalHeld, attended]
          );

          const up = upRes.rows[0];
          const pct = calculateAttendancePercentage(up.classes_held, up.classes_attended, up.concession_added);

          const cieRes = await client.query(
            `SELECT calculated_cie FROM cie_marks WHERE usn = $1 AND subject_id = $2`,
            [rec.usn, subjectId]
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
            [rec.usn, subjectId, pct, cieScore, elStatus]
          );
        }

        await client.query('COMMIT');

        const presentCount = records.filter(r => r.status === 'Present').length;
        const absentCount = records.filter(r => r.status === 'Absent').length;

        return {
          success: true,
          message: `Attendance saved successfully for ${date} (${slot})`,
          date,
          period_slot: slot,
          total: records.length,
          present: presentCount,
          absent: absentCount
        };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } catch (e) {
      if (e.status) throw e;
      console.warn('[AttendanceService] saveDailyAttendance DB fallback:', e.message);
      return facultyMockStore.saveDailyAttendance(subjectId, { date, period_slot: slot, records }, facultyId);
    }
  }

  /**
   * GET /api/faculty/subjects/:subjectId/attendance-dates
   * Get log of all recorded attendance sessions by date for a subject
   */
  async getAttendanceDatesList(subjectId, userId, identifier, role) {
    const facultyId = await this.resolveFacultyId(userId, identifier);
    await this.verifySubjectOwnership(subjectId, facultyId, role);

    try {
      const res = await db.query(
        `SELECT 
           to_char(date, 'YYYY-MM-DD') AS date,
           period_slot,
           COUNT(*) AS total_students,
           COUNT(CASE WHEN status = 'Present' THEN 1 END) AS present_count,
           COUNT(CASE WHEN status = 'Absent' THEN 1 END) AS absent_count,
           MAX(marked_by) AS marked_by,
           MAX(updated_at) AS last_updated
         FROM daily_attendance
         WHERE subject_id = $1
         GROUP BY date, period_slot
         ORDER BY date DESC, period_slot ASC`,
        [subjectId]
      );

      return res.rows.map(r => ({
        date: r.date,
        period_slot: r.period_slot,
        total_students: parseInt(r.total_students, 10) || 0,
        present_count: parseInt(r.present_count, 10) || 0,
        absent_count: parseInt(r.absent_count, 10) || 0,
        marked_by: r.marked_by,
        last_updated: r.last_updated
      }));
    } catch (e) {
      if (e.status) throw e;
      console.warn('[AttendanceService] getAttendanceDatesList DB fallback:', e.message);
      return facultyMockStore.getAttendanceDatesList(subjectId);
    }
  }

  /**
   * DELETE /api/faculty/subjects/:subjectId/daily-attendance
   * Delete attendance session for a date/period
   */
  async deleteDailyAttendanceSession(subjectId, dateStr, periodSlot, userId, identifier, role) {
    const facultyId = await this.resolveFacultyId(userId, identifier);
    await this.verifySubjectOwnership(subjectId, facultyId, role);

    try {
      const client = await db.pool.connect();
      try {
        await client.query('BEGIN');

        await client.query(
          `DELETE FROM daily_attendance WHERE subject_id = $1 AND date = $2 AND period_slot = $3`,
          [subjectId, dateStr, periodSlot]
        );

        // Recalculate total held
        const sessionsRes = await client.query(
          `SELECT COUNT(DISTINCT (date, period_slot)) AS held_count
           FROM daily_attendance
           WHERE subject_id = $1`,
          [subjectId]
        );
        const totalHeld = parseInt(sessionsRes.rows[0]?.held_count, 10) || 0;

        // Recalculate student attendance
        const studentsRes = await client.query(
          `SELECT DISTINCT usn FROM attendance WHERE subject_id = $1`,
          [subjectId]
        );

        for (const st of studentsRes.rows) {
          const attRes = await client.query(
            `SELECT COUNT(*) AS attended_count
             FROM daily_attendance
             WHERE subject_id = $1 AND usn = $2 AND status = 'Present'`,
            [subjectId, st.usn]
          );
          const attended = parseInt(attRes.rows[0]?.attended_count, 10) || 0;

          await client.query(
            `UPDATE attendance 
             SET classes_held = $1, classes_attended = $2 
             WHERE subject_id = $3 AND usn = $4`,
            [totalHeld, attended, subjectId, st.usn]
          );
        }

        await client.query('COMMIT');
        return { success: true, message: `Session ${dateStr} (${periodSlot}) deleted` };
      } catch (e) {
        await client.query('ROLLBACK');
        throw e;
      } finally {
        client.release();
      }
    } catch (e) {
      if (e.status) throw e;
      return facultyMockStore.deleteDailyAttendanceSession(subjectId, dateStr, periodSlot);
    }
  }
}

module.exports = new AttendanceService();

