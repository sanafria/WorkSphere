/**
 * Authentication Routes (Person 1)
 * Mount point: /api/auth
 */

const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const adminConfigService = require('../services/adminConfig.service');
const passwordResetService = require('../services/passwordReset.service');
const { requireAuth, requireRole } = require('../middleware/auth');

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Send a 6-digit password reset OTP to the user's registered email
 * @access  Public
 */
router.post('/forgot-password', async (req, res, next) => {
  try {
    const { identifier, email } = req.body || {};
    const result = await passwordResetService.requestPasswordResetOtp(identifier || email);
    res.status(200).json(result);
  } catch (err) {
    if (err.status) return res.status(err.status).json({ success: false, message: err.message });
    next(err);
  }
});

/**
 * @route   POST /api/auth/reset-password
 * @desc    Verify 6-digit OTP and set a new password
 * @access  Public
 */
router.post('/reset-password', async (req, res, next) => {
  try {
    const { identifier, email, otp, new_password } = req.body || {};
    const result = await passwordResetService.verifyOtpAndResetPassword(identifier || email, otp, new_password);
    res.status(200).json(result);
  } catch (err) {
    if (err.status) return res.status(err.status).json({ success: false, message: err.message });
    next(err);
  }
});

/**
 * @route   POST /api/auth/reset-password-verify
 * @desc    Verify identity via USN/ID + Registered Email + DOB and set new password (zero SMTP required)
 * @access  Public
 */
router.post('/reset-password-verify', async (req, res, next) => {
  try {
    const result = await passwordResetService.verifyIdentityAndResetPassword(req.body || {});
    res.status(200).json(result);
  } catch (err) {
    if (err.status) return res.status(err.status).json({ success: false, message: err.message });
    next(err);
  }
});

/**
 * @route   GET /api/auth/active-term
 * @desc    Return active academic term (Odd: [1,3,5,7] or Even: [2,4,6,8]) for global semester filters
 * @access  Public / Authenticated
 */
router.get('/active-term', async (req, res, next) => {
  try {
    const info = await adminConfigService.getActiveSemesterTermInfo();
    res.status(200).json({ success: true, data: info });
  } catch (err) {
    next(err);
  }
});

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
