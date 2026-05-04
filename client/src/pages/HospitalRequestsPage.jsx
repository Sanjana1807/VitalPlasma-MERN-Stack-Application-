import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import api from "../services/api";
import { useUI } from "../context/UIContext";
import BloodGroupBadge from "../components/BloodGroupBadge";
import UrgencyBadge from "../components/UrgencyBadge";
import EmptyState from "../components/EmptyState";
import { formatDate, formatStatus } from "../utils/format";

const statusStyle = (status) => {
  const map = {
    pending: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
    accepted: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
    fulfilled: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
    rejected: "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400",
    cancelled: "bg-slate-100 text-slate-500 dark:bg-ink-800 dark:text-slate-400"
  };
  return map[status] || map.pending;
};

const HospitalRequestsPage = () => {
  const { showToast } = useUI();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");

  const load = async () => {
    try {
      const { data } = await api.get("/requests/hospital");
      setRequests(data);
    } catch (error) {
      showToast("Could not load requests", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = "My Requests — VitalPlasma+";
    load();
  }, []);

  const fulfill = async (id) => {
    setBusyId(id);
    const previous = requests;
    setRequests((list) => list.map((r) => (r._id === id ? { ...r, status: "fulfilled" } : r)));
    try {
      await api.patch(`/requests/${id}/fulfill`);
      showToast("Marked completed", "success");
    } catch (error) {
      setRequests(previous);
      showToast(error.response?.data?.message || "Could not mark fulfilled", "error");
    } finally {
      setBusyId("");
    }
  };

  const cancel = async (id) => {
    if (!window.confirm("Cancel this request? The assigned donor (if any) will be notified.")) return;
    setBusyId(id);
    const previous = requests;
    setRequests((list) => list.map((r) => (r._id === id ? { ...r, status: "cancelled" } : r)));
    try {
      await api.delete(`/requests/${id}`);
      showToast("Request cancelled", "success");
    } catch (error) {
      setRequests(previous);
      showToast(error.response?.data?.message || "Could not cancel", "error");
    } finally {
      setBusyId("");
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this request permanently? This cannot be undone.")) return;
    setBusyId(id);
    const previous = requests;
    setRequests((list) => list.filter((r) => r._id !== id));
    try {
      await api.delete(`/requests/${id}/permanent`);
      showToast("Request deleted", "success");
    } catch (error) {
      setRequests(previous);
      showToast(error.response?.data?.message || "Could not delete", "error");
    } finally {
      setBusyId("");
    }
  };

  return (
    <DashboardLayout title="My Requests" subtitle="All plasma requests you have created">
      <section className="card">
        {loading ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : requests.length === 0 ? (
          <EmptyState icon="📋" title="No requests yet" message="Create a new request from the dashboard." />
        ) : (
          <div className="space-y-3">
            {requests.map((item) => {
              const isBusy = busyId === item._id;
              const canFulfill = item.status === "accepted";
              const canCancel = ["pending", "accepted"].includes(item.status);
              const canDelete = item.status !== "accepted";
              return (
                <div
                  key={item._id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition dark:border-ink-800 dark:bg-ink-900/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BloodGroupBadge group={item.bloodGroup} />
                      <UrgencyBadge level={item.urgency} />
                      <span className={`pill ${statusStyle(item.status)}`}>{formatStatus(item.status)}</span>
                    </div>
                    <p className="text-xs text-slate-500">{formatDate(item.createdAt)}</p>
                  </div>
                  <div className="mt-2 grid gap-1 text-sm text-slate-600 dark:text-slate-300 md:grid-cols-2">
                    <p>
                      <span className="text-slate-400">Accepted by:</span>{" "}
                      <span className="font-medium">{item.acceptedDonor?.user?.name || "Awaiting donor"}</span>
                    </p>
                    <p>
                      <span className="text-slate-400">Matches:</span>{" "}
                      <span className="font-medium">{item.matchedDonorCount ?? item.matchedDonors?.length ?? 0}</span>
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {canFulfill && (
                      <button
                        onClick={() => fulfill(item._id)}
                        disabled={isBusy}
                        className="btn-success px-3 py-1.5 text-xs disabled:opacity-50"
                      >
                        Mark Fulfilled
                      </button>
                    )}
                    {canCancel && (
                      <button
                        onClick={() => cancel(item._id)}
                        disabled={isBusy}
                        className="btn-secondary px-3 py-1.5 text-xs disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    )}
                    {canDelete && (
                      <button
                        onClick={() => remove(item._id)}
                        disabled={isBusy}
                        className="btn-danger px-3 py-1.5 text-xs disabled:opacity-50"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </DashboardLayout>
  );
};

export default HospitalRequestsPage;
