import { memo, useCallback, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import Chart from "react-apexcharts";
import MainLayout from "../../../components/layout/sections/MainLayout";
import Button from "../../../components/common/Button";
import Badge from "../../../components/common/Badge";
import Icon from "../../../components/common/Icon";
import Modal from "../../../components/common/Modal";
import Skeleton from "../../../components/common/Skeleton";
import FormBuilder from "../../../components/forms/FormBuilder";
import { formatDate, showToast } from "../../../utils";
import { useGetProjectsQuery } from "../../../api/endpoints/projectApi";
import {
  useApproveSocialPostMutation,
  useCreateSocialPostMutation,
  useDeleteSocialPostMutation,
  useGetSocialOverviewQuery,
  useLazyGetSocialOAuthUrlQuery,
  usePublishSocialPostMutation,
  useUpdateSocialPostMutation,
} from "../../../api/endpoints/socialApi";

const TILE_THEMES = [
  "bg-light-danger text-danger",
  "bg-light-info text-info",
  "bg-light-warning text-warning",
];

const PLATFORMS = [
  {
    key: "youtube",
    label: "YouTube",
    icon: "YouTube",
    apiLabel: "YouTube Data API v3 + Analytics",
    formats: "Videos & Shorts",
  },
  {
    key: "facebook",
    label: "Facebook",
    icon: "FacebookCircle",
    apiLabel: "Meta Graph API",
    formats: "Page Posts, Photos, Videos & Reels",
  },
  {
    key: "instagram",
    label: "Instagram",
    icon: "Instagram",
    apiLabel: "Instagram Graph API",
    formats: "Images, Reels & Carousels",
  },
];

const PLATFORM_OPTIONS = [
  { label: "All Platforms", value: "all" },
  { label: "YouTube", value: "youtube" },
  { label: "Facebook", value: "facebook" },
  { label: "Instagram", value: "instagram" },
];

const QUEUE_STATUS_OPTIONS = [
  { label: "All Statuses", value: "all" },
  { label: "Pending Approval", value: "pending_approval" },
  { label: "Scheduled", value: "scheduled" },
  { label: "Published", value: "published" },
  { label: "Draft / Rejected", value: "draft" },
  { label: "Failed", value: "failed" },
];

const CONTENT_TYPE_OPTIONS = [
  { label: "Video (YouTube / Facebook)", value: "video" },
  { label: "YouTube Short", value: "short" },
  { label: "Facebook Feed Post", value: "post" },
  { label: "Photo (Facebook)", value: "photo" },
  { label: "Image (Instagram)", value: "image" },
  { label: "Reel (Instagram / Facebook)", value: "reel" },
  { label: "Carousel (Instagram)", value: "carousel" },
];

const PRIVACY_OPTIONS = [
  { label: "Public", value: "public" },
  { label: "Unlisted", value: "unlisted" },
  { label: "Private", value: "private" },
];

const PUBLISH_MODE_OPTIONS = [
  { label: "Submit for Admin Approval", value: "approval" },
  { label: "Schedule Post (Requires Admin Approval)", value: "schedule" },
  { label: "Approve & Publish Immediately", value: "publish_now" },
];

const COLUMNS = {
  feed: [
    { header: "Title / Caption", accessor: "title", style: { fontWeight: 600 } },
    { header: "Platform", accessor: "platformLabel", ui: "badge" },
    { header: "Type", accessor: "contentType", ui: "badge" },
    { header: "Views", accessor: "views" },
    { header: "Likes", accessor: "likes" },
    { header: "Comments", accessor: "comments" },
    { header: "Engagement", accessor: "engagement" },
    { header: "Published", accessor: "publishedLabel" },
  ],
  platformAnalytics: [
    { header: "Platform", accessor: "platformLabel", style: { fontWeight: 600 } },
    { header: "Status", accessor: "configuredLabel", ui: "status" },
    { header: "Views", accessor: "views" },
    { header: "Likes", accessor: "likes" },
    { header: "Comments", accessor: "comments" },
    { header: "Shares", accessor: "shares" },
    { header: "Reach", accessor: "reach" },
    { header: "Impressions", accessor: "impressions" },
    { header: "Engagement", accessor: "engagement" },
  ],
};

const formatNum = (val) => Number(val || 0).toLocaleString();

const approvalBadgeText = (status) => {
  const s = String(status || "").toLowerCase();
  if (s === "approved") return "Active";
  if (s === "rejected") return "Inactive";
  return "Pending";
};

const statusBadgeText = (status) => {
  const s = String(status || "").toLowerCase();
  if (s === "published") return "Active";
  if (s === "failed") return "Inactive";
  return "Pending";
};

const Card = memo(({ children, className = "", style, onClick }) => (
  <div
    onClick={onClick}
    className={`bg-white border-ec rounded-10 p-16 d-shadow ${className}`.trim()}
    style={{ boxSizing: "border-box", ...style }}
  >
    {children}
  </div>
));
Card.displayName = "Card";

const StatSelect = memo(({ value, onChange, options }) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className="mini-select border-ec rounded-5 px-8 mini-text text-dark"
  >
    {options.map((o) => (
      <option key={o.value} value={o.value}>
        {o.label}
      </option>
    ))}
  </select>
));
StatSelect.displayName = "StatSelect";

