import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import AdminLayout from '../../components/AdminLayout.jsx';
import { 
  Plus, 
  Calendar, 
  ChevronRight, 
  ChevronLeft, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Info,
  Trash2,
  CheckCircle,
  Eye,
  AlertCircle
} from 'lucide-react';

export default function ExamScheduler() {
  const { apiRequest } = useAuth();
  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [halls, setHalls] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterDate, setFilterDate] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterSem, setFilterSem] = useState('');

  // Wizard Modal States
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [forceSave, setForceSave] = useState(false);
  const [conflictResult, setConflictResult] = useState(null);

  // Edit / Action States
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedExam, setSelectedExam] = useState(null);

  // Form State for Schedule
  const [formData, setFormData] = useState({
    subjectCode: '',
    department: '',
    semester: '',
    date: '',
    time: '',
    durationMins: 180,
    hallNumber: '',
    invigilatorId: ''
  });
  const [wizardError, setWizardError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Helper Auto-suggestions from backend checks
  const [suggestedHalls, setSuggestedHalls] = useState([]);
  const [suggestedFaculty, setSuggestedFaculty] = useState([]);

  const departments = ['Computer Science', 'Physics', 'Chemistry', 'Mathematics', 'Electrical Eng', 'Mechanical Eng'];
  const semesters = ['1', '2', '3', '4', '5', '6', '7', '8'];

  useEffect(() => {
    loadExams();
    loadSubjects();
  }, []);

  const loadExams = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/exams');
      const data = await res.json();
      setExams(data);
      setLoading(false);
    } catch (err) {
      console.error('Error loading exams:', err);
      setLoading(false);
    }
  };

  const loadSubjects = async () => {
    try {
      const res = await apiRequest('/api/subjects');
      const data = await res.json();
      setSubjects(data);
    } catch (err) {
      console.error('Error loading subjects:', err);
    }
  };

  // Triggers when subject is selected in wizard
  useEffect(() => {
    if (formData.subjectCode && wizardOpen && wizardStep === 1) {
      const sub = subjects.find(s => s.code === formData.subjectCode);
      if (sub) {
        setFormData(prev => ({
          ...prev,
          department: sub.department,
          semester: sub.semester,
          durationMins: sub.duration_mins,
          invigilatorId: sub.assigned_faculty_id || ''
        }));
      }
    }
  }, [formData.subjectCode, subjects, wizardOpen]);

  // Load available halls when date and time are input
  const fetchAvailableHalls = async () => {
    if (!formData.date || !formData.time) return;
    try {
      // Calculate student capacity requirement
      const studentsRes = await apiRequest(`/api/students?sortBy=name`);
      const studentsData = await studentsRes.json();
      const matchingStudents = studentsData.filter(
        s => s.department.toLowerCase() === formData.department.toLowerCase() && s.semester === formData.semester
      );
      const studentCount = matchingStudents.length;

      const res = await apiRequest(
        `/api/halls/available-for-slot?date=${formData.date}&time=${formData.time}&duration=${formData.durationMins}&requiredCapacity=${studentCount}`
      );
      const data = await res.json();
      setSuggestedHalls(data);
    } catch (err) {
      console.error('Error fetching available halls:', err);
    }
  };

  // Load available faculty when date, time, and duration are input
  const fetchAvailableFaculty = async () => {
    if (!formData.date || !formData.time) return;
    try {
      const res = await apiRequest(
        `/api/faculty/available?date=${formData.date}&time=${formData.time}&duration=${formData.durationMins}`
      );
      const data = await res.json();
      setSuggestedFaculty(data);
    } catch (err) {
      console.error('Error fetching available faculty:', err);
    }
  };

  const startScheduleWizard = () => {
    setFormData({
      subjectCode: '',
      department: '',
      semester: '',
      date: '',
      time: '',
      durationMins: 180,
      hallNumber: '',
      invigilatorId: ''
    });
    setConflictResult(null);
    setForceSave(false);
    setWizardError('');
    setWizardStep(1);
    setWizardOpen(true);
  };

  const handleNextStep = async () => {
    setWizardError('');
    
    if (wizardStep === 1) {
      if (!formData.subjectCode) {
        setWizardError('Please select a subject code.');
        return;
      }
      setWizardStep(2);
    } 
    
    else if (wizardStep === 2) {
      if (!formData.date || !formData.time) {
        setWizardError('Date and start time are required.');
        return;
      }
      // Basic formatting checks
      const dateRegex = /^\d{2}-\d{2}-\d{4}$/;
      const timeRegex = /^\d{2}:\d{2}$/;
      if (!dateRegex.test(formData.date)) {
        setWizardError('Invalid Date format. Use DD-MM-YYYY.');
        return;
      }
      if (!timeRegex.test(formData.time)) {
        setWizardError('Invalid Time format. Use HH:MM.');
        return;
      }

      await fetchAvailableHalls();
      setWizardStep(3);
    } 
    
    else if (wizardStep === 3) {
      if (!formData.hallNumber) {
        setWizardError('Please select a hall number.');
        return;
      }
      await fetchAvailableFaculty();
      setWizardStep(4);
    } 
    
    else if (wizardStep === 4) {
      // Check conflict before confirming
      setSubmitting(true);
      try {
        const res = await apiRequest('/api/exams/check-conflicts', {
          method: 'POST',
          body: JSON.stringify(formData)
        });
        const conflicts = await res.json();
        setConflictResult(conflicts);
        setWizardStep(5);
      } catch (err) {
        setWizardError('Conflict check failed. Try again.');
      } finally {
        setSubmitting(false);
      }
    }
  };

  const handleWizardSubmit = async (e) => {
    e.preventDefault();
    setWizardError('');
    setSubmitting(true);

    try {
      const payload = {
        ...formData,
        forceSave
      };

      const res = await apiRequest('/api/exams', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 409) {
          // Conflict details returned
          setConflictResult(data);
          setWizardError('Schedule collision detected. Force save if you acknowledge this.');
          return;
        }
        throw new Error(data.message || 'Error scheduling exam.');
      }

      setWizardOpen(false);
      loadExams();
    } catch (err) {
      setWizardError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (examId, newStatus) => {
    const confirmMsg = newStatus === 'CANCELLED' 
      ? 'Are you sure you want to CANCEL this exam? This will release the invigilator, clear seating charts, and notify students.'
      : 'Are you sure you want to mark this exam as COMPLETED?';
    
    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await apiRequest(`/api/exams/${examId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error('Status change failed.');
      loadExams();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteExam = async (examId) => {
    if (!window.confirm('Delete this exam record entirely? This is a permanent administrative reset.')) return;

    try {
      const res = await apiRequest(`/api/exams/${examId}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Deletion failed.');
      loadExams();
    } catch (err) {
      alert(err.message);
    }
  };

  // Local filtering
  const filteredExams = exams.filter(ex => {
    if (filterDate && ex.date !== filterDate) return false;
    if (filterDept && ex.department.toLowerCase() !== filterDept.toLowerCase()) return false;
    if (filterSem && ex.semester !== filterSem) return false;
    return true;
  });

  return (
    <AdminLayout breadcrumbs={['Home', 'Exam Scheduling']}>
      
      {/* Filtering header */}
      <div className="glass-panel" style={{ padding: '1.25rem', marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDir: 'column', gap: '0.25rem' }}>
          <label className="form-label" style={{ fontSize: '0.6875rem' }}>Filter by Date</label>
          <input type="text" className="form-input" placeholder="DD-MM-YYYY" style={{ width: '130px', padding: '0.5rem 0.75rem' }} value={filterDate} onChange={(e) => setFilterDate(e.target.value)} />
        </div>

        <div style={{ display: 'flex', flexDir: 'column', gap: '0.25rem' }}>
          <label className="form-label" style={{ fontSize: '0.6875rem' }}>Filter by Dept</label>
          <select className="form-input" style={{ width: '180px', padding: '0.5rem 2rem 0.5rem 0.75rem' }} value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
            <option value="">-- All Departments --</option>
            {departments.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', flexDir: 'column', gap: '0.25rem' }}>
          <label className="form-label" style={{ fontSize: '0.6875rem' }}>Filter by Sem</label>
          <select className="form-input" style={{ width: '100px', padding: '0.5rem 2rem 0.5rem 0.75rem' }} value={filterSem} onChange={(e) => setFilterSem(e.target.value)}>
            <option value="">-- All --</option>
            {semesters.map(s => <option key={s} value={s}>Sem {s}</option>)}
          </select>
        </div>

        {(filterDate || filterDept || filterSem) && (
          <button className="btn btn-secondary" style={{ alignSelf: 'flex-end', padding: '0.5rem 1rem' }} onClick={() => { setFilterDate(''); setFilterDept(''); setFilterSem(''); }}>
            Reset Filters
          </button>
        )}

        <button onClick={startScheduleWizard} className="btn btn-primary" style={{ marginLeft: 'auto', alignSelf: 'flex-end' }}>
          <Plus size={16} />
          <span>Create Exam Wizard</span>
        </button>
      </div>

      {/* Roster Table */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>Loading examination lists...</div>
      ) : filteredExams.length === 0 ? (
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'hsl(var(--text-secondary))' }}>
          No exams fit the selected filter parameters. Create an exam to get started.
        </div>
      ) : (
        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Exam ID</th>
                <th>Subject</th>
                <th>Batch / Semester</th>
                <th>Date & Time</th>
                <th>Duration</th>
                <th>Hall Number</th>
                <th>Invigilator</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredExams.map((ex) => (
                <tr key={ex.id} style={{ opacity: ex.status === 'CANCELLED' ? 0.5 : 1 }}>
                  <td><strong>{ex.id}</strong></td>
                  <td>
                    <div><strong>{ex.subject_code}</strong></div>
                    <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>{ex.subject_name}</div>
                  </td>
                  <td>{ex.department} - Sem {ex.semester}</td>
                  <td><strong>{ex.date}</strong> at {ex.time}</td>
                  <td>{ex.duration_mins} mins</td>
                  <td>{ex.hall_number}</td>
                  <td>{ex.invigilator_name || <span style={{ color: 'hsl(var(--text-muted))', fontStyle: 'italic' }}>None Assigned</span>}</td>
                  <td>
                    {ex.status === 'SCHEDULED' && <span className="badge badge-success">Scheduled</span>}
                    {ex.status === 'COMPLETED' && <span className="badge" style={{ backgroundColor: 'rgba(255,255,255,0.05)', color: 'hsl(var(--text-muted))' }}>Completed</span>}
                    {ex.status === 'CANCELLED' && <span className="badge badge-danger">Cancelled</span>}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {ex.status === 'SCHEDULED' && (
                      <div style={{ display: 'inline-flex', gap: '0.25rem' }}>
                        <button onClick={() => handleStatusChange(ex.id, 'COMPLETED')} className="btn btn-secondary btn-ghost" style={{ color: 'hsl(var(--color-success))' }} title="Mark Completed">
                          <CheckCircle size={16} />
                        </button>
                        <button onClick={() => handleStatusChange(ex.id, 'CANCELLED')} className="btn btn-secondary btn-ghost" style={{ color: 'hsl(var(--color-error))' }} title="Cancel Exam">
                          <XCircle size={16} />
                        </button>
                      </div>
                    )}
                    {ex.status !== 'SCHEDULED' && (
                      <button onClick={() => handleDeleteExam(ex.id)} className="btn btn-secondary btn-ghost" style={{ color: '#ef4444' }} title="Delete Log">
                        <Trash2 size={16} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* SCHEDULING WIZARD MODAL */}
      {wizardOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: '1.25rem' }}>Create Exam Wizard</h2>
                <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>Step {wizardStep} of 5</span>
              </div>
              <button className="btn btn-secondary btn-ghost" onClick={() => setWizardOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ minHeight: '320px' }}>
              
              {/* Stepper bubbles */}
              <div className="wizard-steps">
                <div className={`wizard-step ${wizardStep >= 1 ? (wizardStep > 1 ? 'completed' : 'active') : ''}`}>1</div>
                <div className={`wizard-step ${wizardStep >= 2 ? (wizardStep > 2 ? 'completed' : 'active') : ''}`}>2</div>
                <div className={`wizard-step ${wizardStep >= 3 ? (wizardStep > 3 ? 'completed' : 'active') : ''}`}>3</div>
                <div className={`wizard-step ${wizardStep >= 4 ? (wizardStep > 4 ? 'completed' : 'active') : ''}`}>4</div>
                <div className={`wizard-step ${wizardStep >= 5 ? 'active' : ''}`}>5</div>
              </div>

              {wizardError && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  color: '#f87171',
                  backgroundColor: 'rgba(239, 68, 68, 0.05)',
                  border: '1px solid rgba(239, 68, 68, 0.15)',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  fontSize: '0.8125rem',
                  marginBottom: '1.25rem'
                }}>
                  <AlertCircle size={16} />
                  <span>{wizardError}</span>
                </div>
              )}

              {/* STEP 1: SUBJECT */}
              {wizardStep === 1 && (
                <div>
                  <h3 style={{ fontSize: '0.9375rem', marginBottom: '1rem' }}>Step 1: Choose Subject Course</h3>
                  <div className="form-group">
                    <label className="form-label" htmlFor="subjectCode">Select Course Code</label>
                    <select name="subjectCode" id="subjectCode" className="form-input form-select" value={formData.subjectCode} onChange={(e) => setFormData({ ...formData, subjectCode: e.target.value })}>
                      <option value="">-- Choose Subject --</option>
                      {subjects.map(sub => <option key={sub.code} value={sub.code}>{sub.code} - {sub.name} (Sem {sub.semester})</option>)}
                    </select>
                  </div>
                  {formData.subjectCode && (
                    <div className="glass-card" style={{ fontSize: '0.875rem' }}>
                      <p style={{ marginBottom: '0.25rem' }}>Department: <strong>{formData.department}</strong></p>
                      <p style={{ marginBottom: '0.25rem' }}>Semester: <strong>Semester {formData.semester}</strong></p>
                      <p>Default Duration: <strong>{formData.durationMins} minutes</strong></p>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 2: DATE & TIME */}
              {wizardStep === 2 && (
                <div>
                  <h3 style={{ fontSize: '0.9375rem', marginBottom: '1rem' }}>Step 2: Date & Time Configuration</h3>
                  
                  <div className="form-group">
                    <label className="form-label" htmlFor="date">Exam Date (Format: DD-MM-YYYY)</label>
                    <input type="text" name="date" id="date" className="form-input" placeholder="e.g. 24-07-2026" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label" htmlFor="time">Start Time (24h format: HH:MM)</label>
                      <input type="text" name="time" id="time" className="form-input" placeholder="e.g. 09:30" value={formData.time} onChange={(e) => setFormData({ ...formData, time: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="durationMins">Duration (mins)</label>
                      <input type="number" name="durationMins" id="durationMins" className="form-input" min="30" max="300" value={formData.durationMins} onChange={(e) => setFormData({ ...formData, durationMins: parseInt(e.target.value, 10) })} />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: HALL */}
              {wizardStep === 3 && (
                <div>
                  <h3 style={{ fontSize: '0.9375rem', marginBottom: '1rem' }}>Step 3: Select Exam Hall</h3>
                  
                  <div className="form-group">
                    <label className="form-label" htmlFor="hallNumber">Select Room / Hall</label>
                    <select name="hallNumber" id="hallNumber" className="form-input form-select" value={formData.hallNumber} onChange={(e) => setFormData({ ...formData, hallNumber: e.target.value })}>
                      <option value="">-- Choose Hall --</option>
                      {suggestedHalls.map(hall => (
                        <option key={hall.number} value={hall.number}>
                          {hall.number} (Capacity: {hall.capacity} seats, Floor: {hall.floor})
                        </option>
                      ))}
                    </select>
                  </div>

                  {suggestedHalls.length === 0 ? (
                    <div style={{
                      backgroundColor: 'rgba(239, 68, 68, 0.05)',
                      border: '1px solid rgba(239, 68, 68, 0.15)',
                      padding: '1rem',
                      borderRadius: '8px',
                      fontSize: '0.8125rem',
                      color: '#f87171'
                    }}>
                      No halls are currently available at this date and time that accommodate the capacity requirements.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: '0.75rem', color: 'hsl(var(--text-secondary))' }}>
                      <Info size={14} style={{ color: 'hsl(var(--accent-cyan))' }} />
                      <span>Halls sorted by capacity ascending (Best-Fit allocation).</span>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 4: INVIGILATOR */}
              {wizardStep === 4 && (
                <div>
                  <h3 style={{ fontSize: '0.9375rem', marginBottom: '1rem' }}>Step 4: Select Invigilating Faculty</h3>
                  
                  <div className="form-group">
                    <label className="form-label" htmlFor="invigilatorId">Select Faculty</label>
                    <select name="invigilatorId" id="invigilatorId" className="form-input form-select" value={formData.invigilatorId} onChange={(e) => setFormData({ ...formData, invigilatorId: e.target.value })}>
                      <option value="">-- Auto-Assign Invigilator (Least Workload) --</option>
                      {suggestedFaculty.map(fac => (
                        <option key={fac.id} value={fac.id}>
                          {fac.name} (Workload: {fac.workload} exams, Dept: {fac.department})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{
                    backgroundColor: 'rgba(6, 182, 212, 0.03)',
                    border: '1px solid rgba(6, 182, 212, 0.15)',
                    padding: '1rem',
                    borderRadius: '8px',
                    fontSize: '0.8125rem',
                    color: 'hsl(var(--accent-cyan))'
                  }}>
                    Auto-assignment will automatically select the instructor with the minimum workload who works on this day of the week and is not invigilating elsewhere.
                  </div>
                </div>
              )}

              {/* STEP 5: CONFLICT DIAGNOSTICS & SAVE */}
              {wizardStep === 5 && conflictResult && (
                <div>
                  <h3 style={{ fontSize: '0.9375rem', marginBottom: '1rem' }}>Step 5: Scheduling Conflict Review</h3>
                  
                  {conflictResult.hasConflict ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.75rem',
                        backgroundColor: 'rgba(239, 68, 68, 0.05)',
                        border: '1px solid rgba(239, 68, 68, 0.2)',
                        padding: '1rem',
                        borderRadius: '8px',
                        color: '#f87171',
                        fontSize: '0.8125rem'
                      }}>
                        <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <div>
                          <strong>Scheduler Clash Alert:</strong>
                          <ul style={{ paddingLeft: '1.25rem', marginTop: '0.25rem', listStyleType: 'disc' }}>
                            {conflictResult.messages.map((msg, idx) => (
                              <li key={idx} style={{ marginBottom: '0.25rem' }}>{msg}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {conflictResult.suggestions.length > 0 && (
                        <div style={{
                          backgroundColor: 'rgba(34, 197, 94, 0.05)',
                          border: '1px solid rgba(34, 197, 94, 0.2)',
                          padding: '1rem',
                          borderRadius: '8px',
                          color: '#4ade80',
                          fontSize: '0.8125rem'
                        }}>
                          <strong>Recommendations:</strong>
                          <ul style={{ paddingLeft: '1.25rem', marginTop: '0.25rem', listStyleType: 'circle' }}>
                            {conflictResult.suggestions.map((sug, idx) => (
                              <li key={idx} style={{ marginBottom: '0.25rem' }}>{sug}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div style={{ marginTop: '0.5rem' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
                          <input 
                            type="checkbox" 
                            checked={forceSave}
                            onChange={(e) => setForceSave(e.target.checked)}
                            style={{ width: '16px', height: '16px', accentColor: 'hsl(var(--accent-cyan))' }}
                          />
                          <strong style={{ color: 'hsl(var(--text-primary))' }}>Force schedule this exam anyway (Acknowledge conflicts)</strong>
                        </label>
                      </div>
                    </div>
                  ) : (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      backgroundColor: 'rgba(34, 197, 94, 0.05)',
                      border: '1px solid rgba(34, 197, 94, 0.2)',
                      padding: '1.25rem',
                      borderRadius: '8px',
                      color: '#4ade80',
                      fontSize: '0.875rem'
                    }}>
                      <CheckCircle2 size={24} style={{ flexShrink: 0 }} />
                      <div>
                        <strong>No Scheduling Conflicts Detected!</strong>
                        <p style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', marginTop: '0.125rem' }}>
                          All checks passed: halls, batch timetables, and invigilator availability are clear.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="glass-card" style={{ marginTop: '1.5rem', fontSize: '0.8125rem' }}>
                    <h4 style={{ marginBottom: '0.5rem', color: 'hsl(var(--text-secondary))' }}>Exam Allocation Summary</h4>
                    <p style={{ marginBottom: '0.25rem' }}>Subject Code: <strong>{formData.subjectCode}</strong></p>
                    <p style={{ marginBottom: '0.25rem' }}>Schedule: <strong>{formData.date} at {formData.time}</strong> ({formData.durationMins} mins)</p>
                    <p style={{ marginBottom: '0.25rem' }}>Hall Assignment: <strong>Room {formData.hallNumber}</strong></p>
                    <p>Invigilator ID: <strong>{formData.invigilatorId || 'Auto-assigning least busy'}</strong></p>
                  </div>
                </div>
              )}

            </div>

            <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
              {wizardStep > 1 ? (
                <button type="button" className="btn btn-secondary" onClick={() => setWizardStep(prev => prev - 1)}>
                  <ChevronLeft size={16} />
                  <span>Back</span>
                </button>
              ) : (
                <div /> // placeholder
              )}

              {wizardStep < 5 ? (
                <button type="button" className="btn btn-primary" onClick={handleNextStep}>
                  <span>Next</span>
                  <ChevronRight size={16} />
                </button>
              ) : (
                <button 
                  type="button" 
                  className="btn btn-primary" 
                  disabled={submitting || (conflictResult?.hasConflict && !forceSave)}
                  onClick={handleWizardSubmit}
                >
                  {submitting ? 'Scheduling...' : 'Save Exam Schedule'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

    </AdminLayout>
  );
}
