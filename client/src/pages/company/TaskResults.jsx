import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';

const TaskResults = () => {
  const { id: taskId } = useParams();

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['task-stats', taskId],
    queryFn: () => api.get(`/submissions/task/${taskId}/stats`).then((r) => r.data),
  });

  const { data: leaderboardData, isLoading: lbLoading, isError: lbError, error: lbErr } = useQuery({
    queryKey: ['task-leaderboard', taskId],
    queryFn: () => api.get(`/submissions/task/${taskId}/leaderboard`).then((r) => r.data),
  });

  const isLoading = statsLoading || lbLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading results..." />
      </div>
    );
  }

  const stats = statsData?.stats;
  const leaderboard = leaderboardData?.leaderboard || [];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Task Results</h1>
          <p className="text-gray-500 mt-1">Evaluation summary and leaderboard</p>
        </div>
        <Link to="/company/dashboard" className="btn-secondary">
          ← Back to Dashboard
        </Link>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-3 gap-4 mb-10">
          <div className="card text-center">
            <p className="text-3xl font-bold text-sky-600">{stats.registrations}</p>
            <p className="text-sm text-gray-500 mt-1">Registered</p>
          </div>
          <div className="card text-center">
            <p className="text-3xl font-bold text-sky-600">{stats.submissions}</p>
            <p className="text-sm text-gray-500 mt-1">Submitted</p>
          </div>
          <div className="card text-center">
            <p className="text-3xl font-bold text-sky-600">{stats.evaluated}</p>
            <p className="text-sm text-gray-500 mt-1">Evaluated</p>
          </div>
        </div>
      )}

      {/* Leaderboard */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Top 10 Leaderboard</h2>

        {lbError ? (
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
            <p className="text-sm text-amber-700">
              {lbErr?.response?.data?.error || 'Leaderboard is only available for completed tasks.'}
            </p>
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <p>No evaluated submissions yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-gray-500 font-medium w-16">Rank</th>
                  <th className="text-left py-3 px-4 text-gray-500 font-medium">Student</th>
                  <th className="text-right py-3 px-4 text-gray-500 font-medium">Score</th>
                  <th className="text-right py-3 px-4 text-gray-500 font-medium">Passport</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((entry) => (
                  <tr key={entry.nanoid} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <span className={`font-bold ${entry.rank === 1 ? 'text-yellow-500 text-lg' : entry.rank === 2 ? 'text-gray-400 text-base' : entry.rank === 3 ? 'text-amber-600 text-base' : 'text-gray-600'}`}>
                        {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : `#${entry.rank}`}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-gray-900">
                      {entry.student?.name || 'Anonymous'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-block bg-sky-100 text-sky-700 font-semibold px-2.5 py-0.5 rounded-full">
                        {Number(entry.weightedScore).toFixed(2)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/passport/${entry.nanoid}`}
                        className="text-sky-600 hover:underline text-sm"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskResults;
