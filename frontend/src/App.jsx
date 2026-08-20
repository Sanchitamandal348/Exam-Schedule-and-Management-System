import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';

// Import Pages
import Login from './pages/Login.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import StudentManager from './pages/admin/StudentManager.jsx';
import FacultyManager from './pages/admin/FacultyManager.jsx';
import SubjectManager from './pages/admin/SubjectManager.jsx';
import HallManager from './pages/admin/HallManager.jsx';
import ExamScheduler from './pages/admin/ExamScheduler.jsx';
import SeatingArrangement from './pages/admin/SeatingArrangement.jsx';
import Reports from './pages/admin/Reports.jsx';
import Analytics from './pages/admin/Analytics.jsx';
import Notifications from './pages/admin/Notifications.jsx';
import Settings from './pages/admin/Settings.jsx';

import StudentDashboard from './pages/student/StudentDashboard.jsx';

// Protected Route Wrapper for Admin Portal
const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading...</div>;
  if (!user || user.role !== 'admin') return <Navigate to="/login" replace />;
  return children;
};

// Protected Route Wrapper for Student Portal
const StudentRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading...</div>;
  if (!user || user.role !== 'student') return <Navigate to="/login" replace />;
  return children;
};

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={!user ? <Login /> : (user.role === 'admin' ? <Navigate to="/admin/dashboard" replace /> : <Navigate to="/student/dashboard" replace />)} />
      
      {/* Admin routes */}
      <Route path="/admin/dashboard" element={<AdminRoute><Dashboard /></AdminRoute>} />
      <Route path="/admin/students" element={<AdminRoute><StudentManager /></AdminRoute>} />
      <Route path="/admin/faculty" element={<AdminRoute><FacultyManager /></AdminRoute>} />
      <Route path="/admin/subjects" element={<AdminRoute><SubjectManager /></AdminRoute>} />
      <Route path="/admin/halls" element={<AdminRoute><HallManager /></AdminRoute>} />
      <Route path="/admin/exams" element={<AdminRoute><ExamScheduler /></AdminRoute>} />
      <Route path="/admin/seating" element={<AdminRoute><SeatingArrangement /></AdminRoute>} />
      <Route path="/admin/reports" element={<AdminRoute><Reports /></AdminRoute>} />
      <Route path="/admin/analytics" element={<AdminRoute><Analytics /></AdminRoute>} />
      <Route path="/admin/notifications" element={<AdminRoute><Notifications /></AdminRoute>} />
      <Route path="/admin/settings" element={<AdminRoute><Settings /></AdminRoute>} />

      {/* Student routes */}
      <Route path="/student/dashboard" element={<StudentRoute><StudentDashboard /></StudentRoute>} />

      {/* Redirect fallback */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

export default App;
