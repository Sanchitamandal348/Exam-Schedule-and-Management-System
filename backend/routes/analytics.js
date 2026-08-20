const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// @route   GET /api/analytics/summary
// @desc    Get counts and general system overview stats
router.get('/summary', authenticateToken, async (req, res) => {
  try {
    const studentCount = await db.query('SELECT COUNT(*) as count FROM students');
    const facultyCount = await db.query('SELECT COUNT(*) as count FROM faculty');
    const subjectCount = await db.query('SELECT COUNT(*) as count FROM subjects');
    const hallCount = await db.query('SELECT COUNT(*) as count FROM halls');
    const examCount = await db.query('SELECT COUNT(*) as count FROM exams');
    const scheduledExams = await db.query('SELECT COUNT(*) as count FROM exams WHERE status = "SCHEDULED"');
    const completedExams = await db.query('SELECT COUNT(*) as count FROM exams WHERE status = "COMPLETED"');
    const cancelledExams = await db.query('SELECT COUNT(*) as count FROM exams WHERE status = "CANCELLED"');

    res.json({
      students: studentCount[0].count,
      faculty: facultyCount[0].count,
      subjects: subjectCount[0].count,
      halls: hallCount[0].count,
      exams: {
        total: examCount[0].count,
        scheduled: scheduledExams[0].count,
        completed: completedExams[0].count,
        cancelled: cancelledExams[0].count
      }
    });
  } catch (error) {
    console.error('Analytics summary error:', error);
    res.status(500).json({ message: 'Error retrieving summary metrics.' });
  }
});

// @route   GET /api/analytics/quality-score
// @desc    Calculate Schedule Quality Score
router.get('/quality-score', authenticateToken, requireAdmin, async (req, res) => {
  try {
    let score = 100;
    
    // Load all active scheduled exams
    const exams = await db.query('SELECT * FROM exams WHERE status = "SCHEDULED"');
    
    let hallConflicts = 0;
    let facultyConflicts = 0;
    let studentConflicts = 0;
    let missingInvigilator = 0;

    for (let i = 0; i < exams.length; i++) {
      const e1 = exams[i];

      // Missing invigilator check
      if (!e1.invigilator_id) {
        missingInvigilator++;
        score -= 3;
      }

      const p1 = e1.date.split('-');
      const d1 = new Date(parseInt(p1[2], 10), parseInt(p1[1], 10) - 1, parseInt(p1[0], 10));
      const [h1, m1] = e1.time.split(':').map(Number);
      const start1 = new Date(d1);
      start1.setHours(h1, m1, 0, 0);
      const end1 = new Date(start1.getTime() + e1.duration_mins * 60000);

      for (let j = i + 1; j < exams.length; j++) {
        const e2 = exams[j];

        // Check if on same date
        if (e1.date !== e2.date) continue;

        const [h2, m2] = e2.time.split(':').map(Number);
        const start2 = new Date(d1); // same day
        start2.setHours(h2, m2, 0, 0);
        const end2 = new Date(start2.getTime() + e2.duration_mins * 60000);

        const overlap = start1 < end2 && start2 < end1;

        if (overlap) {
          // Hall conflict
          if (e1.hall_number === e2.hall_number) {
            hallConflicts++;
            score -= 10;
          }

          // Faculty conflict
          if (e1.invigilator_id && e1.invigilator_id === e2.invigilator_id) {
            facultyConflicts++;
            score -= 8;
          }

          // Student semester conflict
          if (e1.department.toLowerCase() === e2.department.toLowerCase() && e1.semester === e2.semester) {
            studentConflicts++;
            score -= 12;
          }
        }
      }
    }

    // Clamp score between 0 and 100
    score = Math.max(0, Math.min(100, score));

    res.json({
      score,
      metrics: {
        hallConflicts,
        facultyConflicts,
        studentConflicts,
        missingInvigilator,
        totalExamsChecked: exams.length
      }
    });

  } catch (error) {
    console.error('Calculate quality score error:', error);
    res.status(500).json({ message: 'Error calculating quality score.' });
  }
});

