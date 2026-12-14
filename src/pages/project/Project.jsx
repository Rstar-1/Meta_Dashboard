import React from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../../components/layout/sections/MainLayout";
import Accordion from "../../components/common/Accordion";
import Badge from "../../components/common/Badge";
import Icon from "../../components/common/Icon";
import { DEFAULT_PAGE } from "../../utils/sidebar";
import { getProjectFormFields, showToast, useCurrentUser } from "../../utils";
import { useProjects } from "../../feature/projectSlice";

const SECRET_KEY_RE = /(token|secret|key|pass|auth)/i;
const PROJECT_PAGE_PATH = "/management/projects";

const cleanTokenValue = (name = "", val = "") => {
  const raw = String(val || "").trim();
  const key = String(name || "").trim();
  if (key && raw.toUpperCase().startsWith(`${key.toUpperCase()}=`)) {
    return raw.slice(key.length + 1).trim();
  }
  return raw.replace(/^(?:HOSTINGER_TOKEN|GITHUB_TOKEN|ACCESS_TOKEN|TOKEN)=/i, "").trim();
};

const formatSpecValue = (name = "", token = "") => {
  const val = String(token || "");
  if (!val) return "Not set";
  if (!SECRET_KEY_RE.test(name)) return val;
  return val.length > 10 ? `${val.slice(0, 4)}••••${val.slice(-4)}` : "••••";
};

const getSpecValue = (project, pattern, fallbackPattern) => {
  const specs = Array.isArray(project?.specifications) ? project.specifications : [];
  const match =
    specs.find((s) => pattern.test(s?.name || "")) ||
    (fallbackPattern ? specs.find((s) => fallbackPattern.test(s?.name || "")) : null);
  return cleanTokenValue(match?.name, match?.token || "");
};

const syncHostingerStorage = (project, token) => {
  try {
    const id = project.id || project._id;
    localStorage.setItem("hostinger_active_project_id", id);
    if (token) {
      localStorage.setItem("hostinger_active_project_token", token);
      localStorage.setItem("hostinger_projects_v1", JSON.stringify([{ id, title: project.title, hostingerToken: token, token }]));
    }
  } catch {
    /* ignore storage errors */
  }
};

const syncGithubStorage = (project, token, owner, repo) => {
  try {
    localStorage.setItem("github_active_project_id", project.id || project._id);
    localStorage.setItem("github_active_project_token", token || "");
    localStorage.setItem("github_active_project_owner", owner || "");
    localStorage.setItem("github_active_project_repo", repo || "");
  } catch {
    /* ignore storage errors */
  }
};

