import React, { Suspense, lazy } from "react";
import { useLocation } from "react-router-dom";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Skeleton from "../../components/common/Skeleton";
import MainLayout from "../../components/layout/sections/MainLayout";
import { useGetGithubOverviewQuery } from "../../api/endpoints/githubApi";
import { useGetHostingerOverviewQuery } from "../../api/endpoints/hostingerApi";
import { useGetProjectsQuery } from "../../api/endpoints/projectApi";
import { DEFAULT_PAGE } from "../../utils/sidebar";
import { formatProjectOptionLabel, readProjectSpec } from "./sections/helpers";

const GithubSection = lazy(() => import("./sections/Github"));
const HostingerSection = lazy(() => import("./sections/Hostinger"));
const ClaritySection = lazy(() => import("./sections/Clarity"));

const SUBSCRIPTION_FILTER_OPTIONS = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Expired", value: "expired" },
];

const readStoredProjectId = (key) => {
  try {
    return localStorage.getItem(`${key}_active_project_id`) || "";
  } catch {
    return "";
  }
};

const syncProjectStorage = (type, project) => {
  if (!project) return;
  const id = String(project._id || project.id || "");
  try {
    if (type === "hostinger") {
      const token = readProjectSpec(project, /^hostinger_token$/i, /token/i);
      localStorage.setItem("hostinger_active_project_id", id);
      if (token) localStorage.setItem("hostinger_active_project_token", token);
    } else if (type === "github") {
      const token = readProjectSpec(project, /^github_token$/i, /token/i);
      const owner = readProjectSpec(project, /^github_owner$/i);
      const repo = readProjectSpec(project, /^github_repo$/i);
      localStorage.setItem("github_active_project_id", id);
      localStorage.setItem("github_active_project_token", token || "");
      localStorage.setItem("github_active_project_owner", owner || "");
      localStorage.setItem("github_active_project_repo", repo || "");
    }
  } catch {
    /* ignore storage errors */
  }
};

const readStoredVal = (key, fb = "") => {
  try {
    return localStorage.getItem(key) || fb;
  } catch {
    return fb;
  }
};

