import { memo } from "react";
import Chart from "react-apexcharts";
import Button from "../../../components/common/Button";
import Badge from "../../../components/common/Badge";
import Icon from "../../../components/common/Icon";
import Fields from "../../../components/forms/Fields";
import { formatDate, resolveImagePath } from "../../../utils";
import {
  CLIENT_PROFILES,
  PLATFORMS,
  PRIVACY_OPTIONS,
  TILE_THEMES,
  formatCompact,
  formatNum,
  normalizeHashtag,
} from "./socialConstants";

export const SocialCard = memo(({ children, className = "", style, onClick }) => (
  <div
    onClick={onClick}
    className={`bg-white border-ec rounded-10 p-16 d-shadow ${className}`.trim()}
    style={{ boxSizing: "border-box", ...style }}
  >
    {children}
  </div>
));
SocialCard.displayName = "SocialCard";

export const LivePreviewCard = memo(({ platformCfg, activePlatform, creator, previewHandle, carouselIdx, onCarouselStep }) => {
  const slides = creator.carouselUrls || [];
  const safeSlideIdx = slides.length ? Math.min(carouselIdx, slides.length - 1) : 0;
  const isVideo = ["reel", "video", "short"].includes(creator.contentType);
  const isStory = creator.contentType === "story";
  const isCarousel = creator.contentType === "carousel";
  const previewImg = isCarousel ? slides[safeSlideIdx] || "" : isVideo ? creator.coverSrc : creator.mediaSrc;
  const handle = previewHandle.replace(/^@/, "");
  const formattedTags = (creator.hashtags || []).map(normalizeHashtag).filter(Boolean);

  return (
    <div className="w-35 md-w-full bg-white rounded-5">
      <div className="p-15">
        <h4 className="headmini-text font-600 text-dark">Live {platformCfg.label} Preview</h4>
        <p className="mini-text text-gray">
          Real-time mobile rendering for {String(creator.contentType || "").toUpperCase()} format
        </p>

        <div className="w-full border-ec rounded-10 overflow-hidden bg-white mt-6">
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
              minHeight: isStory ? "140px" : isVideo ? "200px" : "150px",
              aspectRatio: isStory || isVideo ? "9/13" : "1/1",
            }}
          >
            {isVideo ? (
              <>
                {previewImg && <img src={previewImg} alt="Cover preview" className="w-full h-full" style={{ objectFit: "cover", opacity: 0.45, position: "absolute", inset: 0 }} />}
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
                    <button type="button" onClick={() => onCarouselStep(-1, slides.length)} className="rounded-full border-0 center-div text-white cursor-pointer" style={{ position: "absolute", left: "8px", width: "26px", height: "26px", backgroundColor: "rgba(0,0,0,0.55)" }}>
                      <Icon name="ChevronLeft" width="14" height="14" color="#ffffff" />
                    </button>
                    <button type="button" onClick={() => onCarouselStep(1, slides.length)} className="rounded-full border-0 center-div text-white cursor-pointer" style={{ position: "absolute", right: "8px", width: "26px", height: "26px", backgroundColor: "rgba(0,0,0,0.55)" }}>
                      <Icon name="ChevronRight" width="14" height="14" color="#ffffff" />
                    </button>
                  </>
                )}
              </>
            )}

            {isStory && (
              <div className="px-16 py-8 rounded-10 small-text font-600 text-dark text-center" style={{ position: "absolute", bottom: "14px", left: "14px", right: "14px", backgroundColor: "rgba(255,255,255,0.92)" }}>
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
      </div>
    </div>
  );
});
LivePreviewCard.displayName = "LivePreviewCard";

