import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';

const statusBadge = (status) => {
  const map = {
    'Not Submitted': 'badge-gray',
    Submitted: 'badge-blue',
    Evaluating: 'badge-yellow',
    Evaluated: 'badge-green',
    'Evaluation Failed': 'badge-red',
  };
  return map[status] || 'badge-gray';
};

const taskStatusBadge = (status) => {
  const map = {
    Open: 'badge-blue',
    'In Progress': 'badge-yellow',
    Evaluating: 'badge-yellow',
    Completed: 'badge-green',
    Draft: 'badge-gray',
  };
  return map[status] || 'badge-gray';
};

const StudentDashboard = () => {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['my-registrations'],
    queryFn: () => api.get('/registrations/my').then((r) => r.data),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading your tasks..." />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-700">{error?.response?.data?.error || 'Failed to load registrations.'}</p>
        </div>
      </div>
    );
  }

  const registrations = data?.registrations || [];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Dashboard</h1>
          <p className="text-gray-500 mt-1">Track your registered tasks and submission statuses</p>
        </div>
        <Link to="/student/tasks" className="btn-primary">
          Browse Tasks
        </Link>
      </div>

      {registrations.length === 0 ? (
        <div className="card text-center py-16">
          <div className="text-5xl mb-4">🎯</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">No tasks yet</h2>
          <p className="text-gray-500 mb-6">Register for tasks to start building your Skill Passport.</p>
          <Link to="/student/tasks" className="btn-primary">
            Browse Open Tasks
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {registrations.map((reg) => {
            const task = reg.task;
            const canSubmit =
              task?.status === 'In Progress' && reg.submissionStatus === 'Not Submitted';

            return (
              <div key={reg.registration._id} className="card hover:shadow-md transition-shadow">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-semibold text-gray-900 truncate">
                        {task?.title || 'Untitled Task'}
                      </h3>
                      <span className={taskStatusBadge(task?.status)}>{task?.status}</span>
                    </div>
                    <p className="text-sm text-gray-500">
                      {task?.category}
                      {task?.companyId?.email && ` • ${task.companyId.email}`}
                    </p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-xs text-gray-400">Submission status:</span>
                      <span className={statusBadge(reg.submissionStatus)}>
                        {reg.submissionStatus}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    {reg.passportNanoid && reg.submissionStatus === 'Evaluated' && (
                      <Link
                        to={`/passport/${reg.passportNanoid}`}
                        className="btn-primary text-sm"
                      >
                        View Passport 🎖️
                      </Link>
                    )}
                    {canSubmit && (
                      <Link
                        to={`/student/submit/${task._id}`}
                        className="btn-primary text-sm"
                      >
                        Submit Now
                      </Link>
                    )}
                    <Link
                      to={`/student/tasks/${task?._id}`}
                      className="btn-secondary text-sm"
                    >
                      View Task
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
