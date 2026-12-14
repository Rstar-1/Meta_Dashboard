import { memo, useCallback, useMemo, useState } from "react";
import Badge from "../../../components/common/Badge";
import Button from "../../../components/common/Button";
import Icon from "../../../components/common/Icon";
import Skeleton from "../../../components/common/Skeleton";
import Table from "../../../components/common/Table";
import { formatDate } from "../../../utils";
import {
  useGetGithubOverviewQuery,
  useGetGithubRepoDetailsQuery,
  useLazyGetGithubRepoCommitsQuery,
  useLazyGetGithubRepoWorkflowsQuery,
} from "../../../api/endpoints/githubApi";
import { filterTableRows, readProjectSpec, statusTheme } from "./helpers";
import { Card, KpiGrid, PartialErrorsBanner, ProjectWarningBanner } from "./shared";

const COLUMNS = {
  repos: [
    { header: "Repository", accessor: "full_name", style: { fontWeight: 600 } },
    { header: "Visibility", accessor: "visibilityLabel", ui: "badge" },
    { header: "Language", accessor: "languageLabel" },
    { header: "Stars", accessor: "stargazers_count" },
    { header: "Forks", accessor: "forks_count" },
    { header: "Open Issues", accessor: "open_issues_count" },
    { header: "Pushed", accessor: "pushedLabel" },
    { header: "Actions", accessor: "actions", ui: "actions", allowAllRoleActions: true },
  ],
  pulls: [
    { header: "#", accessor: "number", ui: "code" },
    { header: "Title", accessor: "title", style: { fontWeight: 600 } },
    { header: "Repository", accessor: "repository" },
    { header: "Author", accessor: "authorLabel" },
    { header: "State", accessor: "state", ui: "status" },
    { header: "Updated", accessor: "updatedLabel" },
  ],
  issues: [
    { header: "#", accessor: "number", ui: "code" },
    { header: "Title", accessor: "title", style: { fontWeight: 600 } },
    { header: "Repository", accessor: "repository" },
    { header: "Author", accessor: "authorLabel" },
    { header: "State", accessor: "state", ui: "status" },
    { header: "Updated", accessor: "updatedLabel" },
  ],
  workflows: [
    { header: "Workflow", accessor: "name", style: { fontWeight: 600 } },
    { header: "Repository", accessor: "repository" },
    { header: "Branch", accessor: "head_branch", ui: "code" },
    { header: "Event", accessor: "event", ui: "badge" },
    { header: "Status", accessor: "runState", ui: "status" },
    { header: "Updated", accessor: "updatedLabel" },
  ],
  commits: [
    { header: "SHA", accessor: "shortSha", ui: "code" },
    { header: "Message", accessor: "messageLabel", style: { fontWeight: 600 } },
    { header: "Author", accessor: "authorLabel" },
    { header: "Date", accessor: "dateLabel" },
  ],
};

const readRepoOwnerAndName = (repoObj, fallbackOwner = "") => {
  const full = String(repoObj?.full_name || "");
  const [splitOwner, splitName] = full.includes("/") ? full.split("/") : ["", ""];
  return {
    owner: repoObj?.owner?.login || splitOwner || fallbackOwner,
    repo: repoObj?.name || splitName || "",
    fullName: full || (splitOwner && splitName ? `${splitOwner}/${splitName}` : repoObj?.name || ""),
  };
};

