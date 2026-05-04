const Toast = ({ toast }) => {
  if (!toast) return null;
  const styles = {
    error: "bg-rose-600",
    success: "bg-emerald-600",
    info: "bg-slate-900 dark:bg-ink-800"
  };
  const cls = styles[toast.type] || styles.info;
  return (
    <div className="pointer-events-none fixed right-4 top-20 z-50 animate-slide-up">
      <div className={`rounded-2xl px-4 py-2.5 text-sm font-medium text-white shadow-lg ${cls}`}>{toast.message}</div>
    </div>
  );
};

export default Toast;
