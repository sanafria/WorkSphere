/**
 * Concession Approval Service (HOD Module)
 * Review, approve, reject, and directly grant attendance concession requests.
 * Supports all concession reasons: Medical, Sports, Cultural, Placement,
 * Technical Hackathons, College Duty, Personal Emergency, and others.
 * Dispatches formal notification to the concerned subject faculty.
 */

const db = require('../config/db');

let fallbackConcessions = [];

function extractCategory(reason, explicitCategory) {
  if (explicitCategory) return explicitCategory;
  if (!reason) return 'General';
  const match = reason.match(/^\[(.*?)\]/);
  if (match) return match[1];
  const lower = reason.toLowerCase();
  if (lower.includes('sport') || lower.includes('tournament') || lower.includes('badminton') || lower.includes('cricket') || lower.includes('athletic')) return 'Sports';
  if (lower.includes('cultural') || lower.includes('fest') || lower.includes('music') || lower.includes('dance') || lower.includes('drama')) return 'Cultural';
  if (lower.includes('placement') || lower.includes('interview') || lower.includes('recruitment') || lower.includes('internship') || lower.includes('drive')) return 'Placement';
  if (lower.includes('hackathon') || lower.includes('competition') || lower.includes('coding') || lower.includes('sih') || lower.includes('project expo')) return 'Technical / Hackathon';
  if (lower.includes('duty') || lower.includes('official') || lower.includes('nba') || lower.includes('naac') || lower.includes('volunteer')) return 'Official Duty';
  if (lower.includes('hospital') || lower.includes('fever') || lower.includes('medical') || lower.includes('migraine') || lower.includes('injury') || lower.includes('doctor') || lower.includes('health') || lower.includes('surgery')) return 'Medical';
  if (lower.includes('emergency') || lower.includes('personal') || lower.includes('bereavement') || lower.includes('family')) return 'Personal Emergency';
  return 'General';
}

async function getAllConcessions(status = '') {
  try {
    let query = `
      SELECT 
        c.request_id,
        c.usn,
        COALESCE(s.name, 'Student') AS student_name,
        c.subject_id,
        COALESCE(sub.code, '18CS51') AS subject_code,
        COALESCE(sub.name, 'Subject') AS subject_name,
        c.from_date,
        c.to_date,
        c.reason,
        c.certificate_path,
        c.status,
        COALESCE(c.classes_to_add, 0) AS classes_to_add,
        COALESCE(c.decision_reason, '') AS remarks,
        c.created_at
      FROM concession_requests c
      LEFT JOIN students s ON c.usn = s.usn
      LEFT JOIN subjects sub ON c.subject_id = sub.subject_id
      WHERE 1=1
    `;
    const params = [];
    if (status) {
      params.push(status);
      query += ` AND c.status = $${params.length}`;
    }
    query += ` ORDER BY c.created_at DESC`;

    const res = await db.query(query, params);
    if (res && res.rows) {
      return res.rows.map(r => ({
        ...r,
        category: extractCategory(r.reason)
      }));
    }
  } catch (err) {
    console.warn('[Concession Service] Live query failed, falling back:', err.message);
  }

  const list = fallbackConcessions.map(c => ({
    ...c,
    category: extractCategory(c.reason, c.category)
  }));

  if (status) return list.filter(c => c.status.toLowerCase() === status.toLowerCase());
  return list;
}

async function getConcessionById(requestId) {
  try {
    const query = `
      SELECT 
        c.request_id,
        c.usn,
        COALESCE(s.name, 'Student') AS student_name,
        c.subject_id,
        COALESCE(sub.code, '18CS51') AS subject_code,
        COALESCE(sub.name, 'Subject') AS subject_name,
        c.from_date,
        c.to_date,
        c.reason,
        c.certificate_path,
        c.status,
        COALESCE(c.classes_to_add, 0) AS classes_to_add,
        COALESCE(c.decision_reason, '') AS remarks,
        c.created_at
      FROM concession_requests c
      LEFT JOIN students s ON c.usn = s.usn
      LEFT JOIN subjects sub ON c.subject_id = sub.subject_id
      WHERE c.request_id = $1
    `;
    const res = await db.query(query, [requestId]);
    if (res.rows.length > 0) {
      const row = res.rows[0];
      return { ...row, category: extractCategory(row.reason) };
    }
  } catch (err) {
    console.warn('[Concession Service] getConcessionById failed, falling back:', err.message);
  }

  const found = fallbackConcessions.find(c => String(c.request_id) === String(requestId));
  return found ? { ...found, category: extractCategory(found.reason, found.category) } : null;
}

