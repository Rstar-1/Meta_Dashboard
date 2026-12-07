import React from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../../../components/layout/sections/MainLayout";
import Accordion from "../../../components/common/Accordion";
import Badge from "../../../components/common/Badge";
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
      if (!name && token) {
        throw new Error("Specification variable name is required when a token/value is entered");
      }
      if (!token) continue;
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
      if (item.type === "socialmedia") {
        const hasCreds = (item.specifications || []).some((s) => s?.name && s?.token);
        if (!hasCreds) {
          showToast("Add YouTube / Meta / Instagram credentials in specifications to connect", "info");
          return openEdit?.(item);
        }
        return navigate("/social-media", {
          state: { fromProjects: true, projectId: item.id || item._id, project: item },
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
