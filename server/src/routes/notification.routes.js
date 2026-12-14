/**
 * Notification & Announcement Routes (Person 1 & Person 3 - Phase 6)
 */

const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notification.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);

// Notifications
router.get('/my-notifications', notificationController.getMyNotifications);
router.get('/', notificationController.getMyNotifications);

// Mark single as read
router.patch('/my-notifications/:id/read', notificationController.markAsRead);
router.post('/my-notifications/:id/read', notificationController.markAsRead);
router.patch('/:id/read', notificationController.markAsRead);
router.post('/:id/read', notificationController.markAsRead);

// Mark all as read
router.post('/my-notifications/mark-all-read', notificationController.markAllAsRead);
router.patch('/my-notifications/mark-all-read', notificationController.markAllAsRead);
router.post('/mark-all-read', notificationController.markAllAsRead);
router.patch('/mark-all-read', notificationController.markAllAsRead);

// Announcements (Faculty, HOD, and Admin can publish notifications/announcements)
router.get('/announcements', notificationController.getAnnouncements);
router.post('/announcements', roleCheck(['faculty', 'hod', 'admin']), notificationController.uploadAnnouncementMiddleware, notificationController.createAnnouncement);

module.exports = router;

