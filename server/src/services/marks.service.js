/**
 * Marks & Attendance Service (Person 1 & Person 2 - Phase 3)
 * Handles:
 * 1. Fetching roster marks entry sheet for a subject
 * 2. High-speed bulk saving of marks and attendance (< 5 seconds for 100 students)
 * 3. Dynamic CIE calculation and 4-state eligibility classification
 * 4. Detention notifications on status transition
 * 5. Detention register query engine
 */

const db = require('../config/db');
const { calculateCie, calculateAttendancePercentage, classifyEligibility, normalizeIaDetail } = require('./cieEngine');
const { filterRosterByElective } = require('../utils/electiveFilter');
const { logAuditEvent } = require('../middleware/auditLogger');

class MarksService {
  /**
   * Fetch subject roster with existing attendance and marks for grading grid
   */
  async getSubjectRoster(subjectId, facultyId = null) {
    // Verify subject exists
    const subjectRes = await db.query(
      `SELECT s.*, f.name AS faculty_name, f.email AS faculty_email 
       FROM subjects s
       LEFT JOIN faculty f ON s.assigned_faculty_id = f.faculty_id
       WHERE s.subject_id = $1`,
      [subjectId]
    );

    if (subjectRes.rows.length === 0) {
      throw new Error('Subject not found');
    }

    const subject = subjectRes.rows[0];

    // If facultyId is specified, check permission (unless HOD/Admin)
    if (facultyId && subject.assigned_faculty_id && subject.assigned_faculty_id !== facultyId) {
      // Optional check handled at controller level
    }

    // Get all students enrolled in this semester/section with their attendance and marks
    const rosterRes = await db.query(
      `SELECT 
         st.usn,
         st.name AS student_name,
         st.email AS student_email,
         st.semester,
         st.section,
         COALESCE(att.classes_held, 0) AS classes_held,
         COALESCE(att.classes_attended, 0) AS classes_attended,
         COALESCE(att.concession_added, 0) AS concession_added,
         COALESCE(m.ia1, 0) AS ia1,
         COALESCE(m.ia2, 0) AS ia2,
         COALESCE(m.ia3, 0) AS ia3,
         COALESCE(m.cta, 0) AS cta,
         COALESCE(m.calculated_cie, 0) AS calculated_cie,
         COALESCE(m.ia_details, '{}'::jsonb) AS ia_details,
         COALESCE(el.attendance_percentage, 0) AS attendance_percentage,
         COALESCE(el.cie_marks, 0) AS eligibility_cie,
         COALESCE(el.status, 'Detained (Both)') AS eligibility_status
       FROM students st
       LEFT JOIN attendance att ON st.usn = att.usn AND att.subject_id = $1
       LEFT JOIN cie_marks m ON st.usn = m.usn AND m.subject_id = $1
       LEFT JOIN eligibility el ON st.usn = el.usn AND el.subject_id = $1
       WHERE st.semester = $2 AND st.section = $3 AND st.status != 'Inactive'
       ORDER BY st.usn ASC`,
      [subjectId, subject.semester, subject.section]
    );

    const filteredStudents = await filterRosterByElective(rosterRes.rows, subject);
    return {
      subject,
      students: filteredStudents
    };
  }

