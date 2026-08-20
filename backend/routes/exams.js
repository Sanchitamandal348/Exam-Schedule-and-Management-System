const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Helper to generate next exam ID (EXM0001 format)
async function generateExamId() {
  const result = await db.query('SELECT id FROM exams ORDER BY id DESC LIMIT 1');
  if (result.length === 0) return 'EXM0001';
  
  const lastId = result[0].id;
  const numPart = parseInt(lastId.replace('EXM', ''), 10);
  const nextNum = numPart + 1;
  return 'EXM' + String(nextNum).padStart(4, '0');
}

// Conflict Detection Core Logic
async function detectConflicts(proposed, excludeExamId = '') {
  const { subjectCode, department, semester, date, time, durationMins, hallNumber, invigilatorId } = proposed;
  const messages = [];
  const suggestions = [];
  let hasConflict = false;

  // 1. Calculate proposed date-time interval
  const parts = date.split('-'); // DD-MM-YYYY
  const dateObj = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
  const [hour, min] = time.split(':').map(Number);
  const propStart = new Date(dateObj);
  propStart.setHours(hour, min, 0, 0);
  const propEnd = new Date(propStart.getTime() + parseInt(durationMins, 10) * 60000);

  // Load all relevant non-cancelled exams on the same date
  let query = 'SELECT e.*, s.name as subject_name, f.name as invigilator_name FROM exams e JOIN subjects s ON e.subject_code = s.code LEFT JOIN faculty f ON e.invigilator_id = f.id WHERE e.date = ? AND e.status = "SCHEDULED"';
  let queryParams = [date];
  if (excludeExamId) {
    query += ' AND e.id != ?';
    queryParams.push(excludeExamId);
  }
  const examsOnDate = await db.query(query, queryParams);

  // 2. Check hall availability status
  const halls = await db.query('SELECT * FROM halls WHERE number = ?', [hallNumber]);
  if (halls.length > 0 && !halls[0].is_available) {
    hasConflict = true;
    messages.push(`Hall ${hallNumber} is marked as UNAVAILABLE in the system.`);
  }

  for (const ex of examsOnDate) {
    const [exHour, exMin] = ex.time.split(':').map(Number);
    const exStart = new Date(dateObj);
    exStart.setHours(exHour, exMin, 0, 0);
    const exEnd = new Date(exStart.getTime() + ex.duration_mins * 60000);

    // Overlap: start1 < end2 AND start2 < end1
    const overlap = propStart < exEnd && exStart < propEnd;

    if (overlap) {
      // HALL CONFLICT
      if (ex.hall_number === hallNumber) {
        hasConflict = true;
        messages.push(`HALL CONFLICT: Hall ${hallNumber} is already booked for "${ex.subject_name}" at ${ex.time}.`);
      }

      // FACULTY CONFLICT
      if (invigilatorId && ex.invigilator_id === invigilatorId) {
        hasConflict = true;
        messages.push(`FACULTY CONFLICT: Invigilator ${ex.invigilator_name} is already invigilating "${ex.subject_name}" at ${ex.time}.`);
      }

      // STUDENT / SEMESTER CONFLICT
      if (ex.department.toLowerCase() === department.toLowerCase() && ex.semester === semester) {
        hasConflict = true;
        messages.push(`STUDENT CONFLICT: Semester ${semester} students in ${department} already have another exam ("${ex.subject_name}") scheduled at this time.`);
      }
    }
  }

  // 3. DUPLICATE SUBJECT CHECK (Regardless of time, check if already scheduled)
  let dupQuery = 'SELECT COUNT(*) as count FROM exams WHERE subject_code = ? AND status = "SCHEDULED"';
  let dupParams = [subjectCode];
  if (excludeExamId) {
    dupQuery += ' AND id != ?';
    dupParams.push(excludeExamId);
  }
  const duplicateSubject = await db.query(dupQuery, dupParams);
  if (duplicateSubject[0].count > 0) {
    hasConflict = true;
    messages.push(`DUPLICATE EXAM: An exam for subject code ${subjectCode} is already scheduled.`);
  }

  // 4. GENERATE SUGGESTIONS IF CONFLICT EXISTS
  if (hasConflict) {
    // 4.1 Suggestions for available halls at this time slot
    const allHalls = await db.query('SELECT * FROM halls WHERE is_available = TRUE');
    const availableHalls = [];
    
    // Count student count for capacity suggestion
    const studentCountRes = await db.query(
      'SELECT COUNT(*) as count FROM students WHERE department = ? AND semester = ?',
      [department, semester]
    );
    const requiredCapacity = studentCountRes[0].count;

    for (const h of allHalls) {
      if (h.capacity < requiredCapacity) continue;
      
      const bookings = examsOnDate.filter(e => e.hall_number === h.number);
      let overlaps = false;
      for (const bk of bookings) {
        const [bkHour, bkMin] = bk.time.split(':').map(Number);
        const bkStart = new Date(dateObj);
        bkStart.setHours(bkHour, bkMin, 0, 0);
        const bkEnd = new Date(bkStart.getTime() + bk.duration_mins * 60000);
        if (propStart < bkEnd && bkStart < propEnd) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps && h.number !== hallNumber) {
        availableHalls.push(h);
      }
    }

    // Sort halls by capacity and pick top 3
    availableHalls.sort((a, b) => a.capacity - b.capacity);
    availableHalls.slice(0, 3).forEach(h => {
      suggestions.push(`SUGGESTION: Move the exam to Hall ${h.number} (Capacity: ${h.capacity}, Available).`);
    });

    // 4.2 Suggestions for available invigilator
    // Parse day name
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayName = dayNames[dateObj.getDay()];

    const allFaculty = await db.query('SELECT * FROM faculty');
    const availableFaculty = [];

    for (const fac of allFaculty) {
      const days = fac.available_days ? fac.available_days.split(',') : [];
      if (!days.includes(dayName)) continue;

      const bookings = examsOnDate.filter(e => e.invigilator_id === fac.id);
      let overlaps = false;
      for (const bk of bookings) {
        const [bkHour, bkMin] = bk.time.split(':').map(Number);
        const bkStart = new Date(dateObj);
        bkStart.setHours(bkHour, bkMin, 0, 0);
        const bkEnd = new Date(bkStart.getTime() + bk.duration_mins * 60000);
        if (propStart < bkEnd && bkStart < propEnd) {
          overlaps = true;
          break;
        }
      }

      if (!overlaps && fac.id !== invigilatorId) {
        // Calculate workload
        const wl = await db.query('SELECT COUNT(*) as count FROM exams WHERE invigilator_id = ? AND status != "CANCELLED"', [fac.id]);
        availableFaculty.push({ ...fac, workload: wl[0].count });
      }
    }

    availableFaculty.sort((a, b) => a.workload - b.workload);
    if (availableFaculty.length > 0) {
      suggestions.push(`SUGGESTION: Auto-assign ${availableFaculty[0].name} (Workload: ${availableFaculty[0].workload} exams assigned) as the invigilator.`);
    }
  }

  return { hasConflict, messages, suggestions };
}

