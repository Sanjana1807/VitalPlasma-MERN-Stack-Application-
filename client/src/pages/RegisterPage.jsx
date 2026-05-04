import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useUI } from "../context/UIContext";
import Spinner from "../components/Spinner";
import Logo from "../components/Logo";
import { INDIAN_CITIES } from "../utils/cities";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const RegisterPage = () => {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get("role") === "hospital" ? "hospital" : "donor";
  const { register } = useAuth();
  const { showToast } = useUI();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: initialRole,
    bloodGroup: "O+",
    locationText: "",
    hospitalName: ""
  });

  useEffect(() => {
    document.title = "Register — VitalPlasma+";
  }, []);

  const update = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register(form);
      showToast("Registration successful — please sign in.", "success");
      navigate("/login");
    } catch (err) {
      const message = err.response?.data?.message || "Registration failed";
      setError(message);
      showToast(message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const isHospital = form.role === "hospital";

  return (
    <div className="mx-auto my-12 w-full max-w-xl px-4">
      <div className="card animate-fade-in">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo size={56} className="mb-3" />
          <h1 className="text-2xl font-bold">Create your account</h1>
          <p className="mt-1 text-sm text-slate-500">
            Join the Vital<span className="text-brand-500">Plasma+</span> network as a {isHospital ? "hospital" : "donor"}.
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1 dark:bg-ink-800">
          {[
            { value: "donor", label: "I'm a Donor" },
            { value: "hospital", label: "I'm a Hospital" }
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setForm((p) => ({ ...p, role: opt.value }))}
              className={`rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200 ${
                form.role === opt.value
                  ? "bg-white text-slate-900 shadow-sm dark:bg-ink-900 dark:text-white"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 rounded-2xl bg-rose-50 px-4 py-2.5 text-sm text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="grid gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              {isHospital ? "Contact person name" : "Full name"}
            </label>
            <input name="name" placeholder="Jane Doe" value={form.name} onChange={update} required />
          </div>

          {isHospital && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Hospital name</label>
              <input name="hospitalName" placeholder="Apollo Hospital" value={form.hospitalName} onChange={update} required />
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Email</label>
              <input name="email" type="email" placeholder="you@example.com" value={form.email} onChange={update} required />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Phone</label>
              <input name="phone" placeholder="9876543210" value={form.phone} onChange={update} required />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Password</label>
            <input
              name="password"
              type="password"
              placeholder="At least 6 characters"
              value={form.password}
              onChange={update}
              required
              minLength={6}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {!isHospital && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Blood group</label>
                <select name="bloodGroup" value={form.bloodGroup} onChange={update}>
                  {BLOOD_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className={isHospital ? "md:col-span-2" : ""}>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">City</label>
              <input
                list="city-options"
                name="locationText"
                placeholder="e.g. Hyderabad"
                value={form.locationText}
                onChange={update}
                required
              />
              <datalist id="city-options">
                {INDIAN_CITIES.map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>
            </div>
          </div>

          <button disabled={submitting} className="btn-primary mt-2 w-full py-3">
            {submitting ? <Spinner label="Creating account..." /> : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link className="font-medium text-brand-500 hover:text-brand-600" to="/login">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