const Social = () => {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  const [platformFilter, setPlatformFilter] = useState("all");
  const [queueFilter, setQueueFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [postModal, setPostModal] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [selectedProjectId, setSelectedProjectId] = useState(() =>
    String(location.state?.projectId || "").trim()
  );

  const { data: projectsRes } = useGetProjectsQuery({
    type: "socialmedia",
    isActive: true,
    isDeleted: false,
    limit: 50,
  });

  const socialProjects = useMemo(() => {
    const raw = projectsRes?.data?.projects ?? (Array.isArray(projectsRes?.data) ? projectsRes.data : []);
    return Array.isArray(raw) ? raw : [];
  }, [projectsRes]);

  const activeProjectId = useMemo(() => {
    if (selectedProjectId) return selectedProjectId;
    return socialProjects[0]?.id || socialProjects[0]?._id || "";
  }, [selectedProjectId, socialProjects]);

  const { data: overviewRes, isLoading, isFetching, error, refetch } = useGetSocialOverviewQuery({
    projectId: activeProjectId || undefined,
  });
  const [triggerOAuthUrl] = useLazyGetSocialOAuthUrlQuery();
  const [createPost, { isLoading: isCreating }] = useCreateSocialPostMutation();
  const [updatePost, { isLoading: isUpdating }] = useUpdateSocialPostMutation();
  const [approvePost, { isLoading: isApproving }] = useApproveSocialPostMutation();
  const [publishPost, { isLoading: isPublishing }] = usePublishSocialPostMutation();
  const [deletePost] = useDeleteSocialPostMutation();

  const overview = useMemo(() => overviewRes?.data || {}, [overviewRes]);
  const summary = useMemo(() => overview.summary || {}, [overview.summary]);
  const totals = useMemo(() => summary.totals || {}, [summary.totals]);
  const platformsMap = useMemo(() => overview.platforms || {}, [overview.platforms]);
  const oauthReady = useMemo(() => overview.oauthReady || {}, [overview.oauthReady]);
  const perPlatform = useMemo(() => overview.analytics?.perPlatform || {}, [overview.analytics]);
  const sectionErrors = overview.errors || {};

  const feedItems = useMemo(() => (Array.isArray(overview.feed) ? overview.feed : []), [overview.feed]);
  const queueItems = useMemo(() => (Array.isArray(overview.queue) ? overview.queue : []), [overview.queue]);

  const query = search.trim().toLowerCase();
  const filterList = useCallback(
    (list, keys) => {
      return list.filter((item) => {
        if (platformFilter !== "all" && String(item.platform || "").toLowerCase() !== platformFilter) {
          return false;
        }
        if (!query) return true;
        return keys.some((k) => String(item[k] || "").toLowerCase().includes(query));
      });
    },
    [platformFilter, query]
  );

  const feedRows = useMemo(
    () =>
      filterList(
        feedItems.map((it) => ({
          ...it,
          platformLabel: String(it.platform || "").toUpperCase(),
          views: formatNum(it.metrics?.views),
          likes: formatNum(it.metrics?.likes),
          comments: formatNum(it.metrics?.comments),
          engagement: formatNum(it.metrics?.engagement),
          publishedLabel: it.publishedAt ? formatDate(it.publishedAt) : "-",
        })),
        ["title", "caption", "platformLabel", "contentType"]
      ),
    [feedItems, filterList]
  );

  const queueRows = useMemo(
    () =>
      filterList(queueItems, ["id", "title", "caption", "platform", "contentType"])
        .filter((it) => (queueFilter === "all" ? true : String(it.status || "").toLowerCase() === queueFilter))
        .map((it) => ({
          ...it,
          titleText: it.title || (it.caption || "").slice(0, 60) || `${it.platform} ${it.contentType}`,
          platformLabel: String(it.platform || "").toUpperCase(),
          approvalBadge: approvalBadgeText(it.approvalStatus),
          statusBadge: statusBadgeText(it.status),
          scheduleLabel: it.scheduledAt ? formatDate(it.scheduledAt, "datetime-long") : "Immediate",
        })),
    [queueItems, queueFilter, filterList]
  );

  const platformAnalyticsRows = useMemo(
    () =>
      PLATFORMS.map((p) => {
        const pData = perPlatform[p.key];
        const m = pData?.metrics || {};
        return {
          key: p.key,
          platformLabel: p.label,
          configuredLabel: platformsMap[p.key] ? "Active" : "Pending",
          views: formatNum(m.views),
          likes: formatNum(m.likes),
          comments: formatNum(m.comments),
          shares: formatNum(m.shares),
          reach: formatNum(m.reach),
          impressions: formatNum(m.impressions),
          engagement: formatNum(m.engagement),
        };
      }),
    [perPlatform, platformsMap]
  );

  const analyticsChart = useMemo(() => {
    const categories = PLATFORMS.map((p) => p.label);
    const getMetric = (key) => PLATFORMS.map((p) => Number(perPlatform[p.key]?.metrics?.[key] || 0));
    return {
      series: [
        { name: "Views", data: getMetric("views") },
        { name: "Reach", data: getMetric("reach") },
        { name: "Impressions", data: getMetric("impressions") },
        { name: "Engagement", data: getMetric("engagement") },
      ],
      options: {
        chart: { type: "bar", toolbar: { show: false } },
        plotOptions: { bar: { horizontal: false, columnWidth: "52%", borderRadius: 4 } },
        dataLabels: { enabled: false },
        xaxis: { categories },
        colors: ["#ef4444", "#3b82f6", "#8b5cf6", "#10b981"],
        legend: { position: "top" },
      },
    };
  }, [perPlatform]);

  const handleRefresh = useCallback(async () => {
    await refetch();
    showToast("Social channels refreshed", "success");
  }, [refetch]);

  const handleOAuthConnect = useCallback(
    async (platform) => {
      try {
        const res = await triggerOAuthUrl({ platform, projectId: activeProjectId || undefined }).unwrap();
        const url = res?.data?.url;
        if (url) {
          window.open(url, "_blank", "noopener,noreferrer");
        } else {
          showToast("OAuth URL could not be generated", "warning");
        }
      } catch (err) {
        showToast(err?.data?.message || `Configure ${platform} OAuth credentials in dev.env or Projects`, "warning");
      }
    },
    [triggerOAuthUrl, activeProjectId]
  );

  const openCreateModal = useCallback((defaultPlatform = "youtube") => {
    setPostModal({
      platform: defaultPlatform,
      contentType: defaultPlatform === "youtube" ? "video" : defaultPlatform === "instagram" ? "image" : "post",
      title: "",
      caption: "",
      mediaUrl: "",
      mediaUrls: "",
      privacyStatus: "public",
      scheduledAt: "",
      publishMode: "approval",
    });
  }, []);

  const openEditModal = useCallback((row) => {
    setPostModal({
      ...row,
      editId: row._id || row.id,
      mediaUrls: Array.isArray(row.mediaUrls) ? row.mediaUrls.join(", ") : "",
      scheduledAt: row.scheduledAt ? String(row.scheduledAt).slice(0, 16) : "",
      publishMode: row.scheduledAt ? "schedule" : "approval",
    });
  }, []);

  const handleSavePost = useCallback(
    async (values) => {
      const mode = values.publishMode || "approval";
      const payload = {
        platform: values.platform,
        contentType: values.contentType,
        title: String(values.title || "").trim(),
        caption: String(values.caption || "").trim(),
        mediaUrl: String(values.mediaUrl || "").trim(),
        mediaUrls: String(values.mediaUrls || "").trim(),
        privacyStatus: values.privacyStatus || "public",
        projectId: activeProjectId || undefined,
        scheduledAt: mode === "schedule" && values.scheduledAt ? values.scheduledAt : null,
        requireApproval: mode !== "publish_now",
        publishNow: mode === "publish_now",
      };

      try {
        if (postModal?.editId) {
          await updatePost({ id: postModal.editId, ...payload }).unwrap();
          showToast("Post updated in automation queue", "success");
        } else {
          await createPost(payload).unwrap();
          showToast(
            mode === "publish_now"
              ? `Published to ${payload.platform}`
              : mode === "schedule"
              ? "Post scheduled (awaiting admin approval)"
              : "Post submitted for admin approval",
            "success"
          );
        }
        setPostModal(null);
      } catch (err) {
        showToast(err?.data?.message || err?.message || "Failed to save post", "error");
      }
    },
    [postModal, activeProjectId, createPost, updatePost]
  );

  const handleApprove = useCallback(
    async (row, publishImmediately = false) => {
      try {
        await approvePost({
          id: row.id || row._id,
          decision: "approved",
          publishNow: publishImmediately,
          projectId: activeProjectId || undefined,
        }).unwrap();
        showToast(
          publishImmediately ? `Approved & published to ${row.platform}` : `Post ${row.id} approved`,
          "success"
        );
      } catch (err) {
        showToast(err?.data?.message || "Approval failed", "error");
      }
    },
    [approvePost, activeProjectId]
  );

  const handlePublishNow = useCallback(
    async (row) => {
      try {
        await publishPost({
          id: row.id || row._id,
          projectId: activeProjectId || undefined,
        }).unwrap();
        showToast(`Published ${row.id} to ${row.platform}`, "success");
      } catch (err) {
        showToast(err?.data?.message || "Publish failed", "error");
      }
    },
    [publishPost, activeProjectId]
  );

  const handleDelete = useCallback(
    async (row) => {
      try {
        await deletePost(row.id || row._id).unwrap();
        showToast(`Deleted ${row.id}`, "info");
      } catch (err) {
        showToast(err?.data?.message || "Delete failed", "error");
      }
    },
    [deletePost]
  );

  const handleRejectSubmit = useCallback(
    async (values) => {
      if (!rejectModal) return;
      try {
        await approvePost({
          id: rejectModal.id || rejectModal._id,
          decision: "rejected",
          rejectionReason: String(values.rejectionReason || "").trim(),
        }).unwrap();
        showToast(`Post ${rejectModal.id} rejected`, "info");
        setRejectModal(null);
      } catch (err) {
        showToast(err?.data?.message || "Failed to reject post", "error");
      }
    },
    [approvePost, rejectModal]
  );

  const feedColumns = useMemo(
    () => [
      ...COLUMNS.feed,
      {
        header: "Open",
        accessor: "actions",
        ui: "actions",
        allowAllRoleActions: true,
        actions: [
          {
            icon: "ExternalLink",
            bg: "light-primary",
            color: "primary",
            title: "Open on platform",
            onClick: (r) => r.permalink && window.open(r.permalink, "_blank", "noopener,noreferrer"),
          },
        ],
      },
    ],
    []
  );

  const queueColumns = useMemo(
    () => [
      { header: "ID", accessor: "id", ui: "code" },
      { header: "Platform", accessor: "platformLabel", ui: "badge" },
      { header: "Type", accessor: "contentType", ui: "badge" },
      { header: "Title / Caption", accessor: "titleText", style: { fontWeight: 600 } },
      { header: "Approval", accessor: "approvalBadge", ui: "status" },
      { header: "Status", accessor: "statusBadge", ui: "status" },
      { header: "Schedule", accessor: "scheduleLabel" },
      {
        header: "Actions",
        accessor: "actions",
        ui: "actions",
        allowAllRoleActions: true,
        actions: [
          {
            icon: "Check",
            bg: "light-success",
            color: "success",
            title: "Admin Approve",
            onClick: (r) => handleApprove(r, false),
          },
          {
            icon: "Send",
            bg: "light-primary",
            color: "primary",
            title: "Publish Now",
            onClick: (r) =>
              r.approvalStatus === "approved" ? handlePublishNow(r) : handleApprove(r, true),
          },
          {
            icon: "Close",
            bg: "light-warning",
            color: "warning",
            title: "Reject Post",
            onClick: (r) => setRejectModal(r),
          },
          {
            icon: "Edit",
            bg: "light-info",
            color: "info",
            title: "Edit Post",
            onClick: (r) => openEditModal(r),
          },
          {
            icon: "Trash",
            bg: "light-danger",
            color: "danger",
            title: "Delete Post",
            onClick: (r) => handleDelete(r),
          },
        ],
      },
    ],
    [handleApprove, handlePublishNow, openEditModal, handleDelete]
  );

  const viewData = useMemo(
    () => ({
      summary: [
        {
          label: "Total Views & Reach",
          val: formatNum(totals.views || totals.reach),
          note: `${formatNum(totals.impressions)} impressions`,
          cls: "text-success",
          tab: "analytics",
          icon: "Trending",
          tile: TILE_THEMES[0],
        },
        {
          label: "Total Engagement",
          val: formatNum(totals.engagement),
          note: `${formatNum(totals.likes)} likes • ${formatNum(totals.comments)} comments`,
          cls: "text-info",
          tab: "feed",
          icon: "Heart",
          tile: TILE_THEMES[1],
        },
        {
          label: "Queue & Automation",
          val: formatNum(summary.totalQueue),
          note: `${summary.pendingApprovalCount ?? 0} pending approval • ${summary.scheduledCount ?? 0} scheduled`,
          cls: "text-warning",
          tab: "queue",
          icon: "Calendar",
          tile: TILE_THEMES[2],
        },
      ],
      tabs: [
        { name: "Overview", value: "overview", icon: "Grid" },
        { name: "Published Feed", value: "feed", count: feedItems.length, icon: "Media" },
        { name: "Queue & Automation", value: "queue", count: queueItems.length, icon: "Calendar" },
        { name: "Analytics", value: "analytics", icon: "Analytic" },
      ],
      tables: {
        feed: {
          title: "Published Posts & Videos",
          subtitle: "Live content fetched across YouTube, Facebook, and Instagram",
          data: feedRows,
          columns: feedColumns,
          placeholder: "Search published posts by title, caption, or platform...",
        },
        queue: {
          title: "Scheduled Posts & Admin Approval Queue",
          subtitle: "Posts require admin approval before scheduled or immediate publishing",
          data: queueRows,
          columns: queueColumns,
          placeholder: "Search queue by ID, title, or platform...",
        },
        analytics: {
          title: "Platform Metrics Breakdown",
          subtitle: "Views, likes, comments, shares, reach, impressions & engagement",
          data: platformAnalyticsRows,
          columns: COLUMNS.platformAnalytics,
          placeholder: "Search platform analytics...",
        },
      },
    }),
    [totals, summary, feedItems.length, queueItems.length, feedRows, feedColumns, queueRows, queueColumns, platformAnalyticsRows]
  );

  const filterFields = useMemo(() => {
    const fields = [
      {
        type: "select",
        label: "Platform",
        options: PLATFORM_OPTIONS,
        value: platformFilter,
        onChange: (v) => {
          setPlatformFilter(typeof v === "string" ? v : v?.value || "all");
          setPage(1);
        },
      },
    ];
    if (activeTab === "queue") {
      fields.push({
        type: "select",
        label: "Queue Status",
        options: QUEUE_STATUS_OPTIONS,
        value: queueFilter,
        onChange: (v) => {
          setQueueFilter(typeof v === "string" ? v : v?.value || "all");
          setPage(1);
        },
      });
    }
    return fields;
  }, [activeTab, platformFilter, queueFilter]);

  const projectOptions = useMemo(
    () => socialProjects.map((p) => ({ value: p.id || p._id, label: `${p.id ? `${p.id} • ` : ""}${p.title}` })),
    [socialProjects]
  );

  const apiError = error?.data?.message || (typeof error?.data === "string" ? error.data : "");
  const activeTable = viewData.tables[activeTab] || null;

  const quickAction = useMemo(
    () => (
      <div className="flex flex-wrap items-center gap-10">
        {projectOptions.length > 0 && (
          <StatSelect value={activeProjectId} onChange={setSelectedProjectId} options={projectOptions} />
        )}
        <Badge
          variant="status"
          theme={apiError ? "danger" : overview.configured ? "success" : "warning"}
          text={apiError ? "Error" : overview.configured ? "Connected" : "Setup Needed"}
        />
        <Button
          version="v2"
          variant="outline"
          border="primary"
          color="primary"
          icon={isFetching ? "Loading" : "Refresh"}
          text={isFetching ? "Syncing..." : "Refresh"}
          onClick={handleRefresh}
          disabled={isFetching}
        />
        <Button
          version="v2"
          bg="primary"
          color="white"
          icon="Plus"
          text="Create Post"
          onClick={() => openCreateModal("youtube")}
        />
      </div>
    ),
    [projectOptions, activeProjectId, apiError, overview.configured, isFetching, handleRefresh, openCreateModal]
  );

  const postFormFields = useMemo(
    () => [
      {
        name: "platform",
        label: "Platform",
        type: "select",
        options: PLATFORMS.map((p) => ({ label: p.label, value: p.key })),
        defaultValue: postModal?.platform || "youtube",
        validation: { required: true },
      },
      {
        name: "contentType",
        label: "Content Format",
        type: "select",
        options: CONTENT_TYPE_OPTIONS,
        defaultValue: postModal?.contentType || "video",
        validation: { required: true },
      },
      {
        name: "title",
        label: "Title / Headline",
        type: "text",
        placeholder: "Required for YouTube videos & Shorts",
        defaultValue: postModal?.title || "",
      },
      {
        name: "caption",
        label: "Caption / Description",
        type: "textarea",
        placeholder: "Write post caption, hashtags, or video description...",
        defaultValue: postModal?.caption || "",
      },
      {
        name: "mediaUrl",
        label: "Media URL (Video / Image / Reel)",
        type: "url",
        placeholder: "https://example.com/media.mp4 or .jpg",
        defaultValue: postModal?.mediaUrl || "",
      },
      {
        name: "mediaUrls",
        label: "Carousel Media URLs (comma-separated for Instagram Carousel)",
        type: "textarea",
        placeholder: "https://.../img1.jpg, https://.../img2.jpg",
        defaultValue: postModal?.mediaUrls || "",
      },
      {
        name: "privacyStatus",
        label: "YouTube Privacy",
        type: "select",
        options: PRIVACY_OPTIONS,
        defaultValue: postModal?.privacyStatus || "public",
      },
      {
        name: "publishMode",
        label: "Automation & Approval Workflow",
        type: "select",
        options: PUBLISH_MODE_OPTIONS,
        defaultValue: postModal?.publishMode || "approval",
      },
      {
        name: "scheduledAt",
        label: "Schedule Date & Time (for Scheduled mode)",
        type: "text",
        placeholder: "YYYY-MM-DDTHH:mm (e.g. 2026-12-08T10:30)",
        defaultValue: postModal?.scheduledAt || "",
      },
    ],
    [postModal]
  );

  const customModal = useMemo(
    () => (
      <>
        <Modal
          isOpen={Boolean(postModal)}
          onClose={() => setPostModal(null)}
          title={postModal?.editId ? `Edit Post — ${postModal.id}` : "Create / Schedule Social Post"}
          size="md"
          type="sidebar"
          placement="right"
          footer={null}
        >
          {postModal && (
            <FormBuilder
              key={postModal.editId || `new-${postModal.platform}`}
              fields={postFormFields}
              submitType="json"
              col="1"
              isSubmitting={isCreating || isUpdating}
              onSubmit={handleSavePost}
              submitText={postModal.editId ? "Save Changes" : "Submit Post"}
            />
          )}
        </Modal>

        <Modal
          isOpen={Boolean(rejectModal)}
          onClose={() => setRejectModal(null)}
          title={`Reject Post — ${rejectModal?.id || ""}`}
          size="sm"
          footer={null}
        >
          {rejectModal && (
            <div className="p-16">
              <FormBuilder
                key={`reject-${rejectModal.id}`}
                fields={[
                  {
                    name: "rejectionReason",
                    label: "Rejection Reason",
                    type: "textarea",
                    placeholder: "Explain why this post needs revision...",
                    validation: { required: true },
                  },
                ]}
                submitType="json"
                col="1"
                isSubmitting={isApproving}
                onSubmit={handleRejectSubmit}
                submitText="Confirm Rejection"
              />
            </div>
          )}
        </Modal>
      </>
    ),
    [postModal, postFormFields, isCreating, isUpdating, handleSavePost, rejectModal, isApproving, handleRejectSubmit]
  );

  const handleClearFilters = useCallback(() => {
    setSearch("");
    setPlatformFilter("all");
    setQueueFilter("all");
    setPage(1);
  }, []);

  return (
    <MainLayout
      entityName="Social"
      itemName="posts"
      showSidebar={false}
      headerIcon="Paperclip"
      headerTitle="Social Media Studio"
      headerSub="Publish, schedule, approve, and track analytics across YouTube, Facebook & Instagram"
      quickAction={quickAction}
      tabs={viewData.tabs}
      activeTab={activeTab}
      onTabChange={(t) => {
        setActiveTab(t);
        setPage(1);
      }}
      filterDescription="Manage YouTube videos/Shorts, Facebook Page posts/Reels, and Instagram Reels/carousels"
      filterFields={filterFields}
      showStatusFilter={false}
      hasActiveFilters={Boolean(query || platformFilter !== "all" || queueFilter !== "all")}
      onClearAllFilters={handleClearFilters}
      showTable={Boolean(activeTable)}
      tableTitle={activeTable?.title}
      tableSubtitle={activeTable?.subtitle}
      data={activeTable?.data || []}
      columns={activeTable?.columns || []}
      loading={isLoading || isPublishing || isApproving}
      searchQuery={search}
      onSearchChange={(val) => {
        setSearch(typeof val === "string" ? val : val?.target?.value ?? "");
        setPage(1);
      }}
      searchPlaceholder={activeTable?.placeholder}
      currentPage={page}
      onPageChange={setPage}
      collapsible={false}
      minWidth="100%"
      maxVisibleColumns={7}
      showModal={false}
      showAddButton={false}
      customModal={customModal}
    >
      <div className="flex flex-column gap-12">
        {apiError && (
          <Card className="flex items-center justify-between gap-12" style={{ borderLeft: "4px solid var(--danger)" }}>
            <div>
              <p className="small-text font-600 text-danger">Social Service Connection Issue</p>
              <p className="mini-text text-gray mt-2">{apiError}</p>
            </div>
            <Button version="v2" variant="outline" bg="danger" text="Retry" onClick={handleRefresh} />
          </Card>
        )}

        {activeTab === "overview" && (
          isLoading ? (
            <div className="grid-cols-3 md-grid-cols-2 sm-grid-cols-1 gap-12">
              {[1, 2, 3].map((n) => (
                <Card key={n}><Skeleton height="120px" /></Card>
              ))}
            </div>
          ) : (
            <div className="flex flex-column gap-12">
              {Object.keys(sectionErrors).length > 0 && (
                <Card className="p-12 flex flex-wrap gap-12">
                  {Object.entries(sectionErrors).map(([sec, msg]) => (
                    <span key={sec} className="mini-text text-warning">
                      <strong className="capitalize">{sec}:</strong> {msg}
                    </span>
                  ))}
                </Card>
              )}

              <div className="grid-cols-3 md-grid-cols-3 sm-grid-cols-1 gap-12">
                {viewData.summary.map((s) => (
                  <Card
                    key={s.label}
                    className="flex items-center justify-between gap-12 cursor-pointer"
                    onClick={() => setActiveTab(s.tab)}
                  >
                    <div>
                      <p className="mini-text text-gray">{s.label}</p>
                      <h3 className="title-text font-700 text-dark mt-2">{s.val}</h3>
                      <p className={`mini-text font-500 mt-2 ${s.cls}`}>{s.note}</p>
                    </div>
                    <div className={`icon-lg rounded-10 ${s.tile}`}>
                      <Icon name={s.icon} width="18" height="18" />
                    </div>
                  </Card>
                ))}
              </div>

              <div className="grid-cols-3 md-grid-cols-2 sm-grid-cols-1 gap-12">
                {PLATFORMS.map((p, idx) => {
                  const connected = Boolean(platformsMap[p.key]);
                  const pMetrics = perPlatform[p.key]?.metrics || {};
                  return (
                    <Card key={p.key} className="flex flex-column gap-10">
                      <div className="flex items-center justify-between gap-8">
                        <div className="flex items-center gap-10">
                          <div className={`rounded-10 icon-lg ${TILE_THEMES[idx % TILE_THEMES.length]}`}>
                            <Icon name={p.icon} width="18" height="18" />
                          </div>
                          <div>
                            <h4 className="small-text font-600 text-dark">{p.label}</h4>
                            <p className="mini-text text-gray">{p.apiLabel}</p>
                          </div>
                        </div>
                        <Badge size="sm" variant="status" text={connected ? "Active" : "Pending"} />
                      </div>
                      <p className="mini-text text-gray">Supports: <strong className="text-dark">{p.formats}</strong></p>
                      <div className="flex justify-between bg-forth rounded-5 p-8 mini-text">
                        <span>Views/Reach: <strong>{formatNum(pMetrics.views || pMetrics.reach)}</strong></span>
                        <span>Engagement: <strong>{formatNum(pMetrics.engagement)}</strong></span>
                      </div>
                      <div className="flex flex-wrap gap-8">
                        <Button
                          version="v0"
                          variant="outline"
                          bg="primary"
                          text={oauthReady[p.key] ? "Connect OAuth" : "Configure OAuth"}
                          onClick={() => handleOAuthConnect(p.key)}
                        />
                        <Button
                          version="v0"
                          bg="primary"
                          color="white"
                          icon="Plus"
                          text={`New ${p.label} Post`}
                          onClick={() => openCreateModal(p.key)}
                        />
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )
        )}

        {activeTab === "analytics" && (
          <div className="flex flex-column gap-12">
            <div className="grid-cols-4 md-grid-cols-2 sm-grid-cols-1 gap-10">
              {[
                ["Views", totals.views],
                ["Reach", totals.reach],
                ["Impressions", totals.impressions],
                ["Engagement (Likes/Comments/Shares)", totals.engagement],
              ].map(([lbl, val]) => (
                <Card key={lbl} className="p-12">
                  <span className="mini-text font-500 text-gray">{lbl}</span>
                  <h3 className="title-text font-700 text-dark mt-4">{formatNum(val)}</h3>
                </Card>
              ))}
            </div>
            <Card>
              <h4 className="small-text font-600 text-dark mb-10">Cross-Platform Performance Comparison</h4>
              <Chart options={analyticsChart.options} series={analyticsChart.series} type="bar" height={280} />
            </Card>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default memo(Social);
