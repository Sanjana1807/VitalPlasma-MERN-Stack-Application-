import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import api from "../services/api";
import { useUI } from "../context/UIContext";
import BloodGroupBadge from "../components/BloodGroupBadge";
import EmptyState from "../components/EmptyState";
import { INDIAN_CITIES } from "../utils/cities";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const HospitalSearchPage = () => {
  const { showToast } = useUI();
  const [filters, setFilters] = useState({ bloodGroup: "O+", city: "", availabilityStatus: "available" });
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    document.title = "Search Donors — VitalPlasma+";
  }, []);

  const search = async () => {
    try {
      const params = new URLSearchParams({
        bloodGroup: filters.bloodGroup,
        locationText: filters.city,
        availabilityStatus: filters.availabilityStatus,
        maxDistanceKm: "50"
      });
      const { data } = await api.get(`/hospitals/search-donors?${params.toString()}`);
      setResults(data || []);
      setSearched(true);
    } catch (error) {
      showToast("Donor search failed", "error");
    }
  };

  return (
    <DashboardLayout title="Search Donors" subtitle="Find available plasma donors by blood group and city">
      <section className="card">
        <div className="grid gap-3 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Blood Group</label>
            <select
              value={filters.bloodGroup}
              onChange={(e) => setFilters((prev) => ({ ...prev, bloodGroup: e.target.value }))}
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
              list="search-cities"
              placeholder="e.g. Hyderabad"
              value={filters.city}
              onChange={(e) => setFilters((prev) => ({ ...prev, city: e.target.value }))}
            />
            <datalist id="search-cities">
              {INDIAN_CITIES.map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Availability</label>
            <select
              value={filters.availabilityStatus}
              onChange={(e) => setFilters((prev) => ({ ...prev, availabilityStatus: e.target.value }))}
            >
              <option value="available">Available</option>
              <option value="busy">Busy</option>
              <option value="not-available">Not Available</option>
            </select>
          </div>
          <div className="flex items-end">
            <button onClick={search} className="btn-primary w-full">
              🔍 Search
            </button>
          </div>
        </div>
      </section>

      <section className="card">
        <h2 className="mb-3 text-lg font-semibold">Results {results.length > 0 && `(${results.length})`}</h2>
        {results.length === 0 ? (
          <EmptyState
            icon="🔎"
            title={searched ? "No matches" : "Start your search"}
            message={searched ? "Try widening your city or changing the blood group." : "Pick filters above to see donors."}
          />
        ) : (
          <div className="space-y-2">
            {results.map((item) => (
              <div
                key={item.donor._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-ink-800 dark:bg-ink-900/50"
              >
                <div className="min-w-0">
                  <p className="font-semibold">{item.donor.user?.name || "Donor"}</p>
                  <p className="text-xs text-slate-500">
                    📍 {item.donor.locationText} •{" "}
                    {item.donor.isVerified ? (
                      <span className="text-emerald-500">Verified</span>
                    ) : (
                      <span>Pending</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <BloodGroupBadge group={item.donor.bloodGroup} />
                  {item.donor.distance != null && (
                    <span className="pill bg-slate-100 text-slate-600 dark:bg-ink-800 dark:text-slate-300">
                      {item.donor.distance.toFixed(1)} km
                    </span>
                  )}
                  {item.score != null && (
                    <span className="pill bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                      Match {item.score.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </DashboardLayout>
  );
};

export default HospitalSearchPage;
