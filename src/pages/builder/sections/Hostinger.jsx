import { memo, useCallback, useMemo, useState } from "react";
import Badge from "../../../components/common/Badge";
import Button from "../../../components/common/Button";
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
import { filterTableRows, readProjectSpec, statusTheme } from "./helpers";
import { Card, KpiGrid, PartialErrorsBanner, ProjectWarningBanner } from "./shared";

const COLUMNS = {
  websites: [
    { header: "Domain", accessor: "domain", style: { fontWeight: 600 } },
    { header: "Type", accessor: "vhost_type", ui: "badge" },
    { header: "Username", accessor: "username" },
    { header: "Status", accessor: "statusLabel", ui: "status" },
    { header: "Created", accessor: "createdLabel" },
    { header: "Actions", accessor: "actions", ui: "actions", allowAllRoleActions: true },
  ],
  domains: [
    { header: "Domain", accessor: "domain", style: { fontWeight: 600 } },
    { header: "Type", accessor: "type", ui: "badge" },
    { header: "Status", accessor: "status", ui: "status" },
    { header: "Expires", accessor: "expiryLabel" },
    { header: "Actions", accessor: "actions", ui: "actions", allowAllRoleActions: true },
  ],
  vps: [
    { header: "Hostname", accessor: "hostname", style: { fontWeight: 600 } },
    { header: "Plan", accessor: "plan" },
    { header: "State", accessor: "state", ui: "status" },
    { header: "Specs", accessor: "specsLabel" },
    { header: "Actions", accessor: "actions", ui: "actions", allowAllRoleActions: true },
  ],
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

const formatDnsContent = (record) => {
  if (Array.isArray(record?.records)) {
    return record.records.map((r) => r?.content || r?.value || JSON.stringify(r)).filter(Boolean).join(", ") || "-";
  }
  return record?.content || record?.value || "-";
};

const SiteTelemetryView = memo(({ domain, token, projectId, websites, onBack }) => {
  const { data: telemetryRes, isLoading, isFetching, error, refetch } = useGetHostingerWebsiteAnalyticsQuery(
    { domain, token: token || undefined, projectId: projectId || undefined },
    { skip: !domain },
  );

  const telemetry = telemetryRes?.data || null;
  const website = useMemo(() => telemetry?.website || websites.find((w) => w.domain === domain) || {}, [telemetry, websites, domain]);
  const filesSummary = useMemo(() => telemetry?.filesSummary || {}, [telemetry]);
  const ssl = telemetry?.ssl || null;
  const cdn = telemetry?.cdn || null;
  const cache = telemetry?.cache || null;
  const order = telemetry?.order || null;
  const limits = telemetry?.resourceUsage?.limits || null;
  const subdomains = useMemo(() => (Array.isArray(telemetry?.subdomains) ? telemetry.subdomains : []), [telemetry]);

  const fileRows = useMemo(
    () =>
      (Array.isArray(telemetry?.files) ? telemetry.files : []).map((f, idx) => ({
        id: f.path || `${f.name || "file"}-${idx}`,
        ...f,
        sizeLabel: f.type === "directory" ? "Folder" : formatBytes(f.size_bytes),
      })),
    [telemetry],
  );

  const readinessRows = useMemo(() => {
    if (!telemetry) return [];
    const sslActive = String(ssl?.status || "").toLowerCase() === "active";
    return [
      { id: "ssl", label: "SSL Certificate", status: sslActive ? "Active" : "Inactive", detail: ssl?.provider ? `Provider: ${ssl.provider}` : "No active SSL" },
      { id: "https", label: "HTTPS Redirect", status: ssl?.is_https_redirect_enabled ? "Active" : "Inactive", detail: ssl?.is_https_redirect_enabled ? "Automatic HTTPS redirect enabled" : "Redirect not enabled" },
      { id: "cdn", label: "Hostinger CDN", status: cdn?.is_enabled ? "Active" : "Inactive", detail: cdn?.is_enabled ? "CDN edge caching active" : "CDN disabled" },
      { id: "robots", label: "robots.txt", status: filesSummary.hasRobotsTxt ? "Active" : "Warning", detail: filesSummary.hasRobotsTxt ? "Present in public_html" : "Not found in public_html" },
      { id: "llms", label: "llms.txt / llms-full.txt", status: filesSummary.hasLlmsTxt ? "Active" : "Warning", detail: filesSummary.hasLlmsTxt ? "LLM crawler manifest detected" : "Not found in public_html" },
      { id: "htaccess", label: ".htaccess", status: filesSummary.hasHtaccess ? "Active" : "Pending", detail: filesSummary.hasHtaccess ? "Apache/LiteSpeed rules present" : "Not found in public_html" },
    ];
  }, [telemetry, ssl, cdn, filesSummary]);

  const kpis = useMemo(
    () => [
      { label: "Website Status", value: website.is_enabled === false ? "Disabled" : "Active", note: `${website.vhost_type || "hosting"} • ${website.username || "-"}`, theme: website.is_enabled === false ? "danger" : "success" },
      { label: "SSL Certificate", value: ssl ? ssl.status || "Unknown" : isLoading ? "..." : "N/A", note: ssl?.expires_at ? `Expires ${formatDate(ssl.expires_at)}` : ssl?.provider || "SSL status", theme: statusTheme(ssl?.status) },
      { label: "CDN & Cache", value: cdn ? (cdn.is_enabled ? "CDN On" : "CDN Off") : isLoading ? "..." : "N/A", note: cache ? `Cache: ${cache.is_enabled ? "On" : "Off"}` : "Caching status", theme: cdn?.is_enabled ? "success" : "warning" },
      { label: "Public Files", value: telemetry ? `${filesSummary.filesCount ?? 0} files` : isLoading ? "..." : "-", note: telemetry ? `${filesSummary.directoriesCount ?? 0} folders • ${formatBytes(filesSummary.totalBytes)}` : "public_html", theme: "info" },
    ],
    [website, ssl, cdn, cache, telemetry, filesSummary, isLoading],
  );

  const errMsg = error?.data?.message || (typeof error?.data === "string" ? error.data : "");

  return (
    <div className="flex flex-column gap-12">
      <Card className="flex flex-wrap items-center justify-between gap-10 p-12">
        <div className="flex flex-wrap items-center gap-10">
          <Button version="v0" variant="outline" bg="primary" color="primary" border="primary" icon="ArrowLeft" text="Back" onClick={onBack} />
          <div className="flex items-center gap-8">
            <h3 className="mid-text font-700 text-dark">Website Telemetry</h3>
            <Badge size="sm" color="info" text={domain} />
            <Badge size="sm" theme={errMsg ? "danger" : "success"} text={isFetching ? "Syncing..." : errMsg ? "Error" : "Live API"} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-8">
          <Button version="v0" variant="outline" bg="primary" color="primary" border="primary" icon={isFetching ? "Loading" : "Refresh"} text="Refresh" onClick={() => refetch()} disabled={isFetching} />
          <a href="https://hpanel.hostinger.com" target="_blank" rel="noreferrer" className="px-12 py-6 rounded-5 border-ec bg-forth mini-text font-600 text-primary flex items-center gap-6">
            <Icon name="ExternalLink" width="13" height="13" />
            <span>hPanel Analytics</span>
          </a>
        </div>
      </Card>

      {errMsg ? (
        <ProjectWarningBanner title="Failed to load live Hostinger telemetry" message={errMsg} />
      ) : (
        <>
          {telemetry?.analyticsNotice && (
            <Card className="p-12 bg-forth" style={{ borderLeft: "4px solid var(--info)" }}>
              <p className="mini-text text-dark"><strong>Live Hostinger API Note:</strong> {telemetry.analyticsNotice}</p>
            </Card>
          )}
          <KpiGrid items={kpis} />
          <div className="grid-cols-2 md-grid-cols-1 sm-grid-cols-1 gap-12">
            <Card>
              <h4 className="small-text font-600 text-dark mb-10">Hosting Plan &amp; Resource Limits</h4>
              {isLoading && !telemetry ? (
                <Skeleton variant="text" count={5} />
              ) : (
                <div className="flex flex-column gap-8 mini-text">
                  <div className="flex justify-between pb-6 bordb"><span className="text-gray">Plan</span><span className="font-600 text-dark">{order?.plan?.name || "-"}</span></div>
                  <div className="flex justify-between pb-6 bordb"><span className="text-gray">Order Status</span><Badge size="sm" variant="status" theme={statusTheme(order?.status)} text={order?.status || "-"} /></div>
                  <div className="flex justify-between pb-6 bordb"><span className="text-gray">CPU / RAM</span><span className="font-600 text-dark">{limits?.cpu?.value ?? "-"} cores / {limits?.ram?.value ? `${limits.ram.value} ${limits.ram.unit || "MB"}` : "-"}</span></div>
                  <div className="flex justify-between pb-6 bordb"><span className="text-gray">Disk / Inodes</span><span className="font-600 text-dark">{limits?.disk_space?.value ? `${limits.disk_space.value} ${limits.disk_space.unit || "MB"}` : "-"} • {limits?.inodes?.value ?? "-"} inodes</span></div>
                  <div className="flex justify-between pb-6 bordb"><span className="text-gray">Processes / Entry</span><span className="font-600 text-dark">{limits?.total_processes?.value ?? "-"} / {limits?.entry_processes?.value ?? "-"}</span></div>
                  <div className="flex flex-wrap items-center gap-6 pt-4">
                    <span className="text-gray">Subdomains ({subdomains.length}):</span>
                    {subdomains.length > 0 ? subdomains.slice(0, 6).map((sub, idx) => <Badge key={sub.domain || idx} size="sm" color="info" text={sub.domain || sub.name || String(sub)} />) : <span className="text-dark">None</span>}
                  </div>
                </div>
              )}
            </Card>
            <Card>
              <Table title="Deployment Readiness Checklist" columns={COLUMNS.readiness} data={readinessRows} loading={isLoading && !telemetry} totalItems={readinessRows.length} itemsPerPage={readinessRows.length || 6} page={1} showControls={false} minWidth="100%" itemName="checks" />
            </Card>
          </div>
          <Card>
            <Table title="Public HTML Root Files" columns={COLUMNS.files} data={fileRows} loading={isLoading && !telemetry} totalItems={fileRows.length} itemsPerPage={fileRows.length || 10} page={1} showControls={false} minWidth="100%" itemName="files" />
          </Card>
        </>
      )}
    </div>
  );
});
SiteTelemetryView.displayName = "SiteTelemetryView";

const Hostinger = ({
  activeTab = "overview",
  projects = [],
  selectedProjectId = "",
  subFilter = "all",
  selectedDomain: controlledDomain,
  onSelectDomain: controlledOnSelectDomain,
  overviewRes: propOverviewRes,
  isLoading: propLoading,
  error: propError,
  refetch: propRefetch,
}) => {
  const [internalDomain, setInternalDomain] = useState("");
  const selectedDomain = controlledDomain !== undefined ? controlledDomain : internalDomain;
  const setSelectedDomain = useCallback(
    (dom) => (controlledOnSelectDomain ? controlledOnSelectDomain(dom) : setInternalDomain(dom)),
    [controlledOnSelectDomain],
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const perPage = 10;

  const activeProject = useMemo(
    () =>
      projects.find((p) => String(p._id || p.id) === String(selectedProjectId)) ||
      projects.find((p) => p.isActive !== false) ||
      projects[0] ||
      null,
    [projects, selectedProjectId],
  );
  const resolvedProjectId = activeProject ? String(activeProject._id || activeProject.id) : selectedProjectId || "";
  const resolvedToken = useMemo(() => {
    const specToken = readProjectSpec(activeProject, /^hostinger_token$/i, /token/i);
    if (specToken) return specToken;
    try {
      return localStorage.getItem("hostinger_active_project_token") || "";
    } catch {
      return "";
    }
  }, [activeProject]);

  const fallbackQuery = useGetHostingerOverviewQuery(
    { token: resolvedToken || undefined, projectId: resolvedProjectId || undefined },
    { skip: propOverviewRes !== undefined },
  );

  const overviewRes = propOverviewRes !== undefined ? propOverviewRes : fallbackQuery.data;
  const isLoading = propLoading !== undefined ? propLoading : fallbackQuery.isLoading;
  const error = propError !== undefined ? propError : fallbackQuery.error;
  const refetch = propRefetch || fallbackQuery.refetch;

  const [dnsModal, setDnsModal] = useState({ open: false, domain: "", records: [], loading: false, error: "" });
  const [vpsModal, setVpsModal] = useState({ open: false, vps: null, metrics: null, loading: false, error: "" });

  const [triggerDnsZone] = useLazyGetHostingerDnsZoneQuery();
  const [triggerVpsMetrics] = useLazyGetHostingerVpsMetricsQuery();
  const [controlVps, { isLoading: isControllingVps }] = useControlHostingerVpsMutation();

  const overview = useMemo(() => overviewRes?.data || {}, [overviewRes]);
  const summary = useMemo(() => overview?.summary || {}, [overview]);
  const websites = useMemo(() => (Array.isArray(overview?.websites) ? overview.websites : []), [overview]);
  const domains = useMemo(() => (Array.isArray(overview?.domains) ? overview.domains : []), [overview]);
  const virtualMachines = useMemo(() => (Array.isArray(overview?.virtualMachines) ? overview.virtualMachines : []), [overview]);
  const subscriptions = useMemo(() => (Array.isArray(overview?.subscriptions) ? overview.subscriptions : []), [overview]);
  const orders = useMemo(() => (Array.isArray(overview?.orders) ? overview.orders : []), [overview]);

  const openDnsZone = useCallback(
    async (domain) => {
      if (!domain) return;
      setDnsModal({ open: true, domain, records: [], loading: true, error: "" });
      try {
        const res = await triggerDnsZone({ domain, token: resolvedToken || undefined, projectId: resolvedProjectId || undefined }).unwrap();
        const rawRecords = res?.data?.records || res?.records || [];
        const rows = (Array.isArray(rawRecords) ? rawRecords : []).map((r, idx) => ({
          id: `${r.type || "REC"}-${r.name || idx}-${idx}`,
          type: r.type || "-",
          name: r.name || "@",
          ttl: r.ttl ?? "-",
          content: formatDnsContent(r),
        }));
        setDnsModal({ open: true, domain, records: rows, loading: false, error: "" });
      } catch (err) {
        setDnsModal({ open: true, domain, records: [], loading: false, error: err?.data?.message || "Failed to fetch DNS zone records" });
      }
    },
    [triggerDnsZone, resolvedToken, resolvedProjectId],
  );

  const openVpsControl = useCallback(
    async (vps) => {
      if (!vps?.id) return;
      setVpsModal({ open: true, vps, metrics: null, loading: true, error: "" });
      try {
        const res = await triggerVpsMetrics({ id: vps.id, token: resolvedToken || undefined, projectId: resolvedProjectId || undefined }).unwrap();
        setVpsModal({ open: true, vps, metrics: res?.data || res || null, loading: false, error: "" });
      } catch (err) {
        setVpsModal({ open: true, vps, metrics: null, loading: false, error: err?.data?.message || "Unable to fetch VPS metrics" });
      }
    },
    [triggerVpsMetrics, resolvedToken, resolvedProjectId],
  );

  const handleVpsPowerAction = useCallback(
    async (action) => {
      const vpsId = vpsModal.vps?.id;
      if (!vpsId) return;
      try {
        await controlVps({ id: vpsId, action, token: resolvedToken || undefined, projectId: resolvedProjectId || undefined }).unwrap();
        showToast(`VPS ${action} triggered successfully`, "success");
        refetch();
      } catch (err) {
        showToast(err?.data?.message || `Failed to ${action} VPS`, "error");
      }
    },
    [controlVps, vpsModal.vps, resolvedToken, resolvedProjectId, refetch],
  );

  const kpis = useMemo(
    () => [
      { label: "Websites", value: summary.websitesCount ?? websites.length, note: `${websites.filter((w) => w.is_enabled !== false).length} enabled websites`, theme: "success" },
      { label: "Domains", value: summary.domainsCount ?? domains.length, note: "Inspect DNS zone records", theme: "info" },
      { label: "VPS Nodes", value: summary.vpsCount ?? virtualMachines.length, note: `${summary.runningVpsCount ?? 0} running instances`, theme: (summary.runningVpsCount ?? 0) > 0 ? "success" : "warning" },
      { label: "Subscriptions", value: summary.subscriptionsCount ?? subscriptions.length, note: `${summary.activeSubscriptionsCount ?? 0} active plans • ${orders.length} orders`, theme: "info" },
    ],
    [summary, websites, domains.length, virtualMachines.length, subscriptions.length, orders.length],
  );

  const websiteRows = useMemo(
    () => websites.map((w, idx) => ({ id: w.domain || `site-${idx}`, ...w, statusLabel: w.is_enabled === false ? "Disabled" : "Active", createdLabel: formatDate(w.created_at) })),
    [websites],
  );

  const domainRows = useMemo(
    () => domains.map((d, idx) => ({ id: d.id || d.domain || `dom-${idx}`, ...d, status: d.status || "active", expiryLabel: d.expires_at ? formatDate(d.expires_at) : "-" })),
    [domains],
  );

  const vpsRows = useMemo(
    () => virtualMachines.map((v, idx) => ({ id: v.id || `vps-${idx}`, ...v, specsLabel: `${v.cpus || "-"} vCPU / ${formatMb(v.memory)} / ${formatMb(v.disk)}` })),
    [virtualMachines],
  );

  const subscriptionRows = useMemo(
    () =>
      subscriptions
        .filter((s) => {
          const st = String(s.status || "").toLowerCase();
          if (subFilter === "active") return st === "active";
          if (subFilter === "expired") return ["expired", "cancelled"].includes(st);
          return true;
        })
        .map((s, idx) => ({
          id: s.id || `sub-${idx}`,
          name: s.name || s.plan?.name || "Subscription",
          status: s.status || "unknown",
          cycle: s.billing_period ? `${s.billing_period} ${s.billing_period_unit || ""}`.trim() : "-",
          priceLabel: formatCents(s.total_price ?? s.price, s.currency_code || s.currency),
          renewalDate: formatDate(s.next_billing_at || s.expires_at),
        })),
    [subscriptions, subFilter],
  );

  const websiteActions = useMemo(
    () => [{ icon: "Eye", bg: "light-primary", color: "primary", title: "Inspect Telemetry", onClick: (row) => setSelectedDomain(row.domain) }],
    [setSelectedDomain],
  );
  const domainActions = useMemo(
    () => [{ icon: "Eye", bg: "light-info", color: "info", title: "View DNS Records", onClick: (row) => openDnsZone(row.domain) }],
    [openDnsZone],
  );
  const vpsActions = useMemo(
    () => [{ icon: "Zap", bg: "light-primary", color: "primary", title: "Metrics & Power Controls", onClick: (row) => openVpsControl(row) }],
    [openVpsControl],
  );

  const tabTableConfig = useMemo(() => {
    const map = {
      websites: { title: "Hosted Websites", subtitle: "Inspect website SSL, CDN, cache, and readiness", columns: COLUMNS.websites, rows: websiteRows, actions: websiteActions, itemName: "websites" },
      domains: { title: "Registered Domains", subtitle: "Inspect live DNS zone records", columns: COLUMNS.domains, rows: domainRows, actions: domainActions, itemName: "domains" },
      vps: { title: "VPS Instances", subtitle: "Monitor metrics and control VPS power states", columns: COLUMNS.vps, rows: vpsRows, actions: vpsActions, itemName: "VPS nodes" },
      subscriptions: { title: "Subscriptions & Billing", subtitle: `${orders.length} active hosting orders`, columns: COLUMNS.subscriptions, rows: subscriptionRows, actions: undefined, itemName: "subscriptions" },
    };
    return map[activeTab] || null;
  }, [activeTab, websiteRows, domainRows, vpsRows, subscriptionRows, websiteActions, domainActions, vpsActions, orders.length]);

  const filteredTabRows = useMemo(
    () => (tabTableConfig ? filterTableRows(tabTableConfig.rows, searchQuery) : []),
    [tabTableConfig, searchQuery],
  );
  const safePage = Math.min(page, Math.max(1, Math.ceil(filteredTabRows.length / perPage)));
  const paginatedRows = useMemo(
    () => (filteredTabRows.length > perPage ? filteredTabRows.slice((safePage - 1) * perPage, safePage * perPage) : filteredTabRows),
    [filteredTabRows, safePage],
  );

  const overviewErr = error?.data?.message || (typeof error?.data === "string" ? error.data : "");

  if (selectedDomain) {
    return (
      <SiteTelemetryView
        domain={selectedDomain}
        token={resolvedToken}
        projectId={resolvedProjectId}
        websites={websites}
        onBack={() => setSelectedDomain("")}
      />
    );
  }

  return (
    <div className="flex flex-column gap-12">
      {overviewErr ? (
        <ProjectWarningBanner title="Unable to connect to Hostinger API" message={overviewErr} />
      ) : (
        <>
          <PartialErrorsBanner errors={overview?.errors} />
          <KpiGrid items={kpis} />

          {isLoading ? (
            <div className="grid-cols-2 md-grid-cols-1 gap-12">
              <Skeleton variant="card" />
              <Skeleton variant="card" />
            </div>
          ) : activeTab === "overview" || !tabTableConfig ? (
            <div className="grid-cols-2 md-grid-cols-1 sm-grid-cols-1 gap-12">
              <Card>
                <Table title="Websites" subtitle="Click Eye to open live website telemetry" columns={COLUMNS.websites} data={websiteRows.slice(0, 5)} totalItems={websiteRows.length} itemsPerPage={5} page={1} showControls={false} minWidth="100%" actions={websiteActions} itemName="websites" />
              </Card>
              <Card>
                <Table title="Domains & DNS" subtitle="Click Eye to view DNS zone records" columns={COLUMNS.domains} data={domainRows.slice(0, 5)} totalItems={domainRows.length} itemsPerPage={5} page={1} showControls={false} minWidth="100%" actions={domainActions} itemName="domains" />
              </Card>
              <Card>
                <Table title="Virtual Private Servers" subtitle="Monitor and control VPS power states" columns={COLUMNS.vps} data={vpsRows.slice(0, 5)} totalItems={vpsRows.length} itemsPerPage={5} page={1} showControls={false} minWidth="100%" actions={vpsActions} itemName="VPS nodes" />
              </Card>
              <Card>
                <Table title="Subscriptions & Billing" subtitle={`${orders.length} active hosting orders`} columns={COLUMNS.subscriptions} data={subscriptionRows.slice(0, 5)} totalItems={subscriptionRows.length} itemsPerPage={5} page={1} showControls={false} minWidth="100%" itemName="subscriptions" />
              </Card>
            </div>
          ) : (
            <div className="bg-white p-14 rounded-10">
              <Table
                title={`${tabTableConfig.title} (${filteredTabRows.length})`}
                subtitle={tabTableConfig.subtitle}
                columns={tabTableConfig.columns}
                data={paginatedRows}
                totalItems={filteredTabRows.length}
                itemsPerPage={perPage}
                page={safePage}
                onPageChange={setPage}
                searchQuery={searchQuery}
                onSearchChange={(val) => {
                  setPage(1);
                  setSearchQuery(typeof val === "string" ? val : val?.target?.value || "");
                }}
                searchPlaceholder="Search items..."
                showControls={true}
                minWidth="100%"
                itemName={tabTableConfig.itemName}
                actions={tabTableConfig.actions}
              />
            </div>
          )}
        </>
      )}

      <Modal isOpen={dnsModal.open} onClose={() => setDnsModal((p) => ({ ...p, open: false }))} title={`DNS Zone Records — ${dnsModal.domain}`} size="lg" footer={null}>
        {dnsModal.error ? (
          <p className="small-text text-danger py-12">{dnsModal.error}</p>
        ) : (
          <Table columns={COLUMNS.dns} data={dnsModal.records} loading={dnsModal.loading} totalItems={dnsModal.records.length} itemsPerPage={dnsModal.records.length || 10} page={1} showControls={false} minWidth="100%" itemName="DNS records" />
        )}
      </Modal>

      <Modal isOpen={vpsModal.open} onClose={() => setVpsModal((p) => ({ ...p, open: false }))} title={`VPS Control — ${vpsModal.vps?.hostname || "Instance"}`} size="md" footer={null}>
        {vpsModal.vps && (
          <div className="flex flex-column gap-12 py-6">
            <div className="grid-cols-2 gap-10">
              <div className="bg-forth p-10 rounded-5">
                <p className="mini-text text-gray">State</p>
                <div className="mt-4"><Badge size="sm" variant="status" theme={statusTheme(vpsModal.vps.state)} text={vpsModal.vps.state || "unknown"} /></div>
              </div>
              <div className="bg-forth p-10 rounded-5">
                <p className="mini-text text-gray">Resources</p>
                <p className="small-text font-600 text-dark mt-4">{vpsModal.vps.cpus || "-"} vCPU • {formatMb(vpsModal.vps.memory)} • {formatMb(vpsModal.vps.disk)}</p>
              </div>
            </div>
            {vpsModal.loading ? (
              <Skeleton variant="text" count={3} />
            ) : vpsModal.error ? (
              <p className="mini-text text-warningtext">{vpsModal.error}</p>
            ) : (
              <div className="bg-forth p-10 rounded-5 mini-text text-dark">
                <p className="font-600 mb-4">24h Telemetry Snapshot</p>
                <p className="text-gray">
                  {Array.isArray(vpsModal.metrics)
                    ? `${vpsModal.metrics.length} metric samples retrieved`
                    : typeof vpsModal.metrics === "object" && vpsModal.metrics
                      ? `Telemetry keys: ${Object.keys(vpsModal.metrics).join(", ") || "Available"}`
                      : "Telemetry active"}
                </p>
              </div>
            )}
            <div className="flex items-center justify-end gap-8 pt-8 bordt">
              <Button version="v2" bg="success" color="white" icon="Play" text="Start" disabled={isControllingVps} onClick={() => handleVpsPowerAction("start")} />
              <Button version="v2" bg="warning" color="white" icon="Refresh" text="Restart" disabled={isControllingVps} onClick={() => handleVpsPowerAction("restart")} />
              <Button version="v2" bg="danger" color="white" icon="Close" text="Stop" disabled={isControllingVps} onClick={() => handleVpsPowerAction("stop")} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default memo(Hostinger);
