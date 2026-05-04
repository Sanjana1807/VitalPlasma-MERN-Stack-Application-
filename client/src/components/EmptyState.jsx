const EmptyState = ({ icon = "📭", title, message = "Nothing here yet" }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-12 text-center dark:border-ink-800 dark:bg-ink-900/40">
    <span className="mb-3 text-4xl opacity-70">{icon}</span>
    {title && <p className="mb-1 font-semibold text-slate-700 dark:text-slate-200">{title}</p>}
    <p className="text-sm text-slate-500">{message}</p>
  </div>
);

export default EmptyState;
