import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Sidebar = () => {
  const { user } = useAuth();
  const linksByRole = {
    donor: [
      { to: "/donor/dashboard", label: "Dashboard", icon: "🏠" },
      { to: "/donor/profile", label: "My Profile", icon: "👤" },
      { to: "/donor/history", label: "Donation History", icon: "📋" }
    ],
    hospital: [
      { to: "/hospital/dashboard", label: "Dashboard", icon: "🏠" },
      { to: "/hospital/search", label: "Search Donors", icon: "🔍" },
      { to: "/hospital/request/new", label: "New Request", icon: "➕" },
      { to: "/hospital/requests", label: "My Requests", icon: "📋" }
    ],
    admin: [
      { to: "/admin/dashboard", label: "Dashboard", icon: "🏠" },
      { to: "/admin/users", label: "Manage Users", icon: "👥" },
      { to: "/admin/requests", label: "All Requests", icon: "📋" },
      { to: "/admin/audit", label: "Audit Logs", icon: "🧾" }
    ]
  };
  const links = user ? linksByRole[user.role] || [] : [];

  return (
    <aside className="w-full shrink-0 md:w-60">
      <div className="card p-3">
        <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Navigation</p>
        <nav className="space-y-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all duration-200 ${
                  isActive
                    ? "bg-brand-500 text-white shadow-md"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-ink-800"
                }`
              }
            >
              <span className="text-base">{link.icon}</span>
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </aside>
  );
};

export default Sidebar;
