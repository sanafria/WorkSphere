/**
 * Authentication Routes (Person 1)
 * Mount point: /api/auth
 */

const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { requireAuth, requireRole } = require('../middleware/auth');

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user by User ID or Email & issue 30-min JWT in httpOnly cookie
 * @access  Public
 */
router.post('/login', authController.login);

/**
 * @route   POST /api/auth/logout
 * @desc    Clear session httpOnly cookie and logout
 * @access  Public
 */
router.post('/logout', authController.logout);

/**
 * @route   GET /api/auth/me
 * @desc    Get currently authenticated user's role, name, and redirectTarget
 * @access  Private (Authenticated users)
 */
router.get('/me', requireAuth, authController.getCurrentUser);

/**
 * @route   GET /api/auth/profile
 * @desc    Get full profile details (for HOD, faculty, student)
 * @access  Private
 */
router.get('/profile', requireAuth, authController.getProfile);

/**
 * @route   PUT /api/auth/profile
 * @desc    Update personal contact details & upload profile photo
 * @access  Private
 */
router.put('/profile', requireAuth, authController.updateProfile);

/**
 * @route   POST /api/auth/register
 * @desc    Create a new user with bcrypt-hashed password
 * @access  Private (Admin / HOD only)
 */
router.post('/register', requireAuth, requireRole('admin', 'hod'), authController.register);

module.exports = router;
