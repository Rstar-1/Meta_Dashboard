import { memo, useEffect, useMemo, useState } from "react";
import Badge from "../../../components/common/Badge";
import Button from "../../../components/common/Button";
import Table from "../../../components/common/Table";
import Fields from "../../../components/forms/Fields";
import { formatDate } from "../../../utils";
import {
  RANGE_OPTIONS,
  VIEW_MODES,
  formatCompactCount,
} from "./socialConfig";

const readFileListUrl = (files) => {
  const first = Array.isArray(files) ? files[0] : files?.[0];
  if (first instanceof File) return URL.createObjectURL(first);
  return "";
};

const isVideoMedia = (url = "", files) => {
  const first = Array.isArray(files) ? files[0] : files?.[0];
  if (first instanceof File && first.type?.startsWith("video/")) return true;
  return /\.(mp4|mov|webm|m4v)(\?|$)/i.test(String(url));
};

export const ViewModeButtons = memo(({ value, onChange }) => (
  <div className="inline-flex items-center gap-4 bg-forth p-4 rounded-10 border-ec">
    {VIEW_MODES.map((mode) => {
      const active = value === mode.key;
      return (
        <button
          key={mode.key}
          type="button"
          onClick={() => onChange?.(mode.key)}
          className={`px-12 py-6 rounded-5 mini-text border-0 cursor-pointer transition-all ${
            active ? "bg-primary text-white font-600" : "bg-transparent text-dark font-500"
          }`}
        >
          {mode.label}
        </button>
      );
    })}
  </div>
));
ViewModeButtons.displayName = "ViewModeButtons";

