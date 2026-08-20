const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// @route   GET /api/halls
// @desc    Get all halls
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const halls = await db.query('SELECT * FROM halls ORDER BY number ASC');
    
    // Calculate bookings count for each hall
    const hallsWithBookings = await Promise.all(
      halls.map(async (hall) => {
        const bookings = await db.query(
          'SELECT COUNT(*) as count FROM exams WHERE hall_number = ? AND status = "SCHEDULED"',
          [hall.number]
        );
        return {
          ...hall,
          is_available: !!hall.is_available,
          bookingsCount: bookings[0].count
        };
      })
    );
    
    res.json(hallsWithBookings);
  } catch (error) {
    console.error('Fetch halls error:', error);
    res.status(500).json({ message: 'Error retrieving halls.' });
  }
});

// @route   GET /api/halls/available-for-slot
// @desc    Get available halls for specific date, time, and capacity
router.get('/available-for-slot', authenticateToken, requireAdmin, async (req, res) => {
  const { date, time, duration, requiredCapacity } = req.query;

  if (!date || !time) {
    return res.status(400).json({ message: 'Date and time are required to check hall availability.' });
  }

  const reqCapacity = parseInt(requiredCapacity || 0, 10);
  const examDuration = parseInt(duration || 180, 10);

  try {
    // 1. Fetch all halls that are active and have sufficient capacity
    const candidates = await db.query(
      'SELECT * FROM halls WHERE is_available = TRUE AND capacity >= ?',
      [reqCapacity]
    );

    // 2. Filter out halls that are booked during the proposed exam interval
    // Calculate proposed start/end times
    const parts = date.split('-'); // DD-MM-YYYY
    const dateObj = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
    const [hour, min] = time.split(':').map(Number);
    
    const propStart = new Date(dateObj);
    propStart.setHours(hour, min, 0, 0);
    const propEnd = new Date(propStart.getTime() + examDuration * 60000);

    const availableHalls = [];

    for (const hall of candidates) {
      // Find all scheduled exams in this hall on the same date
      const bookings = await db.query(
        'SELECT * FROM exams WHERE hall_number = ? AND date = ? AND status = "SCHEDULED"',
        [hall.number, date]
      );

      let isBooked = false;
      for (const booking of bookings) {
        const [bkHour, bkMin] = booking.time.split(':').map(Number);
        const bkStart = new Date(dateObj);
        bkStart.setHours(bkHour, bkMin, 0, 0);
        const bkEnd = new Date(bkStart.getTime() + booking.duration_mins * 60000);

        // Check Overlap: start1 < end2 AND start2 < end1
        if (propStart < bkEnd && bkStart < propEnd) {
          isBooked = true;
          break;
        }
      }

      if (!isBooked) {
        availableHalls.push({
          ...hall,
          is_available: !!hall.is_available
        });
      }
    }

    // Sort by capacity ascending (best fit first, matching C++ getAvailableHalls logic)
    availableHalls.sort((a, b) => a.capacity - b.capacity);

    res.json(availableHalls);
  } catch (error) {
    console.error('Fetch available halls error:', error);
    res.status(500).json({ message: 'Error checking hall availability.' });
  }
});

// @route   GET /api/halls/:number
// @desc    Get single hall details
router.get('/:number', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const hall = await db.query('SELECT * FROM halls WHERE number = ?', [req.params.number]);
    if (hall.length === 0) {
      return res.status(404).json({ message: 'Hall not found.' });
    }
    
    // Get list of active exam bookings for this hall
    const bookings = await db.query(
      `SELECT e.*, s.name as subject_name 
       FROM exams e 
       JOIN subjects s ON e.subject_code = s.code
       WHERE e.hall_number = ? AND e.status = "SCHEDULED" 
       ORDER BY e.date ASC, e.time ASC`,
      [req.params.number]
    );

    res.json({
      ...hall[0],
      is_available: !!hall[0].is_available,
      bookings
    });
  } catch (error) {
    console.error('Fetch hall details error:', error);
    res.status(500).json({ message: 'Error fetching hall details.' });
  }
});

// @route   POST /api/halls
// @desc    Add a new hall
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  let { number, capacity, floor, isAvailable, facilities } = req.body;

  if (!number) {
    return res.status(400).json({ message: 'Hall number is required.' });
  }

  const capacityVal = parseInt(capacity || 0, 10);
  const floorVal = parseInt(floor || 0, 10);
  const availableVal = isAvailable !== undefined ? !!isAvailable : true;

  if (capacityVal < 1 || capacityVal > 1000) {
    return res.status(400).json({ message: 'Capacity must be between 1 and 1000.' });
  }

  if (floorVal < 0 || floorVal > 50) {
    return res.status(400).json({ message: 'Floor must be between 0 and 50.' });
  }

  number = number.toUpperCase().trim();

  try {
    // Check if hall exists
    const hallCheck = await db.query('SELECT number FROM halls WHERE number = ?', [number]);
    if (hallCheck.length > 0) {
      return res.status(400).json({ message: 'Hall number already exists.' });
    }

    // Save Hall
    await db.query(
      'INSERT INTO halls (number, capacity, floor, is_available, facilities) VALUES (?, ?, ?, ?, ?)',
      [number, capacityVal, floorVal, availableVal, facilities || '']
    );

    res.status(201).json({ message: 'Exam hall added successfully.', number });
  } catch (error) {
    console.error('Add hall error:', error);
    res.status(500).json({ message: 'Error creating exam hall.' });
  }
});

// @route   PUT /api/halls/:number
// @desc    Edit hall details
router.put('/:number', authenticateToken, requireAdmin, async (req, res) => {
  const { capacity, floor, isAvailable, facilities } = req.body;

  try {
    const hallCheck = await db.query('SELECT * FROM halls WHERE number = ?', [req.params.number]);
    if (hallCheck.length === 0) {
      return res.status(404).json({ message: 'Hall not found.' });
    }
    const currentHall = hallCheck[0];

    const capacityVal = capacity !== undefined ? parseInt(capacity, 10) : currentHall.capacity;
    const floorVal = floor !== undefined ? parseInt(floor, 10) : currentHall.floor;
    const availableVal = isAvailable !== undefined ? !!isAvailable : !!currentHall.is_available;

    if (capacityVal < 1 || capacityVal > 1000) {
      return res.status(400).json({ message: 'Capacity must be between 1 and 1000.' });
    }

    if (floorVal < 0 || floorVal > 50) {
      return res.status(400).json({ message: 'Floor must be between 0 and 50.' });
    }

    await db.query(
      `UPDATE halls SET 
        capacity = ?, 
        floor = ?, 
        is_available = ?, 
        facilities = ? 
      WHERE number = ?`,
      [capacityVal, floorVal, availableVal, facilities || '', req.params.number]
    );

    res.json({ message: 'Exam hall updated successfully.' });
  } catch (error) {
    console.error('Update hall error:', error);
    res.status(500).json({ message: 'Error updating exam hall.' });
  }
});

// @route   DELETE /api/halls/:number
// @desc    Delete a hall
router.delete('/:number', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const hall = await db.query('SELECT number FROM halls WHERE number = ?', [req.params.number]);
    if (hall.length === 0) {
      return res.status(404).json({ message: 'Hall not found.' });
    }

    await db.query('DELETE FROM halls WHERE number = ?', [req.params.number]);
    res.json({ message: 'Exam hall deleted successfully.' });
  } catch (error) {
    console.error('Delete hall error:', error);
    res.status(500).json({ message: 'Error deleting exam hall.' });
  }
});

module.exports = router;
