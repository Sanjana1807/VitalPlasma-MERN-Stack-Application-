import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [requestEvents, setRequestEvents] = useState([]);

  const socket = useMemo(
    () => io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000", { autoConnect: true }),
    []
  );

  useEffect(() => {
    if (!user) {
      socket.emit("leave_all");
      setNotifications([]);
      setRequestEvents([]);
      return;
    }
    socket.emit("join", user.id || user._id);
    socket.on("notification:new", (payload) => {
      setNotifications((prev) => [payload, ...prev]);
    });
    socket.on("request:updated", (payload) => {
      setRequestEvents((prev) => [payload, ...prev]);
    });
    return () => {
      socket.off("notification:new");
      socket.off("request:updated");
    };
  }, [socket, user]);

  useEffect(() => {
    return () => {
      socket.disconnect();
    };
  }, [socket]);

  return <SocketContext.Provider value={{ socket, notifications, requestEvents }}>{children}</SocketContext.Provider>;
};

export const useSocket = () => useContext(SocketContext);