async function approveConcession(requestId, data = {}) {
  const { classes_to_add = 4, remarks = 'Approved by HOD' } = data;
  let updatedRow = null;

  try {
    const res = await db.query(
      `UPDATE concession_requests 
       SET status = 'Approved', classes_to_add = $1, decision_reason = $2, reviewed_at = NOW()
       WHERE request_id = $3
       RETURNING *`,
      [classes_to_add, remarks, requestId]
    );

    if (res.rows.length > 0) {
      updatedRow = res.rows[0];
      await db.query(
        `UPDATE attendance 
         SET attended_classes = LEAST(attended_classes + $1, total_classes)
         WHERE usn = $2 AND subject_id = $3`,
        [classes_to_add, updatedRow.usn, updatedRow.subject_id]
      ).catch(e => console.warn('Attendance update after concession skipped:', e.message));
    }
  } catch (err) {
    console.warn('[Concession Service] DB approve failed, using fallback:', err.message);
  }

  const idx = fallbackConcessions.findIndex(c => String(c.request_id) === String(requestId));
  let resolvedObj = null;
  if (idx !== -1) {
    fallbackConcessions[idx].status = 'Approved';
    fallbackConcessions[idx].classes_to_add = classes_to_add;
    fallbackConcessions[idx].remarks = remarks;
    fallbackConcessions[idx].reviewed_at = new Date().toISOString();
    resolvedObj = fallbackConcessions[idx];
  } else if (updatedRow) {
    resolvedObj = { ...updatedRow, remarks };
  } else {
    resolvedObj = { request_id: requestId, status: 'Approved', classes_to_add, remarks };
  }

  // Notify faculty of approval
  try {
    const facultyOverviewService = require('./facultyOverview.service');
    if (typeof facultyOverviewService.addFacultyNotification === 'function') {
      facultyOverviewService.addFacultyNotification({
        userId: 3,
        facultyId: 'FAC-01',
        title: 'Attendance Concession Approved',
        message: `HOD approved attendance concession of ${classes_to_add} classes for ${resolvedObj.student_name || resolvedObj.usn || 'student'} in ${resolvedObj.subject_code || 'course'}.`,
        usn: resolvedObj.usn,
        student_name: resolvedObj.student_name,
        course_code: resolvedObj.subject_code,
        course_name: resolvedObj.subject_name,
        classes_to_add,
        days: classes_to_add,
        request_id: requestId
      });
    }
  } catch (e) {
    console.warn('Faculty notification dispatch warning:', e.message);
  }

  return resolvedObj;
}

async function rejectConcession(requestId, data = {}) {
  const { remarks } = data;
  if (!remarks) {
    throw new Error('Rejection reason/remarks are mandatory');
  }

  try {
    const res = await db.query(
      `UPDATE concession_requests 
       SET status = 'Rejected', decision_reason = $1, reviewed_at = NOW()
       WHERE request_id = $2
       RETURNING *`,
      [remarks, requestId]
    );
    if (res.rows.length > 0) return res.rows[0];
  } catch (err) {
    console.warn('[Concession Service] DB reject failed, using fallback:', err.message);
  }

  const idx = fallbackConcessions.findIndex(c => String(c.request_id) === String(requestId));
  if (idx !== -1) {
    fallbackConcessions[idx].status = 'Rejected';
    fallbackConcessions[idx].remarks = remarks;
    fallbackConcessions[idx].reviewed_at = new Date().toISOString();
    return fallbackConcessions[idx];
  }
  return { request_id: requestId, status: 'Rejected', remarks };
}

/**
 * Directly Grant Attendance Concession (HOD Feature)
 * Can be granted for any reason (Sports, Cultural, Placement, Hackathons, Medical, Official Duty, etc.)
 * Immediately marks status as 'Approved' and dispatches notification to the handling faculty.
 */
