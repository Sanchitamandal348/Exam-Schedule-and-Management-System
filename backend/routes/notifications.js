const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// @route   GET /api/notifications
// @desc    Get all notifications (unread first, then date descending)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const list = await db.query(
      'SELECT * FROM notifications ORDER BY is_read ASC, timestamp DESC'
    );
    
    // Map is_read to boolean
    const result = list.map(n => ({
      ...n,
      is_read: !!n.is_read
    }));

    res.json(result);
  } catch (error) {
    console.error('Fetch notifications error:', error);
    res.status(500).json({ message: 'Error retrieving notifications.' });
  }
});

// @route   GET /api/notifications/unread-count
// @desc    Get count of unread notifications
router.get('/unread-count', authenticateToken, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT COUNT(*) as count FROM notifications WHERE is_read = FALSE'
    );
    res.json({ unreadCount: result[0].count });
  } catch (error) {
    console.error('Fetch unread notifications count error:', error);
    res.status(500).json({ message: 'Error retrieving unread count.' });
  }
});

// @route   PUT /api/notifications/mark-all-read
// @desc    Mark all notifications as read
router.put('/mark-all-read', authenticateToken, async (req, res) => {
  try {
    await db.query('UPDATE notifications SET is_read = TRUE');
    res.json({ message: 'All notifications marked as read.' });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    res.status(500).json({ message: 'Error updating notifications.' });
  }
});

// @route   DELETE /api/notifications/clear-all
// @desc    Delete all notifications
router.delete('/clear-all', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await db.query('DELETE FROM notifications');
    res.json({ message: 'Notification history cleared successfully.' });
  } catch (error) {
    console.error('Clear notifications error:', error);
    res.status(500).json({ message: 'Error clearing notification history.' });
  }
});

module.exports = router;
