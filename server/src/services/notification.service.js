/**
 * System Notification Service (Person 3 - Phase 6)
 * Handles in-app notifications, unread badges, and marking as read
 * Features resilient in-memory fallback store when PostgreSQL is offline.
 */

const db = require('../config/db');

// In-memory fallback notifications when PostgreSQL is offline
const fallbackNotifications = [
  {
    notification_id: 1,
    user_id: 2, // HOD
    event: 'SYSTEM',
    message: 'Welcome to WorkSphere Academic Automation Portal (HOD).',
    is_read: false,
    created_at: new Date().toISOString()
  },
  {
    notification_id: 2,
    user_id: 3, // Faculty
    event: 'SYSTEM',
    message: 'Welcome to WorkSphere Academic Automation Portal (Faculty).',
    is_read: false,
    created_at: new Date().toISOString()
  },
  {
    notification_id: 3,
    user_id: 4, // Student (Shriya)
    event: 'SYSTEM',
    message: 'Welcome to WorkSphere Academic Automation Portal (Student).',
    is_read: false,
    created_at: new Date().toISOString()
  },
  {
    notification_id: 4,
    user_id: 5, // Student Rep
    event: 'SYSTEM',
    message: 'Welcome to WorkSphere Academic Automation Portal (Student).',
    is_read: false,
    created_at: new Date().toISOString()
  }
];

class NotificationService {
  /**
   * Get notifications for a user
   */
  async getUserNotifications(userId) {
    try {
      const res = await db.query(
        `SELECT * FROM notifications
         WHERE user_id = $1
         ORDER BY created_at DESC
         LIMIT 30`,
        [userId]
      );

      const unreadCount = res.rows.filter(n => !n.is_read).length;

      return {
        unread_count: unreadCount,
        notifications: res.rows
      };
    } catch (err) {
      // Graceful offline fallback
      const userNotifs = fallbackNotifications.filter(
        n => String(n.user_id) === String(userId) || n.user_id === null
      );
      const unreadCount = userNotifs.filter(n => !n.is_read).length;

      return {
        unread_count: unreadCount,
        notifications: userNotifs
      };
    }
  }

  /**
   * Create notification (in-memory + DB)
   */
  async createNotification(userId, event, message) {
    try {
      const res = await db.query(
        `INSERT INTO notifications (user_id, event, message)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [userId, event, message]
      );
      return res.rows[0];
    } catch (err) {
      const newNotif = {
        notification_id: fallbackNotifications.length + 1,
        user_id: userId,
        event: event,
        message: message,
        is_read: false,
        created_at: new Date().toISOString()
      };
      fallbackNotifications.unshift(newNotif);
      return newNotif;
    }
  }

  /**
   * Mark single notification as read
   */
  async markAsRead(notificationId, userId) {
    try {
      await db.query(
        `UPDATE notifications SET is_read = TRUE WHERE notification_id = $1 AND user_id = $2`,
        [notificationId, userId]
      );
      return { success: true };
    } catch (err) {
      const notif = fallbackNotifications.find(
        n => String(n.notification_id) === String(notificationId) &&
             (String(n.user_id) === String(userId) || n.user_id === null)
      );
      if (notif) notif.is_read = true;
      return { success: true };
    }
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId) {
    try {
      await db.query(
        `UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE`,
        [userId]
      );
      return { success: true, message: 'All notifications marked as read' };
    } catch (err) {
      fallbackNotifications.forEach(n => {
        if (String(n.user_id) === String(userId) || n.user_id === null) {
          n.is_read = true;
        }
      });
      return { success: true, message: 'All notifications marked as read' };
    }
  }
}

module.exports = new NotificationService();


