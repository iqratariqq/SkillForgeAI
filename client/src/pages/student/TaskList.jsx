import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';

const CATEGORIES = [
  'All',
  'Web Development',
  'Mobile Development',
  'Data Science',
  'Design',
  'Teaching',
  'Marketing',
  'Writing',
  'Finance',
  'Engineering',
  'Other',
];

const TaskList = () => {
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['tasks', category, page],
    queryFn: () =>
      api.get('/tasks', { params: { category: category || undefined, page } }).then((r) => r.data),
    keepPreviousData: true,
  });

  const tasks = data?.tasks || [];
  const totalPages = data?.totalPages || 1;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Browse Open Tasks</h1>
        <p className="text-gray-500 mt-1">Find and register for real business challenges</p>
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 flex-wrap mb-8">
        {CATEGORIES.map((cat) => {
          const isActive = cat === 'All' ? !category : category === cat;
          return (
            <button
              key={cat}
              onClick={() => {
                setCategory(cat === 'All' ? '' : cat);
                setPage(1);
              }}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-sky-600 text-white'
                  : 'bg-white border border-gray-300 text-gray-700 hover:border-sky-400'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner size="lg" text="Loading tasks..." />
        </div>
      ) : isError ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-700">{error?.response?.data?.error || 'Failed to load tasks.'}</p>
        </div>
      ) : tasks.length === 0 ? (
        <div className="card text-center py-16">
          <div className="text-5xl mb-4">🔍</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">No open tasks found</h2>
          <p className="text-gray-500">
            {category ? `No tasks in the "${category}" category right now.` : 'Check back soon for new tasks.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {tasks.map((task) => (
              <Link
                key={task._id}
                to={`/student/tasks/${task._id}`}
                className="card hover:shadow-md transition-shadow flex flex-col gap-3 cursor-pointer"
              >
                <div>
                  <span className="badge badge-blue text-xs mb-2">{task.category}</span>
                  <h3 className="font-semibold text-gray-900 line-clamp-2">{task.title}</h3>
                  {task.company?.name && (
                    <p className="text-sm text-gray-500 mt-1">by {task.company.name}</p>
                  )}
                </div>
                <div className="mt-auto pt-3 border-t border-gray-100 space-y-1">
                  <p className="text-xs text-gray-400">
                    <span className="font-medium text-gray-600">Register by:</span>{' '}
                    {new Date(task.registrationDeadline).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                  <p className="text-xs text-gray-400">
                    <span className="font-medium text-gray-600">Submit by:</span>{' '}
                    {new Date(task.submissionDeadline).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-10">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-secondary"
              >
                ← Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn-secondary"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default TaskList;
