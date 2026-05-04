import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import api from "../services/api";
import { useUI } from "../context/UIContext";
import BloodGroupBadge from "../components/BloodGroupBadge";
import EmptyState from "../components/EmptyState";
import { formatDate, formatStatus } from "../utils/format";

const DonorHistoryPage = () => {
  const { showToast } = useUI();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Donation History — VitalPlasma+";
    const load = async () => {
      try {
        const { data } = await api.get("/donors/history");
        setItems(data);
      } catch (error) {
        showToast("Failed to load history", "error");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <DashboardLayout title="Donation History" subtitle="Every plasma donation you've completed">
      <section className="card">
        {loading ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : items.length === 0 ? (
          <EmptyState icon="🩸" title="No donations yet" message="Once you donate plasma, it'll appear here." />
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <div
                key={item._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-ink-800 dark:bg-ink-900/50"
              >
                <div>
                  <p className="font-semibold">{item.hospital?.hospitalName || "Hospital"}</p>
                  <p className="text-xs text-slate-500">{formatDate(item.donatedAt)} • {item.units} unit{item.units > 1 ? "s" : ""}</p>
                </div>
                <div className="flex items-center gap-2">
                  <BloodGroupBadge group={item.request?.bloodGroup} />
                  <span className="pill bg-slate-100 text-slate-600 dark:bg-ink-800 dark:text-slate-300">
                    {formatStatus(item.request?.status || "—")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </DashboardLayout>
  );
};

export default DonorHistoryPage;
