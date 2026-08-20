import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import {
  User,
  Calendar,
  Clock,
  MapPin,
  BookOpen,
  LogOut,
  Key,
  ChevronDown,
  GraduationCap,
  Timer,
  Armchair,
  Building2,
  CheckCircle2,
  AlertTriangle,
  X,
  Sun,
  Moon
} from 'lucide-react';

/* ── tiny countdown hook ─────────────────────────────────────── */
function useCountdown(targetDateStr, targetTimeStr) {
  const [remaining, setRemaining] = useState(null);

  useEffect(() => {
    if (!targetDateStr || !targetTimeStr) return;

    // DD-MM-YYYY → Date
    const [dd, mm, yyyy] = targetDateStr.split('-').map(Number);
    const [hh, mi] = targetTimeStr.split(':').map(Number);
    const target = new Date(yyyy, mm - 1, dd, hh, mi, 0, 0);

    function tick() {
      const now = new Date();
      const diff = target - now;
      if (diff <= 0) { setRemaining({ days: 0, hours: 0, minutes: 0, seconds: 0, past: true }); return; }
      setRemaining({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000),
        past: false
      });
    }
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [targetDateStr, targetTimeStr]);

  return remaining;
}

/* ── Countdown pill ──────────────────────────────────────────── */
function CountdownPill({ date, time }) {
  const cd = useCountdown(date, time);
  if (!cd) return null;
  if (cd.past) return <span style={{ color: '#f87171', fontSize: '0.75rem', fontWeight: 600 }}>Exam Started / Passed</span>;
  return (
    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.8125rem', color: 'hsl(var(--accent-cyan))', fontWeight: 600 }}>
      {cd.days > 0 && `${cd.days}d `}{String(cd.hours).padStart(2, '0')}:{String(cd.minutes).padStart(2, '0')}:{String(cd.seconds).padStart(2, '0')}
    </span>
  );
}

