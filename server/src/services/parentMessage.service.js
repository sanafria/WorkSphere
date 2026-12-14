/**
 * Parent Messaging Service
 * Enables faculty mentors to send messages to their mentees' parents,
 * and allows parents to receive, read, and reply via the Parent Portal.
 */

const db = require('../config/db');
const { getParentPhoneForUsn } = require('../data/parentPhoneSeeds');

async function resolveMentorId(rawId) {
  if (!rawId) return null;
  const sId = String(rawId).trim();
  const res = await db.query(
    `SELECT faculty_id, name, designation, email, phone, user_id FROM faculty
     WHERE faculty_id = $1 OR user_id::text = $1 OR LOWER(email) = LOWER($1)
     LIMIT 1`,
    [sId]
  );
  return res.rows[0] || null;
}

function normalizeDigits(val) {
  return String(val || '').replace(/\D/g, '');
}

async function getMenteeParentMessages(facultyIdentifier, usn) {
  const cleanUsn = String(usn || '').trim().toUpperCase();
  const stuRes = await db.query(
    `SELECT s.usn, s.name, s.semester, s.section, s.phone AS student_phone, s.parent_phone, s.mentor_id,
            smd.father_name, COALESCE(NULLIF(TRIM(smd.father_contact), ''), NULLIF(TRIM(s.parent_phone), '')) AS father_contact, smd.father_email,
            smd.mother_name, smd.mother_contact, smd.mother_email,
            smd.emergency_contacts
     FROM students s
     LEFT JOIN student_mentorship_details smd ON UPPER(s.usn) = UPPER(smd.usn)
     WHERE UPPER(s.usn) = $1
     LIMIT 1`,
    [cleanUsn]
  );

  if (stuRes.rows.length === 0) {
    throw new Error('Student not found');
  }

  const student = stuRes.rows[0];
  if (!student.parent_phone) {
    student.parent_phone = getParentPhoneForUsn(cleanUsn) || '';
  }
  if (!student.father_contact && student.parent_phone) {
    student.father_contact = student.parent_phone;
  }
  const msgRes = await db.query(
    `SELECT pm.*, f.name AS mentor_name, f.designation AS mentor_designation
     FROM parent_messages pm
     JOIN faculty f ON pm.mentor_id = f.faculty_id
     WHERE UPPER(pm.usn) = $1
     ORDER BY pm.created_at DESC`,
    [cleanUsn]
  );

  return {
    student,
    messages: msgRes.rows || []
  };
}

