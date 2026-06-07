import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Search, Trophy, ChevronRight, Award,
  Clock, CheckCircle2, XCircle, Loader2,
  FileText, LayoutDashboard,
} from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner, { SkeletonCard } from '../../components/LoadingSpinner';

/* ── Submission status config ─────────────────────────────── */
const SUBMISSION_STATUS = {
  'Not Submitted': { badge: 'badge-gray',       icon: FileText,     label: 'Not Submitted' },
  'Submitted':     { badge: 'badge-indigo',     icon: CheckCircle2, label: 'Submitted'     },
  'Evaluating':    { badge: 'badge-evaluating', icon: Loader2,      label: 'Evaluating...' },
  'Evaluated':     { badge: 'badge-green',      icon: Award,        label: 'Evaluated'     },
  'Evaluation Failed': { badge: 'badge-red',    icon: XCircle,      label: 'Failed'        },
};

const TASK_STATUS = {
  'Open':        'badge-indigo',
  'In Progress': 'badge-yellow',
  'Evaluating':  'badge-evaluating',
  'Completed':   'badge-green',
};

/* ── Registration card ─────────────────────────────────────── */
const RegCard = ({ reg }) => {
  const task     = reg.task;
  const subConf  = SUBMISSION_STATUS[reg.submissionStatus] || SUBMISSION_STATUS['Not Submitted'];
  const SubIcon  = subConf.icon;
  const canSubmit = task?.status === 'In Progress' && reg.submissionStatus === 'Not Submitted';

  return (
    <div className="card-hover p-5 animate-enter">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h3 className="font-semibold text-text-primary text-sm truncate">
              {task?.title || 'Untitled Task'}
            </h3>
            <span className={`badge ${TASK_STATUS[task?.status] || 'badge-gray'}`}>
              {task?.status}
            </span>
          </div>
          <p className="text-xs text-text-secondary">
            {task?.category}
          </p>

          {/* Submission status */}
          <div className="flex items-center gap-1.5 mt-3">
            <SubIcon className={`w-3.5 h-3.5 ${subConf.badge.includes('green') ? 'text-success-text' : subConf.badge.includes('indigo') ? 'text-indigo-400' : subConf.badge.includes('yellow') ? 'text-warning-text' : subConf.badge.includes('red') ? 'text-danger-text' : 'text-text-muted'}`} />
            <span className={`badge ${subConf.badge}`}>{subConf.label}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          {reg.passportNanoid && reg.submissionStatus === 'Evaluated' && (
            <Link to={`/passport/${reg.passportNanoid}`} className="btn btn-primary btn-sm">
              <Award className="w-3.5 h-3.5" />
              Passport
            </Link>
          )}
          {canSubmit && (
            <Link to={`/student/submit/${task._id}`} className="btn btn-primary btn-sm">
              Submit Now
            </Link>
          )}
          <Link to={`/student/tasks/${task?._id}`} className="btn btn-secondary btn-sm">
            View <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default function StudentDashboard() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['my-registrations'],
    queryFn: () => api.get('/registrations/my').then(r => r.data),
  });

  const registrations = data?.registrations || [];
  const evaluated  = registrations.filter(r => r.submissionStatus === 'Evaluated').length;
  const submitted  = registrations.filter(r => ['Submitted','Evaluating','Evaluated'].includes(r.submissionStatus)).length;

  return (
    <div className="page-container">

      {/* ── Header ── */}
      <div className="page-header flex items-center justify-between">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <LayoutDashboard className="w-6 h-6 text-indigo-400" />
            My Dashboard
          </h1>
          <p className="page-subtitle">Track your registered tasks and skill passports</p>
        </div>
        <Link to="/student/tasks" className="btn btn-primary">
          <Search className="w-4 h-4" />
          Browse Tasks
        </Link>
      </div>

      {/* ── Quick stats ── */}
      {!isLoading && registrations.length > 0 && (
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Registered',  value: registrations.length, color: 'text-indigo-400' },
            { label: 'Submitted',   value: submitted,            color: 'text-warning-text' },
            { label: 'Passports',   value: evaluated,            color: 'text-success-text' },
          ].map(({ label, value, color }) => (
            <div key={label} className="card-accent p-4 text-center animate-enter">
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
              <p className="text-xs text-text-secondary mt-1">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── Task list ── */}
      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => <SkeletonCard key={i} rows={3} />)}
        </div>
      ) : isError ? (
        <div className="alert-error animate-enter">
          <XCircle className="w-4 h-4" />
          {error?.response?.data?.error || 'Failed to load registrations.'}
        </div>
      ) : registrations.length === 0 ? (
        <div className="empty-state animate-enter">
          <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/20
                          flex items-center justify-center">
            <Trophy className="w-8 h-8 text-indigo-400" />
          </div>
          <div>
            <p className="empty-state-title">No tasks yet</p>
            <p className="empty-state-desc">
              Register for tasks to start building your verified Skill Passport
            </p>
          </div>
          <Link to="/student/tasks" className="btn btn-primary">
            <Search className="w-4 h-4" />
            Browse Open Tasks
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {registrations.map(reg => (
            <RegCard key={reg.registration._id} reg={reg} />
          ))}
        </div>
      )}
    </div>
  );
}
