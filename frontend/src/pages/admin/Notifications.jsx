import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import AdminLayout from '../../components/AdminLayout.jsx';
import { 
  Bell, 
  CheckCheck, 
  Trash2,
  Calendar,
  AlertTriangle
} from 'lucide-react';

export default function Notifications() {
  const { apiRequest } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/notifications');
      const data = await res.json();
      setNotifications(data);
      setLoading(false);
    } catch (err) {
      console.error('Error loading notifications:', err);
      setLoading(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await apiRequest('/api/notifications/mark-all-read', {
        method: 'PUT'
      });
      if (!res.ok) throw new Error('Mark read failed');
      loadNotifications();
    } catch (err) {
      console.error(err);
      alert('Error updating notifications.');
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Clear all notification history permanently?')) return;
    try {
      const res = await apiRequest('/api/notifications/clear-all', {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Clear failed');
      loadNotifications();
    } catch (err) {
      console.error(err);
      alert('Error clearing notification logs.');
    }
  };

  return (
    <AdminLayout breadcrumbs={['Home', 'Notification center']}>
      
      {/* Action buttons toolbar */}
      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginBottom: '1.5rem' }}>
        {notifications.length > 0 && (
          <>
            <button onClick={handleMarkAllRead} className="btn btn-secondary" style={{ fontSize: '0.8125rem' }}>
              <CheckCheck size={16} />
              <span>Mark All Read</span>
            </button>
            <button onClick={handleClearAll} className="btn btn-secondary btn-ghost" style={{ fontSize: '0.8125rem', color: '#ef4444' }}>
              <Trash2 size={16} />
              <span>Clear History</span>
            </button>
          </>
        )}
      </div>

      {/* Main notifications roster log */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>Loading notification logs...</div>
      ) : notifications.length === 0 ? (
        <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'hsl(var(--text-secondary))' }}>
          <Bell size={48} style={{ color: 'hsl(var(--text-muted))', marginBottom: '1rem' }} />
          <h3>All caught up!</h3>
          <p style={{ fontSize: '0.875rem', color: 'hsl(var(--text-muted))', marginTop: '0.25rem' }}>
            No new exam scheduler logs or system activity logs found.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxWidth: '800px', margin: '0 auto' }}>
          {notifications.map((notif) => (
            <div 
              key={notif.id} 
              className="glass-panel"
              style={{
                padding: '1.25rem 1.5rem',
                borderLeft: `4px solid ${notif.is_read ? 'hsl(var(--border-color))' : 'hsl(var(--accent-cyan))'}`,
                backgroundColor: notif.is_read ? 'rgba(255, 255, 255, 0.005)' : 'rgba(6, 182, 212, 0.02)',
                display: 'flex',
                gap: '1rem',
                alignItems: 'flex-start'
              }}
            >
              <div style={{
                color: notif.is_read ? 'hsl(var(--text-muted))' : 'hsl(var(--accent-cyan))',
                marginTop: '3px'
              }}>
                <Bell size={18} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: notif.is_read ? 'hsl(var(--text-muted))' : 'hsl(var(--accent-cyan))', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {notif.type}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>
                    {new Date(notif.timestamp).toLocaleString()}
                  </span>
                </div>
                <p style={{ fontSize: '0.9375rem', marginTop: '0.5rem', color: notif.is_read ? 'hsl(var(--text-secondary))' : 'hsl(var(--text-primary))' }}>
                  {notif.message}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

    </AdminLayout>
  );
}
