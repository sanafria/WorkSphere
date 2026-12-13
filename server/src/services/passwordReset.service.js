/**
 * Password Reset via Email OTP Service
 * 1. requestPasswordResetOtp(identifier) -> generates 6-digit OTP, emails user
 * 2. verifyOtpAndResetPassword(identifier, otp, newPassword) -> verifies OTP & updates bcrypt password
 */

const crypto = require('crypto');
const bcrypt = require('bcrypt');
const db = require('../config/db');
const emailService = require('./email.service');

const SALT_ROUNDS = 10;
const OTP_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;

let tableReady = false;
async function ensureOtpTable() {
  if (tableReady) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS password_reset_otps (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
      email VARCHAR(255) NOT NULL,
      otp_hash VARCHAR(255) NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      attempts INT DEFAULT 0,
      used BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    )
  `);
  tableReady = true;
}

function maskEmail(email) {
  const [local, domain] = String(email || '').split('@');
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0]}***@${domain}`;
  return `${local[0]}${'*'.repeat(Math.min(5, local.length - 2))}${local[local.length - 1]}@${domain}`;
}

async function resolveUserByIdentifier(identifier) {
  const clean = String(identifier || '').trim();
  if (!clean) {
    const err = new Error('Please enter your User ID, USN, or registered Email.');
    err.status = 400;
    throw err;
  }

  const res = await db.query(
    `SELECT
       u.user_id,
       u.identifier,
       u.name,
       u.role,
       COALESCE(NULLIF(TRIM(u.email), ''), NULLIF(TRIM(st.email), ''), NULLIF(TRIM(f.email), '')) AS resolved_email
     FROM users u
     LEFT JOIN students st ON st.user_id = u.user_id
     LEFT JOIN faculty f ON f.user_id = u.user_id
     WHERE LOWER(u.identifier) = LOWER($1)
        OR LOWER(u.email) = LOWER($1)
        OR LOWER(st.usn) = LOWER($1)
        OR LOWER(st.email) = LOWER($1)
        OR LOWER(f.faculty_id) = LOWER($1)
        OR LOWER(f.email) = LOWER($1)
     LIMIT 1`,
    [clean]
  );

  if (!res.rows || res.rows.length === 0) {
    const err = new Error('No account found matching that User ID, USN, or Email.');
    err.status = 404;
    throw err;
  }

  const user = res.rows[0];
  if (!user.resolved_email || !user.resolved_email.includes('@')) {
    const err = new Error('No valid email address is registered for this account. Please update your email with the department.');
    err.status = 400;
    throw err;
  }

  return user;
}