/* ── Visual seat grid ────────────────────────────────────────── */
function HallSeatGrid({ hallNumber, mySeatNumber, capacity }) {
  if (!capacity || capacity <= 0) return null;
  const cols = Math.min(10, capacity);
  const seats = [];
  for (let i = 1; i <= capacity; i++) {
    const seatLabel = `${hallNumber}-S${String(i).padStart(2, '0')}`;
    const isMine = seatLabel === mySeatNumber;
    seats.push(
      <div
        key={i}
        title={seatLabel}
        style={{
          width: '28px',
          height: '28px',
          borderRadius: '4px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '0.625rem',
          fontWeight: isMine ? 700 : 400,
          color: isMine ? '#0f172a' : 'hsl(var(--text-muted))',
          background: isMine
            ? 'linear-gradient(135deg, hsl(var(--accent-cyan)), hsl(var(--accent-purple)))'
            : 'rgba(255,255,255,0.03)',
          border: isMine ? 'none' : '1px solid hsl(var(--border-color))',
          cursor: 'default',
          transition: 'transform 0.15s',
          transform: isMine ? 'scale(1.2)' : 'scale(1)',
          boxShadow: isMine ? '0 0 12px rgba(6,182,212,0.4)' : 'none'
        }}
      >
        {i}
      </div>
    );
  }
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 28px)`, gap: '4px', justifyContent: 'center' }}>
      {seats}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   STUDENT DASHBOARD COMPONENT
   ════════════════════════════════════════════════════════════════ */
export default function StudentDashboard() {
  const { user, logout, apiRequest } = useAuth();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedExam, setExpandedExam] = useState(null);
  const [hallCapacities, setHallCapacities] = useState({});

  // Password change state
  const [showPwModal, setShowPwModal] = useState(false);
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });
  const [pwSubmitting, setPwSubmitting] = useState(false);

  const studentDetails = user?.studentDetails;
  const studentId = user?.studentId || studentDetails?.id;

  useEffect(() => {
    if (studentId) loadExams();
  }, [studentId]);

  const loadExams = async () => {
    setLoading(true);
    try {
      const res = await apiRequest(`/api/seats/student/${studentId}`);
      const data = await res.json();
      setExams(data);

      // Pre-fetch hall capacities for seat-map rendering
      const uniqueHalls = [...new Set(data.map(e => e.hall_number))];
      const caps = {};
      for (const h of uniqueHalls) {
        try {
          const hRes = await apiRequest(`/api/halls`);
          const halls = await hRes.json();
          const found = halls.find(hall => hall.number === h);
          if (found) caps[h] = found.capacity;
        } catch { /* ignore */ }
      }
      setHallCapacities(caps);
    } catch (err) {
      console.error('Error loading student exams:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePwChange = async (e) => {
    e.preventDefault();
    setPwMsg({ type: '', text: '' });
    if (newPw !== confirmPw) { setPwMsg({ type: 'error', text: 'Passwords do not match.' }); return; }
    if (newPw.length < 6) { setPwMsg({ type: 'error', text: 'Password must be at least 6 characters.' }); return; }

    setPwSubmitting(true);
    try {
      const res = await apiRequest('/api/auth/change-password', { method: 'POST', body: JSON.stringify({ oldPassword: oldPw, newPassword: newPw }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update password.');
      setPwMsg({ type: 'success', text: data.message });
      setOldPw(''); setNewPw(''); setConfirmPw('');
    } catch (err) {
      setPwMsg({ type: 'error', text: err.message });
    } finally {
      setPwSubmitting(false);
    }
  };

  // Greeting helper
  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', color: 'hsl(var(--text-primary))' }}>

      {/* ── Top Navigation Bar ───────────────────────────────────── */}
      <header style={{
        background: 'var(--bg-secondary)',
        borderBottom: '1px solid hsl(var(--border-color))',
        padding: '0 2rem',
        height: '64px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backdropFilter: 'blur(12px)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <GraduationCap size={24} style={{ color: 'hsl(var(--accent-cyan))' }} />
          <span style={{ fontWeight: 700, fontSize: '1.125rem', letterSpacing: '-0.02em' }}>ExamMaster <span style={{ color: 'hsl(var(--accent-purple))' }}>Pro</span></span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <button onClick={() => setShowPwModal(true)} className="btn btn-secondary" style={{ fontSize: '0.75rem', padding: '0.4rem 0.75rem' }}>
            <Key size={14} /> <span>Password</span>
          </button>
          <button onClick={logout} className="btn btn-secondary btn-ghost" style={{ fontSize: '0.75rem', padding: '0.4rem 0.75rem', color: '#ef4444' }}>
            <LogOut size={14} /> <span>Logout</span>
          </button>
        </div>
      </header>

      {/* ── Main Content ─────────────────────────────────────────── */}
      <main style={{ maxWidth: '960px', margin: '0 auto', padding: '2rem 1.5rem 4rem' }}>

        {/* Greeting */}
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.25rem' }}>
          {getGreeting()}, <span style={{ color: 'hsl(var(--accent-cyan))' }}>{studentDetails?.name || 'Student'}</span>
        </h1>
        <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.875rem', marginBottom: '2rem' }}>
          Welcome to your exam scheduling portal.
        </p>

        {/* ── Profile Card ─────────────────────────────────────── */}
        <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '1.25rem' }}>
            <User size={18} style={{ color: 'hsl(var(--accent-cyan))' }} />
            <h2 style={{ fontSize: '1rem', fontWeight: 600, color: 'hsl(var(--text-secondary))' }}>Student Profile</h2>
          </div>

          {studentDetails ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
              {[
                ['Roll Number', studentDetails.roll_number],
                ['Name', studentDetails.name],
                ['Department', studentDetails.department],
                ['Semester', studentDetails.semester],
                ['Section', studentDetails.section],
                ['Email', studentDetails.email],
                ['Phone', studentDetails.phone],
              ].map(([label, value]) => (
                <div key={label}>
                  <div style={{ fontSize: '0.6875rem', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>{label}</div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: 500 }}>{value || '—'}</div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.875rem' }}>Profile data unavailable.</p>
          )}
        </div>

        {/* ── Upcoming Exams ─────────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '1rem' }}>
          <Calendar size={18} style={{ color: 'hsl(var(--accent-purple))' }} />
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Upcoming Exams</h2>
          {!loading && <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', marginLeft: 'auto' }}>{exams.length} exam(s)</span>}
        </div>

        {loading ? (
          <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'hsl(var(--text-muted))' }}>Loading schedule…</div>
        ) : exams.length === 0 ? (
          <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'hsl(var(--text-muted))' }}>
            <BookOpen size={40} style={{ marginBottom: '0.75rem', opacity: 0.5 }} />
            <p>No upcoming exams scheduled for you.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {exams.map((exam) => {
              const isExpanded = expandedExam === exam.exam_id;
              const cap = hallCapacities[exam.hall_number] || 0;
              return (
                <div key={exam.exam_id} className="glass-panel" style={{ padding: 0, overflow: 'hidden', transition: 'all 0.2s' }}>
                  {/* Card header – clickable */}
                  <button
                    onClick={() => setExpandedExam(isExpanded ? null : exam.exam_id)}
                    style={{
                      all: 'unset',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1rem',
                      width: '100%',
                      padding: '1.25rem 1.5rem',
                      boxSizing: 'border-box',
                      flexWrap: 'wrap'
                    }}
                  >
                    {/* Subject */}
                    <div style={{ flex: '1 1 200px' }}>
                      <div style={{ fontSize: '1rem', fontWeight: 600 }}>{exam.subject_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>{exam.subject_code}</div>
                    </div>

                    {/* Date & Time */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8125rem', color: 'hsl(var(--text-secondary))' }}>
                      <Calendar size={14} /> {exam.date}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8125rem', color: 'hsl(var(--text-secondary))' }}>
                      <Clock size={14} /> {exam.time}
                    </div>

                    {/* Seat */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--accent-cyan))' }}>
                      <Armchair size={14} /> {exam.seat_number}
                    </div>

                    {/* Countdown */}
                    <div style={{ minWidth: '110px', textAlign: 'right' }}>
                      <CountdownPill date={exam.date} time={exam.time} />
                    </div>

                    {/* Chevron */}
                    <ChevronDown size={16} style={{ transition: 'transform 0.2s', transform: isExpanded ? 'rotate(180deg)' : 'rotate(0)', color: 'hsl(var(--text-muted))' }} />
                  </button>

                  {/* Expanded details: hall map */}
                  {isExpanded && (
                    <div style={{ borderTop: '1px solid hsl(var(--border-color))', padding: '1.25rem 1.5rem', background: 'rgba(0,0,0,0.15)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                        <Building2 size={16} style={{ color: 'hsl(var(--accent-purple))' }} />
                        <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'hsl(var(--text-secondary))' }}>
                          Hall {exam.hall_number} – Seat Map
                        </span>
                        {cap > 0 && <span style={{ fontSize: '0.6875rem', color: 'hsl(var(--text-muted))' }}>({cap} seats)</span>}
                      </div>

                      {cap > 0 ? (
                        <>
                          <HallSeatGrid hallNumber={exam.hall_number} mySeatNumber={exam.seat_number} capacity={cap} />
                          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.75rem', fontSize: '0.6875rem', color: 'hsl(var(--text-muted))', justifyContent: 'center' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <span style={{ width: 10, height: 10, borderRadius: 2, background: 'linear-gradient(135deg, hsl(var(--accent-cyan)), hsl(var(--accent-purple)))', display: 'inline-block' }} /> Your Seat
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <span style={{ width: 10, height: 10, borderRadius: 2, background: 'rgba(255,255,255,0.03)', border: '1px solid hsl(var(--border-color))', display: 'inline-block' }} /> Other
                            </span>
                          </div>
                        </>
                      ) : (
                        <p style={{ fontSize: '0.8125rem', color: 'hsl(var(--text-muted))' }}>Hall capacity data not available.</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* ── Change Password Modal ────────────────────────────── */}
      {showPwModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.125rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Key size={18} style={{ color: 'hsl(var(--accent-cyan))' }} />
                Change Password
              </h2>
              <button className="btn btn-secondary btn-ghost" onClick={() => { setShowPwModal(false); setPwMsg({ type: '', text: '' }); }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handlePwChange}>
              <div className="modal-body">
                {pwMsg.text && (
                  <div style={{
                    padding: '0.5rem 0.75rem',
                    borderRadius: '6px',
                    fontSize: '0.8125rem',
                    marginBottom: '1rem',
                    background: pwMsg.type === 'error' ? 'rgba(239,68,68,0.08)' : 'rgba(34,197,94,0.08)',
                    color: pwMsg.type === 'error' ? '#f87171' : '#4ade80',
                    display: 'flex', alignItems: 'center', gap: '0.4rem'
                  }}>
                    {pwMsg.type === 'error' ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}
                    {pwMsg.text}
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Current Password</label>
                  <input type="password" className="form-input" required value={oldPw} onChange={e => setOldPw(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input type="password" className="form-input" required value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="Min 6 characters" />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm New Password</label>
                  <input type="password" className="form-input" required value={confirmPw} onChange={e => setConfirmPw(e.target.value)} />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowPwModal(false); setPwMsg({ type: '', text: '' }); }}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={pwSubmitting}>
                  {pwSubmitting ? 'Updating…' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