// @route   POST /api/exams/check-conflicts
// @desc    Run pre-scheduling conflict checks
router.post('/check-conflicts', authenticateToken, requireAdmin, async (req, res) => {
  const { examId, subjectCode, department, semester, date, time, durationMins, hallNumber, invigilatorId } = req.body;

  if (!subjectCode || !department || !semester || !date || !time || !hallNumber) {
    return res.status(400).json({ message: 'Missing parameters for conflict check.' });
  }

  try {
    const conflictResult = await detectConflicts({
      subjectCode, department, semester, date, time, durationMins, hallNumber, invigilatorId
    }, examId);

    res.json(conflictResult);
  } catch (error) {
    console.error('Check conflicts error:', error);
    res.status(500).json({ message: 'Conflict detection failed.' });
  }
});

// @route   GET /api/exams
// @desc    Get all exams with details
router.get('/', authenticateToken, async (req, res) => {
  try {
    const exams = await db.query(
      `SELECT e.*, s.name as subject_name, h.capacity as hall_capacity, f.name as invigilator_name 
       FROM exams e 
       JOIN subjects s ON e.subject_code = s.code 
       JOIN halls h ON e.hall_number = h.number 
       LEFT JOIN faculty f ON e.invigilator_id = f.id
       ORDER BY e.date DESC, e.time DESC`
    );
    res.json(exams);
  } catch (error) {
    console.error('Fetch exams error:', error);
    res.status(500).json({ message: 'Error retrieving exams.' });
  }
});