const Project = () => {
  const navigate = useNavigate();
  const { user, role, isAdmin } = useCurrentUser();
  const userRole = user || role;
  const pageConfig = React.useMemo(() => DEFAULT_PAGE.find((p) => p.path === PROJECT_PAGE_PATH) || {}, []);
  const rawTabs = React.useMemo(
    () => (pageConfig.layout?.[0]?.layoutTabs || []).filter((t) => !t?.adminOnly || isAdmin),
    [pageConfig, isAdmin],
  );
  const [activeTab, setActiveTab] = React.useState(() => rawTabs[0]?.name || "github");
  const { projects, loading, getProjects, addProject, editProject, removeProject, bulkRemoveProjects } = useProjects();

  const fetchAll = React.useCallback(
    () => getProjects({ page: 1, limit: 200, isDeleted: activeTab === "trash" }).catch(() => {}),
    [getProjects, activeTab],
  );

  React.useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const tabCounts = React.useMemo(() => {
    const list = Array.isArray(projects) ? projects : [];
    const counts = { trash: list.filter((p) => p?.isDeleted).length };
    rawTabs.forEach((t) => {
      if (t.name !== "trash") {
        counts[t.name] = list.filter((p) => !p?.isDeleted && (p?.type || "github") === t.name).length;
      }
    });
    return counts;
  }, [projects, rawTabs]);

  const tabs = React.useMemo(
    () => rawTabs.map((t) => ({ ...t, name: t.title || t.name, value: t.name, count: tabCounts[t.name] ?? 0 })),
    [rawTabs, tabCounts],
  );

  const visibleProjects = React.useMemo(
    () =>
      (Array.isArray(projects) ? projects : []).filter((item) =>
        activeTab === "trash"
          ? Boolean(item?.isDeleted)
          : !item?.isDeleted && (item?.type || "github") === activeTab,
      ),
    [projects, activeTab],
  );

  const transformPayload = React.useCallback((formData) => {
    const specifications = [];
    for (const row of Array.isArray(formData?.specifications) ? formData.specifications : []) {
      const name = String(row?.name || "").trim();
      const token = cleanTokenValue(name, row?.token);
      if (!name && !token) continue;
      if (!name && token) throw new Error("Specification variable name is required when a token/value is entered");
      if (!token) continue;
      specifications.push({ name, token });
    }
    const title = String(formData?.title || "").trim();
    if (!title) throw new Error("Project title is required");

    return {
      title,
      description: String(formData?.description || "").trim(),
      type: formData?.type || (activeTab !== "trash" ? activeTab : "github"),
      specifications,
      isActive: formData?.isActive !== undefined ? Boolean(formData.isActive) : true,
    };
  }, [activeTab]);

  const formFields = React.useCallback(
    ({ editingItem }) => getProjectFormFields({ editingProject: editingItem, activeTab, userRole }),
    [activeTab, userRole],
  );

  const onSubmitForm = React.useCallback(
    async (fd, editingItem) => {
      const id = editingItem?._id || editingItem?.id;
      try {
        const payload = transformPayload(fd);
        await (id ? editProject(id, payload) : addProject(payload));
        showToast(`Project ${id ? "updated" : "created"} successfully!`, "success");
      } catch (err) {
        showToast(err?.message || "Failed to save project", "error");
      }
    },
    [transformPayload, editProject, addProject],
  );

  const onDelete = React.useCallback(
    async (row) => {
      const id = row?._id || row?.id;
      if (!id) return;
      try {
        await removeProject(id, Boolean(row?.isDeleted || activeTab === "trash"));
        showToast(row?.isDeleted ? "Project removed permanently!" : "Project moved to trash!", "success");
      } catch (err) {
        showToast(err?.message || "Failed to delete project", "error");
      }
    },
    [removeProject, activeTab],
  );

  const onBulkDelete = React.useCallback(
    async (ids, isTrash) => {
      try {
        await bulkRemoveProjects({ ids, permanent: Boolean(isTrash) });
        showToast(`${ids.length} project(s) ${isTrash ? "removed permanently" : "moved to trash"}!`, "success");
      } catch (err) {
        showToast(err?.message || "Failed to delete projects", "error");
      }
    },
    [bulkRemoveProjects],
  );

  const handleCardClick = React.useCallback(
    (item, openEdit) => {
      if (item.isDeleted) return showToast("Restore project from trash before opening", "info");
      if (item.type === "hostinger") {
        const token = getSpecValue(item, /hostinger_token/i, /token/i);
        if (!token) {
          showToast("Add HOSTINGER_TOKEN in specifications to connect", "info");
          return openEdit?.(item);
        }
        syncHostingerStorage(item, token);
        return navigate("/management/builder", {
          state: { fromProjects: true, tab: "hostinger", projectId: item.id || item._id, project: item },
        });
      }
      if (item.type === "github") {
        const token = getSpecValue(item, /github_token/i, /token/i);
        const owner = getSpecValue(item, /github_owner/i);
        const repo = getSpecValue(item, /github_repo/i);
        if (!token && !owner) {
          showToast("Add GITHUB_TOKEN or GITHUB_OWNER in specifications to connect", "info");
          return openEdit?.(item);
        }
        syncGithubStorage(item, token, owner, repo);
        return navigate("/management/builder", {
          state: { fromProjects: true, tab: "github", projectId: item.id || item._id, project: item },
        });
      }
      if (item.type === "socialmedia") {
        const hasCreds = (item.specifications || []).some((s) => s?.name && s?.token);
        if (!hasCreds) {
          showToast("Add YouTube / Meta / Instagram credentials in specifications to connect", "info");
          return openEdit?.(item);
        }
        return navigate("/management/manager", {
          state: { fromProjects: true, tab: "socialmedia", projectId: item.id || item._id, project: item },
        });
      }
      openEdit?.(item);
    },
    [navigate],
  );

  const renderCardBody = React.useCallback((item) => {
    const specs = (item.specifications || []).filter((s) => s?.name && s?.token);
    const hasSpecs = specs.length > 0;
    const accordionItems = [
      {
        id: `specs-${item._id || item.id || "item"}`,
        title: (
          <div className="flex items-center justify-between gap-8 w-full">
            <div className="flex items-center gap-6">
              <Icon name="Lock" width="12" height="12" />
              <p className="mini-text text-gray">
                {hasSpecs ? `${specs.length} Credential${specs.length > 1 ? "s" : ""}` : "No credentials set"}
              </p>
            </div>
            <Badge
              size="sm"
              theme={hasSpecs ? "success" : "warning"}
              text={hasSpecs ? "Token Ready" : "Add Token"}
            />
          </div>
        ),
        content: hasSpecs ? (
          <div className="grid-cols-1 gap-4">
            {specs.map((spec, idx) => (
              <div key={spec._id || `${spec.name}-${idx}`} className="flex items-center justify-between gap-8 mini-text">
                <p className="text-gray mini-text line-clamp1">{spec.name}</p>
                <p className="text-dark mini-text font-500">{formatSpecValue(spec.name, spec.token)}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mini-text text-gray">Click Edit to add credentials and API tokens.</p>
        ),
      },
    ];

    return (
      <div className="bg-forth rounded-5 px-10 py-4 mt-12" onClick={(e) => e.stopPropagation()}>
        <Accordion version="v2" compact items={accordionItems} />
      </div>
    );
  }, []);

  return (
    <MainLayout
      pagePath={PROJECT_PAGE_PATH}
      pageConfig={pageConfig}
      entityName="Project"
      itemName="projects"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      data={visibleProjects}
      loading={loading}
      showTable={false}
      showCards={true}
      modalsize="sm"
      renderCardBody={renderCardBody}
      onCardClick={handleCardClick}
      formFields={formFields}
      onSubmitForm={onSubmitForm}
      onDelete={onDelete}
      onBulkDelete={onBulkDelete}
    />
  );
};

export default React.memo(Project);
