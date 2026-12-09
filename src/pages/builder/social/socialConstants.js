import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { fileToBase64, formatDate, showToast } from "../../../utils";
import { useGetProjectsQuery } from "../../../api/endpoints/projectApi";
import {
  useConnectSocialOAuthCallbackMutation,
  useCreateSocialPostMutation,
  useDisconnectSocialConnectionMutation,
  useGenerateSocialAiContentMutation,
  useGetSocialConnectionsQuery,
  useGetSocialOverviewQuery,
  useGetSocialPostsQuery,
  useLazyGetSocialOAuthUrlQuery,
  useSaveSocialCredentialsMutation,
} from "../../../api/endpoints/socialApi";

export const TILE_THEMES = ["bg-light-danger text-danger", "bg-light-info text-info", "bg-light-warning text-warning"];

export const PLATFORMS = [
  {
    key: "facebook",
    label: "Facebook",
    icon: "FacebookCircle",
    color: "#1877F2",
    apiLabel: "Meta Graph API",
    oauthTitle: "Facebook OAuth Connections",
    oauthSubtitle: "Connect Facebook Pages via Meta Graph API (v27.0) OAuth with encrypted token storage",
    connectText: "Connect Facebook Page",
    formats: "Page Posts, Photos, Videos & Reels",
    accountLabel: "Facebook Page",
    defaultFormat: "post",
    maxCaption: 5000,
    statsLabels: ["Followers", "Likes", "Posts"],
    formatOptions: [
      { value: "post", label: "Feed Post", icon: "Media" },
      { value: "photo", label: "Photo Post", icon: "Image" },
      { value: "reel", label: "Reel / Video", icon: "Film" },
      { value: "story", label: "Story", icon: "Clock" },
    ],
  },
  {
    key: "instagram",
    label: "Instagram",
    icon: "Instagram",
    color: "#E1306C",
    apiLabel: "Instagram Graph API",
    oauthTitle: "Instagram OAuth Connections",
    oauthSubtitle: "Connect Instagram Business / Creator accounts via Meta Graph API (v27.0) with encrypted token storage",
    connectText: "Connect Instagram Account",
    formats: "Images, Reels, Stories & Carousels",
    accountLabel: "Instagram Account",
    defaultFormat: "image",
    maxCaption: 2200,
    statsLabels: ["Followers", "Following", "Media"],
    formatOptions: [
      { value: "image", label: "Image Post", icon: "Image" },
      { value: "reel", label: "Reel Video", icon: "Film" },
      { value: "story", label: "Story", icon: "Clock" },
      { value: "carousel", label: "Carousel", icon: "Grid" },
    ],
  },
  {
    key: "youtube",
    label: "YouTube",
    icon: "YouTube",
    color: "#FF0000",
    apiLabel: "YouTube Data API v3 + Analytics",
    oauthTitle: "YouTube OAuth Connections",
    oauthSubtitle: "Connect YouTube channels via Google OAuth (youtube.upload) with encrypted token storage",
    connectText: "Connect YouTube Channel",
    formats: "Videos & Shorts",
    accountLabel: "YouTube Channel",
    defaultFormat: "video",
    maxCaption: 5000,
    statsLabels: ["Subscribers", "Views", "Videos"],
    formatOptions: [
      { value: "video", label: "Video Upload", icon: "Video" },
      { value: "short", label: "YouTube Short", icon: "Film" },
    ],
  },
];

export const PLATFORM_MAP = Object.fromEntries(PLATFORMS.map((p) => [p.key, p]));
export const PLATFORM_OPTIONS = [{ label: "All Platforms", value: "all" }, ...PLATFORMS.map((p) => ({ label: p.label, value: p.key }))];
export const AI_TONE_OPTIONS = ["Editorial & Warm", "Professional & Crisp", "Playful & Bold", "Educational & Clear", "Promotional & Direct"].map((t) => ({ label: t, value: t }));
export const CLIENT_PROFILES = ["Workspace Default", "Workspace Shared"].map((v) => ({ label: v, value: v }));
export const PRIVACY_OPTIONS = [
  { label: "Public", value: "public" },
  { label: "Unlisted", value: "unlisted" },
  { label: "Private", value: "private" },
];

