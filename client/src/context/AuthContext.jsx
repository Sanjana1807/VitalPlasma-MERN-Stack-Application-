import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext();
const DASHBOARD_ROUTES = {
  donor: "/donor/dashboard",
  hospital: "/hospital/dashboard",
  admin: "/admin/dashboard"
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [loading, setLoading] = useState(true);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("token", data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    await api.post("/auth/register", payload);
  };

  const logout = () => {
    if (localStorage.getItem("token")) {
      api.post("/auth/logout").catch(() => null);
    }
    localStorage.removeItem("token");
    setToken("");
    setUser(null);
  };

  useEffect(() => {
    const boot = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return setLoading(false);
        setToken(token);
        const { data } = await api.get("/auth/me");
        setUser(data.user);
      } catch (e) {
        localStorage.removeItem("token");
        setToken("");
      } finally {
        setLoading(false);
      }
    };
    boot();
  }, []);

  const getDashboardRoute = (role) => DASHBOARD_ROUTES[role] || "/";

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, getDashboardRoute }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
