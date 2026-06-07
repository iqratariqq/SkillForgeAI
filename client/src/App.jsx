import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar         from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import NotFoundPage   from './pages/NotFoundPage';

import Login          from './pages/auth/Login';
import Register       from './pages/auth/Register';

import StudentDashboard from './pages/student/StudentDashboard';
import TaskList         from './pages/student/TaskList';
import TaskDetail       from './pages/student/TaskDetail';
import SubmitTask       from './pages/student/SubmitTask';
import StudentProfile   from './pages/student/StudentProfile';
import MyPassports      from './pages/student/MyPassports';

import CompanyDashboard from './pages/company/CompanyDashboard';
import CompanyProfile   from './pages/company/CompanyProfile';
import CreateTask       from './pages/company/CreateTask';
import EditTask         from './pages/company/EditTask';
import TaskResults      from './pages/company/TaskResults';

import AdminDashboard from './pages/admin/AdminDashboard';
import PassportPage   from './pages/passport/PassportPage';

// Routes where the Navbar should not be shown
const NO_NAVBAR_ROUTES = ['/login', '/register'];

const Guard = ({ role, children }) => (
  <ProtectedRoute role={role}>{children}</ProtectedRoute>
);

export default function App() {
  const location = useLocation();
  const showNavbar = !NO_NAVBAR_ROUTES.includes(location.pathname);

  return (
    <>
      {showNavbar && <Navbar />}
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Public — no navbar */}
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Public passport — no auth required, has navbar */}
        <Route path="/passport/:nanoid" element={<PassportPage />} />

        {/* Student */}
        <Route path="/student/dashboard"  element={<Guard role="student"><StudentDashboard /></Guard>} />
        <Route path="/student/tasks"      element={<Guard role="student"><TaskList /></Guard>} />
        <Route path="/student/tasks/:id"  element={<Guard role="student"><TaskDetail /></Guard>} />
        <Route path="/student/submit/:id" element={<Guard role="student"><SubmitTask /></Guard>} />
        <Route path="/student/profile"    element={<Guard role="student"><StudentProfile /></Guard>} />
        <Route path="/student/passports"  element={<Guard role="student"><MyPassports /></Guard>} />

        {/* Company */}
        <Route path="/company/dashboard"          element={<Guard role="company"><CompanyDashboard /></Guard>} />
        <Route path="/company/profile"            element={<Guard role="company"><CompanyProfile /></Guard>} />
        <Route path="/company/tasks/new"          element={<Guard role="company"><CreateTask /></Guard>} />
        <Route path="/company/tasks/:id/edit"     element={<Guard role="company"><EditTask /></Guard>} />
        <Route path="/company/tasks/:id/results"  element={<Guard role="company"><TaskResults /></Guard>} />

        {/* Admin */}
        <Route path="/admin/dashboard" element={<Guard role="admin"><AdminDashboard /></Guard>} />

        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