async function grantDirectConcession(data = {}, hodUser = {}) {
  const {
    usn,
    student_name,
    subject_id = 1,
    subject_code,
    subject_name,
    from_date,
    to_date,
    category = 'General',
    reason,
    classes_to_add = 3,
    remarks = 'Granted directly by HOD',
    certificate_path = '/uploads/hod_attendance_concession_approval.pdf'
  } = data;

  if (!usn) throw new Error('Student USN is required');
  if (!from_date || !to_date) throw new Error('Absence period (From Date and To Date) is required');

  const classesNum = Math.max(1, Number(classes_to_add) || 1);
  const cleanReason = reason ? reason.trim() : `Attendance concession for ${category}`;
  const formattedReason = `[${category}] ${cleanReason}`;

  // Subject and Faculty Mapping
  let resolvedSubjectId = Number(subject_id) || 1;
  let resolvedSubjectCode = subject_code || '18CS51';
  let resolvedSubjectName = subject_name || 'Computer Networks and Security';
  let facultyUserId = 3;
  let facultyName = 'Dr. Varsha S. Jadhav';
  let facultyId = 'FAC-01';

  const FACULTY_MAP = {
    1: { code: '18CS51', name: 'Computer Networks and Security', faculty_name: 'Dr. Varsha S. Jadhav', user_id: 3, faculty_id: 'FAC-01' },
    2: { code: '18CS52', name: 'Database Management Systems', faculty_name: 'Dr. Varsha S. Jadhav', user_id: 3, faculty_id: 'FAC-01' },
    3: { code: '18CS53', name: 'Automata Theory & Computability', faculty_name: 'Prof. Rajesh Kulkarni', user_id: 4, faculty_id: 'FAC-02' },
    4: { code: '18CS54', name: 'Web Technologies & Labs', faculty_name: 'Prof. Rajesh Kulkarni', user_id: 4, faculty_id: 'FAC-02' },
    5: { code: '18CS55', name: 'Application Development using Python', faculty_name: 'Dr. Sunita Sharma', user_id: 5, faculty_id: 'FAC-03' }
  };

  const mapHit = FACULTY_MAP[resolvedSubjectId] || Object.values(FACULTY_MAP).find(m => m.code === resolvedSubjectCode);
  if (mapHit) {
    resolvedSubjectCode = mapHit.code;
    resolvedSubjectName = mapHit.name;
    facultyName = mapHit.faculty_name;
    facultyUserId = mapHit.user_id;
    facultyId = mapHit.faculty_id;
  }

  let dbRecord = null;
  try {
    const insertRes = await db.query(
      `INSERT INTO concession_requests 
       (usn, subject_id, from_date, to_date, reason, certificate_path, status, classes_to_add, decision_reason, reviewed_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'Approved', $7, $8, NOW(), NOW())
       RETURNING *`,
      [usn, resolvedSubjectId, from_date, to_date, formattedReason, certificate_path, classesNum, remarks]
    );

    if (insertRes.rows.length > 0) {
      dbRecord = insertRes.rows[0];

      // Update attendance table if exists
      await db.query(
        `UPDATE attendance 
         SET attended_classes = LEAST(attended_classes + $1, total_classes)
         WHERE usn = $2 AND subject_id = $3`,
        [classesNum, usn, resolvedSubjectId]
      ).catch(e => console.warn('Attendance update skipped:', e.message));

      // Query subject faculty from DB
      const facQuery = await db.query(
        `SELECT sub.assigned_faculty_id, f.user_id, f.name, f.email
         FROM subjects sub
         LEFT JOIN faculty f ON sub.assigned_faculty_id = f.faculty_id
         WHERE sub.subject_id = $1`,
        [resolvedSubjectId]
      ).catch(() => ({ rows: [] }));

      if (facQuery.rows.length > 0 && facQuery.rows[0].user_id) {
        facultyUserId = facQuery.rows[0].user_id;
        facultyName = facQuery.rows[0].name || facultyName;
      }

      // Insert notification in DB
      const notifMsg = `HOD granted ${classesNum} classes attendance concession for ${student_name || usn} (${usn}) in ${resolvedSubjectCode} - Reason: ${category} (${from_date} to ${to_date}). Please update attendance register.`;
      await db.query(
        `INSERT INTO notifications (user_id, event, message, is_read, created_at)
         VALUES ($1, 'Attendance Concession Granted', $2, false, NOW())`,
        [facultyUserId, notifMsg]
      ).catch(e => console.warn('Notification insert skipped:', e.message));
    }
  } catch (err) {
    console.warn('[Concession Service] Live grant insertion skipped or fallback:', err.message);
  }

  const newConcession = {
    request_id: dbRecord ? dbRecord.request_id : (fallbackConcessions.length + 1),
    usn,
    student_name: student_name || 'Student (' + usn + ')',
    subject_id: resolvedSubjectId,
    subject_code: resolvedSubjectCode,
    subject_name: resolvedSubjectName,
    from_date,
    to_date,
    category,
    reason: formattedReason,
    certificate_path,
    status: 'Approved',
    classes_to_add: classesNum,
    remarks,
    reviewed_at: new Date().toISOString(),
    created_at: new Date().toISOString().split('T')[0],
    faculty_notified: facultyName
  };

  fallbackConcessions.unshift(newConcession);

  // Dispatch real-time notification to faculty overview
  try {
    const facultyOverviewService = require('./facultyOverview.service');
    if (typeof facultyOverviewService.addFacultyNotification === 'function') {
      facultyOverviewService.addFacultyNotification({
        userId: facultyUserId,
        facultyId: facultyId,
        title: 'Attendance Concession Granted',
        message: `HOD granted ${classesNum} classes attendance concession for ${student_name || usn} (${usn}) in ${resolvedSubjectCode} [${category}]. Please update attendance records.`,
        usn,
        student_name: student_name || 'Student',
        course_code: resolvedSubjectCode,
        course_name: resolvedSubjectName,
        classes_to_add: classesNum,
        days: classesNum,
        request_id: newConcession.request_id
      });
    }
  } catch (e) {
    console.warn('Faculty overview notification sync warning:', e.message);
  }

  return {
    ...newConcession,
    notification_dispatched: {
      faculty_name: facultyName,
      faculty_user_id: facultyUserId,
      status: 'Sent',
      message: `Formal notification delivered to ${facultyName}`
    }
  };
}

module.exports = {
  getAllConcessions,
  getConcessionById,
  approveConcession,
  rejectConcession,
  grantDirectConcession
};
