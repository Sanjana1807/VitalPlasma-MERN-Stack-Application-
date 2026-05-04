const SkeletonCard = () => (
  <div className="animate-pulse rounded-xl border border-slate-200 p-4 dark:border-slate-700">
    <div className="mb-3 h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-700" />
    <div className="mb-2 h-3 w-full rounded bg-slate-200 dark:bg-slate-700" />
    <div className="h-3 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
  </div>
);

export default SkeletonCard;
