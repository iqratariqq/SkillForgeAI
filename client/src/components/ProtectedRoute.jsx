import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from './LoadingSpinner';

const ProtectedRoute = ({ children, role }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (role && user.role !== role) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="card text-center max-w-md">
          <div className="text-4xl mb-4">🚫</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">
            This page requires <strong>{role}</strong> access. You are logged in as a{' '}
            <strong>{user.role}</strong>.
          </p>
        </div>
      </div>
    );
  }

  // Company-specific: show approval status message
  if (user.role === 'company' && user.approvalStatus !== 'active') {
    if (user.approvalStatus === 'pending') {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="card text-center max-w-md">
            <div className="text-4xl mb-4">⏳</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Approval Pending</h2>
            <p className="text-gray-600">
              Your company account is awaiting admin approval. You will gain access once approved.
            </p>
          </div>
        </div>
      );
    }

    if (user.approvalStatus === 'rejected') {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="card text-center max-w-md">
            <div className="text-4xl mb-4">❌</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Registration Rejected</h2>
            <p className="text-gray-600">
              Your company account registration was rejected. Please contact support for more information.
            </p>
          </div>
        </div>
      );
    }
  }

  return children;
};

export default ProtectedRoute;
