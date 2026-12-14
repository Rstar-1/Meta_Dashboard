import { memo, useMemo } from "react";
import { useGetProjectsQuery } from "../../../api/endpoints/projectApi";
import { Card, KpiGrid, ProjectWarningBanner } from "./shared";

const Clarity = ({ projects: propProjects, selectedProjectId, onManageProjects }) => {
  const { data: projectsRes } = useGetProjectsQuery(
    { limit: 100 },
    { skip: Array.isArray(propProjects) },
  );

  const clarityProjects = useMemo(() => {
    const raw = Array.isArray(propProjects)
      ? propProjects
      : Array.isArray(projectsRes?.data)
        ? projectsRes.data
        : Array.isArray(projectsRes?.projects)
          ? projectsRes.projects
          : [];
    return raw.filter((p) => !p?.isDeleted && p?.type === "clarity");
  }, [propProjects, projectsRes]);

  const activeProject = useMemo(
    () =>
      clarityProjects.find((p) => String(p._id || p.id) === String(selectedProjectId)) ||
      clarityProjects[0] ||
      null,
    [clarityProjects, selectedProjectId],
  );

  const kpis = useMemo(
    () => [
      { label: "Configured Projects", value: clarityProjects.length, note: "Active Clarity workspaces", theme: "info" },
      { label: "Active Workspace", value: activeProject?.title || "None", note: activeProject?.projectId || "Select a project", theme: activeProject ? "success" : "warning" },
      { label: "Heatmap & Sessions", value: "Ready", note: "Connect Clarity Project ID", theme: "info" },
      { label: "API Integration", value: "Standby", note: "No live Clarity endpoint configured", theme: "warning" },
    ],
    [clarityProjects.length, activeProject],
  );

  return (
    <div className="flex flex-column gap-12">
      <KpiGrid items={kpis} />
      {clarityProjects.length === 0 ? (
        <ProjectWarningBanner
          title="Microsoft Clarity telemetry not connected"
          message="Add Clarity credentials in Project Workspaces or connect the Clarity backend integration to inspect heatmaps and session analytics."
          onManageProjects={onManageProjects}
        />
      ) : (
        <Card>
          <h4 className="small-text font-600 text-dark">Clarity Workspace: {activeProject?.title}</h4>
          <p className="mini-text text-gray mt-4">
            {activeProject?.description || "Workspace credentials stored cleanly in Project Workspaces."}
          </p>
        </Card>
      )}
    </div>
  );
};

export default memo(Clarity);
