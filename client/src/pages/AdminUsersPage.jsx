import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import api from "../services/api";
import { useUI } from "../context/UIContext";
import EmptyState from "../components/EmptyState";
import ConfirmModal from "../components/ConfirmModal";
import { formatDate } from "../utils/format";

const roleOptions = [
  { label: "All", value: "" },
  { label: "Donors", value: "donor" },
  { label: "Hospitals", value: "hospital" },
  { label: "Admins", value: "admin" }
];

const AdminUsersPage = () => {
  const { showToast } = useUI();
  const [users, setUsers] = useState([]);
  const [role, setRole] = useState("");
  const [search, setSearch] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (role) params.append("role", role);
      if (search) params.append("q", search);
      const { data } = await api.get(`/admin/users?${params.toString()}`);
      setUsers(data || []);
    } catch (error) {
      showToast("Could not load users", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = "Users — Admin";
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  const verify = async (id) => {
    try {
      await api.patch(`/admin/users/${id}/verify`);
      showToast("User verified", "success");
      load();
    } catch (error) {
      showToast("Verification failed", "error");
    }
  };

  const remove = async () => {
    if (!pendingDelete) return;
    try {
      await api.delete(`/admin/users/${pendingDelete._id}`);
      showToast("User deleted", "success");
      load();
    } catch (error) {
      showToast("Delete failed", "error");
    } finally {
      setPendingDelete(null);
    }
  };

  return (
    <DashboardLayout title="All Users" subtitle="Search, verify, or remove platform members">
      <section className="card">
        <div className="flex flex-wrap items-end gap-3">
          <div className="grow">
            <label className="mb-1 block text-xs font-medium text-slate-500">Search</label>
            <input
              placeholder="Name or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load()}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Role</label>
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              {roleOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <button onClick={load} className="btn-primary">
            Apply
          </button>
        </div>
      </section>

      <section className="card">
        {loading ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : users.length === 0 ? (
          <EmptyState icon="👥" title="No users found" message="Try changing the filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500 dark:border-ink-800">
                  <th className="py-2">Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Verified</th>
                  <th>Joined</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id} className="border-b border-slate-100 last:border-0 dark:border-ink-800/60">
                    <td className="py-2 font-medium">{u.name}</td>
                    <td className="text-slate-500">{u.email}</td>
                    <td className="capitalize">{u.role}</td>
                    <td>
                      {u.isVerified ? (
                        <span className="pill bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                          Yes
                        </span>
                      ) : (
                        <span className="pill bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
                          No
                        </span>
                      )}
                    </td>
                    <td className="text-slate-500">{formatDate(u.createdAt)}</td>
                    <td className="space-x-2 py-2 text-right">
                      {!u.isVerified && (
                        <button onClick={() => verify(u._id)} className="btn-success px-2 py-1 text-xs">
                          Verify
                        </button>
                      )}
                      <button onClick={() => setPendingDelete(u)} className="btn-danger px-2 py-1 text-xs">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete user?"
        message={pendingDelete ? `${pendingDelete.name} will be permanently removed.` : ""}
        confirmLabel="Delete"
        danger
        onCancel={() => setPendingDelete(null)}
        onConfirm={remove}
      />
    </DashboardLayout>
  );
};

export default AdminUsersPage;
