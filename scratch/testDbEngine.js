const db = require('../backend/config/db');

async function test() {
  try {
    await db.getPool();
    console.log('Seeded database loaded successfully.');

    // 1. Test Select Join with aliases
    const exams = await db.query(
      'SELECT e.*, s.name as subject_name FROM exams e JOIN subjects s ON e.subject_code = s.code WHERE e.date = ? AND e.status = ?',
      ['15-07-2026', 'SCHEDULED']
    );
    console.log('Select Join count:', exams.length);

    // 2. Test Insert with mixed hardcoded/placeholders
    const insertRes = await db.query(
      'INSERT INTO notifications (id, type, message, timestamp, is_read) VALUES (?, "SCHEDULER", ?, NOW(), FALSE)',
      ['N9999', 'Test notification msg']
    );
    console.log('Insert result:', insertRes);

    // 3. Test Select query on inserted item
    const notifs = await db.query('SELECT * FROM notifications WHERE id = ?', ['N9999']);
    console.log('Created notification:', notifs[0]);

    if (notifs[0] && notifs[0].type === 'SCHEDULER' && notifs[0].is_read === false) {
      console.log('SUCCESS: All query structures parse and save correctly!');
    } else {
      console.error('FAILED: Created notification values mismatch:', notifs[0]);
    }
  } catch (e) {
    console.error('Test error:', e);
  }
  process.exit(0);
}

test();
