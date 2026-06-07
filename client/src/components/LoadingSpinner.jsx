/* ── Spinner ────────────────────────────────────────────── */
const LoadingSpinner = ({ size = 'md', className = '' }) => {
  const sizes = { sm: 'w-3.5 h-3.5 border-2', md: 'w-5 h-5 border-2', lg: 'w-8 h-8 border-[3px]' };
  return (
    <span
      className={`inline-block rounded-full border-surface-3 border-t-indigo-400 animate-spin ${sizes[size]} ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
};

/* ── Full-page loader ───────────────────────────────────── */
export const PageLoader = ({ text = 'Loading...' }) => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-surface">
    <LoadingSpinner size="lg" />
    <p className="text-sm text-text-secondary">{text}</p>
  </div>
);

/* ── Skeleton line ──────────────────────────────────────── */
export const SkeletonLine = ({ className = '' }) => (
  <div className={`skeleton h-4 rounded ${className}`} />
);

/* ── Skeleton card ──────────────────────────────────────── */
export const SkeletonCard = ({ rows = 3 }) => (
  <div className="card space-y-3 animate-enter">
    <SkeletonLine className="w-2/3 h-5" />
    {Array.from({ length: rows }).map((_, i) => (
      <SkeletonLine key={i} className={i === rows - 1 ? 'w-1/2' : 'w-full'} />
    ))}
  </div>
);

export default LoadingSpinner;
