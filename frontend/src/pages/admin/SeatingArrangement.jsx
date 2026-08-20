import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import AdminLayout from '../../components/AdminLayout.jsx';
import { 
  Armchair,
  Sparkles,
  AlertTriangle,
  Printer,
  X,
  UserCheck
} from 'lucide-react';

export default function SeatingArrangement() {
  const { apiRequest } = useAuth();
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedExam, setSelectedExam] = useState(null);
  const [seatingPlan, setSeatingPlan] = useState([]);
  const [studentCount, setStudentCount] = useState(0);
  
  const [generating, setGenerating] = useState(false);
  const [warning, setWarning] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    loadExams();
  }, []);

  const loadExams = async () => {
    try {
      const res = await apiRequest('/api/exams');
      const data = await res.json();
      // Filter scheduled exams only
      const scheduled = data.filter(e => e.status === 'SCHEDULED');
      setExams(scheduled);
      if (scheduled.length > 0) {
        setSelectedExamId(scheduled[0].id);
      }
    } catch (err) {
      console.error('Error loading exams:', err);
    }
  };

  // Trigger loading seating plan when exam selection changes
  useEffect(() => {
    if (selectedExamId) {
      const exam = exams.find(e => e.id === selectedExamId);
      setSelectedExam(exam);
      loadSeatingPlan(selectedExamId);
      loadStudentCount(exam);
    } else {
      setSeatingPlan([]);
      setSelectedExam(null);
    }
  }, [selectedExamId, exams]);

  const loadSeatingPlan = async (examId) => {
    try {
      const res = await apiRequest(`/api/seats/exam/${examId}`);
      const data = await res.json();
      setSeatingPlan(data);
    } catch (err) {
      console.error('Error loading seating plan:', err);
    }
  };

  const loadStudentCount = async (exam) => {
    if (!exam) return;
    try {
      // Fetch students count matching department & semester
      const studentsRes = await apiRequest(`/api/students?sortBy=name`);
      const studentsData = await studentsRes.json();
      const matching = studentsData.filter(
        s => s.department.toLowerCase() === exam.department.toLowerCase() && s.semester === exam.semester
      );
      setStudentCount(matching.length);
    } catch (err) {
      console.error('Error loading student count:', err);
    }
  };

  const handleGenerateSeats = async () => {
    if (!selectedExamId) return;
    setGenerating(true);
    setWarning('');
    setSuccessMsg('');

    try {
      const res = await apiRequest(`/api/seats/generate/${selectedExamId}`, {
        method: 'POST'
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Seat generation failed.');

      setSuccessMsg(data.message);
      if (data.warning) {
        setWarning(data.warning);
      }
      loadSeatingPlan(selectedExamId);
    } catch (err) {
      setWarning(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <AdminLayout breadcrumbs={['Home', 'Seating arrangements']}>
      
      {/* Dropdown panel & Generate trigger */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem', display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1, minWidth: '240px' }}>
          <label className="form-label" htmlFor="examSelect">Select Examination Schedule</label>
          <select 
            id="examSelect"
            className="form-input form-select"
            value={selectedExamId}
            onChange={(e) => {
              setSelectedExamId(e.target.value);
              setWarning('');
              setSuccessMsg('');
            }}
          >
            <option value="">-- Select Scheduled Exam --</option>
            {exams.map(ex => (
              <option key={ex.id} value={ex.id}>
                {ex.id} - {ex.subject_code} ({ex.subject_name}) - {ex.date}
              </option>
            ))}
          </select>
        </div>

        <button 
          onClick={handleGenerateSeats}
          className="btn btn-primary"
          style={{ alignSelf: 'flex-end' }}
          disabled={generating || !selectedExamId}
        >
          <Sparkles size={16} />
          <span>{generating ? 'Generating...' : 'Auto-Generate Seating'}</span>
        </button>

        {seatingPlan.length > 0 && (
          <button 
            onClick={handlePrint}
            className="btn btn-secondary"
            style={{ alignSelf: 'flex-end' }}
          >
            <Printer size={16} />
            <span>Print Layout</span>
          </button>
        )}
      </div>

      {/* Warning and Success notices */}
      {successMsg && (
        <div style={{ backgroundColor: 'rgba(34, 197, 94, 0.05)', border: '1px solid rgba(34, 197, 94, 0.15)', color: '#4ade80', padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.8125rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <UserCheck size={16} />
          <span>{successMsg}</span>
        </div>
      )}

      {warning && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.15)', color: '#f87171', padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.8125rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertTriangle size={16} style={{ flexShrink: 0 }} />
          <span>{warning}</span>
        </div>
      )}

      {/* Selected exam configuration details card */}
      {selectedExam && (
        <div className="glass-card" style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.125rem', marginBottom: '0.25rem' }}>{selectedExam.subject_code} - {selectedExam.subject_name}</h3>
            <span style={{ fontSize: '0.8125rem', color: 'hsl(var(--text-secondary))' }}>
              Batch: {selectedExam.department} Semester {selectedExam.semester} • Date: {selectedExam.date} at {selectedExam.time}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '1.5rem', textAlign: 'right' }}>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', display: 'block' }}>Students Registered</span>
              <strong style={{ fontSize: '1.25rem' }}>{studentCount}</strong>
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', display: 'block' }}>Hall Seating Capacity</span>
              <strong style={{ fontSize: '1.25rem', color: 'hsl(var(--accent-cyan))' }}>{selectedExam.hall_capacity} seats</strong>
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', display: 'block' }}>Seated Students</span>
              <strong style={{ fontSize: '1.25rem', color: seatingPlan.length === studentCount ? '#4ade80' : '#f87171' }}>
                {seatingPlan.length}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* Seating plan layout matrix view */}
      {selectedExamId ? (
        seatingPlan.length === 0 ? (
          <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'hsl(var(--text-secondary))' }}>
            <Armchair size={48} style={{ color: 'hsl(var(--text-muted))', marginBottom: '1rem' }} />
            <h3>No Seating arrangements Generated</h3>
            <p style={{ fontSize: '0.875rem', color: 'hsl(var(--text-muted))', marginTop: '0.25rem', marginBottom: '1.5rem' }}>
              Sequential seating plan needs to be generated for this exam's registered roster.
            </p>
            <button onClick={handleGenerateSeats} className="btn btn-primary" disabled={generating}>
              <span>Generate Seats Now</span>
            </button>
          </div>
        ) : (
          <div>
            {/* Table display */}
            <h3 style={{ fontSize: '1rem', color: 'hsl(var(--text-secondary))', fontWeight: 600, marginBottom: '1rem' }}>Generated Seat List</h3>
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Seat Number</th>
                    <th>Roll Number</th>
                    <th>Student Name</th>
                    <th>Student ID</th>
                    <th>Section</th>
                    <th>Exam Location</th>
                  </tr>
                </thead>
                <tbody>
                  {seatingPlan.map((seat) => (
                    <tr key={seat.id}>
                      <td><span className="badge badge-info">{seat.seat_number}</span></td>
                      <td><strong>{seat.roll_number}</strong></td>
                      <td>{seat.student_name}</td>
                      <td>{seat.student_id}</td>
                      <td>Section {seat.section}</td>
                      <td>Hall {seat.hall_number}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Grid seating representation visual layout */}
            <h3 style={{ fontSize: '1rem', color: 'hsl(var(--text-secondary))', fontWeight: 600, marginBottom: '1rem', marginTop: '2rem' }}>Visual Classroom Map</h3>
            <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              <div style={{ 
                width: '100%', 
                padding: '0.75rem', 
                backgroundColor: 'rgba(255, 255, 255, 0.02)', 
                border: '1px solid hsl(var(--border-color))', 
                borderRadius: '8px', 
                textAlign: 'center',
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                color: 'hsl(var(--text-muted))',
                fontSize: '0.8125rem',
                textTransform: 'uppercase',
                letterSpacing: '0.1em'
              }}>
                Exam Invigilator Desk / Hall Screen Location
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
                gap: '1rem'
              }}>
                {seatingPlan.map((seat) => (
                  <div key={seat.id} className="glass-card" style={{
                    padding: '0.75rem',
                    textAlign: 'center',
                    border: '1px solid rgba(6, 182, 212, 0.15)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'rgba(6, 182, 212, 0.02)'
                  }}>
                    <Armchair size={18} style={{ color: 'hsl(var(--accent-cyan))', marginBottom: '0.25rem' }} />
                    <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'hsl(var(--accent-cyan))' }}>{seat.seat_number}</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, marginTop: '0.25rem' }}>{seat.roll_number}</span>
                    <span style={{ fontSize: '0.625rem', color: 'hsl(var(--text-muted))', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden', width: '100%', marginTop: '0.125rem' }}>
                      {seat.student_name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      ) : (
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'hsl(var(--text-secondary))' }}>
          Select an exam schedule above to configure seating arrangements.
        </div>
      )}

    </AdminLayout>
  );
}
