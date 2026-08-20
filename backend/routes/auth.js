const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkeyforexamscheduler2026';

// @route   POST /api/auth/login
// @desc    Authenticate admin or student
router.post('/login', async (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password || !role) {
    return res.status(400).json({ message: 'All fields (email, password, role) are required.' });
  }

  try {
    let user = null;
    console.log(`[LOGIN ATTEMPT] Role: ${role}, Email/User: ${email}`);
    
    if (role === 'admin') {
      // Find admin user in users table
      const users = await db.query(
        'SELECT * FROM users WHERE (email = ? OR username = ?) AND role = "admin"',
        [email, email]
      );
      if (users.length > 0) user = users[0];
    } else if (role === 'student') {
      // Find student user in users table by email
      const users = await db.query(
        'SELECT * FROM users WHERE email = ? AND role = "student"',
        [email]
      );
      if (users.length > 0) user = users[0];
    }

    if (!user) {
      console.log(`[LOGIN FAILED] User not found or role mismatch for role: ${role}, email: ${email}`);
      return res.status(401).json({ message: 'Invalid credentials or user role.' });
    }

    // Verify Password
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      console.log(`[LOGIN FAILED] Password mismatch for user: ${email}`);
      return res.status(401).json({ message: 'Invalid credentials.' });
    }
    console.log(`[LOGIN SUCCESS] User: ${email}`);

    // Retrieve name for session
    let displayName = 'Administrator';
    let studentDetails = null;

    if (user.role === 'student') {
      const studentInfo = await db.query('SELECT * FROM students WHERE id = ?', [user.student_id]);
      if (studentInfo.length > 0) {
        displayName = studentInfo[0].name;
        studentDetails = studentInfo[0];
      } else {
        displayName = 'Student';
      }
    }

    // Generate Token
    const payload = {
      userId: user.id,
      role: user.role,
      email: user.email,
      studentId: user.student_id,
      displayName
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '12h' });

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        studentId: user.student_id,
        name: displayName,
        studentDetails
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error during login.' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user profile from token
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const users = await db.query('SELECT id, username, email, role, student_id FROM users WHERE id = ?', [req.user.userId]);
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const user = users[0];

    let studentDetails = null;
    if (user.role === 'student') {
      const studentInfo = await db.query('SELECT * FROM students WHERE id = ?', [user.student_id]);
      if (studentInfo.length > 0) studentDetails = studentInfo[0];
    }

    res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      studentId: user.student_id,
      name: req.user.displayName,
      studentDetails
    });
  } catch (error) {
    console.error('Fetch profile error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// @route   POST /api/auth/change-password
// @desc    Change logged-in user password
router.post('/change-password', authenticateToken, async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  if (!oldPassword || !newPassword) {
    return res.status(400).json({ message: 'Old and new passwords are required.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters long.' });
  }

  try {
    const users = await db.query('SELECT * FROM users WHERE id = ?', [req.user.userId]);
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const user = users[0];

    const match = await bcrypt.compare(oldPassword, user.password_hash);
    if (!match) {
      return res.status(400).json({ message: 'Incorrect current password.' });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [hashedNewPassword, user.id]);

    res.json({ message: 'Password changed successfully.' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

module.exports = router;
