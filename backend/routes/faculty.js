const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Helper to generate next faculty ID (FAC0001 format)
async function generateFacultyId() {
  const result = await db.query('SELECT id FROM faculty ORDER BY id DESC LIMIT 1');
  if (result.length === 0) return 'FAC0001';
  
  const lastId = result[0].id;
  const numPart = parseInt(lastId.replace('FAC', ''), 10);
  const nextNum = numPart + 1;
  return 'FAC' + String(nextNum).padStart(4, '0');
}

// @route   GET /api/faculty
// @desc    Get all faculty members
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const facultyList = await db.query('SELECT * FROM faculty ORDER BY name ASC');
    
    // Fetch workload (number of assigned exams) for each faculty member
    const listWithWorkload = await Promise.all(
      facultyList.map(async (fac) => {
        const exams = await db.query(
          'SELECT COUNT(*) as count FROM exams WHERE invigilator_id = ? AND status != "CANCELLED"',
          [fac.id]
        );
        return {
          ...fac,
          available_days: fac.available_days ? fac.available_days.split(',') : [],
          workload: exams[0].count
        };
      })
    );

    res.json(listWithWorkload);
  } catch (error) {
    console.error('Fetch faculty list error:', error);
    res.status(500).json({ message: 'Error retrieving faculty list.' });
  }
});

// @route   GET /api/faculty/available
// @desc    Get available faculty members for a specific timeslot (date/time/day of week)
router.get('/available', authenticateToken, requireAdmin, async (req, res) => {
  const { date, time, duration } = req.query; // DD-MM-YYYY date, HH:MM time, duration in mins

  if (!date || !time) {
    return res.status(400).json({ message: 'Date and time are required to check availability.' });
  }

  try {
    // 1. Calculate Day of Week from DD-MM-YYYY
    const parts = date.split('-');
    const dateObj = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayName = dayNames[dateObj.getDay()];

    // 2. Fetch all faculty members
    const allFaculty = await db.query('SELECT * FROM faculty');

    // 3. For each faculty member check availability and workload
    const availableFaculty = [];

    for (const fac of allFaculty) {
      const days = fac.available_days ? fac.available_days.split(',') : [];
      
      // Check if faculty works on this day
      if (!days.includes(dayName)) continue;

      // Check if faculty has overlapping exams
      const proposedDuration = parseInt(duration || 180, 10);
      
      // Calculate proposed start/end date-times
      const [propHour, propMin] = time.split(':').map(Number);
      const propStart = new Date(dateObj);
      propStart.setHours(propHour, propMin, 0, 0);
      const propEnd = new Date(propStart.getTime() + proposedDuration * 60000);

      // Fetch exams for this invigilator on the same date
      const exams = await db.query(
        'SELECT * FROM exams WHERE invigilator_id = ? AND date = ? AND status != "CANCELLED"',
        [fac.id, date]
      );

      let isConflicting = false;
      for (const ex of exams) {
        const [exHour, exMin] = ex.time.split(':').map(Number);
        const exStart = new Date(dateObj);
        exStart.setHours(exHour, exMin, 0, 0);
        const exEnd = new Date(exStart.getTime() + ex.duration_mins * 60000);

        // Overlap: start1 < end2 AND start2 < end1
        if (propStart < exEnd && exStart < propEnd) {
          isConflicting = true;
          break;
        }
      }

      if (!isConflicting) {
        // Calculate workload (assigned exams)
        const workloadRes = await db.query(
          'SELECT COUNT(*) as count FROM exams WHERE invigilator_id = ? AND status != "CANCELLED"',
          [fac.id]
        );

        availableFaculty.push({
          ...fac,
          available_days: days,
          workload: workloadRes[0].count
        });
      }
    }

    // Sort by workload ascending (least busy invigilators first, matching C++ getAvailableFaculty logic)
    availableFaculty.sort((a, b) => a.workload - b.workload);

    res.json(availableFaculty);
  } catch (error) {
    console.error('Fetch available faculty error:', error);
    res.status(500).json({ message: 'Error checking faculty availability.' });
  }
});

// @route   GET /api/faculty/search
// @desc    Search faculty members
router.get('/search', authenticateToken, requireAdmin, async (req, res) => {
  const { query } = req.query;

  if (!query) {
    return res.status(400).json({ message: 'Search query is required.' });
  }

  try {
    const results = await db.query(
      'SELECT * FROM faculty WHERE name LIKE ? OR id LIKE ? OR department LIKE ? ORDER BY name ASC',
      [`%${query}%`, `%${query}%`, `%${query}%`]
    );

    const listWithWorkload = await Promise.all(
      results.map(async (fac) => {
        const exams = await db.query(
          'SELECT COUNT(*) as count FROM exams WHERE invigilator_id = ? AND status != "CANCELLED"',
          [fac.id]
        );
        return {
          ...fac,
          available_days: fac.available_days ? fac.available_days.split(',') : [],
          workload: exams[0].count
        };
      })
    );

    res.json(listWithWorkload);
  } catch (error) {
    console.error('Search faculty error:', error);
    res.status(500).json({ message: 'Error searching faculty.' });
  }
});

