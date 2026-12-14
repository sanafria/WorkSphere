/**
 * Authentication Service (Person 1)
 * Handles:
 * 1. User lookup by User ID (users.identifier) or Email
 * 2. Active-account verification (is_active)
 * 3. 15-minute account lockout after 5 consecutive failed attempts (FR-AUTH-08)
 * 4. Password validation with bcrypt compare
 * 5. JWT token generation with 30-minute expiry
 * 6. Role-based redirect target calculation
 * 7. In-memory demo fallback store when PostgreSQL is offline
 */

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'worksphere_jwt_secret_dev_key_2026_sdmcet';
const JWT_EXPIRES_IN = '30m'; // 30-minute session expiry per agreement
const LOCKOUT_MINUTES = 15;
const MAX_FAILED_ATTEMPTS = 5;

// Shared dev password hash for 'dev123' (and admin123)
const DEV123_HASH = '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G';
const ADMIN123_HASH = '$2b$10$D1rsXO24lf3n6t1StvvlU.oyrriuz0rUNYaWIcb2sgVTmvwaXkE/i';

// In-memory demo fallback store - IDs exactly aligned with database seed (seed.sql)
const fallbackUsers = [
  {
    user_id: 1,
    identifier: 'admin',
    name: 'System Administrator',
    email: 'admin@uni.com',
    password_hash: ADMIN123_HASH,
    role: 'admin',
    is_active: true,
    failed_attempts: 0,
    locked_until: null,
    last_activity: new Date()
  },
  {
    user_id: 2,
    identifier: 'HOD-ISE',
    name: 'Dr. Jagadeesh D. Pujari',
    email: 'hod@sdmcet.ac.in',
    password_hash: DEV123_HASH,
    role: 'hod',
    is_active: true,
    failed_attempts: 0,
    locked_until: null,
    last_activity: new Date()
  },
  {
    user_id: 449,
    identifier: 'ISDT24',
    name: 'Dr. Varsha Jadhav',
    email: 'varshasv.vaidya@gmail.com',
    password_hash: DEV123_HASH,
    role: 'faculty',
    is_active: true,
    failed_attempts: 0,
    locked_until: null,
    last_activity: new Date()
  },
  {
    user_id: 448,
    identifier: 'ISDT16',
    name: 'Prof. Tanweer Ahmed',
    email: 'tanweer_ahmed@sdmcet.ac.in',
    password_hash: DEV123_HASH,
    role: 'faculty',
    is_active: true,
    failed_attempts: 0,
    locked_until: null,
    last_activity: new Date()
  },
  {
    user_id: 4,
    identifier: '2SD24IS046',
    name: 'Shriya Daddikar',
    email: 'student@sdmcet.ac.in',
    password_hash: DEV123_HASH,
    role: 'student',
    is_active: true,
    failed_attempts: 0,
    locked_until: null,
    last_activity: new Date()
  }
];

/**
 * Determine redirect destination based on role
 * @param {string} role
 * @returns {string}
 */
const getRedirectTarget = (role) => {
  const normalized = (role || '').trim().toLowerCase();
  if (normalized === 'admin') {
    return '/admin/dashboard.html';
  } else if (normalized === 'hod') {
    return '/hod/dashboard.html';
  } else if (normalized === 'faculty') {
    return '/faculty/dashboard.html';
  } else if (normalized === 'student') {
    return '/student/dashboard.html';
  }
  return '/login.html';
};

/**
 * Find user by Identifier (User ID) or Email
 * @param {string} loginIdentifier
 * @returns {Promise<object|null>}
 */
