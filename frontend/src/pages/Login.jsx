import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { CalendarDays, Mail, Lock, Shield, User, AlertCircle } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('admin'); // 'admin' or 'student'
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }
    setError('');
    setSubmitting(true);

    const result = await login(email, password, role);
    setSubmitting(false);

    if (!result.success) {
      setError(result.error || 'Authentication failed. Please check credentials.');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem 1rem',
      background: 'radial-gradient(ellipse at top, hsl(223, 47%, 12%), hsl(var(--bg-primary)))',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background visual circles */}
      <div style={{
        position: 'absolute',
        top: '-10%',
        left: '-10%',
        width: '50vw',
        height: '50vw',
        borderRadius: '50%',
        background: 'radial-gradient(circle, hsla(188, 86%, 53%, 0.05) 0%, transparent 70%)',
        pointerEvents: 'none'
      }}></div>
      <div style={{
        position: 'absolute',
        bottom: '-10%',
        right: '-10%',
        width: '50vw',
        height: '50vw',
        borderRadius: '50%',
        background: 'radial-gradient(circle, hsla(239, 84%, 67%, 0.04) 0%, transparent 70%)',
        pointerEvents: 'none'
      }}></div>

      <div className="glass-panel" style={{
        width: '100%',
        maxWidth: '440px',
        padding: '2.5rem',
        border: '1px solid rgba(255, 255, 255, 0.06)'
      }}>
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{
            display: 'inline-flex',
            background: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)',
            padding: '0.75rem',
            borderRadius: '12px',
            color: '#0f172a',
            marginBottom: '1rem',
            boxShadow: '0 8px 24px -6px rgba(6, 182, 212, 0.4)'
          }}>
            <CalendarDays size={32} />
          </div>
          <h1 style={{ fontSize: '1.75rem', fontFamily: 'var(--font-display)', fontWeight: 800 }}>ExamMaster Pro</h1>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            University Examination Scheduling System
          </p>
        </div>

        {/* Tab Role Switcher */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          background: 'rgba(0, 0, 0, 0.2)',
          padding: '0.25rem',
          borderRadius: '10px',
          marginBottom: '1.75rem',
          border: '1px solid hsl(var(--border-color))'
        }}>
          <button
            type="button"
            className="btn"
            style={{
              padding: '0.5rem',
              borderRadius: '8px',
              fontSize: '0.875rem',
              background: role === 'admin' ? 'rgba(255,255,255,0.06)' : 'transparent',
              color: role === 'admin' ? 'hsl(var(--text-primary))' : 'hsl(var(--text-secondary))',
              border: 'none',
              boxShadow: 'none'
            }}
            onClick={() => { setRole('admin'); setError(''); }}
          >
            <Shield size={16} style={{ marginRight: '0.375rem' }} />
            Admin
          </button>
          <button
            type="button"
            className="btn"
            style={{
              padding: '0.5rem',
              borderRadius: '8px',
              fontSize: '0.875rem',
              background: role === 'student' ? 'rgba(255,255,255,0.06)' : 'transparent',
              color: role === 'student' ? 'hsl(var(--text-primary))' : 'hsl(var(--text-secondary))',
              border: 'none',
              boxShadow: 'none'
            }}
            onClick={() => { setRole('student'); setError(''); }}
          >
            <User size={16} style={{ marginRight: '0.375rem' }} />
            Student
          </button>
        </div>

        {error && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            color: '#f87171',
            fontSize: '0.8125rem',
            marginBottom: '1.25rem'
          }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="email-input">
              {role === 'admin' ? 'Username or Email' : 'Student Email'}
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{
                position: 'absolute',
                left: '1rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'hsl(var(--text-muted))'
              }} />
              <input
                id="email-input"
                type="text"
                className="form-input"
                style={{ paddingLeft: '2.75rem' }}
                placeholder={role === 'admin' ? 'e.g. admin' : 'e.g. student@university.edu'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <label className="form-label" htmlFor="password-input">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{
                position: 'absolute',
                left: '1rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'hsl(var(--text-muted))'
              }} />
              <input
                id="password-input"
                type="password"
                className="form-input"
                style={{ paddingLeft: '2.75rem' }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.875rem' }}
            disabled={submitting}
          >
            {submitting ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        {role === 'student' && (
          <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>
              First-time login? Use your <strong>Roll Number</strong> as password.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
