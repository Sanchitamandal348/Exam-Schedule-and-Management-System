const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./config/db');

require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' })); // support large JSON backup payloads

// Connect to Database & Auto-Initialize Tables
console.log('Connecting to database...');
db.getPool()
  .then(() => {
    console.log('MySQL Database initialized and pool created.');
  })
  .catch((err) => {
    console.error('Fatal database initialization error. Exiting server...', err);
    process.exit(1);
  });

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/students', require('./routes/students'));
app.use('/api/faculty', require('./routes/faculty'));
app.use('/api/subjects', require('./routes/subjects'));
app.use('/api/halls', require('./routes/halls'));
app.use('/api/exams', require('./routes/exams'));
app.use('/api/seats', require('./routes/seats'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/settings', require('./routes/settings'));

// Base Route
app.get('/', (req, res) => {
  res.json({ message: 'Exam Scheduler API running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong on the server.' });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode.`);
});
