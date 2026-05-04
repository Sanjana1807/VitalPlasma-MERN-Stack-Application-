import BloodGroupBadge from "../BloodGroupBadge";
import EmptyState from "../EmptyState";
import { INDIAN_CITIES } from "../../utils/cities";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const DonorSearchPanel = ({
  bloodGroup,
  setBloodGroup,
  locationText,
  setLocationText,
  availabilityStatus,
  setAvailabilityStatus,
  search,
  createRequest,
  toggleEmergency,
  donors
}) => (
  <section className="card">
    <div className="mb-4 flex items-center justify-between">
      <h2 className="text-lg font-semibold">Search Matched Donors</h2>
    </div>
    <div className="grid gap-3 md:grid-cols-4">
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-500">Blood Group</label>
        <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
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
          list="hospital-search-cities"
          placeholder="e.g. Hyderabad"
          value={locationText}
          onChange={(e) => setLocationText(e.target.value)}
        />
        <datalist id="hospital-search-cities">
          {INDIAN_CITIES.map((city) => (
            <option key={city} value={city} />
          ))}
        </datalist>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-500">Availability</label>
        <select value={availabilityStatus} onChange={(e) => setAvailabilityStatus(e.target.value)}>
          <option value="available">Available</option>
          <option value="busy">Busy</option>
          <option value="not-available">Not available</option>
        </select>
      </div>
      <div className="flex items-end">
        <button onClick={search} className="btn-primary w-full">
          Search
        </button>
      </div>
    </div>
    <div className="mt-4 flex flex-wrap gap-2">
      <button onClick={createRequest} className="btn-secondary">
        ➕ Create Request for Matched
      </button>
      <button onClick={toggleEmergency} className="btn-danger">
        🚨 Emergency Broadcast
      </button>
    </div>
    <div className="mt-5 space-y-2">
      {donors.length === 0 ? (
        <EmptyState icon="🔎" title="No donors yet" message="Choose a blood group and city, then click Search." />
      ) : (
        donors.map((item) => (
          <div
            key={item.donor._id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 transition-all hover:border-slate-300 hover:bg-white dark:border-ink-800 dark:bg-ink-900/50 dark:hover:border-ink-700"
          >
            <div className="min-w-0">
              <p className="font-semibold">{item.donor.user?.name || "Donor"}</p>
              <p className="text-xs text-slate-500">
                {item.donor.locationText} •{" "}
                {item.donor.isVerified ? (
                  <span className="text-emerald-500">Verified</span>
                ) : (
                  <span className="text-slate-400">Pending verification</span>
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
        ))
      )}
    </div>
  </section>
);

export default DonorSearchPanel;
