import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  ChevronLeft, Send, AlertCircle, Clock,
  ListChecks, FileText, CheckCircle2,
} from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner, { SkeletonCard } from '../../components/LoadingSpinner';

const MAX_CHARS = 10000;

const fmt = (date) =>
  new Date(date).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

export default function SubmitTask() {
  const { id: taskId } = useParams();
  const navigate = useNavigate();
  const [text,  setText]       = useState('');
  const [error, setError]      = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['task', taskId],
    queryFn:  () => api.get(`/tasks/${taskId}`).then(r => r.data),
  });

  const submitMutation = useMutation({
    mutationFn: (payload) => api.post('/submissions', payload),
    onSuccess:  () => navigate('/student/dashboard'),
    onError:    (err) => setError(err.response?.data?.error || 'Submission failed.'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!text.trim()) { setError('Please enter your solution.'); return; }
    if (text.length > MAX_CHARS) { setError('Text exceeds 10,000 character limit.'); return; }
    submitMutation.mutate({ taskId, textContent: text });
  };

  const task       = data?.task;
  const charsUsed  = text.length;
  const charsLeft  = MAX_CHARS - charsUsed;
  const isOver     = charsLeft < 0;
  const isNear     = !isOver && charsLeft < 500;
  const charColor  = isOver ? 'text-danger-text' : isNear ? 'text-warning-text' : 'text-text-muted';
  const windowOpen = task?.status === 'In Progress' && task?.submissionDeadline > new Date().toISOString();

  if (isLoading) return (
    <div className="page-container max-w-5xl">
      <SkeletonCard rows={5} />
    </div>
  );

  if (isError || !task) return (
    <div className="page-container max-w-5xl">
      <div className="alert-error animate-enter">
        <AlertCircle className="w-4 h-4" /> Task not found.
      </div>
    </div>
  );

  if (!windowOpen) return (
    <div className="page-container max-w-2xl">
      <div className="card text-center py-14 animate-scale-in">
        <Clock className="w-10 h-10 text-warning-text mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-text-primary mb-2">
          Submission window not open
        </h2>
        <p className="text-sm text-text-secondary mb-6 max-w-xs mx-auto">
          {task.status === 'Open'
            ? 'The submission window opens after the registration deadline passes.'
            : `This task is "${task.status}". Submissions are not being accepted.`}
        </p>
        <button onClick={() => navigate(-1)} className="btn btn-secondary">
          <ChevronLeft className="w-4 h-4" /> Go back
        </button>
      </div>
    </div>
  );

  return (
    <div className="page-container max-w-6xl">

      {/* Header */}
      <div className="page-header">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary
                     transition-colors mb-4"
        >
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="page-title flex items-center gap-2">
          <Send className="w-5 h-5 text-indigo-400" />
          Submit Your Solution
        </h1>
        <p className="page-subtitle">
          {task.title}
          <span className="text-text-muted"> · Due {fmt(task.submissionDeadline)}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Left sidebar: task context ── */}
        <div className="space-y-4">

          {/* Task summary */}
          <div className="card space-y-3">
            <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-400" />
              Task Summary
            </h2>
            <p className="text-xs text-text-secondary leading-relaxed line-clamp-6">
              {task.description}
            </p>
          </div>

          {/* Rubric */}
          {task.rubric?.length > 0 && (
            <div className="card space-y-2">
              <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-indigo-400" />
                Criteria
              </h2>
              {task.rubric.map((c, i) => (
                <div key={c._id || i}
                     className="flex items-start gap-2 py-1.5">
                  <span className="w-4 h-4 rounded-full bg-indigo-500/10 border border-indigo-500/20
                                   flex items-center justify-center text-[10px] font-bold text-indigo-400
                                   flex-shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span className="text-xs text-text-secondary">{c.name}</span>
                </div>
              ))}
            </div>
          )}

          {/* Final warning */}
          <div className="alert-warning text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>This submission is final. You cannot edit or re-submit after sending.</span>
          </div>
        </div>

        {/* ── Right: submission form (2/3) ── */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="card space-y-4 h-full flex flex-col">
            <div className="flex items-center justify-between">
              <label htmlFor="submission-text" className="text-sm font-semibold text-text-primary">
                Your Solution
              </label>
              <span className={`text-xs tabular-nums ${charColor}`}>
                {charsUsed.toLocaleString()} / {MAX_CHARS.toLocaleString()}
              </span>
            </div>

            {/* Character bar */}
            <div className="score-bar-track -mt-2">
              <div
                className={`score-bar-fill transition-all duration-200
                  ${isOver ? 'bg-danger-text' : isNear ? 'bg-warning-text' : 'bg-indigo-500'}`}
                style={{ width: `${Math.min((charsUsed / MAX_CHARS) * 100, 100)}%` }}
              />
            </div>

            {error && (
              <div className="alert-error animate-fade-in">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
            )}

            <textarea
              id="submission-text"
              value={text}
              onChange={e => { setText(e.target.value); setError(''); }}
              rows={20}
              className={`input-field resize-none font-mono text-sm leading-relaxed flex-1
                ${isOver ? 'border-danger-border focus:border-danger-text focus:ring-danger-text/30' : ''}`}
              placeholder="Write your solution here. Be thorough — AI will evaluate it against all criteria..."
              aria-describedby="char-info"
            />

            {/* Confirm checkbox */}
            <label className="flex items-start gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                className="w-4 h-4 mt-0.5 accent-indigo-500 flex-shrink-0"
                checked={confirmed}
                onChange={e => setConfirmed(e.target.checked)}
              />
              <span className="text-xs text-text-secondary group-hover:text-text-primary transition-colors">
                I confirm this is my final submission and I cannot make changes after sending.
              </span>
            </label>

            <div className="flex items-center justify-end gap-3 pt-1 border-t border-surface-3">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitMutation.isPending || isOver || !text.trim() || !confirmed}
                className="btn btn-primary"
              >
                {submitMutation.isPending
                  ? <LoadingSpinner size="sm" />
                  : <><CheckCircle2 className="w-4 h-4" /> Submit Solution</>
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
