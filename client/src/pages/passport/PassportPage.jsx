import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/axios';

const PassportPage = () => {
  const { nanoid } = useParams();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['passport', nanoid],
    queryFn: () => api.get(`/passport/${nanoid}`).then(r => r.data.passport),
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-600 mx-auto mb-4" />
          <p className="text-gray-500">Loading Skill Passport...</p>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md px-4">
          <div className="text-6xl mb-4">🔒</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Passport Not Found</h1>
          <p className="text-gray-500 mb-6">
            This Skill Passport doesn't exist or has been set to private.
          </p>
          <Link to="/" className="btn-primary">Go Home</Link>
        </div>
      </div>
    );
  }

  const overallScore = typeof data.weightedScore === 'number'
    ? data.weightedScore.toFixed(2)
    : '—';

  const scoreColor = (score) => {
    if (score >= 8) return 'text-green-600';
    if (score >= 5) return 'text-yellow-600';
    return 'text-red-500';
  };

  const scoreBg = (score) => {
    if (score >= 8) return 'bg-green-50 border-green-200';
    if (score >= 5) return 'bg-yellow-50 border-yellow-200';
    return 'bg-red-50 border-red-200';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 to-indigo-50 py-10 px-4">
      <div className="max-w-2xl mx-auto">

        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 mb-6">
          <div className="flex items-center gap-3 mb-6">
            <span className="text-3xl">⚡</span>
            <div>
              <p className="text-xs font-semibold text-sky-600 uppercase tracking-widest">SkillForge AI</p>
              <p className="text-xs text-gray-400">Verified Skill Passport</p>
            </div>
          </div>

          <h1 className="text-2xl font-bold text-gray-900 mb-1">
            {data.snapshot?.taskTitle || 'Task'}
          </h1>
          <p className="text-gray-500 text-sm mb-6">
            Issued by <span className="font-semibold text-gray-700">{data.snapshot?.companyName || 'Company'}</span>
            {data.snapshot?.taskCategory && (
              <span className="ml-2 inline-block px-2 py-0.5 bg-sky-100 text-sky-700 text-xs rounded-full">
                {data.snapshot.taskCategory}
              </span>
            )}
          </p>

          {/* Student info + Overall score */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Submitted by</p>
              <p className="font-semibold text-gray-900 text-lg">
                {data.snapshot?.studentName || 'Student'}
              </p>
              {data.snapshot?.submissionDate && (
                <p className="text-xs text-gray-400 mt-1">
                  {new Date(data.snapshot.submissionDate).toLocaleDateString('en-US', {
                    year: 'numeric', month: 'long', day: 'numeric',
                  })}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400 mb-1">Overall Score</p>
              <p className={`text-4xl font-bold ${scoreColor(parseFloat(overallScore))}`}>
                {overallScore}
              </p>
              <p className="text-xs text-gray-400">out of 10</p>
            </div>
          </div>
        </div>

        {/* Criterion Scores */}
        {data.criterionResults && data.criterionResults.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6">
            <h2 className="font-semibold text-gray-900 mb-4 text-sm uppercase tracking-wide">
              Criterion Breakdown
            </h2>
            <div className="space-y-3">
              {data.criterionResults.map((cr, i) => (
                <div key={i} className={`border rounded-xl p-4 ${scoreBg(cr.score)}`}>
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-medium text-gray-800 text-sm">{cr.criterionName}</p>
                    <span className={`font-bold text-lg ${scoreColor(cr.score)}`}>
                      {cr.score.toFixed(1)}
                    </span>
                  </div>
                  {/* Score bar */}
                  <div className="w-full bg-gray-200 rounded-full h-1.5 mb-2">
                    <div
                      className={`h-1.5 rounded-full ${cr.score >= 8 ? 'bg-green-500' : cr.score >= 5 ? 'bg-yellow-500' : 'bg-red-400'}`}
                      style={{ width: `${(cr.score / 10) * 100}%` }}
                    />
                  </div>
                  {cr.justification && (
                    <p className="text-xs text-gray-600 leading-relaxed">{cr.justification}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AI Feedback */}
        {data.feedback && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6">
            <h2 className="font-semibold text-gray-900 mb-3 text-sm uppercase tracking-wide">
              AI Feedback
            </h2>
            <p className="text-gray-700 leading-relaxed text-sm">{data.feedback}</p>
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-xs text-gray-400">
          <p>
            Evaluated on{' '}
            {data.snapshot?.evaluationDate
              ? new Date(data.snapshot.evaluationDate).toLocaleDateString('en-US', {
                  year: 'numeric', month: 'long', day: 'numeric',
                })
              : '—'}
          </p>
          <p className="mt-1">
            Verified by <span className="font-medium text-sky-600">SkillForge AI</span> · passport/{nanoid}
          </p>
        </div>
      </div>
    </div>
  );
};

export default PassportPage;
