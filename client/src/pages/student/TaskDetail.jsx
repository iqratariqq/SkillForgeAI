import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft, Building2, Calendar, FileText,
  CheckCircle2, AlertCircle, ChevronDown, ChevronUp,
  Send, Lock,
} from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner, { SkeletonCard } from '../../components/LoadingSpinner';

const fmt = (date) =>
  new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const STATUS_BADGE = {
  'Open':        'badge-indigo',
  'In Progress': 'badge-yellow',
  'Evaluating':  'badge-evaluating',
  'Completed':   'badge-green',
};

/* ── Collapsible criterion ─ */
function CriterionRow({ criterion, index }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-surface-2 border border-surface-3 rounded-lg overflow-hidden animate-enter">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-3 text-left
                   hover:bg-surface-3/50 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <span className="w-5 h-5 rounded-full bg-indigo-500/10 border border-indigo-500/20
                           flex items-center justify-center text-xs font-semibold text-indigo-400
                           flex-shrink-0">
            {index + 1}
          </span>
          <span className="text-sm font-medium text-text-primary">{criterion.name}</span>
        </div>
        {open
          ? <ChevronUp   className="w-4 h-4 text-text-muted" />
          : <ChevronDown className="w-4 h-4 text-text-muted" />
        }
      </button>
      {open && criterion.description && (
        <div className="px-4 pb-3 border-t border-surface-3 animate-fade-in">
          <p className="text-sm text-text-secondary mt-2 leading-relaxed">
            {criterion.description}
          </p>
        </div>
      )}
    </div>
  );
}

export default function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [toast, setToast] = useState(null);

  const showToast = (type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3500);
  };

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['task', id],
    queryFn:  () => api.get(`/tasks/${id}`).then(r => r.data),
  });

  const { data: regData } = useQuery({
    queryKey: ['my-registrations'],
    queryFn:  () => api.get('/registrations/my').then(r => r.data),
  });

  const isRegistered = regData?.registrations?.some(
    r => r.task?._id === id || r.task?._id?.toString() === id
  );

  const regMutation = useMutation({
    mutationFn: () => api.post('/registrations', { taskId: id }),
    onSuccess:  () => {
      showToast('success', 'Registered! You can submit once the task moves to In Progress.');
      queryClient.invalidateQueries({ queryKey: ['my-registrations'] });
    },
    onError: (err) => showToast('error', err.response?.data?.error || 'Registration failed.'),
  });

  if (isLoading) return (
    <div className="page-container max-w-4xl">
      <SkeletonCard rows={5} />
    </div>
  );

  if (isError) return (
    <div className="page-container max-w-4xl">
      <div className="alert-error animate-enter">
        <AlertCircle className="w-4 h-4" />
        {error?.response?.data?.error || 'Task not found.'}
      </div>
    </div>
  );

  const task             = data?.task;
  const now              = new Date();
  const regDeadlinePassed = task ? new Date(task.registrationDeadline) < now : false;
  const canRegister      = task?.status === 'Open' && !regDeadlinePassed && !isRegistered;
  const canSubmit        = isRegistered && task?.status === 'In Progress';

  const submitDisabledReason = !isRegistered
    ? 'Register for this task first'
    : task?.status !== 'In Progress'
      ? `Submission opens when task moves to "In Progress"`
      : null;

  return (
    <div className="page-container max-w-4xl">

      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 animate-fade-in-up px-4 py-3 rounded-lg
                         border shadow-xl text-sm font-medium flex items-center gap-2
                         ${toast.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {toast.type === 'success'
            ? <CheckCircle2 className="w-4 h-4" />
            : <AlertCircle  className="w-4 h-4" />
          }
          {toast.msg}
        </div>
      )}

      {/* Back */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary
                   transition-colors mb-6"
      >
        <ChevronLeft className="w-4 h-4" /> Back
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Main content (2/3) ── */}
        <div className="lg:col-span-2 space-y-5">

          {/* Title card */}
          <div className="card">
            <div className="flex items-start gap-3 mb-4">
              <span className={`badge ${STATUS_BADGE[task?.status] || 'badge-gray'}`}>
                {task?.status}
              </span>
              <span className="badge badge-gray capitalize">{task?.submissionType}</span>
            </div>

            <h1 className="text-xl font-bold text-text-primary mb-2">
              {task?.title}
            </h1>

            {task?.company?.name && (
              <div className="flex items-center gap-1.5 text-sm text-text-secondary mb-4">
                <Building2 className="w-4 h-4 text-text-muted" />
                {task.company.name}
              </div>
            )}

            <div className="divider my-4" />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-text-muted mb-0.5 flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Register by
                </p>
                <p className="text-sm font-medium text-text-primary">
                  {task ? fmt(task.registrationDeadline) : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-0.5 flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Submit by
                </p>
                <p className="text-sm font-medium text-text-primary">
                  {task ? fmt(task.submissionDeadline) : '—'}
                </p>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="card">
            <h2 className="text-sm font-semibold text-text-primary mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-400" />
              Task Description
            </h2>
            <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">
              {task?.description}
            </p>
          </div>

          {/* Rubric */}
          {task?.rubric?.length > 0 && (
            <div className="card">
              <h2 className="text-sm font-semibold text-text-primary mb-3">
                Evaluation Criteria
                <span className="text-text-muted font-normal ml-1.5">
                  ({task.rubric.length} criteria · weights hidden)
                </span>
              </h2>
              <div className="space-y-2">
                {task.rubric.map((c, i) => (
                  <CriterionRow key={c._id || i} criterion={c} index={i} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Sidebar (1/3) ── */}
        <div className="space-y-4">
          <div className="card space-y-3 lg:sticky lg:top-20">
            <h2 className="text-sm font-semibold text-text-primary">Actions</h2>

            {/* Registration */}
            {isRegistered ? (
              <div className="flex items-center gap-2 bg-success-bg border border-success-border/40
                              rounded-md px-3 py-2.5">
                <CheckCircle2 className="w-4 h-4 text-success-text flex-shrink-0" />
                <span className="text-sm font-medium text-success-text">Registered</span>
              </div>
            ) : (
              <button
                onClick={() => regMutation.mutate()}
                disabled={!canRegister || regMutation.isPending}
                className="btn btn-primary w-full"
                title={
                  task?.status !== 'Open' ? 'Task not open for registration'
                  : regDeadlinePassed ? 'Registration deadline has passed'
                  : undefined
                }
              >
                {regMutation.isPending
                  ? <LoadingSpinner size="sm" />
                  : 'Register for Task'
                }
              </button>
            )}

            {/* Submission */}
            {submitDisabledReason ? (
              <div className="flex items-start gap-2 bg-surface-2 border border-surface-3
                              rounded-md px-3 py-2.5">
                <Lock className="w-3.5 h-3.5 text-text-muted mt-0.5 flex-shrink-0" />
                <p className="text-xs text-text-muted leading-relaxed">
                  {submitDisabledReason}
                </p>
              </div>
            ) : (
              <button
                onClick={() => navigate(`/student/submit/${task._id}`)}
                className="btn btn-secondary w-full"
              >
                <Send className="w-4 h-4" />
                Submit Solution
              </button>
            )}

            <div className="divider" />

            {/* Task meta */}
            <div className="space-y-2.5">
              {[
                { label: 'Category',        value: task?.category },
                { label: 'Submission type', value: task?.submissionType },
                { label: 'Criteria',        value: `${task?.rubric?.length || 0} criteria` },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between text-xs">
                  <span className="text-text-muted">{label}</span>
                  <span className="text-text-secondary font-medium capitalize">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
