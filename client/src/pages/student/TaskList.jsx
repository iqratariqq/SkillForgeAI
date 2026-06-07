import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Building2, Calendar, Search, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react';
import api from '../../api/axios';
import { SkeletonCard } from '../../components/LoadingSpinner';

const CATEGORIES = [
  'All','Web Development','Mobile Development','Data Science','Design',
  'Teaching','Marketing','Writing','Finance','Engineering','Other',
];

const fmt = (date) =>
  new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export default function TaskList() {
  const [category, setCategory] = useState('');
  const [page,     setPage]     = useState(1);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['tasks', category, page],
    queryFn:  () => api.get('/tasks', { params: { category: category || undefined, page } })
                       .then(r => r.data),
  });

  const tasks      = data?.tasks      || [];
  const totalPages = data?.totalPages || 1;

  return (
    <div className="page-container">

      {/* Header */}
      <div className="page-header flex items-center justify-between">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Search className="w-6 h-6 text-indigo-400" />
            Browse Tasks
          </h1>
          <p className="page-subtitle">Find and register for real business challenges</p>
        </div>
        {data?.total != null && (
          <span className="badge badge-gray">{data.total} open tasks</span>
        )}
      </div>

      {/* Category filter pills */}
      <div className="flex gap-2 flex-wrap mb-8">
        {CATEGORIES.map(cat => {
          const active = cat === 'All' ? !category : category === cat;
          return (
            <button
              key={cat}
              onClick={() => { setCategory(cat === 'All' ? '' : cat); setPage(1); }}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-150
                ${active
                  ? 'bg-indigo-600 text-white border border-indigo-500'
                  : 'bg-surface-2 border border-surface-3 text-text-secondary hover:text-text-primary hover:border-[#484f58]'
                }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => <SkeletonCard key={i} rows={3} />)}
        </div>
      ) : isError ? (
        <div className="alert-error animate-enter">
          <AlertCircle className="w-4 h-4" />
          {error?.response?.data?.error || 'Failed to load tasks.'}
        </div>
      ) : tasks.length === 0 ? (
        <div className="empty-state animate-enter">
          <Search className="empty-state-icon" />
          <p className="empty-state-title">No open tasks found</p>
          <p className="empty-state-desc">
            {category ? `No tasks in "${category}" right now.` : 'Check back soon for new challenges.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {tasks.map(task => (
              <Link
                key={task._id}
                to={`/student/tasks/${task._id}`}
                className="card-hover flex flex-col gap-3 p-5 animate-enter"
              >
                {/* Category + title */}
                <div>
                  <span className="badge badge-indigo mb-2">{task.category}</span>
                  <h3 className="font-semibold text-text-primary text-sm line-clamp-2 leading-snug">
                    {task.title}
                  </h3>
                </div>

                {/* Company */}
                {task.company?.name && (
                  <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <Building2 className="w-3.5 h-3.5 text-text-muted" />
                    {task.company.name}
                  </div>
                )}

                {/* Deadlines */}
                <div className="mt-auto pt-3 border-t border-surface-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <Calendar className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />
                    <span>
                      <span className="text-text-muted">Register by </span>
                      {fmt(task.registrationDeadline)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <Calendar className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />
                    <span>
                      <span className="text-text-muted">Submit by </span>
                      {fmt(task.submissionDeadline)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-10">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn btn-secondary btn-sm"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <span className="text-sm text-text-secondary">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn btn-secondary btn-sm"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
