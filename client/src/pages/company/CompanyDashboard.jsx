import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Plus, ClipboardList, CheckCircle2, Layers,
  Trophy, ChevronRight, AlertTriangle,
} from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner, { SkeletonCard } from '../../components/LoadingSpinner';

/* ── Status badge map ── */
const STATUS = {
  Draft:        { label: 'Draft',        cls: 'badge-gray'    },
  Open:         { label: 'Open',         cls: 'badge-indigo'  },
  'In Progress':{ label: 'In Progress',  cls: 'badge-yellow'  },
  Evaluating:   { label: 'Evaluating',   cls: 'badge-evaluating' },
  Completed:    { label: 'Completed',    cls: 'badge-green'   },
};

const StatusBadge = ({ status }) => {
  const s = STATUS[status] || { label: status, cls: 'badge-gray' };
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
};

/* ── Task row ─────────────────────────────────────────────── */
const TaskRow = ({ task }) => (
  <div className="flex items-center justify-between gap-4 py-4
                  border-b border-surface-3 last:border-0 group">
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2 mb-1">
        <p className="font-medium text-text-primary text-sm truncate">{task.title}</p>
        <StatusBadge status={task.status} />
      </div>
      <p className="text-xs text-text-secondary">
        {task.category}
        <span className="text-text-muted"> · Submit by </span>
        {new Date(task.submissionDeadline).toLocaleDateString('en-US', {
          month: 'short', day: 'numeric', year: 'numeric',
        })}
      </p>
    </div>
    {task.status === 'Completed' && (
      <Link
        to={`/company/tasks/${task._id}/results`}
        className="btn btn-secondary btn-sm opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <Trophy className="w-3.5 h-3.5" />
        Results
        <ChevronRight className="w-3 h-3" />
      </Link>
    )}
  </div>
);

export default function CompanyDashboard() {
  const { data: tasksData, isLoading } = useQuery({
    queryKey: ['company-tasks'],
    queryFn: () => api.get('/company/tasks').then(r => r.data),
  });

  const { data: profileData } = useQuery({
    queryKey: ['company-profile'],
    queryFn: () => api.get('/profile/company').then(r => r.data),
  });

  const tasks   = tasksData?.tasks || [];
  const profile = profileData?.profile;
  const isProfileIncomplete = profile && !profile.isProfileComplete;

  const drafts    = tasks.filter(t => t.status === 'Draft');
  const published = tasks.filter(t => t.status !== 'Draft');
  const completed = tasks.filter(t => t.status === 'Completed');
  const active    = tasks.filter(t => ['Open', 'In Progress', 'Evaluating'].includes(t.status));

  return (
    <div className="page-container">

      {/* ── Header ── */}
      <div className="page-header flex items-center justify-between">
        <div>
          <h1 className="page-title">Company Dashboard</h1>
          <p className="page-subtitle">Manage your tasks and view candidate results</p>
        </div>
        <Link to="/company/tasks/new" className="btn btn-primary">
          <Plus className="w-4 h-4" />
          New Task
        </Link>
      </div>

      {/* ── Profile banner ── */}
      {isProfileIncomplete && (
        <div className="alert-warning mb-6 animate-enter">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <div className="flex-1">
            <p className="font-medium">Complete your company profile</p>
            <p className="text-xs opacity-80 mt-0.5">
              Add name, industry, and description to start publishing tasks.
            </p>
          </div>
          <Link to="/company/profile" className="btn btn-secondary btn-sm flex-shrink-0">
            Complete Profile
          </Link>
        </div>
      )}

      {/* ── Stats ── */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => <SkeletonCard key={i} rows={1} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { icon: Layers,        label: 'Total Tasks', value: tasks.length,     color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20'  },
            { icon: ClipboardList, label: 'Drafts',      value: drafts.length,    color: 'text-text-secondary bg-surface-2 border-surface-3'      },
            { icon: CheckCircle2,  label: 'Active',      value: active.length,    color: 'text-warning-text bg-warning-bg border-warning-border/40' },
            { icon: Trophy,        label: 'Completed',   value: completed.length, color: 'text-success-text bg-success-bg border-success-border/40' },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="card-accent p-5 flex items-center gap-4 animate-enter">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-text-primary leading-none">{value}</p>
                <p className="text-xs text-text-secondary mt-1">{label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Published tasks (2/3 width) ── */}
        <div className="lg:col-span-2 card">
          <h2 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-indigo-400" />
            Published Tasks
          </h2>
          {isLoading ? (
            <div className="space-y-3">{[...Array(3)].map((_, i) => <SkeletonCard key={i} rows={1} />)}</div>
          ) : published.length === 0 ? (
            <div className="py-10 text-center">
              <ClipboardList className="w-8 h-8 text-text-muted mx-auto mb-3" />
              <p className="text-sm text-text-secondary">No published tasks yet.</p>
              <Link to="/company/tasks/new" className="btn btn-primary btn-sm mt-4 inline-flex">
                <Plus className="w-3.5 h-3.5" /> Create your first task
              </Link>
            </div>
          ) : (
            published.map(task => <TaskRow key={task._id} task={task} />)
          )}
        </div>

        {/* ── Drafts (1/3 width) ── */}
        <div className="card">
          <h2 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
            <Layers className="w-4 h-4 text-text-secondary" />
            Drafts
            {drafts.length > 0 && <span className="badge badge-gray ml-auto">{drafts.length}</span>}
          </h2>
          {isLoading ? (
            <SkeletonCard rows={2} />
          ) : drafts.length === 0 ? (
            <p className="text-sm text-text-muted py-4">No drafts.</p>
          ) : (
            <div className="space-y-2">
              {drafts.map(task => (
                <div key={task._id}
                     className="flex items-center justify-between gap-2 p-3 rounded-md
                                bg-surface-2 border border-surface-3 hover:border-[#484f58]
                                transition-colors group">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">{task.title}</p>
                    <p className="text-xs text-text-muted mt-0.5">{task.category}</p>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
