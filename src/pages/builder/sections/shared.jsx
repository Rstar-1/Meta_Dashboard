import { memo } from "react";
import Badge from "../../../components/common/Badge";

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

export const ProjectWarningBanner = memo(({ title, message }) => (
  <Card style={{ borderLeft: "4px solid var(--danger)" }}>
    <p className="small-text font-600 text-danger">{title}</p>
    <p className="mini-text text-gray mt-4">{message}</p>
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
