import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useSocket } from "../context/SocketContext";
import { useUI } from "../context/UIContext";
import DashboardLayout from "../components/DashboardLayout";
import ConfirmModal from "../components/ConfirmModal";
import LoadingState from "../components/LoadingState";
import EmptyState from "../components/EmptyState";
import StatCard from "../components/StatCard";
import BloodGroupBadge from "../components/BloodGroupBadge";
import UrgencyBadge from "../components/UrgencyBadge";
import { formatDate, formatStatus } from "../utils/format";

const availabilityPill = (status) => {
  const map = {
    available: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
    busy: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
    "not-available": "bg-slate-100 text-slate-500 dark:bg-ink-800 dark:text-slate-400"
  };
  return map[status] || map["not-available"];
};

const DonorDashboard = () => {
  const [data, setData] = useState({ donor: null, requests: [], history: [] });
  const [loading, setLoading] = useState(true);
  const [pendingAction, setPendingAction] = useState(null);
  const { notifications, requestEvents } = useSocket();
  const { showToast } = useUI();

  const fetchDashboard = async () => {
    try {
      const res = await api.get("/donors/dashboard");
      setData(res.data);
    } catch (error) {
      showToast("Failed to load dashboard", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = "Donor Dashboard — VitalPlasma+";
    fetchDashboard();
  }, []);

  useEffect(() => {
    if (requestEvents.length > 0) fetchDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestEvents]);

  const respond = async (id, action) => {
    try {
      await api.patch(`/requests/${id}/respond`, { action });
      showToast(`Request ${action === "accept" ? "accepted" : "rejected"}`, "success");
      fetchDashboard();
    } catch (error) {
      showToast(error.response?.data?.message || "Could not update request", "error");
    } finally {
      setPendingAction(null);
    }
  };

  const updateAvailability = async (availabilityStatus) => {
    try {
      await api.patch("/donors/availability", { availabilityStatus });
      showToast("Availability updated", "success");
      fetchDashboard();
    } catch (error) {
      showToast("Could not update availability", "error");
    }
  };

  const donor = data.donor;
  const isAvailable = donor?.availabilityStatus === "available";

  return (
    <DashboardLayout title="Donor Dashboard" subtitle={donor?.user?.name ? `Welcome back, ${donor.user.name}` : "Welcome back"}>
      {loading ? (
        <LoadingState label="Loading donor data..." />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <StatCard label="Total Donations" value={donor?.totalDonations || 0} icon="🩸" />
            <StatCard
              label="Availability"
              value={donor?.availabilityStatus || "—"}
              icon="📅"
              accent={isAvailable ? "emerald" : "amber"}
            />
            <StatCard
              label="Verification"
              value={donor?.isVerified ? "Verified" : "Pending"}
              icon="✅"
              accent={donor?.isVerified ? "emerald" : "amber"}
            />
          </div>

          <section className="card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Profile</h2>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <BloodGroupBadge group={donor?.bloodGroup} />
                  <span className="pill bg-slate-100 text-slate-600 dark:bg-ink-800 dark:text-slate-300">
                    📍 {donor?.locationText || "No city set"}
                  </span>
                  <span className={`pill capitalize ${availabilityPill(donor?.availabilityStatus)}`}>
                    {donor?.availabilityStatus || "—"}
                  </span>
                </div>
              </div>
              <Link to="/donor/profile" className="btn-secondary text-sm">
                Edit Profile →
              </Link>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => updateAvailability(isAvailable ? "not-available" : "available")}
                className={isAvailable ? "btn-secondary" : "btn-success"}
              >
                {isAvailable ? "Pause Availability" : "Set Available"}
              </button>
              <button
                onClick={() => updateAvailability("busy")}
                className="btn-secondary"
                disabled={donor?.availabilityStatus === "busy"}
              >
                Set Busy
              </button>
            </div>
          </section>

          <section className="card">
            <h2 className="mb-3 text-lg font-semibold">Live Alerts</h2>
            {notifications.length === 0 ? (
              <EmptyState icon="🔔" message="No live notifications yet" />
            ) : (
              <div className="space-y-2">
                {notifications.slice(0, 5).map((n, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-brand-500/30 bg-brand-50 p-3 text-sm dark:bg-brand-500/10"
                  >
                    <p className="font-semibold">{n.title}</p>
                    <p className="text-slate-600 dark:text-slate-300">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <h2 className="mb-3 text-lg font-semibold">Incoming Requests</h2>
            {data.requests.length === 0 ? (
              <EmptyState icon="📋" title="No requests" message="Hospitals will reach out when they need your blood group." />
            ) : (
              <div className="space-y-3">
                {data.requests.map((r) => (
                  <div
                    key={r._id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-ink-800 dark:bg-ink-900/50"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">{r.hospital?.hospitalName || "Hospital"}</p>
                      <div className="flex items-center gap-2">
                        <BloodGroupBadge group={r.bloodGroup} />
                        <UrgencyBadge level={r.urgency} />
                        <span className="pill bg-slate-200 text-slate-700 dark:bg-ink-800 dark:text-slate-300">
                          {formatStatus(r.status)}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Matched donors: {r.matchedDonorCount ?? r.matchedDonors?.length ?? 0}
                    </p>
                    {r.status === "accepted" && r.hospital && (
                      <p className="mt-1 text-xs text-slate-500">
                        Contact: {r.hospital.user?.phone || "N/A"} • {r.hospital.user?.email || "N/A"}
                      </p>
                    )}
                    {r.canRespond && r.status === "pending" && !r.donorResponse ? (
                      <div className="mt-3 flex gap-2">
                        <button
                          onClick={() => setPendingAction({ id: r._id, action: "accept" })}
                          className="btn-success px-3 py-1.5 text-xs"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => setPendingAction({ id: r._id, action: "reject" })}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          Decline
                        </button>
                      </div>
                    ) : (
                      <div className="mt-3">
                        <span
                          className={`pill ${
                            r.donorResponse === "accepted"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                              : r.donorResponse === "rejected"
                                ? "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
                                : "bg-slate-100 text-slate-500 dark:bg-ink-800 dark:text-slate-400"
                          }`}
                        >
                          {r.donorResponse
                            ? `You ${r.donorResponse === "accepted" ? "accepted" : "declined"} this request`
                            : `Status: ${formatStatus(r.status)}`}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <h2 className="mb-3 text-lg font-semibold">Recent Donations</h2>
            {data.history.length === 0 ? (
              <EmptyState icon="🩸" message="No donation history yet" />
            ) : (
              <div className="space-y-2">
                {data.history.map((h) => (
                  <div
                    key={h._id}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-ink-800 dark:bg-ink-900/50"
                  >
                    <span>{formatDate(h.donatedAt)}</span>
                    <span className="text-slate-500">{h.units} unit{h.units > 1 ? "s" : ""}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <ConfirmModal
            open={Boolean(pendingAction)}
            title={pendingAction?.action === "accept" ? "Accept request?" : "Decline request?"}
            message={
              pendingAction?.action === "accept"
                ? "The hospital will be notified that you've accepted."
                : "The hospital will be notified that you've declined."
            }
            confirmLabel={pendingAction?.action === "accept" ? "Accept" : "Decline"}
            danger={pendingAction?.action === "reject"}
            onCancel={() => setPendingAction(null)}
            onConfirm={() => respond(pendingAction.id, pendingAction.action)}
          />
        </>
      )}
    </DashboardLayout>
  );
};

export default DonorDashboard;