  /**
   * Bulk save attendance and marks for a subject
   * @param {number} subjectId
   * @param {Array} records - Array of { usn, classes_held, classes_attended, ia1, ia2, ia3, cta }
   * @param {string} userIdentifier
   */
  async saveBatchMarks(subjectId, records = [], userIdentifier = 'SYSTEM') {
    if (!Array.isArray(records) || records.length === 0) {
      throw new Error('No records provided for save');
    }

    // Load global thresholds from config
    const configRes = await db.query('SELECT config_key, config_value FROM config_parameters');
    let minAttendance = 75.0;
    let minCie = 20.0;
    configRes.rows.forEach(r => {
      if (r.config_key === 'min_attendance_percentage') minAttendance = parseFloat(r.config_value);
      if (r.config_key === 'min_cie_marks') minCie = parseFloat(r.config_value);
    });

    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      const updatedRecords = [];
      const newlyDetainedStudents = [];

      for (const item of records) {
        const usn = item.usn.trim();
        const classesHeld = Math.max(0, parseInt(item.classes_held, 10) || 0);
        const classesAttended = Math.max(0, parseInt(item.classes_attended, 10) || 0);
        const rawDetails = (item.ia_details && typeof item.ia_details === 'object') ? item.ia_details : {};
        const n1 = normalizeIaDetail(rawDetails.ia1, item.ia1);
        const n2 = normalizeIaDetail(rawDetails.ia2, item.ia2);
        const n3 = normalizeIaDetail(rawDetails.ia3, item.ia3);
        const ia1 = n1.score;
        const ia2 = n2.score;
        const ia3 = n3.score;
        const cta = Math.max(0, Math.min(10, parseFloat(item.cta) || 0));
        const cleanDetails = {
          ...(n1.detail ? { ia1: n1.detail } : {}),
          ...(n2.detail ? { ia2: n2.detail } : {}),
          ...(n3.detail ? { ia3: n3.detail } : {})
        };

        // Get concession_added if existing
        const curAtt = await client.query(
          `SELECT concession_added FROM attendance WHERE usn = $1 AND subject_id = $2`,
          [usn, subjectId]
        );
        const concessionAdded = curAtt.rows[0] ? parseInt(curAtt.rows[0].concession_added, 10) || 0 : 0;

        if (classesAttended + concessionAdded > classesHeld && classesHeld > 0) {
          throw new Error(`Student ${usn}: Classes attended (${classesAttended} + ${concessionAdded}) cannot exceed classes held (${classesHeld})`);
        }

        // Upsert Attendance
        await client.query(
          `INSERT INTO attendance (usn, subject_id, classes_held, classes_attended, concession_added)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (usn, subject_id) DO UPDATE
           SET classes_held = EXCLUDED.classes_held,
               classes_attended = EXCLUDED.classes_attended`,
          [usn, subjectId, classesHeld, classesAttended, concessionAdded]
        );

        // Calculate CIE
        const calculatedCie = calculateCie(ia1, ia2, ia3, cta);

        // Upsert CIE marks + question-wise & Absent breakdown
        await client.query(
          `INSERT INTO cie_marks (usn, subject_id, ia1, ia2, ia3, cta, calculated_cie, ia_details)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)
           ON CONFLICT (usn, subject_id) DO UPDATE
           SET ia1 = EXCLUDED.ia1,
               ia2 = EXCLUDED.ia2,
               ia3 = EXCLUDED.ia3,
               cta = EXCLUDED.cta,
               calculated_cie = EXCLUDED.calculated_cie,
               ia_details = EXCLUDED.ia_details`,
          [usn, subjectId, ia1, ia2, ia3, cta, calculatedCie, JSON.stringify(cleanDetails)]
        );

        // Calculate Attendance Percentage and Eligibility
        const attendancePct = calculateAttendancePercentage(classesHeld, classesAttended, concessionAdded);
        const eligibilityStatus = classifyEligibility(attendancePct, calculatedCie, minAttendance, minCie);

        // Check previous eligibility status for notification triggers
        const prevEl = await client.query(
          `SELECT status FROM eligibility WHERE usn = $1 AND subject_id = $2`,
          [usn, subjectId]
        );
        const prevStatus = prevEl.rows[0] ? prevEl.rows[0].status : null;

        await client.query(
          `INSERT INTO eligibility (usn, subject_id, attendance_percentage, cie_marks, status, last_evaluated)
           VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
           ON CONFLICT (usn, subject_id) DO UPDATE
           SET attendance_percentage = EXCLUDED.attendance_percentage,
               cie_marks = EXCLUDED.cie_marks,
               status = EXCLUDED.status,
               last_evaluated = CURRENT_TIMESTAMP`,
          [usn, subjectId, attendancePct, calculatedCie, eligibilityStatus]
        );

        if (eligibilityStatus.startsWith('Detained') && prevStatus !== eligibilityStatus) {
          newlyDetainedStudents.push({ usn, status: eligibilityStatus });
        }

        updatedRecords.push({
          usn,
          classes_held: classesHeld,
          classes_attended: classesAttended,
          concession_added: concessionAdded,
          attendance_percentage: attendancePct,
          ia1, ia2, ia3, cta,
          calculated_cie: calculatedCie,
          eligibility_status: eligibilityStatus
        });
      }

      // Notify newly detained students
      for (const item of newlyDetainedStudents) {
        const studentUser = await client.query(
          `SELECT user_id FROM students WHERE usn = $1`,
          [item.usn]
        );
        if (studentUser.rows.length > 0) {
          await client.query(
            `INSERT INTO notifications (user_id, event, message)
             VALUES ($1, 'DETENTION_WARNING', $2)`,
            [
              studentUser.rows[0].user_id,
              `Academic Alert: Your status in subject ID ${subjectId} is currently '${item.status}'. Please meet your course faculty.`
            ]
          );
        }
      }

      await client.query('COMMIT');

      // Audit Log
      await logAuditEvent(
        userIdentifier,
        'BULK_SAVE_MARKS',
        `subjects:${subjectId}`,
        null,
        { record_count: updatedRecords.length, subject_id: subjectId }
      );

      return {
        success: true,
        count: updatedRecords.length,
        records: updatedRecords
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Get detention register with filtering
   */
  async getDetentionRegister(filters = {}) {
    const { semester, section, subjectId, status, search } = filters;

    let query = `
      SELECT 
        el.eligibility_id,
        el.usn,
        st.name AS student_name,
        st.email AS student_email,
        st.semester,
        st.section,
        s.subject_id,
        s.code AS subject_code,
        s.name AS subject_name,
        f.name AS faculty_name,
        att.classes_held,
        att.classes_attended,
        att.concession_added,
        el.attendance_percentage,
        el.cie_marks,
        el.status,
        el.last_evaluated
      FROM eligibility el
      JOIN students st ON el.usn = st.usn
      JOIN subjects s ON el.subject_id = s.subject_id
      LEFT JOIN faculty f ON s.assigned_faculty_id = f.faculty_id
      LEFT JOIN attendance att ON el.usn = att.usn AND el.subject_id = att.subject_id
      WHERE 1=1
    `;
    const params = [];

    if (semester) {
      params.push(parseInt(semester, 10));
      query += ` AND st.semester = $${params.length}`;
    }

    if (section) {
      params.push(section.toUpperCase());
      query += ` AND st.section = $${params.length}`;
    }

    if (subjectId) {
      params.push(parseInt(subjectId, 10));
      query += ` AND s.subject_id = $${params.length}`;
    }

    if (status && status !== 'ALL') {
      params.push(status);
      query += ` AND el.status = $${params.length}`;
    }

    if (search) {
      params.push(`%${search.trim()}%`);
      query += ` AND (st.usn ILIKE $${params.length} OR st.name ILIKE $${params.length} OR s.code ILIKE $${params.length})`;
    }

    query += ` ORDER BY st.semester ASC, st.section ASC, st.usn ASC, s.code ASC`;

    const res = await db.query(query, params);
    return res.rows;
  }
}

module.exports = new MarksService();

