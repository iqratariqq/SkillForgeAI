import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';

const statusBadge = (status) => {
  const map = {
    Draft: 'badge-gray',
    Open: 'badge-blue',
    'In Progress': 'badge-yellow',
    Evaluating: 'badge-yellow',
    Completed: 'badge-green',
  };
  return map[status] || 'badge-gray';
};

const CompanyDashboard = () => {
  const { data: tasksData, isLoading: tasksLoading } = useQuery({
    queryKey: ['company-tasks'],
    queryFn: () => api.get('/company/tasks').then((r) => r.data),
  });

  const { data: profileData } = useQuery({
    queryKey: ['company-profile'],
    queryFn: () => api.get('/profile/company').then((r) => r.data),
  });

  const tasks = tasksData?.tasks || [];
  const profile = profileData?.profile;
  const isProfileIncomplete = profile && !profile.isProfileComplete;

  const drafts = tasks.filter((t) => t.status === 'Draft');
  const published = tasks.filter((t) => t.status !== 'Draft');

  if (tasksLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading dashboard..." />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Company Dashboard</h1>
          <p className="text-gray-500 mt-1">Manage your tasks and view results</p>
        </div>
        <Link to="/company/tasks/new" className="btn-primary">
          + Create Task
        </Link>
      </div>

      {/* Profile incomplete banner */}
      {isProfileIncomplete && (
        <div className="mb-6 bg-amber-50 border border-amber-200 rounded-lg px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-amber-800">Complete your company profile</p>
            <p className="text-xs text-amber-600 mt-0.5">
              Add your company name, industry, and description to start publishing tasks.
            </p>
          </div>
          <Link to="/company/profile" className="btn-secondary text-sm flex-shrink-0">
            Complete Profile
          </Link>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
        {[
          { label: 'Total Tasks', value: tasks.length },
          { label: 'Drafts', value: drafts.length },
          { label: 'Published', value: published.length },
          { label: 'Completed', value: tasks.filter((t) => t.status === 'Completed').length },
        ].map((stat) => (
          <div key={stat.label} className="card text-center">
            <p className="text-3xl font-bold text-sky-600">{stat.value}</p>
            <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Published Tasks */}
      <section className="mb-10">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Published Tasks</h2>
        {published.length === 0 ? (
          <div className="card text-center py-10 text-gray-400">
            <p>No published tasks yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {published.map((task) => (
              <div key={task._id} className="card flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900">{task.title}</span>
                    <span className={statusBadge(task.status)}>{task.status}</span>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {task.category} · Submit by {new Date(task.submissionDeadline).toLocaleDateString()}
                  </p>
                </div>
                {task.status === 'Completed' && (
                  <Link to={`/company/tasks/${task._id}/results`} className="btn-secondary text-sm">
                    View Results
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Drafts */}
      <section>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Drafts</h2>
        {drafts.length === 0 ? (
          <div className="card text-center py-10 text-gray-400">
            <p>No draft tasks.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {drafts.map((task) => (
              <div key={task._id} className="card flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <span className="font-medium text-gray-900">{task.title}</span>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {task.category} · Last updated {new Date(task.updatedAt).toLocaleDateString()}
                  </p>
                </div>
                <span className="badge badge-gray">Draft</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default CompanyDashboard;
