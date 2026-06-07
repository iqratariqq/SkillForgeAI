import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award, Download, Share2, ExternalLink, Copy,
  CheckCircle, AlertCircle, Trophy, BarChart2,
  Calendar, Building2, Zap, ShieldCheck,
} from 'lucide-react';
import { useMyPassports } from '../../hooks/usePassport.js';
import { useStudentProfile } from '../../hooks/useProfile.js';
import LoadingSpinner, { SkeletonCard } from '../../components/LoadingSpinner';

/* ─── helpers ───────────────────────────────────────────── */
const fmt = (d) =>
  new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const scoreColor = (s) =>
  s >= 8 ? '#3fb950' : s >= 5 ? '#d29922' : '#f85149';

const scoreLabel = (s) =>
  s >= 8 ? 'Excellent' : s >= 6 ? 'Good' : s >= 4 ? 'Average' : 'Needs Work';

/* ─── Score ring (SVG) ──────────────────────────────────── */
function ScoreRing({ score, size = 56 }) {
  const r    = size * 0.4;
  const circ = 2 * Math.PI * r;
  const pct  = Math.min(Math.max(score, 0), 10) / 10;
  const dash = pct * circ;
  const color = scoreColor(score);

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}
           className="-rotate-90 absolute inset-0">
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#30363d" strokeWidth={size*0.1} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={size*0.1}
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xs font-bold leading-none" style={{ color }}>
          {score.toFixed(1)}
        </span>
      </div>
    </div>
  );
}

/* ─── Passport card (screen) ────────────────────────────── */
function PassportCard({ passport, onCopy, copied }) {
  const url = `${window.location.origin}/passport/${passport.nanoid}`;

  return (
    <div className="card-hover p-5 animate-enter">
      <div className="flex items-start gap-4">
        <ScoreRing score={passport.weightedScore} size={56} />

        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-text-primary text-sm truncate">
            {passport.snapshot?.taskTitle}
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-text-secondary mt-0.5">
            <Building2 className="w-3 h-3 text-text-muted" />
            {passport.snapshot?.companyName || 'Company'}
          </div>

          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <span className="badge badge-indigo">{passport.snapshot?.taskCategory}</span>
            <span className="text-xs text-text-muted flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {fmt(passport.snapshot?.evaluationDate || passport.generatedAt)}
            </span>
            <span className="text-xs font-medium" style={{ color: scoreColor(passport.weightedScore) }}>
              {scoreLabel(passport.weightedScore)}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          <Link to={`/passport/${passport.nanoid}`} target="_blank"
            className="btn btn-ghost btn-sm">
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            onClick={() => onCopy(passport.nanoid, url)}
            className="btn btn-ghost btn-sm"
            title="Copy link"
          >
            {copied === passport.nanoid
              ? <CheckCircle className="w-3.5 h-3.5 text-success-text" />
              : <Copy className="w-3.5 h-3.5" />
            }
          </button>
        </div>
      </div>

      {/* Score bar */}
      <div className="mt-3 score-bar-track">
        <div className="score-bar-fill"
          style={{
            width: `${(passport.weightedScore / 10) * 100}%`,
            backgroundColor: scoreColor(passport.weightedScore),
          }}
        />
      </div>
    </div>
  );
}

