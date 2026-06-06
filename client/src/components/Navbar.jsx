import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinks = () => {
    if (!isAuthenticated || !user) return null;

    if (user.role === 'student') {
      return (
        <>
          <Link to="/student/dashboard" className="text-sm font-medium text-gray-700 hover:text-sky-600 transition-colors">
            Dashboard
          </Link>
          <Link to="/student/tasks" className="text-sm font-medium text-gray-700 hover:text-sky-600 transition-colors">
            Browse Tasks
          </Link>
          <Link to="/student/profile" className="text-sm font-medium text-gray-700 hover:text-sky-600 transition-colors">
            Profile
          </Link>
        </>
      );
    }

    if (user.role === 'company') {
      return (
        <>
          <Link to="/company/dashboard" className="text-sm font-medium text-gray-700 hover:text-sky-600 transition-colors">
            Dashboard
          </Link>
          <Link to="/company/tasks/new" className="text-sm font-medium text-gray-700 hover:text-sky-600 transition-colors">
            Create Task
          </Link>
        </>
      );
    }

    if (user.role === 'admin') {
      return (
        <Link to="/admin/dashboard" className="text-sm font-medium text-gray-700 hover:text-sky-600 transition-colors">
          Admin Dashboard
        </Link>
      );
    }
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <span className="text-xl font-bold text-sky-600">⚡ SkillForge AI</span>
          </Link>

          {/* Nav links */}
          <div className="hidden md:flex items-center gap-6">{navLinks()}</div>

          {/* Right side */}
          <div className="flex items-center gap-4">
            {isAuthenticated && user ? (
              <>
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-sm font-medium text-gray-900">{user.email}</span>
                  <span className="text-xs text-gray-500 capitalize">{user.role}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="btn-secondary text-sm"
                  aria-label="Logout"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary text-sm">
                  Login
                </Link>
                <Link to="/register" className="btn-primary text-sm">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
