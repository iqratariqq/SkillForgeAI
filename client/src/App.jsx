import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Auth pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Student pages
import StudentDashboard from './pages/student/StudentDashboard';
import TaskList from './pages/student/TaskList';
import TaskDetail from './pages/student/TaskDetail';
import SubmitTask from './pages/student/SubmitTask';
import StudentProfile from './pages/student/StudentProfile';

// Company pages
import CompanyDashboard from './pages/company/CompanyDashboard';
import CreateTask from './pages/company/CreateTask';
import TaskResults from './pages/company/TaskResults';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';

// Passport page
import PassportPage from './pages/passport/PassportPage';

const App = () => {
  return (
    <>
      <Navbar />
      <Routes>
        {/* Root redirect */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Auth */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Public passport — no auth required */}
        <Route path="/passport/:nanoid" element={<PassportPage />} />

        {/* Student routes */}
        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoute role="student">
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/tasks"
          element={
            <ProtectedRoute role="student">
              <TaskList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/tasks/:id"
          element={
            <ProtectedRoute role="student">
              <TaskDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/submit/:id"
          element={
            <ProtectedRoute role="student">
              <SubmitTask />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/profile"
          element={
            <ProtectedRoute role="student">
              <StudentProfile />
            </ProtectedRoute>
          }
        />

        {/* Company routes */}
        <Route
          path="/company/dashboard"
          element={
            <ProtectedRoute role="company">
              <CompanyDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/company/tasks/new"
          element={
            <ProtectedRoute role="company">
              <CreateTask />
            </ProtectedRoute>
          }
        />
        <Route
          path="/company/tasks/:id/results"
          element={
            <ProtectedRoute role="company">
              <TaskResults />
            </ProtectedRoute>
          }
        />

        {/* Admin routes */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute role="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* 404 */}
        <Route
          path="*"
          element={
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
              <div className="text-center">
                <h1 className="text-6xl font-bold text-gray-300 mb-4">404</h1>
                <p className="text-gray-600 text-lg">Page not found.</p>
              </div>
            </div>
          }
        />
      </Routes>
    </>
  );
};

export default App;
