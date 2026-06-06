import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';

const TaskDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['task', id],
    queryFn: () => api.get(`/tasks/${id}`).then((r) => r.data),
  });

  // Check if student is already registered
  const { data: registrationsData } = useQuery({
    queryKey: ['my-registrations'],
    queryFn: () => api.get('/registrations/my').then((r) => r.data),
  });

  const isRegistered = registrationsData?.registrations?.some(
    (r) => r.task?._id === id || r.task?._id?.toString() === id
  );

  const registrationMutation = useMutation({
    mutationFn: () => api.post('/registrations', { taskId: id }),
    onSuccess: () => {
      setRegSuccess('Successfully registered! You can now submit when the task is In Progress.');
      setRegError('');
      queryClient.invalidateQueries({ queryKey: ['my-registrations'] });
    },
    onError: (err) => {
      setRegError(err.response?.data?.error || 'Registration failed.');
    },
  });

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
  const regDeadlinePassed = task ? new Date(task.registrationDeadline) < now : false;
  const canRegister = task?.status === 'Open' && !regDeadlinePassed && !isRegistered;
  const isInProgress = task?.status === 'In Progress';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button onClick={() => navigate(-1)} className="text-sm text-gray-500 hover:text-gray-700 mb-6 flex items-center gap-1">
        ← Back
      </button>

      <div className="card mb-6">
        <div className="flex items-start justify-between flex-wrap gap-4 mb-4">
          <div>
            <span className="badge badge-blue mb-2">{task?.category}</span>
            <h1 className="text-2xl font-bold text-gray-900">{task?.title}</h1>
            {task?.company?.name && (
              <p className="text-gray-500 mt-1">Posted by {task.company.name}</p>
            )}
          </div>
          <div className="flex gap-3">
            {/* Register button */}
            {!isRegistered && (
              <div title={
                task?.status !== 'Open' ? 'Task is not open for registration' :
                regDeadlinePassed ? 'Registration deadline has passed' : ''
              }>
                <button
                  onClick={() => registrationMutation.mutate()}
                  disabled={!canRegister || registrationMutation.isPending}
                  className="btn-primary"
                >
                  {registrationMutation.isPending ? <LoadingSpinner size="sm" /> : 'Register'}
                </button>
              </div>
            )}
            {isRegistered && (
              <span className="badge badge-green text-sm px-3 py-1.5">✓ Registered</span>
            )}
            {/* Submit button */}
            <div title={!isRegistered ? 'Register first to submit' : !isInProgress ? 'Submission window not open' : ''}>
              <button
                onClick={() => navigate(`/student/submit/${task._id}`)}
                disabled={!isRegistered || !isInProgress}
                className="btn-secondary"
              >
                Submit Solution
              </button>
            </div>
          </div>
        </div>

        {regError && (
          <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-4">
            <p className="text-sm text-red-700">{regError}</p>
          </div>
        )}
        {regSuccess && (
          <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3 mb-4">
            <p className="text-sm text-green-700">{regSuccess}</p>
          </div>
        )}

        {/* Task Info */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-t border-b border-gray-100 mb-6">
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Status</p>
            <p className="text-sm font-medium text-gray-900">{task?.status}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Submission Type</p>
            <p className="text-sm font-medium text-gray-900 capitalize">{task?.submissionType}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Register by</p>
            <p className="text-sm font-medium text-gray-900">
              {task ? new Date(task.registrationDeadline).toLocaleDateString() : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Submit by</p>
            <p className="text-sm font-medium text-gray-900">
              {task ? new Date(task.submissionDeadline).toLocaleDateString() : '—'}
            </p>
          </div>
        </div>

        <div className="mb-6">
          <h2 className="text-base font-semibold text-gray-900 mb-2">Description</h2>
          <p className="text-gray-700 whitespace-pre-line leading-relaxed">{task?.description}</p>
        </div>
      </div>

      {/* Rubric (names only, no weights) */}
      <div className="card">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Evaluation Criteria</h2>
        <div className="space-y-3">
          {task?.rubric?.map((criterion, i) => (
            <div key={criterion._id || i} className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-medium text-gray-900 mb-1">{criterion.name}</h3>
              <p className="text-sm text-gray-600">{criterion.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TaskDetail;
