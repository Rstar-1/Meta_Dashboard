import { memo, useMemo } from "react";
import Table from "../../../components/common/Table";
import { Card, KpiGrid, ProjectWarningBanner } from "./shared";

const COLUMNS = [
  { header: "Workspace ID", accessor: "projectId", ui: "code" },
  { header: "Project", accessor: "title", style: { fontWeight: 600 } },
  { header: "Description", accessor: "description" },
  { header: "Status", accessor: "isActive", ui: "status" },
];

const Clarity = ({ projects = [], selectedProjectId = "", loading = false }) => {
  const clarityProjects = useMemo(
    () => (Array.isArray(projects) ? projects.filter((p) => !p?.isDeleted && p?.type === "clarity") : []),
    [projects],
  );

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
      { label: "Active Workspace", value: activeProject?.title || "None", note: activeProject?.projectId || "Select in Filters", theme: activeProject ? "success" : "warning" },
      { label: "Heatmap & Sessions", value: "Ready", note: "Clarity Project ID telemetry", theme: "info" },
      { label: "API Integration", value: "Standby", note: "Awaiting live endpoint", theme: "warning" },
    ],
    [clarityProjects.length, activeProject],
  );

  return (
    <div className="flex flex-column gap-12">
      <KpiGrid items={kpis} />
      {clarityProjects.length === 0 ? (
        <ProjectWarningBanner
          title="Microsoft Clarity telemetry not connected"
          message="Add Clarity credentials in Project Workspaces to inspect heatmaps and session analytics."
        />
      ) : (
        <Card>
          <Table
            title="Clarity Workspaces"
            subtitle="Configured Microsoft Clarity projects"
            columns={COLUMNS}
            data={clarityProjects.map((p, idx) => ({ id: p.id || p._id || idx, ...p }))}
            loading={loading}
            totalItems={clarityProjects.length}
            itemsPerPage={10}
            page={1}
            showControls={false}
            minWidth="100%"
            itemName="workspaces"
          />
        </Card>
      )}
    </div>
  );
};

export default memo(Clarity);
