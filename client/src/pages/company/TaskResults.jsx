import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft, Users, FileCheck, Award,
  ExternalLink, Trophy, AlertCircle,
} from 'lucide-react';
import api from '../../api/axios';
import { SkeletonCard } from '../../components/LoadingSpinner';

const MEDAL_COLORS = {
  1: 'text-yellow-400 font-bold',
  2: 'text-[#a8a9ad] font-semibold',
  3: 'text-amber-600 font-semibold',
};

export default function TaskResults() {
  const { id: taskId } = useParams();

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['task-stats', taskId],
    queryFn:  () => api.get(`/submissions/task/${taskId}/stats`).then(r => r.data),
  });

  const { data: lbData, isLoading: lbLoading, isError: lbError, error: lbErr } = useQuery({
    queryKey: ['task-leaderboard', taskId],
    queryFn:  () => api.get(`/submissions/task/${taskId}/leaderboard`).then(r => r.data),
  });

  const stats       = statsData?.stats;
  const leaderboard = lbData?.leaderboard || [];
  const isLoading   = statsLoading || lbLoading;

  return (
    <div className="page-container max-w-4xl">

      {/* Header */}
      <div className="page-header">
        <Link
          to="/company/dashboard"
          className="flex items-center gap-1.5 text-sm text-text-secondary
                     hover:text-text-primary transition-colors mb-4"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Dashboard
        </Link>
        <h1 className="page-title flex items-center gap-2">
          <Trophy className="w-6 h-6 text-indigo-400" />
          Task Results
        </h1>
        <p className="page-subtitle">Evaluation summary and top candidate leaderboard</p>
      </div>

      {/* Stats */}
      {isLoading ? (
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[...Array(3)].map((_, i) => <SkeletonCard key={i} rows={1} />)}
        </div>
      ) : stats && (
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { icon: Users,     label: 'Registered', value: stats.registrations, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20'   },
            { icon: FileCheck, label: 'Submitted',  value: stats.submissions,   color: 'text-warning-text bg-warning-bg border-warning-border/40' },
            { icon: Award,     label: 'Evaluated',  value: stats.evaluated,     color: 'text-success-text bg-success-bg border-success-border/40' },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="card-accent p-5 flex items-center gap-4 animate-enter">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-text-primary">{value}</p>
                <p className="text-xs text-text-secondary mt-0.5">{label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Leaderboard */}
      <div className="card">
        <h2 className="text-sm font-semibold text-text-primary mb-5 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-yellow-400" />
          Top 10 Leaderboard
        </h2>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => <SkeletonCard key={i} rows={1} />)}
          </div>
        ) : lbError ? (
          <div className="alert-warning animate-enter">
            <AlertCircle className="w-4 h-4" />
            {lbErr?.response?.data?.error || 'Leaderboard available for completed tasks only.'}
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="empty-state py-10">
            <Trophy className="empty-state-icon" />
            <p className="empty-state-title">No evaluated submissions yet</p>
            <p className="empty-state-desc">Results will appear here once evaluation completes.</p>
          </div>
        ) : (
          <table className="table-base">
            <thead>
              <tr>
                <th className="w-16">Rank</th>
                <th>Candidate</th>
                <th className="text-right">Score</th>
                <th className="text-right">Passport</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((entry) => (
                <tr key={entry.nanoid} className="animate-enter">
                  <td>
                    <span className={`text-sm ${MEDAL_COLORS[entry.rank] || 'text-text-secondary'}`}>
                      #{entry.rank}
                    </span>
                  </td>
                  <td>
                    <span className="font-medium text-text-primary">
                      {entry.student?.name || 'Anonymous'}
                    </span>
                  </td>
                  <td className="text-right">
                    <span className="badge badge-indigo tabular-nums">
                      {Number(entry.weightedScore).toFixed(2)}
                      <span className="text-indigo-500/60">/10</span>
                    </span>
                  </td>
                  <td className="text-right">
                    <Link
                      to={`/passport/${entry.nanoid}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost btn-sm inline-flex"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