// @route   GET /api/faculty/:id
// @desc    Get faculty details by ID
router.get('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const faculty = await db.query('SELECT * FROM faculty WHERE id = ?', [req.params.id]);
    if (faculty.length === 0) {
      return res.status(404).json({ message: 'Faculty member not found.' });
    }

    const exams = await db.query(
      `SELECT e.*, s.name as subject_name 
       FROM exams e 
       JOIN subjects s ON e.subject_code = s.code 
       WHERE e.invigilator_id = ? AND e.status != "CANCELLED" 
       ORDER BY e.date ASC, e.time ASC`,
      [req.params.id]
    );

    const result = {
      ...faculty[0],
      available_days: faculty[0].available_days ? faculty[0].available_days.split(',') : [],
      assigned_exams: exams,
      workload: exams.length
    };

    res.json(result);
  } catch (error) {
    console.error('Fetch faculty member error:', error);
    res.status(500).json({ message: 'Error fetching faculty details.' });
  }
});

// @route   POST /api/faculty
// @desc    Add a new faculty member
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  const { name, department, designation, email, phone, availableDays } = req.body;

  if (!name || !department || !designation || !email || !phone || !availableDays) {
    return res.status(400).json({ message: 'All details are required to add a faculty member.' });
  }

  try {
    // Check if email exists
    const emailCheck = await db.query('SELECT id FROM faculty WHERE email = ?', [email]);
    if (emailCheck.length > 0) {
      return res.status(400).json({ message: 'Email address already registered.' });
    }

    const facultyId = await generateFacultyId();
    // Convert array/string of days to comma-separated string
    const daysStr = Array.isArray(availableDays) ? availableDays.join(',') : availableDays;

    await db.query(
      'INSERT INTO faculty (id, name, department, designation, email, phone, available_days) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [facultyId, name, department, designation, email, phone, daysStr]
    );

    res.status(201).json({
      message: 'Faculty member added successfully.',
      facultyId
    });
  } catch (error) {
    console.error('Add faculty error:', error);
    res.status(500).json({ message: 'Error creating faculty record.' });
  }
});

// @route   PUT /api/faculty/:id
// @desc    Edit faculty details
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  const { name, department, designation, email, phone, availableDays } = req.body;

  try {
    const facultyCheck = await db.query('SELECT * FROM faculty WHERE id = ?', [req.params.id]);
    if (facultyCheck.length === 0) {
      return res.status(404).json({ message: 'Faculty member not found.' });
    }
    const currentFaculty = facultyCheck[0];

    // Check duplicate email
    if (email && email !== currentFaculty.email) {
      const emailDup = await db.query('SELECT id FROM faculty WHERE email = ? AND id != ?', [email, req.params.id]);
      if (emailDup.length > 0) {
        return res.status(400).json({ message: 'Email address already registered.' });
      }
    }

    const daysStr = availableDays 
      ? (Array.isArray(availableDays) ? availableDays.join(',') : availableDays)
      : currentFaculty.available_days;

    await db.query(
      `UPDATE faculty SET 
        name = ?, 
        department = ?, 
        designation = ?, 
        email = ?, 
        phone = ?, 
        available_days = ? 
      WHERE id = ?`,
      [
        name || currentFaculty.name,
        department || currentFaculty.department,
        designation || currentFaculty.designation,
        email || currentFaculty.email,
        phone || currentFaculty.phone,
        daysStr,
        req.params.id
      ]
    );

    res.json({ message: 'Faculty member updated successfully.' });
  } catch (error) {
    console.error('Update faculty error:', error);
    res.status(500).json({ message: 'Error updating faculty details.' });
  }
});

// @route   DELETE /api/faculty/:id
// @desc    Delete a faculty member
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const faculty = await db.query('SELECT id FROM faculty WHERE id = ?', [req.params.id]);
    if (faculty.length === 0) {
      return res.status(404).json({ message: 'Faculty member not found.' });
    }

    // Set invigilator_id as NULL in assigned exams, then delete faculty
    await db.query('UPDATE exams SET invigilator_id = NULL WHERE invigilator_id = ?', [req.params.id]);
    await db.query('DELETE FROM faculty WHERE id = ?', [req.params.id]);

    res.json({ message: 'Faculty member deleted successfully.' });
  } catch (error) {
    console.error('Delete faculty error:', error);
    res.status(500).json({ message: 'Error deleting faculty record.' });
  }
});

module.exports = router;
