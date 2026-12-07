import { memo, useCallback, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import MainLayout from "../../../components/layout/sections/MainLayout";
import Button from "../../../components/common/Button";
import Badge from "../../../components/common/Badge";
import Icon from "../../../components/common/Icon";
import Modal from "../../../components/common/Modal";
import Skeleton from "../../../components/common/Skeleton";
import Table from "../../../components/common/Table";
import { formatDate, showToast } from "../../../utils";
import {
  useControlHostingerVpsMutation,
  useGetHostingerOverviewQuery,
  useGetHostingerWebsiteAnalyticsQuery,
  useLazyGetHostingerDnsZoneQuery,
  useLazyGetHostingerVpsMetricsQuery,
} from "../../../api/endpoints/hostingerApi";
import { useGetProjectsQuery } from "../../../api/endpoints/projectApi";

const TILE_THEMES = ["bg-light-success text-success", "bg-light-warning text-warning", "bg-light-info text-info"];
const SUB_FILTERS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
];

const COLUMNS = {
  subscriptions: [
    { header: "Plan", accessor: "name", style: { fontWeight: 600 } },
    { header: "ID", accessor: "id", ui: "code" },
    { header: "Status", accessor: "status", ui: "status" },
    { header: "Cycle", accessor: "cycle" },
    { header: "Price", accessor: "priceLabel" },
    { header: "Next Billing / Expiry", accessor: "renewalDate" },
  ],
  dns: [
    { header: "Type", accessor: "type", ui: "badge" },
    { header: "Name", accessor: "name", ui: "code" },
    { header: "TTL", accessor: "ttl" },
    { header: "Records", accessor: "content" },
  ],
  files: [
    { header: "Name", accessor: "name", style: { fontWeight: 600 } },
    { header: "Path", accessor: "path", ui: "code" },
    { header: "Type", accessor: "type", ui: "badge" },
    { header: "Size", accessor: "sizeLabel" },
  ],
  readiness: [
    { header: "Check", accessor: "label", style: { fontWeight: 600 } },
    { header: "Status", accessor: "status", ui: "status" },
    { header: "Details", accessor: "detail" },
  ],
};

