/**
 * Notification & Announcement Controller (Person 1 & Person 3 - Phase 6)
 */

const notificationService = require('../services/notification.service');
const announcementService = require('../services/announcement.service');

// Announcements
exports.getAnnouncements = async (req, res, next) => {
  try {
    const filters = { audience: req.query.audience };
    const announcements = await announcementService.getAnnouncements(filters);
    res.status(200).json({ success: true, count: announcements.length, data: announcements });
  } catch (err) {
    next(err);
  }
};

exports.createAnnouncement = async (req, res, next) => {
  try {
    const publisherUserId = req.user.user_id;
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';
    const announcement = await announcementService.createAnnouncement(req.body, publisherUserId, userIdentifier);
    res.status(201).json({ success: true, message: 'Announcement published successfully', data: announcement });
  } catch (err) {
    next(err);
  }
};

// In-App Notifications
exports.getMyNotifications = async (req, res, next) => {
  try {
    const result = await notificationService.getUserNotifications(req.user.user_id);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    await notificationService.markAsRead(req.params.id, req.user.user_id);
    res.status(200).json({ success: true });
  } catch (err) {
    next(err);
  }
};

exports.markAllAsRead = async (req, res, next) => {
  try {
    const result = await notificationService.markAllAsRead(req.user.user_id);
    res.status(200).json({ success: true, message: result.message });
  } catch (err) {
    next(err);
  }
};

