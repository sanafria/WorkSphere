/**
 * Admin Faculty Service
 * Full CRUD, search, filter, and status management for Faculty members.
 */

const bcrypt = require('bcrypt');
const db = require('../config/db');
const facultyTimelineService = require('./facultyTimeline.service');

const SALT_ROUNDS = 10;
const DEFAULT_PASSWORD = 'dev123';

const defaultFallbackFaculty = [
  {
    faculty_id: 'FAC-01',
    employee_id: 'ISDT24',
    user_id: 2,
    name: 'Dr. Varsha S. Jadhav',
    email: 'faculty@sdmcet.ac.in',
    phone: '9876543210',
    dob: '12-05-1980',
    joining_date: '01-08-2010',
    department: 'Information Science & Engineering',
    designation: 'Associate Professor',
    qualification: 'Ph.D in Image Processing',
    experience_years: 15,
    mentee_capacity: 15,
    status: 'Active'
  },
  {
    faculty_id: 'FAC-02',
    user_id: 4,
    name: 'Prof. Rajesh Kulkarni',
    email: 'rajesh@sdmcet.ac.in',
    phone: '9876543211',
    dob: '19-09-1985',
    joining_date: '15-07-2015',
    department: 'Information Science & Engineering',
    designation: 'Assistant Professor',
    qualification: 'M.Tech in Networks',
    experience_years: 10,
    mentee_capacity: 15,
    status: 'Active'
  },
  {
    faculty_id: 'FAC-03',
    user_id: 5,
    name: 'Dr. Sunita Sharma',
    email: 'sunita@sdmcet.ac.in',
    phone: '9876543212',
    dob: '04-03-1988',
    joining_date: '10-01-2018',
    department: 'Information Science & Engineering',
    designation: 'Assistant Professor',
    qualification: 'Ph.D in Cloud Computing',
    experience_years: 8,
    mentee_capacity: 15,
    status: 'Active'
  }
];

// In-memory fallback list
let fallbackFaculty = [...defaultFallbackFaculty];

/**
 * List all faculty members with search and department filtering
 */
const getFaculty = async (filters = {}) => {
  const { search, department, status, skill } = filters;
  let queryStr = `
    SELECT 
      f.faculty_id,
      f.name,
      f.email,
      f.phone,
      f.dob,
      f.joining_date,
      f.department,
      COALESCE(f.designation, 'Faculty') AS designation,
      COALESCE(f.qualification, 'M.Tech / Ph.D') AS qualification,
      COALESCE(f.experience_years, 8) AS experience_years,
      f.mentee_capacity,
      f.status,
      u.user_id,
      u.is_active,
      (SELECT COUNT(*)::int FROM students s WHERE s.mentor_id = f.faculty_id) AS mentee_count,
      (SELECT COUNT(DISTINCT sub_id)::int FROM (
        SELECT subject_id AS sub_id FROM subjects WHERE assigned_faculty_id = f.faculty_id
        UNION
        SELECT subject_id AS sub_id FROM subject_allocations WHERE faculty_id = f.faculty_id OR assistant_faculty_id = f.faculty_id
        UNION
        SELECT subject_id AS sub_id FROM timetable_entries WHERE faculty_id = f.faculty_id OR assistant_faculty_id = f.faculty_id
      ) all_subs) AS subject_count
    FROM faculty f
    JOIN users u ON f.user_id = u.user_id
    WHERE 1=1
  `;
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    queryStr += ` AND (f.name ILIKE $${params.length} OR f.faculty_id ILIKE $${params.length} OR f.email ILIKE $${params.length})`;
  }

  if (department) {
    params.push(`%${department}%`);
    queryStr += ` AND f.department ILIKE $${params.length}`;
  }

  if (status) {
    params.push(status);
    queryStr += ` AND f.status ILIKE $${params.length}`;
  }

  queryStr += ` ORDER BY f.name ASC`;

  let list = [];
  try {
    const res = await db.query(queryStr, params);
    if (res && res.rows) list = res.rows;
  } catch (err) {
    console.warn('[adminFaculty.service] getFaculty DB error, using fallback:', err.message);
    list = [...fallbackFaculty];
    if (search) {
      const sLow = search.toLowerCase();
      list = list.filter(f => f.name.toLowerCase().includes(sLow) || f.faculty_id.toLowerCase().includes(sLow) || f.email.toLowerCase().includes(sLow));
    }
    if (status) {
      list = list.filter(f => f.status.toLowerCase() === status.toLowerCase());
    }
  }

  const skillsMap = await facultyTimelineService.getSkillsIndexByFaculty();
  const enriched = list.map(r => {
    const seed = facultyTimelineService.SEEDED_TIMELINES[r.faculty_id];
    const skills = (skillsMap[r.faculty_id] && skillsMap[r.faculty_id].length > 0)
      ? skillsMap[r.faculty_id]
      : (seed ? seed.skills.map(s => s.skill_name) : ['University Teaching', 'Research']);
    return {
      ...r,
      headline: r.headline || (seed ? seed.headline : `${r.designation || 'Faculty'} at SDMCET`),
      skills
    };
  });

  if (skill && String(skill).trim()) {
    const skLow = String(skill).trim().toLowerCase();
    return enriched.filter(f =>
      (f.skills || []).some(s => String(s).toLowerCase().includes(skLow)) ||
      String(f.qualification || '').toLowerCase().includes(skLow) ||
      String(f.designation || '').toLowerCase().includes(skLow)
    );
  }
  return enriched;
};

