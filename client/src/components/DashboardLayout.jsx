import Sidebar from "./Sidebar";

const DashboardLayout = ({ title, subtitle, actions, children }) => (
  <div className="mx-auto max-w-7xl px-4 py-6 md:px-6">
    <div className="flex flex-col gap-6 md:flex-row">
      <Sidebar />
      <main className="min-w-0 flex-1 animate-fade-in">
        {(title || actions) && (
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              {title && <h1 className="text-2xl font-bold tracking-tight">{title}</h1>}
              {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
          </div>
        )}
        <div className="space-y-5">{children}</div>
      </main>
    </div>
  </div>
);

export default DashboardLayout;
