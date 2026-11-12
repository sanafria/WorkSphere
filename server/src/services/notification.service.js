/**
 * System Notification Service (Person 3 - Phase 6)
 * Handles in-app notifications, unread badges, and marking as read
 */

const db = require('../config/db');

class NotificationService {
  /**
   * Get notifications for a user
   */
  async getUserNotifications(userId) {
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
  }

  /**
   * Mark single notification as read
   */
  async markAsRead(notificationId, userId) {
    await db.query(
      `UPDATE notifications SET is_read = TRUE WHERE notification_id = $1 AND user_id = $2`,
      [notificationId, userId]
    );
    return { success: true };
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId) {
    await db.query(
      `UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE`,
      [userId]
    );
    return { success: true, message: 'All notifications marked as read' };
  }
}

module.exports = new NotificationService();

