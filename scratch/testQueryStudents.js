const db = require('../backend/config/db');

async function run() {
  try {
    await db.getPool();
    
    // Query directly
    const students = await db.query(
      'SELECT * FROM students WHERE LOWER(department) = LOWER(?) AND semester = ? ORDER BY roll_number ASC',
      ['Computer Science', '3']
    );
    console.log('Query returned students count:', students.length);

    // Let's inspect the raw students in memory database
    const rawStudents = db.query('SELECT * FROM students');
    console.log('Total students in DB:', rawStudents.length);
    console.log('Raw student values:');
    rawStudents.forEach(s => {
      console.log(`- ${s.name}: department="${s.department}", semester="${s.semester}" (type of sem: ${typeof s.semester})`);
    });

  } catch (e) {
    console.error(e);
  }
  process.exit(0);
}

run();