const RepoTelemetryView = memo(({ selectedRepo, token, projectId, repos, onBack }) => {
  const { owner, repo, fullName } = selectedRepo;
  const { data: detailsRes, isLoading, isFetching, error, refetch } = useGetGithubRepoDetailsQuery(
    { owner, repo, token: token || undefined, projectId: projectId || undefined },
    { skip: !owner || !repo },
  );

  const [triggerCommits, { data: extraCommitsRes, isFetching: fetchingCommits }] = useLazyGetGithubRepoCommitsQuery();
  const [triggerWorkflows, { data: extraWorkflowsRes, isFetching: fetchingWorkflows }] = useLazyGetGithubRepoWorkflowsQuery();

  const details = detailsRes?.data || null;
  const repoInfo = useMemo(() => details?.repository || repos.find((r) => r.full_name === fullName) || {}, [details, repos, fullName]);
  const branches = useMemo(() => (Array.isArray(details?.branches) ? details.branches : []), [details]);
  const pulls = useMemo(
    () =>
      (Array.isArray(details?.pulls) ? details.pulls : []).map((p, idx) => ({
        id: p.id || `pr-${idx}`,
        number: `#${p.number ?? idx}`,
        title: p.title || "-",
        repository: fullName,
        authorLabel: p.user?.login || "-",
        state: p.merged_at ? "merged" : p.state || "open",
        updatedLabel: formatDate(p.updated_at || p.created_at),
      })),
    [details, fullName],
  );
  const issues = useMemo(
    () =>
      (Array.isArray(details?.issues) ? details.issues : []).map((i, idx) => ({
        id: i.id || `issue-${idx}`,
        number: `#${i.number ?? idx}`,
        title: i.title || "-",
        repository: fullName,
        authorLabel: i.user?.login || "-",
        state: i.state || "open",
        updatedLabel: formatDate(i.updated_at || i.created_at),
      })),
    [details, fullName],
  );
  const commitRows = useMemo(() => {
    const raw = extraCommitsRes?.data || details?.commits || [];
    return (Array.isArray(raw) ? raw : []).map((c, idx) => ({
      id: c.sha || `commit-${idx}`,
      shortSha: String(c.sha || "").slice(0, 7) || "-",
      messageLabel: String(c.commit?.message || "").split("\n")[0] || "-",
      authorLabel: c.commit?.author?.name || c.author?.login || "-",
      dateLabel: formatDate(c.commit?.author?.date || c.commit?.committer?.date),
    }));
  }, [extraCommitsRes, details]);
  const workflowRows = useMemo(() => {
    const raw = extraWorkflowsRes?.data || details?.workflows || [];
    return (Array.isArray(raw) ? raw : []).map((w, idx) => ({
      id: w.id || `wf-${idx}`,
      name: w.name || w.display_title || "Workflow",
      repository: fullName,
      head_branch: w.head_branch || "-",
      event: w.event || "push",
      runState: w.conclusion || w.status || "queued",
      updatedLabel: formatDate(w.updated_at || w.created_at),
    }));
  }, [extraWorkflowsRes, details, fullName]);

  const kpis = useMemo(
    () => [
      { label: "Stars & Watchers", value: repoInfo.stargazers_count ?? 0, note: `${repoInfo.watchers_count ?? 0} watchers • ${repoInfo.language || "Multi"}`, theme: "success" },
      { label: "Forks & Branch", value: repoInfo.forks_count ?? 0, note: `Default: ${repoInfo.default_branch || "main"}`, theme: "info" },
      { label: "Open Issues & PRs", value: `${pulls.filter((p) => p.state === "open").length} PRs`, note: `${repoInfo.open_issues_count ?? issues.length} open issues`, theme: "warning" },
      { label: "Branches & Commits", value: branches.length, note: `${commitRows.length} recent commits`, theme: "success" },
    ],
    [repoInfo, pulls, issues.length, branches.length, commitRows.length],
  );

  const errMsg = error?.data?.message || (typeof error?.data === "string" ? error.data : "");

  return (
    <div className="flex flex-column gap-12">
      <Card className="flex flex-wrap items-center justify-between gap-10 p-12">
        <div className="flex flex-wrap items-center gap-10">
          <Button version="v0" variant="outline" bg="primary" color="primary" border="primary" icon="ArrowLeft" text="Back" onClick={onBack} />
          <div className="flex items-center gap-8">
            <h3 className="mid-text font-700 text-dark">Repository Telemetry</h3>
            <Badge size="sm" color="info" text={`${owner}/${repo}`} />
            <Badge size="sm" theme={errMsg ? "danger" : "success"} text={isFetching ? "Syncing..." : errMsg ? "Error" : "Live API"} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-8">
          <Button version="v0" variant="outline" bg="primary" color="primary" border="primary" icon={isFetching ? "Loading" : "Refresh"} text="Refresh" onClick={() => refetch()} disabled={isFetching} />
          {repoInfo.html_url && (
            <a href={repoInfo.html_url} target="_blank" rel="noreferrer" className="px-12 py-6 rounded-5 border-ec bg-forth mini-text font-600 text-primary flex items-center gap-6">
              <Icon name="ExternalLink" width="13" height="13" />
              <span>Open on GitHub</span>
            </a>
          )}
        </div>
      </Card>

      {errMsg ? (
        <ProjectWarningBanner title="Failed to load repository telemetry" message={errMsg} />
      ) : (
        <>
          <PartialErrorsBanner errors={details?.errors} />
          <KpiGrid items={kpis} />
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-8 mb-8">
              <h4 className="small-text font-600 text-dark">Branches ({branches.length})</h4>
              <span className="mini-text text-gray">Visibility: {repoInfo.private ? "Private" : "Public"}</span>
            </div>
            <div className="flex flex-wrap gap-6">
              {branches.length > 0 ? branches.slice(0, 16).map((b, idx) => <Badge key={b.name || idx} size="sm" color={b.name === repoInfo.default_branch ? "success" : "info"} text={b.name || "-"} />) : <p className="mini-text text-gray">No branch data returned</p>}
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between gap-8 mb-10">
              <h4 className="small-text font-600 text-dark">Recent Commits ({commitRows.length})</h4>
              <Button version="v0" variant="outline" bg="primary" color="primary" border="primary" icon={fetchingCommits ? "Loading" : "Refresh"} text="Fetch 30 Commits" disabled={fetchingCommits} onClick={() => triggerCommits({ owner, repo, per_page: 30, token: token || undefined, projectId: projectId || undefined })} />
            </div>
            <Table columns={COLUMNS.commits} data={commitRows} loading={isLoading && !details} totalItems={commitRows.length} itemsPerPage={commitRows.length || 10} page={1} showControls={false} minWidth="100%" itemName="commits" />
          </Card>
          <Card>
            <div className="flex items-center justify-between gap-8 mb-10">
              <h4 className="small-text font-600 text-dark">GitHub Actions Workflows ({workflowRows.length})</h4>
              <Button version="v0" variant="outline" bg="primary" color="primary" border="primary" icon={fetchingWorkflows ? "Loading" : "Refresh"} text="Refresh Runs" disabled={fetchingWorkflows} onClick={() => triggerWorkflows({ owner, repo, per_page: 25, token: token || undefined, projectId: projectId || undefined })} />
            </div>
            <Table columns={COLUMNS.workflows} data={workflowRows} loading={isLoading && !details} totalItems={workflowRows.length} itemsPerPage={workflowRows.length || 10} page={1} showControls={false} minWidth="100%" itemName="workflow runs" />
          </Card>
          <div className="grid-cols-2 md-grid-cols-1 gap-12">
            <Card><Table title={`Pull Requests (${pulls.length})`} columns={COLUMNS.pulls} data={pulls} loading={isLoading && !details} totalItems={pulls.length} itemsPerPage={pulls.length || 10} page={1} showControls={false} minWidth="100%" itemName="pull requests" /></Card>
            <Card><Table title={`Issues (${issues.length})`} columns={COLUMNS.issues} data={issues} loading={isLoading && !details} totalItems={issues.length} itemsPerPage={issues.length || 10} page={1} showControls={false} minWidth="100%" itemName="issues" /></Card>
          </div>
        </>
      )}
    </div>
  );
});
RepoTelemetryView.displayName = "RepoTelemetryView";

