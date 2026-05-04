const StatCard = ({ label, value, icon, accent = "brand" }) => {
  const accentClass = {
    brand: "text-brand-500",
    emerald: "text-emerald-500",
    amber: "text-amber-500",
    rose: "text-rose-500"
  }[accent] || "text-brand-500";

  return (
    <div className="card-hover">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {icon && <span className="text-xl opacity-70">{icon}</span>}
      </div>
      <p className={`mt-2 text-3xl font-bold ${accentClass}`}>{value ?? "—"}</p>
    </div>
  );
};

export default StatCard;
