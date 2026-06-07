import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import Login          from './pages/auth/Login';
import Register       from './pages/auth/Register';

import StudentDashboard from './pages/student/StudentDashboard';
import TaskList         from './pages/student/TaskList';
import TaskDetail       from './pages/student/TaskDetail';
import SubmitTask       from './pages/student/SubmitTask';
import StudentProfile   from './pages/student/StudentProfile';

import CompanyDashboard from './pages/company/CompanyDashboard';
import CompanyProfile   from './pages/company/CompanyProfile';
import CreateTask       from './pages/company/CreateTask';
import TaskResults      from './pages/company/TaskResults';

import AdminDashboard from './pages/admin/AdminDashboard';
import PassportPage   from './pages/passport/PassportPage';

const Guard = ({ role, children }) => (
  <ProtectedRoute role={role}>{children}</ProtectedRoute>
);

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Public */}
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/passport/:nanoid" element={<PassportPage />} />

        {/* Student */}
        <Route path="/student/dashboard" element={<Guard role="student"><StudentDashboard /></Guard>} />
        <Route path="/student/tasks"     element={<Guard role="student"><TaskList /></Guard>} />
        <Route path="/student/tasks/:id" element={<Guard role="student"><TaskDetail /></Guard>} />
        <Route path="/student/submit/:id"element={<Guard role="student"><SubmitTask /></Guard>} />
        <Route path="/student/profile"   element={<Guard role="student"><StudentProfile /></Guard>} />

        {/* Company */}
        <Route path="/company/dashboard"        element={<Guard role="company"><CompanyDashboard /></Guard>} />
        <Route path="/company/profile"          element={<Guard role="company"><CompanyProfile /></Guard>} />
        <Route path="/company/tasks/new"        element={<Guard role="company"><CreateTask /></Guard>} />
        <Route path="/company/tasks/:id/results"element={<Guard role="company"><TaskResults /></Guard>} />

        {/* Admin */}
        <Route path="/admin/dashboard" element={<Guard role="admin"><AdminDashboard /></Guard>} />

        {/* 404 */}
        <Route path="*" element={
          <div className="min-h-screen flex items-center justify-center bg-surface">
            <div className="text-center">
              <p className="text-8xl font-bold text-surface-3 mb-4">404</p>
              <p className="text-text-secondary text-lg">Page not found.</p>
            </div>
          </div>
        } />
      </Routes>
    </>
  );
}