// @route   GET /api/exams/student/:studentId
// @desc    Get exams for a specific student based on their department & semester
router.get('/student/:studentId', authenticateToken, async (req, res) => {
  // Students can only view their own exams
  if (req.user.role === 'student' && req.user.studentId !== req.params.studentId) {
    return res.status(403).json({ message: 'Access denied.' });
  }

  try {
    // 1. Fetch student info
    const students = await db.query('SELECT department, semester FROM students WHERE id = ?', [req.params.studentId]);
    if (students.length === 0) {
      return res.status(404).json({ message: 'Student not found.' });
    }
    const { department, semester } = students[0];

    // 2. Load scheduled exams matching student's department & semester
    const exams = await db.query(
      `SELECT e.*, s.name as subject_name, f.name as invigilator_name 
       FROM exams e 
       JOIN subjects s ON e.subject_code = s.code 
       LEFT JOIN faculty f ON e.invigilator_id = f.id
       WHERE LOWER(e.department) = LOWER(?) AND e.semester = ?
       ORDER BY e.date ASC, e.time ASC`,
      [department, semester]
    );

    res.json(exams);
  } catch (error) {
    console.error('Fetch student exams error:', error);
    res.status(500).json({ message: 'Error loading student exam schedule.' });
  }
});

// @route   POST /api/exams
// @desc    Create a new exam (Schedules it)
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  const { subjectCode, department, semester, date, time, durationMins, hallNumber, invigilatorId, forceSave } = req.body;

  if (!subjectCode || !department || !semester || !date || !time || !hallNumber) {
    return res.status(400).json({ message: 'Subject, department, semester, date, time, and hall are required.' });
  }

  try {
    // 1. Pre-validation checks
    const subCheck = await db.query('SELECT name FROM subjects WHERE code = ?', [subjectCode]);
    if (subCheck.length === 0) return res.status(400).json({ message: 'Invalid subject code.' });
    
    const hallCheck = await db.query('SELECT is_available FROM halls WHERE number = ?', [hallNumber]);
    if (hallCheck.length === 0) return res.status(400).json({ message: 'Invalid hall number.' });

    // 2. Perform Conflict Check
    const conflicts = await detectConflicts({
      subjectCode, department, semester, date, time, durationMins, hallNumber, invigilatorId
    });

    if (conflicts.hasConflict && !forceSave) {
      return res.status(409).json({ 
        message: 'Conflict detected. Please review or use force save option.',
        ...conflicts
      });
    }

    // 3. Auto-assign invigilator if none is selected
    let finalInvigilatorId = invigilatorId || null;
    if (!finalInvigilatorId) {
      // Find available faculty on this day
      const parts = date.split('-');
      const dateObj = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const dayName = dayNames[dateObj.getDay()];

      const allFaculty = await db.query('SELECT * FROM faculty');
      const candidates = [];

      for (const fac of allFaculty) {
        const days = fac.available_days ? fac.available_days.split(',') : [];
        if (!days.includes(dayName)) continue;

        // Check overlapping bookings
        const bookings = await db.query(
          'SELECT * FROM exams WHERE invigilator_id = ? AND date = ? AND status = "SCHEDULED"',
          [fac.id, date]
        );

        let overlap = false;
        const propStart = new Date(dateObj);
        const [hour, min] = time.split(':').map(Number);
        propStart.setHours(hour, min, 0, 0);
        const propEnd = new Date(propStart.getTime() + parseInt(durationMins, 10) * 60000);

        for (const bk of bookings) {
          const [bkHour, bkMin] = bk.time.split(':').map(Number);
          const bkStart = new Date(dateObj);
          bkStart.setHours(bkHour, bkMin, 0, 0);
          const bkEnd = new Date(bkStart.getTime() + bk.duration_mins * 60000);

          if (propStart < bkEnd && bkStart < propEnd) {
            overlap = true;
            break;
          }
        }

        if (!overlap) {
          const wl = await db.query('SELECT COUNT(*) as count FROM exams WHERE invigilator_id = ? AND status != "CANCELLED"', [fac.id]);
          candidates.push({ id: fac.id, workload: wl[0].count });
        }
      }

      // Assign least busy faculty member
      candidates.sort((a, b) => a.workload - b.workload);
      if (candidates.length > 0) {
        finalInvigilatorId = candidates[0].id;
      }
    }

    const examId = await generateExamId();

    // 4. Save Exam
    await db.query(
      `INSERT INTO exams 
        (id, subject_code, department, semester, date, time, duration_mins, hall_number, invigilator_id, status) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'SCHEDULED')`,
      [examId, subjectCode, department, semester, date, time, durationMins, hallNumber, finalInvigilatorId]
    );

    // 5. Add Notification log
    const notifId = 'N' + String(Date.now()).substring(7);
    const subName = subCheck[0].name;
    const msg = `Exam scheduled: ${subjectCode} (${subName}) on ${date} at ${time} in Hall ${hallNumber}.`;
    await db.query(
      'INSERT INTO notifications (id, type, message, timestamp, is_read) VALUES (?, "SCHEDULER", ?, NOW(), FALSE)',
      [notifId, msg]
    );

    res.status(201).json({
      message: 'Exam scheduled successfully.',
      examId,
      autoInvigilatorAssigned: !invigilatorId && !!finalInvigilatorId
    });

  } catch (error) {
    console.error('Create exam error:', error);
    res.status(500).json({ message: 'Error scheduling exam.' });
  }
});

