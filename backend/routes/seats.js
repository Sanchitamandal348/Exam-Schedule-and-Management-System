const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// @route   POST /api/seats/generate/:examId
// @desc    Generate sequential seating plan for an exam (sorted by Roll Number)
router.post('/generate/:examId', authenticateToken, requireAdmin, async (req, res) => {
  const { examId } = req.params;

  try {
    // 1. Fetch exam details
    const exams = await db.query('SELECT * FROM exams WHERE id = ?', [examId]);
    if (exams.length === 0) {
      return res.status(404).json({ message: 'Exam schedule not found.' });
    }
    const exam = exams[0];

    if (exam.status === 'CANCELLED') {
      return res.status(400).json({ message: 'Cannot generate seats for a cancelled exam.' });
    }

    // 2. Fetch hall capacity
    const halls = await db.query('SELECT capacity FROM halls WHERE number = ?', [exam.hall_number]);
    if (halls.length === 0) {
      return res.status(500).json({ message: 'Hall details not found.' });
    }
    const capacity = halls[0].capacity;

    // 3. Fetch students in the exam's department & semester
    const students = await db.query(
      'SELECT * FROM students WHERE LOWER(department) = LOWER(?) AND semester = ? ORDER BY roll_number ASC',
      [exam.department, exam.semester]
    );

    if (students.length === 0) {
      return res.status(400).json({ message: 'No students found registered for this department and semester.' });
    }

    // 4. Delete existing seat records for this exam (Erase-and-Regenerate pattern)
    await db.query('DELETE FROM seat_arrangements WHERE exam_id = ?', [examId]);

    // 5. Generate arrangements sequentially
    const recordsToInsert = [];
    const unseatedStudents = [];
    const limit = Math.min(students.length, capacity);

    for (let i = 0; i < students.length; i++) {
      const student = students[i];
      if (i < capacity) {
        // Seat format: HallNum-SXX
        const seatNo = `${exam.hall_number}-S${String(i + 1).padStart(2, '0')}`;
        recordsToInsert.push([examId, seatNo, student.id]);
      } else {
        unseatedStudents.push(student);
      }
    }

    // Bulk insert seat records
    if (recordsToInsert.length > 0) {
      await db.query(
        'INSERT INTO seat_arrangements (exam_id, seat_number, student_id) VALUES ?',
        [recordsToInsert]
      );
    }

    let warning = null;
    if (unseatedStudents.length > 0) {
      warning = `Warning: Hall capacity (${capacity}) exceeded. ${unseatedStudents.length} student(s) could not be assigned a seat.`;
    }

    res.json({
      message: `Seating arrangements generated successfully. Seated: ${recordsToInsert.length} students.`,
      warning,
      seatedCount: recordsToInsert.length,
      unseatedCount: unseatedStudents.length
    });

  } catch (error) {
    console.error('Seat generation error:', error);
    res.status(500).json({ message: 'Internal server error generating seats.' });
  }
});

// @route   GET /api/seats/exam/:examId
// @desc    Get all seating plan records for an exam
router.get('/exam/:examId', authenticateToken, async (req, res) => {
  const { examId } = req.params;

  try {
    const seats = await db.query(
      `SELECT sa.*, s.roll_number, s.name as student_name, s.section, e.hall_number
       FROM seat_arrangements sa
       JOIN students s ON sa.student_id = s.id
       JOIN exams e ON sa.exam_id = e.id
       WHERE sa.exam_id = ?
       ORDER BY sa.seat_number ASC`,
      [examId]
    );

    res.json(seats);
  } catch (error) {
    console.error('Fetch seats by exam error:', error);
    res.status(500).json({ message: 'Error retrieving seating plan.' });
  }
});

// @route   GET /api/seats/student/:studentId
// @desc    Get seat arrangements for a student across all exams
router.get('/student/:studentId', authenticateToken, async (req, res) => {
  if (req.user.role === 'student' && req.user.studentId !== req.params.studentId) {
    return res.status(403).json({ message: 'Access denied.' });
  }

  try {
    const seats = await db.query(
      `SELECT sa.seat_number, sa.exam_id, e.date, e.time, e.hall_number, sub.code as subject_code, sub.name as subject_name
       FROM seat_arrangements sa
       JOIN exams e ON sa.exam_id = e.id
       JOIN subjects sub ON e.subject_code = sub.code
       WHERE sa.student_id = ? AND e.status = "SCHEDULED"
       ORDER BY e.date ASC, e.time ASC`,
      [req.params.studentId]
    );

    res.json(seats);
  } catch (error) {
    console.error('Fetch student seats error:', error);
    res.status(500).json({ message: 'Error retrieving seating records.' });
  }
});

// @route   GET /api/seats/student/:studentId/exam/:examId
// @desc    Get specific seat assigned to student for an exam
router.get('/student/:studentId/exam/:examId', authenticateToken, async (req, res) => {
  if (req.user.role === 'student' && req.user.studentId !== req.params.studentId) {
    return res.status(403).json({ message: 'Access denied.' });
  }

  try {
    const arrangement = await db.query(
      'SELECT seat_number FROM seat_arrangements WHERE student_id = ? AND exam_id = ?',
      [req.params.studentId, req.params.examId]
    );

    if (arrangement.length === 0) {
      return res.json({ seatNumber: 'Not Assigned' });
    }

    res.json({ seatNumber: arrangement[0].seat_number });
  } catch (error) {
    console.error('Fetch student seat for exam error:', error);
    res.status(500).json({ message: 'Error checking seat allocation.' });
  }
});

module.exports = router;
