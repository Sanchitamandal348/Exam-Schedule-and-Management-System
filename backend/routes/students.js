const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../config/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Helper to generate next student ID (STU0001 format)
async function generateStudentId() {
  const result = await db.query('SELECT id FROM students ORDER BY id DESC LIMIT 1');
  if (result.length === 0) return 'STU0001';
  
  const lastId = result[0].id;
  const numPart = parseInt(lastId.replace('STU', ''), 10);
  const nextNum = numPart + 1;
  return 'STU' + String(nextNum).padStart(4, '0');
}

// @route   GET /api/students
// @desc    Get all students (sorted optionally by name, roll, dept, semester)
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  const { sortBy } = req.query;
  let orderByClause = 'id ASC';

  if (sortBy === 'name') orderByClause = 'name ASC';
  else if (sortBy === 'rollNumber') orderByClause = 'roll_number ASC';
  else if (sortBy === 'department') orderByClause = 'department ASC';
  else if (sortBy === 'semester') orderByClause = 'semester ASC';

  try {
    const students = await db.query(`SELECT * FROM students ORDER BY ${orderByClause}`);
    res.json(students);
  } catch (error) {
    console.error('Fetch students error:', error);
    res.status(500).json({ message: 'Error retrieving students.' });
  }
});

// @route   GET /api/students/search
// @desc    Search students by multiple criteria
router.get('/search', authenticateToken, requireAdmin, async (req, res) => {
  const { query, field } = req.query; // query string & search field
  
  if (!query) {
    return res.status(400).json({ message: 'Search query is required.' });
  }

  let sql = 'SELECT * FROM students WHERE ';
  let params = [];

  const allowedFields = ['id', 'rollNumber', 'name', 'department', 'semester'];
  const actualField = field === 'rollNumber' ? 'roll_number' : field;

  if (allowedFields.includes(field)) {
    sql += `${actualField} LIKE ?`;
    params.push(`%${query}%`);
  } else {
    // Default search across name and roll number
    sql += 'name LIKE ? OR roll_number LIKE ? OR department LIKE ?';
    params.push(`%${query}%`, `%${query}%`, `%${query}%`);
  }

  try {
    const results = await db.query(sql, params);
    res.json(results);
  } catch (error) {
    console.error('Search students error:', error);
    res.status(500).json({ message: 'Error searching students.' });
  }
});

// @route   GET /api/students/:id
// @desc    Get student details by ID
router.get('/:id', authenticateToken, async (req, res) => {
  // Students can only view their own profile, admins can view any profile
  if (req.user.role === 'student' && req.user.studentId !== req.params.id) {
    return res.status(403).json({ message: 'Access denied.' });
  }

  try {
    const student = await db.query('SELECT * FROM students WHERE id = ?', [req.params.id]);
    if (student.length === 0) {
      return res.status(404).json({ message: 'Student not found.' });
    }
    res.json(student[0]);
  } catch (error) {
    console.error('Fetch student details error:', error);
    res.status(500).json({ message: 'Error fetching student details.' });
  }
});

// @route   POST /api/students
// @desc    Add a new student
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  const { rollNumber, name, department, semester, section, email, phone, password } = req.body;

  // Validation
  if (!rollNumber || !name || !department || !semester || !section || !email || !phone) {
    return res.status(400).json({ message: 'All student details are required.' });
  }

  try {
    // Check if roll number already exists
    const rollCheck = await db.query('SELECT id FROM students WHERE roll_number = ?', [rollNumber]);
    if (rollCheck.length > 0) {
      return res.status(400).json({ message: 'Roll number already registered.' });
    }

    // Check if email already exists
    const emailCheck = await db.query('SELECT id FROM students WHERE email = ?', [email]);
    if (emailCheck.length > 0) {
      return res.status(400).json({ message: 'Email address already registered.' });
    }

    // Generate unique ID
    const studentId = await generateStudentId();
    
    // Default password to roll number if not provided
    const rawPassword = password || rollNumber;
    const passwordHash = await bcrypt.hash(rawPassword, 10);

    // Save Student
    await db.query(
      'INSERT INTO students (id, roll_number, name, department, semester, section, email, phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [studentId, rollNumber, name, department, semester, section, email, phone]
    );

    // Create User account linked to Student
    await db.query(
      'INSERT INTO users (email, password_hash, role, student_id) VALUES (?, ?, ?, ?)',
      [email, passwordHash, 'student', studentId]
    );

    res.status(201).json({
      message: 'Student added and login account created successfully.',
      studentId
    });

  } catch (error) {
    console.error('Add student error:', error);
    res.status(500).json({ message: 'Error creating student.' });
  }
});

// @route   PUT /api/students/:id
// @desc    Edit student details
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  const { rollNumber, name, department, semester, section, email, phone, password } = req.body;

  try {
    const studentCheck = await db.query('SELECT * FROM students WHERE id = ?', [req.params.id]);
    if (studentCheck.length === 0) {
      return res.status(404).json({ message: 'Student not found.' });
    }
    const currentStudent = studentCheck[0];

    // Check duplicate roll number (excluding current student)
    if (rollNumber && rollNumber !== currentStudent.roll_number) {
      const rollDup = await db.query('SELECT id FROM students WHERE roll_number = ? AND id != ?', [rollNumber, req.params.id]);
      if (rollDup.length > 0) {
        return res.status(400).json({ message: 'Roll number already in use.' });
      }
    }

    // Check duplicate email (excluding current student)
    if (email && email !== currentStudent.email) {
      const emailDup = await db.query('SELECT id FROM students WHERE email = ? AND id != ?', [email, req.params.id]);
      if (emailDup.length > 0) {
        return res.status(400).json({ message: 'Email address already in use.' });
      }
    }

    // Update students table
    await db.query(
      `UPDATE students SET 
        roll_number = ?, 
        name = ?, 
        department = ?, 
        semester = ?, 
        section = ?, 
        email = ?, 
        phone = ? 
      WHERE id = ?`,
      [
        rollNumber || currentStudent.roll_number,
        name || currentStudent.name,
        department || currentStudent.department,
        semester || currentStudent.semester,
        section || currentStudent.section,
        email || currentStudent.email,
        phone || currentStudent.phone,
        req.params.id
      ]
    );

    // Update email and optionally password in users table
    if (email && email !== currentStudent.email) {
      await db.query('UPDATE users SET email = ? WHERE student_id = ?', [email, req.params.id]);
    }

    if (password && password.trim() !== '') {
      const passwordHash = await bcrypt.hash(password, 10);
      await db.query('UPDATE users SET password_hash = ? WHERE student_id = ?', [passwordHash, req.params.id]);
    }

    res.json({ message: 'Student updated successfully.' });

  } catch (error) {
    console.error('Update student error:', error);
    res.status(500).json({ message: 'Error updating student details.' });
  }
});

// @route   DELETE /api/students/:id
// @desc    Delete a student
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const student = await db.query('SELECT id FROM students WHERE id = ?', [req.params.id]);
    if (student.length === 0) {
      return res.status(404).json({ message: 'Student not found.' });
    }

    // Delete linked user first, then the student
    await db.query('DELETE FROM users WHERE student_id = ?', [req.params.id]);
    await db.query('DELETE FROM students WHERE id = ?', [req.params.id]);

    res.json({ message: 'Student and linked user account deleted successfully.' });
  } catch (error) {
    console.error('Delete student error:', error);
    res.status(500).json({ message: 'Error deleting student.' });
  }
});

module.exports = router;
