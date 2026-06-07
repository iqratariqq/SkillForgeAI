import { Navigate } from 'react-router-dom';
import { ShieldOff, Clock, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from './LoadingSpinner';

const ProtectedRoute = ({ children, role }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) return <PageLoader />;

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (role && user.role !== role) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface p-4">
        <div className="card-accent max-w-sm w-full text-center p-8 animate-scale-in">
          <ShieldOff className="w-10 h-10 text-danger-text mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-text-primary mb-2">Access Denied</h2>
          <p className="text-sm text-text-secondary">
            This page requires <span className="text-text-primary font-medium">{role}</span> access.
            You are signed in as a <span className="text-text-primary font-medium">{user.role}</span>.
          </p>
        </div>
      </div>
    );
  }

  if (user.role === 'company' && user.approvalStatus !== 'active') {
    if (user.approvalStatus === 'pending') {
      return (
        <div className="min-h-screen flex items-center justify-center bg-surface p-4">
          <div className="card-accent max-w-sm w-full text-center p-8 animate-scale-in">
            <Clock className="w-10 h-10 text-warning-text mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-text-primary mb-2">Approval Pending</h2>
            <p className="text-sm text-text-secondary">
              Your company account is awaiting admin review. You'll get access once approved.
            </p>
          </div>
        </div>
      );
    }
    if (user.approvalStatus === 'rejected') {
      return (
        <div className="min-h-screen flex items-center justify-center bg-surface p-4">
          <div className="card-accent max-w-sm w-full text-center p-8 animate-scale-in">
            <XCircle className="w-10 h-10 text-danger-text mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-text-primary mb-2">Registration Rejected</h2>
            <p className="text-sm text-text-secondary">
              Your company registration was rejected. Contact support for more information.
            </p>
          </div>
        </div>
      );
    }
  }

  return children;
};

export default ProtectedRoute;
