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
  useGetGithubOverviewQuery,
  useGetGithubRepoDetailsQuery,
  useLazyGetGithubRepoCommitsQuery,
  useLazyGetGithubRepoWorkflowsQuery,
} from "../../../api/endpoints/githubApi";
import { useGetProjectsQuery } from "../../../api/endpoints/projectApi";

const TILE_THEMES = [
  "bg-light-success text-success",
  "bg-light-warning text-warning",
  "bg-light-info text-info",
];

const PR_FILTERS = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
];

const COLUMNS = {
  pulls: [
    { header: "Pull Request", accessor: "title", style: { fontWeight: 600 } },
    { header: "Number", accessor: "numberLabel", ui: "code" },
    { header: "Repository", accessor: "repoName" },
    { header: "Author", accessor: "author" },
    { header: "State", accessor: "stateLabel", ui: "status" },
    { header: "Updated", accessor: "updatedLabel" },
  ],
  issues: [
    { header: "Issue Title", accessor: "title", style: { fontWeight: 600 } },
    { header: "Number", accessor: "numberLabel", ui: "code" },
    { header: "Repository", accessor: "repoName" },
    { header: "Author", accessor: "author" },
    { header: "State", accessor: "stateLabel", ui: "status" },
    { header: "Updated", accessor: "updatedLabel" },
  ],
  workflows: [
    { header: "Workflow", accessor: "name", style: { fontWeight: 600 } },
    { header: "Repository", accessor: "repoName" },
    { header: "Branch", accessor: "branch", ui: "code" },
    { header: "Status", accessor: "statusLabel", ui: "status" },
    { header: "Duration / Run", accessor: "runLabel" },
    { header: "Triggered", accessor: "createdLabel" },
  ],
  commits: [
    { header: "SHA", accessor: "shortSha", ui: "code" },
    { header: "Message", accessor: "message", style: { fontWeight: 600 } },
    { header: "Author", accessor: "author" },
    { header: "Committed", accessor: "dateLabel" },
  ],
  checks: [
    { header: "Check", accessor: "label", style: { fontWeight: 600 } },
    { header: "Status", accessor: "status", ui: "status" },
    { header: "Details", accessor: "detail" },
  ],
};

const readSpecValue = (project, namePattern, fallbackPattern) => {
  const specs = Array.isArray(project?.specifications) ? project.specifications : [];
  const exact = specs.find((s) => namePattern.test(String(s?.name || "").trim()));
  const match = exact || (fallbackPattern ? specs.find((s) => fallbackPattern.test(String(s?.name || "").trim())) : null);
  const raw = String(match?.token || "").trim();
  const key = String(match?.name || "").trim();
  if (key && raw.toUpperCase().startsWith(`${key.toUpperCase()}=`)) {
    return raw.slice(key.length + 1).trim();
  }
  return raw.replace(/^GITHUB_TOKEN=/i, "").trim();
};

const stateBadgeText = (val) => {
  const s = String(val || "").toLowerCase();
  if (["open", "active", "success", "completed", "public"].includes(s)) return "Active";
  if (["closed", "failure", "failed", "cancelled", "private"].includes(s)) return "Inactive";
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "Pending";
};

const Card = memo(({ children, className = "", style, onClick }) => (
  <div
    onClick={onClick}
    className={`bg-white border-ec rounded-10 p-16 d-shadow ${className}`.trim()}
    style={{ boxSizing: "border-box", ...style }}
  >
    {children}
  </div>
));
Card.displayName = "Card";

