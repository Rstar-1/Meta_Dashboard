import React from "react";
import Badge from "../../../components/common/Badge";
import Button from "../../../components/common/Button";
import Icon from "../../../components/common/Icon";
import Skeleton from "../../../components/common/Skeleton";
import Table from "../../../components/common/Table";
import { formatDate, githubTableColumns as COLUMNS } from "../../../utils";
import {
  useGetGithubIssuesQuery,
  useGetGithubOverviewQuery,
  useGetGithubPullsQuery,
  useGetGithubReposQuery,
  useGetGithubRepoDetailsQuery,
  useGetGithubWorkflowsQuery,
  useLazyGetGithubRepoCommitsQuery,
  useLazyGetGithubRepoWorkflowsQuery,
} from "../../../api/endpoints/githubApi";
import { filterTableRows, readProjectSpec, statusTheme } from "./helpers";
import { Card, KpiGrid, PartialErrorsBanner, ProjectWarningBanner } from "./shared";

const LANG_COLORS = {
  Python: "#3572A5",
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Go: "#00ADD8",
  Rust: "#dea584",
  Java: "#b07219",
  Shell: "#89e051",
};

const WF_STYLE = {
  success: { label: "Success", icon: "Check", theme: "success", clr: "#16a34a", bg: "#f0fdf4" },
  failed: { label: "Failed", icon: "Close", theme: "danger", clr: "#dc2626", bg: "#fef2f2" },
  running: { label: "In progress", icon: "Clock", theme: "warning", clr: "#d97706", bg: "#fffbeb" },
};

const PR_STYLE = {
  open: { label: "Open", theme: "success", clr: "#16a34a", bg: "#f0fdf4" },
  draft: { label: "Draft", theme: "secondary", clr: "#64748b", bg: "#f8fafc" },
  merged: { label: "Merged", theme: "primary", clr: "#7c3aed", bg: "#f5f3ff" },
  closed: { label: "Closed", theme: "danger", clr: "#dc2626", bg: "#fef2f2" },
};

const readLocal = (key) => {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
};

const shortRepo = (val = "") => (String(val).includes("/") ? String(val).split("/")[1] : String(val || "-"));

const classifyPull = (p) => (p?.merged_at ? "merged" : String(p?.state || "").toLowerCase() === "open" ? (p?.draft ? "draft" : "open") : "closed");

const classifyWorkflow = (w) => {
  const conc = String(w?.conclusion || "").toLowerCase();
  const st = String(w?.status || "").toLowerCase();
  if (conc === "success") return "success";
  if (["failure", "timed_out", "action_required", "startup_failure", "cancelled"].includes(conc)) return "failed";
  return ["in_progress", "queued", "waiting", "requested", "pending"].includes(st) ? "running" : "running";
};

const mapPull = (p, idx, fallbackRepo) => ({
  id: p.id || `pr-${idx}`,
  number: `#${p.number ?? idx}`,
  title: p.title || "-",
  repository: p.repository || fallbackRepo || "-",
  authorLabel: p.user?.login || "-",
  state: classifyPull(p),
  updatedLabel: formatDate(p.updated_at || p.created_at),
});

const mapIssue = (i, idx, fallbackRepo) => ({
  id: i.id || `issue-${idx}`,
  number: `#${i.number ?? idx}`,
  title: i.title || "-",
  repository: i.repository || fallbackRepo || "-",
  authorLabel: i.user?.login || "Unassigned",
  labels: i.labels || [],
  state: i.state || "open",
  updatedLabel: formatDate(i.updated_at || i.created_at),
});

const mapWorkflow = (w, idx, fallbackRepo) => ({
  id: w.id || `wf-${idx}`,
  name: w.name || w.display_title || "Workflow",
  repository: w.repository || fallbackRepo || "-",
  head_branch: w.head_branch || "-",
  event: w.event || "push",
  runState: w.conclusion || w.status || "queued",
  kind: classifyWorkflow(w),
  updatedLabel: formatDate(w.updated_at || w.created_at),
});

