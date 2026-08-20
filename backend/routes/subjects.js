const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// @route   GET /api/subjects
// @desc    Get all subjects
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const subjects = await db.query(
      `SELECT s.*, f.name as faculty_name 
       FROM subjects s 
       LEFT JOIN faculty f ON s.assigned_faculty_id = f.id 
       ORDER BY s.code ASC`
    );
    res.json(subjects);
  } catch (error) {
    console.error('Fetch subjects error:', error);
    res.status(500).json({ message: 'Error retrieving subjects.' });
  }
});

// @route   GET /api/subjects/search
// @desc    Search subjects
router.get('/search', authenticateToken, requireAdmin, async (req, res) => {
  const { query } = req.query;

  if (!query) {
    return res.status(400).json({ message: 'Search query is required.' });
  }

  try {
    const results = await db.query(
      `SELECT s.*, f.name as faculty_name 
       FROM subjects s 
       LEFT JOIN faculty f ON s.assigned_faculty_id = f.id 
       WHERE s.code LIKE ? OR s.name LIKE ? OR s.department LIKE ?
       ORDER BY s.code ASC`,
      [`%${query}%`, `%${query}%`, `%${query}%`]
    );
    res.json(results);
  } catch (error) {
    console.error('Search subjects error:', error);
    res.status(500).json({ message: 'Error searching subjects.' });
  }
});

// @route   GET /api/subjects/:code
// @desc    Get details for a subject by code
router.get('/:code', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const subject = await db.query('SELECT * FROM subjects WHERE code = ?', [req.params.code]);
    if (subject.length === 0) {
      return res.status(404).json({ message: 'Subject not found.' });
    }
    res.json(subject[0]);
  } catch (error) {
    console.error('Fetch subject details error:', error);
    res.status(500).json({ message: 'Error fetching subject details.' });
  }
});

// @route   POST /api/subjects
// @desc    Add a new subject
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  let { code, name, department, semester, credits, durationMins, assignedFacultyId } = req.body;

  if (!code || !name || !department || !semester) {
    return res.status(400).json({ message: 'Subject code, name, department, and semester are required.' });
  }

  // Format code to uppercase
  code = code.toUpperCase().trim();

  // Validate values
  const creditsVal = parseInt(credits || 3, 10);
  const durationVal = parseInt(durationMins || 180, 10);

  if (creditsVal < 1 || creditsVal > 6) {
    return res.status(400).json({ message: 'Credits must be between 1 and 6.' });
  }

  if (durationVal < 30 || durationVal > 300) {
    return res.status(400).json({ message: 'Exam duration must be between 30 and 300 minutes.' });
  }

  try {
    // Check if code exists
    const codeCheck = await db.query('SELECT code FROM subjects WHERE code = ?', [code]);
    if (codeCheck.length > 0) {
      return res.status(400).json({ message: 'Subject code already registered.' });
    }

    // Save Subject
    await db.query(
      'INSERT INTO subjects (code, name, department, semester, credits, duration_mins, assigned_faculty_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        code,
        name,
        department,
        semester,
        creditsVal,
        durationVal,
        assignedFacultyId && assignedFacultyId !== '' ? assignedFacultyId : null
      ]
    );

    res.status(201).json({ message: 'Subject added successfully.', code });
  } catch (error) {
    console.error('Add subject error:', error);
    res.status(500).json({ message: 'Error creating subject.' });
  }
});

// @route   PUT /api/subjects/:code
// @desc    Edit subject details
router.put('/:code', authenticateToken, requireAdmin, async (req, res) => {
  const { name, department, semester, credits, durationMins, assignedFacultyId } = req.body;

  try {
    const subCheck = await db.query('SELECT * FROM subjects WHERE code = ?', [req.params.code]);
    if (subCheck.length === 0) {
      return res.status(404).json({ message: 'Subject not found.' });
    }
    const currentSub = subCheck[0];

    const creditsVal = credits !== undefined ? parseInt(credits, 10) : currentSub.credits;
    const durationVal = durationMins !== undefined ? parseInt(durationMins, 10) : currentSub.duration_mins;

    if (creditsVal < 1 || creditsVal > 6) {
      return res.status(400).json({ message: 'Credits must be between 1 and 6.' });
    }

    if (durationVal < 30 || durationVal > 300) {
      return res.status(400).json({ message: 'Exam duration must be between 30 and 300 minutes.' });
    }

    await db.query(
      `UPDATE subjects SET 
        name = ?, 
        department = ?, 
        semester = ?, 
        credits = ?, 
        duration_mins = ?, 
        assigned_faculty_id = ? 
      WHERE code = ?`,
      [
        name || currentSub.name,
        department || currentSub.department,
        semester || currentSub.semester,
        creditsVal,
        durationVal,
        assignedFacultyId === '' ? null : (assignedFacultyId || currentSub.assigned_faculty_id),
        req.params.code
      ]
    );

    res.json({ message: 'Subject updated successfully.' });
  } catch (error) {
    console.error('Update subject error:', error);
    res.status(500).json({ message: 'Error updating subject details.' });
  }
});

// @route   DELETE /api/subjects/:code
// @desc    Delete a subject
router.delete('/:code', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await db.query('SELECT code FROM subjects WHERE code = ?', [req.params.code]);
    if (result.length === 0) {
      return res.status(404).json({ message: 'Subject not found.' });
    }

    await db.query('DELETE FROM subjects WHERE code = ?', [req.params.code]);
    res.json({ message: 'Subject deleted successfully.' });
  } catch (error) {
    console.error('Delete subject error:', error);
    res.status(500).json({ message: 'Error deleting subject.' });
  }
});

module.exports = router;