// @route   GET /api/analytics/faculty-workload
// @desc    Get faculty workloads
router.get('/faculty-workload', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const list = await db.query('SELECT id, name, department FROM faculty');
    
    const workloads = await Promise.all(list.map(async (fac) => {
      const exams = await db.query(
        'SELECT COUNT(*) as count FROM exams WHERE invigilator_id = ? AND status != "CANCELLED"',
        [fac.id]
      );
      return {
        id: fac.id,
        name: fac.name,
        department: fac.department,
        workload: exams[0].count
      };
    }));

    // Sort by workload descending
    workloads.sort((a, b) => b.workload - a.workload);

    res.json(workloads);
  } catch (error) {
    console.error('Faculty workload error:', error);
    res.status(500).json({ message: 'Error retrieving faculty workload.' });
  }
});

// @route   GET /api/analytics/hall-utilization
// @desc    Get hall utilization details
router.get('/hall-utilization', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const list = await db.query('SELECT number, capacity FROM halls');

    const results = await Promise.all(list.map(async (hall) => {
      const exams = await db.query(
        'SELECT id FROM exams WHERE hall_number = ? AND status != "CANCELLED"',
        [hall.number]
      );

      let totalStudentsSeated = 0;
      for (const ex of exams) {
        const seats = await db.query(
          'SELECT COUNT(*) as count FROM seat_arrangements WHERE exam_id = ?',
          [ex.id]
        );
        totalStudentsSeated += seats[0].count;
      }

      const examCount = exams.length;
      const avgStudents = examCount > 0 ? (totalStudentsSeated / examCount) : 0;
      const utilization = hall.capacity > 0 ? ((avgStudents / hall.capacity) * 100) : 0;

      return {
        hallNumber: hall.number,
        capacity: hall.capacity,
        examsHeld: examCount,
        avgStudents: parseFloat(avgStudents.toFixed(1)),
        utilization: parseFloat(utilization.toFixed(1))
      };
    }));

    res.json(results);
  } catch (error) {
    console.error('Hall utilization error:', error);
    res.status(500).json({ message: 'Error retrieving hall utilization analytics.' });
  }
});

// @route   GET /api/analytics/pressure-meter
// @desc    Calculate Student Exam Pressure Meter (Density)
router.get('/pressure-meter', authenticateToken, async (req, res) => {
  try {
    // 1. Get all scheduled exams
    const exams = await db.query(
      `SELECT e.id, e.department, e.semester, e.date, sub.name as subject_name 
       FROM exams e 
       JOIN subjects sub ON e.subject_code = sub.code
       WHERE e.status = "SCHEDULED"`
    );

    // 2. Group exams by department + semester
    const groups = {};
    for (const ex of exams) {
      const key = `${ex.department} Sem ${ex.semester}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(ex);
    }

    const pressureReport = [];

    // 3. For each group, calculate the maximum cluster density in a 3-day window
    for (const [key, groupExams] of Object.entries(groups)) {
      // Parse dates for calculation
      const mappedExams = groupExams.map(ex => {
        const parts = ex.date.split('-');
        const dateObj = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
        return { ...ex, dateObj };
      });

      // Sort chronological
      mappedExams.sort((a, b) => a.dateObj - b.dateObj);

      let maxDensity = 0;
      let worstWindowExams = [];

      for (let i = 0; i < mappedExams.length; i++) {
        const refExam = mappedExams[i];
        
        // Check window: [refExam.dateObj - 1 day, refExam.dateObj + 1 day] - i.e. 3-day span
        const windowStart = new Date(refExam.dateObj);
        windowStart.setDate(windowStart.getDate() - 1);
        const windowEnd = new Date(refExam.dateObj);
        windowEnd.setDate(windowEnd.getDate() + 1);

        const cluster = mappedExams.filter(ex => ex.dateObj >= windowStart && ex.dateObj <= windowEnd);
        
        if (cluster.length > maxDensity) {
          maxDensity = cluster.length;
          worstWindowExams = cluster.map(e => `${e.subject_name} (${e.date})`);
        }
      }

      let status = 'GREEN'; // Low pressure
      if (maxDensity >= 3) status = 'RED'; // High pressure
      else if (maxDensity >= 2) status = 'YELLOW'; // Medium pressure

      const [dept, sem] = key.split(' Sem ');

      pressureReport.push({
        batchName: key,
        department: dept,
        semester: sem,
        maxDensity,
        status,
        conflictingExams: worstWindowExams
      });
    }

    // Sort by density descending
    pressureReport.sort((a, b) => b.maxDensity - a.maxDensity);

    res.json(pressureReport);
  } catch (error) {
    console.error('Calculate pressure meter error:', error);
    res.status(500).json({ message: 'Error retrieving exam pressure metrics.' });
  }
});

module.exports = router;
