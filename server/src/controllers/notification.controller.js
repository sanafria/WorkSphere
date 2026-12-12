/**
 * Notification & Announcement Controller (Person 1 & Person 3 - Phase 6)
 */

const notificationService = require('../services/notification.service');
const announcementService = require('../services/announcement.service');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const annUploadDir = path.join(__dirname, '../../uploads/announcements');
if (!fs.existsSync(annUploadDir)) {
  fs.mkdirSync(annUploadDir, { recursive: true });
}

const annStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, annUploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${base}-${Date.now()}-${Math.round(Math.random() * 1E6)}${ext}`);
  }
});

exports.uploadAnnouncementMiddleware = multer({
  storage: annStorage,
  limits: { fileSize: 25 * 1024 * 1024 }
}).array('attachments', 10);

// Announcements
exports.getAnnouncements = async (req, res, next) => {
  try {
    const userRole = (req.user && req.user.role ? String(req.user.role).toLowerCase() : '');
    let audience = req.query.audience;
    if (userRole === 'student') {
      audience = 'Students';
    } else if (userRole === 'faculty') {
      audience = 'Faculty';
    }
    const filters = { audience };
    const announcements = await announcementService.getAnnouncements(filters);
    res.status(200).json({ success: true, count: announcements.length, data: announcements });
  } catch (err) {
    next(err);
  }
};

exports.createAnnouncement = async (req, res, next) => {
  try {
    const publisherUserId = req.user ? (req.user.user_id || req.user.id) : 2;
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';

    let attachments = [];
    if (req.files && req.files.length > 0) {
      attachments = req.files.map(f => ({
        name: f.originalname,
        url: `/uploads/announcements/${f.filename}`,
        size: f.size,
        type: f.mimetype
      }));
    }
    if (req.body.attachments) {
      try {
        const bodyAtt = typeof req.body.attachments === 'string' ? JSON.parse(req.body.attachments) : req.body.attachments;
        if (Array.isArray(bodyAtt)) {
          attachments = attachments.concat(bodyAtt);
        }
      } catch (_) { }
    }

    const announcement = await announcementService.createAnnouncement({ ...req.body, attachments }, publisherUserId, userIdentifier);
    res.status(201).json({ success: true, message: 'Announcement published successfully', data: announcement });
  } catch (err) {
    next(err);
  }
};

// In-App Notifications
exports.getMyNotifications = async (req, res, next) => {
  try {
    const userId = req.user ? (req.user.user_id || req.user.userId || req.user.id) : null;
    const result = await notificationService.getUserNotifications(userId);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    const userId = req.user ? (req.user.user_id || req.user.userId || req.user.id) : null;
    await notificationService.markAsRead(req.params.id, userId);
    res.status(200).json({ success: true, message: 'Notification marked as read' });
  } catch (err) {
    next(err);
  }
};

exports.markAllAsRead = async (req, res, next) => {
  try {
    const userId = req.user ? (req.user.user_id || req.user.userId || req.user.id) : null;
    const result = await notificationService.markAllAsRead(userId);
    res.status(200).json({ success: true, message: result.message });
  } catch (err) {
    next(err);
  }
};

