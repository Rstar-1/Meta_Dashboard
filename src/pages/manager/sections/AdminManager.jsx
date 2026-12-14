import React, { useCallback, useMemo, useState } from "react";
import MainLayout from "../../../components/layout/sections/MainLayout";
import Tab from "../../../components/common/Tab";
import { useGetProjectsQuery } from "../../../api/endpoints/projectApi";
import {
  useCreateSocialPostMutation,
  useDeleteSocialPostMutation,
  useGenerateSocialAiContentMutation,
  useGetSocialAnalyticsQuery,
  useGetSocialFeedQuery,
  useGetSocialPostsQuery,
  usePublishSocialPostMutation,
  useUpdateSocialPostMutation,
} from "../../../api/endpoints/socialApi";
import { showToast, useCurrentUser } from "../../../utils";
import { DEFAULT_PAGE } from "../../../utils/sidebar";
import { AnalyticsView, CreatePostView, PostsView } from "./SocialViews";
import {
  PLATFORM_META,
  STATUS_FILTER_OPTIONS,
  VIEW_MODES,
  getDateRangeIso,
  getPlatformMeta,
  normalizePlatformKey,
} from "./socialConfig";

const pad = (n) => String(n).padStart(2, "0");

const splitIsoDateTime = (raw) => {
  if (!raw) return { scheduledDate: "", scheduledTime: "" };
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return { scheduledDate: "", scheduledTime: "" };
  return {
    scheduledDate: `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`,
    scheduledTime: `${pad(dt.getHours())}:${pad(dt.getMinutes())}`,
  };
};

const combineScheduleIso = (dateStr, timeStr) => {
  if (!dateStr) return "";
  const timePart = timeStr || "09:00";
  const dt = new Date(`${dateStr}T${timePart}:00`);
  return Number.isNaN(dt.getTime()) ? "" : dt.toISOString();
};

const buildEmptyDraft = (meta) => ({
  title: "",
  caption: "",
  mediaUrl: "",
  files: [],
  contentType: meta.defaultContentType || "post",
  privacyStatus: "public",
  scheduledDate: "",
  scheduledTime: "",
  isActive: true,
});

