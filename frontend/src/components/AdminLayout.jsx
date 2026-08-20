import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { 
  LayoutDashboard, 
  Users, 
  GraduationCap, 
  BookOpen, 
  Building2, 
  CalendarDays, 
  Armchair, 
  FileText, 
  BarChart3, 
  Bell, 
  Settings, 
  LogOut,
  ChevronRight,
  Menu,
  X
} from 'lucide-react';

export default function AdminLayout({ children, breadcrumbs = [] }) {
  const { user, logout, apiRequest } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    // Fetch notifications unread count
    apiRequest('/api/notifications/unread-count')
      .then(res => res.json())
      .then(data => setUnreadCount(data.unreadCount))
      .catch(err => console.error('Error fetching unread notification count:', err));

    // Refresh count periodically (every 30s)
    const interval = setInterval(() => {
      apiRequest('/api/notifications/unread-count')
        .then(res => res.json())
        .then(data => setUnreadCount(data.unreadCount))
        .catch(err => console.error(err));
    }, 30000);

    return () => clearInterval(interval);
  }, [apiRequest]);

  const menuItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Students', path: '/admin/students', icon: Users },
    { name: 'Faculty', path: '/admin/faculty', icon: GraduationCap },
    { name: 'Subjects', path: '/admin/subjects', icon: BookOpen },
    { name: 'Halls', path: '/admin/halls', icon: Building2 },
    { name: 'Exam Scheduler', path: '/admin/exams', icon: CalendarDays },
    { name: 'Seating plans', path: '/admin/seating', icon: Armchair },
    { name: 'Reports', path: '/admin/reports', icon: FileText },
    { name: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
    { name: 'Settings', path: '/admin/settings', icon: Settings },
  ];

  return (
    <div className="dashboard-container">
      {/* Mobile Nav Toggle */}
      <button 
        className="btn btn-secondary btn-ghost mobile-menu-toggle"
        style={{
          position: 'fixed',
          top: '1rem',
          right: '1rem',
          zIndex: 1000,
          display: window.innerWidth <= 768 ? 'block' : 'none'
        }}
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar Navigation */}
      <aside className={`sidebar ${mobileOpen ? 'mobile-visible' : ''}`} style={{
        left: mobileOpen ? '0' : (window.innerWidth <= 768 ? '-100%' : '0'),
        position: window.innerWidth <= 768 ? 'fixed' : 'sticky',
        boxShadow: mobileOpen ? '5px 0 25px rgba(0,0,0,0.8)' : 'none'
      }}>
        <div className="sidebar-brand">
          <div style={{
            background: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)',
            padding: '0.5rem',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#0f172a'
          }}>
            <CalendarDays size={20} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.125rem', fontFamily: 'var(--font-display)', fontWeight: 800 }}>ExamMaster</h2>
            <span style={{ fontSize: '0.6875rem', textTransform: 'uppercase', color: 'hsl(var(--accent-cyan))', fontWeight: 700, letterSpacing: '0.05em' }}>PRO EDITION</span>
          </div>
        </div>

        <nav className="sidebar-menu">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link 
                key={item.name} 
                to={item.path} 
                className={`sidebar-link ${isActive ? 'active' : ''}`}
                onClick={() => setMobileOpen(false)}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderTop: '1px solid hsl(var(--border-color))',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: 'hsl(var(--bg-tertiary))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid hsl(var(--border-color))',
              fontSize: '0.8125rem',
              fontWeight: 600
            }}>
              AD
            </div>
            <div>
              <p style={{ fontSize: '0.875rem', fontWeight: 600 }}>{user?.name}</p>
              <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))' }}>Administrator</span>
            </div>
          </div>

          <button onClick={logout} className="btn btn-secondary btn-ghost" style={{ justifyContent: 'flex-start', color: '#ef4444' }}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Container Content */}
      <main className="main-content">
        {/* Header toolbar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            {/* Breadcrumbs */}
            {breadcrumbs.length > 0 && (
              <div className="breadcrumb-container">
                <span className="breadcrumb-item">Home</span>
                {breadcrumbs.map((bc, idx) => (
                  <span key={idx} className="breadcrumb-item">
                    <ChevronRight size={12} />
                    <span style={{ color: idx === breadcrumbs.length - 1 ? 'hsl(var(--text-primary))' : 'inherit' }}>{bc}</span>
                  </span>
                ))}
              </div>
            )}
            <h1 style={{ fontSize: '2rem', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
              {breadcrumbs[breadcrumbs.length - 1] || 'Dashboard'}
            </h1>
          </div>

          {/* Quick Notification Widget */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <Link to="/admin/notifications" className="btn btn-secondary btn-ghost" style={{ position: 'relative', borderRadius: '50%', width: '40px', height: '40px' }}>
              <Bell size={18} />
              {unreadCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '6px',
                  right: '6px',
                  backgroundColor: '#ef4444',
                  color: 'white',
                  borderRadius: '9999px',
                  fontSize: '0.625rem',
                  fontWeight: 700,
                  width: '16px',
                  height: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '2px solid hsl(var(--bg-primary))'
                }}>
                  {unreadCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Dynamic page outlet */}
        {children}
      </main>
    </div>
  );
}
