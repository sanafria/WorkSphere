/**
 * Authentication Controller
 * Handles user login and admin-only registration.
 */

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const SALT_ROUNDS = 10;
const JWT_EXPIRES_IN = '8h';

/**
 * POST /api/auth/login
 * Public endpoint to authenticate user and issue JWT.
 * Payload includes user_id and role; token expires in 8h.
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.'
      });
    }

    const trimmedEmail = email.trim().toLowerCase();

    // Query user by email
    const queryText = `
      SELECT user_id, name, email, password_hash, role
      FROM users
      WHERE LOWER(email) = $1
    `;
    const result = await db.query(queryText, [trimmedEmail]);

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const user = result.rows[0];

    // Verify password hash
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    // Generate JWT token (expires in 8 hours)
    const secret = process.env.JWT_SECRET || 'fallback_secret_for_development';
    const payload = {
      user_id: user.user_id,
      role: user.role,
      email: user.email,
      name: user.name
    };

    const token = jwt.sign(payload, secret, { expiresIn: JWT_EXPIRES_IN });

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user_id: user.user_id,
      role: user.role,
      user: {
        user_id: user.user_id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/register
 * Admin-only endpoint to create a new user with bcrypt-hashed password.
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, role, roll_number, department, semester, mentor_id } = req.body;

    // Validate required fields
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password, and role are required.'
      });
    }

    const validRoles = ['admin', 'faculty', 'hod', 'student'];
    const normalizedRole = role.trim().toLowerCase();
    if (!validRoles.includes(normalizedRole)) {
      return res.status(400).json({
        success: false,
        message: `Invalid role '${role}'. Must be one of: ${validRoles.join(', ')}.`
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.'
      });
    }

    const trimmedEmail = email.trim().toLowerCase();

    // Check if user already exists
    const existingCheck = await db.query(
      'SELECT user_id FROM users WHERE LOWER(email) = $1',
      [trimmedEmail]
    );

    if (existingCheck.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email address already exists.'
      });
    }

    // Hash password with bcrypt
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Insert new user
    const insertUserQuery = `
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, $2, $3, $4)
      RETURNING user_id, name, email, role, created_at
    `;
    const userResult = await db.query(insertUserQuery, [
      name.trim(),
      trimmedEmail,
      passwordHash,
      normalizedRole
    ]);

    const newUser = userResult.rows[0];

    // If role is student and additional profile information is provided, create student profile
    let studentProfile = null;
    if (normalizedRole === 'student' && roll_number && department && semester) {
      const insertStudentQuery = `
        INSERT INTO students (user_id, roll_number, department, semester, mentor_id)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING student_id, roll_number, department, semester, mentor_id
      `;
      const studentResult = await db.query(insertStudentQuery, [
        newUser.user_id,
        roll_number.trim(),
        department.trim(),
        parseInt(semester, 10),
        mentor_id || null
      ]);
      studentProfile = studentResult.rows[0];
    }

    return res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      user: {
        ...newUser,
        student_profile: studentProfile
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/me
 * Protected endpoint to get authenticated user's profile.
 */
const getCurrentUser = async (req, res, next) => {
  try {
    const userQuery = `
      SELECT u.user_id, u.name, u.email, u.role, u.created_at,
             s.student_id, s.roll_number, s.department, s.semester, s.mentor_id
      FROM users u
      LEFT JOIN students s ON u.user_id = s.user_id
      WHERE u.user_id = $1
    `;
    const result = await db.query(userQuery, [req.user.user_id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found.'
      });
    }

    return res.status(200).json({
      success: true,
      user: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  login,
  register,
  getCurrentUser
};