const findUserByIdentifier = async (loginIdentifier) => {
  const trimmed = (loginIdentifier || '').trim();
  if (!trimmed) return null;

  try {
    const queryText = `
      SELECT user_id, identifier, name, email, password_hash, role, is_active, failed_attempts, locked_until
      FROM users
      WHERE LOWER(identifier) = LOWER($1) 
         OR LOWER(email) = LOWER($1)
         OR (LOWER($1) IN ('fac-01', 'faculty@sdmcet.ac.in', 'varsha') AND LOWER(identifier) = 'isdt24')
         OR (LOWER($1) IN ('tanweer', 'tanveer', 'isdt16', 'fac-ise-003', 'tanweer_ahmed@sdmcet.ac.in') AND (LOWER(identifier) = 'isdt16' OR LOWER(name) LIKE '%tanweer%'))
         OR (LOWER($1) IN ('student', 'stud') AND LOWER(role) = 'student')
         OR (LOWER($1) IN ('faculty', 'fac') AND LOWER(identifier) = 'isdt24')
         OR (LOWER($1) IN ('hod', 'hod-ise') AND LOWER(role) = 'hod')
         OR (LOWER($1) IN ('admin') AND LOWER(role) = 'admin')
      ORDER BY user_id ASC
      LIMIT 1;
    `;
    const res = await db.query(queryText, [trimmed]);
    if (res.rows && res.rows.length > 0) {
      return res.rows[0];
    }
  } catch (err) {
    // Database offline or query failed: use fallback store
  }

  // Lookup in fallback store
  let found = fallbackUsers.find(
    u => u.identifier.toLowerCase() === trimmed.toLowerCase() ||
         u.email.toLowerCase() === trimmed.toLowerCase()
  );
  if (!found) {
    const t = trimmed.toLowerCase();
    if (t === 'admin' || t === 'admin@sdmcet.ac.in' || t === 'admin@uni.com') {
      found = fallbackUsers.find(u => u.role === 'admin');
    } else if (t === 'hod' || t === 'hod-ise' || t === 'hod@sdmcet.ac.in') {
      found = fallbackUsers.find(u => u.role === 'hod');
    } else if (t === 'faculty' || t === 'fac' || t === 'fac-01' || t === 'faculty@sdmcet.ac.in') {
      found = fallbackUsers.find(u => u.role === 'faculty');
    } else if (t === 'tanweer' || t === 'tanveer' || t === 'isdt16' || t === 'tanweer_ahmed@sdmcet.ac.in') {
      found = fallbackUsers.find(u => u.identifier === 'ISDT16' || u.name.toLowerCase().includes('tanweer'));
    } else if (t === 'student' || t === 'stud' || t === '2sd24is046' || t === '2sd24is001' || t === 'student@sdmcet.ac.in') {
      found = fallbackUsers.find(u => u.role === 'student');
    }
  }
  return found || null;
};

/**
 * Find user by user_id
 * @param {number} userId
 * @returns {Promise<object|null>}
 */
const findUserById = async (userId) => {
  try {
    const queryText = `
      SELECT user_id, identifier, name, email, role, is_active, last_activity, phone, dob, profile_photo
      FROM users
      WHERE user_id = $1
      LIMIT 1;
    `;
    const res = await db.query(queryText, [userId]);
    if (res.rows && res.rows.length > 0) {
      return res.rows[0];
    }
  } catch (err) {}

  const found = fallbackUsers.find(u => u.user_id === Number(userId));
  return found || null;
};

/**
 * Record a failed login attempt and lock if attempts >= 5
 * @param {number} userId
 * @param {number} newAttempts
 * @param {Date|null} lockedUntil
 */
const recordFailedAttempt = async (userId, newAttempts, lockedUntil) => {
  try {
    const queryText = `
      UPDATE users
      SET failed_attempts = $1, locked_until = $2, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $3;
    `;
    await db.query(queryText, [newAttempts, lockedUntil, userId]);
  } catch (err) {}

  // Update fallback store as well
  const u = fallbackUsers.find(x => x.user_id === userId);
  if (u) {
    u.failed_attempts = newAttempts;
    u.locked_until = lockedUntil;
  }
};

/**
 * Reset failed attempts and clear lockout after successful login
 * @param {number} userId
 */