/**
 * Get individual faculty details
 */
const getFacultyById = async (facultyId) => {
  try {
    const queryStr = `
      SELECT 
        f.faculty_id,
        f.name,
        f.email,
        f.phone,
        f.dob,
        f.joining_date,
        f.department,
        f.mentee_capacity,
        f.status,
        u.user_id,
        u.is_active,
        u.created_at,
        u.last_activity,
        (SELECT COUNT(*)::int FROM students s WHERE s.mentor_id = f.faculty_id) AS mentee_count
      FROM faculty f
      JOIN users u ON f.user_id = u.user_id
      WHERE f.faculty_id = $1
      LIMIT 1
    `;
    const res = await db.query(queryStr, [facultyId]);
    if (res.rows.length > 0) {
      const faculty = res.rows[0];
      try {
        const subRes = await db.query(
          `WITH all_subs AS (
             SELECT sa.subject_id, COALESCE(sa.academic_year, s.academic_year, '2026-2027') AS academic_year,
                    COALESCE(sa.semester, s.semester) AS semester, COALESCE(sa.section, s.section, 'A') AS section,
                    'Primary' AS assigned_role, 1 AS prio
             FROM subject_allocations sa JOIN subjects s ON sa.subject_id = s.subject_id WHERE sa.faculty_id = $1
             UNION ALL
             SELECT sa.subject_id, COALESCE(sa.academic_year, s.academic_year, '2026-2027') AS academic_year,
                    COALESCE(sa.semester, s.semester) AS semester, COALESCE(sa.section, s.section, 'A') AS section,
                    'Assistant' AS assigned_role, 2 AS prio
             FROM subject_allocations sa JOIN subjects s ON sa.subject_id = s.subject_id WHERE sa.assistant_faculty_id = $1
             UNION ALL
             SELECT s.subject_id, COALESCE(s.academic_year, '2026-2027') AS academic_year,
                    s.semester, COALESCE(s.section, 'A') AS section,
                    'Primary' AS assigned_role, 3 AS prio
             FROM subjects s WHERE s.assigned_faculty_id = $1
             UNION ALL
             SELECT te.subject_id, COALESCE(te.academic_year, s.academic_year, '2026-2027') AS academic_year,
                    COALESCE(te.semester, s.semester) AS semester, COALESCE(te.section, s.section, 'A') AS section,
                    'Primary' AS assigned_role, 4 AS prio
             FROM timetable_entries te JOIN subjects s ON te.subject_id = s.subject_id WHERE te.faculty_id = $1
             UNION ALL
             SELECT te.subject_id, COALESCE(te.academic_year, s.academic_year, '2026-2027') AS academic_year,
                    COALESCE(te.semester, s.semester) AS semester, COALESCE(te.section, s.section, 'A') AS section,
                    'Assistant' AS assigned_role, 5 AS prio
             FROM timetable_entries te JOIN subjects s ON te.subject_id = s.subject_id WHERE te.assistant_faculty_id = $1
           ),
           dedup AS (
             SELECT DISTINCT ON (subject_id, academic_year, semester, section)
                    subject_id, academic_year, semester, section, assigned_role
             FROM all_subs
             ORDER BY subject_id, academic_year DESC, semester, section,
               CASE WHEN assigned_role = 'Primary' THEN 0 ELSE 1 END, prio
           )
           SELECT s.subject_id, s.code, s.name, d.semester, d.section, d.academic_year,
                  COALESCE(s.credits, 3) AS credits, s.credits_display, COALESCE(s.is_audit, FALSE) AS is_audit,
                  COALESCE(s.hours_per_week, s.credits, 3) AS weekly_hours,
                  COALESCE(s.course_type, CASE WHEN LOWER(s.name) LIKE '%lab%' THEN 'Laboratory' ELSE 'Core' END) AS course_type,
                  d.assigned_role
           FROM dedup d
           JOIN subjects s ON s.subject_id = d.subject_id
           ORDER BY d.academic_year DESC, d.semester ASC, s.code ASC`,
          [facultyId]
        );
        faculty.assigned_subjects = subRes.rows;
        faculty.allocated_subjects = subRes.rows;
      } catch (_) {
        faculty.assigned_subjects = [];
        faculty.allocated_subjects = [];
      }
      try {
        const timeline = await facultyTimelineService.getFacultyTimeline(faculty.faculty_id, faculty);
        faculty.headline = timeline.headline;
        faculty.about = timeline.about;
        faculty.location = timeline.location;
        faculty.cover_theme = timeline.cover_theme;
        faculty.total_experience_label = timeline.total_experience_label;
        faculty.timeline = timeline;
      } catch (_) {}
      return faculty;
    }
  } catch (err) {
    console.error('[adminFaculty.service] getFacultyById error:', err.message);
  }

  const err = new Error(`Faculty member with ID '${facultyId}' not found.`);
  err.status = 404;
  throw err;
};