export const PostsView = memo(({
  platformLabel = "Social",
  posts = [],
  loading = false,
  search = "",
  onSearchChange,
  onEdit,
  onPublish,
  onDelete,
  canPublishDirect = false,
}) => {
  const [page, setPage] = useState(1);
  const perPage = 10;

  const rows = useMemo(
    () =>
      posts.map((post, idx) => ({
        id: post.id || post._id || `SOC-${idx + 1}`,
        ...post,
        createdBy: post.createdBy || null,
        isActive: post.isActive !== undefined ? Boolean(post.isActive) : true,
        isDeleted: Boolean(post.isDeleted),
        titleDisplay: post.title || String(post.caption || "").slice(0, 60) || "Untitled",
        contentTypeLabel: post.contentType || "post",
        statusLabel: String(post.status || "draft").replace(/_/g, " "),
        dateLabel: formatDate(post.scheduledAt || post.publishedAt || post.createdAt || post.date, "human") || "-",
      })),
    [posts],
  );

  const totalPages = Math.max(1, Math.ceil(rows.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(
    () => (rows.length > perPage ? rows.slice((safePage - 1) * perPage, safePage * perPage) : rows),
    [rows, safePage],
  );

  const columns = useMemo(
    () => [
      { header: "Post ID", accessor: "id", ui: "code" },
      { header: "Created By", accessor: "createdBy", ui: "profile", imageKey: "avatar", subKey: "mobile" },
      { header: "Title", accessor: "titleDisplay", style: { fontWeight: 500 } },
      { header: "Type", accessor: "contentTypeLabel", ui: "badge" },
      { header: "Publish State", accessor: "statusLabel", ui: "status" },
      { header: "Date", accessor: "dateLabel" },
      { header: "Status", accessor: "isActive", ui: "status", collapsed: true },
      { header: "Created Date", accessor: "createdAt", ui: "date", collapsed: true },
      { header: "Updated Date", accessor: "updatedAt", ui: "date", collapsed: true },
      { header: "Actions", accessor: "actions", ui: "actions", allowAllRoleActions: true },
    ],
    [],
  );

  const rowActions = useMemo(() => {
    const list = [];
    if (canPublishDirect && onPublish) {
      list.push({
        icon: "Send",
        bg: "light-success",
        color: "success",
        title: "Publish Post",
        onClick: (row) => onPublish(row),
      });
    }
    if (onEdit) {
      list.push({
        icon: "Edit",
        bg: "light-primary",
        color: "primary",
        title: "Edit Post",
        onClick: (row) => onEdit(row),
      });
    }
    if (onDelete) {
      list.push({
        icon: "Trash",
        bg: "light-danger",
        color: "danger",
        title: "Delete Post",
        onClick: (row) => onDelete(row),
      });
    }
    return list;
  }, [canPublishDirect, onPublish, onEdit, onDelete]);

  return (
    <div className="bg-white p-14 rounded-10">
      <Table
        title={`${platformLabel} List`}
        subtitle={`Manage ${platformLabel.toLowerCase()} posts and status updates`}
        columns={columns}
        data={paginatedRows}
        loading={loading}
        totalItems={rows.length}
        itemsPerPage={perPage}
        page={safePage}
        onPageChange={setPage}
        searchQuery={search}
        onSearchChange={(val) => {
          setPage(1);
          onSearchChange?.(typeof val === "string" ? val : val?.target?.value || "");
        }}
        searchPlaceholder="Search items..."
        showControls={true}
        collapsible={true}
        minWidth="100%"
        itemName="posts"
        actions={rowActions}
      />
    </div>
  );
});
PostsView.displayName = "PostsView";

export const CreatePostView = memo(({
  meta,
  draft,
  editingPost,
  accountName = "Barasingha",
  saving = false,
  aiLoading = false,
  onFieldChange,
  onCancelEdit,
  onGenerateAi,
  onSubmit,
}) => {
  const [objectUrl, setObjectUrl] = useState("");

  useEffect(() => {
    const nextUrl = readFileListUrl(draft.files);
    setObjectUrl(nextUrl);
    return () => {
      if (nextUrl) URL.revokeObjectURL(nextUrl);
    };
  }, [draft.files]);

  const previewUrl = objectUrl || draft.mediaUrl || "";
  const isVideo = useMemo(() => isVideoMedia(previewUrl, draft.files), [previewUrl, draft.files]);
  const isYoutube = meta.key === "youtube";
  const initialLetter = String(accountName || "B").trim().charAt(0).toUpperCase() || "B";

  return (
    <div className="flex flex-wrap items-start gap-12">
      <div
        className="bg-white border-ec rounded-10 p-16 flex flex-column gap-12"
        style={{ flex: "2 1 500px", minWidth: 0 }}
      >
        <div className="flex flex-wrap items-center justify-between gap-8">
          <div>
            <h3 className="mid-text font-600 text-dark">
              {editingPost ? `Edit ${meta.label} item` : meta.heading}
            </h3>
            {editingPost && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="bg-transparent border-0 p-0 mini-text text-primary cursor-pointer mt-2"
              >
                Cancel editing and start fresh
              </button>
            )}
          </div>
          {meta.supportsSocialApi && onGenerateAi && (
            <Button
              version="v0"
              variant="outline"
              bg="primary"
              color="primary"
              border="primary"
              icon={aiLoading ? "Loading" : "Sparkles"}
              text={aiLoading ? "Drafting..." : "AI Draft"}
              disabled={aiLoading}
              onClick={onGenerateAi}
            />
          )}
        </div>

        <Fields
          type="text"
          label={meta.titleLabel}
          placeholder={meta.titlePlaceholder}
          value={draft.title}
          onChange={(val) => onFieldChange("title", typeof val === "string" ? val : val?.target?.value || "")}
        />

        <div>
          <Fields
            type="textarea"
            label={meta.bodyLabel}
            placeholder={meta.bodyPlaceholder}
            rows={4}
            value={draft.caption}
            onChange={(val) => onFieldChange("caption", typeof val === "string" ? val : val?.target?.value || "")}
          />
          <p className="mini-text text-gray text-right mt-4">{(draft.caption || "").length} characters</p>
        </div>

        <div className="flex flex-column gap-8">
          <Fields
            type="dragfile"
            label={meta.mediaLabel}
            accept={isYoutube ? "video/*" : "image/*,video/*"}
            multiple={meta.key === "instagram" && draft.contentType === "carousel"}
            value={draft.files}
            onChange={(files) => onFieldChange("files", files)}
          />
          <Fields
            type="url"
            label="Or Media URL"
            placeholder={meta.mediaPlaceholder}
            value={draft.mediaUrl}
            onChange={(val) => onFieldChange("mediaUrl", typeof val === "string" ? val : val?.target?.value || "")}
          />
        </div>

        <div className="grid-cols-3 md-grid-cols-1 gap-12">
          {isYoutube ? (
            <Fields
              type="select"
              label="Visibility"
              options={meta.visibilityOptions}
              value={draft.privacyStatus}
              onChange={(val) => onFieldChange("privacyStatus", typeof val === "object" ? val?.value : val)}
            />
          ) : (
            <Fields
              type="select"
              label="Content type"
              options={meta.contentTypeOptions}
              value={draft.contentType}
              onChange={(val) => onFieldChange("contentType", typeof val === "object" ? val?.value : val)}
            />
          )}
          <Fields
            type="datepicker"
            label="Schedule Date (optional)"
            value={draft.scheduledDate}
            onChange={(val) => onFieldChange("scheduledDate", typeof val === "string" ? val : val?.target?.value || "")}
          />
          <Fields
            type="timepicker"
            label="Timepicker (optional)"
            placeholder="10:30 AM"
            value={draft.scheduledTime}
            onChange={(val) => onFieldChange("scheduledTime", typeof val === "string" ? val : val?.target?.value || "")}
          />
        </div>

        <Fields
          type="switch"
          label="Published Status (Active)"
          value={draft.isActive !== false}
          onChange={(val) => onFieldChange("isActive", Boolean(val))}
        />

        <div className="flex flex-wrap items-center justify-end gap-8 pt-6 bordt">
          <Button
            version="v0"
            variant="outline"
            bg="primary"
            color="primary"
            border="primary"
            text="Save draft"
            disabled={saving}
            onClick={() => onSubmit("draft")}
          />
          <Button
            version="v2"
            bg="primary"
            color="white"
            text={saving ? "Saving..." : draft.scheduledDate ? "Schedule post" : meta.submitLabel}
            disabled={saving}
            onClick={() => onSubmit("publish")}
          />
        </div>
      </div>

      <div
        className="bg-white border-ec rounded-10 p-16 flex flex-column gap-12"
        style={{ flex: "1 1 280px", minWidth: 260 }}
      >
        <h4 className="small-text font-600 text-dark">{meta.previewHeading}</h4>

        <div className="flex items-center gap-8">
          <div
            className="rounded-full flex items-center justify-center bg-primary text-white font-700 mini-text"
            style={{ width: 28, height: 28, flexShrink: 0 }}
          >
            {initialLetter}
          </div>
          <span className="small-text font-600 text-dark">{accountName}</span>
        </div>

        <div
          className="rounded-5 bg-forth border-ec flex items-center justify-center overflow-hidden"
          style={{ height: 180 }}
        >
          {previewUrl ? (
            isVideo ? (
              <video src={previewUrl} controls style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <img src={previewUrl} alt="Post preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            )
          ) : (
            <span className="mini-text text-gray">Your media will show here</span>
          )}
        </div>

        <div>
          <p className="small-text font-600 text-dark line-clamp2">
            {draft.title?.trim() || meta.titlePlaceholder}
          </p>
          <p className="mini-text text-gray mt-4" style={{ whiteSpace: "pre-line", wordBreak: "break-word" }}>
            {draft.caption?.trim() || meta.bodyPlaceholder}
          </p>
        </div>
      </div>
    </div>
  );
});
CreatePostView.displayName = "CreatePostView";

export const AnalyticsView = memo(({
  meta,
  range,
  onRangeChange,
  analyticsData,
  feedItems = [],
  loading = false,
}) => {
  const platformMetrics = analyticsData?.perPlatform?.[meta.key]?.metrics || null;
  const isLive = Boolean(platformMetrics && (platformMetrics.views || platformMetrics.reach || platformMetrics.impressions || platformMetrics.engagement));
  const rangeScale = RANGE_OPTIONS.find((r) => r.key === range)?.scale || 1;

  const kpiCards = useMemo(() => {
    if (isLive) {
      return [
        { label: meta.kpis[0].label, value: formatCompactCount(platformMetrics.views || platformMetrics.reach || 0), delta: "Live synced metric", positive: true },
        { label: meta.kpis[1].label, value: formatCompactCount(platformMetrics.impressions || platformMetrics.views || 0), delta: "Live synced metric", positive: true },
        { label: meta.kpis[2].label, value: formatCompactCount(platformMetrics.engagement || platformMetrics.likes || 0), delta: `${platformMetrics.comments || 0} comments`, positive: true },
        { label: meta.kpis[3].label, value: `${platformMetrics.views ? (((platformMetrics.engagement || 0) / platformMetrics.views) * 100).toFixed(1) : "0.0"}%`, delta: `${platformMetrics.shares || 0} shares`, positive: true },
      ];
    }
    return meta.kpis.map((item) => ({
      label: item.label,
      value: typeof item.base === "number" ? formatCompactCount(Math.round(item.base * rangeScale)) : item.base,
      delta: item.delta,
      positive: item.positive,
    }));
  }, [isLive, platformMetrics, meta.kpis, rangeScale]);

  const bars = useMemo(() => {
    const raw = meta.weeklyTrend.map((v) => Math.max(12, Math.round(v * (range === "7d" ? 0.65 : range === "90d" ? 1.15 : 1))));
    const maxVal = Math.max(...raw, 1);
    return raw.map((val, idx) => ({
      label: `W${idx + 1}`,
      value: val,
      heightPct: Math.max(20, Math.round((val / maxVal) * 100)),
    }));
  }, [meta.weeklyTrend, range]);

  const topRows = useMemo(() => {
    if (Array.isArray(feedItems) && feedItems.length > 0) {
      return feedItems.slice(0, 5).map((item, idx) => ({
        id: item.id || `feed-${idx}`,
        title: item.title || String(item.caption || "").slice(0, 50) || "Post",
        metric1: formatCompactCount(item.metrics?.views || item.metrics?.reach || 0),
        metric2: formatCompactCount(item.metrics?.engagement || item.metrics?.likes || 0),
      }));
    }
    return meta.topRows;
  }, [feedItems, meta.topRows]);

  const topColumns = useMemo(
    () => [
      { header: "Content", accessor: "title", style: { fontWeight: 500 } },
      { header: meta.metricColumns[0], accessor: "metric1" },
      { header: meta.metricColumns[1], accessor: "metric2" },
    ],
    [meta.metricColumns],
  );

  return (
    <div className="flex flex-column gap-12">
      <div className="flex flex-wrap items-center justify-between gap-10">
        <div className="flex items-center gap-8">
          <h3 className="mid-text font-700 text-dark">{meta.analyticsTitle}</h3>
          <Badge size="sm" theme={isLive ? "success" : "warning"} text={isLive ? "Live data" : "Sample data"} />
        </div>
        <div className="inline-flex items-center gap-6">
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onRangeChange?.(opt.key)}
                className={`px-12 py-6 rounded-5 mini-text cursor-pointer border-ec ${
                  active ? "bg-primary text-white font-600" : "bg-white text-dark font-500"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid-cols-4 md-grid-cols-2 sm-grid-cols-1 gap-10">
        {kpiCards.map((card) => (
          <div key={card.label} className="bg-white border-ec rounded-10 p-14">
            <p className="mini-text text-gray">{card.label}</p>
            <h3 className="title-text font-700 text-dark mt-6">{card.value}</h3>
            <p className={`mini-text mt-4 ${card.positive ? "text-successtext" : "text-danger"}`}>{card.delta}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border-ec rounded-10 p-16">
        <h4 className="small-text font-600 text-dark mb-14">{meta.trendTitle}</h4>
        <div className="flex items-end justify-between gap-10 pt-10" style={{ height: 170 }}>
          {bars.map((bar) => (
            <div key={bar.label} className="flex flex-column items-center gap-6" style={{ flex: 1, height: "100%" }}>
              <div className="flex items-end w-full" style={{ flex: 1 }}>
                <div
                  title={`${bar.label}: ${bar.value}`}
                  style={{
                    width: "100%",
                    maxWidth: 42,
                    margin: "0 auto",
                    height: `${bar.heightPct}%`,
                    backgroundColor: meta.accent,
                    borderRadius: "4px 4px 0 0",
                    transition: "height 0.25s ease",
                  }}
                />
              </div>
              <span className="mini-text text-gray">{bar.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border-ec rounded-10 p-16">
        <h4 className="small-text font-600 text-dark mb-10">Top performing</h4>
        <Table
          columns={topColumns}
          data={topRows}
          loading={loading}
          totalItems={topRows.length}
          itemsPerPage={topRows.length || 5}
          page={1}
          showControls={false}
          minWidth="100%"
          itemName="items"
        />
      </div>
    </div>
  );
});
AnalyticsView.displayName = "AnalyticsView";
