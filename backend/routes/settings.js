const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../config/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// @route   POST /api/settings/change-admin-password
// @desc    Change admin password
router.post('/change-admin-password', authenticateToken, requireAdmin, async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  if (!oldPassword || !newPassword) {
    return res.status(400).json({ message: 'Old and new passwords are required.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters long.' });
  }

  try {
    const admins = await db.query('SELECT * FROM users WHERE id = ? AND role = "admin"', [req.user.userId]);
    if (admins.length === 0) {
      return res.status(404).json({ message: 'Admin account not found.' });
    }
    const admin = admins[0];

    // Check old password
    const match = await bcrypt.compare(oldPassword, admin.password_hash);
    if (!match) {
      return res.status(400).json({ message: 'Incorrect old password.' });
    }

    const hashedNew = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [hashedNew, admin.id]);

    res.json({ message: 'Admin password updated successfully.' });

  } catch (error) {
    console.error('Change admin password error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// @route   POST /api/settings/backup
// @desc    Backup all tables in database as a single JSON download
router.post('/backup', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const backupData = {};
    const tables = [
      'users',
      'students',
      'faculty',
      'subjects',
      'halls',
      'exams',
      'seat_arrangements',
      'notifications',
      'settings'
    ];

    for (const table of tables) {
      const records = await db.query(`SELECT * FROM ${table}`);
      backupData[table] = records;
    }

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=exam_scheduler_backup.json');
    res.json(backupData);

  } catch (error) {
    console.error('Backup database error:', error);
    res.status(500).json({ message: 'Database backup failed.' });
  }
});

// @route   POST /api/settings/restore
// @desc    Restore database from JSON file upload
router.post('/restore', authenticateToken, requireAdmin, async (req, res) => {
  const { backupData } = req.body;

  if (!backupData || typeof backupData !== 'object') {
    return res.status(400).json({ message: 'Valid backup payload is required.' });
  }

  try {
    const tables = [
      'settings',
      'notifications',
      'seat_arrangements',
      'exams',
      'halls',
      'subjects',
      'faculty',
      'students',
      'users'
    ];

    // Truncate all tables
    for (const table of tables) {
      await db.query(`TRUNCATE TABLE ${table}`);
    }

    // Restore table records
    for (const table of tables) {
      const records = backupData[table];
      if (!records || records.length === 0) continue;

      // Extract column names
      const cols = Object.keys(records[0]);
      const sql = `INSERT INTO ${table} (${cols.map(c => `\`${c}\``).join(',')}) VALUES ?`;
      
      const values = records.map(record => cols.map(c => {
        let val = record[c];
        // Handle timestamps/dates correctly
        if (c.endsWith('_at') || c === 'timestamp') {
          return val ? new Date(val).toISOString() : null;
        }
        return val;
      }));

      await db.query(sql, [values]);
    }

    res.json({ message: 'Database restored successfully from backup file.' });

  } catch (error) {
    console.error('Restore database error:', error);
    res.status(500).json({ message: 'Database restoration failed.' });
  }
});

// @route   POST /api/settings/reset
// @desc    Truncate all data tables except admin credentials (system reset)
router.post('/reset', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // Keep admin users records, clear others
    // Retrieve admins first
    const admins = await db.query('SELECT * FROM users WHERE role = "admin"');
    
    const tablesToReset = [
      'seat_arrangements',
      'exams',
      'halls',
      'subjects',
      'faculty',
      'students',
      'users',
      'notifications',
      'settings'
    ];

    for (const table of tablesToReset) {
      await db.query(`TRUNCATE TABLE ${table}`);
    }

    // Re-insert admin accounts
    if (admins && admins.length > 0) {
      const cols = Object.keys(admins[0]);
      const sql = `INSERT INTO users (${cols.map(c => `\`${c}\``).join(',')}) VALUES ?`;
      const values = admins.map(admin => cols.map(c => {
        let val = admin[c];
        if (c.endsWith('_at')) return val ? new Date(val).toISOString() : null;
        return val;
      }));
      await db.query(sql, [values]);
    }

    // Add clean welcome notification
    const welcomeId = 'N' + String(Date.now()).substring(7);
    await db.query(
      'INSERT INTO notifications (id, type, message, timestamp, is_read) VALUES (?, "SYSTEM", "System reset performed. All schedules, students, and faculty cleared.", NOW(), FALSE)',
      [welcomeId]
    );

    res.json({ message: 'System reset performed successfully. Default admin account preserved.' });

  } catch (error) {
    console.error('System reset error:', error);
    res.status(500).json({ message: 'System reset failed.' });
  }
});

module.exports = router;
