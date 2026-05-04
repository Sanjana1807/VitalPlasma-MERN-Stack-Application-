import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
} from "chart.js";
import api from "../services/api";
import { useUI } from "../context/UIContext";
import DashboardLayout from "../components/DashboardLayout";
import LoadingState from "../components/LoadingState";
import StatCard from "../components/StatCard";
import EmptyState from "../components/EmptyState";

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const AdminPanel = () => {
  const { showToast } = useUI();
  const [stats, setStats] = useState({});
  const [overview, setOverview] = useState({});
  const [pendingHospitals, setPendingHospitals] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [statsRes, overviewRes, usersRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/request-overview"),
        api.get("/admin/users?role=hospital&approved=false")
      ]);
      setStats(statsRes.data);
      setOverview(overviewRes.data);
      setPendingHospitals(usersRes.data || []);
    } catch (error) {
      showToast("Failed to load admin data", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = "Admin Dashboard — VitalPlasma+";
    load();
  }, []);

  const approveHospital = async (id) => {
    try {
      await api.patch(`/admin/approve-hospital/${id}`);
      showToast("Hospital approved", "success");
      load();
    } catch (error) {
      showToast("Approval failed", "error");
    }
  };

  const rejectHospital = async (id) => {
    try {
      await api.patch(`/admin/reject-hospital/${id}`);
      showToast("Hospital rejected", "info");
      load();
    } catch (error) {
      showToast("Rejection failed", "error");
    }
  };

  return (
    <DashboardLayout title="Admin Dashboard" subtitle="Platform-wide visibility and approvals">
      {loading ? (
        <LoadingState label="Loading admin data..." />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-4">
            <StatCard label="Donors" value={stats.donors || 0} icon="🩸" />
            <StatCard label="Hospitals" value={stats.hospitals || 0} icon="🏥" accent="emerald" />
            <StatCard label="Pending Hospitals" value={stats.pendingHospitals || 0} icon="⏳" accent="amber" />
            <StatCard label="Active Requests" value={stats.activeRequests || 0} icon="📋" accent="rose" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="card">
              <h2 className="mb-3 text-lg font-semibold">Requests by Status</h2>
              <div className="h-64">
                <Doughnut
                  data={{
                    labels: ["Pending", "Accepted", "Fulfilled", "Rejected", "Cancelled"],
                    datasets: [
                      {
                        data: [
                          overview.byStatus?.pending || 0,
                          overview.byStatus?.accepted || 0,
                          overview.byStatus?.fulfilled || 0,
                          overview.byStatus?.rejected || 0,
                          overview.byStatus?.cancelled || 0
                        ],
                        backgroundColor: ["#f59e0b", "#3b82f6", "#10b981", "#ef4444", "#9ca3af"]
                      }
                    ]
                  }}
                  options={{ maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }}
                />
              </div>
            </section>
            <section className="card">
              <h2 className="mb-3 text-lg font-semibold">Donors by Blood Group</h2>
              <div className="h-64">
                <Bar
                  data={{
                    labels: Object.keys(overview.byBloodGroup || {}),
                    datasets: [
                      {
                        label: "Requests",
                        data: Object.values(overview.byBloodGroup || {}),
                        backgroundColor: "#6366f1",
                        borderRadius: 12
                      }
                    ]
                  }}
                  options={{
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true } }
                  }}
                />
              </div>
            </section>
          </div>

          <section className="card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Pending Hospital Approvals</h2>
              <Link to="/admin/users" className="text-sm font-medium text-brand-500 hover:text-brand-600">
                Manage all users →
              </Link>
            </div>
            {pendingHospitals.length === 0 ? (
              <EmptyState icon="✅" title="All caught up" message="No hospitals waiting for approval." />
            ) : (
              <div className="space-y-2">
                {pendingHospitals.map((u) => (
                  <div
                    key={u._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-ink-800 dark:bg-ink-900/50"
                  >
                    <div>
                      <p className="font-semibold">{u.hospital?.hospitalName || u.name}</p>
                      <p className="text-xs text-slate-500">
                        {u.email} • License: {u.hospital?.licenseNumber || "N/A"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => approveHospital(u._id)} className="btn-success px-3 py-1.5 text-xs">
                        Approve
                      </button>
                      <button onClick={() => rejectHospital(u._id)} className="btn-danger px-3 py-1.5 text-xs">
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <h2 className="mb-3 text-lg font-semibold">Quick Links</h2>
            <div className="grid gap-3 md:grid-cols-3">
              <Link to="/admin/users" className="card-hover p-4">
                <p className="font-semibold">👥 Users</p>
                <p className="mt-1 text-sm text-slate-500">View and verify all users on the platform.</p>
              </Link>
              <Link to="/admin/requests" className="card-hover p-4">
                <p className="font-semibold">📋 Requests</p>
                <p className="mt-1 text-sm text-slate-500">Browse every plasma request.</p>
              </Link>
              <Link to="/admin/audit" className="card-hover p-4">
                <p className="font-semibold">📜 Audit Log</p>
                <p className="mt-1 text-sm text-slate-500">Inspect platform activity.</p>
              </Link>
            </div>
          </section>
        </>
      )}
    </DashboardLayout>
  );
};

export default AdminPanel;
