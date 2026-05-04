import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import api from "../services/api";
import { useUI } from "../context/UIContext";
import EmptyState from "../components/EmptyState";
import { formatDate } from "../utils/format";

const AdminAuditPage = () => {
  const { showToast } = useUI();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Audit Log — Admin";
    const load = async () => {
      try {
        const { data } = await api.get("/admin/activity-logs");
        setLogs(data || []);
      } catch (error) {
        showToast("Could not load audit log", "error");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <DashboardLayout title="Audit Log" subtitle="Recent platform activity">
      <section className="card">
        {loading ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : logs.length === 0 ? (
          <EmptyState icon="📜" title="No activity yet" message="Significant events will appear here." />
        ) : (
          <div className="space-y-2">
            {logs.map((log) => (
              <div
                key={log._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-ink-800 dark:bg-ink-900/50"
              >
                <div>
                  <p className="font-semibold capitalize">{log.action?.replace(/[._-]/g, " ")}</p>
                  <p className="text-xs text-slate-500">
                    {log.actor?.name || log.actor?.email || "system"} • {log.entityType || "—"}
                  </p>
                </div>
                <p className="text-xs text-slate-500">{formatDate(log.createdAt)}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </DashboardLayout>
  );
};

export default AdminAuditPage;
