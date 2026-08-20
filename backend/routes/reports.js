const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Helper to convert array of objects to CSV string
function convertToCSV(data, fields) {
  const header = fields.map(f => `"${f.label}"`).join(',');
  const rows = data.map(row => {
    return fields.map(f => {
      let val = row[f.key];
      if (val === null || val === undefined) val = '';
      // Escape quotes
      val = String(val).replace(/"/g, '""');
      return `"${val}"`;
    }).join(',');
  });
  return [header, ...rows].join('\r\n');
}

// @route   GET /api/reports/students
// @desc    Get detailed student report data
router.get('/students', authenticateToken, requireAdmin, async (req, res) => {
  const { format } = req.query;

  try {
    const students = await db.query('SELECT * FROM students ORDER BY department ASC, semester ASC, roll_number ASC');
    
    // Group-wise summary
    const summary = await db.query(
      'SELECT department, COUNT(*) as count FROM students GROUP BY department'
    );

    if (format === 'csv') {
      const csvFields = [
        { label: 'Student ID', key: 'id' },
        { label: 'Roll Number', key: 'roll_number' },
        { label: 'Name', key: 'name' },
        { label: 'Department', key: 'department' },
        { label: 'Semester', key: 'semester' },
        { label: 'Section', key: 'section' },
        { label: 'Email', key: 'email' },
        { label: 'Phone', key: 'phone' }
      ];
      const csvContent = convertToCSV(students, csvFields);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=student_report.csv');
      return res.send(csvContent);
    }

    res.json({ students, summary });
  } catch (error) {
    console.error('Students report error:', error);
    res.status(500).json({ message: 'Error generating students report.' });
  }
});

// @route   GET /api/reports/faculty
// @desc    Get detailed faculty report data
router.get('/faculty', authenticateToken, requireAdmin, async (req, res) => {
  const { format } = req.query;

  try {
    const list = await db.query('SELECT * FROM faculty ORDER BY department ASC, name ASC');
    
    const results = await Promise.all(list.map(async (fac) => {
      const exams = await db.query(
        'SELECT COUNT(*) as count FROM exams WHERE invigilator_id = ? AND status != "CANCELLED"',
        [fac.id]
      );
      return {
        ...fac,
        workload: exams[0].count
      };
    }));

    if (format === 'csv') {
      const csvFields = [
        { label: 'Faculty ID', key: 'id' },
        { label: 'Name', key: 'name' },
        { label: 'Department', key: 'department' },
        { label: 'Designation', key: 'designation' },
        { label: 'Email', key: 'email' },
        { label: 'Phone', key: 'phone' },
        { label: 'Available Days', key: 'available_days' },
        { label: 'Exam Workload', key: 'workload' }
      ];
      const csvContent = convertToCSV(results, csvFields);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=faculty_report.csv');
      return res.send(csvContent);
    }

    res.json(results);
  } catch (error) {
    console.error('Faculty report error:', error);
    res.status(500).json({ message: 'Error generating faculty report.' });
  }
});

// @route   GET /api/reports/halls
// @desc    Get detailed hall status and occupancy report data
router.get('/halls', authenticateToken, requireAdmin, async (req, res) => {
  const { format } = req.query;

  try {
    const list = await db.query('SELECT * FROM halls ORDER BY number ASC');

    const results = await Promise.all(list.map(async (hall) => {
      // Find non-cancelled exams held in this hall
      const exams = await db.query(
        'SELECT * FROM exams WHERE hall_number = ? AND status != "CANCELLED"',
        [hall.number]
      );

      let totalStudentsAssigned = 0;
      for (const ex of exams) {
        // Count students seated in this exam
        const seats = await db.query(
          'SELECT COUNT(*) as count FROM seat_arrangements WHERE exam_id = ?',
          [ex.id]
        );
        totalStudentsAssigned += seats[0].count;
      }

      const examCount = exams.length;
      const avgStudents = examCount > 0 ? (totalStudentsAssigned / examCount) : 0;
      const utilization = hall.capacity > 0 ? ((avgStudents / hall.capacity) * 100) : 0;

      return {
        number: hall.number,
        capacity: hall.capacity,
        floor: hall.floor,
        is_available: !!hall.is_available,
        facilities: hall.facilities,
        examsHeld: examCount,
        avgStudents: parseFloat(avgStudents.toFixed(1)),
        utilization: parseFloat(utilization.toFixed(1))
      };
    }));

    if (format === 'csv') {
      const csvFields = [
        { label: 'Hall Number', key: 'number' },
        { label: 'Capacity', key: 'capacity' },
        { label: 'Floor', key: 'floor' },
        { label: 'Available', key: 'is_available' },
        { label: 'Exams Held', key: 'examsHeld' },
        { label: 'Avg Seated', key: 'avgStudents' },
        { label: 'Utilization %', key: 'utilization' }
      ];
      const csvContent = convertToCSV(results, csvFields);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=hall_report.csv');
      return res.send(csvContent);
    }

    res.json(results);
  } catch (error) {
    console.error('Hall report error:', error);
    res.status(500).json({ message: 'Error generating halls report.' });
  }
});

// @route   GET /api/reports/schedule
// @desc    Get exam schedule reports (filtered by date or semester)
router.get('/schedule', authenticateToken, async (req, res) => {
  const { date, department, semester, format } = req.query;

  let query = `
    SELECT e.*, s.name as subject_name, h.capacity as hall_capacity, f.name as invigilator_name 
    FROM exams e 
    JOIN subjects s ON e.subject_code = s.code 
    JOIN halls h ON e.hall_number = h.number 
    LEFT JOIN faculty f ON e.invigilator_id = f.id
    WHERE 1=1
  `;
  const params = [];

  if (date) {
    query += ' AND e.date = ?';
    params.push(date);
  }

  if (department) {
    query += ' AND LOWER(e.department) = LOWER(?)';
    params.push(department);
  }

  if (semester) {
    query += ' AND e.semester = ?';
    params.push(semester);
  }

  query += ' ORDER BY e.date ASC, e.time ASC';

  try {
    const list = await db.query(query, params);

    if (format === 'csv') {
      const csvFields = [
        { label: 'Exam ID', key: 'id' },
        { label: 'Subject Code', key: 'subject_code' },
        { label: 'Subject Name', key: 'subject_name' },
        { label: 'Department', key: 'department' },
        { label: 'Semester', key: 'semester' },
        { label: 'Date', key: 'date' },
        { label: 'Time', key: 'time' },
        { label: 'Hall Number', key: 'hall_number' },
        { label: 'Invigilator', key: 'invigilator_name' },
        { label: 'Status', key: 'status' }
      ];
      const csvContent = convertToCSV(list, csvFields);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=exam_schedule.csv');
      return res.send(csvContent);
    }

    res.json(list);
  } catch (error) {
    console.error('Schedule report error:', error);
    res.status(500).json({ message: 'Error generating schedule report.' });
  }
});

module.exports = router;
