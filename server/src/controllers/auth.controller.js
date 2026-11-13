/**
 * Authentication Controller (Person 1)
 * Handles:
 * - POST /api/auth/login (Login by User ID / email, lockout guard, httpOnly cookie)
 * - POST /api/auth/logout (Clears httpOnly cookie & session)
 * - GET  /api/auth/me (Returns user profile, role, name, redirectTarget)
 * - POST /api/auth/register (Admin user creation)
 */

const authService = require('../services/auth.service');
const bcrypt = require('bcrypt');
const db = require('../config/db');

/**
 * POST /api/auth/login
 * Public endpoint to authenticate user by User ID or Email.
 * Sets 30-minute httpOnly cookie and returns token + role + redirectTarget.
 */
const login = async (req, res, next) => {
  try {
    const loginIdentifier = req.body.identifier || req.body.email || req.body.userId || req.body.user_id;
    const { password } = req.body;

    if (!loginIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both User ID and password.'
      });
    }

    const result = await authService.login(loginIdentifier, password);

    if (!result.success) {
      return res.status(result.status || 401).json({
        success: false,
        message: result.message,
        isLocked: !!result.isLocked,
        remainingMinutes: result.remainingMinutes || undefined,
        attempts: result.attempts || undefined
      });
    }

    // Set JWT in an httpOnly cookie with 30-minute expiry
    res.cookie('token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 60 * 1000, // 30 minutes
      path: '/'
    });

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token: result.token,
      role: result.role,
      name: result.name,
      redirectTarget: result.redirectTarget,
      user_id: result.user.user_id,
      user: result.user
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/logout
 * Clears JWT session cookie and invalidates client session.
 */
const logout = (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/'
  });

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.'
  });
};

/**
 * GET /api/auth/me
 * Protected endpoint returning role, name, user details, and redirect target.
 */
const getCurrentUser = async (req, res, next) => {
  try {
    if (!req.user || !req.user.user_id) {
      return res.status(401).json({
        success: false,
        message: 'Not authenticated.'
      });
    }

    const user = await authService.findUserById(req.user.user_id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found.'
      });
    }

    const redirectTarget = authService.getRedirectTarget(user.role);

    const userPayload = {
      user_id: user.user_id,
      identifier: user.identifier || req.user.identifier || '',
      name: user.name,
      email: user.email,
      role: user.role,
      redirectTarget
    };

    return res.status(200).json({
      success: true,
      role: user.role,
      name: user.name,
      redirectTarget,
      user: userPayload
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/register
 * Admin-only endpoint to create a new user.
 */
const register = async (req, res, next) => {
  try {
    const { identifier, name, email, password, role, roll_number, department, semester } = req.body;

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

    const userIdentifier = (identifier || email.split('@')[0]).trim();
    const passwordHash = await bcrypt.hash(password, 10);

    const insertQuery = `
      INSERT INTO users (identifier, name, email, password_hash, role)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING user_id, identifier, name, email, role, created_at;
    `;
    const result = await db.query(insertQuery, [
      userIdentifier,
      name.trim(),
      email.trim().toLowerCase(),
      passwordHash,
      normalizedRole
    ]);

    const newUser = result.rows[0];

    return res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      user: newUser
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/profile
 * Get complete user profile
 */
const getProfile = async (req, res, next) => {
  try {
    const profile = await authService.getUserProfile(req.user);
    return res.status(200).json({ success: true, data: profile });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/auth/profile
 * Update profile phone, dob, and profile_photo
 */
const updateProfile = async (req, res, next) => {
  try {
    const { phone, dob, profile_photo } = req.body;
    const updated = await authService.updateUserProfile(req.user, { phone, dob, profile_photo });
    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  login,
  logout,
  getCurrentUser,
  getProfile,
  updateProfile,
  register
};