const AdminManager = () => {
  const { user } = useCurrentUser();
  const accountName = user?.fullname || user?.name || "Barasingha";

  const managerPage = useMemo(
    () => DEFAULT_PAGE.find((p) => p.path === "/management/manager") || {},
    [],
  );
  const sections = useMemo(() => managerPage.layout || [], [managerPage]);

  const [selectedKey, setSelectedKey] = useState(
    () => sections.find((s) => s.name === "social-media")?.name || sections[0]?.name || "",
  );
  const activeSection = useMemo(
    () => sections.find((s) => s.name === selectedKey) || sections[0] || {},
    [sections, selectedKey],
  );

  const [activeTab, setActiveTab] = useState(
    () => activeSection.tabs?.[0]?.name || "youtube",
  );
  const [viewMode, setViewMode] = useState("posts");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [analyticsRange, setAnalyticsRange] = useState("30d");
  const [editingPost, setEditingPost] = useState(null);

  const platformKey = useMemo(() => normalizePlatformKey(activeTab), [activeTab]);
  const meta = useMemo(() => getPlatformMeta(platformKey), [platformKey]);

  const [draft, setDraft] = useState(() => buildEmptyDraft(meta));
  const [localPostsMap, setLocalPostsMap] = useState(() => ({
    whatsapp: PLATFORM_META.whatsapp.initialPosts,
    sms: PLATFORM_META.sms.initialPosts,
  }));

  const { data: projectsRes } = useGetProjectsQuery({ limit: 50 });
  const activeProjectId = useMemo(() => {
    const raw = projectsRes?.data || projectsRes?.projects || [];
    const match = (Array.isArray(raw) ? raw : []).find(
      (p) => !p?.isDeleted && p?.isActive !== false && p?.type === "socialmedia",
    );
    return match ? String(match._id || match.id || "") : "";
  }, [projectsRes]);

  const { data: postsRes, isFetching: postsFetching } = useGetSocialPostsQuery(
    { platform: platformKey, isDeleted: false, projectId: activeProjectId || undefined, limit: 100 },
    { skip: !meta.supportsSocialApi },
  );

  const dateRange = useMemo(() => getDateRangeIso(analyticsRange), [analyticsRange]);
  const { data: analyticsRes, isFetching: analyticsFetching } = useGetSocialAnalyticsQuery(
    { platform: platformKey, ...dateRange, projectId: activeProjectId || undefined },
    { skip: !meta.supportsSocialApi || viewMode !== "analytics" },
  );
  const { data: feedRes, isFetching: feedFetching } = useGetSocialFeedQuery(
    { platform: platformKey, projectId: activeProjectId || undefined },
    { skip: !meta.supportsSocialApi || viewMode !== "analytics" },
  );

  const [createSocialPost, { isLoading: creating }] = useCreateSocialPostMutation();
  const [updateSocialPost, { isLoading: updating }] = useUpdateSocialPostMutation();
  const [publishSocialPost, { isLoading: publishing }] = usePublishSocialPostMutation();
  const [deleteSocialPost] = useDeleteSocialPostMutation();
  const [generateAi, { isLoading: aiLoading }] = useGenerateSocialAiContentMutation();

  const rawPosts = useMemo(() => {
    if (!meta.supportsSocialApi) {
      return localPostsMap[platformKey] || meta.initialPosts || [];
    }
    const list = postsRes?.data?.posts || postsRes?.posts || postsRes?.data || [];
    return Array.isArray(list) ? list : [];
  }, [meta, platformKey, localPostsMap, postsRes]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rawPosts.filter((post) => {
      if (post?.isDeleted === true) return false;
      if (statusFilter === "active" && post?.isActive === false) return false;
      if (statusFilter === "inactive" && post?.isActive !== false) return false;
      if (
        statusFilter !== "all" &&
        statusFilter !== "active" &&
        statusFilter !== "inactive" &&
        String(post.status || "").toLowerCase() !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return [post.id, post.title, post.caption, post.contentType, post.status]
        .some((val) => String(val || "").toLowerCase().includes(q));
    });
  }, [rawPosts, searchQuery, statusFilter]);

  const sidebarItems = useMemo(
    () =>
      sections.map((s) => ({
        key: s.name,
        name: s.layoutSidebar || s.title || s.name,
        icon: s.icon || "Box",
      })),
    [sections],
  );

  const tabs = useMemo(
    () =>
      (activeSection.tabs || []).map((t) => ({
        name: t.title || t.name,
        value: t.name,
        icon: t.icon,
      })),
    [activeSection],
  );

  const filterFields = useMemo(
    () =>
      viewMode === "posts"
        ? [
            {
              name: "status",
              type: "select",
              label: "Status",
              options: STATUS_FILTER_OPTIONS,
              value: statusFilter,
              onChange: (val) => {
                const next = typeof val === "object" ? val?.value : val;
                setStatusFilter(next || "all");
              },
            },
          ]
        : [],
    [viewMode, statusFilter],
  );

  const handleClearFilters = useCallback(() => {
    setStatusFilter("all");
    setSearchQuery("");
  }, []);

  const resetComposer = useCallback((nextMeta = meta) => {
    setEditingPost(null);
    setDraft(buildEmptyDraft(nextMeta));
  }, [meta]);

  const handleSidebarClick = useCallback(
    (item) => {
      const next = sections.find((s) => s.name === (item?.key || item?.name));
      const nextTab = next?.tabs?.[0]?.name || "youtube";
      setSelectedKey(next?.name || "");
      setActiveTab(nextTab);
      setViewMode("posts");
      setSearchQuery("");
      setStatusFilter("all");
      resetComposer(getPlatformMeta(normalizePlatformKey(nextTab)));
    },
    [sections, resetComposer],
  );

  const handleTabChange = useCallback(
    (val) => {
      setActiveTab(val);
      setSearchQuery("");
      setStatusFilter("all");
      resetComposer(getPlatformMeta(normalizePlatformKey(val)));
    },
    [resetComposer],
  );

  const handleDraftChange = useCallback((field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleEditPost = useCallback(
    (post) => {
      const { scheduledDate, scheduledTime } = splitIsoDateTime(post.scheduledAt || post.date);
      setEditingPost(post);
      setDraft({
        title: post.title || "",
        caption: post.caption || "",
        mediaUrl: post.mediaUrl || "",
        files: Array.isArray(post.mediaUrls) && post.mediaUrls.length ? post.mediaUrls : post.mediaUrl ? [post.mediaUrl] : [],
        contentType: post.contentType || meta.defaultContentType || "post",
        privacyStatus: post.privacyStatus || "public",
        scheduledDate,
        scheduledTime,
        isActive: post.isActive !== undefined ? Boolean(post.isActive) : true,
      });
      setViewMode("create");
    },
    [meta.defaultContentType],
  );

  const handleGenerateAi = useCallback(async () => {
    const prompt = draft.title.trim() || draft.caption.trim() || `${meta.label} campaign`;
    try {
      const res = await generateAi({
        projectId: activeProjectId || undefined,
        platform: platformKey,
        contentType: draft.contentType,
        prompt,
      }).unwrap();
      const generated = res?.data || res || {};
      setDraft((prev) => ({
        ...prev,
        title: generated.title || prev.title,
        caption: generated.caption
          ? `${generated.caption}${generated.hashtags?.length ? `\n\n${generated.hashtags.join(" ")}` : ""}`
          : prev.caption,
      }));
      showToast("AI draft generated", "success");
    } catch (err) {
      showToast(err?.data?.message || "Failed to generate AI content", "error");
    }
  }, [draft.title, draft.caption, draft.contentType, meta.label, platformKey, activeProjectId, generateAi]);

  const handleSavePost = useCallback(
    async (actionType) => {
      const title = draft.title.trim();
      const caption = draft.caption.trim();
      const rawUrl = draft.mediaUrl.trim();
      const fileEntries = Array.isArray(draft.files) ? draft.files : draft.files ? Array.from(draft.files) : [];
      const uploadedFiles = fileEntries.filter((f) => f instanceof File);
      const stringMediaUrls = fileEntries.filter((f) => typeof f === "string" && f.trim());
      const resolvedMediaUrl = rawUrl || stringMediaUrls[0] || "";
      const isDraft = actionType === "draft";
      const scheduledIso = combineScheduleIso(draft.scheduledDate, draft.scheduledTime);
      const hasSchedule = Boolean(scheduledIso);
      const nextStatus = isDraft ? "draft" : hasSchedule ? "scheduled" : "published";

      if (!title && !caption && !resolvedMediaUrl && uploadedFiles.length === 0) {
        return showToast("Enter a title, description, or upload media before saving", "warning");
      }

      if (!meta.supportsSocialApi) {
        const editId = editingPost?._id || editingPost?.id;
        const nowIso = new Date().toISOString();
        const entry = {
          id: editId || `${platformKey.toUpperCase()}-${Date.now().toString().slice(-4)}`,
          title: title || caption.slice(0, 50),
          caption,
          mediaUrl: resolvedMediaUrl,
          contentType: draft.contentType,
          status: nextStatus,
          date: scheduledIso || nowIso,
          scheduledAt: scheduledIso || undefined,
          createdBy: editingPost?.createdBy || user || null,
          isActive: draft.isActive !== false,
          isDeleted: false,
          createdAt: editingPost?.createdAt || nowIso,
          updatedAt: nowIso,
        };
        setLocalPostsMap((prev) => {
          const current = prev[platformKey] || meta.initialPosts || [];
          const nextList = editId
            ? current.map((p) => (p.id === editId || p._id === editId ? entry : p))
            : [entry, ...current];
          return { ...prev, [platformKey]: nextList };
        });
        showToast(editId ? "Updated successfully" : isDraft ? "Saved as draft" : `${meta.label} post saved`, "success");
        resetComposer(meta);
        setViewMode("posts");
        return;
      }

      try {
        const editId = editingPost?._id || editingPost?.id;
        const creatorId = user?._id || user?.id || undefined;
        const baseFields = {
          platform: platformKey,
          contentType: draft.contentType,
          title,
          caption,
          privacyStatus: draft.privacyStatus || "public",
          scheduledAt: scheduledIso || undefined,
          status: isDraft ? "draft" : hasSchedule ? "scheduled" : undefined,
          requireApproval: false,
          publishNow: !isDraft && !hasSchedule,
          isActive: draft.isActive !== false,
          isDeleted: false,
          ...(creatorId ? { createdBy: String(creatorId) } : {}),
          projectId: activeProjectId || undefined,
        };

        let requestArg;
        if (uploadedFiles.length > 0) {
          const fd = new FormData();
          Object.entries(baseFields).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== "") fd.append(k, String(v));
          });
          if (resolvedMediaUrl) fd.append("mediaUrl", resolvedMediaUrl);
          if (stringMediaUrls.length) fd.append("mediaUrls", stringMediaUrls.join(","));
          uploadedFiles.forEach((file) => fd.append("mediaFiles", file));
          requestArg = { ...(editId ? { id: editId } : {}), formData: fd, projectId: activeProjectId || undefined };
        } else {
          requestArg = {
            ...(editId ? { id: editId } : {}),
            ...baseFields,
            mediaUrl: resolvedMediaUrl,
            ...(stringMediaUrls.length ? { mediaUrls: stringMediaUrls } : {}),
          };
        }

        if (editId) {
          await updateSocialPost(requestArg).unwrap();
          showToast("Post updated", "success");
        } else {
          await createSocialPost(requestArg).unwrap();
          showToast(isDraft ? "Draft saved" : hasSchedule ? "Post scheduled" : "Post published", "success");
        }
        resetComposer(meta);
        setViewMode("posts");
      } catch (err) {
        showToast(err?.data?.message || "Failed to save social post", "error");
      }
    },
    [
      draft,
      meta,
      editingPost,
      platformKey,
      activeProjectId,
      updateSocialPost,
      createSocialPost,
      resetComposer,
      user,
    ],
  );

  const handlePublishRow = useCallback(
    async (row) => {
      const id = row?._id || row?.id;
      if (!id || !meta.supportsSocialApi) return;
      try {
        await publishSocialPost({ id, projectId: activeProjectId || undefined }).unwrap();
        showToast("Post published successfully", "success");
      } catch (err) {
        showToast(err?.data?.message || "Unable to publish post", "error");
      }
    },
    [meta.supportsSocialApi, publishSocialPost, activeProjectId],
  );

  const handleDeleteRow = useCallback(
    async (row) => {
      const id = row?._id || row?.id;
      if (!id) return;
      if (!meta.supportsSocialApi) {
        setLocalPostsMap((prev) => ({
          ...prev,
          [platformKey]: (prev[platformKey] || meta.initialPosts || []).filter(
            (p) => p.id !== id && p._id !== id,
          ),
        }));
        showToast("Item deleted", "success");
        return;
      }
      try {
        await deleteSocialPost(id).unwrap();
        showToast("Post deleted", "success");
      } catch (err) {
        showToast(err?.data?.message || "Failed to delete post", "error");
      }
    },
    [meta, platformKey, deleteSocialPost],
  );

  return (
    <MainLayout
      showSidebar
      sidebarTitle={managerPage.title}
      sidebarItems={sidebarItems}
      selectedSidebarItem={activeSection.name}
      onSidebarItemClick={handleSidebarClick}
      headerIcon={activeSection.icon || managerPage.icon}
      headerTitle={activeSection.title || managerPage.title}
      headerSub={activeSection.description || managerPage.description}
      entityName={activeSection.layoutSidebar || activeSection.title}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      showFilterBar={viewMode === "posts"}
      filterDescription={`Filter ${meta.label.toLowerCase()} posts by status or search keywords`}
      filterFields={filterFields}
      hasActiveFilters={statusFilter !== "all" || Boolean(searchQuery)}
      onClearAllFilters={handleClearFilters}
      showTable={false}
      showModal={false}
      showAddButton={false}
      quickAction={
        <Tab
          version="v2"
          tabs={VIEW_MODES}
          activeTab={viewMode}
          onChange={(mode) => {
            if (mode !== "create" && editingPost) resetComposer(meta);
            setViewMode(mode);
          }}
        />
      }
    >
      {viewMode === "posts" && (
        <PostsView
          platformLabel={meta.label}
          posts={filteredPosts}
          loading={meta.supportsSocialApi && postsFetching}
          search={searchQuery}
          onSearchChange={setSearchQuery}
          onEdit={handleEditPost}
          onPublish={handlePublishRow}
          onDelete={handleDeleteRow}
          canPublishDirect={meta.supportsSocialApi}
        />
      )}

      {viewMode === "create" && (
        <CreatePostView
          meta={meta}
          draft={draft}
          editingPost={editingPost}
          accountName={accountName}
          saving={creating || updating || publishing}
          aiLoading={aiLoading}
          onFieldChange={handleDraftChange}
          onCancelEdit={() => resetComposer(meta)}
          onGenerateAi={meta.supportsSocialApi ? handleGenerateAi : undefined}
          onSubmit={handleSavePost}
        />
      )}

      {viewMode === "analytics" && (
        <AnalyticsView
          meta={meta}
          range={analyticsRange}
          onRangeChange={setAnalyticsRange}
          analyticsData={analyticsRes?.data || analyticsRes}
          feedItems={feedRes?.data?.items || feedRes?.items || []}
          loading={meta.supportsSocialApi && (analyticsFetching || feedFetching)}
        />
      )}
    </MainLayout>
  );
};

export default React.memo(AdminManager);