const SegmentedBar = React.memo(({ segments = [] }) => {
  const total = segments.reduce((s, item) => s + (Number(item.count) || 0), 0);
  return (
    <div className="flex flex-column gap-6 mb-10">
      <div className="flex w-full overflow-hidden rounded-5" style={{ height: 6, background: "#eef2f7", gap: 2 }}>
        {total > 0 && segments.filter((s) => s.count > 0).map((s) => (
          <div key={s.label} style={{ width: `${(s.count / total) * 100}%`, background: s.color, height: "100%" }} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-12">
        {segments.map((s) => (
          <span key={s.label} className="mini-text text-gray flex items-center gap-4">
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: s.color, display: "inline-block" }} />
            <span>{s.label} {s.count}</span>
          </span>
        ))}
      </div>
    </div>
  );
});
SegmentedBar.displayName = "SegmentedBar";

const ActivityRow = React.memo(({ icon, iconBg, iconClr, dotColor, title, meta, badgeText, badgeTheme, onClick }) => (
  <div onClick={onClick} className={`flex items-center justify-between gap-10 py-10 bordb ${onClick ? "cursor-pointer" : ""}`}>
    <div className="flex items-center gap-10 min-w-0">
      <div className="icon-lg rounded-5" style={{ background: iconBg || "#f8fafc", border: `1px solid ${iconClr ? `${iconClr}33` : "#e2e8f0"}`, flexShrink: 0 }}>
        <Icon name={icon} width="14" height="14" stroke={iconClr || "#0f172a"} />
      </div>
      <div className="min-w-0">
        <p className="small-text font-600 text-dark line-clamp1">{title}</p>
        <p className="mini-text text-gray flex items-center gap-6 line-clamp1">
          {dotColor && <span style={{ width: 7, height: 7, borderRadius: "50%", background: dotColor, display: "inline-block", flexShrink: 0 }} />}
          <span>{meta}</span>
        </p>
      </div>
    </div>
    <Badge size="sm" theme={badgeTheme} text={badgeText} />
  </div>
));
ActivityRow.displayName = "ActivityRow";

const SectionCardHeader = React.memo(({ title, subtitle, onViewAll }) => (
  <div className="flex items-start justify-between gap-8 mb-10">
    <div>
      <h4 className="mid-text font-700 text-dark">{title}</h4>
      {subtitle && <p className="mini-text text-gray mt-2">{subtitle}</p>}
    </div>
    {onViewAll && (
      <button type="button" onClick={onViewAll} className="mini-text font-600 text-dark cursor-pointer" style={{ background: "transparent", border: "none", textDecoration: "underline", padding: 0 }}>
        View all
      </button>
    )}
  </div>
));
SectionCardHeader.displayName = "SectionCardHeader";

const RepoTelemetryView = React.memo(({ selectedRepo, token, projectId, repos, onBack }) => {
  const { owner, repo, fullName } = selectedRepo;
  const { data: detailsRes, isLoading, isFetching, error, refetch } = useGetGithubRepoDetailsQuery(
    { owner, repo, token: token || undefined, projectId: projectId || undefined },
    { skip: !owner || !repo },
  );
  const [triggerCommits, { data: extraCommitsRes, isFetching: fetchingCommits }] = useLazyGetGithubRepoCommitsQuery();
  const [triggerWorkflows, { data: extraWorkflowsRes, isFetching: fetchingWorkflows }] = useLazyGetGithubRepoWorkflowsQuery();

  const details = detailsRes?.data || null;
  const repoInfo = React.useMemo(() => details?.repository || repos.find((r) => r.full_name === fullName) || {}, [details, repos, fullName]);
  const branches = React.useMemo(() => (Array.isArray(details?.branches) ? details.branches : []), [details]);
  const pulls = React.useMemo(() => (Array.isArray(details?.pulls) ? details.pulls : []).map((p, i) => mapPull(p, i, fullName)), [details, fullName]);
  const issues = React.useMemo(() => (Array.isArray(details?.issues) ? details.issues : []).map((it, i) => mapIssue(it, i, fullName)), [details, fullName]);
  const commitRows = React.useMemo(() => {
    const raw = extraCommitsRes?.data || details?.commits || [];
    return (Array.isArray(raw) ? raw : []).map((c, idx) => ({
      id: c.sha || `commit-${idx}`,
      shortSha: String(c.sha || "").slice(0, 7) || "-",
      messageLabel: String(c.commit?.message || "").split("\n")[0] || "-",
      authorLabel: c.commit?.author?.name || c.author?.login || "-",
      dateLabel: formatDate(c.commit?.author?.date || c.commit?.committer?.date),
    }));
  }, [extraCommitsRes, details]);
  const workflowRows = React.useMemo(() => {
    const raw = extraWorkflowsRes?.data || details?.workflows || [];
    return (Array.isArray(raw) ? raw : []).map((w, i) => mapWorkflow(w, i, fullName));
  }, [extraWorkflowsRes, details, fullName]);

  const kpis = React.useMemo(() => [
    { label: "Stars & Watchers", value: repoInfo.stargazers_count ?? 0, note: `${repoInfo.watchers_count ?? 0} watchers • ${repoInfo.language || "Multi"}`, theme: "success" },
    { label: "Forks & Branch", value: repoInfo.forks_count ?? 0, note: `Default: ${repoInfo.default_branch || "main"}`, theme: "info" },
    { label: "Open Issues & PRs", value: `${pulls.filter((p) => p.state === "open").length} PRs`, note: `${repoInfo.open_issues_count ?? issues.length} open issues`, theme: "warning" },
    { label: "Branches & Commits", value: branches.length, note: `${commitRows.length} recent commits`, theme: "success" },
  ], [repoInfo, pulls, issues.length, branches.length, commitRows.length]);

  const errMsg = error?.data?.message || (typeof error?.data === "string" ? error.data : "");

  return (
    <div className="flex flex-column gap-12">
      <Card className="flex flex-wrap items-center justify-between gap-10 p-12 border-ec">
        <div className="flex flex-wrap items-center gap-10">
          <Button version="v0" variant="outline" bg="primary" color="primary" border="primary" icon="ArrowLeft" text="Back" onClick={onBack} />
          <div className="flex items-center gap-8">
            <h3 className="mid-text font-700 text-dark">Repository Telemetry</h3>
            <Badge size="sm" color="info" text={`${owner}/${repo}`} />
            <Badge size="sm" theme={errMsg ? "danger" : "success"} text={isFetching ? "Syncing..." : errMsg ? "Error" : "Live API"} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-8">
          <Button version="icon" variant="outline" bg="primary" color="primary" border="primary" icon={isFetching ? "Loading" : "Refresh"} title="Refresh" onClick={() => refetch()} disabled={isFetching} />
          {repoInfo.html_url && (
            <a href={repoInfo.html_url} target="_blank" rel="noreferrer" className="px-12 py-6 rounded-5 border-ec bg-forth mini-text font-600 text-primary flex items-center gap-6">
              <Icon name="ExternalLink" width="13" height="13" />
              <span>Open on GitHub</span>
            </a>
          )}
        </div>
      </Card>

      {errMsg ? <ProjectWarningBanner title="Failed to load repository telemetry" message={errMsg} /> : (
        <>
          <PartialErrorsBanner errors={details?.errors} />
          <KpiGrid items={kpis} />
          <Card className="border-ec">
            <div className="flex flex-wrap items-center justify-between gap-8 mb-8">
              <h4 className="small-text font-600 text-dark">Branches ({branches.length})</h4>
              <span className="mini-text text-gray">Visibility: {repoInfo.private ? "Private" : "Public"}</span>
            </div>
            <div className="flex flex-wrap gap-6">
              {branches.length > 0 ? branches.slice(0, 16).map((b, idx) => <Badge key={b.name || idx} size="sm" color={b.name === repoInfo.default_branch ? "success" : "info"} text={b.name || "-"} />) : <p className="mini-text text-gray">No branch data returned</p>}
            </div>
          </Card>
          <Card className="border-ec">
            <div className="flex items-center justify-between gap-8 mb-10">
              <h4 className="small-text font-600 text-dark">Recent Commits ({commitRows.length})</h4>
              <Button version="v2" variant="outline" bg="primary" color="primary" border="primary" icon={fetchingCommits ? "Loading" : "Refresh"} text="Fetch 30 Commits" disabled={fetchingCommits} onClick={() => triggerCommits({ owner, repo, per_page: 30, token: token || undefined, projectId: projectId || undefined })} />
            </div>
            <Table columns={COLUMNS.commits} data={commitRows} loading={isLoading && !details} totalItems={commitRows.length} itemsPerPage={commitRows.length || 10} page={1} showControls={false} minWidth="100%" itemName="commits" />
          </Card>
          <Card className="border-ec">
            <div className="flex items-center justify-between gap-8 mb-10">
              <h4 className="small-text font-600 text-dark">GitHub Actions Workflows ({workflowRows.length})</h4>
              <Button version="v2" variant="outline" bg="primary" color="primary" border="primary" icon={fetchingWorkflows ? "Loading" : "Refresh"} text="Refresh Runs" disabled={fetchingWorkflows} onClick={() => triggerWorkflows({ owner, repo, per_page: 25, token: token || undefined, projectId: projectId || undefined })} />
            </div>
            <Table columns={COLUMNS.workflows} data={workflowRows} loading={isLoading && !details} totalItems={workflowRows.length} itemsPerPage={workflowRows.length || 10} page={1} showControls={false} minWidth="100%" itemName="workflow runs" />
          </Card>
          <div className="grid-cols-2 md-grid-cols-1 gap-12">
            <Card className="border-ec"><Table title={`Pull Requests (${pulls.length})`} columns={COLUMNS.pulls} data={pulls} loading={isLoading && !details} totalItems={pulls.length} itemsPerPage={pulls.length || 10} page={1} showControls={false} minWidth="100%" itemName="pull requests" /></Card>
            <Card className="border-ec"><Table title={`Issues (${issues.length})`} columns={COLUMNS.issues} data={issues} loading={isLoading && !details} totalItems={issues.length} itemsPerPage={issues.length || 10} page={1} showControls={false} minWidth="100%" itemName="issues" /></Card>
          </div>
        </>
      )}
    </div>
  );
});
RepoTelemetryView.displayName = "RepoTelemetryView";

const Github = ({
  activeTab = "overview",
  onTabChange,
  projects = [],
  selectedProjectId = "",
  selectedRepo: controlledRepo,
  onSelectRepo: controlledOnSelectRepo,
  overviewRes: propOverviewRes,
  isLoading: propLoading,
  error: propError,
}) => {
  const [internalRepo, setInternalRepo] = React.useState(null);
  const selectedRepo = controlledRepo !== undefined ? controlledRepo : internalRepo;
  const setSelectedRepo = React.useCallback((r) => (controlledOnSelectRepo ? controlledOnSelectRepo(r) : setInternalRepo(r)), [controlledOnSelectRepo]);

  const [searchQuery, setSearchQuery] = React.useState("");
  const [page, setPage] = React.useState(1);
  const perPage = 10;

  const activeProject = React.useMemo(
    () => projects.find((p) => String(p._id || p.id) === String(selectedProjectId)) || projects.find((p) => p.isActive !== false) || projects[0] || null,
    [projects, selectedProjectId],
  );
  const resolvedProjectId = activeProject ? String(activeProject._id || activeProject.id) : selectedProjectId || "";
  const resolvedToken = React.useMemo(() => readProjectSpec(activeProject, /^github_token$/i, /token/i) || readLocal("github_active_project_token"), [activeProject]);
  const resolvedOwner = React.useMemo(() => readProjectSpec(activeProject, /^github_owner$/i) || readLocal("github_active_project_owner"), [activeProject]);
  const resolvedRepoName = React.useMemo(() => readProjectSpec(activeProject, /^github_repo$/i) || readLocal("github_active_project_repo"), [activeProject]);

  const queryArgs = React.useMemo(
    () => ({ token: resolvedToken || undefined, owner: resolvedOwner || undefined, repo: resolvedRepoName || undefined, projectId: resolvedProjectId || undefined }),
    [resolvedToken, resolvedOwner, resolvedRepoName, resolvedProjectId],
  );

  const fallbackOverview = useGetGithubOverviewQuery(queryArgs, { skip: propOverviewRes !== undefined });
  const reposTab = useGetGithubReposQuery(queryArgs, { skip: activeTab !== "repos" });
  const pullsTab = useGetGithubPullsQuery(queryArgs, { skip: activeTab !== "pulls" });
  const issuesTab = useGetGithubIssuesQuery(queryArgs, { skip: activeTab !== "issues" });
  const workflowsTab = useGetGithubWorkflowsQuery(queryArgs, { skip: activeTab !== "workflows" });

  const tabQueries = { repos: reposTab, pulls: pullsTab, issues: issuesTab, workflows: workflowsTab };
  const activeTabQuery = tabQueries[activeTab];
  const overviewRes = propOverviewRes !== undefined ? propOverviewRes : fallbackOverview.data;
  const overview = React.useMemo(() => overviewRes?.data || {}, [overviewRes]);
  const payload = activeTabQuery?.data?.data || overview;

  const activeTabLoading = activeTabQuery ? activeTabQuery.isLoading && !activeTabQuery.data : propLoading ?? fallbackOverview.isLoading;
  const error = activeTabQuery?.error || (propError !== undefined ? propError : fallbackOverview.error);
  const summary = React.useMemo(() => overview?.summary || {}, [overview]);
  const tabSummary = payload?.summary || summary;

  const repos = React.useMemo(() => (Array.isArray(payload?.repos) ? payload.repos : overview?.repos || []), [payload, overview]);
  const pulls = React.useMemo(() => (Array.isArray(payload?.pulls) ? payload.pulls : overview?.pulls || []), [payload, overview]);
  const issues = React.useMemo(() => (Array.isArray(payload?.issues) ? payload.issues : overview?.issues || []), [payload, overview]);
  const workflows = React.useMemo(() => (Array.isArray(payload?.workflows) ? payload.workflows : overview?.workflows || []), [payload, overview]);

  const inspectRepo = React.useCallback((repoObj) => {
    const full = String(repoObj?.full_name || "");
    const [splitOwner, splitName] = full.includes("/") ? full.split("/") : ["", ""];
    const owner = repoObj?.owner?.login || splitOwner || overview?.owner || resolvedOwner;
    const repo = repoObj?.name || splitName || "";
    if (owner && repo) setSelectedRepo({ owner, repo, fullName: full || `${owner}/${repo}` });
  }, [overview?.owner, resolvedOwner, setSelectedRepo]);

  const prCounts = React.useMemo(() => {
    const counts = { open: 0, draft: 0, merged: 0, closed: 0 };
    pulls.forEach((p) => { counts[classifyPull(p)] += 1; });
    return counts;
  }, [pulls]);

  const wfCounts = React.useMemo(() => {
    const counts = { success: 0, failed: 0, running: 0 };
    workflows.forEach((w) => { counts[classifyWorkflow(w)] += 1; });
    const completed = counts.success + counts.failed;
    return { ...counts, successRate: completed > 0 ? Math.round((counts.success / completed) * 100) : 0 };
  }, [workflows]);

  const prSegments = React.useMemo(() => [
    { label: "Open", count: prCounts.open, color: "#16a34a" },
    { label: "Draft", count: prCounts.draft, color: "#64748b" },
    { label: "Merged", count: prCounts.merged, color: "#7c3aed" },
    { label: "Closed", count: prCounts.closed, color: "#dc2626" },
  ], [prCounts]);

  const wfSegments = React.useMemo(() => [
    { label: "Success", count: wfCounts.success, color: "#16a34a" },
    { label: "Failed", count: wfCounts.failed, color: "#dc2626" },
    { label: "Running", count: wfCounts.running, color: "#d97706" },
  ], [wfCounts]);

  const kpis = React.useMemo(() => {
    if (activeTab === "repos") {
      return [
        { label: "Repositories", value: tabSummary.total ?? tabSummary.reposCount ?? repos.length, note: `Owner: ${payload?.owner || resolvedOwner || "Account"}`, theme: "info" },
        { label: "Public Repos", value: tabSummary.public ?? tabSummary.publicReposCount ?? 0, note: "Visible publicly", theme: "success" },
        { label: "Private Repos", value: tabSummary.private ?? 0, note: "Restricted access", theme: "secondary" },
        { label: "Stars & Forks", value: tabSummary.totalStars ?? 0, note: `${tabSummary.totalForks ?? 0} total forks`, theme: "warning" },
      ];
    }
    if (activeTab === "pulls") {
      return [
        { label: "Total PRs", value: tabSummary.total ?? pulls.length, note: "Across repositories", theme: "info" },
        { label: "Open / Draft", value: tabSummary.open ?? prCounts.open, note: `${tabSummary.draft ?? prCounts.draft} draft PRs`, theme: "warning" },
        { label: "Merged", value: tabSummary.merged ?? prCounts.merged, note: "Successfully merged", theme: "success" },
        { label: "Closed", value: tabSummary.closed ?? prCounts.closed, note: "Closed without merge", theme: "danger" },
      ];
    }
    if (activeTab === "issues") {
      const tot = tabSummary.total ?? issues.length;
      const opn = tabSummary.open ?? 0;
      return [
        { label: "Total Issues", value: tot, note: "Excluding pull requests", theme: "info" },
        { label: "Open Issues", value: opn, note: "Needs attention", theme: opn > 0 ? "warning" : "success" },
        { label: "Closed Issues", value: tabSummary.closed ?? Math.max(0, tot - opn), note: "Resolved", theme: "success" },
        { label: "Resolution Rate", value: `${tot > 0 ? Math.round(((tot - opn) / tot) * 100) : 0}%`, note: "Closed / Total", theme: "info" },
      ];
    }
    if (activeTab === "workflows") {
      return [
        { label: "Workflow Runs", value: tabSummary.total ?? workflows.length, note: "GitHub Actions CI/CD", theme: "info" },
        { label: "Successful", value: tabSummary.success ?? wfCounts.success, note: "Passed pipelines", theme: "success" },
        { label: "Failed", value: tabSummary.failed ?? wfCounts.failed, note: `${tabSummary.running ?? wfCounts.running} currently running`, theme: (tabSummary.failed ?? wfCounts.failed) > 0 ? "danger" : "success" },
        { label: "Success Rate", value: `${tabSummary.successRate ?? wfCounts.successRate}%`, note: "Completed pipeline runs", theme: "success" },
      ];
    }
    return [
      { label: "Repositories", value: summary.reposCount ?? repos.length, note: `${summary.publicReposCount ?? 0} public • Owner: ${overview?.owner || resolvedOwner || "Account"}`, theme: "info" },
      { label: "Pull Requests", value: summary.pullsCount ?? pulls.length, note: `${summary.openPullsCount ?? prCounts.open} open PRs`, theme: (summary.openPullsCount ?? 0) > 0 ? "warning" : "success" },
      { label: "Issues", value: summary.issuesCount ?? issues.length, note: `${summary.openIssuesCount ?? 0} open issues`, theme: (summary.openIssuesCount ?? 0) > 0 ? "warning" : "success" },
      { label: "Workflow Runs", value: summary.workflowsCount ?? workflows.length, note: workflows[0]?.conclusion ? `Latest: ${workflows[0].conclusion}` : "GitHub Actions CI/CD", theme: statusTheme(workflows[0]?.conclusion || workflows[0]?.status || "info") },
    ];
  }, [activeTab, tabSummary, payload?.owner, summary, repos.length, pulls.length, prCounts, issues.length, workflows, wfCounts, overview?.owner, resolvedOwner]);

  const repoRows = React.useMemo(
    () => repos.map((r, idx) => ({ id: r.id || r.full_name || `repo-${idx}`, ...r, full_name: r.full_name || r.name || "-", visibilityLabel: r.private ? "Private" : "Public", languageLabel: r.language || "-", pushedLabel: formatDate(r.pushed_at || r.updated_at) })),
    [repos],
  );
  const pullRows = React.useMemo(() => pulls.map((p, idx) => mapPull(p, idx)), [pulls]);
  const issueRows = React.useMemo(() => issues.map((i, idx) => mapIssue(i, idx)), [issues]);
  const workflowRows = React.useMemo(() => workflows.map((w, idx) => mapWorkflow(w, idx)), [workflows]);
  const repoActions = React.useMemo(() => [{ icon: "Eye", bg: "light-primary", color: "primary", title: "Inspect Repository", onClick: inspectRepo }], [inspectRepo]);

  const tabTableConfig = React.useMemo(() => ({
    repos: { title: "Repositories", subtitle: "Click Eye to inspect commits, branches, PRs, and workflows", columns: COLUMNS.repos, rows: repoRows, actions: repoActions, itemName: "repositories" },
    pulls: { title: "Pull Requests", subtitle: "Open, draft, merged, and closed pull requests", columns: COLUMNS.pulls, rows: pullRows, itemName: "pull requests" },
    issues: { title: "Issues", subtitle: "Tracked repository issues", columns: COLUMNS.issues, rows: issueRows, itemName: "issues" },
    workflows: { title: "Workflow Runs", subtitle: "GitHub Actions CI/CD runs", columns: COLUMNS.workflows, rows: workflowRows, itemName: "workflow runs" },
  }[activeTab] || null), [activeTab, repoRows, pullRows, issueRows, workflowRows, repoActions]);

  const filteredTabRows = React.useMemo(() => (tabTableConfig ? filterTableRows(tabTableConfig.rows, searchQuery) : []), [tabTableConfig, searchQuery]);
  const safePage = Math.min(page, Math.max(1, Math.ceil(filteredTabRows.length / perPage)));
  const paginatedRows = React.useMemo(
    () => (filteredTabRows.length > perPage ? filteredTabRows.slice((safePage - 1) * perPage, safePage * perPage) : filteredTabRows),
    [filteredTabRows, safePage],
  );

  const overviewErr = error?.data?.message || (typeof error?.data === "string" ? error.data : "");
  const goTab = (tab) => { setPage(1); onTabChange?.(tab); };

  if (selectedRepo) {
    return <RepoTelemetryView selectedRepo={selectedRepo} token={resolvedToken} projectId={resolvedProjectId} repos={repos} onBack={() => setSelectedRepo(null)} />;
  }

  return (
    <div className="flex flex-column gap-12">
      {overviewErr ? (
        <ProjectWarningBanner title="Unable to connect to GitHub API" message={overviewErr} />
      ) : (
        <>
          <PartialErrorsBanner errors={payload?.errors || overview?.errors} />
          <KpiGrid items={kpis} />

          {activeTabLoading ? (
            <div className="grid-cols-2 md-grid-cols-1 gap-12"><Skeleton variant="card" /><Skeleton variant="card" /></div>
          ) : activeTab === "overview" || !tabTableConfig ? (
            <div className="grid-cols-2 md-grid-cols-1 sm-grid-cols-1 gap-12">
              <Card className="border-ec">
                <SectionCardHeader title="Repositories" subtitle="Latest pushes" onViewAll={() => goTab("repos")} />
                {repoRows.length === 0 ? <p className="mini-text text-gray py-16 text-center">No repositories found.</p> : repoRows.slice(0, 4).map((r) => (
                  <ActivityRow
                    key={r.id}
                    icon="File"
                    dotColor={LANG_COLORS[r.language] || "#64748b"}
                    title={r.name || shortRepo(r.full_name)}
                    meta={`${r.language || "Repository"} • Pushed ${r.pushedLabel}`}
                    badgeText={r.visibilityLabel}
                    badgeTheme={r.private ? "secondary" : "success"}
                    onClick={() => inspectRepo(r)}
                  />
                ))}
              </Card>

              <Card className="border-ec">
                <SectionCardHeader title="GitHub Actions Workflows" subtitle="Latest CI/CD pipeline runs" onViewAll={() => goTab("workflows")} />
                <div className="flex items-baseline gap-6 mb-8">
                  <span className="mid-text font-700 text-dark">{wfCounts.successRate}%</span>
                  <span className="mini-text text-gray">success rate</span>
                </div>
                <SegmentedBar segments={wfSegments} />
                {workflowRows.length === 0 ? <p className="mini-text text-gray py-16 text-center">No workflow runs found.</p> : workflowRows.slice(0, 4).map((w) => {
                  const st = WF_STYLE[w.kind] || WF_STYLE.running;
                  return (
                    <ActivityRow
                      key={w.id}
                      icon={st.icon}
                      iconBg={st.bg}
                      iconClr={st.clr}
                      title={w.name}
                      meta={`${shortRepo(w.repository)} • ${w.head_branch}`}
                      badgeText={st.label}
                      badgeTheme={st.theme}
                    />
                  );
                })}
              </Card>

              <Card className="border-ec">
                <SectionCardHeader title="Pull Requests" subtitle="Recent pull requests" onViewAll={() => goTab("pulls")} />
                <SegmentedBar segments={prSegments} />
                {pullRows.length === 0 ? <p className="mini-text text-gray py-16 text-center">No pull requests found.</p> : pullRows.slice(0, 4).map((p) => {
                  const st = PR_STYLE[p.state] || PR_STYLE.open;
                  return (
                    <ActivityRow
                      key={p.id}
                      icon="Code"
                      iconBg={st.bg}
                      iconClr={st.clr}
                      title={p.title}
                      meta={`${p.number} • ${shortRepo(p.repository)} • ${p.authorLabel}`}
                      badgeText={st.label}
                      badgeTheme={st.theme}
                    />
                  );
                })}
              </Card>

              <Card className="border-ec">
                <SectionCardHeader title="Issues" subtitle="Tracked repository issues" onViewAll={() => goTab("issues")} />
                {issueRows.length === 0 ? <p className="mini-text text-gray py-16 text-center">No issues found.</p> : issueRows.slice(0, 4).map((i) => {
                  const tag = i.labels?.[0]?.name || i.state || "Open";
                  const theme = tag.toLowerCase().includes("bug") || i.state === "closed" ? "danger" : tag.toLowerCase().includes("feat") ? "info" : "secondary";
                  return (
                    <ActivityRow
                      key={i.id}
                      icon="Info"
                      iconBg="#f0fdf4"
                      iconClr="#16a34a"
                      title={i.title}
                      meta={`${i.number} • ${shortRepo(i.repository)} • ${i.authorLabel}`}
                      badgeText={tag}
                      badgeTheme={theme}
                    />
                  );
                })}
              </Card>
            </div>
          ) : (
            <div className="flex flex-column gap-12">
              {activeTab === "pulls" && <Card className="border-ec"><SegmentedBar segments={prSegments} /></Card>}
              {activeTab === "workflows" && (
                <Card className="border-ec">
                  <div className="flex items-baseline gap-6 mb-8">
                    <span className="mid-text font-700 text-dark">{wfCounts.successRate}%</span>
                    <span className="mini-text text-gray">success rate across {workflowRows.length} runs</span>
                  </div>
                  <SegmentedBar segments={wfSegments} />
                </Card>
              )}
              <div className="bg-white p-14 rounded-10 border-ec">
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
                  onSearchChange={(val) => { setPage(1); setSearchQuery(typeof val === "string" ? val : val?.target?.value || ""); }}
                  searchPlaceholder="Search items..."
                  showControls={true}
                  minWidth="100%"
                  itemName={tabTableConfig.itemName}
                  actions={tabTableConfig.actions}
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default React.memo(Github);
