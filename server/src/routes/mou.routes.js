/**
 * Department MoUs Routes
 * Mount points: /api/mous and /api/hod/mous
 */

const express = require('express');
const router = express.Router();
const mouController = require('../controllers/mou.controller');
const { requireAuth, requireRole } = require('../middleware/auth');

/**
 * @route   GET /api/mous
 * @desc    Get list of all department MoUs (authenticated users: faculty, hod, admin, student)
 * @access  Private
 */
router.get('/', requireAuth, mouController.getMous);

/**
 * @route   GET /api/mous/:id
 * @desc    Get detailed MoU information by ID
 * @access  Private
 */
router.get('/:id', requireAuth, mouController.getMouById);

/**
 * @route   POST /api/mous
 * @desc    Create new MoU entry (HOD, Admin, or MoU Incharge)
 * @access  Private (HOD, Admin, Faculty)
 */
router.post('/', requireAuth, requireRole('hod', 'admin', 'faculty'), mouController.createMou);

module.exports = router;
