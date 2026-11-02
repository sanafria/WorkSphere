/**
 * Authentication Routes
 * Mount point: /api/auth
 */

const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user & return JWT token (valid for 8h)
 * @access  Public
 */
router.post('/login', authController.login);

/**
 * @route   POST /api/auth/register
 * @desc    Create a new user with bcrypt-hashed password
 * @access  Private (Admin only)
 */
router.post('/register', auth, roleCheck('admin'), authController.register);

/**
 * @route   GET /api/auth/me
 * @desc    Get currently authenticated user's profile
 * @access  Private
 */
router.get('/me', auth, authController.getCurrentUser);

/**
 * @route   POST /api/auth/logout
 * @desc    Clear session / cookie and logout
 * @access  Public
 */
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.'
  });
});

module.exports = router;
