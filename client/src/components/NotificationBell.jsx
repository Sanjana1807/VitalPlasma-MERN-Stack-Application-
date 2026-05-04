import { useEffect, useMemo, useState, useRef } from "react";
import api from "../services/api";
import { useSocket } from "../context/SocketContext";
import { useUI } from "../context/UIContext";
import { formatTime } from "../utils/format";

const NotificationBell = () => {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const { notifications } = useSocket();
  const { showToast } = useUI();
  const ref = useRef(null);

  const unreadCount = useMemo(() => items.filter((item) => !item.isRead).length, [items]);

  const loadNotifications = async () => {
    try {
      const { data } = await api.get("/notifications");
      setItems(data);
    } catch (error) {
      // Silent — toast on user actions only
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  useEffect(() => {
    if (!notifications.length) return;
    setItems((prev) => [
      ...notifications.map((n) => ({ ...n, _id: `socket-${Date.now()}-${Math.random()}`, isRead: false })),
      ...prev
    ]);
  }, [notifications]);

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const markAsRead = async (id) => {
    if (String(id).startsWith("socket-")) return;
    try {
      await api.patch(`/notifications/${id}/read`);
      setItems((prev) => prev.map((item) => (item._id === id ? { ...item, isRead: true } : item)));
    } catch (error) {
      showToast("Could not mark as read", "error");
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.patch("/notifications/read-all");
      setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
      showToast("All notifications marked as read", "success");
    } catch (error) {
      showToast("Could not mark all as read", "error");
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        aria-label="Toggle notifications"
        onClick={() => setOpen((p) => !p)}
        className="relative rounded-xl border border-slate-200 px-3 py-1.5 text-sm transition hover:bg-slate-100 dark:border-ink-800 dark:hover:bg-ink-800"
      >
        🔔
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 max-h-96 w-80 overflow-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl animate-slide-up dark:border-ink-800 dark:bg-ink-900">
          <div className="mb-2 flex items-center justify-between px-2 py-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Notifications</p>
            {items.length > 0 && (
              <button onClick={markAllAsRead} className="text-xs font-medium text-brand-500 hover:text-brand-600">
                Mark all read
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="p-4 text-center text-sm text-slate-500">No notifications yet</p>
          ) : (
            <div className="space-y-1">
              {items.map((item) => (
                <button
                  key={item._id}
                  onClick={() => markAsRead(item._id)}
                  className={`block w-full rounded-xl p-3 text-left text-sm transition-all duration-200 ${
                    item.isRead
                      ? "bg-slate-50 hover:bg-slate-100 dark:bg-ink-800/50 dark:hover:bg-ink-800"
                      : "bg-brand-50 hover:bg-brand-100 dark:bg-brand-500/10 dark:hover:bg-brand-500/20"
                  }`}
                >
                  <p className="font-semibold">{item.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{item.message}</p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {item.createdAt ? formatTime(item.createdAt) : "Just now"}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