const Builder = () => {
  const location = useLocation();

  const builderPage = React.useMemo(
    () => DEFAULT_PAGE.find((p) => p.path === "/management/builder") || {},
    [],
  );
  const sections = React.useMemo(() => builderPage.layout || [], [builderPage]);

  const routeTab = location.state?.tab ? String(location.state.tab).toLowerCase() : "";
  const routeProjectId = location.state?.projectId ? String(location.state.projectId) : "";

  const [selectedKey, setSelectedKey] = React.useState(() => {
    if (routeTab && sections.some((s) => s.name === routeTab)) return routeTab;
    return sections[0]?.name || "github";
  });

  const activeSection = React.useMemo(
    () => sections.find((s) => s.name === selectedKey) || sections[0] || {},
    [sections, selectedKey],
  );

  const [activeTab, setActiveTab] = React.useState(
    () => activeSection.tabs?.[0]?.name || "overview",
  );
  const [subFilter, setSubFilter] = React.useState("all");
  const [selectedDomain, setSelectedDomain] = React.useState("");
  const [selectedRepo, setSelectedRepo] = React.useState(null);

  const [selectedProjectIds, setSelectedProjectIds] = React.useState(() => ({
    github: routeTab === "github" && routeProjectId ? routeProjectId : readStoredProjectId("github"),
    hostinger: routeTab === "hostinger" && routeProjectId ? routeProjectId : readStoredProjectId("hostinger"),
    clarity: routeTab === "clarity" && routeProjectId ? routeProjectId : readStoredProjectId("clarity"),
  }));

  const [prevRouteKey, setPrevRouteKey] = React.useState(`${location.key}:${routeTab}:${routeProjectId}`);
  const nextRouteKey = `${location.key}:${routeTab}:${routeProjectId}`;
  if (nextRouteKey !== prevRouteKey) {
    setPrevRouteKey(nextRouteKey);
    if (routeTab && sections.some((s) => s.name === routeTab)) {
      setSelectedKey(routeTab);
      setActiveTab("overview");
      setSelectedDomain("");
      setSelectedRepo(null);
      if (routeProjectId) {
        setSelectedProjectIds((prev) => ({ ...prev, [routeTab]: routeProjectId }));
      }
    }
  }

  const { data: projectsRes, isLoading: projectsLoading } = useGetProjectsQuery({ limit: 100 });
  const allProjects = React.useMemo(() => {
    const list = projectsRes?.data || projectsRes?.projects || [];
    return Array.isArray(list) ? list.filter((p) => !p?.isDeleted) : [];
  }, [projectsRes]);

  const projectsBySection = React.useMemo(
    () => ({
      github: allProjects.filter((p) => (p?.type || "github") === "github"),
      hostinger: allProjects.filter((p) => p?.type === "hostinger"),
      clarity: allProjects.filter((p) => p?.type === "clarity"),
    }),
    [allProjects],
  );

  const sectionProjects = React.useMemo(
    () => projectsBySection[activeSection.name] || [],
    [projectsBySection, activeSection.name],
  );
  const activeProject = React.useMemo(
    () =>
      sectionProjects.find((p) => String(p._id || p.id) === String(selectedProjectIds[activeSection.name])) ||
      sectionProjects.find((p) => p.isActive !== false) ||
      sectionProjects[0] ||
      null,
    [sectionProjects, selectedProjectIds, activeSection.name],
  );
  const activeProjectId = activeProject
    ? String(activeProject._id || activeProject.id)
    : selectedProjectIds[activeSection.name] || "";

  const githubToken = activeSection.name === "github"
    ? readProjectSpec(activeProject, /^github_token$/i, /token/i) || readStoredVal("github_active_project_token")
    : "";
  const githubOwner = activeSection.name === "github"
    ? readProjectSpec(activeProject, /^github_owner$/i) || readStoredVal("github_active_project_owner")
    : "";
  const githubRepo = activeSection.name === "github"
    ? readProjectSpec(activeProject, /^github_repo$/i) || readStoredVal("github_active_project_repo")
    : "";
  const hostingerToken = activeSection.name === "hostinger"
    ? readProjectSpec(activeProject, /^hostinger_token$/i, /token/i) || readStoredVal("hostinger_active_project_token")
    : "";

  const githubQuery = useGetGithubOverviewQuery(
    {
      token: githubToken || undefined,
      owner: githubOwner || undefined,
      repo: githubRepo || undefined,
      projectId: activeProjectId || undefined,
    },
    { skip: activeSection.name !== "github" },
  );

  const hostingerQuery = useGetHostingerOverviewQuery(
    {
      token: hostingerToken || undefined,
      projectId: activeProjectId || undefined,
    },
    { skip: activeSection.name !== "hostinger" },
  );

  const activeQuery = activeSection.name === "github" ? githubQuery : activeSection.name === "hostinger" ? hostingerQuery : null;
  const overviewData = React.useMemo(() => activeQuery?.data?.data || {}, [activeQuery]);
  const summary = React.useMemo(() => overviewData?.summary || {}, [overviewData]);
  const isFetching = Boolean(activeQuery?.isFetching);
  const overviewErr = activeQuery?.error?.data?.message || (typeof activeQuery?.error?.data === "string" ? activeQuery.error.data : "");

  const sidebarItems = React.useMemo(
    () =>
      sections.map((s) => ({
        key: s.name,
        name: s.layoutSidebar || s.title || s.name,
        icon: s.icon || "Box",
        count: (projectsBySection[s.name] || []).length,
      })),
    [sections, projectsBySection],
  );

  const tabs = React.useMemo(() => {
    const countMap =
      activeSection.name === "github"
        ? {
          repos: summary.reposCount ?? overviewData?.repos?.length ?? 0,
          pulls: summary.pullsCount ?? overviewData?.pulls?.length ?? 0,
          issues: summary.issuesCount ?? overviewData?.issues?.length ?? 0,
          workflows: summary.workflowsCount ?? overviewData?.workflows?.length ?? 0,
        }
        : activeSection.name === "hostinger"
          ? {
            websites: summary.websitesCount ?? overviewData?.websites?.length ?? 0,
            domains: summary.domainsCount ?? overviewData?.domains?.length ?? 0,
            vps: summary.vpsCount ?? overviewData?.virtualMachines?.length ?? 0,
            subscriptions: summary.subscriptionsCount ?? overviewData?.subscriptions?.length ?? 0,
          }
          : {};
    return (activeSection.tabs || []).map((t) => ({
      name: t.title || t.name,
      value: t.name,
      icon: t.icon,
      count: countMap[t.name],
    }));
  }, [activeSection, summary, overviewData]);

  const handleSelectProjectId = React.useCallback(
    (nextId) => {
      const key = activeSection.name;
      const proj = sectionProjects.find((p) => String(p._id || p.id) === String(nextId));
      if (proj) syncProjectStorage(key, proj);
      setSelectedProjectIds((prev) => ({ ...prev, [key]: String(nextId || "") }));
      setSelectedDomain("");
      setSelectedRepo(null);
    },
    [activeSection.name, sectionProjects],
  );

  const filterFields = React.useMemo(() => {
    const list = [];
    if (sectionProjects.length > 0) {
      list.push({
        name: "project",
        type: "select",
        label: "Project",
        options: sectionProjects.map((p) => ({ value: String(p._id || p.id), label: formatProjectOptionLabel(p) })),
        value: activeProjectId,
        onChange: (val) => handleSelectProjectId(typeof val === "object" ? val?.value : val),
      });
    }
    if (activeSection.name === "hostinger" && !selectedDomain) {
      list.push({
        name: "subscriptionStatus",
        type: "select",
        label: "Subscription Status",
        options: SUBSCRIPTION_FILTER_OPTIONS,
        value: subFilter,
        onChange: (val) => setSubFilter(typeof val === "object" ? val?.value || "all" : val || "all"),
      });
    }
    if (activeSection.name === "hostinger" && selectedDomain && Array.isArray(overviewData?.websites) && overviewData.websites.length > 0) {
      list.push({
        name: "domain",
        type: "select",
        label: "Website Domain",
        options: overviewData.websites.map((w) => ({ value: w.domain, label: w.domain })),
        value: selectedDomain,
        onChange: (val) => setSelectedDomain(typeof val === "object" ? val?.value : val),
      });
    }
    if (activeSection.name === "github" && selectedRepo && Array.isArray(overviewData?.repos) && overviewData.repos.length > 0) {
      list.push({
        name: "repo",
        type: "select",
        label: "Repository",
        options: overviewData.repos
          .map((r) => {
            const full = r.full_name || (r.owner?.login && r.name ? `${r.owner.login}/${r.name}` : "");
            return full ? { value: full, label: full } : null;
          })
          .filter(Boolean),
        value: `${selectedRepo.owner}/${selectedRepo.repo}`,
        onChange: (val) => {
          const picked = typeof val === "object" ? val?.value : val;
          const [owner, repo] = String(picked || "").split("/");
          if (owner && repo) setSelectedRepo({ owner, repo, fullName: picked });
        },
      });
    }
    return list;
  }, [
    sectionProjects,
    activeProjectId,
    handleSelectProjectId,
    activeSection.name,
    selectedDomain,
    selectedRepo,
    overviewData,
    subFilter,
  ]);

  const handleClearFilters = React.useCallback(() => {
    setSubFilter("all");
    if (sectionProjects.length > 0) {
      const def = sectionProjects.find((p) => p.isActive !== false) || sectionProjects[0];
      if (def) handleSelectProjectId(String(def._id || def.id));
    }
  }, [sectionProjects, handleSelectProjectId]);

  const handleSidebarClick = React.useCallback(
    (item) => {
      const next = sections.find((s) => s.name === (item?.key || item?.name));
      setSelectedKey(next?.name || "");
      setActiveTab(next?.tabs?.[0]?.name || "overview");
      setSelectedDomain("");
      setSelectedRepo(null);
    },
    [sections],
  );

  const handleTabChange = React.useCallback((val) => {
    setActiveTab(val);
    setSelectedDomain("");
    setSelectedRepo(null);
  }, []);

  return (
    <MainLayout
      showSidebar
      sidebarTitle={builderPage.title}
      sidebarItems={sidebarItems}
      selectedSidebarItem={activeSection.name}
      onSidebarItemClick={handleSidebarClick}
      headerIcon={activeSection.icon || builderPage.icon}
      headerTitle={activeSection.title || builderPage.title}
      headerSub={activeSection.description || builderPage.description}
      entityName={activeSection.layoutSidebar || activeSection.title}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      showFilterBar={filterFields.length > 0}
      filterDescription={`Filter ${activeSection.title?.toLowerCase() || "builder"} data by project or status`}
      filterFields={filterFields}
      hasActiveFilters={subFilter !== "all"}
      onClearAllFilters={handleClearFilters}
      showTable={false}
      showModal={false}
      showAddButton={false}
      quickAction={
        activeQuery ? (
          <div className="flex items-center gap-8">
            <Badge
              size="sm"
              variant="status"
              theme={overviewErr ? "danger" : "success"}
              text={isFetching ? "Syncing..." : overviewErr ? "Disconnected" : activeProject?.title || overviewData?.owner || "Live API"}
            />
            <Button
              version="icon"
              variant="outline"
              bg="primary"
              color="primary"
              border="primary"
              icon={isFetching ? "Loading" : "Refresh"}
              title="Refresh"
              onClick={() => activeQuery.refetch()}
              disabled={isFetching}
            />
          </div>
        ) : null
      }
    >
      <Suspense
        fallback={
          <div className="grid-cols-2 md-grid-cols-1 gap-12">
            <Skeleton variant="card" />
            <Skeleton variant="card" />
          </div>
        }
      >
        {activeSection.name === "github" && (
          <GithubSection
            activeTab={activeTab}
            onTabChange={handleTabChange}
            projects={projectsBySection.github}
            selectedProjectId={activeProjectId}
            selectedRepo={selectedRepo}
            onSelectRepo={setSelectedRepo}
            overviewRes={githubQuery.data}
            isLoading={githubQuery.isLoading || projectsLoading}
            error={githubQuery.error}
          />
        )}
        {activeSection.name === "hostinger" && (
          <HostingerSection
            activeTab={activeTab}
            projects={projectsBySection.hostinger}
            selectedProjectId={activeProjectId}
            subFilter={subFilter}
            selectedDomain={selectedDomain}
            onSelectDomain={setSelectedDomain}
            overviewRes={hostingerQuery.data}
            isLoading={hostingerQuery.isLoading || projectsLoading}
            isFetching={hostingerQuery.isFetching}
            error={hostingerQuery.error}
            refetch={hostingerQuery.refetch}
          />
        )}
        {activeSection.name === "clarity" && (
          <ClaritySection
            projects={projectsBySection.clarity}
            selectedProjectId={activeProjectId}
            loading={projectsLoading}
          />
        )}
      </Suspense>
    </MainLayout>
  );
};

export default React.memo(Builder);
