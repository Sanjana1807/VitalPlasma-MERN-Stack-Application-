const Spinner = ({ label = "Loading...", inline = false }) => (
  <span className={`inline-flex items-center gap-2 text-sm ${inline ? "" : "text-slate-500"}`}>
    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-70" />
    {label}
  </span>
);

export default Spinner;
