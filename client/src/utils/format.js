export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export const formatTime = (iso) =>
  iso ? new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "—";

export const formatStatus = (status) => {
  const map = {
    pending: "Pending",
    accepted: "Accepted",
    rejected: "Rejected",
    cancelled: "Cancelled",
    fulfilled: "Completed"
  };
  return map[status] || status;
};

export const capitalize = (str) => (str ? str[0].toUpperCase() + str.slice(1) : "");
