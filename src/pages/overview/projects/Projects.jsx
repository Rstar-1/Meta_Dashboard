import React from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../../../components/layout/sections/MainLayout";
import Icon from "../../../components/common/Icon";
import { TABS } from "../../../utils/apiData";
import { showToast } from "../../../utils";
import { useProjects } from "../../../feature/projectSlice";

const SECRET_KEY_RE = /(token|secret|key|pass|auth)/i;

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

const Projects = () => {
  const navigate = useNavigate();
  const { projects, total, loading, error, getProjects, addProject, editProject, removeProject, bulkRemoveProjects } =
    useProjects();

  const transformPayload = React.useCallback((_formData, { basePayload }) => {
    const specifications = [];
    for (const row of Array.isArray(basePayload.specifications) ? basePayload.specifications : []) {
      const name = String(row?.name || "").trim();
      const token = cleanTokenValue(name, row?.token);
      if (!name && !token) continue;
      if (!name || !token) {
        throw new Error("Each specification requires both a variable name and token/value");
      }
      specifications.push({ name, token });
    }

    const title = String(basePayload.title || "").trim();
    if (!title) throw new Error("Project title is required");

    return {
      title,
      description: String(basePayload.description || "").trim(),
      type: basePayload.type || "github",
      specifications,
      isActive: basePayload.isActive !== undefined ? Boolean(basePayload.isActive) : true,
    };
  }, []);

  const handleCardClick = React.useCallback(
    (item, openEdit) => {
      if (item.isDeleted) {
        return showToast("Restore project from trash before opening", "info");
      }
      if (item.type === "hostinger") {
        const token = getSpecValue(item, /hostinger_token/i, /token/i);
        if (!token) {
          showToast("Add HOSTINGER_TOKEN in specifications to connect", "info");
          return openEdit?.(item);
        }
        syncHostingerStorage(item, token);
        return navigate("/hostinger", {
          state: { fromProjects: true, projectId: item.id || item._id, project: item },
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
        return navigate("/github", {
          state: { fromProjects: true, projectId: item.id || item._id, project: item },
        });
      }
      openEdit?.(item);
    },
    [navigate],
  );

  const renderCardBody = React.useCallback((item) => {
    const specs = (item.specifications || []).filter((s) => s?.name && s?.token);
    return (
      <div className="bg-forth rounded-5 p-10 mt-12">
        <div className="flex items-center justify-between gap-8">
          <span className="mini-text text-gray flex items-center gap-6">
            <Icon name="Lock" width="12" height="12" />
            <span>{specs.length ? `${specs.length} Credential${specs.length > 1 ? "s" : ""}` : "No credentials set"}</span>
          </span>
          <span
            className="px-10 py-4 rounded-20 mini-text font-600"
            style={{
              backgroundColor: specs.length ? "#dcfce7" : "#fef3c7",
              color: specs.length ? "#15803d" : "#b45309",
              lineHeight: 1.2,
            }}
          >
            {specs.length ? "Token Ready" : "Add Token"}
          </span>
        </div>

        {specs.length > 0 && (
          <div className="flex flex-column gap-4 mt-8 pt-8 bordt">
            {specs.slice(0, 3).map((spec, idx) => (
              <div key={spec._id || `${spec.name}-${idx}`} className="flex items-center justify-between gap-8 mini-text">
                <code className="text-gray line-clamp1">{spec.name}</code>
                <code className="text-dark font-500">{formatSpecValue(spec.name, spec.token)}</code>
              </div>
            ))}
            {specs.length > 3 && <span className="mini-text text-primary">+{specs.length - 3} more variables</span>}
          </div>
        )}
      </div>
    );
  }, []);

  return (
    <MainLayout
      entityName="Project"
      itemName="projects"
      headerTitle="Project Workspaces"
      headerSub="Manage GitHub, Hostinger, and Social Media integration credentials & project workspaces"
      headerIcon="Builder"
      tabs={TABS.projects}
      data={projects}
      total={total}
      loading={loading}
      showTable={false}
      showCards={true}
      cardError={error || ""}
      renderCardBody={renderCardBody}
      onCardClick={handleCardClick}
      onFetch={getProjects}
      onAdd={addProject}
      onEdit={editProject}
      onDelete={removeProject}
      onBulkDelete={bulkRemoveProjects}
      transformPayload={transformPayload}
    />
  );
};

export default React.memo(Projects);