export const SocialCreatorPanel = memo(({ studio }) => {
  const {
    platformCfg,
    activePlatform,
    creator,
    setCreator,
    accountOptions,
    selectedAccount,
    previewHandle,
    carouselIdx,
    setCarouselIdx,
    isVideoFormat,
    isCarouselFormat,
    isCreating,
    handleDragFileChange,
    handleCreatorSubmit,
  } = studio;

  return (
    <div className="flex md-flex-column items-start gap-12 w-full">
      <div className="w-65 md-w-full grid-cols-1 gap-12">
        <div className="flex flex-column gap-6 w-70 sm-w-full">
          <label className="mini-text font-500 text-gray">Post Format</label>
          <div className={`grid-cols-${platformCfg.formatOptions.length} sm-grid-cols-2 gap-8`}>
            {platformCfg.formatOptions.map((fmt) => {
              const active = creator.contentType === fmt.value;
              return (
                <button
                  key={fmt.value}
                  type="button"
                  onClick={() => setCreator((p) => ({ ...p, contentType: fmt.value }))}
                  className={`flex items-center justify-center gap-6 px-10 py-10 rounded-10 small-text font-600 cursor-pointer ${active ? "text-white border-0" : "bg-white text-dark border-ec"}`}
                  style={active ? { backgroundColor: "#4f46e5" } : undefined}
                >
                  <Icon name={fmt.icon} width="14" height="14" />
                  <span>{fmt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <Fields
          type="select"
          label={platformCfg.accountLabel}
          value={selectedAccount?.id || selectedAccount?._id || creator.accountId}
          onChange={(val) => setCreator((p) => ({ ...p, accountId: val }))}
          options={accountOptions}
        />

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

        <Button
          version="v3"
          bg="primary"
          color="white"
          icon="Rocket"
          text={isCreating ? "Publishing..." : "Test Publish Now"}
          disabled={isCreating}
          onClick={() => handleCreatorSubmit("publish_now")}
        />
      </div>

      <LivePreviewCard
        platformCfg={platformCfg}
        activePlatform={activePlatform}
        creator={creator}
        previewHandle={previewHandle}
        carouselIdx={carouselIdx}
        onCarouselStep={(delta, len) => setCarouselIdx((i) => (i + delta + len) % len)}
      />
    </div>
  );
});
SocialCreatorPanel.displayName = "SocialCreatorPanel";

export const SocialChannelGrid = memo(({ items = [], platformCfg, selectedAccount, loading, onCreateClick, onConnectClick }) => {
  if (loading) {
    return (
      <div className="grid-cols-4 md-grid-cols-2 sm-grid-cols-1 gap-12">
        {[1, 2, 3, 4].map((n) => (
          <SocialCard key={n} className="p-10">
            <div className="rounded-10 bg-forth" style={{ aspectRatio: "16/9", width: "100%" }} />
            <div className="mt-10 bg-forth rounded-5" style={{ height: "14px", width: "80%" }} />
            <div className="mt-6 bg-forth rounded-5" style={{ height: "12px", width: "55%" }} />
          </SocialCard>
        ))}
      </div>
    );
  }

  if (!items.length) {
    return (
      <SocialCard className="p-20 text-center flex flex-column items-center gap-10">
        <div className="icon-lg rounded-full text-white" style={{ width: "50px", height: "50px", backgroundColor: platformCfg.color }}>
          <Icon name={platformCfg.icon} width="22" height="22" fill="#ffffff" />
        </div>
        <div>
          <h4 className="small-text font-700 text-dark">No {platformCfg.label} videos or posts yet</h4>
          <p className="mini-text text-gray mt-4">
            Connect your {platformCfg.label} channel or create and publish a new {platformCfg.label === "YouTube" ? "video" : "post"} to see it here.
          </p>
        </div>
        <div className="flex flex-wrap gap-8 justify-center">
          {onConnectClick && (
            <Button version="v2" variant="outline" bg="primary" text={platformCfg.connectText} onClick={onConnectClick} />
          )}
          {onCreateClick && (
            <Button version="v2" bg="primary" color="white" icon="Plus" text="Create Post" onClick={onCreateClick} />
          )}
        </div>
      </SocialCard>
    );
  }

  const fallbackChannel = selectedAccount?.displayName || selectedAccount?.handle || selectedAccount?.username || platformCfg.label;
  const fallbackAvatar = selectedAccount?.avatar || "";

  return (
    <div className="grid-cols-4 md-grid-cols-2 sm-grid-cols-1 gap-12">
      {items.map((item, idx) => {
        const thumb = resolveImagePath(item.thumbnail || item.coverUrl || item.mediaUrl || "");
        const channelName = item.channelName || item.author || fallbackChannel;
        const avatar = resolveImagePath(item.channelAvatar || fallbackAvatar);
        const viewsCount = item.metrics?.views ?? item.metrics?.reach ?? item.views ?? 0;
        const isLive = Boolean(item.isLive || item.live);
        const typeTag = String(item.contentType || item.type || platformCfg.defaultFormat).toUpperCase();
        const badgeText = item.duration || (isLive ? "LIVE" : typeTag);

        return (
          <div
            key={item.id || item._id || item.externalId || idx}
            onClick={() => item.permalink && window.open(item.permalink, "_blank", "noopener,noreferrer")}
            className={`bg-white border-ec rounded-10 overflow-hidden d-shadow flex flex-column ${item.permalink ? "cursor-pointer" : ""}`}
          >
            <div className="relative w-full overflow-hidden" style={{ aspectRatio: "16/9", backgroundColor: "#0f172a" }}>
              {thumb ? (
                <img src={thumb} alt={item.title || "Channel media"} className="w-full h-full" style={{ objectFit: "cover" }} />
              ) : (
                <div className="w-full h-full center-div flex-column gap-4 text-white" style={{ background: `linear-gradient(135deg, ${platformCfg.color}cc, #0f172a)` }}>
                  <Icon name={platformCfg.icon} width="26" height="26" fill="#ffffff" />
                  <span className="mini-text font-600">{typeTag}</span>
                </div>
              )}
              <span
                className="px-6 py-2 rounded-5 mini-text font-600 text-white"
                style={{
                  position: "absolute",
                  bottom: "8px",
                  right: "8px",
                  backgroundColor: isLive ? "#dc2626" : "rgba(15,23,42,0.82)",
                }}
              >
                {badgeText}
              </span>
            </div>

            <div className="p-12 flex items-start gap-10" style={{ flex: 1 }}>
              <div
                className="rounded-full center-div text-white font-700 flex-shrink-0 overflow-hidden"
                style={{ width: "34px", height: "34px", backgroundColor: platformCfg.color }}
              >
                {avatar ? (
                  <img src={avatar} alt={channelName} className="w-full h-full" style={{ objectFit: "cover" }} />
                ) : (
                  <Icon name={platformCfg.icon} width="16" height="16" fill="#ffffff" />
                )}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <h4 className="small-text font-600 text-dark line-clamp2" style={{ lineHeight: 1.35 }}>
                  {item.title || item.caption || `${platformCfg.label} ${typeTag}`}
                </h4>
                <p className="mini-text text-gray mt-4 line-clamp1">{channelName}</p>
                <p className="mini-text text-gray mt-2">
                  {formatCompact(viewsCount)} views {item.publishedAt ? `• ${formatDate(item.publishedAt)}` : ""}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
});
SocialChannelGrid.displayName = "SocialChannelGrid";

export const SocialConnectionsPanel = memo(({ studio, showAllPlatforms = true }) => {
  const {
    activePlatform,
    platformCfg,
    platformsMap,
    oauthReady,
    perPlatform,
    overview,
    platformConnections,
    connectHandle,
    setConnectHandle,
    connectProfile,
    setConnectProfile,
    showOAuthSetup,
    setShowOAuthSetup,
    oauthSetupForm,
    setOAuthSetupForm,
    activeProjectId,
    isGeneratingOAuth,
    isSavingCreds,
    isDisconnecting,
    handleSidebarClick,
    setActiveTab,
    handleOAuthConnect,
    handleSaveOAuthSetup,
    handleDisconnect,
  } = studio;

  const visibleCards = showAllPlatforms ? PLATFORMS : [platformCfg];

  return (
    <div className="flex flex-column gap-12">
      <div className={`grid-cols-${visibleCards.length === 1 ? "1" : "3"} md-grid-cols-2 sm-grid-cols-1 gap-12`}>
        {visibleCards.map((p, idx) => {
          const connected = Boolean(platformsMap[p.key]);
          const pMetrics = perPlatform[p.key]?.metrics || {};
          const isSelected = activePlatform === p.key;
          return (
            <SocialCard key={p.key} className="flex flex-column gap-10" style={isSelected ? { borderColor: p.color, borderWidth: "1.5px" } : undefined}>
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
                    if (showAllPlatforms) handleSidebarClick({ key: p.key });
                    if (oauthReady[p.key]) handleOAuthConnect(p.key);
                    else setShowOAuthSetup(true);
                  }}
                />
                <Button
                  version="v0"
                  bg="primary"
                  color="white"
                  icon="Plus"
                  text={`New ${p.label} Post`}
                  onClick={() => {
                    if (showAllPlatforms) handleSidebarClick({ key: p.key });
                    setActiveTab?.("creator");
                  }}
                />
              </div>
            </SocialCard>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-10 flex-wrap">
        <div>
          <h3 className="head-text font-700 text-dark">{platformCfg.oauthTitle}</h3>
          <p className="mini-text text-gray mt-2">{platformCfg.oauthSubtitle}</p>
        </div>
        <Button version="v2" variant="outline" bg="primary" text={showOAuthSetup ? "Hide Credentials Form" : "Configure OAuth Keys"} onClick={() => setShowOAuthSetup((v) => !v)} />
      </div>

      {overview.errors?.[activePlatform] && (
        <SocialCard className="p-12" style={{ borderLeft: "4px solid #f59e0b" }}>
          <p className="mini-text font-600 text-dark">{platformCfg.label} API Notice</p>
          <p className="mini-text text-gray mt-2">{overview.errors[activePlatform]}</p>
        </SocialCard>
      )}

      <SocialCard className="p-14">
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
      </SocialCard>

      {showOAuthSetup && (
        <SocialCard className="p-16 flex flex-column gap-12" style={{ border: "1px solid #e0e7ff" }}>
          <div>
            <h4 className="small-text font-700 text-dark">{platformCfg.label} OAuth & API Credentials {activeProjectId ? `(${activeProjectId})` : ""}</h4>
            <p className="mini-text text-gray mt-2">Save credentials into your Social Media workspace project to activate OAuth & publishing.</p>
          </div>
          {activePlatform === "youtube" ? (
            <div className="grid-cols-2 sm-grid-cols-1 gap-10">
              <Fields type="text" label="YOUTUBE_CLIENT_ID" value={oauthSetupForm.youtubeClientId} onChange={(val) => setOAuthSetupForm((p) => ({ ...p, youtubeClientId: val }))} placeholder="xxxxxx.apps.googleusercontent.com" />
              <Fields type="password" label="YOUTUBE_CLIENT_SECRET" value={oauthSetupForm.youtubeClientSecret} onChange={(val) => setOAuthSetupForm((p) => ({ ...p, youtubeClientSecret: val }))} placeholder="GOCSPX-..." />
              <Fields type="url" label="YOUTUBE_REDIRECT_URI" value={oauthSetupForm.youtubeRedirectUri} onChange={(val) => setOAuthSetupForm((p) => ({ ...p, youtubeRedirectUri: val }))} placeholder="http://localhost:5173/social" />
              <Fields type="text" label="YOUTUBE_CHANNEL_ID (optional)" value={oauthSetupForm.youtubeChannelId} onChange={(val) => setOAuthSetupForm((p) => ({ ...p, youtubeChannelId: val }))} placeholder="UC..." />
              <Fields type="text" label="YOUTUBE_API_KEY (optional)" value={oauthSetupForm.youtubeApiKey} onChange={(val) => setOAuthSetupForm((p) => ({ ...p, youtubeApiKey: val }))} placeholder="AIza..." />
            </div>
          ) : (
            <div className="grid-cols-2 sm-grid-cols-1 gap-10">
              <Fields type="text" label="META_APP_ID" value={oauthSetupForm.metaAppId} onChange={(val) => setOAuthSetupForm((p) => ({ ...p, metaAppId: val }))} placeholder="Meta App ID" />
              <Fields type="password" label="META_APP_SECRET" value={oauthSetupForm.metaAppSecret} onChange={(val) => setOAuthSetupForm((p) => ({ ...p, metaAppSecret: val }))} placeholder="Meta App Secret" />
              <Fields type="text" label="META_CONFIG_ID (optional)" value={oauthSetupForm.metaConfigId} onChange={(val) => setOAuthSetupForm((p) => ({ ...p, metaConfigId: val }))} placeholder="Business Login Config ID" />
              <Fields type="text" label="META_GRAPH_VERSION" value={oauthSetupForm.metaGraphVersion} onChange={(val) => setOAuthSetupForm((p) => ({ ...p, metaGraphVersion: val }))} placeholder="v27.0" />
              {activePlatform === "facebook" ? (
                <>
                  <Fields type="text" label="FACEBOOK_PAGE_ID (optional)" value={oauthSetupForm.facebookPageId} onChange={(val) => setOAuthSetupForm((p) => ({ ...p, facebookPageId: val }))} placeholder="Page ID" />
                  <Fields type="password" label="FACEBOOK_PAGE_ACCESS_TOKEN (optional)" value={oauthSetupForm.facebookPageAccessToken} onChange={(val) => setOAuthSetupForm((p) => ({ ...p, facebookPageAccessToken: val }))} placeholder="Page Access Token" />
                </>
              ) : (
                <>
                  <Fields type="text" label="INSTAGRAM_BUSINESS_ACCOUNT_ID (optional)" value={oauthSetupForm.instagramBusinessAccountId} onChange={(val) => setOAuthSetupForm((p) => ({ ...p, instagramBusinessAccountId: val }))} placeholder="1784..." />
                  <Fields type="password" label="INSTAGRAM_ACCESS_TOKEN (optional)" value={oauthSetupForm.instagramAccessToken} onChange={(val) => setOAuthSetupForm((p) => ({ ...p, instagramAccessToken: val }))} placeholder="IG Access Token" />
                </>
              )}
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-8">
            <Button version="v2" variant="outline" bg="primary" text="Save Only" disabled={isSavingCreds} onClick={() => handleSaveOAuthSetup(false)} />
            <Button version="v2" bg="primary" color="white" text={isSavingCreds ? "Saving..." : `Save & Connect ${platformCfg.label}`} disabled={isSavingCreds} onClick={() => handleSaveOAuthSetup(true)} />
          </div>
        </SocialCard>
      )}

      {platformConnections.length === 0 ? (
        <SocialCard className="p-20 text-center">
          <p className="small-text font-600 text-dark">No {platformCfg.label} accounts connected yet</p>
          <p className="mini-text text-gray mt-4">Use <strong>{platformCfg.connectText}</strong> above or verify OAuth credentials in <strong>Projects</strong> (Social Media).</p>
        </SocialCard>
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
              <SocialCard key={id} className="flex flex-column gap-12">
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
              </SocialCard>
            );
          })}
        </div>
      )}
    </div>
  );
});
SocialConnectionsPanel.displayName = "SocialConnectionsPanel";

export const SocialAnalyticsPanel = memo(({ totals, analyticsChart }) => (
  <div className="flex flex-column gap-12">
    <div className="grid-cols-4 md-grid-cols-2 sm-grid-cols-1 gap-10">
      {[
        ["Views", totals.views],
        ["Reach", totals.reach],
        ["Impressions", totals.impressions],
        ["Engagement (Likes/Comments/Shares)", totals.engagement],
      ].map(([lbl, val]) => (
        <SocialCard key={lbl} className="p-12">
          <span className="mini-text font-500 text-gray">{lbl}</span>
          <h3 className="title-text font-700 text-dark mt-4">{formatNum(val)}</h3>
        </SocialCard>
      ))}
    </div>
    <SocialCard>
      <h4 className="small-text font-600 text-dark mb-10">Cross-Platform Performance Comparison</h4>
      <Chart options={analyticsChart.options} series={analyticsChart.series} type="bar" height={280} />
    </SocialCard>
  </div>
));
SocialAnalyticsPanel.displayName = "SocialAnalyticsPanel";

export const SocialQuickAction = memo(({ studio, onCreateClick, showProjectSelect = true, showCreateButton = true }) => {
  const { projectOptions, activeProjectId, setSelectedProjectId, apiError, overview, isFetching, handleRefresh } = studio;
  return (
    <div className="flex items-center gap-8" style={{ flexWrap: "nowrap" }}>
      {showProjectSelect && projectOptions.length > 0 && (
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
      {showCreateButton && (
        <Button
          version="v2"
          bg="primary"
          color="white"
          icon="Plus"
          text="Create Post"
          onClick={onCreateClick}
          style={{ whiteSpace: "nowrap", flexShrink: 0 }}
        />
      )}
    </div>
  );
});
SocialQuickAction.displayName = "SocialQuickAction";
