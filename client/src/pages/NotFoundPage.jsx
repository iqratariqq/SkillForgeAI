import { Link, useNavigate } from 'react-router-dom';
import { MapPin, ArrowLeft, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function NotFoundPage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const homeRoute = isAuthenticated && user
    ? `/${user.role === 'admin' ? 'admin' : user.role}/dashboard`
    : '/login';

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-4">
      <div className="text-center max-w-sm animate-scale-in">
        {/* Big 404 */}
        <p className="text-9xl font-bold text-surface-3 leading-none select-none mb-2">
          404
        </p>

        <div className="w-12 h-12 rounded-full bg-indigo-500/10 border border-indigo-500/20
                        flex items-center justify-center mx-auto mb-5">
          <MapPin className="w-6 h-6 text-indigo-400" />
        </div>

        <h1 className="text-xl font-bold text-text-primary mb-2">Page not found</h1>
        <p className="text-sm text-text-secondary mb-7">
          The page you're looking for doesn't exist or has been moved.
        </p>

        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="btn btn-secondary"
          >
            <ArrowLeft className="w-4 h-4" />
            Go back
          </button>
          <Link to={homeRoute} className="btn btn-primary">
            <Home className="w-4 h-4" />
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
