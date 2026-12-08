import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import Chart from "react-apexcharts";
import MainLayout from "../../../components/layout/sections/MainLayout";
import Button from "../../../components/common/Button";
import Badge from "../../../components/common/Badge";
import Icon from "../../../components/common/Icon";
import Fields from "../../../components/forms/Fields";
import { fileToBase64, formatDate, showToast } from "../../../utils";
import { useGetProjectsQuery } from "../../../api/endpoints/projectApi";
import {
  useConnectSocialOAuthCallbackMutation,
  useCreateSocialPostMutation,
  useDisconnectSocialConnectionMutation,
  useGenerateSocialAiContentMutation,
  useGetSocialConnectionsQuery,
  useGetSocialOverviewQuery,
  useLazyGetSocialOAuthUrlQuery,
  useSaveSocialCredentialsMutation,
} from "../../../api/endpoints/socialApi";

const TILE_THEMES = ["bg-light-danger text-danger", "bg-light-info text-info", "bg-light-warning text-warning"];

const PLATFORMS = [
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

const PLATFORM_MAP = Object.fromEntries(PLATFORMS.map((p) => [p.key, p]));
const PLATFORM_OPTIONS = [{ label: "All Platforms", value: "all" }, ...PLATFORMS.map((p) => ({ label: p.label, value: p.key }))];
const AI_TONE_OPTIONS = ["Editorial & Warm", "Professional & Crisp", "Playful & Bold", "Educational & Clear", "Promotional & Direct"].map((t) => ({ label: t, value: t }));
const CLIENT_PROFILES = ["Workspace Default", "Workspace Shared"].map((v) => ({ label: v, value: v }));
const PRIVACY_OPTIONS = [
  { label: "Public", value: "public" },
  { label: "Unlisted", value: "unlisted" },
  { label: "Private", value: "private" },
];

const FEED_COLUMNS = [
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

const ANALYTICS_COLUMNS = [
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

const formatNum = (val) => Number(val || 0).toLocaleString();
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
      /* ignore BroadcastChannel errors */
    }
  }
  return false;
};
const normalizeHashtag = (t) => {
  const clean = String(t || "").trim().replace(/^#+/, "").replace(/\s+/g, "");
  return clean ? `#${clean}` : "";
};

const createInitialCreator = (platformKey = "facebook") => ({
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

const Card = memo(({ children, className = "", style }) => (
  <div className={`bg-white border-ec rounded-10 p-16 d-shadow ${className}`.trim()} style={{ boxSizing: "border-box", ...style }}>
    {children}
  </div>
));
Card.displayName = "Card";

const LivePreviewCard = memo(({ platformCfg, activePlatform, creator, previewHandle, carouselIdx, onCarouselStep }) => {
  const slides = creator.carouselUrls || [];
  const safeSlideIdx = slides.length ? Math.min(carouselIdx, slides.length - 1) : 0;
  const isVideo = ["reel", "video", "short"].includes(creator.contentType);
  const isStory = creator.contentType === "story";
  const isCarousel = creator.contentType === "carousel";
  const previewImg = isCarousel ? slides[safeSlideIdx] || "" : isVideo ? creator.coverSrc : creator.mediaSrc;
  const handle = previewHandle.replace(/^@/, "");
  const formattedTags = (creator.hashtags || []).map(normalizeHashtag).filter(Boolean);

  return (
    <Card className="flex flex-column items-center gap-12" style={{ width: "360px", flexGrow: 1, maxWidth: "420px" }}>
      <div className="text-center">
        <h4 className="small-text font-700 text-dark">Live {platformCfg.label} Preview</h4>
        <p className="mini-text text-gray mt-2">
          Real-time mobile rendering for {String(creator.contentType || "").toUpperCase()} format
        </p>
      </div>

      <div className="w-full border-ec rounded-10 overflow-hidden bg-white">
        <div className="flex items-center justify-between p-10">
          <div className="flex items-center gap-8">
            <div className="rounded-full center-div text-white font-700 mini-text" style={{ width: "28px", height: "28px", backgroundColor: platformCfg.color }}>
              <Icon name={platformCfg.icon} width="14" height="14" fill="#ffffff" />
            </div>
            <div>
              <p className="mini-text font-700 text-dark">@{handle}</p>
              <p className="mini-text text-gray" style={{ fontSize: "10px" }}>
                {isStory ? `24h ${platformCfg.label} Story Preview` : `${platformCfg.label} Preview`}
              </p>
            </div>
          </div>
          <span className="px-8 py-2 rounded-5 mini-text font-600 bg-forth text-dark border-ec">
            {String(creator.contentType || "").toUpperCase()}
          </span>
        </div>

        <div
          className="relative w-full center-div overflow-hidden"
          style={{
            backgroundColor: isVideo ? "#0b1120" : "#f3f4f6",
            minHeight: isStory ? "340px" : isVideo ? "300px" : "250px",
            aspectRatio: isStory || isVideo ? "9/13" : "1/1",
          }}
        >
          {isVideo ? (
            <>
              {previewImg && (
                <img src={previewImg} alt="Cover preview" className="w-full h-full" style={{ objectFit: "cover", opacity: 0.45, position: "absolute", inset: 0 }} />
              )}
              <div className="relative flex flex-column items-center gap-8 text-white">
                <div className="rounded-full center-div" style={{ width: "44px", height: "44px", backgroundColor: "rgba(255,255,255,0.18)" }}>
                  <Icon name="Film" width="20" height="20" color="#ffffff" />
                </div>
                <span className="px-10 py-4 rounded-20 mini-text font-600" style={{ backgroundColor: "rgba(0,0,0,0.55)" }}>
                  {creator.mediaSrc ? `${creator.contentType === "short" ? "Short" : "Video"} Ready` : "Add Video File"}
                </span>
              </div>
            </>
          ) : previewImg ? (
            <img src={previewImg} alt="Post preview" className="w-full h-full" style={{ objectFit: "cover" }} />
          ) : (
            <div className="flex flex-column items-center gap-6 text-gray">
              <Icon name="Image" width="28" height="28" />
              <span className="mini-text">Media preview appears here</span>
            </div>
          )}

          {isCarousel && slides.length > 0 && (
            <>
              <span className="mini-text font-600 text-white px-8 py-2 rounded-20" style={{ position: "absolute", top: "10px", right: "10px", backgroundColor: "rgba(0,0,0,0.65)" }}>
                {safeSlideIdx + 1}/{slides.length}
              </span>
              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => onCarouselStep(-1, slides.length)}
                    className="rounded-full border-0 center-div text-white cursor-pointer"
                    style={{ position: "absolute", left: "8px", width: "26px", height: "26px", backgroundColor: "rgba(0,0,0,0.55)" }}
                  >
                    <Icon name="ChevronLeft" width="14" height="14" color="#ffffff" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onCarouselStep(1, slides.length)}
                    className="rounded-full border-0 center-div text-white cursor-pointer"
                    style={{ position: "absolute", right: "8px", width: "26px", height: "26px", backgroundColor: "rgba(0,0,0,0.55)" }}
                  >
                    <Icon name="ChevronRight" width="14" height="14" color="#ffffff" />
                  </button>
                </>
              )}
            </>
          )}

          {isStory && (
            <div
              className="px-16 py-8 rounded-10 small-text font-600 text-dark text-center"
              style={{ position: "absolute", bottom: "14px", left: "14px", right: "14px", backgroundColor: "rgba(255,255,255,0.92)" }}
            >
              Interactive Story Sticker Preview
            </div>
          )}
        </div>

        {!isStory && (
          <div className="p-12 flex flex-column gap-6">
            <div className="flex items-center justify-between text-dark">
              <div className="flex items-center gap-10">
                <Icon name="Heart" width="16" height="16" />
                <Icon name="Reviews" width="16" height="16" />
                <Icon name="Send" width="16" height="16" />
              </div>
              <Icon name="Bookmark" width="16" height="16" />
            </div>
            {creator.title.trim() && activePlatform === "youtube" && <p className="small-text font-700 text-dark">{creator.title}</p>}
            <p className="mini-text text-dark" style={{ lineHeight: 1.45, wordBreak: "break-word" }}>
              <strong className="mr-4">@{handle}</strong>
              {creator.caption.trim() || `Your AI-crafted ${platformCfg.label} caption will appear here...`}
            </p>
            {formattedTags.length > 0 && <p className="mini-text" style={{ color: "#2563eb" }}>{formattedTags.join(" ")}</p>}
          </div>
        )}
      </div>
    </Card>
  );
});
LivePreviewCard.displayName = "LivePreviewCard";

