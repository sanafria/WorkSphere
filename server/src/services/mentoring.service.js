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
      return 'FAC-01';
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

        // Fetch student's chosen electives so unchosen electives (e.g. HCI for ADS students) are excluded
        let chosenElectiveIds = [];
        let chosenElectiveTypes = [];
        try {
          const elRes = await db.query(
            `SELECT subject_id, elective_type FROM student_electives WHERE UPPER(usn) = UPPER($1) AND semester = $2`,
            [usn, student.semester]
          );
          chosenElectiveIds = elRes.rows.map(r => Number(r.subject_id));
          chosenElectiveTypes = [...new Set(elRes.rows.map(r => r.elective_type).filter(Boolean))];
        } catch (_) {}

        // Academic breakdown (filtered by chosen electives)
        const breakdownRes = await db.query(
          `SELECT 
             s.subject_id,
             s.code AS course_code,
             s.name AS course_name,
             COALESCE(s.course_type, 'Core') AS course_type,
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
           LEFT JOIN attendance att ON s.subject_id = att.subject_id AND UPPER(att.usn) = UPPER($1)
           LEFT JOIN cie_marks cm ON s.subject_id = cm.subject_id AND UPPER(cm.usn) = UPPER($1)
           LEFT JOIN eligibility el ON s.subject_id = el.subject_id AND UPPER(el.usn) = UPPER($1)
           WHERE s.semester = $2 AND (s.section = $3 OR s.section IS NULL OR s.section = '')
           ORDER BY s.code ASC`,
          [usn, student.semester, student.section]
        );

        const filteredBreakdown = (breakdownRes.rows || []).filter(row => {
          const ctype = row.course_type || '';
          const isElective = ctype === 'Program Elective' || ctype === 'Open Elective';
          if (!isElective || !chosenElectiveIds.length) return true;
          if (chosenElectiveTypes.includes(ctype)) {
            return chosenElectiveIds.includes(Number(row.subject_id));
          }
          return true;
        });

        // Mentoring history
        const history = await this.getMenteeHistory(facultyId, usn, role);

        return {
          student,
          academic_breakdown: filteredBreakdown,
          chosen_elective_ids: chosenElectiveIds,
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

  /**
   * Resolve student USN from auth user object
   */
  async resolveStudentUsn(user) {
    if (!user) return '2SD24IS046';
    if (user.identifier && String(user.identifier).toUpperCase().startsWith('2SD')) {
      return String(user.identifier).toUpperCase();
    }
    const userId = user.id || user.user_id;
    try {
      const res = await db.query(
        'SELECT usn FROM students WHERE user_id = $1 OR usn = $2 LIMIT 1',
        [userId, String(userId)]
      );
      if (res && res.rows && res.rows.length > 0) {
        return res.rows[0].usn;
      }
    } catch (e) {}
    return user.identifier || '2SD24IS046';
  }

  /**
   * Get student mentorship application details (Image 1 physical form)
   */
  async getStudentMentorshipDetails(usn) {
    let details = null;
    try {
      const dRes = await db.query(
        'SELECT * FROM student_mentorship_details WHERE usn = $1',
        [usn]
      );
      if (dRes && dRes.rows && dRes.rows.length > 0) {
        details = dRes.rows[0];
      }
    } catch (e) {
      console.warn('[MentoringService] student_mentorship_details query failed:', e.message);
    }

    let student = null;
    try {
      const sRes = await db.query(
        `SELECT s.usn, s.name, s.email, s.phone, s.dob, s.semester, s.section, s.department,
                s.mentor_id, f.name AS mentor_name, f.email AS mentor_email, f.phone AS mentor_phone, f.designation AS mentor_designation
         FROM students s
         LEFT JOIN faculty f ON s.mentor_id = f.faculty_id
         WHERE s.usn = $1`,
        [usn]
      );
      if (sRes && sRes.rows && sRes.rows.length > 0) {
        student = sRes.rows[0];
      }
    } catch (e) {
      console.warn('[MentoringService] student baseline query failed:', e.message);
    }

    if (!details && !student) {
      const err = new Error(`Student ${usn} not found`);
      err.status = 404;
      throw err;
    }

    return {
      usn: (student && student.usn) || usn,
      full_name: (details && details.full_name) || (student && student.name) || '',
      id_photo_url: (details && details.id_photo_url) || '',
      contact_numbers: (details && details.contact_numbers) || (student && student.phone) || '',
      email_ids: (details && details.email_ids) || (student && student.email) || '',
      emergency_contacts: (details && details.emergency_contacts) || '',
      aadhar_number: (details && details.aadhar_number) || '',
      pan_number: (details && details.pan_number) || '',
      permanent_address: (details && details.permanent_address) || '',
      father_name: (details && details.father_name) || '',
      father_occupation: (details && details.father_occupation) || '',
      father_contact: (details && details.father_contact) || '',
      father_email: (details && details.father_email) || '',
      mother_name: (details && details.mother_name) || '',
      mother_occupation: (details && details.mother_occupation) || '',
      mother_contact: (details && details.mother_contact) || '',
      mother_email: (details && details.mother_email) || '',
      sgpa_sem1: (details && details.sgpa_sem1 !== null) ? details.sgpa_sem1 : '',
      sgpa_sem2: (details && details.sgpa_sem2 !== null) ? details.sgpa_sem2 : '',
      sgpa_sem3: (details && details.sgpa_sem3 !== null) ? details.sgpa_sem3 : '',
      sgpa_sem4: (details && details.sgpa_sem4 !== null) ? details.sgpa_sem4 : '',
      sgpa_sem5: (details && details.sgpa_sem5 !== null) ? details.sgpa_sem5 : '',
      sgpa_sem6: (details && details.sgpa_sem6 !== null) ? details.sgpa_sem6 : '',
      sgpa_sem7: (details && details.sgpa_sem7 !== null) ? details.sgpa_sem7 : '',
      sgpa_sem8: (details && details.sgpa_sem8 !== null) ? details.sgpa_sem8 : '',
      dob: (details && details.dob) || (student && student.dob) || '',
      doctor_info: (details && details.doctor_info) || '',
      blood_group: (details && details.blood_group) || '',
      bank_acc_no: (details && details.bank_acc_no) || '',
      ifsc_code: (details && details.ifsc_code) || '',
      mother_tongue: (details && details.mother_tongue) || '',
      prev_qualification_details: (details && details.prev_qualification_details) || '',
      achievements: (details && details.achievements) || '',
      my_strengths: (details && details.my_strengths) || '',
      my_weaknesses: (details && details.my_weaknesses) || '',
      critical_health_issues: (details && details.critical_health_issues) || '',
      future_plans: (details && details.future_plans) || '',
      interests_hobbies: (details && details.interests_hobbies) || '',
      student_signature: (details && details.student_signature) || '',
      student_signature_date: (details && details.student_signature_date) || null,
      updated_at: (details && details.updated_at) || null,
      semester: (student && student.semester) || 5,
      section: (student && student.section) || 'A',
      mentor_id: (student && student.mentor_id) || '',
      mentor_name: (student && student.mentor_name) || '',
      mentor_email: (student && student.mentor_email) || '',
      mentor_phone: (student && student.mentor_phone) || '',
      mentor_designation: (student && student.mentor_designation) || ''
    };
  }

  /**
   * Save / Upsert student mentorship application details
   */
  async saveStudentMentorshipDetails(usn, data) {
    const parseNum = (v) => {
      if (v === '' || v === null || v === undefined) return null;
      const num = parseFloat(v);
      return isNaN(num) ? null : num;
    };

    const sql = `
      INSERT INTO student_mentorship_details (
        usn, full_name, id_photo_url, contact_numbers, email_ids, emergency_contacts,
        aadhar_number, pan_number, permanent_address,
        father_name, father_occupation, father_contact, father_email,
        mother_name, mother_occupation, mother_contact, mother_email,
        sgpa_sem1, sgpa_sem2, sgpa_sem3, sgpa_sem4, sgpa_sem5, sgpa_sem6, sgpa_sem7, sgpa_sem8,
        dob, doctor_info, blood_group, bank_acc_no, ifsc_code, mother_tongue,
        prev_qualification_details, achievements, my_strengths, my_weaknesses,
        critical_health_issues, future_plans, interests_hobbies,
        student_signature, student_signature_date, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9,
        $10, $11, $12, $13,
        $14, $15, $16, $17,
        $18, $19, $20, $21, $22, $23, $24, $25,
        $26, $27, $28, $29, $30, $31,
        $32, $33, $34, $35,
        $36, $37, $38,
        $39, $40, CURRENT_TIMESTAMP
      )
      ON CONFLICT (usn) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        id_photo_url = COALESCE(EXCLUDED.id_photo_url, student_mentorship_details.id_photo_url),
        contact_numbers = EXCLUDED.contact_numbers,
        email_ids = EXCLUDED.email_ids,
        emergency_contacts = EXCLUDED.emergency_contacts,
        aadhar_number = EXCLUDED.aadhar_number,
        pan_number = EXCLUDED.pan_number,
        permanent_address = EXCLUDED.permanent_address,
        father_name = EXCLUDED.father_name,
        father_occupation = EXCLUDED.father_occupation,
        father_contact = EXCLUDED.father_contact,
        father_email = EXCLUDED.father_email,
        mother_name = EXCLUDED.mother_name,
        mother_occupation = EXCLUDED.mother_occupation,
        mother_contact = EXCLUDED.mother_contact,
        mother_email = EXCLUDED.mother_email,
        sgpa_sem1 = EXCLUDED.sgpa_sem1,
        sgpa_sem2 = EXCLUDED.sgpa_sem2,
        sgpa_sem3 = EXCLUDED.sgpa_sem3,
        sgpa_sem4 = EXCLUDED.sgpa_sem4,
        sgpa_sem5 = EXCLUDED.sgpa_sem5,
        sgpa_sem6 = EXCLUDED.sgpa_sem6,
        sgpa_sem7 = EXCLUDED.sgpa_sem7,
        sgpa_sem8 = EXCLUDED.sgpa_sem8,
        dob = EXCLUDED.dob,
        doctor_info = EXCLUDED.doctor_info,
        blood_group = EXCLUDED.blood_group,
        bank_acc_no = EXCLUDED.bank_acc_no,
        ifsc_code = EXCLUDED.ifsc_code,
        mother_tongue = EXCLUDED.mother_tongue,
        prev_qualification_details = EXCLUDED.prev_qualification_details,
        achievements = EXCLUDED.achievements,
        my_strengths = EXCLUDED.my_strengths,
        my_weaknesses = EXCLUDED.my_weaknesses,
        critical_health_issues = EXCLUDED.critical_health_issues,
        future_plans = EXCLUDED.future_plans,
        interests_hobbies = EXCLUDED.interests_hobbies,
        student_signature = COALESCE(EXCLUDED.student_signature, student_mentorship_details.student_signature),
        student_signature_date = COALESCE(EXCLUDED.student_signature_date, student_mentorship_details.student_signature_date),
        updated_at = CURRENT_TIMESTAMP
      RETURNING *;
    `;

    const signDate = data.student_signature ? (data.student_signature_date || new Date().toISOString().split('T')[0]) : null;

    const values = [
      usn,
      (data.full_name || '').trim(),
      data.id_photo_url || null,
      (data.contact_numbers || '').trim(),
      (data.email_ids || '').trim(),
      (data.emergency_contacts || '').trim(),
      (data.aadhar_number || '').trim(),
      (data.pan_number || '').trim(),
      (data.permanent_address || '').trim(),
      (data.father_name || '').trim(),
      (data.father_occupation || '').trim(),
      (data.father_contact || '').trim(),
      (data.father_email || '').trim(),
      (data.mother_name || '').trim(),
      (data.mother_occupation || '').trim(),
      (data.mother_contact || '').trim(),
      (data.mother_email || '').trim(),
      parseNum(data.sgpa_sem1),
      parseNum(data.sgpa_sem2),
      parseNum(data.sgpa_sem3),
      parseNum(data.sgpa_sem4),
      parseNum(data.sgpa_sem5),
      parseNum(data.sgpa_sem6),
      parseNum(data.sgpa_sem7),
      parseNum(data.sgpa_sem8),
      (data.dob || '').trim(),
      (data.doctor_info || '').trim(),
      (data.blood_group || '').trim(),
      (data.bank_acc_no || '').trim(),
      (data.ifsc_code || '').trim(),
      (data.mother_tongue || '').trim(),
      (data.prev_qualification_details || '').trim(),
      (data.achievements || '').trim(),
      (data.my_strengths || '').trim(),
      (data.my_weaknesses || '').trim(),
      (data.critical_health_issues || '').trim(),
      (data.future_plans || '').trim(),
      (data.interests_hobbies || '').trim(),
      (data.student_signature || '').trim(),
      signDate
    ];

    const res = await db.query(sql, values);

    // Notify assigned faculty mentor that student submitted/updated their mentorship application
    try {
      const mentorLookup = await db.query(
        `SELECT s.name AS student_name, f.user_id AS mentor_user_id
         FROM students s
         JOIN faculty f ON s.mentor_id = f.faculty_id
         WHERE UPPER(s.usn) = UPPER($1)
         LIMIT 1`,
        [usn]
      );
      if (mentorLookup.rows.length > 0 && mentorLookup.rows[0].mentor_user_id) {
        const { student_name, mentor_user_id } = mentorLookup.rows[0];
        await db.query(
          `INSERT INTO notifications (user_id, event, message)
           VALUES ($1, 'MENTOR_APPLICATION_SUBMITTED', $2)`,
          [
            mentor_user_id,
            `${student_name || data.full_name || usn} (${usn}) submitted their Mentorship Application Details.`
          ]
        );
      }
    } catch (e) {}

    return res.rows[0];
  }

  /**
   * Get all meeting records for a mentee (Image 2 table)
   */
  async getMentoringRecords(usn) {
    const res = await db.query(
      `SELECT mr.id, mr.mentor_faculty_id, mr.student_usn,
              COALESCE(mr.details, mr.remarks) AS details,
              mr.remarks,
              mr.action_points,
              TO_CHAR(mr.meeting_date, 'YYYY-MM-DD') AS meeting_date,
              COALESCE(mr.student_sign, 'Pending') AS student_sign,
              TO_CHAR(mr.student_sign_date, 'YYYY-MM-DD') AS student_sign_date,
              COALESCE(mr.mentor_sign, f.name, 'Signed') AS mentor_sign,
              mr.created_at,
              f.name AS mentor_name
       FROM mentoring_records mr
       LEFT JOIN faculty f ON mr.mentor_faculty_id = f.faculty_id
       WHERE mr.student_usn = $1
       ORDER BY mr.meeting_date ASC, mr.id ASC`,
      [usn]
    );
    return res.rows || [];
  }

  /**
   * Add a new meeting record (logged by Mentor)
   */
  async addMeetingRecord(facultyId, usn, data, role) {
    const ownership = await this.checkMenteeOwnership(facultyId, usn, role);
    if (!ownership.allowed) {
      const err = new Error(ownership.reason || 'Access denied');
      err.status = 403;
      throw err;
    }

    const details = (data.details || data.remarks || '').trim();
    if (!details) {
      const err = new Error('Meeting details / discussion notes are required.');
      err.status = 400;
      throw err;
    }

    const meetingDate = data.meeting_date || new Date().toISOString().split('T')[0];

    let mentorSign = 'Signed';
    try {
      const fRes = await db.query('SELECT name FROM faculty WHERE faculty_id = $1', [facultyId]);
      if (fRes.rows.length > 0 && fRes.rows[0].name) {
        mentorSign = fRes.rows[0].name;
      }
    } catch (e) {}

    const res = await db.query(
      `INSERT INTO mentoring_records (
         mentor_faculty_id, student_usn, details, remarks, action_points, meeting_date, student_sign, mentor_sign
       ) VALUES ($1, $2, $3, $4, $5, $6, 'Pending', $7)
       RETURNING *`,
      [facultyId, usn, details, details, (data.action_points || '').trim(), meetingDate, mentorSign]
    );

    return res.rows[0];
  }

  /**
   * Student acknowledges / signs the meeting record
   */
  async signMeetingRecord(recordId, usn, studentName) {
    const today = new Date().toISOString().split('T')[0];
    const signText = studentName ? `Signed (${studentName})` : 'Signed';
    const res = await db.query(
      `UPDATE mentoring_records
       SET student_sign = $1, student_sign_date = $2
       WHERE id = $3 AND student_usn = $4
       RETURNING *`,
      [signText, today, recordId, usn]
    );

    if (!res.rows || res.rows.length === 0) {
      const err = new Error('Record not found or not authorized to sign.');
      err.status = 404;
      throw err;
    }
    return res.rows[0];
  }

  /**
   * Delete meeting record
   */
  async deleteMeetingRecord(recordId, facultyId, role) {
    let query = 'DELETE FROM mentoring_records WHERE id = $1';
    const params = [recordId];
    if (role !== 'admin' && role !== 'hod') {
      query += ' AND mentor_faculty_id = $2';
      params.push(facultyId);
    }
    const res = await db.query(query, params);
    return res.rowCount > 0;
  }
}

module.exports = new MentoringService();

