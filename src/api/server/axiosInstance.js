import axios from "axios";

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
  timeout: 120000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor
axiosInstance.interceptors.response.use(
  (response) => {
    const method = String(response?.config?.method || "").toLowerCase();
    const url = String(response?.config?.url || "").toLowerCase();
    if (
      typeof window !== "undefined" &&
      ["post", "put", "patch", "delete"].includes(method) &&
      !url.includes("/notifications")
    ) {
      window.dispatchEvent(new CustomEvent("api-mutation-completed"));
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      const msg = String(error.response?.data?.message || "").toLowerCase();
      const url = String(error.config?.url || "").toLowerCase();
      const isUpstreamSocialError =
        msg.includes("youtube") ||
        msg.includes("meta") ||
        msg.includes("facebook") ||
        msg.includes("instagram") ||
        (url.includes("/social/") && !msg.includes("token") && !msg.includes("authorization"));
      if (!isUpstreamSocialError) {
        localStorage.removeItem("token");
        localStorage.removeItem("appState");
      }
    }

    return Promise.reject(error);
  },
);

export default axiosInstance;