const formatBytes = (bytes) => {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return "-";
  if (num >= 1024 * 1024 * 1024) return `${(num / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (num >= 1024 * 1024) return `${(num / (1024 * 1024)).toFixed(2)} MB`;
  return num >= 1024 ? `${(num / 1024).toFixed(1)} KB` : `${num} B`;
};

const formatCents = (cents, currency = "USD") => {
  if (cents == null || Number.isNaN(Number(cents))) return "-";
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD" }).format(Number(cents) / 100);
  } catch {
    return `${currency || "USD"} ${(Number(cents) / 100).toFixed(2)}`;
  }
};

const formatMb = (mb) => (Number(mb) > 0 ? (Number(mb) >= 1024 ? `${(Number(mb) / 1024).toFixed(1)} GB` : `${Number(mb)} MB`) : "-");

const statusTheme = (status) => {
  const s = String(status || "").toLowerCase();
  if (["active", "running", "enabled", "ok", "completed", "true"].includes(s)) return "success";
  if (["stopped", "cancelled", "failed", "expired", "disabled", "false"].includes(s)) return "danger";
  return ["pending", "paused", "not_renewing", "in_trial", "processing"].includes(s) ? "warning" : "info";
};

const Card = memo(({ children, className = "", style, onClick }) => (
  <div onClick={onClick} className={`bg-white border-ec rounded-10 p-16 d-shadow ${className}`.trim()} style={{ boxSizing: "border-box", ...style }}>
    {children}
  </div>
));
Card.displayName = "Card";

const StatSelect = memo(({ value, onChange, options }) => (
  <select value={value} onChange={(e) => onChange(e.target.value)} className="mini-select border-ec rounded-5 px-8 mini-text text-dark">
    {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
  </select>
));
StatSelect.displayName = "StatSelect";

const EntityListCard = memo(({ title, subtitle, action, items, emptyText, onItemClick }) => (
  <Card>
    <div className="flex items-start justify-between gap-8 mb-12">
      <div>
        <h4 className="small-text font-600 text-dark">{title}</h4>
        {subtitle && <p className="mini-text text-gray mt-2">{subtitle}</p>}
      </div>
      {action}
    </div>
    <div className="flex flex-column gap-10">
      {items.map((item, idx) => (
        <div
          key={item.key}
          onClick={onItemClick ? () => onItemClick(item) : undefined}
          className={`flex items-center justify-between gap-8 pb-8 bordb ${onItemClick ? "cursor-pointer" : ""}`}
        >
          <div className="flex items-center gap-10" style={{ minWidth: 0 }}>
            <div className={`rounded-5 icon-lg font-700 small-text ${TILE_THEMES[idx % TILE_THEMES.length]}`} style={{ flexShrink: 0 }}>{item.initial}</div>
            <div style={{ minWidth: 0 }}>
              <p className="small-text font-600 text-dark line-clamp1">{item.title}</p>
              <p className="mini-text text-gray line-clamp1">{item.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-10" style={{ flexShrink: 0 }}>
            {item.hint && <span className="mini-text text-primary font-500">{item.hint}</span>}
            <div className="text-right">
              {item.rightTitle && <p className="small-text font-600 text-dark">{item.rightTitle}</p>}
              <Badge size="sm" variant="status" text={item.badgeText} />
            </div>
          </div>
        </div>
      ))}
      {items.length === 0 && <p className="mini-text text-gray text-center py-12">{emptyText}</p>}
    </div>
  </Card>
));
EntityListCard.displayName = "EntityListCard";

const readSpecToken = (project) => {
  const specs = Array.isArray(project?.specifications) ? project.specifications : [];
  const exact = specs.find((s) => /^hostinger_token$/i.test(String(s?.name || "").trim()));
  const fallback = specs.find((s) => /token/i.test(String(s?.name || "").trim()));
  return String((exact || fallback)?.token || "")
    .replace(/^HOSTINGER_TOKEN=/i, "")
    .trim();
};

const SiteTelemetryView = memo(({ domain, token, projectId, websites, onSelectDomain, onBack }) => {
  const { data: telemetryRes, isLoading, isFetching, error, refetch } = useGetHostingerWebsiteAnalyticsQuery(
    { domain, token: token || undefined, projectId: projectId || undefined },
    { skip: !domain }
  );

  const siteOptions = useMemo(() => websites.map((w) => ({ value: w.domain, label: w.domain })), [websites]);
  const telemetry = telemetryRes?.data || null;
  const website = useMemo(() => telemetry?.website || websites.find((w) => w.domain === domain) || {}, [telemetry, websites, domain]);
  const filesSummary = useMemo(() => telemetry?.filesSummary || {}, [telemetry]);
  const ssl = telemetry?.ssl || null;
  const cdn = telemetry?.cdn || null;
  const cache = telemetry?.cache || null;
  const order = telemetry?.order || null;
  const limits = telemetry?.resourceUsage?.limits || null;

  const fileRows = useMemo(
    () => (Array.isArray(telemetry?.files) ? telemetry.files : []).map((f) => ({ ...f, sizeLabel: f.type === "directory" ? "Folder" : formatBytes(f.size_bytes) })),
    [telemetry]
  );

  const readinessRows = useMemo(() => {
    if (!telemetry) return [];
    const sslActive = String(ssl?.status || "").toLowerCase() === "active";
    return [
      { label: "SSL Certificate", status: sslActive ? "Active" : "Inactive", detail: ssl?.provider ? `Provider: ${ssl.provider}` : "No active SSL" },
      { label: "HTTPS Redirect", status: ssl?.is_https_redirect_enabled ? "Active" : "Inactive", detail: ssl?.is_https_redirect_enabled ? "Automatic HTTPS redirect enabled" : "Redirect not enabled" },
      { label: "Hostinger CDN", status: cdn?.is_enabled ? "Active" : "Inactive", detail: cdn?.is_enabled ? "CDN edge caching active" : "CDN disabled" },
      { label: "robots.txt", status: filesSummary.hasRobotsTxt ? "Active" : "Warning", detail: filesSummary.hasRobotsTxt ? "Present in public_html" : "Not found in public_html" },
      { label: "llms.txt / llms-full.txt", status: filesSummary.hasLlmsTxt ? "Active" : "Warning", detail: filesSummary.hasLlmsTxt ? "LLM crawler manifest detected" : "Not found in public_html" },
      { label: ".htaccess", status: filesSummary.hasHtaccess ? "Active" : "Pending", detail: filesSummary.hasHtaccess ? "Apache/LiteSpeed rules present" : "Not found in public_html" },
    ];
  }, [telemetry, ssl, cdn, filesSummary]);

  const kpis = useMemo(
    () => [
      { label: "Website Status", value: website.is_enabled === false ? "Disabled" : "Active", note: `${website.vhost_type || "hosting"} • ${website.username || "-"}`, theme: website.is_enabled === false ? "danger" : "success" },
      { label: "SSL Certificate", value: ssl ? (ssl.status || "Unknown") : isLoading ? "..." : "N/A", note: ssl?.expires_at ? `Expires ${formatDate(ssl.expires_at)}` : ssl?.provider || "SSL status", theme: statusTheme(ssl?.status) },
      { label: "CDN & Cache", value: cdn ? (cdn.is_enabled ? "CDN On" : "CDN Off") : isLoading ? "..." : "N/A", note: cache ? `Cache: ${cache.is_enabled ? "On" : "Off"}` : "Caching status", theme: cdn?.is_enabled ? "success" : "warning" },
      { label: "Public Files", value: telemetry ? `${filesSummary.filesCount ?? 0} files` : isLoading ? "..." : "-", note: telemetry ? `${filesSummary.directoriesCount ?? 0} folders • ${formatBytes(filesSummary.totalBytes)}` : "public_html", theme: "info" },
    ],
    [website, ssl, cdn, cache, telemetry, filesSummary, isLoading]
  );

  const errMsg = error?.data?.message || (typeof error?.data === "string" ? error.data : "");

  return (
    <div className="flex flex-column gap-12">
      <Card className="flex flex-wrap items-center justify-between gap-10 p-12">
        <div className="flex items-center gap-10">
          <Button version="v0" variant="outline" bg="primary" icon="ArrowLeft" text="Back" onClick={onBack} />
          <div className="flex items-center gap-8">
            <h3 className="mid-text font-700 text-dark">Website Telemetry</h3>
            <Badge size="sm" color="info" text={domain} />
            <Badge size="sm" theme={errMsg ? "danger" : "success"} text={isFetching ? "Syncing..." : errMsg ? "Error" : "Live API"} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-8">
          {siteOptions.length > 0 && <StatSelect value={domain} onChange={onSelectDomain} options={siteOptions} />}
          <Button version="v0" variant="outline" bg="primary" icon={isFetching ? "Loading" : "Refresh"} text="Refresh" onClick={() => refetch()} disabled={isFetching} />
          <a href="https://hpanel.hostinger.com" target="_blank" rel="noreferrer" className="px-12 py-6 rounded-5 border-ec bg-forth mini-text font-600 text-primary flex items-center gap-6">
            <Icon name="ExternalLink" width="13" height="13" />
            <span>hPanel Analytics</span>
          </a>
        </div>
      </Card>

      {errMsg ? (
        <Card style={{ borderLeft: "4px solid var(--danger)" }}>
          <p className="small-text font-600 text-danger">Failed to load live Hostinger telemetry</p>
          <p className="mini-text text-gray mt-4">{errMsg}</p>
        </Card>
      ) : (
        <>
          {telemetry?.analyticsNotice && (
            <Card className="p-12 bg-forth" style={{ borderLeft: "4px solid var(--info)" }}>
              <p className="mini-text text-dark"><strong>Live Hostinger API Note:</strong> {telemetry.analyticsNotice}</p>
            </Card>
          )}

          <div className="grid-cols-4 md-grid-cols-2 sm-grid-cols-1 gap-10">
            {kpis.map((kpi) => (
              <Card key={kpi.label} className="p-12">
                <div className="flex items-center justify-between gap-6">
                  <span className="mini-text font-500 text-gray">{kpi.label}</span>
                  <Badge size="sm" variant="status" theme={kpi.theme} text={kpi.value} />
                </div>
                <h3 className="title-text font-700 text-dark mt-6 capitalize">{kpi.value}</h3>
                <p className="mini-text text-gray mt-4">{kpi.note}</p>
              </Card>
            ))}
          </div>

          <div className="grid-cols-2 md-grid-cols-1 sm-grid-cols-1 gap-12">
            <Card>
              <h4 className="small-text font-600 text-dark mb-10">Hosting Plan &amp; Resource Limits</h4>
              {isLoading ? <Skeleton height="120px" /> : (
                <div className="flex flex-column gap-8 mini-text">
                  {[
                    ["Plan", order?.plan?.name || "-"],
                    ["Order ID / Status", `${website.order_id || "-"} (${order?.status || "active"})`],
                    ["Root Directory", website.root_directory || "-", true],
                    ["Memory / CPU / Process Limits", limits ? `${formatBytes(limits.memory_bytes)} • ${limits.cpu_percent}% CPU • ${limits.processes} procs` : "-"],
                    ["Created At", website.created_at ? formatDate(website.created_at) : "-"],
                  ].map(([lbl, val, isCode], idx, arr) => (
                    <div key={lbl} className={`flex justify-between ${idx < arr.length - 1 ? "pb-6 bordb" : ""}`}>
                      <span className="text-gray">{lbl}</span>
                      {isCode ? <code className="text-dark">{val}</code> : <strong className="text-dark">{val}</strong>}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <h4 className="small-text font-600 text-dark mb-10">Live Security &amp; SEO File Checks</h4>
              <Table data={readinessRows} columns={COLUMNS.readiness} loading={isLoading} showControls={false} collapsible={false} minWidth="100%" />
            </Card>
          </div>

          <Card>
            <div className="flex items-center justify-between gap-8 mb-10">
              <div>
                <h4 className="small-text font-600 text-dark">public_html Files ({fileRows.length})</h4>
                <p className="mini-text text-gray mt-2">Real-time directory listing from Hostinger File API</p>
              </div>
              {telemetry?.fetchedAt && <span className="mini-text text-gray">Synced {formatDate(telemetry.fetchedAt, "datetime-long")}</span>}
            </div>
            <Table data={fileRows} columns={COLUMNS.files} loading={isLoading} showControls={false} collapsible={false} minWidth="100%" />
          </Card>
        </>
      )}
    </div>
  );
});
SiteTelemetryView.displayName = "SiteTelemetryView";

const VpsCard = memo(({ vm, pendingAction, onPower, onMetrics }) => {
  const isRunning = String(vm.state || "").toLowerCase() === "running";
  const powerAct = isRunning ? "stop" : "start";
  const ipv4 = Array.isArray(vm.ipv4) ? vm.ipv4.map((ip) => ip?.address || ip).filter(Boolean).join(", ") : "-";

  return (
    <div className="bg-forth border-ec rounded-10 p-14 flex flex-column gap-10">
      <div className="flex items-center justify-between gap-8">
        <div>
          <h4 className="small-text font-600 text-dark">{vm.hostname || vm.name || `VPS #${vm.id}`}</h4>
          <p className="mini-text text-gray">ID: {vm.id} • IPv4: {ipv4}</p>
        </div>
        <Badge size="sm" theme={statusTheme(vm.state)} text={vm.state || "unknown"} />
      </div>
      <div className="flex flex-wrap gap-10 bg-white border-ec rounded-5 p-10 mini-text text-gray">
        <span>CPU: <strong className="text-dark">{vm.cpu ?? vm.cpus ?? "-"} vCPU</strong></span>
        <span>RAM: <strong className="text-dark">{formatMb(vm.ram ?? vm.memory)}</strong></span>
        <span>Disk: <strong className="text-dark">{formatMb(vm.disk)}</strong></span>
      </div>
      <div className="flex flex-wrap gap-8">
        <Button version="v0" bg={isRunning ? "danger" : "success"} color="white" icon={isRunning ? undefined : "Play"} text={pendingAction === `${vm.id}:${powerAct}` ? (isRunning ? "Stopping..." : "Starting...") : (isRunning ? "Stop" : "Start")} disabled={Boolean(pendingAction)} onClick={() => onPower(vm, powerAct)} />
        <Button version="v0" variant="outline" icon="Refresh" text={pendingAction === `${vm.id}:restart` ? "Restarting..." : "Restart"} disabled={Boolean(pendingAction)} onClick={() => onPower(vm, "restart")} />
        <Button version="v0" variant="outline" icon="Analytic" text="Metrics" onClick={() => onMetrics(vm)} />
      </div>
    </div>
  );
});
VpsCard.displayName = "VpsCard";