async function requestPasswordResetOtp(identifier) {
  await ensureOtpTable();
  const user = await resolveUserByIdentifier(identifier);

  const otp = String(crypto.randomInt(100000, 1000000));
  const otpHash = await bcrypt.hash(otp, SALT_ROUNDS);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  // Send email FIRST before persisting (if SMTP fails, user gets immediate error)
  await emailService.sendPasswordResetOtp(user.resolved_email, user.name, otp);

  // Invalidate previous unused OTPs for this user
  await db.query(`UPDATE password_reset_otps SET used = TRUE WHERE user_id = $1 AND used = FALSE`, [user.user_id]);

  await db.query(
    `INSERT INTO password_reset_otps (user_id, email, otp_hash, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [user.user_id, user.resolved_email, otpHash, expiresAt]
  );

  const masked = maskEmail(user.resolved_email);
  return {
    success: true,
    masked_email: masked,
    expires_in_minutes: OTP_EXPIRY_MINUTES,
    message: `A 6-digit OTP has been sent to ${masked}. It is valid for ${OTP_EXPIRY_MINUTES} minutes.`
  };
}

async function verifyOtpAndResetPassword(identifier, otp, newPassword) {
  await ensureOtpTable();

  const cleanOtp = String(otp || '').trim();
  const cleanPwd = String(newPassword || '');

  if (!/^\d{6}$/.test(cleanOtp)) {
    const err = new Error('Please enter a valid 6-digit OTP.');
    err.status = 400;
    throw err;
  }
  if (cleanPwd.length < 6) {
    const err = new Error('New password must be at least 6 characters long.');
    err.status = 400;
    throw err;
  }

  const user = await resolveUserByIdentifier(identifier);

  const otpRes = await db.query(
    `SELECT * FROM password_reset_otps
     WHERE user_id = $1 AND used = FALSE
     ORDER BY created_at DESC
     LIMIT 1`,
    [user.user_id]
  );

  if (!otpRes.rows || otpRes.rows.length === 0) {
    const err = new Error('No active OTP found. Please request a new OTP.');
    err.status = 400;
    throw err;
  }

  const record = otpRes.rows[0];
  if (new Date(record.expires_at) < new Date()) {
    await db.query(`UPDATE password_reset_otps SET used = TRUE WHERE id = $1`, [record.id]);
    const err = new Error('OTP has expired. Please request a new OTP.');
    err.status = 400;
    throw err;
  }

  if ((record.attempts || 0) >= MAX_OTP_ATTEMPTS) {
    await db.query(`UPDATE password_reset_otps SET used = TRUE WHERE id = $1`, [record.id]);
    const err = new Error('Too many incorrect OTP attempts. Please request a new OTP.');
    err.status = 429;
    throw err;
  }

  const isMatch = await bcrypt.compare(cleanOtp, record.otp_hash);
  if (!isMatch) {
    await db.query(`UPDATE password_reset_otps SET attempts = attempts + 1 WHERE id = $1`, [record.id]);
    const remaining = Math.max(0, MAX_OTP_ATTEMPTS - (record.attempts + 1));
    const err = new Error(`Invalid OTP. ${remaining} attempt(s) remaining.`);
    err.status = 400;
    throw err;
  }

  // OTP verified! Update password hash & unlock account
  const newHash = await bcrypt.hash(cleanPwd, SALT_ROUNDS);
  await db.query(
    `UPDATE users
     SET password_hash = $1,
         failed_login_attempts = 0,
         locked_until = NULL
     WHERE user_id = $2`,
    [newHash, user.user_id]
  );

  await db.query(`UPDATE password_reset_otps SET used = TRUE WHERE id = $1`, [record.id]);

  return {
    success: true,
    message: 'Password updated successfully! You can now sign in with your new password.'
  };
}

function normalizeDob(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  // YYYY-MM-DD
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  // DD-MM-YYYY or DD/MM/YYYY
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return s;
}

/**
 * Self-Service Password Reset via Identity Verification (USN/ID + Registered Email + DOB)
 * Works immediately with zero external email/SMTP setup required.
 */
async function verifyIdentityAndResetPassword({ identifier, email, dob, new_password }) {
  const cleanId = String(identifier || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanDob = normalizeDob(dob);
  const cleanPwd = String(new_password || '');

  if (!cleanId || !cleanEmail || !cleanDob) {
    const err = new Error('User ID / USN, Registered Email, and Date of Birth are all required.');
    err.status = 400;
    throw err;
  }
  if (cleanPwd.length < 6) {
    const err = new Error('New password must be at least 6 characters long.');
    err.status = 400;
    throw err;
  }

  const res = await db.query(
    `SELECT
       u.user_id,
       u.identifier,
       u.name,
       u.role,
       u.email AS user_email,
       st.usn,
       st.email AS student_email,
       st.dob AS student_dob,
       f.faculty_id,
       f.email AS faculty_email,
       f.dob AS faculty_dob
     FROM users u
     LEFT JOIN students st ON st.user_id = u.user_id
     LEFT JOIN faculty f ON f.user_id = u.user_id
     WHERE LOWER(u.identifier) = LOWER($1)
        OR LOWER(st.usn) = LOWER($1)
        OR LOWER(f.faculty_id) = LOWER($1)
     LIMIT 1`,
    [cleanId]
  );

  if (!res.rows || res.rows.length === 0) {
    const err = new Error('Verification failed: User ID / USN not found.');
    err.status = 404;
    throw err;
  }

  const u = res.rows[0];
  const validEmails = [u.user_email, u.student_email, u.faculty_email]
    .filter(Boolean)
    .map(e => String(e).trim().toLowerCase());

  if (!validEmails.includes(cleanEmail)) {
    const err = new Error('Verification failed: Email address does not match our records.');
    err.status = 400;
    throw err;
  }

  const storedDob = normalizeDob(u.student_dob || u.faculty_dob || '');
  if (!storedDob) {
    const err = new Error('Date of Birth is not on file for this account. Please contact the ISE Department Office.');
    err.status = 400;
    throw err;
  }

  if (storedDob !== cleanDob) {
    const err = new Error('Verification failed: Date of Birth does not match our records.');
    err.status = 400;
    throw err;
  }

  const newHash = await bcrypt.hash(cleanPwd, SALT_ROUNDS);
  await db.query(
    `UPDATE users
     SET password_hash = $1,
         failed_login_attempts = 0,
         locked_until = NULL
     WHERE user_id = $2`,
    [newHash, u.user_id]
  );

  return {
    success: true,
    message: 'Identity verified! Your password has been updated. You can now sign in with your new password.'
  };
}

module.exports = {
  requestPasswordResetOtp,
  verifyOtpAndResetPassword,
  verifyIdentityAndResetPassword
};
