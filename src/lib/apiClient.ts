/**
 * Axios client with automatic token attachment and silent refresh on 401.
 *
 * Usage:  import apiClient from "../lib/apiClient";
 *         const res = await apiClient.get("/api/v1/agent/transactions");
 */
import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "",
  headers: { "Content-Type": "application/json" },
});

// ── Attach token to every request ─────────────────────────────────────────
apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  try {
    const raw = localStorage.getItem("token");
    const token = raw ? JSON.parse(raw) : null;
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch { /* skip if token is malformed */ }
  return config;
});

// ── Refresh on 401 ────────────────────────────────────────────────────────
let isRefreshing = false;
let waitQueue: Array<(token: string | null) => void> = [];

const drainQueue = (token: string | null) => {
  waitQueue.forEach(cb => cb(token));
  waitQueue = [];
};

apiClient.interceptors.response.use(
  res => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        waitQueue.push(token => {
          if (!token) return reject(error);
          original.headers.Authorization = `Bearer ${token}`;
          resolve(apiClient(original));
        });
      });
    }

    original._retry = true;
    isRefreshing = true;

    try {
      const raw = localStorage.getItem("refreshToken");
      const refreshToken = raw ? JSON.parse(raw) : null;
      if (!refreshToken) throw new Error("No refresh token");

      const { data } = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL || ""}/api/v1/auth/refresh`,
        { refreshToken },
        { headers: { "Content-Type": "application/json" } },
      );

      const newToken: string = data?.data?.accessToken ?? data?.accessToken;
      localStorage.setItem("token", JSON.stringify(newToken));

      apiClient.defaults.headers.common.Authorization = `Bearer ${newToken}`;
      original.headers.Authorization = `Bearer ${newToken}`;

      drainQueue(newToken);
      return apiClient(original);
    } catch {
      drainQueue(null);
      // Token refresh failed — clear auth and redirect to login
      localStorage.removeItem("token");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("userData");
      window.location.href = `${import.meta.env.BASE_URL}firebase/login`;
      return Promise.reject(error);
    } finally {
      isRefreshing = false;
    }
  },
);

export default apiClient;
