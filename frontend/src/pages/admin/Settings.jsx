import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import AdminLayout from '../../components/AdminLayout.jsx';
import { 
  Key, 
  Database, 
  RefreshCw, 
  Download, 
  Upload, 
  AlertTriangle,
  CheckCircle2,
  X
} from 'lucide-react';

export default function Settings() {
  const { apiRequest } = useAuth();
  
  // Password state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Notice overlays
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');
  
  const [dbSuccess, setDbSuccess] = useState('');
  const [dbError, setDbError] = useState('');

  // Confirmation Overlays
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [doubleConfirmText, setDoubleConfirmText] = useState('');
  
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);
  const [pendingBackupData, setPendingBackupData] = useState(null);

  const [submitting, setSubmitting] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPassError('');
    setPassSuccess('');

    if (newPassword !== confirmPassword) {
      setPassError('New passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/api/settings/change-admin-password', {
        method: 'POST',
        body: JSON.stringify({ oldPassword, newPassword })
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Error updating password.');

      setPassSuccess(data.message);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPassError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBackup = () => {
    setDbSuccess('');
    setDbError('');

    const token = localStorage.getItem('token');
    fetch('/api/settings/backup', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(res => {
        if (!res.ok) throw new Error('Backup request failed.');
        return res.blob();
      })
      .then(blob => {
        const fileUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = fileUrl;
        a.download = `examscheduler_db_backup_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setDbSuccess('Database backup file successfully compiled and downloaded.');
      })
      .catch(err => {
        setDbError(err.message);
      });
  };

  const handleRestoreFileSelect = (e) => {
    setDbSuccess('');
    setDbError('');
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const backupData = JSON.parse(event.target.result);
        // Basic schema structure validation
        if (!backupData.users || !backupData.students) {
          throw new Error('Invalid backup file schema.');
        }
        setPendingBackupData(backupData);
        setRestoreConfirmOpen(true);
      } catch (err) {
        setDbError('Malformed JSON backup file structure.');
      }
    };
    reader.readAsText(file);
    // Reset file input element
    e.target.value = '';
  };

  const handleRestoreConfirm = async () => {
    setRestoreConfirmOpen(false);
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/settings/restore', {
        method: 'POST',
        body: JSON.stringify({ backupData: pendingBackupData })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Restoration process failed.');

      setDbSuccess(data.message);
      setPendingBackupData(null);
    } catch (err) {
      setDbError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSystemReset = async () => {
    if (doubleConfirmText !== 'RESET SYSTEM') {
      alert('Confirmation text does not match.');
      return;
    }
    
    setResetConfirmOpen(false);
    setSubmitting(true);
    setDbSuccess('');
    setDbError('');

    try {
      const res = await apiRequest('/api/settings/reset', {
        method: 'POST'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Reset failed.');

      setDbSuccess(data.message);
      setDoubleConfirmText('');
    } catch (err) {
      setDbError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout breadcrumbs={['Home', 'Settings']}>
      
      {/* Database notices */}
      {dbSuccess && (
        <div style={{ backgroundColor: 'rgba(34, 197, 94, 0.05)', border: '1px solid rgba(34, 197, 94, 0.15)', color: '#4ade80', padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.8125rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <CheckCircle2 size={16} />
          <span>{dbSuccess}</span>
        </div>
      )}

      {dbError && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.15)', color: '#f87171', padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.8125rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertTriangle size={16} />
          <span>{dbError}</span>
        </div>
      )}

      <div className="grid-cols-2">
        {/* Panel 1: Password change */}
        <div className="glass-panel" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
            <Key size={18} style={{ color: 'hsl(var(--accent-cyan))' }} />
            <h3 style={{ fontSize: '1rem', color: 'hsl(var(--text-secondary))', fontWeight: 600 }}>Change Admin Password</h3>
          </div>

          <form onSubmit={handlePasswordChange}>
            {passError && <div style={{ color: '#f87171', fontSize: '0.8125rem', marginBottom: '1rem' }}>{passError}</div>}
            {passSuccess && <div style={{ color: '#4ade80', fontSize: '0.8125rem', marginBottom: '1rem' }}>{passSuccess}</div>}

            <div className="form-group">
              <label className="form-label" htmlFor="oldPassword">Current Password</label>
              <input type="password" id="oldPassword" required className="form-input" placeholder="••••••••" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="newPassword">New Password</label>
              <input type="password" id="newPassword" required className="form-input" placeholder="Min 6 characters" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>

            <div className="form-group" style={{ marginBottom: '2rem' }}>
              <label className="form-label" htmlFor="confirmPassword">Confirm New Password</label>
              <input type="password" id="confirmPassword" required className="form-input" placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>

        {/* Panel 2: Backup / Restore / Reset */}
        <div className="glass-panel" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Backup Database */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <Database size={18} style={{ color: 'hsl(var(--accent-cyan))' }} />
              <h3 style={{ fontSize: '1rem', color: 'hsl(var(--text-secondary))', fontWeight: 600 }}>System Database Backup</h3>
            </div>
            <p style={{ fontSize: '0.8125rem', color: 'hsl(var(--text-secondary))', marginBottom: '1rem' }}>
              Download a complete JSON database dump containing all student roster logs, faculty timetables, and schedules configuration.
            </p>
            <button onClick={handleBackup} className="btn btn-secondary">
              <Download size={16} />
              <span>Backup Database</span>
            </button>
          </div>

          <hr style={{ border: 'none', borderBottom: '1px solid hsl(var(--border-color))' }} />

          {/* Restore Database */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <Upload size={18} style={{ color: 'hsl(var(--accent-cyan))' }} />
              <h3 style={{ fontSize: '1rem', color: 'hsl(var(--text-secondary))', fontWeight: 600 }}>Restore Database Schema</h3>
            </div>
            <p style={{ fontSize: '0.8125rem', color: 'hsl(var(--text-secondary))', marginBottom: '1rem' }}>
              Select a previously exported JSON backup file to overwrite current database records.
            </p>
            
            <label className="btn btn-secondary" style={{ cursor: 'pointer', display: 'inline-flex' }}>
              <Upload size={16} />
              <span>Choose Backup JSON</span>
              <input 
                type="file" 
                accept=".json"
                onChange={handleRestoreFileSelect}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          <hr style={{ border: 'none', borderBottom: '1px solid hsl(var(--border-color))' }} />

          {/* Hard Reset System */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <RefreshCw size={18} style={{ color: '#ef4444' }} />
              <h3 style={{ fontSize: '1rem', color: '#ef4444', fontWeight: 600 }}>Danger: Timetable Hard Reset</h3>
            </div>
            <p style={{ fontSize: '0.8125rem', color: 'hsl(var(--text-secondary))', marginBottom: '1rem' }}>
              Clear all student roster details, faculty directory configurations, subjects code libraries, and booked scheduling slots. Admin accounts are preserved.
            </p>
            <button onClick={() => setResetConfirmOpen(true)} className="btn btn-danger">
              <RefreshCw size={16} />
              <span>Reset Entire Database</span>
            </button>
          </div>

        </div>
      </div>

      {/* RESTORE DATABASE DOUBLE CONFIRMATION MODAL */}
      {restoreConfirmOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header" style={{ borderBottomColor: 'rgba(245, 158, 11, 0.2)' }}>
              <h2 style={{ fontSize: '1.25rem', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={20} />
                Restore Database
              </h2>
              <button className="btn btn-secondary btn-ghost" onClick={() => setRestoreConfirmOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to overwrite all existing database tables with the selected backup file?</p>
              <p style={{ color: '#f87171', fontSize: '0.75rem', marginTop: '0.5rem', fontWeight: 600 }}>
                Warning: Any data added since this backup file was created will be permanently overwritten.
              </p>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setRestoreConfirmOpen(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={handleRestoreConfirm} disabled={submitting}>
                {submitting ? 'Restoring...' : 'Confirm Overwrite'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SYSTEM HARD RESET DOUBLE CONFIRMATION MODAL */}
      {resetConfirmOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '420px' }}>
            <div className="modal-header" style={{ borderBottomColor: 'rgba(239, 68, 68, 0.2)' }}>
              <h2 style={{ fontSize: '1.25rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={20} />
                SYSTEM RESET
              </h2>
              <button className="btn btn-secondary btn-ghost" onClick={() => { setResetConfirmOpen(false); setDoubleConfirmText(''); }}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p>This action is irreversible and will delete all students, faculty, subjects, halls, and exam arrangements.</p>
              <p style={{ margin: '1rem 0 0.5rem 0', fontSize: '0.8125rem', color: 'hsl(var(--text-secondary))' }}>
                To proceed, type <strong>RESET SYSTEM</strong> below:
              </p>
              <input 
                type="text" 
                className="form-input" 
                placeholder="RESET SYSTEM" 
                value={doubleConfirmText} 
                onChange={(e) => setDoubleConfirmText(e.target.value)} 
              />
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => { setResetConfirmOpen(false); setDoubleConfirmText(''); }}>Cancel</button>
              <button 
                type="button" 
                className="btn btn-danger" 
                disabled={doubleConfirmText !== 'RESET SYSTEM' || submitting}
                onClick={handleSystemReset}
              >
                {submitting ? 'Resetting...' : 'Permanently Reset System'}
              </button>
            </div>
          </div>
        </div>
      )}

    </AdminLayout>
  );
}
