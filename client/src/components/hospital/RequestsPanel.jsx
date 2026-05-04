import UrgencyBadge from "../UrgencyBadge";
import BloodGroupBadge from "../BloodGroupBadge";
import EmptyState from "../EmptyState";
import { formatDate, formatStatus } from "../../utils/format";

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

const RequestsPanel = ({ requests, markCompleted }) => (
  <section className="card">
    <h2 className="mb-4 text-lg font-semibold">Recent Requests</h2>
    {requests.length === 0 ? (
      <EmptyState icon="📋" title="No requests yet" message="Search donors above and create your first plasma request." />
    ) : (
      <div className="space-y-3">
        {requests.slice(0, 6).map((request) => (
          <div
            key={request._id}
            className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-ink-800 dark:bg-ink-900/50"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BloodGroupBadge group={request.bloodGroup} />
                <UrgencyBadge level={request.urgency} />
                <span className={`pill ${statusStyle(request.status)}`}>{formatStatus(request.status)}</span>
              </div>
              <p className="text-xs text-slate-500">{formatDate(request.createdAt)}</p>
            </div>
            <div className="mt-2 grid gap-1 text-sm text-slate-600 dark:text-slate-300 md:grid-cols-2">
              <p>
                <span className="text-slate-400">Accepted by:</span>{" "}
                <span className="font-medium">{request.acceptedDonor?.user?.name || "Awaiting donor"}</span>
              </p>
              <p>
                <span className="text-slate-400">Matches:</span>{" "}
                <span className="font-medium">{request.matchedDonorCount ?? request.matchedDonors?.length ?? 0}</span>
              </p>
            </div>
            {request.status === "accepted" && (
              <div className="mt-3">
                <button onClick={() => markCompleted(request._id)} className="btn-success px-3 py-1.5 text-xs">
                  Mark Completed
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    )}
  </section>
);

export default RequestsPanel;