export const FEED_COLUMNS = [
  { header: "Title / Caption", accessor: "title", style: { fontWeight: 600 } },
  { header: "Platform", accessor: "platformLabel", ui: "badge" },
  { header: "Type", accessor: "contentType", ui: "badge" },
  { header: "Views", accessor: "views" },
  { header: "Likes", accessor: "likes" },
  { header: "Comments", accessor: "comments" },
  { header: "Engagement", accessor: "engagement" },
  { header: "Published", accessor: "publishedLabel" },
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
];

export const ANALYTICS_COLUMNS = [
  { header: "Platform", accessor: "platformLabel", style: { fontWeight: 600 } },
  { header: "Status", accessor: "configuredLabel", ui: "status" },
  { header: "Views", accessor: "views" },
  { header: "Likes", accessor: "likes" },
  { header: "Comments", accessor: "comments" },
  { header: "Shares", accessor: "shares" },
  { header: "Reach", accessor: "reach" },
  { header: "Impressions", accessor: "impressions" },
  { header: "Engagement", accessor: "engagement" },
];

export const formatNum = (val) => Number(val || 0).toLocaleString();
export const formatCompact = (n) => {
  const num = Number(n || 0);
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(num);
};

export const normalizeHashtag = (t) => {
  const clean = String(t || "").trim().replace(/^#+/, "").replace(/\s+/g, "");
  return clean ? `#${clean}` : "";
};

export const createInitialCreator = (platformKey = "facebook") => ({
  accountId: "",
  clientProfile: "Workspace Default",
  contentType: (PLATFORM_MAP[platformKey] || PLATFORMS[0]).defaultFormat,
  aiTone: AI_TONE_OPTIONS[0].value,
  aiPrompt: "",
  title: "",
  caption: "",
  hashtags: [],
  mediaFiles: [],
  mediaSrc: "",
  coverFiles: [],
  coverSrc: "",
  carouselUrls: [],
  privacyStatus: "public",
  scheduledAt: "",
});

const SOCIAL_OAUTH_POPUP_NAME = "social_oauth_connect";
const SOCIAL_OAUTH_CHANNEL = "social_oauth_channel";
const processedSocialOAuthCodes = new Set();

const notifySocialParentOAuth = (message) => {
  if (window.opener && window.opener !== window) {
    window.opener.postMessage(message, window.location.origin);
    return true;
  }
  if (typeof BroadcastChannel !== "undefined" && window.name === SOCIAL_OAUTH_POPUP_NAME) {
    try {
      const ch = new BroadcastChannel(SOCIAL_OAUTH_CHANNEL);
      ch.postMessage(message);
      ch.close();
      return true;
    } catch {
      /* ignore */
    }
  }
  return false;
};

export const useSocialStudio = ({ fixedPlatform, initialTab = "creator", redirectPath = "/social" } = {}) => {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedPlatform, setSelectedPlatform] = useState(fixedPlatform || "facebook");
  const activePlatform = fixedPlatform || selectedPlatform;

  const [activeTab, setActiveTab] = useState(initialTab);
  const [platformFilter, setPlatformFilter] = useState(activePlatform);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [creator, setCreator] = useState(() => createInitialCreator(activePlatform));
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [connectHandle, setConnectHandle] = useState("");
  const [connectProfile, setConnectProfile] = useState("Workspace Shared");
  const [showOAuthSetup, setShowOAuthSetup] = useState(false);
  const [oauthSetupForm, setOAuthSetupForm] = useState({
    youtubeClientId: "",
    youtubeClientSecret: "",
    youtubeRedirectUri: typeof window !== "undefined" ? `${window.location.origin}${redirectPath}` : `http://localhost:5173${redirectPath}`,
    youtubeApiKey: "",
    youtubeChannelId: "",
    metaAppId: "",
    metaAppSecret: "",
    metaConfigId: "",
    metaGraphVersion: "v27.0",
    facebookPageId: "",
    facebookPageAccessToken: "",
    instagramBusinessAccountId: "",
    instagramAccessToken: "",
  });
  const [selectedProjectId, setSelectedProjectId] = useState(() => String(location.state?.projectId || "").trim());
  const handledOAuthCodeRef = useRef("");

  const { data: projectsRes } = useGetProjectsQuery({ type: "socialmedia", isActive: true, isDeleted: false, limit: 50 });
  const socialProjects = useMemo(() => {
    const raw = projectsRes?.data?.projects ?? (Array.isArray(projectsRes?.data) ? projectsRes.data : []);
    return Array.isArray(raw) ? raw : [];
  }, [projectsRes]);

  const activeProjectId = useMemo(
    () => selectedProjectId || socialProjects[0]?.id || socialProjects[0]?._id || "",
    [selectedProjectId, socialProjects],
  );

  const { data: overviewRes, isLoading, isFetching, error, refetch } = useGetSocialOverviewQuery({ projectId: activeProjectId || undefined });
  const { data: connectionsRes, refetch: refetchConnections } = useGetSocialConnectionsQuery({ projectId: activeProjectId || undefined });
  const { data: postsRes, refetch: refetchPosts } = useGetSocialPostsQuery({ projectId: activeProjectId || undefined, platform: fixedPlatform || undefined });
  const [triggerOAuthUrl, { isFetching: isGeneratingOAuth }] = useLazyGetSocialOAuthUrlQuery();
  const [connectOAuthCallback] = useConnectSocialOAuthCallbackMutation();
  const [disconnectConnection, { isLoading: isDisconnecting }] = useDisconnectSocialConnectionMutation();
  const [saveSocialCredentials, { isLoading: isSavingCreds }] = useSaveSocialCredentialsMutation();
  const [generateAiContent, { isLoading: isGeneratingAi }] = useGenerateSocialAiContentMutation();
  const [createPost, { isLoading: isCreating }] = useCreateSocialPostMutation();

  const overview = useMemo(() => overviewRes?.data || {}, [overviewRes]);
  const totals = useMemo(() => overview.summary?.totals || {}, [overview.summary]);
  const platformsMap = useMemo(() => overview.platforms || {}, [overview.platforms]);
  const oauthReady = useMemo(() => overview.oauthReady || {}, [overview.oauthReady]);
  const perPlatform = useMemo(() => overview.analytics?.perPlatform || {}, [overview.analytics]);
  const feedItems = useMemo(() => (Array.isArray(overview.feed) ? overview.feed : []), [overview.feed]);
  const savedPosts = useMemo(() => {
    const raw = postsRes?.data?.posts ?? postsRes?.data ?? [];
    return Array.isArray(raw) ? raw : [];
  }, [postsRes]);

  const allConnections = useMemo(() => {
    const raw = connectionsRes?.data?.connections ?? connectionsRes?.data ?? overview.connections ?? [];
    return Array.isArray(raw) ? raw : [];
  }, [connectionsRes, overview.connections]);

  const platformCfg = PLATFORM_MAP[activePlatform] || PLATFORMS[0];
  const platformConnections = useMemo(
    () => allConnections.filter((c) => String(c.platform || "").toLowerCase() === activePlatform),
    [allConnections, activePlatform],
  );
  const selectedAccount = useMemo(
    () => platformConnections.find((c) => (c.id || c._id) === creator.accountId) || platformConnections[0] || null,
    [platformConnections, creator.accountId],
  );

  const sidebarItems = useMemo(
    () =>
      PLATFORMS.map((p) => ({
        name: p.label,
        key: p.key,
        icon: p.icon,
        iconFill: "#ffffff",
        color: p.color,
        count:
          allConnections.filter((c) => String(c.platform || "").toLowerCase() === p.key).length ||
          feedItems.filter((f) => String(f.platform || "").toLowerCase() === p.key).length ||
          (platformsMap[p.key] ? 1 : 0),
      })),
    [allConnections, feedItems, platformsMap],
  );

  const handleSidebarClick = useCallback((item) => {
    const next = String(item?.key || item?.name || "facebook").toLowerCase();
    const valid = PLATFORM_MAP[next] ? next : "facebook";
    setSelectedPlatform(valid);
    setPlatformFilter(valid);
    setCreator((prev) => ({ ...prev, accountId: "", contentType: PLATFORM_MAP[valid].defaultFormat }));
    setCarouselIdx(0);
    setPage(1);
  }, []);

  const finalizeSocialOAuthCode = useCallback(
    async ({ platform, code, state }) => {
      if (!code || processedSocialOAuthCodes.has(code) || handledOAuthCodeRef.current === code) return;
      processedSocialOAuthCodes.add(code);
      handledOAuthCodeRef.current = code;
      try {
        await connectOAuthCallback({
          platform: platform || activePlatform,
          code,
          state,
          redirectUri: `${window.location.origin}/social`,
          projectId: activeProjectId || undefined,
        }).unwrap();
        showToast(`${PLATFORM_MAP[platform || activePlatform]?.label || "Social"} account connected!`, "success");
        refetch();
        refetchConnections();
        setSearchParams({}, { replace: true });
      } catch (err) {
        showToast(err?.data?.message || err?.message || "Failed to complete OAuth connection", "danger");
        setSearchParams({}, { replace: true });
      }
    },
    [connectOAuthCallback, activePlatform, activeProjectId, refetch, refetchConnections, setSearchParams],
  );

  useEffect(() => {
    const handlePayload = (payload) => {
      if (!payload) return;
      const { type, platform, code, state, error: oauthErr } = payload;
      if (type === "SOCIAL_OAUTH_CODE" && code) finalizeSocialOAuthCode({ platform, code, state });
      else if (type === "SOCIAL_OAUTH_SUCCESS") {
        showToast("Social account connected!", "success");
        refetch();
        refetchConnections();
      } else if (type === "SOCIAL_OAUTH_ERROR") showToast(oauthErr || "OAuth connection cancelled", "warning");
    };
    const onMessage = (event) => { if (event.origin === window.location.origin) handlePayload(event.data); };
    window.addEventListener("message", onMessage);
    let ch = null;
    if (typeof BroadcastChannel !== "undefined") {
      ch = new BroadcastChannel(SOCIAL_OAUTH_CHANNEL);
      ch.onmessage = (event) => handlePayload(event.data);
    }
    return () => {
      window.removeEventListener("message", onMessage);
      if (ch) ch.close();
    };
  }, [finalizeSocialOAuthCode, refetch, refetchConnections]);

  useEffect(() => {
    const oauthErr = searchParams.get("error_description") || searchParams.get("error");
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    let statePlatform = "";
    if (state) {
      try { statePlatform = JSON.parse(state)?.platform || ""; } catch { statePlatform = ""; }
    }
    const platformParam = searchParams.get("platform") || statePlatform || sessionStorage.getItem("social_oauth_platform") || activePlatform;
    const isPopup = Boolean((window.opener && window.opener !== window) || window.name === SOCIAL_OAUTH_POPUP_NAME);

    if (oauthErr) {
      if (isPopup && notifySocialParentOAuth({ type: "SOCIAL_OAUTH_ERROR", error: oauthErr })) return window.close();
      Promise.resolve().then(() => { showToast(oauthErr, "danger"); setSearchParams({}, { replace: true }); });
    } else if (code) {
      if (isPopup && notifySocialParentOAuth({ type: "SOCIAL_OAUTH_CODE", platform: platformParam, code, state })) return window.close();
      Promise.resolve().then(() => finalizeSocialOAuthCode({ platform: platformParam, code, state }));
    }
  }, [searchParams, activePlatform, finalizeSocialOAuthCode, setSearchParams]);

  const channelItems = useMemo(() => {
    const combined = [...feedItems, ...savedPosts].filter((it) => String(it?.platform || "").toLowerCase() === activePlatform);
    const seen = new Set();
    return combined.filter((it) => {
      const k = String(it.externalId || it.permalink || it.id || it._id || `${it.title}-${it.publishedAt}`);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [feedItems, savedPosts, activePlatform]);

  const query = search.trim().toLowerCase();
  const feedRows = useMemo(
    () =>
      feedItems
        .filter((item) => {
          if (platformFilter !== "all" && String(item.platform || "").toLowerCase() !== platformFilter) return false;
          if (!query) return true;
          return ["title", "caption", "platform", "contentType"].some((k) => String(item[k] || "").toLowerCase().includes(query));
        })
        .map((it) => ({
          ...it,
          platformLabel: String(it.platform || "").toUpperCase(),
          views: formatNum(it.metrics?.views),
          likes: formatNum(it.metrics?.likes),
          comments: formatNum(it.metrics?.comments),
          engagement: formatNum(it.metrics?.engagement),
          publishedLabel: it.publishedAt ? formatDate(it.publishedAt) : "-",
        })),
    [feedItems, platformFilter, query],
  );

  const platformAnalyticsRows = useMemo(
    () =>
      (fixedPlatform ? [platformCfg] : PLATFORMS).map((p) => {
        const m = perPlatform[p.key]?.metrics || {};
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
    [perPlatform, platformsMap, fixedPlatform, platformCfg],
  );

  const analyticsChart = useMemo(() => {
    const targetPlatforms = fixedPlatform ? [platformCfg] : PLATFORMS;
    return {
      series: [
        { name: "Views", data: targetPlatforms.map((p) => Number(perPlatform[p.key]?.metrics?.views || 0)) },
        { name: "Reach", data: targetPlatforms.map((p) => Number(perPlatform[p.key]?.metrics?.reach || 0)) },
        { name: "Impressions", data: targetPlatforms.map((p) => Number(perPlatform[p.key]?.metrics?.impressions || 0)) },
        { name: "Engagement", data: targetPlatforms.map((p) => Number(perPlatform[p.key]?.metrics?.engagement || 0)) },
      ],
      options: {
        chart: { type: "bar", toolbar: { show: false } },
        plotOptions: { bar: { horizontal: false, columnWidth: "52%", borderRadius: 4 } },
        dataLabels: { enabled: false },
        xaxis: { categories: targetPlatforms.map((p) => p.label) },
        colors: ["#ef4444", "#3b82f6", "#8b5cf6", "#10b981"],
        legend: { position: "top" },
      },
    };
  }, [perPlatform, fixedPlatform, platformCfg]);

  const handleRefresh = useCallback(async () => {
    await Promise.all([refetch(), refetchConnections(), refetchPosts()]);
    showToast("Social channels refreshed", "success");
  }, [refetch, refetchConnections, refetchPosts]);

  const handleOAuthConnect = useCallback(
    async (platform, opts = {}) => {
      const targetPlatform = platform || activePlatform;
      sessionStorage.setItem("social_oauth_platform", targetPlatform);
      try {
        const res = await triggerOAuthUrl({
          platform: targetPlatform,
          projectId: activeProjectId || undefined,
          handle: opts.handle || undefined,
          clientProfile: opts.clientProfile || undefined,
          redirectUri: `${window.location.origin}/social`,
        }).unwrap();
        if (res?.data?.connection) {
          showToast(`${PLATFORM_MAP[targetPlatform]?.label || targetPlatform} account connected`, "success");
          setConnectHandle("");
          refetch();
          refetchConnections();
          return;
        }
        const url = res?.data?.url || res?.url;
        if (!url) return showToast("OAuth URL could not be generated by social-service", "warning");
        const left = Math.max(0, Math.round((window.screen.width - 560) / 2));
        const top = Math.max(0, Math.round((window.screen.height - 680) / 2));
        const popup = window.open(url, SOCIAL_OAUTH_POPUP_NAME, `width=560,height=680,left=${left},top=${top},scrollbars=yes,resizable=yes`);
        if (!popup) window.location.assign(url);
      } catch (err) {
        setShowOAuthSetup(true);
        showToast(err?.data?.message || `Configure ${targetPlatform} OAuth credentials below`, "warning");
      }
    },
    [triggerOAuthUrl, activePlatform, activeProjectId, refetch, refetchConnections],
  );

  const handleSaveOAuthSetup = useCallback(
    async (connectAfter = false) => {
      try {
        const payload = {
          projectId: activeProjectId || undefined,
          platform: activePlatform,
          ...(activePlatform === "youtube"
            ? {
                youtubeClientId: oauthSetupForm.youtubeClientId,
                youtubeClientSecret: oauthSetupForm.youtubeClientSecret,
                youtubeRedirectUri: oauthSetupForm.youtubeRedirectUri,
                youtubeApiKey: oauthSetupForm.youtubeApiKey,
                youtubeChannelId: oauthSetupForm.youtubeChannelId,
              }
            : {
                metaAppId: oauthSetupForm.metaAppId,
                metaAppSecret: oauthSetupForm.metaAppSecret,
                metaConfigId: oauthSetupForm.metaConfigId,
                metaGraphVersion: oauthSetupForm.metaGraphVersion || "v27.0",
                facebookPageId: oauthSetupForm.facebookPageId,
                facebookPageAccessToken: oauthSetupForm.facebookPageAccessToken,
                instagramBusinessAccountId: oauthSetupForm.instagramBusinessAccountId,
                instagramAccessToken: oauthSetupForm.instagramAccessToken,
              }),
        };
        const res = await saveSocialCredentials(payload).unwrap();
        if (res?.data?.savedProjectId && !selectedProjectId) setSelectedProjectId(res.data.savedProjectId);
        showToast(`${platformCfg.label} credentials saved`, "success");
        setShowOAuthSetup(false);
        await Promise.all([refetch(), refetchConnections()]);
        if (connectAfter) handleOAuthConnect(activePlatform, { clientProfile: connectProfile });
      } catch (err) {
        showToast(err?.data?.message || err?.message || "Failed to save OAuth credentials", "danger");
      }
    },
    [activeProjectId, activePlatform, oauthSetupForm, saveSocialCredentials, selectedProjectId, platformCfg.label, refetch, refetchConnections, handleOAuthConnect, connectProfile],
  );

  const handleDisconnect = useCallback(
    async (conn) => {
      const id = conn?.id || conn?._id;
      if (!id) return;
      try {
        await disconnectConnection({ id, projectId: activeProjectId || undefined }).unwrap();
        showToast("Disconnected social account", "info");
      } catch (err) {
        showToast(err?.data?.message || "Failed to disconnect account", "danger");
      }
    },
    [disconnectConnection, activeProjectId],
  );

  const handleGenerateAi = useCallback(async () => {
    if (!creator.aiPrompt.trim()) return showToast("Describe your post idea first", "warning");
    try {
      const res = await generateAiContent({
        platform: activePlatform,
        contentType: creator.contentType,
        prompt: creator.aiPrompt.trim(),
        tone: creator.aiTone,
        projectId: activeProjectId || undefined,
      }).unwrap();
      const generated = res?.data || res || {};
      setCreator((prev) => ({
        ...prev,
        title: generated.title || prev.title,
        caption: generated.caption || prev.caption,
        hashtags: Array.isArray(generated.hashtags) ? generated.hashtags.map(normalizeHashtag).filter(Boolean) : prev.hashtags,
      }));
      showToast("AI content generated!", "success");
    } catch (err) {
      showToast(err?.data?.message || "AI generator endpoint unavailable on social-service", "warning");
    }
  }, [creator.aiPrompt, creator.aiTone, creator.contentType, activePlatform, activeProjectId, generateAiContent]);

  const handleDragFileChange = useCallback(async (filesKey, srcKey, files) => {
    if (!files?.length) return setCreator((p) => ({ ...p, [filesKey]: [], [srcKey]: "" }));
    const list = Array.from(files);
    const first = list[0];
    const src = first instanceof Blob ? await fileToBase64(first) : String(first || "");
    setCreator((p) => ({ ...p, [filesKey]: list, [srcKey]: src }));
  }, []);

  const handleCreatorSubmit = useCallback(
    async (mode, onSuccess) => {
      const hashtags = (creator.hashtags || []).map(normalizeHashtag).filter(Boolean);
      const fullCaption = [creator.caption.trim(), hashtags.join(" ")].filter(Boolean).join("\n\n");
      const slides = creator.carouselUrls || [];
      const isCarousel = creator.contentType === "carousel";

      if (isCarousel && slides.length < 2) return showToast("Carousel requires at least 2 images", "warning");
      if (!isCarousel && creator.contentType !== "post" && !creator.mediaSrc) return showToast("Please upload a media file for this post format", "warning");
      if ((activePlatform === "youtube" || creator.contentType === "video" || creator.contentType === "short") && !creator.title.trim()) {
        return showToast("Please enter a video title", "warning");
      }

      try {
        await createPost({
          platform: activePlatform,
          contentType: creator.contentType,
          title: creator.title.trim(),
          caption: fullCaption,
          hashtags,
          mediaUrl: isCarousel ? slides[0] || "" : creator.mediaSrc,
          mediaUrls: isCarousel ? slides : [],
          coverUrl: creator.coverSrc || undefined,
          privacyStatus: creator.privacyStatus || "public",
          connectionId: selectedAccount?.id || selectedAccount?._id || undefined,
          clientProfile: creator.clientProfile,
          projectId: activeProjectId || undefined,
          scheduledAt: creator.scheduledAt || null,
          status: mode === "draft" ? "draft" : undefined,
          requireApproval: mode === "approval",
          publishNow: mode === "publish_now",
        }).unwrap();
        showToast(mode === "publish_now" ? `Published to ${platformCfg.label}` : mode === "draft" ? "Saved as draft" : "Submitted for approval", "success");
        setCreator((prev) => ({
          ...createInitialCreator(activePlatform),
          accountId: prev.accountId,
          clientProfile: prev.clientProfile,
          contentType: prev.contentType,
        }));
        await Promise.all([refetch(), refetchPosts()]);
        onSuccess?.();
      } catch (err) {
        showToast(err?.data?.message || err?.message || "Failed to publish/save post", "danger");
      }
    },
    [creator, activePlatform, selectedAccount, activeProjectId, createPost, platformCfg.label, refetch, refetchPosts],
  );

  const projectOptions = useMemo(() => socialProjects.map((p) => ({ value: p.id || p._id, label: `${p.id ? `${p.id} • ` : ""}${p.title}` })), [socialProjects]);
  const accountOptions = useMemo(
    () =>
      platformConnections.length
        ? platformConnections.map((c) => ({ label: `${c.handle || c.username || c.name} (${c.displayName || c.name || platformCfg.label})`, value: c.id || c._id || c.handle }))
        : [{ label: `No connected ${platformCfg.label} account`, value: "" }],
    [platformConnections, platformCfg.label],
  );

  return {
    activePlatform,
    activeTab,
    setActiveTab,
    platformFilter,
    setPlatformFilter,
    search,
    setSearch,
    page,
    setPage,
    creator,
    setCreator,
    carouselIdx,
    setCarouselIdx,
    connectHandle,
    setConnectHandle,
    connectProfile,
    setConnectProfile,
    showOAuthSetup,
    setShowOAuthSetup,
    oauthSetupForm,
    setOAuthSetupForm,
    activeProjectId,
    setSelectedProjectId,
    projectOptions,
    overview,
    totals,
    platformsMap,
    oauthReady,
    perPlatform,
    platformCfg,
    platformConnections,
    selectedAccount,
    accountOptions,
    previewHandle: selectedAccount?.handle || selectedAccount?.username || `${activePlatform}.channel`,
    sidebarItems,
    channelItems,
    feedRows,
    platformAnalyticsRows,
    analyticsChart,
    apiError: error?.data?.message || (typeof error?.data === "string" ? error.data : ""),
    isLoading,
    isFetching,
    isGeneratingOAuth,
    isDisconnecting,
    isSavingCreds,
    isGeneratingAi,
    isCreating,
    isVideoFormat: ["reel", "video", "short"].includes(creator.contentType),
    isCarouselFormat: creator.contentType === "carousel",
    handleSidebarClick,
    handleRefresh,
    handleOAuthConnect,
    handleSaveOAuthSetup,
    handleDisconnect,
    handleGenerateAi,
    handleDragFileChange,
    handleCreatorSubmit,
  };
};