/**
 * Create a new faculty member (Transaction: users + faculty)
 */
const createFaculty = async (data, adminIdentifier = 'admin') => {
  const {
    faculty_id,
    employee_id,
    name,
    email,
    phone = '',
    dob = '',
    joining_date = '',
    department = 'Information Science & Engineering',
    designation = 'Assistant Professor',
    qualification = 'Ph.D / M.Tech',
    experience_years = 5,
    mentee_capacity = 15,
    password = DEFAULT_PASSWORD
  } = data;

  if (!name || !email) {
    const err = new Error('Faculty Name and Email are required.');
    err.status = 400;
    throw err;
  }

  // Auto-generate clean Faculty ID if not specified
  const rawId = employee_id || faculty_id;
  let cleanId = rawId ? rawId.trim().toUpperCase() : null;
  if (!cleanId) {
    const nextSeq = fallbackFaculty.length + 1;
    cleanId = `FAC-0${nextSeq}`;
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim();

  // Validate phone number if provided: must be exactly 10 digits
  let cleanPhone = '';
  if (phone !== undefined && phone !== null && String(phone).trim() !== '') {
    const digits = String(phone).trim().replace(/\D/g, '');
    const normalized = (digits.length === 12 && digits.startsWith('91')) ? digits.slice(2) : digits;
    if (normalized.length !== 10) {
      const err = new Error('Faculty phone number must be exactly 10 digits.');
      err.status = 400;
      throw err;
    }
    cleanPhone = normalized;
  }

  const newFacultyObj = {
    faculty_id: cleanId,
    user_id: fallbackFaculty.length + 10,
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    dob: dob || '',
    joining_date: joining_date || '',
    department: 'Information Science & Engineering',
    designation: designation || 'Assistant Professor',
    qualification: qualification || 'M.Tech / Ph.D',
    experience_years: parseInt(experience_years, 10) || 5,
    mentee_capacity: parseInt(mentee_capacity, 10) || 15,
    mentee_count: 0,
    subject_count: 0,
    status: 'Active',
    is_active: true,
    assigned_subjects: []
  };

  let client = null;
  try {
    client = await db.pool.connect();
    await client.query('BEGIN');

    // Check unique
    const check = await client.query(
      `SELECT user_id FROM users WHERE identifier = $1 OR email = $2`,
      [cleanId, cleanEmail]
    );
    if (check.rows.length > 0) {
      const err = new Error(`User with Faculty ID '${cleanId}' or Email '${cleanEmail}' already exists.`);
      err.status = 409;
      throw err;
    }

    const passwordHash = await bcrypt.hash(password || DEFAULT_PASSWORD, SALT_ROUNDS);

    // 1. Insert user
    const userRes = await client.query(
      `INSERT INTO users (identifier, name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, 'faculty', true)
       RETURNING user_id`,
      [cleanId, cleanName, cleanEmail, passwordHash]
    );
    const userId = userRes.rows[0].user_id;
    newFacultyObj.user_id = userId;

    // 2. Insert faculty
    const facRes = await client.query(
      `INSERT INTO faculty (faculty_id, user_id, name, email, department, phone, dob, joining_date, designation, qualification, experience_years, mentee_capacity, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'Active')
       RETURNING *`,
      [cleanId, userId, cleanName, cleanEmail, department, cleanPhone, dob || '', joining_date || '', designation || 'Assistant Professor', qualification || 'M.Tech / Ph.D', parseInt(experience_years, 10) || 5, parseInt(mentee_capacity, 10) || 15]
    );

    // 3. Audit
    try {
      await client.query(
        `INSERT INTO audit_log (user_identifier, action, affected_record, new_value)
         VALUES ($1, 'CREATE_FACULTY', $2, $3)`,
        [adminIdentifier, `faculty:${cleanId}`, JSON.stringify({ faculty_id: cleanId, name: cleanName, email: cleanEmail })]
      );
    } catch (_) { }

    await client.query('COMMIT');
    Object.assign(newFacultyObj, facRes.rows[0]);
  } catch (error) {
    if (client) {
      try { await client.query('ROLLBACK'); } catch (_) {}
    }
    console.warn('[adminFaculty.service] createFaculty DB write skipped, saved in-memory:', error.message);
  } finally {
    if (client) client.release();
  }

  // Update fallbackFaculty
  const existingIdx = fallbackFaculty.findIndex(f => f.faculty_id === cleanId || f.email === cleanEmail);
  if (existingIdx >= 0) {
    fallbackFaculty[existingIdx] = newFacultyObj;
  } else {
    fallbackFaculty.unshift(newFacultyObj);
  }

  return newFacultyObj;
};

/**
 * Edit faculty information
 */
const updateFaculty = async (facultyId, data, adminIdentifier = 'admin') => {
  const current = await getFacultyById(facultyId);
  const {
    name = current.name,
    email = current.email,
    phone = current.phone,
    dob = current.dob,
    joining_date = current.joining_date,
    department = current.department,
    designation = current.designation,
    qualification = current.qualification,
    experience_years = current.experience_years,
    mentee_capacity = current.mentee_capacity,
    status = current.status
  } = data;

  // Validate phone number if updated: must be exactly 10 digits
  let cleanPhone = current.phone || '';
  if (data.phone !== undefined) {
    const rawPhone = String(data.phone || '').trim();
    if (rawPhone !== '') {
      const digits = rawPhone.replace(/\D/g, '');
      const normalized = (digits.length === 12 && digits.startsWith('91')) ? digits.slice(2) : digits;
      if (normalized.length !== 10) {
        const err = new Error('Faculty phone number must be exactly 10 digits.');
        err.status = 400;
        throw err;
      }
      cleanPhone = normalized;
    } else {
      cleanPhone = '';
    }
  }

  const updatedObj = {
    ...current,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: cleanPhone,
    dob: dob || '',
    joining_date: joining_date || '',
    department,
    designation,
    qualification,
    experience_years: parseInt(experience_years, 10) || current.experience_years || 5,
    mentee_capacity: parseInt(mentee_capacity, 10) || current.mentee_capacity || 15,
    status
  };

  let client = null;
  try {
    client = await db.pool.connect();
    await client.query('BEGIN');

    await client.query(
      `UPDATE users SET name = $1, email = $2, updated_at = NOW() WHERE user_id = $3 OR identifier = $4`,
      [name.trim(), email.trim().toLowerCase(), current.user_id, facultyId]
    );

    const res = await client.query(
      `UPDATE faculty
       SET name = $1, email = $2, department = $3, mentee_capacity = $4, status = $5, phone = $6, dob = $7, joining_date = $8, designation = $9, qualification = $10, experience_years = $11
       WHERE faculty_id = $12
       RETURNING *`,
      [name.trim(), email.trim().toLowerCase(), department, parseInt(mentee_capacity, 10), status, cleanPhone, dob || '', joining_date || '', designation || 'Assistant Professor', qualification || 'M.Tech', parseInt(experience_years, 10) || 5, facultyId]
    );

    await client.query('COMMIT');
    if (res.rows && res.rows[0]) Object.assign(updatedObj, res.rows[0]);
  } catch (err) {
    if (client) {
      try { await client.query('ROLLBACK'); } catch (_) {}
    }
    console.warn('[adminFaculty.service] updateFaculty DB error, updated in-memory:', err.message);
  } finally {
    if (client) client.release();
  }

  const targetId = String(facultyId || '').trim().toUpperCase();
  const idx = fallbackFaculty.findIndex(f => 
    f.faculty_id.toUpperCase() === targetId ||
    (f.employee_id && f.employee_id.toUpperCase() === targetId) ||
    (targetId === 'ISDT24' && f.faculty_id === 'FAC-01')
  );
  if (idx >= 0) fallbackFaculty[idx] = updatedObj;

  return updatedObj;
};

/**
 * Activate or deactivate faculty account
 */
const updateFacultyStatus = async (facultyId, status, adminIdentifier = 'admin') => {
  const normalized = status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
  if (!['Active', 'Inactive'].includes(normalized)) {
    const err = new Error("Status must be either 'Active' or 'Inactive'.");
    err.status = 400;
    throw err;
  }

  const current = await getFacultyById(facultyId);

  let client = null;
  try {
    client = await db.pool.connect();
    await client.query('BEGIN');

    await client.query(
      `UPDATE users SET is_active = $1, updated_at = NOW() WHERE user_id = $2`,
      [normalized === 'Active', current.user_id]
    );

    await client.query(
      `UPDATE faculty SET status = $1 WHERE faculty_id = $2`,
      [normalized, facultyId]
    );

    await client.query('COMMIT');
  } catch (err) {
    if (client) {
      try { await client.query('ROLLBACK'); } catch (_) {}
    }
    console.warn('[adminFaculty.service] updateFacultyStatus DB error, updated in-memory:', err.message);
  } finally {
    if (client) client.release();
  }

  const idx = fallbackFaculty.findIndex(f => f.faculty_id.toUpperCase() === facultyId.toUpperCase());
  if (idx >= 0) {
    fallbackFaculty[idx].status = normalized;
    fallbackFaculty[idx].is_active = (normalized === 'Active');
  }

  return { faculty_id: facultyId, status: normalized, is_active: normalized === 'Active' };
};

const addFallbackFaculty = (records = []) => {
  records.forEach(r => {
    const facId = (r.faculty_id || `FAC-${fallbackFaculty.length + 1}`).toUpperCase();
    const existingIdx = fallbackFaculty.findIndex(f => f.faculty_id === facId);
    const facultyObj = {
      faculty_id: facId,
      name: r.name || 'Faculty Member',
      email: r.email || `${facId.toLowerCase()}@sdmcet.ac.in`,
      phone: r.phone || '',
      dob: r.dob || '',
      joining_date: r.joining_date || '',
      department: r.department || 'Information Science & Engineering',
      designation: r.designation || 'Assistant Professor',
      qualification: r.qualification || 'M.Tech',
      experience_years: parseInt(r.experience_years, 10) || 5,
      mentee_capacity: parseInt(r.mentee_capacity, 10) || 15,
      mentee_count: 0,
      subject_count: 0,
      status: 'Active',
      is_active: true,
      user_id: fallbackFaculty.length + 300,
      assigned_subjects: []
    };

    if (existingIdx !== -1) {
      fallbackFaculty[existingIdx] = { ...fallbackFaculty[existingIdx], ...facultyObj };
    } else {
      fallbackFaculty.push(facultyObj);
    }
  });
};

const getFallbackFacultyCount = () => fallbackFaculty.length;

/**
 * Permanently delete a faculty member and unassign references
 */
const deleteFaculty = async (facultyId, adminIdentifier = 'admin') => {
  if (!facultyId) {
    const err = new Error('Faculty ID is required for deletion.');
    err.status = 400;
    throw err;
  }

  try {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      const facRes = await client.query('SELECT faculty_id, user_id, name FROM faculty WHERE faculty_id = $1', [facultyId]);
      if (facRes.rows.length > 0) {
        const fac = facRes.rows[0];

        // 1. Unlink student mentorship
        await client.query('UPDATE students SET mentor_id = NULL WHERE mentor_id = $1', [facultyId]);

        // 2. Unlink subject teaching assignments
        await client.query('UPDATE subjects SET assigned_faculty_id = NULL WHERE assigned_faculty_id = $1', [facultyId]);

        // 3. Remove subject allocations and timetable entries
        await client.query('DELETE FROM subject_allocations WHERE faculty_id = $1', [facultyId]);
        await client.query('DELETE FROM timetable_entries WHERE faculty_id = $1', [facultyId]);

        // 4. Unassign or delete tasks
        await client.query('UPDATE tasks SET assigned_faculty_id = NULL WHERE assigned_faculty_id = $1', [facultyId]);

        // 5. Remove user documents & notifications
        if (fac.user_id) {
          await client.query('DELETE FROM documents WHERE user_id = $1', [fac.user_id]);
          await client.query('DELETE FROM notifications WHERE user_id = $1', [fac.user_id]);
        }

        // 6. Delete faculty profile
        await client.query('DELETE FROM faculty WHERE faculty_id = $1', [facultyId]);

        // 7. Delete user login account
        if (fac.user_id) {
          await client.query('DELETE FROM users WHERE user_id = $1', [fac.user_id]);
        }

        // Audit log
        try {
          await client.query(
            `INSERT INTO audit_log (user_identifier, action, affected_record)
             VALUES ($1, 'FACULTY_DELETED', $2)`,
            [adminIdentifier, `faculty:${facultyId}`]
          );
        } catch (_) {}

        await client.query('COMMIT');
      }
    } catch (txErr) {
      await client.query('ROLLBACK');
      throw txErr;
    } finally {
      client.release();
    }
  } catch (dbErr) {
    console.warn('[adminFaculty.service] DB delete error, syncing fallback memory:', dbErr.message);
  }

  const idx = fallbackFaculty.findIndex(f => String(f.faculty_id) === String(facultyId));
  if (idx !== -1) {
    fallbackFaculty.splice(idx, 1);
  }

  return { success: true, faculty_id: facultyId };
};


