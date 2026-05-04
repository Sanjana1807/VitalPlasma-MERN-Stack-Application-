const UrgencyBadge = ({ level }) => {
  const map = {
    critical: "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400",
    high: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
    normal: "bg-slate-100 text-slate-600 dark:bg-ink-800 dark:text-slate-300"
  };
  return <span className={`pill capitalize ${map[level] || map.normal}`}>{level || "—"}</span>;
};

export default UrgencyBadge;
