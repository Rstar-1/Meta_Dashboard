import { memo, useMemo } from "react";
import Badge from "../../../components/common/Badge";
import Button from "../../../components/common/Button";
import Icon from "../../../components/common/Icon";
import Skeleton from "../../../components/common/Skeleton";
import { TILE_THEMES } from "./helpers";

export const Card = memo(({ children, className = "", style, onClick }) => (
  <div
    onClick={onClick}
    className={`bg-white border-ec rounded-10 p-16 d-shadow ${className}`.trim()}
    style={{ boxSizing: "border-box", ...style }}
  >
    {children}
  </div>
));
Card.displayName = "Card";

export const StatSelect = memo(({ value, onChange, options = [], ariaLabel }) => (
  <select
    aria-label={ariaLabel}
    value={value || ""}
    onChange={(e) => onChange?.(e.target.value)}
    className="mini-select border-ec rounded-5 px-8 mini-text text-dark bg-white"
  >
    {options.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>
));
StatSelect.displayName = "StatSelect";

export const KpiGrid = memo(({ items = [] }) => (
  <div className="grid-cols-4 md-grid-cols-2 sm-grid-cols-1 gap-10">
    {items.map((kpi) => (
      <Card key={kpi.label} className="p-12">
        <div className="flex items-center justify-between gap-6">
          <span className="mini-text font-500 text-gray">{kpi.label}</span>
          <Badge size="sm" variant="status" theme={kpi.theme || "info"} text={String(kpi.badge ?? kpi.value ?? "-")} />
        </div>
        <h3 className="title-text font-700 text-dark mt-6 capitalize">{kpi.value ?? "-"}</h3>
        <p className="mini-text text-gray mt-4 line-clamp1">{kpi.note}</p>
      </Card>
    ))}
  </div>
));
KpiGrid.displayName = "KpiGrid";

export const EntityListCard = memo(({ title, subtitle, action, items = [], emptyText, onItemClick }) => (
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
          key={item.key || idx}
          onClick={onItemClick ? () => onItemClick(item) : undefined}
          className={`flex items-center justify-between gap-8 pb-8 bordb ${onItemClick ? "cursor-pointer" : ""}`}
        >
          <div className="flex items-center gap-10" style={{ minWidth: 0 }}>
            <div className={`rounded-5 icon-lg font-700 small-text ${TILE_THEMES[idx % TILE_THEMES.length]}`} style={{ flexShrink: 0 }}>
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
              {item.badgeText && (
                <Badge size="sm" variant="status" theme={item.badgeTheme} text={item.badgeText} />
              )}
            </div>
          </div>
        </div>
      ))}
      {items.length === 0 && <p className="mini-text text-gray text-center py-12">{emptyText}</p>}
    </div>
  </Card>
));
EntityListCard.displayName = "EntityListCard";

