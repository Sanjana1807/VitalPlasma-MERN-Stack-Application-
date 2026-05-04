import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import Logo from "../components/Logo";

const LandingPage = () => {
  const { user, getDashboardRoute } = useAuth();

  useEffect(() => {
    document.title = "VitalPlasma+ — Save Lives, Donate Plasma";
  }, []);

  return (
    <main className="mx-auto flex min-h-[80vh] max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full"
      >
        <div className="mx-auto mb-8 flex items-center justify-center">
          <Logo size={88} className="drop-shadow-xl" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight md:text-6xl">
          Vital<span className="text-brand-500">Plasma+</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base text-slate-600 dark:text-slate-300 md:text-lg">
          A modern plasma donation network connecting hospitals with verified donors in real time.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {user ? (
            <Link to={getDashboardRoute(user.role)} className="btn-primary px-8 py-3 text-base">
              Go to Dashboard →
            </Link>
          ) : (
            <>
              <Link to="/register?role=donor" className="btn-primary w-full px-8 py-3 text-base sm:w-auto">
                Register as Donor
              </Link>
              <Link to="/register?role=hospital" className="btn-secondary w-full px-8 py-3 text-base sm:w-auto">
                Register as Hospital
              </Link>
            </>
          )}
        </div>

        {!user && (
          <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
            Already have an account?{" "}
            <Link to="/login" className="font-medium text-brand-500 hover:text-brand-600">
              Login
            </Link>
          </p>
        )}
      </motion.div>
    </main>
  );
};

export default LandingPage;