async function sendParentMessage(facultyIdentifier, usn, payload) {
  const mentor = await resolveMentorId(facultyIdentifier);
  if (!mentor) {
    throw new Error('Mentor faculty profile not found');
  }

  const cleanUsn = String(usn || '').trim().toUpperCase();
  const {
    recipient_type = 'Both',
    parent_name,
    parent_email,
    parent_phone,
    subject,
    message_body,
    channel = 'Parent Portal'
  } = payload;

  if (!subject || !String(subject).trim()) {
    throw new Error('Message subject is required');
  }
  if (!message_body || !String(message_body).trim()) {
    throw new Error('Message body is required');
  }

  const stuRes = await db.query(
    `SELECT s.usn, s.name, s.user_id, s.mentor_id, s.parent_phone,
            smd.father_name, COALESCE(NULLIF(TRIM(smd.father_contact), ''), NULLIF(TRIM(s.parent_phone), '')) AS father_contact, smd.father_email,
            smd.mother_name, smd.mother_contact, smd.mother_email
     FROM students s
     LEFT JOIN student_mentorship_details smd ON UPPER(s.usn) = UPPER(smd.usn)
     WHERE UPPER(s.usn) = $1
     LIMIT 1`,
    [cleanUsn]
  );

  if (stuRes.rows.length === 0) {
    throw new Error('Mentee not found');
  }
  const stu = stuRes.rows[0];

  // Resolve parent contact details
  let finalName = (parent_name || '').trim();
  let finalEmail = (parent_email || '').trim();
  let finalPhone = (parent_phone || '').trim();

  if (!finalName) {
    if (recipient_type === 'Father') finalName = stu.father_name || 'Father / Guardian';
    else if (recipient_type === 'Mother') finalName = stu.mother_name || 'Mother / Guardian';
    else finalName = [stu.father_name, stu.mother_name].filter(Boolean).join(' & ') || 'Parents / Guardian';
  }
  if (!finalEmail) {
    if (recipient_type === 'Father') finalEmail = stu.father_email || '';
    else if (recipient_type === 'Mother') finalEmail = stu.mother_email || '';
    else finalEmail = [stu.father_email, stu.mother_email].filter(Boolean).join(', ');
  }
  if (!finalPhone) {
    if (recipient_type === 'Father') finalPhone = stu.father_contact || '';
    else if (recipient_type === 'Mother') finalPhone = stu.mother_contact || '';
    else finalPhone = stu.father_contact || stu.mother_contact || '';
  }

  const insertRes = await db.query(
    `INSERT INTO parent_messages
       (usn, mentor_id, recipient_type, parent_name, parent_email, parent_phone, subject, message_body, channel, delivery_status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'Delivered')
     RETURNING *`,
    [
      stu.usn,
      mentor.faculty_id,
      ['Father', 'Mother', 'Both'].includes(recipient_type) ? recipient_type : 'Both',
      finalName || null,
      finalEmail || null,
      finalPhone || null,
      String(subject).trim(),
      String(message_body).trim(),
      channel || 'Parent Portal'
    ]
  );

  // Notify student so they know their mentor messaged their parent
  if (stu.user_id) {
    try {
      await db.query(
        `INSERT INTO notifications (user_id, event, message)
         VALUES ($1, 'PARENT_MESSAGE_SENT', $2)`,
        [
          stu.user_id,
          `Your mentor (${mentor.name}) sent a message to your parent/guardian regarding: "${String(subject).trim()}".`
        ]
      );
    } catch (e) {}
  }

  return insertRes.rows[0];
}

async function verifyParentAndGetMessages({ usn, verification }) {
  const cleanUsn = String(usn || '').trim().toUpperCase();
  if (!cleanUsn) throw new Error('Student USN is required');

  const res = await db.query(
    `SELECT s.usn, s.name, s.semester, s.section, s.department, s.phone AS student_phone, s.parent_phone, s.dob AS student_dob,
            s.mentor_id,
            f.name AS mentor_name, f.designation AS mentor_designation, f.email AS mentor_email, f.phone AS mentor_phone,
            smd.father_name, smd.father_contact, smd.father_email,
            smd.mother_name, smd.mother_contact, smd.mother_email,
            smd.emergency_contacts, smd.dob AS details_dob
     FROM students s
     LEFT JOIN faculty f ON s.mentor_id = f.faculty_id
     LEFT JOIN student_mentorship_details smd ON UPPER(s.usn) = UPPER(smd.usn)
     WHERE UPPER(s.usn) = $1
     LIMIT 1`,
    [cleanUsn]
  );

  if (res.rows.length === 0) {
    throw new Error('No student found with the provided USN');
  }

  const row = res.rows[0];
  const verRaw = String(verification || '').trim();
  const verDigits = normalizeDigits(verRaw);

  // Check if any parent phone / emergency contact / DOB exists in DB
  const registeredPhones = [
    row.father_contact,
    row.mother_contact,
    row.parent_phone,
    getParentPhoneForUsn(cleanUsn),
    row.emergency_contacts,
    row.student_phone
  ].map(normalizeDigits).filter(p => p.length >= 6);

  const registeredDobs = [row.details_dob, row.student_dob].filter(Boolean).map(d => String(d).trim());

  if (registeredPhones.length > 0 || registeredDobs.length > 0) {
    if (!verRaw) {
      throw new Error('Please enter registered Parent Phone Number or Student Date of Birth to verify.');
    }

    const phoneMatched = verDigits.length >= 6 && registeredPhones.some(p =>
      p.endsWith(verDigits.slice(-10)) || verDigits.endsWith(p.slice(-10)) || p.includes(verDigits)
    );
    const dobMatched = registeredDobs.some(d => d.toLowerCase() === verRaw.toLowerCase());

    if (!phoneMatched && !dobMatched) {
      throw new Error('Verification failed: Phone number or Date of Birth does not match student mentorship records.');
    }
  }

  const msgRes = await db.query(
    `SELECT pm.*, f.name AS mentor_name, f.designation AS mentor_designation, f.email AS mentor_email, f.phone AS mentor_phone
     FROM parent_messages pm
     JOIN faculty f ON pm.mentor_id = f.faculty_id
     WHERE UPPER(pm.usn) = $1
     ORDER BY pm.created_at DESC`,
    [cleanUsn]
  );

  return {
    student: {
      usn: row.usn,
      name: row.name,
      semester: row.semester,
      section: row.section,
      department: row.department
    },
    mentor: row.mentor_id ? {
      faculty_id: row.mentor_id,
      name: row.mentor_name,
      designation: row.mentor_designation,
      email: row.mentor_email,
      phone: row.mentor_phone
    } : null,
    parent: {
      father_name: row.father_name || null,
      mother_name: row.mother_name || null,
      father_contact: row.father_contact || null,
      mother_contact: row.mother_contact || null
    },
    messages: msgRes.rows || []
  };
}