const StatSelect = memo(({ value, onChange, options }) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className="mini-select border-ec rounded-5 px-8 mini-text text-dark"
  >
    {options.map((o) => (
      <option key={o.value} value={o.value}>
        {o.label}
      </option>
    ))}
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
            <div
              className={`rounded-5 icon-lg font-700 small-text ${TILE_THEMES[idx % TILE_THEMES.length]}`}
              style={{ flexShrink: 0 }}
            >
              {item.initial}
            </div>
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

const RepoTelemetryView = memo(({ repoRef, token, projectId, repos, onSelectRepo, onBack }) => {
  const { owner, repo } = repoRef;
  const { data: detailRes, isLoading, isFetching, error, refetch } = useGetGithubRepoDetailsQuery(
    { owner, repo, token: token || undefined, projectId: projectId || undefined },
    { skip: !owner || !repo },
  );

  const repoOptions = useMemo(
    () =>
      repos.map((r) => ({
        value: r.fullName,
        label: r.fullName,
      })),
    [repos],
  );

  const detail = detailRes?.data || null;
  const repoInfo = useMemo(
    () => detail?.repository || repos.find((r) => r.fullName === `${owner}/${repo}`) || {},
    [detail, repos, owner, repo],
  );

  const commitRows = useMemo(
    () =>
      (Array.isArray(detail?.commits) ? detail.commits : []).map((c) => ({
        ...c,
        shortSha: String(c.sha || "").slice(0, 7) || "-",
        message: String(c.commit?.message || c.message || "").split("\n")[0] || "-",
        author: c.commit?.author?.name || c.author?.login || "-",
        dateLabel: c.commit?.author?.date ? formatDate(c.commit.author.date) : "-",
      })),
    [detail],
  );

  const checkRows = useMemo(() => {
    if (!detail) return [];
    return [
      {
        label: "Default Branch",
        status: repoInfo.default_branch ? "Active" : "Pending",
        detail: repoInfo.default_branch ? `Branch: ${repoInfo.default_branch}` : "Not reported",
      },
      {
        label: "Issues Tracker",
        status: repoInfo.has_issues !== false ? "Active" : "Inactive",
        detail: `${repoInfo.open_issues_count ?? 0} open issues`,
      },
      {
        label: "Visibility",
        status: repoInfo.private ? "Warning" : "Active",
        detail: repoInfo.private ? "Private repository" : "Public repository",
      },
      {
        label: "GitHub Actions",
        status: Array.isArray(detail.workflows) && detail.workflows.length ? "Active" : "Pending",
        detail: `${detail.workflows?.length ?? 0} recent workflow runs`,
      },
    ];
  }, [detail, repoInfo]);

  const kpis = useMemo(
    () => [
      { label: "Stars", value: repoInfo.stargazers_count ?? 0, note: `${repoInfo.forks_count ?? 0} forks` },
      { label: "Open Issues", value: repoInfo.open_issues_count ?? 0, note: `${repoInfo.watchers_count ?? 0} watchers` },
      { label: "Default Branch", value: repoInfo.default_branch || "main", note: repoInfo.language || "Multi-language" },
      { label: "Recent Commits", value: commitRows.length, note: repoInfo.updated_at ? `Updated ${formatDate(repoInfo.updated_at)}` : "Repository activity" },
    ],
    [repoInfo, commitRows.length],
  );

  const errMsg = error?.data?.message || (typeof error?.data === "string" ? error.data : "");

  return (
    <div className="flex flex-column gap-12">
      <Card className="flex flex-wrap items-center justify-between gap-10 p-12">
        <div className="flex items-center gap-10">
          <Button version="v0" variant="outline" bg="primary" icon="ArrowLeft" text="Back" onClick={onBack} />
          <div className="flex items-center gap-8">
            <h3 className="mid-text font-700 text-dark">Repository Telemetry</h3>
            <Badge size="sm" color="info" text={`${owner}/${repo}`} />
            <Badge
              size="sm"
              theme={errMsg ? "danger" : "success"}
              text={isFetching ? "Syncing..." : errMsg ? "Error" : "Live API"}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-8">
          {repoOptions.length > 0 && (
            <StatSelect
              value={`${owner}/${repo}`}
              onChange={(fullName) => {
                const [nextOwner, nextRepo] = String(fullName).split("/");
                if (nextOwner && nextRepo) onSelectRepo({ owner: nextOwner, repo: nextRepo });
              }}
              options={repoOptions}
            />
          )}
          <Button
            version="v0"
            variant="outline"
            bg="primary"
            icon={isFetching ? "Loading" : "Refresh"}
            text="Refresh"
            onClick={() => refetch()}
            disabled={isFetching}
          />
          <a
            href={repoInfo.html_url || `https://github.com/${owner}/${repo}`}
            target="_blank"
            rel="noreferrer"
            className="px-12 py-6 rounded-5 border-ec bg-forth mini-text font-600 text-primary flex items-center gap-6"
          >
            <Icon name="ExternalLink" width="13" height="13" />
            <span>Open GitHub</span>
          </a>
        </div>
      </Card>

      {errMsg ? (
        <Card style={{ borderLeft: "4px solid var(--danger)" }}>
          <p className="small-text font-600 text-danger">Failed to load repository telemetry</p>
          <p className="mini-text text-gray mt-4">{errMsg}</p>
        </Card>
      ) : (
        <>
          <div className="grid-cols-4 md-grid-cols-2 sm-grid-cols-1 gap-10">
            {kpis.map((kpi) => (
              <Card key={kpi.label} className="p-12">
                <span className="mini-text font-500 text-gray">{kpi.label}</span>
                <h3 className="title-text font-700 text-dark mt-6">{kpi.value}</h3>
                <p className="mini-text text-gray mt-4">{kpi.note}</p>
              </Card>
            ))}
          </div>

          <div className="grid-cols-2 md-grid-cols-1 sm-grid-cols-1 gap-12">
            <Card>
              <h4 className="small-text font-600 text-dark mb-10">Repository Metadata</h4>
              {isLoading ? (
                <Skeleton height="120px" />
              ) : (
                <div className="flex flex-column gap-8 mini-text">
                  {[
                    ["Full Name", repoInfo.full_name || `${owner}/${repo}`, true],
                    ["Primary Language", repoInfo.language || "-"],
                    ["Visibility", repoInfo.private ? "Private" : "Public"],
                    ["Default Branch", repoInfo.default_branch || "main", true],
                    ["Updated At", repoInfo.updated_at ? formatDate(repoInfo.updated_at) : "-"],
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
              <h4 className="small-text font-600 text-dark mb-10">Repository Health &amp; CI Checks</h4>
              <Table
                data={checkRows}
                columns={COLUMNS.checks}
                loading={isLoading}
                showControls={false}
                collapsible={false}
                minWidth="100%"
              />
            </Card>
          </div>

          <Card>
            <h4 className="small-text font-600 text-dark mb-10">Recent Commits ({commitRows.length})</h4>
            <Table
              data={commitRows}
              columns={COLUMNS.commits}
              loading={isLoading}
              showControls={false}
              collapsible={false}
              minWidth="100%"
            />
          </Card>
        </>
      )}
    </div>
  );
});
RepoTelemetryView.displayName = "RepoTelemetryView";

const Github = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedRepo, setSelectedRepo] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [prFilter, setPrFilter] = useState("all");
  const [modalMode, setModalMode] = useState(null);

  const cameFromProjects = Boolean(location.state?.fromProjects);
  const targetProjectId = String(location.state?.projectId || "").trim();
  const stateProject = location.state?.project || null;

  const { data: projectsRes, isLoading: isProjectsLoading, isFetching: isProjectsFetching } = useGetProjectsQuery(
    { type: "github", isActive: true, isDeleted: false, limit: 50 },
    { skip: !cameFromProjects || !targetProjectId, refetchOnMountOrArgChange: true },
  );
  const githubProjects = useMemo(() => {
    const raw = projectsRes?.data?.projects ?? (Array.isArray(projectsRes?.data) ? projectsRes.data : []);
    return Array.isArray(raw) ? raw : [];
  }, [projectsRes]);

  const activeProject = useMemo(() => {
    if (!cameFromProjects || !targetProjectId) return null;
    if (githubProjects.length) {
      const matched = githubProjects.find((p) => p.id === targetProjectId || p._id === targetProjectId);
      if (matched) return matched;
    }
    if (isProjectsLoading || isProjectsFetching) {
      if (stateProject && (stateProject.id === targetProjectId || stateProject._id === targetProjectId)) {
        return stateProject;
      }
    }
    return null;
  }, [cameFromProjects, targetProjectId, githubProjects, isProjectsLoading, isProjectsFetching, stateProject]);

  const activeProjectId = activeProject?.id || activeProject?._id || "";
  const activeConfig = useMemo(() => {
    if (!activeProject) return { token: "", owner: "", repo: "" };
    const rawOwner = readSpecValue(activeProject, /^github_owner$/i);
    const rawRepo = readSpecValue(activeProject, /^github_repo$/i);
    const repoParts = rawRepo.includes("/") ? rawRepo.split("/").filter(Boolean) : [];
    const owner = rawOwner || (repoParts.length >= 2 ? repoParts[0] : "");
    const repo = repoParts.length >= 2 ? repoParts[repoParts.length - 1] : rawRepo;
    return {
      token: readSpecValue(activeProject, /^github_token$/i, /token/i),
      owner,
      repo,
    };
  }, [activeProject]);

  const canLoadGithub = Boolean(
    cameFromProjects && activeProjectId && (activeConfig.token || activeConfig.owner),
  );

  const { data: overviewRes, isLoading: isOverviewLoading, isFetching, error, refetch } = useGetGithubOverviewQuery(
    {
      token: activeConfig.token || undefined,
      projectId: activeProjectId || undefined,
      owner: activeConfig.owner || undefined,
      repo: activeConfig.repo || undefined,
    },
    { skip: !canLoadGithub },
  );
  const isLoading = (cameFromProjects && isProjectsLoading) || isOverviewLoading;
  const [fetchCommits, commitsState] = useLazyGetGithubRepoCommitsQuery();
  const [fetchWorkflows, workflowsState] = useLazyGetGithubRepoWorkflowsQuery();

  const overview = useMemo(() => (canLoadGithub ? overviewRes?.data || {} : {}), [canLoadGithub, overviewRes]);
  const summary = useMemo(() => overview.summary || {}, [overview.summary]);
  const repos = useMemo(
    () => (Array.isArray(overview.repos) ? overview.repos : overview.repository ? [overview.repository] : []),
    [overview.repos, overview.repository],
  );
  const pulls = useMemo(() => (Array.isArray(overview.pulls) ? overview.pulls : []), [overview.pulls]);
  const issues = useMemo(() => (Array.isArray(overview.issues) ? overview.issues : []), [overview.issues]);
  const workflows = useMemo(() => (Array.isArray(overview.workflows) ? overview.workflows : []), [overview.workflows]);

  const query = search.trim().toLowerCase();
  const filterBy = useCallback(
    (list, keys) => (!query ? list : list.filter((it) => keys.some((k) => String(it[k] || "").toLowerCase().includes(query)))),
    [query],
  );

  const repoRows = useMemo(
    () =>
      filterBy(
        repos.map((r) => {
          const fullName = r.full_name || `${r.owner?.login || activeConfig.owner}/${r.name}`;
          return {
            ...r,
            fullName,
            ownerName: r.owner?.login || activeConfig.owner || fullName.split("/")[0],
            languageLabel: r.language || "N/A",
            visibilityLabel: r.private ? "Private" : "Public",
            statusText: r.archived ? "Inactive" : "Active",
            updatedLabel: r.updated_at ? formatDate(r.updated_at) : "-",
          };
        }),
        ["name", "fullName", "languageLabel", "visibilityLabel"],
      ),
    [repos, activeConfig.owner, filterBy],
  );

  const pullRows = useMemo(
    () =>
      filterBy(
        pulls
          .filter((p) => (prFilter === "all" ? true : String(p.state || "").toLowerCase() === prFilter))
          .map((p) => ({
            ...p,
            numberLabel: `#${p.number ?? p.id ?? "-"}`,
            repoName: p.repository || p.repo || p.base?.repo?.full_name || "-",
            author: p.user?.login || p.author || "-",
            stateLabel: stateBadgeText(p.state),
            updatedLabel: p.updated_at ? formatDate(p.updated_at) : "-",
          })),
        ["title", "repoName", "author", "numberLabel"],
      ),
    [pulls, prFilter, filterBy],
  );

  const issueRows = useMemo(
    () =>
      filterBy(
        issues.map((i) => ({
          ...i,
          numberLabel: `#${i.number ?? i.id ?? "-"}`,
          repoName: i.repository || i.repo || "-",
          author: i.user?.login || i.author || "-",
          stateLabel: stateBadgeText(i.state),
          updatedLabel: i.updated_at ? formatDate(i.updated_at) : "-",
        })),
        ["title", "repoName", "author", "numberLabel"],
      ),
    [issues, filterBy],
  );

  const workflowRows = useMemo(
    () =>
      filterBy(
        workflows.map((w) => ({
          ...w,
          repoName: w.repository || w.repo || "-",
          branch: w.head_branch || w.branch || "main",
          statusLabel: stateBadgeText(w.conclusion || w.status),
          runLabel: w.run_number ? `#${w.run_number}` : "-",
          createdLabel: w.created_at ? formatDate(w.created_at) : "-",
        })),
        ["name", "repoName", "branch", "statusLabel"],
      ),
    [workflows, filterBy],
  );

  const handleRefresh = useCallback(async () => {
    await refetch();
    showToast("GitHub data refreshed", "success");
  }, [refetch]);

  const handleOpenRepo = useCallback((row) => {
    const owner = row?.ownerName || row?.owner?.login || row?.fullName?.split("/")?.[0];
    const repo = row?.name || row?.fullName?.split("/")?.[1];
    if (owner && repo) setSelectedRepo({ owner, repo });
  }, []);

  const handleCloseRepo = useCallback(() => setSelectedRepo(null), []);
  const handleTabChange = useCallback((tab) => {
    setSelectedRepo(null);
    setActiveTab(tab);
    setPage(1);
  }, []);
  const handleSearchChange = useCallback((val) => {
    setSearch(typeof val === "string" ? val : val?.target?.value ?? "");
    setPage(1);
  }, []);
  const handleClearFilters = useCallback(() => {
    setSearch("");
    setPrFilter("all");
    setPage(1);
  }, []);

  const handleInspectCommits = useCallback(
    (row) => {
      const owner = row?.ownerName || row?.fullName?.split("/")?.[0];
      const repo = row?.name || row?.fullName?.split("/")?.[1];
      if (!owner || !repo) return;
      setModalMode({ type: "commits", target: `${owner}/${repo}` });
      fetchCommits({ owner, repo, token: activeConfig.token || undefined, projectId: activeProjectId || undefined });
    },
    [fetchCommits, activeConfig.token, activeProjectId],
  );

  const handleInspectWorkflows = useCallback(
    (row) => {
      const owner = row?.ownerName || row?.fullName?.split("/")?.[0];
      const repo = row?.name || row?.fullName?.split("/")?.[1];
      if (!owner || !repo) return;
      setModalMode({ type: "workflows", target: `${owner}/${repo}` });
      fetchWorkflows({ owner, repo, token: activeConfig.token || undefined, projectId: activeProjectId || undefined });
    },
    [fetchWorkflows, activeConfig.token, activeProjectId],
  );

  const closeModal = useCallback(() => setModalMode(null), []);

  const repoColumns = useMemo(
    () => [
      { header: "Repository", accessor: "fullName", style: { fontWeight: 600 } },
      { header: "Language", accessor: "languageLabel", ui: "badge" },
      { header: "Visibility", accessor: "visibilityLabel", ui: "badge" },
      { header: "Stars", accessor: "stargazers_count" },
      { header: "Status", accessor: "statusText", ui: "status" },
      {
        header: "Inspect",
        accessor: "actions",
        ui: "actions",
        allowAllRoleActions: true,
        actions: [
          { icon: "Analytic", bg: "light-primary", color: "primary", title: "Repository Telemetry", onClick: handleOpenRepo },
          { icon: "Code", bg: "light-info", color: "info", title: "Recent Commits", onClick: handleInspectCommits },
          { icon: "Zap", bg: "light-warning", color: "warning", title: "Workflow Runs", onClick: handleInspectWorkflows },
        ],
      },
    ],
    [handleOpenRepo, handleInspectCommits, handleInspectWorkflows],
  );

  const viewData = useMemo(() => {
    const publicCount = repos.filter((r) => !r.private).length;
    const openPulls = summary.openPullsCount ?? pulls.filter((p) => String(p.state || "").toLowerCase() === "open").length;
    const openIssues = summary.openIssuesCount ?? issues.filter((i) => String(i.state || "").toLowerCase() === "open").length;

    return {
      summary: [
        { label: "Repositories", val: summary.reposCount ?? repos.length, note: `↗ ${publicCount} public repos`, cls: "text-success", tab: "repos", icon: "GitHub", tile: TILE_THEMES[0] },
        { label: "Pull Requests", val: summary.pullsCount ?? pulls.length, note: `${openPulls} open PRs`, cls: "text-warning", tab: "pulls", icon: "Swap", tile: TILE_THEMES[1] },
        { label: "Issues & CI", val: summary.workflowsCount ?? workflows.length, note: `↗ ${openIssues} open issues`, cls: "text-success", tab: "workflows", icon: "Zap", tile: TILE_THEMES[2] },
      ],
      sideRepos: repoRows.slice(0, 6).map((r, i) => ({
        key: r.id || r.fullName || i,
        ...r,
        initial: (r.name || "R").charAt(0).toUpperCase(),
        title: r.fullName,
        subtitle: `${r.languageLabel} • ${r.visibilityLabel} • ★ ${r.stargazers_count ?? 0}`,
        hint: "Telemetry ›",
        badgeText: r.statusText,
      })),
      sidePulls: pullRows.slice(0, 6).map((p, i) => ({
        key: p.id || i,
        initial: "#",
        title: p.title,
        subtitle: `${p.repoName} • ${p.updatedLabel}`,
        rightTitle: p.numberLabel,
        badgeText: p.stateLabel,
      })),
      tabs: [
        { name: "Overview", value: "overview", icon: "Grid" },
        { name: "Repositories", value: "repos", count: repos.length, icon: "GitHub" },
        { name: "Pull Requests", value: "pulls", count: pulls.length, icon: "Swap" },
        { name: "Issues", value: "issues", count: issues.length, icon: "Alert" },
        { name: "Workflows", value: "workflows", count: workflows.length, icon: "Zap" },
      ],
      tables: {
        repos: { title: "GitHub Repositories", subtitle: "Click Telemetry icon to inspect commits, branches, and CI checks", data: repoRows, columns: repoColumns, placeholder: "Search repositories..." },
        pulls: { title: "Pull Requests", subtitle: "Open and closed pull requests across connected repositories", data: pullRows, columns: COLUMNS.pulls, placeholder: "Search pull requests..." },
        issues: { title: "Issues", subtitle: "Tracked issues and bug reports", data: issueRows, columns: COLUMNS.issues, placeholder: "Search issues..." },
        workflows: { title: "GitHub Actions Workflows", subtitle: "Recent CI/CD workflow runs", data: workflowRows, columns: COLUMNS.workflows, placeholder: "Search workflows..." },
      },
    };
  }, [summary, repos, pulls, issues, workflows, repoRows, pullRows, issueRows, workflowRows, repoColumns]);

  const filterFields = useMemo(
    () =>
      activeTab === "pulls"
        ? [
            {
              type: "select",
              label: "PR State",
              options: PR_FILTERS,
              value: prFilter,
              onChange: (v) => {
                setPrFilter(typeof v === "string" ? v : v?.value || "all");
                setPage(1);
              },
            },
          ]
        : undefined,
    [activeTab, prFilter],
  );

  const apiError = error?.data?.message || (typeof error?.data === "string" ? error.data : "");
  const activeTable = canLoadGithub && !selectedRepo ? viewData.tables[activeTab] : null;

  const quickAction = useMemo(
    () =>
      canLoadGithub ? (
        <div className="flex flex-wrap items-center gap-10">
          <Badge
            variant="status"
            theme={apiError ? "danger" : overview.configured ? "success" : "warning"}
            text={apiError ? "Error" : overview.configured ? "Connected" : "Checking"}
          />
          <Button
            version="v2"
            variant="outline"
            border="primary"
            color="primary"
            icon={isFetching ? "Loading" : "Refresh"}
            text={isFetching ? "Syncing..." : "Refresh"}
            onClick={handleRefresh}
            disabled={isFetching}
          />
        </div>
      ) : null,
    [canLoadGithub, apiError, overview.configured, isFetching, handleRefresh],
  );

  const modalCommits = useMemo(
    () =>
      (Array.isArray(commitsState.data?.data) ? commitsState.data.data : []).map((c) => ({
        ...c,
        shortSha: String(c.sha || "").slice(0, 7) || "-",
        message: String(c.commit?.message || c.message || "").split("\n")[0] || "-",
        author: c.commit?.author?.name || c.author?.login || "-",
        dateLabel: c.commit?.author?.date ? formatDate(c.commit.author.date) : "-",
      })),
    [commitsState.data],
  );

  const customModal = useMemo(
    () => (
      <Modal
        isOpen={Boolean(modalMode)}
        onClose={closeModal}
        title={modalMode?.type === "commits" ? `Commits — ${modalMode.target}` : `Workflows — ${modalMode?.target || ""}`}
        size="lg"
      >
        <div className="p-16">
          {modalMode?.type === "commits" ? (
            commitsState.error ? (
              <p className="small-text text-danger text-center py-20">
                {commitsState.error?.data?.message || "Unable to load commits."}
              </p>
            ) : (
              <Table
                data={modalCommits}
                columns={COLUMNS.commits}
                loading={commitsState.isFetching}
                showControls={false}
                collapsible={false}
                minWidth="100%"
              />
            )
          ) : workflowsState.isFetching ? (
            <Skeleton height="160px" />
          ) : workflowsState.error ? (
            <p className="small-text text-danger text-center py-20">
              {workflowsState.error?.data?.message || "Unable to load workflows."}
            </p>
          ) : (
            <pre
              className="bg-forth border-ec rounded-10 p-12 mini-text text-dark"
              style={{ maxHeight: "55vh", overflow: "auto", whiteSpace: "pre-wrap" }}
            >
              {JSON.stringify(workflowsState.data?.data ?? {}, null, 2)}
            </pre>
          )}
        </div>
      </Modal>
    ),
    [modalMode, closeModal, commitsState.error, commitsState.isFetching, modalCommits, workflowsState.isFetching, workflowsState.error, workflowsState.data],
  );

  return (
    <MainLayout
      entityName="GitHub"
      itemName="item"
      showSidebar={false}
      headerIcon="GitHub"
      headerTitle="GitHub Repositories & DevOps"
      headerSub="Real-time portfolio across repositories, pull requests, issues, commits, and CI workflows"
      quickAction={quickAction}
      tabs={viewData.tabs}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      filterDescription={
        selectedRepo
          ? `Inspecting live GitHub telemetry for ${selectedRepo.owner}/${selectedRepo.repo}`
          : "Filter GitHub repositories, pull requests, issues, or workflow runs"
      }
      filterFields={filterFields}
      showStatusFilter={false}
      hasActiveFilters={Boolean(query || prFilter !== "all")}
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
        {!canLoadGithub && !isLoading ? (
          <Card className="p-20 text-center">
            <h3 className="mid-text font-600 text-dark">No GitHub Project Selected</h3>
            <p className="small-text text-gray mt-4">
              Select a GitHub workspace card from Projects to view repositories, pull requests, issues, and CI workflows.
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
                  <p className="small-text font-600 text-danger">GitHub Connection Issue</p>
                  <p className="mini-text text-gray mt-2">{apiError}</p>
                </div>
                <Button version="v2" variant="outline" bg="danger" text="Retry" onClick={handleRefresh} />
              </Card>
            )}

            {selectedRepo ? (
              <RepoTelemetryView
                repoRef={selectedRepo}
                token={activeConfig.token}
                projectId={activeProjectId}
                repos={repoRows}
                onSelectRepo={setSelectedRepo}
                onBack={handleCloseRepo}
              />
            ) : (
              activeTab === "overview" &&
              (isLoading ? (
                <div className="grid-cols-3 md-grid-cols-2 sm-grid-cols-1 gap-12">
                  {[1, 2, 3].map((n) => (
                    <Card key={n}>
                      <Skeleton height="120px" />
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="flex flex-column gap-12">
                  <div className="grid-cols-3 md-grid-cols-3 sm-grid-cols-1 gap-12">
                    {viewData.summary.map((s) => (
                      <Card
                        key={s.label}
                        className="flex items-center justify-between gap-12 cursor-pointer"
                        onClick={() => handleTabChange(s.tab)}
                      >
                        <div>
                          <p className="mini-text text-gray">{s.label}</p>
                          <h3 className="title-text font-700 text-dark mt-2">{s.val}</h3>
                          <p className={`mini-text font-500 mt-2 ${s.cls}`}>{s.note}</p>
                        </div>
                        <div className={`icon-lg rounded-10 ${s.tile}`}>
                          <Icon name={s.icon} width="18" height="18" />
                        </div>
                      </Card>
                    ))}
                  </div>

                  <div className="grid-cols-12 md-grid-cols-1 sm-grid-cols-1 gap-12 items-start">
                    <div className="md-col-span-full sm-col-span-full" style={{ gridColumn: "span 7 / span 7" }}>
                      <EntityListCard
                        title="Repositories"
                        subtitle="Click any repository to inspect commits, branches, open issues, and workflow checks"
                        action={
                          <Button version="v0" variant="outline" bg="primary" text="View all" onClick={() => handleTabChange("repos")} />
                        }
                        items={viewData.sideRepos}
                        emptyText="No repositories found."
                        onItemClick={handleOpenRepo}
                      />
                    </div>
                    <div className="md-col-span-full sm-col-span-full" style={{ gridColumn: "span 5 / span 5" }}>
                      <EntityListCard
                        title="Pull Requests"
                        subtitle="Recent open & closed PRs"
                        action={<StatSelect value={prFilter} onChange={setPrFilter} options={PR_FILTERS} />}
                        items={viewData.sidePulls}
                        emptyText="No pull requests found."
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </MainLayout>
  );
};

export default memo(Github);
