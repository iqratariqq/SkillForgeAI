import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ShieldCheck, Zap, User, Building2, Calendar, Award } from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';

const fmt = (date) =>
  new Date(date).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' });

/* ── Score helpers ──────────────────────────────────────── */
const scoreColor = (s) =>
  s >= 8 ? 'text-success-text' : s >= 5 ? 'text-warning-text' : 'text-danger-text';

const scoreBg = (s) =>
  s >= 8
    ? 'bg-success-bg border-success-border/40'
    : s >= 5
      ? 'bg-warning-bg border-warning-border/40'
      : 'bg-danger-bg border-danger-border/40';

const barColor = (s) =>
  s >= 8 ? 'bg-success-text' : s >= 5 ? 'bg-warning-text' : 'bg-danger-text';

/* ── Score ring (SVG circle) ────────────────────────────── */
function ScoreRing({ score }) {
  const pct    = Math.min(Math.max(score, 0), 10) / 10;
  const r      = 42;
  const circ   = 2 * Math.PI * r;
  const dash   = pct * circ;
  const color  = score >= 8 ? '#3fb950' : score >= 5 ? '#d29922' : '#f85149';

  return (
    <div className="relative w-28 h-28 flex items-center justify-center">
      <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#30363d" strokeWidth="8" />
        <circle
          cx="50" cy="50" r={r} fill="none"
          stroke={color} strokeWidth="8"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.8s ease-out' }}
        />
      </svg>
      <div className="text-center z-10">
        <p className="text-2xl font-bold" style={{ color }}>{score.toFixed(2)}</p>
        <p className="text-xs text-text-muted leading-none">/ 10</p>
      </div>
    </div>
  );
}

export default function PassportPage() {
  const { nanoid } = useParams();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['passport', nanoid],
    queryFn:  () => api.get(`/passport/${nanoid}`).then(r => r.data.passport),
    retry: false,
  });

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-surface">
      <div className="flex flex-col items-center gap-3">
        <LoadingSpinner size="lg" />
        <p className="text-sm text-text-secondary">Loading Skill Passport...</p>
      </div>
    </div>
  );

  if (isError || !data) return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-4">
      <div className="card-accent max-w-sm w-full text-center p-8 animate-scale-in">
        <ShieldCheck className="w-10 h-10 text-text-muted mx-auto mb-4" />
        <h1 className="text-xl font-bold text-text-primary mb-2">Passport Not Found</h1>
        <p className="text-sm text-text-secondary mb-6">
          This Skill Passport doesn't exist or has been set to private.
        </p>
        <Link to="/" className="btn btn-secondary">Go Home</Link>
      </div>
    </div>
  );

  const score = typeof data.weightedScore === 'number' ? data.weightedScore : 0;

  return (
    <div className="min-h-screen bg-surface py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-4">

        {/* ── Header card ── */}
        <div className="card-accent p-7 animate-enter">

          {/* Brand */}
          <div className="flex items-center gap-2 mb-6">
            <div className="w-6 h-6 rounded-md bg-indigo-600 flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-xs font-semibold text-text-secondary">SkillForge AI</span>
            <span className="badge badge-indigo ml-auto">
              <ShieldCheck className="w-3 h-3" />
              Verified
            </span>
          </div>

          {/* Task title */}
          <h1 className="text-xl font-bold text-text-primary mb-1">
            {data.snapshot?.taskTitle || 'Task'}
          </h1>

          {data.snapshot?.companyName && (
            <div className="flex items-center gap-1.5 text-sm text-text-secondary mb-5">
              <Building2 className="w-3.5 h-3.5 text-text-muted" />
              {data.snapshot.companyName}
              {data.snapshot?.taskCategory && (
                <span className="badge badge-gray ml-2">{data.snapshot.taskCategory}</span>
              )}
            </div>
          )}

          {/* Student + score */}
          <div className="flex items-center justify-between gap-4 bg-surface-2 rounded-lg
                          border border-surface-3 p-4">
            <div>
              <p className="text-xs text-text-muted mb-1 flex items-center gap-1">
                <User className="w-3 h-3" /> Submitted by
              </p>
              <p className="font-semibold text-text-primary text-lg">
                {data.snapshot?.studentName || 'Student'}
              </p>
              {data.snapshot?.submissionDate && (
                <p className="text-xs text-text-muted mt-1 flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {fmt(data.snapshot.submissionDate)}
                </p>
              )}
            </div>
            <ScoreRing score={score} />
          </div>
        </div>

        {/* ── Criterion breakdown ── */}
        {data.criterionResults?.length > 0 && (
          <div className="card animate-enter">
            <h2 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
              <Award className="w-4 h-4 text-indigo-400" />
              Criterion Breakdown
            </h2>
            <div className="space-y-3">
              {data.criterionResults.map((cr, i) => (
                <div key={i} className={`border rounded-lg p-4 ${scoreBg(cr.score)} animate-enter`}>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-text-primary">{cr.criterionName}</p>
                    <span className={`text-lg font-bold tabular-nums ${scoreColor(cr.score)}`}>
                      {cr.score.toFixed(1)}
                      <span className="text-xs font-normal opacity-60">/10</span>
                    </span>
                  </div>
                  {/* Score bar */}
                  <div className="score-bar-track mb-2">
                    <div
                      className={`score-bar-fill ${barColor(cr.score)}`}
                      style={{ width: `${(cr.score / 10) * 100}%` }}
                    />
                  </div>
                  {cr.justification && (
                    <p className="text-xs text-text-secondary leading-relaxed">
                      {cr.justification}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── AI Feedback ── */}
        {data.feedback && (
          <div className="card animate-enter">
            <h2 className="text-sm font-semibold text-text-primary mb-3">AI Feedback</h2>
            <p className="text-sm text-text-secondary leading-relaxed">{data.feedback}</p>
          </div>
        )}

        {/* ── Footer ── */}
        <div className="flex items-center justify-between text-xs text-text-muted px-1 pb-4">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
            <span>Verified by <span className="text-indigo-400 font-medium">SkillForge AI</span></span>
          </div>
          {data.snapshot?.evaluationDate && (
            <span>Evaluated {fmt(data.snapshot.evaluationDate)}</span>
          )}
        </div>
      </div>
    </div>
  );
}
