import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import api from "../services/api";
import { useUI } from "../context/UIContext";
import { INDIAN_CITIES } from "../utils/cities";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const DonorProfilePage = () => {
  const { showToast } = useUI();
  const [form, setForm] = useState({ bloodGroup: "O+", locationText: "", availabilityStatus: "available" });
  const [profile, setProfile] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    document.title = "My Profile — VitalPlasma+";
    const load = async () => {
      try {
        const { data } = await api.get("/donors/profile");
        setProfile(data);
        setForm({
          bloodGroup: data.bloodGroup || "O+",
          locationText: data.locationText || "",
          availabilityStatus: data.availabilityStatus || "available"
        });
      } catch (error) {
        showToast("Could not load profile", "error");
      }
    };
    load();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await api.put("/donors/profile", form);
      showToast("Profile updated", "success");
    } catch (error) {
      showToast("Profile update failed", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="My Profile" subtitle="Keep your details up to date so hospitals can reach you">
      <section className="card">
        {profile?.user && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl bg-slate-50 p-3 dark:bg-ink-900/50">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-500 text-lg font-bold text-white">
              {profile.user.name?.[0]?.toUpperCase() || "D"}
            </div>
            <div>
              <p className="font-semibold">{profile.user.name}</p>
              <p className="text-xs text-slate-500">
                {profile.user.email} • {profile.user.phone}
              </p>
            </div>
          </div>
        )}
        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Blood Group</label>
            <select
              value={form.bloodGroup}
              onChange={(e) => setForm((prev) => ({ ...prev, bloodGroup: e.target.value }))}
            >
              {BLOOD_GROUPS.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">City</label>
            <input
              list="profile-cities"
              placeholder="e.g. Chennai"
              value={form.locationText}
              onChange={(e) => setForm((prev) => ({ ...prev, locationText: e.target.value }))}
            />
            <datalist id="profile-cities">
              {INDIAN_CITIES.map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Availability</label>
            <select
              value={form.availabilityStatus}
              onChange={(e) => setForm((prev) => ({ ...prev, availabilityStatus: e.target.value }))}
            >
              <option value="available">Available</option>
              <option value="busy">Busy</option>
              <option value="not-available">Not Available</option>
            </select>
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <button onClick={save} className="btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </section>
    </DashboardLayout>
  );
};

export default DonorProfilePage;
