import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import NotificationBell from "./NotificationBell";
import Logo from "./Logo";

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout, getDashboardRoute } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/60 bg-white/80 backdrop-blur-md dark:border-ink-800 dark:bg-ink-950/80">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-6">
        <Link to="/" className="flex items-center gap-2 font-bold">
          <Logo size={32} />
          <span className="text-base">
            Vital<span className="text-brand-500">Plasma+</span>
          </span>
        </Link>

        <button
          aria-label="Toggle navigation menu"
          className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm transition hover:bg-slate-100 dark:border-ink-800 dark:hover:bg-ink-800 md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          ☰
        </button>

        <div
          className={`${
            mobileOpen ? "flex" : "hidden"
          } absolute left-0 top-14 w-full flex-col gap-2 border-b border-slate-200 bg-white p-4 dark:border-ink-800 dark:bg-ink-950 md:static md:flex md:w-auto md:flex-row md:items-center md:gap-3 md:border-0 md:bg-transparent md:p-0 md:dark:bg-transparent`}
        >
          {user && (
            <Link
              to={getDashboardRoute(user.role)}
              onClick={() => setMobileOpen(false)}
              className="btn-ghost text-sm"
            >
              Dashboard
            </Link>
          )}
          {user && <NotificationBell />}
          <button aria-label="Toggle theme" onClick={toggleTheme} className="btn-ghost text-sm">
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
          {user ? (
            <button onClick={handleLogout} className="btn-secondary text-sm">
              Logout
            </button>
          ) : (
            <>
              <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-ghost text-sm">
                Login
              </Link>
              <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary text-sm">
                Register
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