const Hostinger = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedSite, setSelectedSite] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [subFilter, setSubFilter] = useState("all");
  const [modalMode, setModalMode] = useState(null);
  const [pendingVpsAction, setPendingVpsAction] = useState(null);

  const cameFromProjects = Boolean(location.state?.fromProjects);
  const targetProjectId = String(location.state?.projectId || "").trim();
  const stateProject = location.state?.project || null;

  const { data: projectsRes, isLoading: isProjectsLoading, isFetching: isProjectsFetching } = useGetProjectsQuery(
    { type: "hostinger", isActive: true, isDeleted: false, limit: 50 },
    { skip: !cameFromProjects || !targetProjectId, refetchOnMountOrArgChange: true },
  );
  const hostingerProjects = useMemo(() => {
    const raw = projectsRes?.data?.projects ?? (Array.isArray(projectsRes?.data) ? projectsRes.data : []);
    return Array.isArray(raw) ? raw : [];
  }, [projectsRes]);

  const activeProject = useMemo(() => {
    if (!cameFromProjects || !targetProjectId) return null;
    if (hostingerProjects.length) {
      const matched = hostingerProjects.find((p) => p.id === targetProjectId || p._id === targetProjectId);
      if (matched) return matched;
    }
    if (isProjectsLoading || isProjectsFetching) {
      if (stateProject && (stateProject.id === targetProjectId || stateProject._id === targetProjectId)) {
        return stateProject;
      }
    }
    return null;
  }, [cameFromProjects, targetProjectId, hostingerProjects, isProjectsLoading, isProjectsFetching, stateProject]);

  const activeProjectId = activeProject?.id || activeProject?._id || "";
  const activeToken = useMemo(() => (activeProject ? readSpecToken(activeProject) : ""), [activeProject]);
  const canLoadHostinger = Boolean(cameFromProjects && activeProjectId && activeToken);

  const { data: overviewRes, isLoading: isOverviewLoading, isFetching, error, refetch } = useGetHostingerOverviewQuery(
    {
      token: activeToken || undefined,
      projectId: activeProjectId || undefined,
    },
    { skip: !canLoadHostinger },
  );
  const isLoading = (cameFromProjects && isProjectsLoading) || isOverviewLoading;
  const [fetchDnsZone, dnsState] = useLazyGetHostingerDnsZoneQuery();
  const [fetchVpsMetrics, metricsState] = useLazyGetHostingerVpsMetricsQuery();
  const [controlVps] = useControlHostingerVpsMutation();

  const overview = useMemo(() => (canLoadHostinger ? overviewRes?.data || {} : {}), [canLoadHostinger, overviewRes]);
  const summary = useMemo(() => overview.summary || {}, [overview.summary]);
  const websites = useMemo(() => (Array.isArray(overview.websites) ? overview.websites : []), [overview.websites]);
  const domains = useMemo(() => (Array.isArray(overview.domains) ? overview.domains : []), [overview.domains]);
  const subscriptions = useMemo(() => (Array.isArray(overview.subscriptions) ? overview.subscriptions : []), [overview.subscriptions]);
  const virtualMachines = useMemo(() => (Array.isArray(overview.virtualMachines) ? overview.virtualMachines : []), [overview.virtualMachines]);
  const sectionErrors = overview.errors || {};

  const query = search.trim().toLowerCase();
  const filterBy = useCallback(
    (list, keys) => (!query ? list : list.filter((it) => keys.some((k) => String(it[k] || "").toLowerCase().includes(query)))),
    [query]
  );

  const websiteRows = useMemo(
    () => filterBy(websites, ["domain", "website_type", "username"]).map((w) => ({ ...w, website_type: w.website_type || "hosting", statusText: w.is_enabled === false ? "Inactive" : "Active" })),
    [websites, filterBy]
  );
  const domainRows = useMemo(
    () => filterBy(domains, ["domain", "status", "type"]).map((d) => ({ ...d, status: d.status || "Active", createdLabel: d.created_at ? formatDate(d.created_at) : "-", expiresLabel: d.expires_at ? formatDate(d.expires_at) : "-" })),
    [domains, filterBy]
  );
  const filteredVps = useMemo(() => filterBy(virtualMachines, ["name", "hostname", "state", "id"]), [virtualMachines, filterBy]);
  const subscriptionRows = useMemo(
    () =>
      filterBy(subscriptions, ["name", "id", "status"])
        .filter((s) => (subFilter === "all" ? true : (String(s.status || "").toLowerCase() === "active") === (subFilter === "active")))
        .map((s) => ({
          ...s,
          cycle: s.billing_period ? `${s.billing_period} ${s.billing_period_unit || ""}` : "-",
          priceLabel: formatCents(s.total_price, s.currency_code),
          renewalDate: s.next_billing_at ? formatDate(s.next_billing_at) : s.expires_at ? formatDate(s.expires_at) : "-",
        })),
    [subscriptions, filterBy, subFilter]
  );

  const handleRefresh = useCallback(async () => {
    await refetch();
    showToast("Hostinger data refreshed", "success");
  }, [refetch]);

  const handleOpenAnalytics = useCallback((domain) => { if (domain) setSelectedSite(domain); }, []);
  const handleCloseAnalytics = useCallback(() => setSelectedSite(null), []);
  const handleTabChange = useCallback((tab) => { setSelectedSite(null); setActiveTab(tab); setPage(1); }, []);
  const handleSearchChange = useCallback((val) => { setSearch(typeof val === "string" ? val : val?.target?.value ?? ""); setPage(1); }, []);
  const handleInspectDns = useCallback((domain) => { if (!domain) return; setModalMode({ type: "dns", target: domain }); fetchDnsZone({ domain, token: activeToken || undefined, projectId: activeProjectId || undefined }); }, [fetchDnsZone, activeToken, activeProjectId]);
  const handleInspectVpsMetrics = useCallback((vm) => { setModalMode({ type: "vps", target: vm }); fetchVpsMetrics({ id: vm.id, token: activeToken || undefined, projectId: activeProjectId || undefined }); }, [fetchVpsMetrics, activeToken, activeProjectId]);
  const handleVpsPower = useCallback(async (vm, action) => {
    setPendingVpsAction(`${vm.id}:${action}`);
    try {
      await controlVps({ id: vm.id, action, token: activeToken || undefined, projectId: activeProjectId || undefined }).unwrap();
      showToast(`VPS ${vm.name || vm.id}: ${action} triggered`, "success");
    } catch (err) {
      showToast(err?.data?.message || `Failed to ${action} VPS`, "error");
    } finally {
      setPendingVpsAction(null);
    }
  }, [controlVps, activeToken, activeProjectId]);
  const handleClearFilters = useCallback(() => { setSearch(""); setSubFilter("all"); setPage(1); }, []);
  const closeModal = useCallback(() => setModalMode(null), []);

  const dnsRecords = useMemo(() => {
    const raw = dnsState.data?.data?.records ?? dnsState.data?.data?.raw ?? [];
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((rec) =>
      Array.isArray(rec.records) && rec.records.length
        ? rec.records.map((sub) => ({ type: rec.type, name: rec.name || "@", ttl: rec.ttl ?? 300, priority: sub.priority ?? rec.priority, content: sub.content || sub.value || "-" }))
        : [{ type: rec.type, name: rec.name || "@", ttl: rec.ttl ?? 300, priority: rec.priority, content: rec.content || "-" }]
    );
  }, [dnsState.data]);

  const websiteColumns = useMemo(() => [
    { header: "Domain", accessor: "domain", style: { fontWeight: 600 } },
    { header: "Type", accessor: "website_type", ui: "badge" },
    { header: "Username", accessor: "username" },
    { header: "Root Directory", accessor: "root_directory", ui: "code" },
    { header: "Status", accessor: "statusText", ui: "status" },
    { header: "Telemetry", accessor: "actions", ui: "actions", allowAllRoleActions: true, actions: [{ icon: "Analytic", bg: "light-primary", color: "primary", title: "Inspect Website Telemetry", onClick: (r) => handleOpenAnalytics(r.domain) }] },
  ], [handleOpenAnalytics]);

  const domainColumns = useMemo(() => [
    { header: "Domain", accessor: "domain", style: { fontWeight: 600 } },
    { header: "Status", accessor: "status", ui: "status" },
    { header: "Created", accessor: "createdLabel" },
    { header: "Expires", accessor: "expiresLabel" },
    { header: "Actions", accessor: "actions", ui: "actions", allowAllRoleActions: true, actions: [{ icon: "Eye", bg: "light-info", color: "info", title: "Inspect DNS", onClick: (r) => handleInspectDns(r.domain) }] },
  ], [handleInspectDns]);

  const viewData = useMemo(() => {
    const activeWeb = websites.filter((w) => w.is_enabled !== false).length;
    const activeSubs = summary.activeSubscriptionsCount ?? subscriptions.filter((s) => String(s.status || "").toLowerCase() === "active").length;
    return {
      summary: [
        { label: "Websites", val: summary.websitesCount ?? websites.length, note: `↗ ${activeWeb} active sites`, cls: "text-success", tab: "websites", icon: "Globe", tile: TILE_THEMES[0] },
        { label: "Domains", val: summary.domainsCount ?? domains.length, note: domains[0]?.expires_at ? `Renews ${formatDate(domains[0].expires_at)}` : "Registered portfolio", cls: "text-warning", tab: "domains", icon: "CopyLink", tile: TILE_THEMES[1] },
        { label: "Subscriptions", val: summary.subscriptionsCount ?? subscriptions.length, note: `↗ ${activeSubs} active plans`, cls: "text-success", tab: "subscriptions", icon: "Receipt", tile: TILE_THEMES[2] },
      ],
      sideWebsites: websiteRows.map((s, i) => ({ key: s.domain || i, domain: s.domain, initial: (s.domain || "S").charAt(0).toUpperCase(), title: s.domain, subtitle: `${s.website_type} • ${s.username || ""}`, hint: "Telemetry ›", badgeText: s.statusText })),
      sideSubs: subscriptionRows.slice(0, 6).map((s, i) => ({ key: s.id || i, initial: (s.name || "P").charAt(0).toUpperCase(), title: s.name || "Plan", subtitle: s.renewalDate, rightTitle: s.priceLabel, badgeText: s.status || "Active" })),
      tabs: [
        { name: "Overview", value: "overview", icon: "Grid" },
        { name: "Websites", value: "websites", count: websites.length, icon: "Globe" },
        { name: "Domains & DNS", value: "domains", count: domains.length, icon: "CopyLink" },
        { name: "VPS Nodes", value: "vps", count: virtualMachines.length, icon: "AI" },
        { name: "Subscriptions", value: "subscriptions", count: subscriptions.length, icon: "Receipt" },
      ],
      tables: {
        websites: { title: "Hosted Websites", subtitle: "Click Telemetry icon to inspect SSL, CDN, Cache & public_html files", data: websiteRows, columns: websiteColumns, placeholder: "Search websites by domain or username..." },
        domains: { title: "Domains & DNS", subtitle: "Registered domain portfolio", data: domainRows, columns: domainColumns, placeholder: "Search domains..." },
        subscriptions: { title: "Billing Subscriptions", subtitle: "Active and expired Hostinger plans", data: subscriptionRows, columns: COLUMNS.subscriptions, placeholder: "Search subscriptions..." },
      },
    };
  }, [summary, websites, domains, subscriptions, virtualMachines.length, websiteRows, domainRows, websiteColumns, domainColumns, subscriptionRows]);

  const filterFields = useMemo(
    () => (activeTab === "subscriptions"
      ? [{ type: "select", label: "Subscription Status", options: SUB_FILTERS, value: subFilter, onChange: (v) => { setSubFilter(typeof v === "string" ? v : v?.value || "all"); setPage(1); } }]
      : undefined),
    [activeTab, subFilter]
  );

  const apiError = error?.data?.message || (typeof error?.data === "string" ? error.data : "");
  const activeTable = canLoadHostinger && !selectedSite ? viewData.tables[activeTab] : null;
  const onWebsiteCardClick = useCallback((item) => handleOpenAnalytics(item.domain), [handleOpenAnalytics]);

  const quickAction = useMemo(
    () =>
      canLoadHostinger ? (
        <div className="flex flex-wrap items-center gap-10">
          <Badge variant="status" theme={apiError ? "danger" : overview.configured ? "success" : "warning"} text={apiError ? "Error" : overview.configured ? "Connected" : "Checking"} />
          <Button version="v2" variant="outline" border="primary" color="primary" icon={isFetching ? "Loading" : "Refresh"} text={isFetching ? "Syncing..." : "Refresh"} onClick={handleRefresh} disabled={isFetching} />
        </div>
      ) : null,
    [canLoadHostinger, apiError, overview.configured, isFetching, handleRefresh]
  );

  const customModal = useMemo(
    () => (
      <Modal
        isOpen={Boolean(modalMode)}
        onClose={closeModal}
        title={modalMode?.type === "dns" ? `DNS Zone — ${modalMode.target}` : `VPS Metrics — ${modalMode?.target?.hostname || modalMode?.target?.name || modalMode?.target?.id || ""}`}
        size="lg"
      >
        <div className="p-16">
          {modalMode?.type === "dns" ? (
            dnsState.error ? <p className="small-text text-danger text-center py-20">{dnsState.error?.data?.message || "Unable to load DNS zone."}</p> : (
              <Table data={dnsRecords} columns={COLUMNS.dns} loading={dnsState.isFetching} showControls={false} collapsible={false} minWidth="100%" />
            )
          ) : metricsState.isFetching ? <Skeleton height="160px" /> : metricsState.error ? (
            <p className="small-text text-danger text-center py-20">{metricsState.error?.data?.message || "Unable to load VPS metrics."}</p>
          ) : (
            <pre className="bg-forth border-ec rounded-10 p-12 mini-text text-dark" style={{ maxHeight: "55vh", overflow: "auto", whiteSpace: "pre-wrap" }}>
              {JSON.stringify(metricsState.data?.data ?? {}, null, 2)}
            </pre>
          )}
        </div>
      </Modal>
    ),
    [modalMode, closeModal, dnsState.error, dnsState.isFetching, dnsRecords, metricsState.isFetching, metricsState.error, metricsState.data]
  );

  return (
    <MainLayout
      entityName="Hostinger"
      itemName="item"
      showSidebar={false}
      headerIcon="Rocket"
      headerTitle="Hostinger Cloud & Hosting"
      headerSub="Real-time portfolio across websites, SSL/CDN/files, domains, VPS, and subscriptions"
      quickAction={quickAction}
      tabs={viewData.tabs}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      filterDescription={selectedSite ? `Inspecting live Hostinger telemetry for ${selectedSite}` : "Filter Hostinger websites, domains, VPS nodes, or subscriptions"}
      filterFields={filterFields}
      showStatusFilter={false}
      hasActiveFilters={Boolean(query || subFilter !== "all")}
      onClearAllFilters={handleClearFilters}
      showTable={Boolean(activeTable)}
      tableTitle={activeTable?.title}
      tableSubtitle={activeTable?.subtitle}
      data={activeTable?.data || []}
      columns={activeTable?.columns || []}
      loading={isLoading}
      searchQuery={search}
      onSearchChange={handleSearchChange}
      searchPlaceholder={activeTable?.placeholder}
      currentPage={page}
      onPageChange={setPage}
      collapsible={false}
      minWidth="100%"
      maxVisibleColumns={6}
      showModal={false}
      showAddButton={false}
      customModal={customModal}
    >
      <div className="flex flex-column gap-12">
        {!canLoadHostinger && !isLoading ? (
          <Card className="p-20 text-center">
            <h3 className="mid-text font-600 text-dark">No Hostinger Project Selected</h3>
            <p className="small-text text-gray mt-4">
              Select a Hostinger workspace card from Projects to view websites, domains, VPS nodes, and subscriptions.
            </p>
            <Button
              version="v2"
              bg="primary"
              color="white"
              icon="Builder"
              text="Go to Projects"
              onClick={() => navigate("/projects")}
              className="mt-12"
            />
          </Card>
        ) : (
          <>
            {apiError && (
              <Card className="flex items-center justify-between gap-12" style={{ borderLeft: "4px solid var(--danger)" }}>
                <div>
                  <p className="small-text font-600 text-danger">Hostinger Connection Issue</p>
                  <p className="mini-text text-gray mt-2">{apiError}</p>
                </div>
                <Button version="v2" variant="outline" bg="danger" text="Retry" onClick={handleRefresh} />
              </Card>
            )}

            {selectedSite ? (
              <SiteTelemetryView domain={selectedSite} token={activeToken} projectId={activeProjectId} websites={websites} onSelectDomain={handleOpenAnalytics} onBack={handleCloseAnalytics} />
            ) : (
              <>
                {activeTab === "overview" && (isLoading ? (
                  <div className="grid-cols-3 md-grid-cols-2 sm-grid-cols-1 gap-12">{[1, 2, 3].map((n) => <Card key={n}><Skeleton height="120px" /></Card>)}</div>
                ) : (
                  <div className="flex flex-column gap-12">
                    {Object.keys(sectionErrors).length > 0 && (
                      <Card className="p-12 flex flex-wrap gap-12">
                        {Object.entries(sectionErrors).map(([sec, msg]) => <span key={sec} className="mini-text text-warning"><strong className="capitalize">{sec}:</strong> {msg}</span>)}
                      </Card>
                    )}

                    <div className="grid-cols-3 md-grid-cols-3 sm-grid-cols-1 gap-12">
                      {viewData.summary.map((s) => (
                        <Card key={s.label} className="flex items-center justify-between gap-12 cursor-pointer" onClick={() => handleTabChange(s.tab)}>
                          <div>
                            <p className="mini-text text-gray">{s.label}</p>
                            <h3 className="title-text font-700 text-dark mt-2">{s.val}</h3>
                            <p className={`mini-text font-500 mt-2 ${s.cls}`}>{s.note}</p>
                          </div>
                          <div className={`icon-lg rounded-10 ${s.tile}`}><Icon name={s.icon} width="18" height="18" /></div>
                        </Card>
                      ))}
                    </div>

                    <div className="grid-cols-12 md-grid-cols-1 sm-grid-cols-1 gap-12 items-start">
                      <div className="md-col-span-full sm-col-span-full" style={{ gridColumn: "span 7 / span 7" }}>
                        <EntityListCard
                          title="Websites"
                          subtitle="Click any website to inspect live SSL, CDN, Cache, resource limits, and public_html files"
                          action={<Button version="v0" variant="outline" bg="primary" text="View all" onClick={() => handleTabChange("websites")} />}
                          items={viewData.sideWebsites}
                          emptyText="No websites found."
                          onItemClick={onWebsiteCardClick}
                        />
                      </div>
                      <div className="md-col-span-full sm-col-span-full" style={{ gridColumn: "span 5 / span 5" }}>
                        <EntityListCard
                          title="Subscriptions"
                          subtitle="Billing plans & renewals"
                          action={<StatSelect value={subFilter} onChange={setSubFilter} options={SUB_FILTERS} />}
                          items={viewData.sideSubs}
                          emptyText="No subscriptions found."
                        />
                      </div>
                    </div>
                  </div>
                ))}

                {activeTab === "vps" && (
                  <Card>
                    {filteredVps.length === 0 ? <p className="small-text text-gray text-center py-20">{sectionErrors.virtualMachines || "No VPS instances found."}</p> : (
                      <div className="grid-cols-3 md-grid-cols-2 sm-grid-cols-1 gap-12">
                        {filteredVps.map((vm) => <VpsCard key={vm.id} vm={vm} pendingAction={pendingVpsAction} onPower={handleVpsPower} onMetrics={handleInspectVpsMetrics} />)}
                      </div>
                    )}
                  </Card>
                )}
              </>
            )}
          </>
        )}
      </div>
    </MainLayout>
  );
};

export default memo(Hostinger);