/**
 * Bulk delete faculty by array of IDs
 */
const bulkDeleteFaculty = async (facultyIds = [], adminIdentifier = 'admin') => {
  if (!Array.isArray(facultyIds) || facultyIds.length === 0) {
    return { deletedCount: 0, deletedIds: [] };
  }
  const deletedIds = [];
  for (const id of facultyIds) {
    try {
      await deleteFaculty(id, adminIdentifier);
      deletedIds.push(id);
    } catch (err) {
      console.warn(`[adminFaculty.service] Error deleting faculty ${id}:`, err.message);
    }
  }
  return { deletedCount: deletedIds.length, deletedIds };
};

/**
 * Delete ALL faculty records
 */
const deleteAllFaculty = async (adminIdentifier = 'admin') => {
  let deletedCount = 0;
  try {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Unlink student mentorship
      await client.query('UPDATE students SET mentor_id = NULL');

      // 2. Unlink subject teaching assignments
      await client.query('UPDATE subjects SET assigned_faculty_id = NULL');

      // 3. Clear allocations and timetable entries
      await client.query('DELETE FROM subject_allocations');
      await client.query('DELETE FROM timetable_entries');

      // 4. Unassign tasks
      await client.query('UPDATE tasks SET assigned_faculty_id = NULL');

      // 5. Select faculty user IDs
      const facRes = await client.query('SELECT user_id FROM faculty');
      const userIds = facRes.rows.map(r => r.user_id).filter(Boolean);
      deletedCount = facRes.rowCount || 0;

      // 6. Delete faculty
      await client.query('DELETE FROM faculty');

      // 7. Delete user records
      if (userIds.length > 0) {
        try { await client.query('DELETE FROM documents WHERE user_id = ANY($1)', [userIds]); } catch (_) {}
        try { await client.query('DELETE FROM notifications WHERE user_id = ANY($1)', [userIds]); } catch (_) {}
        await client.query('DELETE FROM users WHERE user_id = ANY($1)', [userIds]);
      } else {
        await client.query("DELETE FROM users WHERE role = 'faculty'");
      }

      // 8. Audit log
      try {
        await client.query(
          `INSERT INTO audit_log (user_identifier, action, affected_record)
           VALUES ($1, 'ALL_FACULTY_DELETED', $2)`,
          [adminIdentifier, `faculty:all (${deletedCount} records)`]
        );
      } catch (_) {}

      await client.query('COMMIT');
    } catch (txErr) {
      await client.query('ROLLBACK');
      throw txErr;
    } finally {
      client.release();
    }
  } catch (err) {
    console.warn('[adminFaculty.service] DB deleteAllFaculty failed, resetting fallback:', err.message);
  }

  const fallbackCount = fallbackFaculty.length;
  fallbackFaculty.length = 0;
  return { success: true, deletedCount: deletedCount || fallbackCount };
};

module.exports = {
  getFaculty,
  getAllFaculty: getFaculty,
  getFacultyById,
  createFaculty,
  updateFaculty,
  updateFacultyStatus,
  deleteFaculty,
  bulkDeleteFaculty,
  deleteAllFaculty,
  getFallbackFacultyCount,
  addFallbackFaculty,
  fallbackFaculty
};
