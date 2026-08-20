async function testPostExam() {
  try {
    // 1. Login as admin
    console.log('Logging in as admin...');
    const loginRes = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin', password: 'admin123', role: 'admin' })
    });
    
    if (!loginRes.ok) {
      console.error('Login failed:', await loginRes.text());
      return;
    }
    
    const { token } = await loginRes.json();
    console.log('Login successful. Token acquired.');

    // Clear existing exams and arrangements
    console.log('Clearing database exams & arrangements for clean test...');
    await fetch('http://localhost:5000/api/settings/reset', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    // 2. Post exam check-conflicts
    const examData = {
      subjectCode: 'CS201',
      department: 'Computer Science',
      semester: '3',
      date: '15-07-2026',
      time: '10:00',
      durationMins: 180,
      hallNumber: 'H101',
      invigilatorId: 'FAC0002'
    };

    console.log('Checking conflicts for proposed exam...');
    const conflictRes = await fetch('http://localhost:5000/api/exams/check-conflicts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(examData)
    });

    console.log('Conflict check response status:', conflictRes.status);
    console.log('Conflict check result:', await conflictRes.json());

    // 3. Post create exam
    console.log('Scheduling proposed exam...');
    const createRes = await fetch('http://localhost:5000/api/exams', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(examData)
    });

    console.log('Create exam response status:', createRes.status);
    const createResult = await createRes.json();
    console.log('Create exam result:', createResult);

    if (createRes.ok) {
      console.log('SUCCESS: Exam scheduled successfully!');
      
      // Try generating seating plan
      console.log(`Generating seating plan for exam: ${createResult.examId}...`);
      const seatRes = await fetch(`http://localhost:5000/api/seats/generate/${createResult.examId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      console.log('Generate seats response status:', seatRes.status);
      console.log('Generate seats result:', await seatRes.json());
    } else {
      console.error('FAILED to schedule exam.');
    }

  } catch (e) {
    console.error('Error in test:', e);
  }
}

testPostExam();