// @route   PUT /api/exams/:id
// @desc    Edit scheduled exam
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  const { date, time, durationMins, hallNumber, invigilatorId, forceSave } = req.body;

  try {
    const examCheck = await db.query('SELECT * FROM exams WHERE id = ?', [req.params.id]);
    if (examCheck.length === 0) {
      return res.status(404).json({ message: 'Exam not found.' });
    }
    const curExam = examCheck[0];

    const finalDate = date || curExam.date;
    const finalTime = time || curExam.time;
    const finalDur = durationMins !== undefined ? durationMins : curExam.duration_mins;
    const finalHall = hallNumber || curExam.hall_number;
    const finalInvigilator = invigilatorId !== undefined ? invigilatorId : curExam.invigilator_id;

    // Check conflicts excluding this exam
    const conflicts = await detectConflicts({
      subjectCode: curExam.subject_code,
      department: curExam.department,
      semester: curExam.semester,
      date: finalDate,
      time: finalTime,
      durationMins: finalDur,
      hallNumber: finalHall,
      invigilatorId: finalInvigilator
    }, req.params.id);

    if (conflicts.hasConflict && !forceSave) {
      return res.status(409).json({ 
        message: 'Conflict detected during editing.',
        ...conflicts
      });
    }

    // Update DB
    await db.query(
      `UPDATE exams SET 
        date = ?, 
        time = ?, 
        duration_mins = ?, 
        hall_number = ?, 
        invigilator_id = ? 
      WHERE id = ?`,
      [finalDate, finalTime, finalDur, finalHall, finalInvigilator, req.params.id]
    );

    // Create Notification
    const notifId = 'N' + String(Date.now()).substring(7);
    await db.query(
      'INSERT INTO notifications (id, type, message, timestamp, is_read) VALUES (?, "SCHEDULER", ?, NOW(), FALSE)',
      [notifId, `Exam details updated for ${curExam.subject_code}. New schedule: ${finalDate} at ${finalTime} in Hall ${finalHall}.`]
    );

    res.json({ message: 'Exam details updated successfully.' });

  } catch (error) {
    console.error('Update exam error:', error);
    res.status(500).json({ message: 'Error updating exam schedule.' });
  }
});

// @route   PUT /api/exams/:id/status
// @desc    Cancel an exam or mark it as completed
router.put('/:id/status', authenticateToken, requireAdmin, async (req, res) => {
  const { status } = req.body; // 'COMPLETED' or 'CANCELLED' or 'SCHEDULED'

  if (!['SCHEDULED', 'COMPLETED', 'CANCELLED'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status code.' });
  }

  try {
    const examCheck = await db.query('SELECT * FROM exams WHERE id = ?', [req.params.id]);
    if (examCheck.length === 0) {
      return res.status(404).json({ message: 'Exam not found.' });
    }
    const exam = examCheck[0];

    await db.query('UPDATE exams SET status = ? WHERE id = ?', [status, req.params.id]);

    // Send notifications
    const notifId = 'N' + String(Date.now()).substring(7);
    const msg = `Exam status change: ${exam.subject_code} has been marked as ${status}.`;
    await db.query(
      'INSERT INTO notifications (id, type, message, timestamp, is_read) VALUES (?, "SCHEDULER", ?, NOW(), FALSE)',
      [notifId, msg]
    );

    // If cancelled, remove its seating arrangements
    if (status === 'CANCELLED') {
      await db.query('DELETE FROM seat_arrangements WHERE exam_id = ?', [req.params.id]);
    }

    res.json({ message: `Exam status successfully updated to ${status}.` });

  } catch (error) {
    console.error('Update exam status error:', error);
    res.status(500).json({ message: 'Error modifying exam status.' });
  }
});

// @route   DELETE /api/exams/:id
// @desc    Delete an exam from database
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const check = await db.query('SELECT * FROM exams WHERE id = ?', [req.params.id]);
    if (check.length === 0) {
      return res.status(404).json({ message: 'Exam not found.' });
    }

    await db.query('DELETE FROM exams WHERE id = ?', [req.params.id]);
    // Cascade constraints will delete seat arrangements
    
    res.json({ message: 'Exam record deleted successfully.' });
  } catch (error) {
    console.error('Delete exam error:', error);
    res.status(500).json({ message: 'Error deleting exam record.' });
  }
});

module.exports = router;
