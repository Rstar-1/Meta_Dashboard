const BASE_IMAGE_URL = (
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_IMAGE) ||
  globalThis?.process?.env?.VITE_IMAGE ||
  "https://raw.githubusercontent.com/Rstar-1/generic_images/refs/heads/main/ashmita/"
).replace(/\/+$/, "");

const ABSOLUTE_URL_RE = /^(?:https?:\/\/|data:|blob:|\/\/)/i;

export const resolveImagePath = (path) => {
  if (!path || typeof path !== "string") return path || "";
  const trimmed = path.trim();
  if (!trimmed || ABSOLUTE_URL_RE.test(trimmed)) return trimmed;

  const clean = trimmed.replace(/^(?:\.\.?\/)*(?:src\/)?assets\/|^\/+/g, "").replace(/^\/+/, "");
  return BASE_IMAGE_URL ? `${BASE_IMAGE_URL}/${clean}` : `/${clean}`;
};

export default resolveImagePath;
