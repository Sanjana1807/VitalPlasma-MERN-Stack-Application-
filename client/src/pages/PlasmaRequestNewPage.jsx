import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import api from "../services/api";
import { useUI } from "../context/UIContext";
import BloodGroupBadge from "../components/BloodGroupBadge";
import EmptyState from "../components/EmptyState";
import { INDIAN_CITIES } from "../utils/cities";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const PlasmaRequestNewPage = () => {
  const navigate = useNavigate();
  const { showToast } = useUI();
  const [form, setForm] = useState({ bloodGroup: "O+", urgency: "high", notes: "", locationText: "" });
  const [previewing, setPreviewing] = useState(false);
  const [results, setResults] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = "Create Request — VitalPlasma+";
  }, []);

  const previewDonors = async () => {
    setPreviewing(true);
    try {
      const params = new URLSearchParams({
        bloodGroup: form.bloodGroup,
        locationText: form.locationText,
        availabilityStatus: "available",
        maxDistanceKm: "50"
      });
      const { data } = await api.get(`/hospitals/search-donors?${params.toString()}`);
      setResults(data || []);
      if ((data || []).length === 0) showToast("No matching donors yet — request will still be saved.", "info");
    } catch (error) {
      showToast("Failed to preview donors", "error");
    } finally {
      setPreviewing(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/requests", {
        bloodGroup: form.bloodGroup,
        urgency: form.urgency,
        notes: form.notes,
        locationText: form.locationText,
        maxDistanceKm: 50
      });
      showToast("Plasma request created", "success");
      navigate("/hospital/requests");
    } catch (error) {
      showToast(error.response?.data?.message || "Failed to create request", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="New Plasma Request" subtitle="Broadcast to all matched, available donors instantly">
      <form onSubmit={submit} className="card">
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Blood Group</label>
            <select value={form.bloodGroup} onChange={(e) => setForm((p) => ({ ...p, bloodGroup: e.target.value }))}>
              {BLOOD_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">City</label>
            <input
              list="request-cities"
              placeholder="e.g. Hyderabad"
              value={form.locationText}
              onChange={(e) => setForm((p) => ({ ...p, locationText: e.target.value }))}
              required
            />
            <datalist id="request-cities">
              {INDIAN_CITIES.map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Urgency</label>
            <select value={form.urgency} onChange={(e) => setForm((p) => ({ ...p, urgency: e.target.value }))}>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Notes</label>
            <input
              placeholder="Patient ward / contact info"
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={previewDonors} className="btn-secondary" disabled={previewing}>
            {previewing ? "Loading..." : "Preview Donors"}
          </button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Request"}
          </button>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          This request will be sent to all matched donors in {form.locationText || "the selected city"}.
        </p>
      </form>

      <section className="card">
        <h2 className="mb-3 text-lg font-semibold">Donor Preview</h2>
        {results.length === 0 ? (
          <EmptyState icon="👥" message="Click Preview Donors to see who will be notified." />
        ) : (
          <div className="space-y-2">
            {results.map((item) => (
              <div
                key={item.donor._id}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-ink-800 dark:bg-ink-900/50"
              >
                <span>
                  {item.donor.user?.name || "Donor"} <span className="text-slate-400">• {item.donor.locationText}</span>
                </span>
                <BloodGroupBadge group={item.donor.bloodGroup} />
              </div>
            ))}
          </div>
        )}
      </section>
    </DashboardLayout>
  );
};

export default PlasmaRequestNewPage;
