import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';

const MAX_CHARS = 10000;

const SubmitTask = () => {
  const { id: taskId } = useParams();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [serverError, setServerError] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['task', taskId],
    queryFn: () => api.get(`/tasks/${taskId}`).then((r) => r.data),
  });

  const submitMutation = useMutation({
    mutationFn: (payload) => api.post('/submissions', payload),
    onSuccess: () => {
      navigate('/student/dashboard');
    },
    onError: (err) => {
      setServerError(err.response?.data?.error || 'Submission failed. Please try again.');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setServerError('');

    if (!text.trim()) {
      setServerError('Please enter your submission text.');
      return;
    }
    if (text.length > MAX_CHARS) {
      setServerError(`Text must be ${MAX_CHARS.toLocaleString()} characters or fewer.`);
      return;
    }

    submitMutation.mutate({ taskId, textContent: text });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading task..." />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-700">{error?.response?.data?.error || 'Task not found.'}</p>
        </div>
      </div>
    );
  }

  const task = data?.task;
  const now = new Date();
  const isWindowOpen = task?.status === 'In Progress' && new Date(task.submissionDeadline) > now;

  if (!isWindowOpen) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="card text-center py-12">
          <div className="text-4xl mb-4">⏰</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Submission window not open</h2>
          <p className="text-gray-600 mb-6">
            {task?.status === 'Open'
              ? 'The submission window opens after the registration deadline passes.'
              : `This task is currently "${task?.status}". Submissions are not accepted.`}
          </p>
          <button onClick={() => navigate(-1)} className="btn-secondary">
            ← Go back
          </button>
        </div>
      </div>
    );
  }

  const charsLeft = MAX_CHARS - text.length;
  const isNearLimit = charsLeft < 500;
  const isOverLimit = charsLeft < 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button onClick={() => navigate(-1)} className="text-sm text-gray-500 hover:text-gray-700 mb-6 flex items-center gap-1">
        ← Back
      </button>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Submit Your Solution</h1>
        <p className="text-gray-500 mt-1">
          <span className="font-medium">{task?.title}</span>
          {' · '}Submit by {new Date(task.submissionDeadline).toLocaleString()}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {serverError && (
          <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3">
            <p className="text-sm text-red-700">{serverError}</p>
          </div>
        )}

        <div className="card">
          <label htmlFor="submission-text" className="block text-sm font-medium text-gray-700 mb-2">
            Your submission
          </label>
          <textarea
            id="submission-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={18}
            maxLength={MAX_CHARS + 1}
            className={`input-field resize-y font-mono text-sm leading-relaxed ${isOverLimit ? 'border-red-400 focus:border-red-500 focus:ring-red-500' : ''}`}
            placeholder="Write your solution here..."
            aria-describedby="char-count"
          />
          <p
            id="char-count"
            className={`text-xs mt-2 text-right ${isOverLimit ? 'text-red-600 font-medium' : isNearLimit ? 'text-amber-600' : 'text-gray-400'}`}
          >
            {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
            {isOverLimit && ' — over limit!'}
          </p>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            This submission is final. You cannot edit or re-submit after sending.
          </p>
          <button
            type="submit"
            disabled={submitMutation.isPending || isOverLimit || !text.trim()}
            className="btn-primary"
          >
            {submitMutation.isPending ? (
              <><LoadingSpinner size="sm" /> Submitting...</>
            ) : (
              'Submit Solution'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SubmitTask;
