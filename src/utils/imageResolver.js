const BASE_IMAGE_URL = (
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_IMAGE) ||
  globalThis?.process?.env?.VITE_IMAGE ||
  "https://raw.githubusercontent.com/Rstar-1/generic_images/refs/heads/main/ashmita/"
).replace(/\/+$/, "");

const API_BASE_URL = (
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL) ||
  globalThis?.process?.env?.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const ABSOLUTE_URL_RE = /^(?:https?:\/\/|data:|blob:|\/\/)/i;

export const getGitHubMediaProxyUrl = (rawUrl) =>
  typeof rawUrl === "string" && /^https?:\/\/raw\.githubusercontent\.com\//i.test(rawUrl.trim())
    ? `${API_BASE_URL}/api/media/github?url=${encodeURIComponent(rawUrl.trim())}`
    : "";

export const resolveImagePath = (path) => {
  if (!path || typeof path !== "string") return path || "";
  const trimmed = path.trim();
  if (!trimmed || ABSOLUTE_URL_RE.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/api/")) return `${API_BASE_URL}${trimmed}`;

  const clean = trimmed.replace(/^(?:\.\.?\/)*(?:src\/)?assets\/|^\/+/g, "").replace(/^\/+/, "");
  return BASE_IMAGE_URL ? `${BASE_IMAGE_URL}/${clean}` : `/${clean}`;
};

export default resolveImagePath;