async function markMessageAsRead(messageId, usn) {
  const cleanUsn = String(usn || '').trim().toUpperCase();
  const res = await db.query(
    `UPDATE parent_messages
     SET is_read = true, read_at = COALESCE(read_at, CURRENT_TIMESTAMP)
     WHERE message_id = $1 AND UPPER(usn) = $2
     RETURNING *`,
    [parseInt(messageId, 10), cleanUsn]
  );
  if (res.rows.length === 0) throw new Error('Message not found');
  return res.rows[0];
}

async function replyToMentorMessage(messageId, usn, replyText) {
  const cleanUsn = String(usn || '').trim().toUpperCase();
  const cleanReply = String(replyText || '').trim();
  if (!cleanReply) throw new Error('Reply text cannot be empty');

  const res = await db.query(
    `UPDATE parent_messages
     SET parent_reply = $1,
         replied_at = CURRENT_TIMESTAMP,
         is_read = true,
         read_at = COALESCE(read_at, CURRENT_TIMESTAMP)
     WHERE message_id = $2 AND UPPER(usn) = $3
     RETURNING *`,
    [cleanReply, parseInt(messageId, 10), cleanUsn]
  );
  if (res.rows.length === 0) throw new Error('Message not found');
  const msg = res.rows[0];

  // Notify mentor of parent reply
  try {
    const stuAndFac = await db.query(
      `SELECT s.name AS student_name, f.user_id AS mentor_user_id
       FROM students s
       JOIN faculty f ON f.faculty_id = $1
       WHERE UPPER(s.usn) = $2
       LIMIT 1`,
      [msg.mentor_id, cleanUsn]
    );
    if (stuAndFac.rows.length > 0 && stuAndFac.rows[0].mentor_user_id) {
      const { student_name, mentor_user_id } = stuAndFac.rows[0];
      await db.query(
        `INSERT INTO notifications (user_id, event, message)
         VALUES ($1, 'PARENT_REPLY', $2)`,
        [
          mentor_user_id,
          `Parent of ${student_name} (${cleanUsn}) replied to "${msg.subject}": "${cleanReply.slice(0, 100)}"`
        ]
      );
    }
  } catch (e) {}

  return msg;
}

module.exports = {
  getMenteeParentMessages,
  sendParentMessage,
  verifyParentAndGetMessages,
  markMessageAsRead,
  replyToMentorMessage
};