export const SubTabPills = memo(({ tabs = [], active, onChange }) => (
  <div className="flex flex-wrap items-center gap-6">
    {tabs.map((tab) => {
      const isActive = active === tab.key;
      return (
        <button
          key={tab.key}
          type="button"
          onClick={() => onChange?.(tab.key)}
          className={`px-10 py-6 rounded-5 mini-text font-500 cursor-pointer border-ec flex items-center gap-6 ${
            isActive ? "bg-primary text-white" : "bg-forth text-dark"
          }`}
        >
          {tab.icon && <Icon name={tab.icon} width="12" height="12" />}
          <span>{tab.label}</span>
          {tab.count !== undefined && (
            <span className={`px-6 py-2 rounded-20 mini-text ${isActive ? "bg-white text-primary" : "bg-white text-gray"}`}>
              {tab.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
));
SubTabPills.displayName = "SubTabPills";

export const ProjectWarningBanner = memo(({ title, message, onManageProjects }) => (
  <Card style={{ borderLeft: "4px solid var(--danger)" }}>
    <div className="flex flex-wrap items-center justify-between gap-10">
      <div>
        <p className="small-text font-600 text-danger">{title}</p>
        <p className="mini-text text-gray mt-4">{message}</p>
      </div>
      {onManageProjects && (
        <Button
          version="v2"
          bg="primary"
          color="white"
          icon="ExternalLink"
          text="Manage in Projects"
          onClick={onManageProjects}
        />
      )}
    </div>
  </Card>
));
ProjectWarningBanner.displayName = "ProjectWarningBanner";

export const PartialErrorsBanner = memo(({ errors = {} }) => {
  const entries = Object.entries(errors || {}).filter(([, msg]) => Boolean(msg));
  if (entries.length === 0) return null;
  return (
    <Card className="p-12 bg-forth" style={{ borderLeft: "4px solid var(--warning)" }}>
      <p className="mini-text font-600 text-warningtext mb-4">Partial API notices ({entries.length})</p>
      <div className="flex flex-column gap-4">
        {entries.slice(0, 4).map(([key, msg]) => (
          <p key={key} className="mini-text text-gray line-clamp1">
            <strong>{key}:</strong> {String(msg)}
          </p>
        ))}
      </div>
    </Card>
  );
});
PartialErrorsBanner.displayName = "PartialErrorsBanner";

export const BuilderProjectsTab = memo(({
  title,
  emptyLabel,
  projects = [],
  selectedProjectId = "",
  loading = false,
  onSelectProject,
  onManageProjects,
}) => {
  const activeProjects = useMemo(
    () => (Array.isArray(projects) ? projects.filter((p) => !p?.isDeleted) : []),
    [projects],
  );

  if (loading && activeProjects.length === 0) {
    return (
      <div className="grid-cols-3 md-grid-cols-2 sm-grid-cols-1 gap-12">
        {[1, 2, 3].map((idx) => <Skeleton key={idx} variant="card" />)}
      </div>
    );
  }

  if (activeProjects.length === 0) {
    return (
      <Card className="text-center py-24">
        <p className="small-text font-600 text-dark">No {emptyLabel} projects connected</p>
        <p className="mini-text text-gray mt-6">
          Create a workspace project with {title} credentials in Project Workspaces to unlock live telemetry.
        </p>
        {onManageProjects && (
          <div className="mt-14 flex justify-center">
            <Button
              version="v2"
              bg="primary"
              color="white"
              icon="Plus"
              text="Open Project Workspaces"
              onClick={onManageProjects}
            />
          </div>
        )}
      </Card>
    );
  }

  return (
    <div className="flex flex-column gap-12">
      <div className="grid-cols-3 md-grid-cols-2 sm-grid-cols-1 gap-12">
        {activeProjects.map((project) => {
          const id = project._id || project.id;
          const specs = (project.specifications || []).filter((s) => s?.name && s?.token);
          const isSelected = String(id) === String(selectedProjectId);
          return (
            <Card
              key={id}
              onClick={() => onSelectProject?.(project)}
              className="cursor-pointer flex flex-column justify-between gap-12"
              style={isSelected ? { borderColor: "var(--primary)", borderWidth: "1.5px" } : undefined}
            >
              <div>
                <div className="flex items-center justify-between gap-8">
                  <span className="mini-text font-600 text-gray">{project.projectId || "PRJ"}</span>
                  <Badge
                    size="sm"
                    variant="status"
                    theme={project.isActive === false ? "warning" : "success"}
                    text={isSelected ? "Connected" : project.isActive === false ? "Inactive" : "Active"}
                  />
                </div>
                <h4 className="mid-text font-600 text-dark mt-6 line-clamp1">{project.title}</h4>
                <p className="mini-text text-gray mt-4 line-clamp2">
                  {project.description || `Connected ${emptyLabel} workspace project`}
                </p>
              </div>
              <div className="flex items-center justify-between gap-8 pt-8 bordt">
                <div className="flex items-center gap-6 mini-text text-gray">
                  <Icon name="Lock" width="12" height="12" />
                  <span>{specs.length} Credential{specs.length === 1 ? "" : "s"}</span>
                </div>
                <Button
                  version="v0"
                  variant={isSelected ? "filled" : "outline"}
                  bg="primary"
                  color={isSelected ? "white" : "primary"}
                  border="primary"
                  icon="Zap"
                  text="View Analytics"
                  onClick={(e) => {
                    e?.stopPropagation?.();
                    onSelectProject?.(project);
                  }}
                />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
});
BuilderProjectsTab.displayName = "BuilderProjectsTab";