/* ─── PDF template (hidden, white bg) ──────────────────── */
function PdfTemplate({ passports, profile, avgScore, pdfRef }) {
  return (
    <div
      ref={pdfRef}
      className="fixed left-[-9999px] top-0 bg-white text-gray-900"
      style={{ width: 794, fontFamily: 'Inter, system-ui, sans-serif', padding: 40 }}
      aria-hidden="true"
    >
      {/* PDF Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        paddingBottom: 20, borderBottom: '2px solid #e5e7eb', marginBottom: 24,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 6, background: '#6366f1',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ color: '#fff', fontWeight: 800, fontSize: 16 }}>S</span>
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16, color: '#111' }}>SkillForge AI</div>
            <div style={{ fontSize: 10, color: '#6b7280' }}>Verified Skill Portfolio</div>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: '#111' }}>
            {profile?.fullName || 'Student'}
          </div>
          {profile?.fieldOfInterest && (
            <div style={{ fontSize: 11, color: '#6366f1', marginTop: 2 }}>
              {profile.fieldOfInterest}
            </div>
          )}
          <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 2 }}>
            Generated {fmt(new Date())}
          </div>
        </div>
      </div>

      {/* Summary row */}
      <div style={{
        display: 'flex', gap: 16, marginBottom: 28,
      }}>
        {[
          { label: 'Tasks Completed', value: passports.length },
          { label: 'Average Score',   value: `${avgScore.toFixed(2)}/10` },
          { label: 'Passports Earned', value: passports.length },
        ].map(({ label, value }) => (
          <div key={label} style={{
            flex: 1, background: '#f3f4f6', borderRadius: 8, padding: '12px 16px',
            border: '1px solid #e5e7eb',
          }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#6366f1' }}>{value}</div>
            <div style={{ fontSize: 10, color: '#6b7280', marginTop: 2 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Each passport */}
      {passports.map((p, index) => (
        <div key={p.nanoid} style={{
          border: '1px solid #e5e7eb', borderRadius: 10, padding: '20px 24px',
          marginBottom: 20, pageBreakInside: 'avoid',
          borderLeft: `4px solid ${scoreColor(p.weightedScore)}`,
        }}>
          {/* Passport header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: '#111', marginBottom: 3 }}>
                {p.snapshot?.taskTitle}
              </div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>
                {p.snapshot?.companyName} · {p.snapshot?.taskCategory}
              </div>
              <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 4 }}>
                Evaluated {fmt(p.snapshot?.evaluationDate || p.generatedAt)}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 28, fontWeight: 800, color: scoreColor(p.weightedScore), lineHeight: 1 }}>
                {p.weightedScore.toFixed(2)}
              </div>
              <div style={{ fontSize: 10, color: '#9ca3af' }}>/ 10</div>
              <div style={{ fontSize: 10, color: scoreColor(p.weightedScore), fontWeight: 600, marginTop: 2 }}>
                {scoreLabel(p.weightedScore)}
              </div>
            </div>
          </div>

          {/* Criteria */}
          {p.criterionResults?.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 10, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
                Criterion Breakdown
              </div>
              {p.criterionResults.map((cr) => (
                <div key={cr.criterionName} style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                    <span style={{ fontSize: 11, color: '#374151', fontWeight: 500 }}>{cr.criterionName}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: scoreColor(cr.score) }}>
                      {cr.score.toFixed(1)}
                    </span>
                  </div>
                  <div style={{ height: 5, background: '#e5e7eb', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{
                      height: '100%', borderRadius: 3,
                      width: `${(cr.score / 10) * 100}%`,
                      background: scoreColor(cr.score),
                    }} />
                  </div>
                  {cr.justification && (
                    <div style={{ fontSize: 10, color: '#6b7280', marginTop: 3, lineHeight: 1.5 }}>
                      {cr.justification}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* AI Feedback */}
          {p.feedback && (
            <div style={{ background: '#f9fafb', borderRadius: 6, padding: '10px 12px', border: '1px solid #e5e7eb' }}>
              <div style={{ fontSize: 10, fontWeight: 600, color: '#6b7280', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                AI Feedback
              </div>
              <div style={{ fontSize: 11, color: '#374151', lineHeight: 1.6 }}>{p.feedback}</div>
            </div>
          )}

          {/* Verification footer */}
          <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 9, color: '#9ca3af' }}>
              Verified by SkillForge AI
            </span>
            <span style={{ fontSize: 9, color: '#9ca3af' }}>
              skillforge.ai/passport/{p.nanoid}
            </span>
          </div>
        </div>
      ))}

      {/* PDF Footer */}
      <div style={{
        marginTop: 24, paddingTop: 16, borderTop: '1px solid #e5e7eb',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <span style={{ fontSize: 9, color: '#9ca3af' }}>
          SkillForge AI — AI-Verified Skill Passports
        </span>
        <span style={{ fontSize: 9, color: '#9ca3af' }}>
          Confidential · {fmt(new Date())}
        </span>
      </div>
    </div>
  );
}

/* ─── Main page ─────────────────────────────────────────── */
export default function MyPassports() {
  const { data: passportData, isLoading: ppLoading, isError } = useMyPassports();
  const { data: profileData } = useStudentProfile();
  const [copied,      setCopied]      = useState(null);
  const [generating,  setGenerating]  = useState(false);
  const pdfRef = useRef(null);

  const passports = passportData?.passports || [];
  const profile   = profileData?.profile;

  const avgScore = passports.length
    ? passports.reduce((s, p) => s + p.weightedScore, 0) / passports.length
    : 0;

  const best = passports.length
    ? passports.reduce((a, b) => a.weightedScore > b.weightedScore ? a : b, passports[0])
    : null;

  /* Copy link to clipboard */
  const handleCopy = (nanoid, url) => {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(nanoid);
      setTimeout(() => setCopied(null), 2000);
    });
  };

  /* Generate PDF using jsPDF + html2canvas */
  const handleDownload = async () => {
    if (!passports.length || !pdfRef.current) return;
    setGenerating(true);
    try {
      const { default: jsPDF } = await import('jspdf');
      const { default: html2canvas } = await import('html2canvas');

      const el = pdfRef.current;
      const canvas = await html2canvas(el, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf     = new jsPDF('p', 'pt', 'a4');
      const pageW   = pdf.internal.pageSize.getWidth();
      const pageH   = pdf.internal.pageSize.getHeight();
      const imgW    = pageW;
      const imgH    = (canvas.height * imgW) / canvas.width;

      let yOffset = 0;
      let remaining = imgH;

      while (remaining > 0) {
        pdf.addImage(imgData, 'PNG', 0, -yOffset, imgW, imgH);
        remaining -= pageH;
        yOffset   += pageH;
        if (remaining > 0) pdf.addPage();
      }

      const filename = `${(profile?.fullName || 'student').replace(/\s+/g, '-')}-skill-portfolio.pdf`;
      pdf.save(filename);
    } catch (err) {
      console.error('PDF generation failed:', err);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="page-container max-w-4xl">

      {/* Header */}
      <div className="page-header flex items-start justify-between gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Award className="w-6 h-6 text-indigo-400" />
            My Skill Passports
          </h1>
          <p className="page-subtitle">
            Your verified skills portfolio — earned through real work
          </p>
        </div>

        {passports.length > 0 && (
          <button
            onClick={handleDownload}
            disabled={generating}
            className="btn btn-primary flex-shrink-0"
          >
            {generating
              ? <><LoadingSpinner size="sm" /> Generating PDF…</>
              : <><Download className="w-4 h-4" /> Download Portfolio</>
            }
          </button>
        )}
      </div>

      {ppLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => <SkeletonCard key={i} rows={3} />)}
        </div>
      ) : isError ? (
        <div className="alert-error animate-enter">
          <AlertCircle className="w-4 h-4" /> Failed to load passports.
        </div>
      ) : passports.length === 0 ? (
        <div className="empty-state animate-enter">
          <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/20
                          flex items-center justify-center">
            <Award className="w-8 h-8 text-indigo-400" />
          </div>
          <p className="empty-state-title">No Skill Passports yet</p>
          <p className="empty-state-desc">
            Complete a task and get AI-evaluated to earn your first Skill Passport
          </p>
          <Link to="/student/tasks" className="btn btn-primary">
            Browse Tasks
          </Link>
        </div>
      ) : (
        <>
          {/* Summary stats */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="card-accent p-5 text-center animate-enter">
              <p className="text-3xl font-bold text-indigo-400">{passports.length}</p>
              <p className="text-xs text-text-secondary mt-1">Passports Earned</p>
            </div>
            <div className="card-accent p-5 text-center animate-enter">
              <p className="text-3xl font-bold"
                style={{ color: scoreColor(avgScore) }}>
                {avgScore.toFixed(2)}
              </p>
              <p className="text-xs text-text-secondary mt-1">Average Score</p>
            </div>
            <div className="card-accent p-5 text-center animate-enter">
              <p className="text-3xl font-bold text-success-text">
                {best ? best.weightedScore.toFixed(2) : '—'}
              </p>
              <p className="text-xs text-text-secondary mt-1">Best Score</p>
            </div>
          </div>

          {/* Passport list */}
          <div className="space-y-3">
            {passports.map(p => (
              <PassportCard
                key={p.nanoid}
                passport={p}
                onCopy={handleCopy}
                copied={copied}
              />
            ))}
          </div>
        </>
      )}

      {/* Hidden PDF template — rendered off-screen */}
      {passports.length > 0 && (
        <PdfTemplate
          passports={passports}
          profile={profile}
          avgScore={avgScore}
          pdfRef={pdfRef}
        />
      )}
    </div>
  );
}
