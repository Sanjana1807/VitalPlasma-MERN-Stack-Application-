import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import api from "../services/api";
import { useUI } from "../context/UIContext";
import BloodGroupBadge from "../components/BloodGroupBadge";
import UrgencyBadge from "../components/UrgencyBadge";
import EmptyState from "../components/EmptyState";
import { formatDate, formatStatus } from "../utils/format";

const statusOptions = ["", "pending", "accepted", "fulfilled", "rejected", "cancelled"];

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

const AdminRequestsPage = () => {
  const { showToast } = useUI();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status) params.append("status", status);
      const { data } = await api.get(`/admin/requests?${params.toString()}`);
      setItems(data || []);
    } catch (error) {
      showToast("Could not load requests", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = "Requests — Admin";
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return (
    <DashboardLayout title="All Requests" subtitle="Every plasma request across the platform">
      <section className="card">
        <div className="flex items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Filter Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {statusOptions.map((s) => (
                <option key={s || "all"} value={s}>
                  {s ? formatStatus(s) : "All"}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="card">
        {loading ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : items.length === 0 ? (
          <EmptyState icon="📋" title="No requests" message="Try removing filters." />
        ) : (
          <div className="space-y-3">
            {items.map((r) => (
              <div
                key={r._id}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-ink-800 dark:bg-ink-900/50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BloodGroupBadge group={r.bloodGroup} />
                    <UrgencyBadge level={r.urgency} />
                    <span className={`pill ${statusStyle(r.status)}`}>{formatStatus(r.status)}</span>
                  </div>
                  <p className="text-xs text-slate-500">{formatDate(r.createdAt)}</p>
                </div>
                <div className="mt-2 grid gap-1 text-sm text-slate-600 dark:text-slate-300 md:grid-cols-2">
                  <p>
                    <span className="text-slate-400">Hospital:</span>{" "}
                    <span className="font-medium">{r.hospital?.hospitalName || "—"}</span>
                  </p>
                  <p>
                    <span className="text-slate-400">Accepted by:</span>{" "}
                    <span className="font-medium">{r.acceptedDonor?.user?.name || "Awaiting donor"}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </DashboardLayout>
  );
};

export default AdminRequestsPage;
