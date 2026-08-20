import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import AdminLayout from '../../components/AdminLayout.jsx';
import { 
  FileText,
  Download,
  Printer,
  Calendar,
  Users,
  GraduationCap,
  Building2,
  BookOpen
} from 'lucide-react';

export default function Reports() {
  const { apiRequest } = useAuth();
  const [reportType, setReportType] = useState(''); // 'students', 'faculty', 'halls', 'schedule'
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Timetable parameters
  const [schedDate, setSchedDate] = useState('');
  const [schedDept, setSchedDept] = useState('');
  const [schedSem, setSchedSem] = useState('');

  const departments = ['Computer Science', 'Physics', 'Chemistry', 'Mathematics', 'Electrical Eng', 'Mechanical Eng'];
  const semesters = ['1', '2', '3', '4', '5', '6', '7', '8'];

  const fetchReport = async (type) => {
    setReportType(type);
    setLoading(true);
    setReportData(null);
    try {
      let url = `/api/reports/${type}`;
      if (type === 'schedule') {
        const queryParams = [];
        if (schedDate) queryParams.push(`date=${schedDate}`);
        if (schedDept) queryParams.push(`department=${schedDept}`);
        if (schedSem) queryParams.push(`semester=${schedSem}`);
        if (queryParams.length > 0) {
          url += `?${queryParams.join('&')}`;
        }
      }

      const res = await apiRequest(url);
      const data = await res.json();
      setReportData(data);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching report:', err);
      setLoading(false);
    }
  };

  const handleDownloadCSV = () => {
    if (!reportType) return;
    let url = `/api/reports/${reportType}?format=csv`;
    if (reportType === 'schedule') {
      if (schedDate) url += `&date=${schedDate}`;
      if (schedDept) url += `&department=${schedDept}`;
      if (schedSem) url += `&semester=${schedSem}`;
    }

    // Trigger file download via browser iframe / link
    const token = localStorage.getItem('token');
    fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(res => res.blob())
      .then(blob => {
        const fileUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = fileUrl;
        a.download = `${reportType}_report_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      })
      .catch(err => console.error('Error exporting report:', err));
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <AdminLayout breadcrumbs={['Home', 'Reports center']}>
      
      {/* Report Switcher Widget */}
      <div className="grid-cols-4" style={{ marginBottom: '2rem' }}>
        <div 
          onClick={() => fetchReport('students')} 
          className="glass-panel stat-widget" 
          style={{ cursor: 'pointer', border: reportType === 'students' ? '1px solid hsl(var(--accent-cyan))' : '1px solid rgba(255,255,255,0.05)' }}
        >
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Student Roster</h3>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))' }}>Roster by Batch / Dept</span>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
            <Users size={18} />
          </div>
        </div>

        <div 
          onClick={() => fetchReport('faculty')} 
          className="glass-panel stat-widget" 
          style={{ cursor: 'pointer', border: reportType === 'faculty' ? '1px solid hsl(var(--accent-cyan))' : '1px solid rgba(255,255,255,0.05)' }}
        >
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Faculty Directory</h3>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))' }}>Workloads and schedules</span>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'rgba(168, 85, 247, 0.1)', color: '#a855f7' }}>
            <GraduationCap size={18} />
          </div>
        </div>

        <div 
          onClick={() => fetchReport('halls')} 
          className="glass-panel stat-widget" 
          style={{ cursor: 'pointer', border: reportType === 'halls' ? '1px solid hsl(var(--accent-cyan))' : '1px solid rgba(255,255,255,0.05)' }}
        >
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Hall Occupancy</h3>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))' }}>Capacity and occupancy rates</span>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4' }}>
            <Building2 size={18} />
          </div>
        </div>

        <div 
          onClick={() => { setReportType('schedule'); setReportData(null); }} 
          className="glass-panel stat-widget" 
          style={{ cursor: 'pointer', border: reportType === 'schedule' ? '1px solid hsl(var(--accent-cyan))' : '1px solid rgba(255,255,255,0.05)' }}
        >
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Exam Timetables</h3>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))' }}>Daily and batch timetables</span>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' }}>
            <Calendar size={18} />
          </div>
        </div>
      </div>

      {/* Timetable Configuration Panel (only visible for Timetable Report) */}
      {reportType === 'schedule' && !reportData && (
        <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '0.9375rem', marginBottom: '1rem' }}>Generate Timetable Parameters</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Filter by Date (DD-MM-YYYY)</label>
              <input type="text" className="form-input" placeholder="e.g. 24-07-2026" value={schedDate} onChange={(e) => setSchedDate(e.target.value)} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Filter by Department</label>
              <select className="form-input form-select" value={schedDept} onChange={(e) => setSchedDept(e.target.value)}>
                <option value="">-- All Departments --</option>
                {departments.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Filter by Semester</label>
              <select className="form-input form-select" value={schedSem} onChange={(e) => setSchedSem(e.target.value)}>
                <option value="">-- All Semesters --</option>
                {semesters.map(s => <option key={s} value={s}>Semester {s}</option>)}
              </select>
            </div>
          </div>
          <button onClick={() => fetchReport('schedule')} className="btn btn-primary">
            <FileText size={16} />
            <span>Generate Timetable</span>
          </button>
        </div>
      )}

      {/* Actions toolbar */}
      {reportData && (
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginBottom: '1.5rem' }}>
          <button onClick={handlePrint} className="btn btn-secondary">
            <Printer size={16} />
            <span>Print Report</span>
          </button>
          <button onClick={handleDownloadCSV} className="btn btn-primary">
            <Download size={16} />
            <span>Export CSV</span>
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && <div style={{ textAlign: 'center', padding: '3rem' }}>Compiling report records...</div>}

      {/* Dynamic Report Display Renders */}
      {reportData && (
        <div className="glass-panel" id="printable-report-area" style={{ padding: '2.5rem', backgroundColor: 'hsl(var(--bg-secondary))' }}>
          
          {/* Institutional Report Header */}
          <div style={{ textAlign: 'center', borderBottom: '2px solid hsl(var(--border-color))', paddingBottom: '1.5rem', marginBottom: '2rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontFamily: 'var(--font-display)', fontWeight: 800 }}>UNIVERSITY EXAMINATION OFFICE</h2>
            <h3 style={{ fontSize: '1rem', color: 'hsl(var(--accent-cyan))', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '0.25rem' }}>
              Official Administrative Report
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', display: 'block', marginTop: '0.5rem' }}>
              Generated on: {new Date().toLocaleString()}
            </span>
          </div>

          {/* 1. STUDENT REPORT VIEW */}
          {reportType === 'students' && (
            <div>
              <h3 style={{ fontSize: '1.125rem', marginBottom: '1rem' }}>Roster of Enrolled Students</h3>
              <div className="table-container" style={{ border: 'none', margin: 0 }}>
                <table className="custom-table" style={{ fontSize: '0.8125rem' }}>
                  <thead>
                    <tr>
                      <th style={{ padding: '0.5rem' }}>ID</th>
                      <th style={{ padding: '0.5rem' }}>Roll Number</th>
                      <th style={{ padding: '0.5rem' }}>Name</th>
                      <th style={{ padding: '0.5rem' }}>Department</th>
                      <th style={{ padding: '0.5rem' }}>Semester</th>
                      <th style={{ padding: '0.5rem' }}>Section</th>
                      <th style={{ padding: '0.5rem' }}>Email</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.students.map(s => (
                      <tr key={s.id}>
                        <td style={{ padding: '0.5rem' }}><strong>{s.id}</strong></td>
                        <td style={{ padding: '0.5rem' }}>{s.roll_number}</td>
                        <td style={{ padding: '0.5rem' }}>{s.name}</td>
                        <td style={{ padding: '0.5rem' }}>{s.department}</td>
                        <td style={{ padding: '0.5rem' }}>Sem {s.semester}</td>
                        <td style={{ padding: '0.5rem' }}>{s.section}</td>
                        <td style={{ padding: '0.5rem' }}>{s.email}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <h4 style={{ fontSize: '0.875rem', marginTop: '1.5rem', color: 'hsl(var(--text-secondary))', borderBottom: '1px solid hsl(var(--border-color))', paddingBottom: '0.5rem' }}>
                Summary of Roster Metrics
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginTop: '1rem' }}>
                {reportData.summary.map(sum => (
                  <div key={sum.department} className="glass-card" style={{ padding: '1rem' }}>
                    <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', display: 'block' }}>{sum.department}</span>
                    <strong style={{ fontSize: '1.25rem' }}>{sum.count} Students</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. FACULTY REPORT VIEW */}
          {reportType === 'faculty' && (
            <div>
              <h3 style={{ fontSize: '1.125rem', marginBottom: '1rem' }}>Faculty Invigilation workload Directory</h3>
              <div className="table-container" style={{ border: 'none', margin: 0 }}>
                <table className="custom-table" style={{ fontSize: '0.8125rem' }}>
                  <thead>
                    <tr>
                      <th style={{ padding: '0.5rem' }}>ID</th>
                      <th style={{ padding: '0.5rem' }}>Name</th>
                      <th style={{ padding: '0.5rem' }}>Department</th>
                      <th style={{ padding: '0.5rem' }}>Designation</th>
                      <th style={{ padding: '0.5rem' }}>Workdays</th>
                      <th style={{ padding: '0.5rem', textAlign: 'right' }}>Workload</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.map(fac => (
                      <tr key={fac.id}>
                        <td style={{ padding: '0.5rem' }}><strong>{fac.id}</strong></td>
                        <td style={{ padding: '0.5rem' }}>{fac.name}</td>
                        <td style={{ padding: '0.5rem' }}>{fac.department}</td>
                        <td style={{ padding: '0.5rem' }}>{fac.designation}</td>
                        <td style={{ padding: '0.5rem' }}>{fac.available_days}</td>
                        <td style={{ padding: '0.5rem', textAlign: 'right' }}>
                          <strong>{fac.workload} assigned exams</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. HALL REPORT VIEW */}
          {reportType === 'halls' && (
            <div>
              <h3 style={{ fontSize: '1.125rem', marginBottom: '1rem' }}>Exam Hall Utilization and Allocations</h3>
              <div className="table-container" style={{ border: 'none', margin: 0 }}>
                <table className="custom-table" style={{ fontSize: '0.8125rem' }}>
                  <thead>
                    <tr>
                      <th style={{ padding: '0.5rem' }}>Room / Hall</th>
                      <th style={{ padding: '0.5rem' }}>Capacity</th>
                      <th style={{ padding: '0.5rem' }}>Floor</th>
                      <th style={{ padding: '0.5rem' }}>Exams Held</th>
                      <th style={{ padding: '0.5rem' }}>Avg Seating Density</th>
                      <th style={{ padding: '0.5rem', textAlign: 'right' }}>Utilization Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.map(h => (
                      <tr key={h.number}>
                        <td style={{ padding: '0.5rem' }}><strong>{h.number}</strong></td>
                        <td style={{ padding: '0.5rem' }}>{h.capacity} seats</td>
                        <td style={{ padding: '0.5rem' }}>Floor {h.floor}</td>
                        <td style={{ padding: '0.5rem' }}>{h.examsHeld}</td>
                        <td style={{ padding: '0.5rem' }}>{h.avgStudents} students</td>
                        <td style={{ padding: '0.5rem', textAlign: 'right', fontWeight: 600, color: h.utilization > 85 ? '#ef4444' : h.utilization > 60 ? '#fbbf24' : '#4ade80' }}>
                          {h.utilization}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. SCHEDULE TIMETABLE REPORT VIEW */}
          {reportType === 'schedule' && (
            <div>
              <h3 style={{ fontSize: '1.125rem', marginBottom: '1rem' }}>Compiled Examination Schedules</h3>
              {reportData.length === 0 ? (
                <p style={{ textAlign: 'center', color: 'hsl(var(--text-muted))', padding: '2rem 0' }}>No exams found for these criteria.</p>
              ) : (
                <div className="table-container" style={{ border: 'none', margin: 0 }}>
                  <table className="custom-table" style={{ fontSize: '0.8125rem' }}>
                    <thead>
                      <tr>
                        <th style={{ padding: '0.5rem' }}>ID</th>
                        <th style={{ padding: '0.5rem' }}>Subject</th>
                        <th style={{ padding: '0.5rem' }}>Department / Sem</th>
                        <th style={{ padding: '0.5rem' }}>Date & Time</th>
                        <th style={{ padding: '0.5rem' }}>Hall</th>
                        <th style={{ padding: '0.5rem' }}>Invigilator</th>
                        <th style={{ padding: '0.5rem' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.map(ex => (
                        <tr key={ex.id}>
                          <td style={{ padding: '0.5rem' }}><strong>{ex.id}</strong></td>
                          <td style={{ padding: '0.5rem' }}>
                            <strong>{ex.subject_code}</strong>
                            <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>{ex.subject_name}</div>
                          </td>
                          <td style={{ padding: '0.5rem' }}>{ex.department} - Sem {ex.semester}</td>
                          <td style={{ padding: '0.5rem' }}>{ex.date} at {ex.time}</td>
                          <td style={{ padding: '0.5rem' }}>{ex.hall_number}</td>
                          <td style={{ padding: '0.5rem' }}>{ex.invigilator_name || 'Unassigned'}</td>
                          <td style={{ padding: '0.5rem' }}>{ex.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

        </div>
      )}

      {!reportType && (
        <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'hsl(var(--text-secondary))' }}>
          <FileText size={48} style={{ color: 'hsl(var(--text-muted))', marginBottom: '1rem' }} />
          <h3>Select a Report Category</h3>
          <p style={{ fontSize: '0.875rem', color: 'hsl(var(--text-muted))', marginTop: '0.25rem' }}>
            Click one of the card tabs above to generate real-time spreadsheets and printable PDF layout registries.
          </p>
        </div>
      )}

    </AdminLayout>
  );
}
