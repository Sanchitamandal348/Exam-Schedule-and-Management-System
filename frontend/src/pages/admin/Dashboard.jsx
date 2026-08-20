import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import AdminLayout from '../../components/AdminLayout.jsx';
import { 
  Users, 
  GraduationCap, 
  Building2, 
  CalendarDays, 
  ShieldAlert, 
  CheckCircle2, 
  XCircle,
  BellRing
} from 'lucide-react';

export default function Dashboard() {
  const { apiRequest } = useAuth();
  const [stats, setStats] = useState(null);
  const [quality, setQuality] = useState(null);
  const [upcomingExams, setUpcomingExams] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        // Fetch stats
        const statsRes = await apiRequest('/api/analytics/summary');
        const statsData = await statsRes.json();
        setStats(statsData);

        // Fetch schedule quality score
        const qualRes = await apiRequest('/api/analytics/quality-score');
        const qualData = await qualRes.json();
        setQuality(qualData);

        // Fetch upcoming exams
        const examsRes = await apiRequest('/api/exams');
        const examsData = await examsRes.json();
        // Filter and get top 5 upcoming
        const upcoming = examsData
          .filter(e => e.status === 'SCHEDULED')
          .slice(0, 5);
        setUpcomingExams(upcoming);

        // Fetch notifications
        const notifRes = await apiRequest('/api/notifications');
        const notifData = await notifRes.json();
        setNotifications(notifData.slice(0, 5));

        setLoading(false);
      } catch (err) {
        console.error('Error loading dashboard data:', err);
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [apiRequest]);

  const getQualityColor = (score) => {
    if (score >= 80) return 'hsl(var(--color-success))';
    if (score >= 50) return 'hsl(var(--color-warning))';
    return 'hsl(var(--color-error))';
  };

  const getQualityText = (score) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Poor';
  };

  if (loading) {
    return (
      <AdminLayout breadcrumbs={['Dashboard']}>
        <div style={{ textAlign: 'center', padding: '3rem' }}>Loading dashboard analytics...</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout breadcrumbs={['Dashboard']}>
      {/* 4 Cards Stats Grid */}
      <div className="grid-cols-4" style={{ marginBottom: '2rem' }}>
        <div className="glass-panel stat-widget">
          <div>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', textTransform: 'uppercase', fontWeight: 600 }}>Total Students</span>
            <div className="stat-value">{stats?.students}</div>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
            <Users size={22} />
          </div>
        </div>

        <div className="glass-panel stat-widget">
          <div>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', textTransform: 'uppercase', fontWeight: 600 }}>Total Faculty</span>
            <div className="stat-value">{stats?.faculty}</div>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'rgba(168, 85, 247, 0.1)', color: '#a855f7' }}>
            <GraduationCap size={22} />
          </div>
        </div>

        <div className="glass-panel stat-widget">
          <div>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', textTransform: 'uppercase', fontWeight: 600 }}>Total Halls</span>
            <div className="stat-value">{stats?.halls}</div>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4' }}>
            <Building2 size={22} />
          </div>
        </div>

        <div className="glass-panel stat-widget">
          <div>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', textTransform: 'uppercase', fontWeight: 600 }}>Scheduled Exams</span>
            <div className="stat-value">{stats?.exams?.scheduled}</div>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' }}>
            <CalendarDays size={22} />
          </div>
        </div>
      </div>

      {/* Row 2: Quality Score & Alerts */}
      <div className="grid-cols-3" style={{ marginBottom: '2rem' }}>
        {/* Quality Score widget */}
        <div className="glass-panel" style={{ padding: '1.75rem', gridColumn: 'span 1', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
          <h3 style={{ fontSize: '1rem', color: 'hsl(var(--text-secondary))', fontWeight: 600, alignSelf: 'flex-start', marginBottom: '1.5rem' }}>Schedule Quality</h3>
          
          <div style={{
            position: 'relative',
            width: '140px',
            height: '140px',
            borderRadius: '50%',
            border: `6px solid rgba(255, 255, 255, 0.03)`,
            borderTopColor: getQualityColor(quality?.score || 0),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            marginBottom: '1rem',
            boxShadow: `0 0 20px ${getQualityColor(quality?.score || 0)}15`
          }}>
            <span style={{ fontSize: '2.5rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: getQualityColor(quality?.score || 0) }}>
              {quality?.score}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', fontWeight: 500 }}>out of 100</span>
          </div>

          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: getQualityColor(quality?.score || 0) }}>
            {getQualityText(quality?.score || 0)} Rating
          </div>
          <p style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', marginTop: '0.5rem' }}>
            Calculated based on conflict checks across halls, faculty, and batches.
          </p>
        </div>

        {/* Conflict counts & Alerts */}
        <div className="glass-panel" style={{ padding: '1.75rem', gridColumn: 'span 2' }}>
          <h3 style={{ fontSize: '1rem', color: 'hsl(var(--text-secondary))', fontWeight: 600, marginBottom: '1.25rem' }}>Conflict Diagnostics</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.75rem', borderBottom: '1px solid hsl(var(--border-color))' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'hsl(var(--color-error))' }}></div>
                <span style={{ fontSize: '0.875rem' }}>Double-Booked Hall Conflicts</span>
              </div>
              <span className="badge badge-danger" style={{ minWidth: '40px', justifyContent: 'center' }}>{quality?.metrics?.hallConflicts}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.75rem', borderBottom: '1px solid hsl(var(--border-color))' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'hsl(var(--color-warning))' }}></div>
                <span style={{ fontSize: '0.875rem' }}>Double-Assigned Faculty Conflicts</span>
              </div>
              <span className="badge badge-warning" style={{ minWidth: '40px', justifyContent: 'center' }}>{quality?.metrics?.facultyConflicts}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.75rem', borderBottom: '1px solid hsl(var(--border-color))' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'hsl(var(--accent-purple))' }}></div>
                <span style={{ fontSize: '0.875rem' }}>Student Semester Clashes (Multiple exams at once)</span>
              </div>
              <span className="badge" style={{ backgroundColor: 'rgba(168, 85, 247, 0.1)', color: '#a855f7', border: '1px solid rgba(168, 85, 247, 0.2)', minWidth: '40px', justifyContent: 'center' }}>{quality?.metrics?.studentConflicts}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'hsl(var(--text-secondary))' }}></div>
                <span style={{ fontSize: '0.875rem' }}>Exams Scheduled without Invigilator</span>
              </div>
              <span className="badge badge-info" style={{ minWidth: '40px', justifyContent: 'center' }}>{quality?.metrics?.missingInvigilator}</span>
            </div>

            {(quality?.score || 0) < 80 && (
              <div style={{
                marginTop: '0.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                backgroundColor: 'rgba(245, 158, 11, 0.05)',
                border: '1px solid rgba(245, 158, 11, 0.15)',
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                fontSize: '0.75rem',
                color: '#fbbf24'
              }}>
                <ShieldAlert size={16} style={{ flexShrink: 0 }} />
                <span>Notice: Resolve hall overlaps and batch collisions via the scheduler to raise the quality score.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 3: Upcoming schedules & Notifications */}
      <div className="grid-cols-2">
        {/* Upcoming schedules table */}
        <div className="glass-panel" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1rem', color: 'hsl(var(--text-secondary))', fontWeight: 600 }}>Upcoming Exam Schedule</h3>
            <Link to="/admin/exams" style={{ fontSize: '0.8125rem', color: 'hsl(var(--accent-cyan))', textDecoration: 'none', fontWeight: 600 }}>View All</Link>
          </div>

          {upcomingExams.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'hsl(var(--text-muted))', padding: '2rem 0' }}>No exams scheduled.</div>
          ) : (
            <div className="table-container" style={{ margin: 0, border: 'none', borderRadius: '8px' }}>
              <table className="custom-table" style={{ fontSize: '0.8125rem' }}>
                <thead>
                  <tr>
                    <th style={{ padding: '0.75rem' }}>Subject</th>
                    <th style={{ padding: '0.75rem' }}>Date & Time</th>
                    <th style={{ padding: '0.75rem' }}>Hall</th>
                    <th style={{ padding: '0.75rem' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {upcomingExams.map((ex) => (
                    <tr key={ex.id}>
                      <td style={{ padding: '0.75rem' }}>
                        <div><strong>{ex.subject_code}</strong></div>
                        <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>{ex.subject_name}</div>
                      </td>
                      <td style={{ padding: '0.75rem' }}>{ex.date} | {ex.time}</td>
                      <td style={{ padding: '0.75rem' }}>{ex.hall_number}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <span className="badge badge-success" style={{ fontSize: '0.625rem' }}>Upcoming</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Notifications center widget */}
        <div className="glass-panel" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1rem', color: 'hsl(var(--text-secondary))', fontWeight: 600 }}>System Notifications</h3>
            <Link to="/admin/notifications" style={{ fontSize: '0.8125rem', color: 'hsl(var(--accent-cyan))', textDecoration: 'none', fontWeight: 600 }}>View All</Link>
          </div>

          {notifications.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'hsl(var(--text-muted))', padding: '2rem 0' }}>No notifications logs.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {notifications.map((notif) => (
                <div key={notif.id} style={{
                  display: 'flex',
                  gap: '0.75rem',
                  padding: '0.75rem 1rem',
                  backgroundColor: notif.is_read ? 'rgba(255, 255, 255, 0.01)' : 'rgba(6, 182, 212, 0.03)',
                  border: `1px solid ${notif.is_read ? 'hsl(var(--border-color))' : 'rgba(6, 182, 212, 0.15)'}`,
                  borderRadius: '8px'
                }}>
                  <div style={{
                    color: notif.is_read ? 'hsl(var(--text-muted))' : 'hsl(var(--accent-cyan))',
                    marginTop: '2px',
                    flexShrink: 0
                  }}>
                    <BellRing size={16} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '0.8125rem', color: hsl => notif.is_read ? 'hsl(var(--text-secondary))' : 'hsl(var(--text-primary))' }}>
                      {notif.message}
                    </p>
                    <span style={{ fontSize: '0.6875rem', color: 'hsl(var(--text-muted))' }}>
                      {new Date(notif.timestamp).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
