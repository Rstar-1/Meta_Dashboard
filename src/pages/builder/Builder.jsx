import React, { Suspense, lazy } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Button from "../../components/common/Button";
import Skeleton from "../../components/common/Skeleton";
import MainLayout from "../../components/layout/sections/MainLayout";
import { useGetProjectsQuery } from "../../api/endpoints/projectApi";
import { DEFAULT_PAGE } from "../../utils/sidebar";
import { BuilderProjectsTab } from "./sections/shared";
import { readProjectSpec } from "./sections/helpers";

const GithubSection = lazy(() => import("./sections/Github"));
const HostingerSection = lazy(() => import("./sections/Hostinger"));
const ClaritySection = lazy(() => import("./sections/Clarity"));

const SECTION_ICONS = {
  github: "GitHub",
  hostinger: "Rocket",
  clarity: "Google Analytic",
};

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

const Builder = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const builderPage = React.useMemo(
    () => DEFAULT_PAGE.find((p) => p.path === "/management/builder") || {},
    [],
  );
  const sections = React.useMemo(() => builderPage.layout || [], [builderPage]);

  const routeTab = location.state?.tab ? String(location.state.tab).toLowerCase() : "";
  const routeProjectId = location.state?.projectId ? String(location.state.projectId) : "";
  const routeOpenAnalytics = Boolean(location.state?.fromProjects || routeProjectId);

  const [selectedKey, setSelectedKey] = React.useState(() => {
    if (routeTab && sections.some((s) => s.name === routeTab)) return routeTab;
    return sections[0]?.name || "github";
  });

  const activeSection = React.useMemo(
    () => sections.find((s) => s.name === selectedKey) || sections[0] || {},
    [sections, selectedKey],
  );

  const [activeTab, setActiveTab] = React.useState(() => {
    if (routeOpenAnalytics) return "Analytics";
    return activeSection.tabs?.[0]?.name || "Projects";
  });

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
      if (routeOpenAnalytics) setActiveTab("Analytics");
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
  const activeProjectId =
    selectedProjectIds[activeSection.name] ||
    String(sectionProjects.find((p) => p.isActive !== false)?._id || sectionProjects[0]?._id || sectionProjects[0]?.id || "");

  const sidebarItems = React.useMemo(
    () =>
      sections.map((s) => ({
        key: s.name,
        name: s.layoutSidebar || s.title || s.name,
        icon: SECTION_ICONS[s.name] || s.icon || "Box",
        count: (projectsBySection[s.name] || []).length,
      })),
    [sections, projectsBySection],
  );

  const tabs = React.useMemo(
    () =>
      (activeSection.tabs || []).map((t) => ({
        name: t.title || t.name,
        value: t.name,
        icon: t.icon,
        count: t.name === "Projects" ? sectionProjects.length : undefined,
      })),
    [activeSection, sectionProjects.length],
  );

  const handleSidebarClick = React.useCallback(
    (item) => {
      const next = sections.find((s) => s.name === (item?.key || item?.name));
      setSelectedKey(next?.name || "");
      setActiveTab(next?.tabs?.[0]?.name || "Projects");
    },
    [sections],
  );

  const handleTabChange = React.useCallback((val) => setActiveTab(val), []);

  const handleSelectSectionProject = React.useCallback(
    (projectOrId, openAnalytics = false) => {
      const key = activeSection.name;
      const isObj = typeof projectOrId === "object" && projectOrId !== null;
      const id = String(isObj ? projectOrId._id || projectOrId.id || "" : projectOrId || "");
      const projectObj = isObj
        ? projectOrId
        : sectionProjects.find((p) => String(p._id || p.id) === id);
      if (projectObj) syncProjectStorage(key, projectObj);
      setSelectedProjectIds((prev) => ({ ...prev, [key]: id }));
      if (openAnalytics) setActiveTab("Analytics");
    },
    [activeSection.name, sectionProjects],
  );

  const goToProjects = React.useCallback(() => navigate("/management/projects"), [navigate]);

  const isAnalyticsTab = String(activeTab || "").toLowerCase() === "analytics";

  return (
    <MainLayout
      showSidebar
      sidebarTitle={builderPage.title}
      sidebarItems={sidebarItems}
      selectedSidebarItem={activeSection.name}
      onSidebarItemClick={handleSidebarClick}
      headerIcon={SECTION_ICONS[activeSection.name] || activeSection.icon || builderPage.icon}
      headerTitle={activeSection.title || builderPage.title}
      headerSub={activeSection.description || builderPage.description}
      entityName={activeSection.layoutSidebar || activeSection.title}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      showFilterBar={false}
      showTable={false}
      showModal={false}
      showAddButton={false}
      quickAction={
        <Button
          version="v2"
          bg="primary"
          color="white"
          icon="Plus"
          text="Manage Projects"
          onClick={goToProjects}
        />
      }
    >
      {!isAnalyticsTab ? (
        <BuilderProjectsTab
          title={activeSection.layoutSidebar || activeSection.title || "Integration"}
          emptyLabel={activeSection.name || "builder"}
          projects={sectionProjects}
          selectedProjectId={activeProjectId}
          loading={projectsLoading}
          onSelectProject={(project) => handleSelectSectionProject(project, true)}
          onManageProjects={goToProjects}
        />
      ) : (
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
              projects={projectsBySection.github}
              selectedProjectId={activeProjectId}
              onSelectProject={(proj) => handleSelectSectionProject(proj, false)}
              onManageProjects={goToProjects}
            />
          )}
          {activeSection.name === "hostinger" && (
            <HostingerSection
              projects={projectsBySection.hostinger}
              selectedProjectId={activeProjectId}
              onSelectProject={(proj) => handleSelectSectionProject(proj, false)}
              onManageProjects={goToProjects}
            />
          )}
          {activeSection.name === "clarity" && (
            <ClaritySection
              projects={projectsBySection.clarity}
              selectedProjectId={activeProjectId}
              onManageProjects={goToProjects}
            />
          )}
        </Suspense>
      )}
    </MainLayout>
  );
};

export default React.memo(Builder);
