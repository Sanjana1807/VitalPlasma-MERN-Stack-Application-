import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const isAuthEndpoint = (url = "") =>
  url.includes("/auth/login") ||
  url.includes("/auth/register") ||
  url.includes("/auth/refresh-token") ||
  url.includes("/auth/logout");

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config || {};
    const status = error.response?.status;
    const hasToken = Boolean(localStorage.getItem("token"));

    if (status !== 401 || original._retry || isAuthEndpoint(original.url) || !hasToken) {
      return Promise.reject(error);
    }

    original._retry = true;
    try {
      const { data } = await axios.post(
        `${BASE_URL}/auth/refresh-token`,
        {},
        { withCredentials: true }
      );
      if (data?.token) {
        localStorage.setItem("token", data.token);
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${data.token}`;
        return api(original);
      }
    } catch (refreshError) {
      localStorage.removeItem("token");
    }
    return Promise.reject(error);
  }
);

export default api;