const Github = ({
  activeTab = "overview",
  projects = [],
  selectedProjectId = "",
  selectedRepo: controlledRepo,
  onSelectRepo: controlledOnSelectRepo,
  overviewRes: propOverviewRes,
  isLoading: propLoading,
  error: propError,
}) => {
  const [internalRepo, setInternalRepo] = useState(null);
  const selectedRepo = controlledRepo !== undefined ? controlledRepo : internalRepo;
  const setSelectedRepo = useCallback(
    (repo) => (controlledOnSelectRepo ? controlledOnSelectRepo(repo) : setInternalRepo(repo)),
    [controlledOnSelectRepo],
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
    const specToken = readProjectSpec(activeProject, /^github_token$/i, /token/i);
    if (specToken) return specToken;
    try {
      return localStorage.getItem("github_active_project_token") || "";
    } catch {
      return "";
    }
  }, [activeProject]);
  const resolvedOwner = useMemo(() => {
    const specOwner = readProjectSpec(activeProject, /^github_owner$/i);
    if (specOwner) return specOwner;
    try {
      return localStorage.getItem("github_active_project_owner") || "";
    } catch {
      return "";
    }
  }, [activeProject]);
  const resolvedRepoName = useMemo(() => {
    const specRepo = readProjectSpec(activeProject, /^github_repo$/i);
    if (specRepo) return specRepo;
    try {
      return localStorage.getItem("github_active_project_repo") || "";
    } catch {
      return "";
    }
  }, [activeProject]);

  const fallbackQuery = useGetGithubOverviewQuery(
    { token: resolvedToken || undefined, owner: resolvedOwner || undefined, repo: resolvedRepoName || undefined, projectId: resolvedProjectId || undefined },
    { skip: propOverviewRes !== undefined },
  );

  const overviewRes = propOverviewRes !== undefined ? propOverviewRes : fallbackQuery.data;
  const isLoading = propLoading !== undefined ? propLoading : fallbackQuery.isLoading;
  const error = propError !== undefined ? propError : fallbackQuery.error;

  const overview = useMemo(() => overviewRes?.data || {}, [overviewRes]);
  const summary = useMemo(() => overview?.summary || {}, [overview]);
  const repos = useMemo(() => (Array.isArray(overview?.repos) ? overview.repos : []), [overview]);
  const pulls = useMemo(() => (Array.isArray(overview?.pulls) ? overview.pulls : []), [overview]);
  const issues = useMemo(() => (Array.isArray(overview?.issues) ? overview.issues : []), [overview]);
  const workflows = useMemo(() => (Array.isArray(overview?.workflows) ? overview.workflows : []), [overview]);

  const inspectRepo = useCallback(
    (repoObj) => {
      const parsed = readRepoOwnerAndName(repoObj, overview?.owner || resolvedOwner);
      if (parsed.owner && parsed.repo) setSelectedRepo(parsed);
    },
    [overview?.owner, resolvedOwner, setSelectedRepo],
  );

  const kpis = useMemo(
    () => [
      { label: "Repositories", value: summary.reposCount ?? repos.length, note: `${summary.publicReposCount ?? 0} public • Owner: ${overview?.owner || resolvedOwner || "Account"}`, theme: "info" },
      { label: "Pull Requests", value: summary.pullsCount ?? pulls.length, note: `${summary.openPullsCount ?? 0} open PRs`, theme: (summary.openPullsCount ?? 0) > 0 ? "warning" : "success" },
      { label: "Issues", value: summary.issuesCount ?? issues.length, note: `${summary.openIssuesCount ?? 0} open issues`, theme: (summary.openIssuesCount ?? 0) > 0 ? "warning" : "success" },
      { label: "Workflow Runs", value: summary.workflowsCount ?? workflows.length, note: workflows[0]?.conclusion ? `Latest: ${workflows[0].conclusion}` : "GitHub Actions CI/CD", theme: statusTheme(workflows[0]?.conclusion || workflows[0]?.status || "info") },
    ],
    [summary, repos.length, pulls.length, issues.length, workflows, overview?.owner, resolvedOwner],
  );

  const repoRows = useMemo(
    () => repos.map((r, idx) => ({ id: r.id || r.full_name || `repo-${idx}`, ...r, full_name: r.full_name || r.name || "-", visibilityLabel: r.private ? "Private" : "Public", languageLabel: r.language || "-", pushedLabel: formatDate(r.pushed_at || r.updated_at) })),
    [repos],
  );
  const pullRows = useMemo(
    () => pulls.map((p, idx) => ({ id: p.id || `pr-${idx}`, number: `#${p.number ?? idx}`, title: p.title || "-", repository: p.repository || "-", authorLabel: p.user?.login || "-", state: p.merged_at ? "merged" : p.state || "open", updatedLabel: formatDate(p.updated_at || p.created_at) })),
    [pulls],
  );
  const issueRows = useMemo(
    () => issues.map((i, idx) => ({ id: i.id || `issue-${idx}`, number: `#${i.number ?? idx}`, title: i.title || "-", repository: i.repository || "-", authorLabel: i.user?.login || "-", state: i.state || "open", updatedLabel: formatDate(i.updated_at || i.created_at) })),
    [issues],
  );
  const workflowRows = useMemo(
    () => workflows.map((w, idx) => ({ id: w.id || `wf-${idx}`, name: w.name || w.display_title || "Workflow", repository: w.repository || "-", head_branch: w.head_branch || "-", event: w.event || "push", runState: w.conclusion || w.status || "queued", updatedLabel: formatDate(w.updated_at || w.created_at) })),
    [workflows],
  );

  const repoActions = useMemo(
    () => [{ icon: "Eye", bg: "light-primary", color: "primary", title: "Inspect Repository", onClick: (row) => inspectRepo(row) }],
    [inspectRepo],
  );

  const tabTableConfig = useMemo(() => {
    const map = {
      repos: { title: "Repositories", subtitle: "Click Eye to inspect commits, branches, PRs, and workflows", columns: COLUMNS.repos, rows: repoRows, actions: repoActions, itemName: "repositories" },
      pulls: { title: "Pull Requests", subtitle: "Open, merged, and closed pull requests", columns: COLUMNS.pulls, rows: pullRows, actions: undefined, itemName: "pull requests" },
      issues: { title: "Issues", subtitle: "Tracked repository issues", columns: COLUMNS.issues, rows: issueRows, actions: undefined, itemName: "issues" },
      workflows: { title: "Workflow Runs", subtitle: "GitHub Actions CI/CD runs", columns: COLUMNS.workflows, rows: workflowRows, actions: undefined, itemName: "workflow runs" },
    };
    return map[activeTab] || null;
  }, [activeTab, repoRows, pullRows, issueRows, workflowRows, repoActions]);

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

  if (selectedRepo) {
    return (
      <RepoTelemetryView
        selectedRepo={selectedRepo}
        token={resolvedToken}
        projectId={resolvedProjectId}
        repos={repos}
        onBack={() => setSelectedRepo(null)}
      />
    );
  }

  return (
    <div className="flex flex-column gap-12">
      {overviewErr ? (
        <ProjectWarningBanner title="Unable to connect to GitHub API" message={overviewErr} />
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
                <Table title="Repositories" subtitle="Click Eye to inspect repository telemetry" columns={COLUMNS.repos} data={repoRows.slice(0, 5)} totalItems={repoRows.length} itemsPerPage={5} page={1} showControls={false} minWidth="100%" actions={repoActions} itemName="repositories" />
              </Card>
              <Card>
                <Table title="GitHub Actions Workflows" subtitle="Latest CI/CD pipeline runs" columns={COLUMNS.workflows} data={workflowRows.slice(0, 5)} totalItems={workflowRows.length} itemsPerPage={5} page={1} showControls={false} minWidth="100%" itemName="workflow runs" />
              </Card>
              <Card>
                <Table title="Pull Requests" subtitle="Recent pull requests" columns={COLUMNS.pulls} data={pullRows.slice(0, 5)} totalItems={pullRows.length} itemsPerPage={5} page={1} showControls={false} minWidth="100%" itemName="pull requests" />
              </Card>
              <Card>
                <Table title="Issues" subtitle="Tracked repository issues" columns={COLUMNS.issues} data={issueRows.slice(0, 5)} totalItems={issueRows.length} itemsPerPage={5} page={1} showControls={false} minWidth="100%" itemName="issues" />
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
    </div>
  );
};

export default memo(Github);