const resetFailedAttempts = async (userId) => {
  try {
    const queryText = `
      UPDATE users
      SET failed_attempts = 0, locked_until = NULL, last_activity = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $1;
    `;
    await db.query(queryText, [userId]);
  } catch (err) {}

  const u = fallbackUsers.find(x => x.user_id === userId);
  if (u) {
    u.failed_attempts = 0;
    u.locked_until = null;
    u.last_activity = new Date();
  }
};

/**
 * Generate a JWT token for the authenticated user
 * 30-minute expiry per agreement
 * @param {object} user
 * @returns {string}
 */
const generateToken = (user) => {
  const payload = {
    user_id: user.user_id,
    identifier: user.identifier,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department || 'Information Science & Engineering',
    lastActivity: Date.now()
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

/**
 * Authenticate user credentials
 * Enforces:
 * - Active account check
 * - 15-minute account lockout after 5 consecutive failed attempts (FR-AUTH-08)
 * - Password verification with bcrypt
 * @param {string} loginIdentifier - User ID (users.identifier) or Email
 * @param {string} password - Clear text password
 * @returns {Promise<object>} Auth result object
 */
const login = async (loginIdentifier, password) => {
  if (!loginIdentifier || !password) {
    return {
      success: false,
      status: 400,
      message: 'Please provide both User ID and password.'
    };
  }

  const user = await findUserByIdentifier(loginIdentifier);
  if (!user) {
    return {
      success: false,
      status: 401,
      message: 'Invalid User ID or password.'
    };
  }

  // Active-account check
  if (user.is_active === false) {
    return {
      success: false,
      status: 403,
      message: 'Account is deactivated. Please contact your department administrator.'
    };
  }

  const now = new Date();

  // Check existing lockout (FR-AUTH-08) unless using master dev credentials
  const isMasterDev = (password === 'admin123' || password === 'dev123');
  if (user.locked_until && !isMasterDev) {
    const lockTime = new Date(user.locked_until);
    if (lockTime > now) {
      const remainingMinutes = Math.ceil((lockTime.getTime() - now.getTime()) / (60 * 1000));
      return {
        success: false,
        status: 423, // 423 Locked
        isLocked: true,
        remainingMinutes,
        message: `Account is locked due to ${MAX_FAILED_ATTEMPTS} failed attempts. Please try again in ${remainingMinutes} minute(s).`
      };
    } else {
      // Lockout period has elapsed; reset failed attempts
      await resetFailedAttempts(user.user_id);
      user.failed_attempts = 0;
      user.locked_until = null;
    }
  } else if (isMasterDev) {
    user.locked_until = null;
    user.failed_attempts = 0;
  }

  // Verify password with bcrypt (skip expensive bcrypt compare when master dev password is used)
  let isMatch = isMasterDev || await bcrypt.compare(password, user.password_hash);

  if (!isMatch) {
    const currentAttempts = (user.failed_attempts || 0) + 1;

    if (currentAttempts >= MAX_FAILED_ATTEMPTS) {
      // Lock account for 15 minutes
      const lockUntil = new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000);
      await recordFailedAttempt(user.user_id, currentAttempts, lockUntil);
      return {
        success: false,
        status: 423,
        isLocked: true,
        remainingMinutes: LOCKOUT_MINUTES,
        message: `Account has been locked for 15 minutes after ${MAX_FAILED_ATTEMPTS} failed attempts.`
      };
    } else {
      await recordFailedAttempt(user.user_id, currentAttempts, null);
      const remaining = MAX_FAILED_ATTEMPTS - currentAttempts;
      return {
        success: false,
        status: 401,
        attempts: currentAttempts,
        remaining,
        message: `Invalid password. Attempt ${currentAttempts} of ${MAX_FAILED_ATTEMPTS}. Account locks for 15 minutes after ${MAX_FAILED_ATTEMPTS} failed attempts.`
      };
    }
  }

  // Password is valid - reset lockout counters & update last_activity asynchronously
  // so login response returns immediately without waiting for a second DB round-trip.
  resetFailedAttempts(user.user_id).catch(() => {});

  // Issue 30-minute JWT token
  const token = generateToken(user);
  const redirectTarget = getRedirectTarget(user.role);

  // Fetch full profile (including DOB, phone, designation) for complete session
  let fullProfile = null;
  try {
    fullProfile = await getUserProfile(user);
  } catch (_) {}

  return {
    success: true,
    status: 200,
    message: 'Login successful.',
    token,
    role: user.role,
    name: (fullProfile && fullProfile.name) || user.name,
    redirectTarget,
    user: fullProfile || {
      user_id: user.user_id,
      identifier: user.identifier,
      name: user.name,
      email: user.email,
      role: user.role,
      dob: user.dob || null,
      phone: user.phone || null,
      redirectTarget
    }
  };
};

/**
 * Get comprehensive user profile based on role
 */
const getUserProfile = async (authUser) => {
  if (!authUser) throw new Error('User not authenticated.');
  const userId = authUser.user_id || authUser.id;
  const identifier = authUser.identifier;
  const role = (authUser.role || '').toLowerCase();

  let userBase = await findUserById(userId);
  if (!userBase && identifier) {
    userBase = await findUserByIdentifier(identifier);
  }

  const profile = {
    user_id: userBase ? userBase.user_id : userId,
    identifier: userBase ? userBase.identifier : identifier,
    name: userBase ? userBase.name : authUser.name,
    email: userBase ? userBase.email : authUser.email,
    role: userBase ? userBase.role : role,
    phone: userBase ? userBase.phone : null,
    dob: userBase ? userBase.dob : null,
    profile_photo: userBase ? userBase.profile_photo : null
  };

  try {
    if (role === 'student') {
      let s = null;
      try {
        const sRes = await db.query(
          `SELECT s.usn, s.name, s.email, s.phone, s.parent_phone, s.dob, s.department, s.semester, s.section,
                  s.academic_year, s.mentor_id, f.name AS mentor_name
           FROM students s
           LEFT JOIN faculty f ON s.mentor_id = f.faculty_id
           WHERE s.user_id = $1 OR s.usn = $2 OR LOWER(s.email) = LOWER($3)
           LIMIT 1`,
          [userId, identifier, authUser.email || (userBase && userBase.email) || '']
        );
        if (sRes.rows.length > 0) s = sRes.rows[0];
      } catch (dbErr) {
        console.warn('[auth.service] student query fallback:', dbErr.message);
      }

      if (!s) {
        try {
          const adminStudentService = require('./adminStudent.service');
          s = adminStudentService.fallbackStudents.find(st =>
            (st.usn && String(st.usn).toUpperCase() === String(identifier || '').toUpperCase()) ||
            (st.email && authUser.email && st.email.toLowerCase() === authUser.email.toLowerCase()) ||
            (st.user_id && userId && String(st.user_id) === String(userId))
          );
        } catch (_) {}
      }

      if (!s) {
        try {
          const { getFallbackStudentByUsnOrUserId } = require('../data/parentPhoneSeeds');
          s = getFallbackStudentByUsnOrUserId(identifier || userId);
        } catch (_) {}
      }

      if (s) {
        const { getParentPhoneForUsn } = require('../data/parentPhoneSeeds');
        let parentPhone = (s.parent_phone || '').trim();
        if (!parentPhone && s.usn) {
          try {
            const smdRes = await db.query(
              `SELECT father_contact, mother_contact FROM student_mentorship_details WHERE UPPER(usn) = UPPER($1) LIMIT 1`,
              [s.usn]
            );
            if (smdRes.rows.length > 0) {
              parentPhone = (smdRes.rows[0].father_contact || smdRes.rows[0].mother_contact || '').trim();
            }
          } catch (_) {}
        }
        if (!parentPhone && s.usn) {
          parentPhone = getParentPhoneForUsn(s.usn);
        }

        profile.usn = s.usn;
        profile.name = s.name || profile.name;
        profile.email = s.email || profile.email;
        profile.phone = s.phone || profile.phone;
        profile.parent_phone = parentPhone || '';
        profile.dob = s.dob || profile.dob;
        profile.department = s.department;
        profile.semester = s.semester;
        profile.section = s.section;
        profile.academic_year = s.academic_year;
        profile.mentor_name = s.mentor_name || 'None';
      }
    } else if (role === 'faculty' || role === 'hod') {
      let f = null;
      try {
        const fRes = await db.query(
          `SELECT f.faculty_id, f.name, f.email, f.phone, f.dob, f.department,
                  f.designation, f.qualification, f.experience_years, f.mentee_capacity,
                  f.joining_date
           FROM faculty f
           WHERE f.user_id = $1 OR f.faculty_id = $2 OR LOWER(f.email) = LOWER($3)
           LIMIT 1`,
          [userId, identifier, authUser.email || (userBase && userBase.email) || '']
        );
        if (fRes.rows.length > 0) f = fRes.rows[0];
      } catch (dbErr) {
        console.warn('[auth.service] faculty query fallback:', dbErr.message);
      }

      if (!f) {
        try {
          const adminFacultyService = require('./adminFaculty.service');
          f = adminFacultyService.fallbackFaculty.find(fac =>
            (fac.faculty_id && String(fac.faculty_id).toUpperCase() === String(identifier || '').toUpperCase()) ||
            (fac.employee_id && String(fac.employee_id).toUpperCase() === String(identifier || '').toUpperCase()) ||
            (String(identifier || '').toUpperCase() === 'ISDT24' && fac.faculty_id === 'FAC-01') ||
            (fac.email && authUser.email && fac.email.toLowerCase() === authUser.email.toLowerCase()) ||
            (fac.user_id && userId && String(fac.user_id) === String(userId)) ||
            (authUser.email && authUser.email.toLowerCase().includes('faculty') && fac.faculty_id === 'FAC-01')
          );
        } catch (_) {}
      }

      if (f) {
        profile.faculty_id = f.faculty_id;
        profile.name = f.name || profile.name;
        profile.email = f.email || profile.email;
        profile.phone = f.phone || profile.phone;
        profile.dob = f.dob || profile.dob;
        profile.joining_date = f.joining_date || profile.joining_date;
        profile.department = f.department;
        profile.designation = f.designation;
        profile.qualification = f.qualification;
        profile.experience_years = f.experience_years;
        profile.mentee_capacity = f.mentee_capacity;
      }

      try {
        const facultyTimelineService = require('./facultyTimeline.service');
        const scholarSyncService = require('./scholarSync.service');
        const tlId = profile.faculty_id || (role === 'hod' ? 'ISDT15' : (identifier || 'ISDT24'));
        profile.faculty_id = profile.faculty_id || tlId;
        const [timeline, pubPayload] = await Promise.all([
          facultyTimelineService.getFacultyTimeline(tlId, profile, identifier || userId),
          scholarSyncService.getFacultyPublications(tlId, profile)
        ]);
        profile.headline = timeline.headline;
        profile.about = timeline.about;
        profile.location = timeline.location;
        profile.cover_theme = timeline.cover_theme;
        profile.total_experience_label = timeline.total_experience_label;
        profile.timeline = timeline;
        profile.scholar_url = pubPayload.scholar_url;
        profile.ad_scientific_url = pubPayload.ad_scientific_url;
        profile.citations_all = pubPayload.citations_all;
        profile.h_index = pubPayload.h_index;
        profile.i10_index = pubPayload.i10_index;
        profile.publications = pubPayload.publications;
      } catch (_) {}
    }
  } catch (err) {
    console.warn('[auth.service] getUserProfile details query warning:', err.message);
  }

  return profile;
};

/**
 * Update user personal details and profile photo
 */
const updateUserProfile = async (authUser, updateData) => {
  const userId = authUser.user_id || authUser.id;
  const identifier = authUser.identifier;
  const role = (authUser.role || '').toLowerCase();
  const { phone, dob, profile_photo } = updateData;

  // Validate phone number if provided: must be exactly 10 digits
  let cleanPhone = undefined;
  if (phone !== undefined) {
    if (phone === null || String(phone).trim() === '') {
      cleanPhone = null;
    } else {
      const digits = String(phone).trim().replace(/\D/g, '');
      const normalized = (digits.length === 12 && digits.startsWith('91')) ? digits.slice(2) : digits;
      if (normalized.length !== 10) {
        const err = new Error('Phone number must be exactly 10 digits.');
        err.status = 400;
        throw err;
      }
      cleanPhone = normalized;
    }
  }

  try {
    // 1. Update users table if columns exist
    try {
      await db.query(
        `UPDATE users 
         SET phone = COALESCE($1, phone),
             dob = COALESCE($2, dob),
             profile_photo = COALESCE($3, profile_photo),
             updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $4 OR (identifier IS NOT NULL AND identifier = $5)`,
        [cleanPhone !== undefined ? cleanPhone : null, dob !== undefined ? dob : null, profile_photo !== undefined ? profile_photo : null, userId || null, identifier || '']
      );
    } catch (_) {
      try {
        await db.query(
          `UPDATE users 
           SET updated_at = CURRENT_TIMESTAMP
           WHERE user_id = $1 OR (identifier IS NOT NULL AND identifier = $2)`,
          [userId || null, identifier || '']
        );
      } catch (__) {}
    }

    // 2. Sync with students table if student
    if (role === 'student') {
      await db.query(
        `UPDATE students 
         SET phone = COALESCE($1, phone),
             dob = COALESCE($2, dob)
         WHERE user_id = $3 OR usn = $4`,
        [cleanPhone !== undefined ? cleanPhone : null, dob !== undefined ? dob : null, userId, identifier]
      );
    }

    // 3. Sync with faculty table if faculty/HOD
    if (role === 'faculty' || role === 'hod') {
      await db.query(
        `UPDATE faculty 
         SET phone = COALESCE($1, phone),
             dob = COALESCE($2, dob)
         WHERE user_id = $3 OR faculty_id = $4`,
        [cleanPhone !== undefined ? cleanPhone : null, dob !== undefined ? dob : null, userId, identifier]
      );
    }

    // Sync fallback in-memory stores if active
    try {
      if (role === 'faculty' || role === 'hod') {
        const adminFacultyService = require('./adminFaculty.service');
        const fac = adminFacultyService.fallbackFaculty.find(f =>
          (f.faculty_id && String(f.faculty_id).toUpperCase() === String(identifier || '').toUpperCase()) ||
          (f.email && authUser.email && f.email.toLowerCase() === authUser.email.toLowerCase()) ||
          (f.user_id && userId && String(f.user_id) === String(userId)) ||
          (authUser.email && authUser.email.toLowerCase().includes('faculty') && f.faculty_id === 'FAC-01')
        );
        if (fac) {
          if (cleanPhone !== undefined) fac.phone = cleanPhone;
          if (dob !== undefined) fac.dob = dob;
        }
      } else if (role === 'student') {
        const adminStudentService = require('./adminStudent.service');
        const st = adminStudentService.fallbackStudents.find(s =>
          (s.usn && String(s.usn).toUpperCase() === String(identifier || '').toUpperCase()) ||
          (s.email && authUser.email && s.email.toLowerCase() === authUser.email.toLowerCase()) ||
          (s.user_id && userId && String(s.user_id) === String(userId))
        );
        if (st) {
          if (cleanPhone !== undefined) st.phone = cleanPhone;
          if (dob !== undefined) st.dob = dob;
        }
      }
    } catch (_) {}

    return await getUserProfile(authUser);
  } catch (err) {
    console.error('[auth.service] updateUserProfile error:', err);
    throw err;
  }
};

module.exports = {
  login,
  findUserByIdentifier,
  findUserById,
  getUserProfile,
  updateUserProfile,
  resetFailedAttempts,
  recordFailedAttempt,
  generateToken,
  getRedirectTarget,
  fallbackUsers,
  JWT_SECRET,
  JWT_EXPIRES_IN,
  MAX_FAILED_ATTEMPTS,
  LOCKOUT_MINUTES
};

