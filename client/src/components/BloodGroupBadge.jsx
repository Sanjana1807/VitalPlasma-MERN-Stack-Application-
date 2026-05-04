const BloodGroupBadge = ({ group }) => {
  if (!group) return <span className="pill bg-slate-100 text-slate-500 dark:bg-ink-800">—</span>;
  return (
    <span className="pill bg-rose-50 font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">{group}</span>
  );
};

export default BloodGroupBadge;
