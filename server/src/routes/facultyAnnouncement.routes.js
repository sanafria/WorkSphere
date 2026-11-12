/**
 * Faculty Announcements Routes (Member 2 - Phase 3)
 * Mount point: /api/faculty
 */

const express = require('express');
const router = express.Router();
const facultyAnnouncementController = require('../controllers/facultyAnnouncement.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);
router.use(roleCheck('faculty', 'hod', 'admin'));

router.get('/me/announcements', facultyAnnouncementController.getFacultyAnnouncements);

module.exports = router;

