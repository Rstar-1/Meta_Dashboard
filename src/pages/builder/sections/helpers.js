export const TILE_THEMES = [
  "bg-light-success text-success",
  "bg-light-warning text-warning",
  "bg-light-info text-info",
];

const SUCCESS_STATES = new Set(["active", "running", "enabled", "ok", "completed", "success", "true", "open", "merged", "clean"]);
const DANGER_STATES = new Set(["stopped", "cancelled", "failed", "failure", "expired", "disabled", "false", "closed", "error"]);
const WARNING_STATES = new Set(["pending", "paused", "not_renewing", "in_trial", "processing", "queued", "in_progress", "warning"]);

export const statusTheme = (status) => {
  const normalized = String(status || "").trim().toLowerCase();
  if (SUCCESS_STATES.has(normalized)) return "success";
  if (DANGER_STATES.has(normalized)) return "danger";
  if (WARNING_STATES.has(normalized)) return "warning";
  return "info";
};

export const cleanSpecValue = (name = "", val = "") => {
  const raw = String(val || "").trim();
  const key = String(name || "").trim();
  if (key && raw.toUpperCase().startsWith(`${key.toUpperCase()}=`)) {
    return raw.slice(key.length + 1).trim();
  }
  return raw.replace(/^(?:HOSTINGER_TOKEN|GITHUB_TOKEN|GITHUB_OWNER|GITHUB_REPO|ACCESS_TOKEN|TOKEN)=/i, "").trim();
};

export const readProjectSpec = (project, exactRe, fallbackRe) => {
  const specs = Array.isArray(project?.specifications) ? project.specifications : [];
  const match =
    specs.find((s) => exactRe.test(String(s?.name || "").trim())) ||
    (fallbackRe ? specs.find((s) => fallbackRe.test(String(s?.name || "").trim())) : null);
  return cleanSpecValue(match?.name, match?.token || "");
};

export const formatProjectOptionLabel = (project) =>
  `${project?.title || "Untitled"}${project?.projectId ? ` (${project.projectId})` : ""}`;

export const filterTableRows = (rows, query) => {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return rows;
  return rows.filter((row) =>
    Object.values(row || {}).some((val) => typeof val !== "object" && String(val || "").toLowerCase().includes(q)),
  );
};