const Social = () => {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activePlatform, setActivePlatform] = useState("facebook");
  const [activeTab, setActiveTab] = useState("creator");
  const [platformFilter, setPlatformFilter] = useState("facebook");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [creator, setCreator] = useState(() => createInitialCreator("facebook"));
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [connectHandle, setConnectHandle] = useState("");
  const [connectProfile, setConnectProfile] = useState("Workspace Shared");
  const [showOAuthSetup, setShowOAuthSetup] = useState(false);
  const [oauthSetupForm, setOAuthSetupForm] = useState({
    youtubeClientId: "",
    youtubeClientSecret: "",
    youtubeRedirectUri: typeof window !== "undefined" ? `${window.location.origin}/social` : "http://localhost:5173/social",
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
    [selectedProjectId, socialProjects]
  );

  const { data: overviewRes, isLoading, isFetching, error, refetch } = useGetSocialOverviewQuery({ projectId: activeProjectId || undefined });
  const { data: connectionsRes, refetch: refetchConnections } = useGetSocialConnectionsQuery({ projectId: activeProjectId || undefined });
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

  const allConnections = useMemo(() => {
    const raw = connectionsRes?.data?.connections ?? connectionsRes?.data ?? overview.connections ?? [];
    return Array.isArray(raw) ? raw : [];
  }, [connectionsRes, overview.connections]);

  const platformCfg = PLATFORM_MAP[activePlatform] || PLATFORMS[0];
  const platformConnections = useMemo(
    () => allConnections.filter((c) => String(c.platform || "").toLowerCase() === activePlatform),
    [allConnections, activePlatform]
  );

  const selectedAccount = useMemo(
    () => platformConnections.find((c) => (c.id || c._id) === creator.accountId) || platformConnections[0] || null,
    [platformConnections, creator.accountId]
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
    [allConnections, feedItems, platformsMap]
  );

  const handleSidebarClick = useCallback((item) => {
    const next = String(item?.key || item?.name || "facebook").toLowerCase();
    const valid = PLATFORM_MAP[next] ? next : "facebook";
    setActivePlatform(valid);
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
    [connectOAuthCallback, activePlatform, activeProjectId, refetch, refetchConnections, setSearchParams]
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
      } else if (type === "SOCIAL_OAUTH_ERROR") {
        showToast(oauthErr || "OAuth connection cancelled", "warning");
      }
    };

    const onMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      handlePayload(event.data);
    };
    window.addEventListener("message", onMessage);

    let channel = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(SOCIAL_OAUTH_CHANNEL);
      channel.onmessage = (event) => handlePayload(event.data);
    }

    return () => {
      window.removeEventListener("message", onMessage);
      if (channel) channel.close();
    };
  }, [finalizeSocialOAuthCode, refetch, refetchConnections]);

  useEffect(() => {
    const oauthErr = searchParams.get("error_description") || searchParams.get("error");
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    let statePlatform = "";
    if (state) {
      try {
        statePlatform = JSON.parse(state)?.platform || "";
      } catch {
        statePlatform = "";
      }
    }
    const platformParam =
      searchParams.get("platform") ||
      statePlatform ||
      sessionStorage.getItem("social_oauth_platform") ||
      activePlatform;
    const isPopup = Boolean((window.opener && window.opener !== window) || window.name === SOCIAL_OAUTH_POPUP_NAME);

    if (oauthErr) {
      if (isPopup && notifySocialParentOAuth({ type: "SOCIAL_OAUTH_ERROR", error: oauthErr })) {
        window.close();
        return;
      }
      Promise.resolve().then(() => {
        showToast(oauthErr, "danger");
        setSearchParams({}, { replace: true });
      });
    } else if (code) {
      if (isPopup && notifySocialParentOAuth({ type: "SOCIAL_OAUTH_CODE", platform: platformParam, code, state })) {
        window.close();
        return;
      }
      Promise.resolve().then(() => finalizeSocialOAuthCode({ platform: platformParam, code, state }));
    }
  }, [searchParams, activePlatform, finalizeSocialOAuthCode, setSearchParams]);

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
    [feedItems, platformFilter, query]
  );

  const platformAnalyticsRows = useMemo(
    () =>
      PLATFORMS.map((p) => {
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
    [perPlatform, platformsMap]
  );

  const analyticsChart = useMemo(
    () => ({
      series: [
        { name: "Views", data: PLATFORMS.map((p) => Number(perPlatform[p.key]?.metrics?.views || 0)) },
        { name: "Reach", data: PLATFORMS.map((p) => Number(perPlatform[p.key]?.metrics?.reach || 0)) },
        { name: "Impressions", data: PLATFORMS.map((p) => Number(perPlatform[p.key]?.metrics?.impressions || 0)) },
        { name: "Engagement", data: PLATFORMS.map((p) => Number(perPlatform[p.key]?.metrics?.engagement || 0)) },
      ],
      options: {
        chart: { type: "bar", toolbar: { show: false } },
        plotOptions: { bar: { horizontal: false, columnWidth: "52%", borderRadius: 4 } },
        dataLabels: { enabled: false },
        xaxis: { categories: PLATFORMS.map((p) => p.label) },
        colors: ["#ef4444", "#3b82f6", "#8b5cf6", "#10b981"],
        legend: { position: "top" },
      },
    }),
    [perPlatform]
  );

  const handleRefresh = useCallback(async () => {
    await Promise.all([refetch(), refetchConnections()]);
    showToast("Social channels refreshed", "success");
  }, [refetch, refetchConnections]);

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
        const popup = window.open(url, "social_oauth_connect", `width=560,height=680,left=${left},top=${top},scrollbars=yes,resizable=yes`);
        if (!popup) window.location.assign(url);
      } catch (err) {
        setShowOAuthSetup(true);
        showToast(err?.data?.message || `Configure ${targetPlatform} OAuth credentials below`, "warning");
      }
    },
    [triggerOAuthUrl, activePlatform, activeProjectId, refetch, refetchConnections]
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
        if (res?.data?.savedProjectId && !selectedProjectId) {
          setSelectedProjectId(res.data.savedProjectId);
        }
        showToast(`${platformCfg.label} credentials saved`, "success");
        setShowOAuthSetup(false);
        await Promise.all([refetch(), refetchConnections()]);
        if (connectAfter) {
          handleOAuthConnect(activePlatform, { clientProfile: connectProfile });
        }
      } catch (err) {
        showToast(err?.data?.message || err?.message || "Failed to save OAuth credentials", "danger");
      }
    },
    [
      activeProjectId,
      activePlatform,
      oauthSetupForm,
      saveSocialCredentials,
      selectedProjectId,
      platformCfg.label,
      refetch,
      refetchConnections,
      handleOAuthConnect,
      connectProfile,
    ]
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
    [disconnectConnection, activeProjectId]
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
    if (!files?.length) {
      setCreator((p) => ({ ...p, [filesKey]: [], [srcKey]: "" }));
      return;
    }
    const list = Array.from(files);
    const first = list[0];
    const src = first instanceof Blob ? await fileToBase64(first) : String(first || "");
    setCreator((p) => ({ ...p, [filesKey]: list, [srcKey]: src }));
  }, []);

  const handleCreatorSubmit = useCallback(
    async (mode) => {
      const hashtags = (creator.hashtags || []).map(normalizeHashtag).filter(Boolean);
      const fullCaption = [creator.caption.trim(), hashtags.join(" ")].filter(Boolean).join("\n\n");
      const slides = creator.carouselUrls || [];
      const isCarousel = creator.contentType === "carousel";

      if (isCarousel && slides.length < 2) return showToast("Carousel requires at least 2 images", "warning");
      if (!isCarousel && creator.contentType !== "post" && !creator.mediaSrc) {
        return showToast("Please upload a media file for this post format", "warning");
      }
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
        showToast(
          mode === "publish_now" ? `Published to ${platformCfg.label}` : mode === "draft" ? "Saved as draft" : "Submitted for approval",
          "success"
        );
        setCreator((prev) => ({
          ...createInitialCreator(activePlatform),
          accountId: prev.accountId,
          clientProfile: prev.clientProfile,
          contentType: prev.contentType,
        }));
        refetch();
      } catch (err) {
        showToast(err?.data?.message || err?.message || "Failed to publish/save post", "danger");
      }
    },
    [creator, activePlatform, selectedAccount, activeProjectId, createPost, platformCfg.label, refetch]
  );

  const tabs = useMemo(
    () => [
      { name: "Content Creator", value: "creator", icon: "Plus" },
      { name: "OAuth Connections", value: "connections", count: platformConnections.length, icon: "Shield" },
      { name: "Published Feed", value: "feed", count: feedRows.length, icon: "Media" },
      { name: "Analytics", value: "analytics", icon: "Analytic" },
    ],
    [platformConnections.length, feedRows.length]
  );

  const activeTable = useMemo(() => {
    if (activeTab === "feed") {
      return {
        title: `${platformCfg.label} Published Posts`,
        subtitle: "Live content fetched across connected social channels",
        data: feedRows,
        columns: FEED_COLUMNS,
        placeholder: "Search published posts by title, caption, or platform...",
      };
    }
    if (activeTab === "analytics") {
      return {
        title: "Platform Metrics Breakdown",
        subtitle: "Views, likes, comments, shares, reach, impressions & engagement",
        data: platformAnalyticsRows,
        columns: ANALYTICS_COLUMNS,
        placeholder: "Search platform analytics...",
      };
    }
    return null;
  }, [activeTab, platformCfg.label, feedRows, platformAnalyticsRows]);

  const projectOptions = useMemo(
    () => socialProjects.map((p) => ({ value: p.id || p._id, label: `${p.id ? `${p.id} • ` : ""}${p.title}` })),
    [socialProjects]
  );

  const apiError = error?.data?.message || (typeof error?.data === "string" ? error.data : "");

  const quickAction = useMemo(
    () => (
      <div className="flex items-center gap-8" style={{ flexWrap: "nowrap" }}>
        {projectOptions.length > 0 && (
          <div style={{ width: "220px", minWidth: "170px", flexShrink: 0 }}>
            <Fields type="select" value={activeProjectId} onChange={setSelectedProjectId} options={projectOptions} />
          </div>
        )}
        <div style={{ flexShrink: 0 }}>
          <Badge variant="status" theme={apiError ? "danger" : overview.configured ? "success" : "warning"} text={apiError ? "Error" : overview.configured ? "Connected" : "Setup Needed"} />
        </div>
        <Button
          version="v2"
          variant="outline"
          border="primary"
          color="primary"
          icon={isFetching ? "Loading" : "Refresh"}
          text={isFetching ? "Syncing..." : "Refresh"}
          onClick={handleRefresh}
          disabled={isFetching}
          style={{ whiteSpace: "nowrap", flexShrink: 0 }}
        />
        <Button
          version="v2"
          bg="primary"
          color="white"
          icon="Plus"
          text="Create Post"
          onClick={() => setActiveTab("creator")}
          style={{ whiteSpace: "nowrap", flexShrink: 0 }}
        />
      </div>
    ),
    [projectOptions, activeProjectId, apiError, overview.configured, isFetching, handleRefresh]
  );

  const accountOptions = useMemo(
    () =>
      platformConnections.length
        ? platformConnections.map((c) => ({
            label: `${c.handle || c.username || c.name} (${c.displayName || c.name || platformCfg.label})`,
            value: c.id || c._id || c.handle,
          }))
        : [{ label: `No connected ${platformCfg.label} account`, value: "" }],
    [platformConnections, platformCfg.label]
  );

  const previewHandle = selectedAccount?.handle || selectedAccount?.username || `${activePlatform}.channel`;
  const isVideoFormat = ["reel", "video", "short"].includes(creator.contentType);
  const isCarouselFormat = creator.contentType === "carousel";
  const hideFilterBar = activeTab === "creator" || activeTab === "connections";

  return (
    <MainLayout
      entityName="Social"
      itemName="posts"
      sidebarTitle="Social Channels"
      sidebarItems={sidebarItems}
      selectedSidebarItem={platformCfg.label}
      onSidebarItemClick={handleSidebarClick}
      showSidebar={true}
      headerIcon="Paperclip"
      headerTitle="Social Media Studio"
      headerSub="Create AI captions, connect OAuth channels, publish posts & track analytics across Facebook, Instagram & YouTube"
      quickAction={quickAction}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={(t) => {
        setActiveTab(t);
        setPage(1);
      }}
      showFilters={!hideFilterBar}
      showFilterBar={!hideFilterBar}
      filterDescription="Filter published posts and analytics by platform or keyword"
      filterFields={[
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
      ]}
      showStatusFilter={false}
      hasActiveFilters={Boolean(query || platformFilter !== activePlatform)}
      onClearAllFilters={() => {
        setSearch("");
        setPlatformFilter(activePlatform);
        setPage(1);
      }}
      showTable={Boolean(activeTable)}
      tableTitle={activeTable?.title}
      tableSubtitle={activeTable?.subtitle}
      data={activeTable?.data || []}
      columns={activeTable?.columns || []}
      loading={isLoading}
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

        {activeTab === "creator" && (
          <div className="flex flex-column gap-12">
            <div>
              <h3 className="head-text font-700 text-dark">Content Creator</h3>
              <p className="mini-text text-gray mt-2">
                Generate AI captions &amp; publish {platformCfg.formats} on {platformCfg.label} with live preview
              </p>
            </div>

            <div className="flex flex-wrap gap-16 items-start">
              <Card className="flex-1 flex flex-column gap-14" style={{ minWidth: "360px", flexBasis: "58%" }}>
                <div className="grid-cols-2 sm-grid-cols-1 gap-12">
                  <Fields
                    type="select"
                    label={platformCfg.accountLabel}
                    value={selectedAccount?.id || selectedAccount?._id || creator.accountId}
                    onChange={(val) => setCreator((p) => ({ ...p, accountId: val }))}
                    options={accountOptions}
                  />
                  <Fields
                    type="select"
                    label="Client Brand Profile"
                    value={creator.clientProfile}
                    onChange={(val) => setCreator((p) => ({ ...p, clientProfile: val }))}
                    options={CLIENT_PROFILES}
                  />
                </div>

                <div className="flex flex-column gap-6">
                  <label className="mini-text font-500 text-gray">Post Format</label>
                  <div className={`grid-cols-${platformCfg.formatOptions.length} sm-grid-cols-2 gap-8`}>
                    {platformCfg.formatOptions.map((fmt) => {
                      const active = creator.contentType === fmt.value;
                      return (
                        <button
                          key={fmt.value}
                          type="button"
                          onClick={() => setCreator((p) => ({ ...p, contentType: fmt.value }))}
                          className={`flex items-center justify-center gap-6 px-10 py-10 rounded-10 small-text font-600 cursor-pointer ${
                            active ? "text-white border-0" : "bg-white text-dark border-ec"
                          }`}
                          style={active ? { backgroundColor: "#4f46e5" } : undefined}
                        >
                          <Icon name={fmt.icon} width="14" height="14" />
                          <span>{fmt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-10 p-14 flex flex-column gap-10" style={{ backgroundColor: "#f5f7ff", border: "1px solid #e0e7ff" }}>
                  <div className="flex items-center justify-between gap-10 flex-wrap">
                    <div className="flex items-center gap-6" style={{ color: "#4338ca" }}>
                      <Icon name="Sparkles" width="15" height="15" />
                      <span className="small-text font-600">AI Content Generator</span>
                    </div>
                    <div style={{ width: "210px", flexShrink: 0 }}>
                      <Fields type="select" value={creator.aiTone} onChange={(val) => setCreator((p) => ({ ...p, aiTone: val }))} options={AI_TONE_OPTIONS} />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-8 items-center">
                    <div style={{ flex: 1, minWidth: "240px" }}>
                      <Fields
                        type="text"
                        value={creator.aiPrompt}
                        onChange={(val) => setCreator((p) => ({ ...p, aiPrompt: val }))}
                        placeholder="Describe your post idea (e.g. 3 morning hydration rituals for glowing skin)"
                      />
                    </div>
                    <Button version="v2" bg="#4f46e5" color="white" text={isGeneratingAi ? "Generating..." : "Generate with AI"} disabled={isGeneratingAi} onClick={handleGenerateAi} style={{ whiteSpace: "nowrap" }} />
                  </div>
                </div>

                <Fields
                  type="text"
                  label={activePlatform === "youtube" ? "Video Title" : "Post Title"}
                  value={creator.title}
                  onChange={(val) => setCreator((p) => ({ ...p, title: val }))}
                  placeholder={activePlatform === "youtube" ? "Enter YouTube video or Short title" : "Internal campaign or post title"}
                />

                <div className="flex flex-column gap-4">
                  <div className="flex items-center justify-between">
                    <span className="mini-text font-500 text-gray">{activePlatform === "youtube" ? "Description" : "Caption"}</span>
                    <span className="mini-text text-gray">{creator.caption.length}/{platformCfg.maxCaption}</span>
                  </div>
                  <Fields
                    type="textarea"
                    rows={4}
                    maxLength={platformCfg.maxCaption}
                    value={creator.caption}
                    onChange={(val) => setCreator((p) => ({ ...p, caption: val }))}
                    placeholder={`Write a compelling ${platformCfg.label} ${activePlatform === "youtube" ? "description" : "caption"}...`}
                  />
                </div>

                <Fields
                  type="bulk-badge"
                  label="Hashtags"
                  placeholder="e.g. LuminousSkin, GlowGoals"
                  addText="Add Hashtag"
                  value={creator.hashtags}
                  onChange={(val) => setCreator((p) => ({ ...p, hashtags: val }))}
                />

                {isCarouselFormat ? (
                  <Fields
                    type="bulk-images"
                    label="Carousel Slides (minimum 2)"
                    cols={3}
                    max={10}
                    accept="image/*"
                    helperText="Upload 2 to 10 carousel images (JPG, PNG, WEBP)"
                    value={creator.carouselUrls}
                    onChange={(val) => setCreator((p) => ({ ...p, carouselUrls: val }))}
                  />
                ) : isVideoFormat ? (
                  <div className="flex flex-column gap-10">
                    <Fields
                      type="dragfile"
                      label={creator.contentType === "reel" ? "Reel Video (.mp4 / Video)" : "Video File (.mp4)"}
                      multiple={false}
                      accept="video/*"
                      value={creator.mediaFiles}
                      onChange={(files) => handleDragFileChange("mediaFiles", "mediaSrc", files)}
                    />
                    <Fields
                      type="dragfile"
                      label="Featured Cover / Thumbnail Image (Optional)"
                      multiple={false}
                      accept="image/*"
                      value={creator.coverFiles}
                      onChange={(files) => handleDragFileChange("coverFiles", "coverSrc", files)}
                    />
                    {activePlatform === "youtube" && (
                      <Fields
                        type="select"
                        label="YouTube Visibility"
                        value={creator.privacyStatus}
                        onChange={(val) => setCreator((p) => ({ ...p, privacyStatus: val }))}
                        options={PRIVACY_OPTIONS}
                      />
                    )}
                  </div>
                ) : (
                  <Fields
                    type="dragfile"
                    label="Featured Media Image"
                    multiple={false}
                    accept="image/*"
                    value={creator.mediaFiles}
                    onChange={(files) => handleDragFileChange("mediaFiles", "mediaSrc", files)}
                  />
                )}

                <Fields
                  type="datetime-local"
                  label="Target Publish Date & Time (optional)"
                  value={creator.scheduledAt}
                  onChange={(val) => setCreator((p) => ({ ...p, scheduledAt: val }))}
                  wrapperStyle={{ maxWidth: "280px" }}
                />

                <div className="flex flex-wrap justify-end gap-10 pt-8">
                  <Button version="v2" variant="outline" bg="#d1d5db" color="#374151" icon="Bookmark" text="Save Draft" disabled={isCreating} onClick={() => handleCreatorSubmit("draft")} />
                  <Button version="v2" bg="#4f46e5" color="white" icon="Send" text="Submit for Approval" disabled={isCreating} onClick={() => handleCreatorSubmit("approval")} />
                  <Button version="v2" bg="#10b981" color="white" icon="Rocket" text={isCreating ? "Publishing..." : "Test Publish Now"} disabled={isCreating} onClick={() => handleCreatorSubmit("publish_now")} />
                </div>
              </Card>

              <LivePreviewCard
                platformCfg={platformCfg}
                activePlatform={activePlatform}
                creator={creator}
                previewHandle={previewHandle}
                carouselIdx={carouselIdx}
                onCarouselStep={(delta, len) => setCarouselIdx((i) => (i + delta + len) % len)}
              />
            </div>
          </div>
        )}

        {activeTab === "connections" && (
          <div className="flex flex-column gap-12">
            <div className="grid-cols-3 md-grid-cols-2 sm-grid-cols-1 gap-12">
              {PLATFORMS.map((p, idx) => {
                const connected = Boolean(platformsMap[p.key]);
                const pMetrics = perPlatform[p.key]?.metrics || {};
                const isSelected = activePlatform === p.key;
                return (
                  <Card key={p.key} className="flex flex-column gap-10" style={isSelected ? { borderColor: p.color, borderWidth: "1.5px" } : undefined}>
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
                        onClick={() => {
                          handleSidebarClick({ key: p.key });
                          if (oauthReady[p.key]) {
                            handleOAuthConnect(p.key);
                          } else {
                            setShowOAuthSetup(true);
                          }
                        }}
                      />
                      <Button
                        version="v0"
                        bg="primary"
                        color="white"
                        icon="Plus"
                        text={`New ${p.label} Post`}
                        onClick={() => {
                          handleSidebarClick({ key: p.key });
                          setActiveTab("creator");
                        }}
                      />
                    </div>
                  </Card>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-10 flex-wrap">
              <div>
                <h3 className="head-text font-700 text-dark">{platformCfg.oauthTitle}</h3>
                <p className="mini-text text-gray mt-2">{platformCfg.oauthSubtitle}</p>
              </div>
              <Button
                version="v2"
                variant="outline"
                bg="primary"
                text={showOAuthSetup ? "Hide Credentials Form" : "Configure OAuth Keys"}
                onClick={() => setShowOAuthSetup((v) => !v)}
              />
            </div>

            {overview.errors?.[activePlatform] && (
              <Card className="p-12" style={{ borderLeft: "4px solid #f59e0b" }}>
                <p className="mini-text font-600 text-dark">{platformCfg.label} API Notice</p>
                <p className="mini-text text-gray mt-2">{overview.errors[activePlatform]}</p>
              </Card>
            )}

            <Card className="p-14">
              <div className="flex flex-wrap items-end gap-12">
                <div style={{ flex: 1, minWidth: "240px" }}>
                  <Fields
                    type="text"
                    label="Account Handle (optional for Sandbox Demo; ignored during live OAuth)"
                    value={connectHandle}
                    onChange={setConnectHandle}
                    placeholder={activePlatform === "youtube" ? "e.g. @channelhandle" : activePlatform === "facebook" ? "e.g. brandpage" : "e.g. solis.coffee"}
                  />
                </div>
                <div style={{ width: "220px", minWidth: "180px", flexShrink: 0 }}>
                  <Fields type="select" label="Assign to Client Profile" value={connectProfile} onChange={setConnectProfile} options={CLIENT_PROFILES} />
                </div>
                <Button
                  version="v1"
                  bg={platformCfg.color}
                  color="#ffffff"
                  icon={platformCfg.icon}
                  iconFill="#ffffff"
                  className="rounded-10 font-600"
                  style={{
                    whiteSpace: "nowrap",
                    ...(activePlatform === "instagram" ? { background: "linear-gradient(135deg, #c13584, #e1306c 55%, #f77737)", border: "none" } : {}),
                  }}
                  disabled={isGeneratingOAuth}
                  text={isGeneratingOAuth ? "Connecting..." : platformCfg.connectText}
                  onClick={() => handleOAuthConnect(activePlatform, { handle: connectHandle.trim(), clientProfile: connectProfile })}
                />
              </div>
            </Card>

            {showOAuthSetup && (
              <Card className="p-16 flex flex-column gap-12" style={{ border: "1px solid #e0e7ff" }}>
                <div>
                  <h4 className="small-text font-700 text-dark">
                    {platformCfg.label} OAuth & API Credentials {activeProjectId ? `(${activeProjectId})` : ""}
                  </h4>
                  <p className="mini-text text-gray mt-2">
                    Save credentials into your Social Media workspace project to activate OAuth & publishing.
                  </p>
                </div>

                {activePlatform === "youtube" ? (
                  <div className="grid-cols-2 sm-grid-cols-1 gap-10">
                    <Fields
                      type="text"
                      label="YOUTUBE_CLIENT_ID"
                      value={oauthSetupForm.youtubeClientId}
                      onChange={(val) => setOAuthSetupForm((p) => ({ ...p, youtubeClientId: val }))}
                      placeholder="xxxxxx.apps.googleusercontent.com"
                    />
                    <Fields
                      type="password"
                      label="YOUTUBE_CLIENT_SECRET"
                      value={oauthSetupForm.youtubeClientSecret}
                      onChange={(val) => setOAuthSetupForm((p) => ({ ...p, youtubeClientSecret: val }))}
                      placeholder="GOCSPX-..."
                    />
                    <Fields
                      type="url"
                      label="YOUTUBE_REDIRECT_URI"
                      value={oauthSetupForm.youtubeRedirectUri}
                      onChange={(val) => setOAuthSetupForm((p) => ({ ...p, youtubeRedirectUri: val }))}
                      placeholder="http://localhost:5173/social"
                    />
                    <Fields
                      type="text"
                      label="YOUTUBE_CHANNEL_ID (optional)"
                      value={oauthSetupForm.youtubeChannelId}
                      onChange={(val) => setOAuthSetupForm((p) => ({ ...p, youtubeChannelId: val }))}
                      placeholder="UC..."
                    />
                    <Fields
                      type="text"
                      label="YOUTUBE_API_KEY (optional)"
                      value={oauthSetupForm.youtubeApiKey}
                      onChange={(val) => setOAuthSetupForm((p) => ({ ...p, youtubeApiKey: val }))}
                      placeholder="AIza..."
                    />
                  </div>
                ) : (
                  <div className="grid-cols-2 sm-grid-cols-1 gap-10">
                    <Fields
                      type="text"
                      label="META_APP_ID"
                      value={oauthSetupForm.metaAppId}
                      onChange={(val) => setOAuthSetupForm((p) => ({ ...p, metaAppId: val }))}
                      placeholder="Meta App ID"
                    />
                    <Fields
                      type="password"
                      label="META_APP_SECRET"
                      value={oauthSetupForm.metaAppSecret}
                      onChange={(val) => setOAuthSetupForm((p) => ({ ...p, metaAppSecret: val }))}
                      placeholder="Meta App Secret"
                    />
                    <Fields
                      type="text"
                      label="META_CONFIG_ID (optional)"
                      value={oauthSetupForm.metaConfigId}
                      onChange={(val) => setOAuthSetupForm((p) => ({ ...p, metaConfigId: val }))}
                      placeholder="Business Login Config ID"
                    />
                    <Fields
                      type="text"
                      label="META_GRAPH_VERSION"
                      value={oauthSetupForm.metaGraphVersion}
                      onChange={(val) => setOAuthSetupForm((p) => ({ ...p, metaGraphVersion: val }))}
                      placeholder="v27.0"
                    />
                    {activePlatform === "facebook" ? (
                      <>
                        <Fields
                          type="text"
                          label="FACEBOOK_PAGE_ID (optional manual override)"
                          value={oauthSetupForm.facebookPageId}
                          onChange={(val) => setOAuthSetupForm((p) => ({ ...p, facebookPageId: val }))}
                          placeholder="Page ID"
                        />
                        <Fields
                          type="password"
                          label="FACEBOOK_PAGE_ACCESS_TOKEN (optional manual override)"
                          value={oauthSetupForm.facebookPageAccessToken}
                          onChange={(val) => setOAuthSetupForm((p) => ({ ...p, facebookPageAccessToken: val }))}
                          placeholder="Page Access Token"
                        />
                      </>
                    ) : (
                      <>
                        <Fields
                          type="text"
                          label="INSTAGRAM_BUSINESS_ACCOUNT_ID (optional manual override)"
                          value={oauthSetupForm.instagramBusinessAccountId}
                          onChange={(val) => setOAuthSetupForm((p) => ({ ...p, instagramBusinessAccountId: val }))}
                          placeholder="1784..."
                        />
                        <Fields
                          type="password"
                          label="INSTAGRAM_ACCESS_TOKEN (optional manual override)"
                          value={oauthSetupForm.instagramAccessToken}
                          onChange={(val) => setOAuthSetupForm((p) => ({ ...p, instagramAccessToken: val }))}
                          placeholder="IG Access Token"
                        />
                      </>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap justify-end gap-8">
                  <Button
                    version="v2"
                    variant="outline"
                    bg="primary"
                    text="Save Only"
                    disabled={isSavingCreds}
                    onClick={() => handleSaveOAuthSetup(false)}
                  />
                  <Button
                    version="v2"
                    bg="primary"
                    color="white"
                    text={isSavingCreds ? "Saving..." : `Save & Connect ${platformCfg.label}`}
                    disabled={isSavingCreds}
                    onClick={() => handleSaveOAuthSetup(true)}
                  />
                </div>
              </Card>
            )}

            {platformConnections.length === 0 ? (
              <Card className="p-20 text-center">
                <p className="small-text font-600 text-dark">No {platformCfg.label} accounts connected yet</p>
                <p className="mini-text text-gray mt-4">
                  Use <strong>{platformCfg.connectText}</strong> above or verify OAuth credentials in <strong>Projects</strong> (Social Media).
                </p>
              </Card>
            ) : (
              <div className="grid-cols-2 sm-grid-cols-1 gap-12">
                {platformConnections.map((conn, idx) => {
                  const id = conn.id || conn._id || `${activePlatform}-${idx}`;
                  const handle = conn.handle || conn.username || `@${activePlatform}`;
                  const displayName = conn.displayName || conn.name || platformCfg.label;
                  const stats = conn.stats || {};
                  const statVals = [
                    stats.followers ?? stats.subscribers ?? conn.followers ?? 0,
                    stats.following ?? stats.views ?? stats.likes ?? conn.following ?? 0,
                    stats.media ?? stats.videos ?? stats.posts ?? conn.mediaCount ?? 0,
                  ];
                  return (
                    <Card key={id} className="flex flex-column gap-12">
                      <div className="flex items-start justify-between gap-10">
                        <div className="flex items-center gap-10">
                          {conn.avatar ? (
                            <img src={conn.avatar} alt={handle} className="rounded-full" style={{ width: "44px", height: "44px", objectFit: "cover" }} />
                          ) : (
                            <div className="rounded-full center-div text-white font-700" style={{ width: "44px", height: "44px", backgroundColor: platformCfg.color }}>
                              <Icon name={platformCfg.icon} width="18" height="18" fill="#ffffff" />
                            </div>
                          )}
                          <div>
                            <div className="flex items-center gap-8">
                              <h4 className="small-text font-700 text-dark">{handle}</h4>
                              <Badge size="sm" variant="status" theme="success" text={conn.status || "connected"} />
                            </div>
                            <p className="mini-text text-gray mt-2">{displayName}</p>
                          </div>
                        </div>
                        <Button type="button" version="icon" icon="Trash" bg="white" disabled={isDisconnecting} onClick={() => handleDisconnect(conn)} title="Disconnect account" />
                      </div>
                      {conn.bio && <p className="mini-text text-gray">{conn.bio}</p>}
                      <div className="grid-cols-3 gap-8 bg-forth rounded-10 p-10 text-center">
                        {platformCfg.statsLabels.map((lbl, i) => (
                          <div key={lbl}>
                            <p className="small-text font-700 text-dark">{formatNum(statVals[i])}</p>
                            <p className="mini-text text-gray">{lbl}</p>
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-between mini-text">
                        <span className="flex items-center gap-4 text-success font-600">
                          <Icon name="Shield" width="13" height="13" />
                          Encrypted Token {conn.expiresAt ? `(expires ${formatDate(conn.expiresAt)})` : "(active)"}
                        </span>
                        <span className="text-gray">{conn.modeLabel || "Live OAuth"}</span>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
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
