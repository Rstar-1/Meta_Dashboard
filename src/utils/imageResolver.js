const DEFAULT_IMAGE_BASE_URL =
  "https://raw.githubusercontent.com/Devop-98/Generic_Image/refs/heads/main/images";

const BASE_IMAGE_URL = (
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_IMAGE) ||
  globalThis?.process?.env?.VITE_IMAGE ||
  DEFAULT_IMAGE_BASE_URL
).replace(/\/+$/, "");

const API_BASE_URL = (
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL) ||
  globalThis?.process?.env?.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const ABSOLUTE_URL_RE = /^(?:https?:\/\/|data:|blob:|\/\/)/i;
const GITHUB_RAW_URL_RE = /^https?:\/\/raw\.githubusercontent\.com\//i;
const IMAGE_OBJECT_KEYS = ["url", "src", "path", "secure_url", "preview", "image", "avatar", "profileImage"];

const extractImageValue = (val) => {
  const item = Array.isArray(val) ? val[0] : val;
  if (!item) return "";
  if (typeof item === "string") return item;
  if (typeof item === "object") {
    for (const key of IMAGE_OBJECT_KEYS) {
      const candidate = item[key];
      if (typeof candidate === "string" && candidate.trim()) return candidate;
    }
  }
  return "";
};

const GITHUB_BLOB_URL_RE = /^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/i;

const toRawGitHubUrl = (value) => {
  const match = value.match(GITHUB_BLOB_URL_RE);
  if (!match) return value;
  return `https://raw.githubusercontent.com/${match[1]}/${match[2]}/${match[3]}`;
};

export const getGitHubMediaProxyUrl = (rawUrl) => {
  const trimmed = toRawGitHubUrl(extractImageValue(rawUrl).trim());
  if (!GITHUB_RAW_URL_RE.test(trimmed)) return "";
  // Strip ephemeral ?token= query params so backend proxy caches by canonical repo file path.
  const cleanUrl = trimmed.split(/[?#]/)[0];
  return `${API_BASE_URL}/api/media/github?url=${encodeURIComponent(cleanUrl)}`;
};

export const resolveImagePath = (path) => {
  const trimmed = extractImageValue(path).trim();
  if (!trimmed) return "";

  const normalizedUrl = toRawGitHubUrl(trimmed);
  if (ABSOLUTE_URL_RE.test(normalizedUrl)) {
    if (
      GITHUB_RAW_URL_RE.test(normalizedUrl) &&
      !/[?&]token=/i.test(normalizedUrl) &&
      /^https?:\/\/raw\.githubusercontent\.com\/Devop-98\/Generic_Image\//i.test(normalizedUrl)
    ) {
      return getGitHubMediaProxyUrl(normalizedUrl);
    }
    return normalizedUrl;
  }

  const normalized = normalizedUrl.replace(/\\/g, "/");
  if (/^\/(?:src\/)?assets\//i.test(normalized)) {
    return normalized;
  }
  if (/^\/?api\//i.test(normalized)) {
    return `${API_BASE_URL}/${normalized.replace(/^\/+/, "")}`;
  }

  const uploadsIdx = normalized.toLowerCase().indexOf("uploads/");
  if (uploadsIdx !== -1) {
    return `${API_BASE_URL}/${normalized.slice(uploadsIdx)}`;
  }

  let clean = normalized.replace(/^(?:\.\.?\/)*(?:src\/)?assets\/|^\/+/g, "").replace(/^\/+/, "");
  if (BASE_IMAGE_URL.endsWith("/images") && /^images\//i.test(clean)) {
    clean = clean.replace(/^images\/+/i, "");
  }
  const built = BASE_IMAGE_URL ? `${BASE_IMAGE_URL}/${clean}` : `/${clean}`;
  if (/^https?:\/\/raw\.githubusercontent\.com\/Devop-98\/Generic_Image\//i.test(built)) {
    return getGitHubMediaProxyUrl(built);
  }
  return built;
};

export default resolveImagePath;
