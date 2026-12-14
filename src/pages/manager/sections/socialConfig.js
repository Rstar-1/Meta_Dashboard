export const VIEW_MODES = [
  { value: "posts", label: "Posts" },
  { value: "create", label: "Create post" },
  { value: "analytics", label: "Analytics" },
];

export const RANGE_OPTIONS = [
  { key: "7d", label: "7 days", days: 7, scale: 0.35 },
  { key: "30d", label: "30 days", days: 30, scale: 1 },
  { key: "90d", label: "90 days", days: 90, scale: 2.6 },
];

export const STATUS_FILTER_OPTIONS = [
  { label: "All statuses", value: "all" },
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
  { label: "Published", value: "published" },
  { label: "Scheduled", value: "scheduled" },
  { label: "Draft", value: "draft" },
  { label: "Failed", value: "failed" },
  { label: "Pending approval", value: "pending_approval" },
];

export const normalizePlatformKey = (raw = "") => {
  const clean = String(raw || "").trim().toLowerCase();
  if (clean === "yoututbe") return "youtube";
  return clean || "youtube";
};

export const PLATFORM_META = {
  youtube: {
    key: "youtube",
    label: "YouTube",
    accent: "#dc2626",
    supportsSocialApi: true,
    heading: "Upload a video",
    previewHeading: "YouTube preview",
    titleLabel: "Video title",
    titlePlaceholder: "Give your video a title",
    bodyLabel: "Description",
    bodyPlaceholder: "Tell viewers about your video",
    mediaLabel: "Video file",
    mediaPlaceholder: "https://example.com/video.mp4",
    submitLabel: "Publish video",
    defaultContentType: "video",
    contentTypeOptions: [
      { label: "Standard Video", value: "video" },
      { label: "YouTube Short", value: "short" },
    ],
    visibilityOptions: [
      { label: "Public", value: "public" },
      { label: "Unlisted", value: "unlisted" },
      { label: "Private", value: "private" },
    ],
    analyticsTitle: "YouTube analytics",
    trendTitle: "Views trend (weekly)",
    metricColumns: ["Views", "Watch time (hrs)"],
    kpis: [
      { key: "views", label: "Views", base: 12400, delta: "+8.2% vs previous period", positive: true },
      { key: "secondary", label: "Watch time (hrs)", base: 830, delta: "+5.1% vs previous period", positive: true },
      { key: "audience", label: "New subscribers", base: 214, delta: "+3.4% vs previous period", positive: true },
      { key: "rate", label: "Click-through %", base: "4.8%", delta: "-0.6% vs previous period", positive: false },
    ],
    weeklyTrend: [62, 82, 71, 93, 86, 108, 101, 124, 114, 134, 121, 141],
    topRows: [
      { id: "yt-1", title: "Winter collection launch", metric1: "5,210", metric2: "342" },
      { id: "yt-2", title: "How to wash a puffer jacket", metric1: "3,080", metric2: "211" },
      { id: "yt-3", title: "Behind the scenes", metric1: "1,450", metric2: "96" },
    ],
    initialPosts: [
      { id: "YT-101", title: "Winter collection launch", caption: "2026 lookbook showcase", contentType: "video", status: "published", date: "2026-12-10T10:00:00Z" },
      { id: "YT-102", title: "60s styling guide", caption: "Quick tips for cold weather layers", contentType: "short", status: "scheduled", date: "2026-12-19T14:30:00Z" },
      { id: "YT-103", title: "Behind the scenes at the studio", caption: "Production highlights", contentType: "video", status: "draft", date: "2026-12-12T09:15:00Z" },
    ],
  },
  facebook: {
    key: "facebook",
    label: "Facebook",
    accent: "#1877f2",
    supportsSocialApi: true,
    heading: "Create a Facebook post",
    previewHeading: "Facebook preview",
    titleLabel: "Post headline",
    titlePlaceholder: "Write a catchy headline",
    bodyLabel: "Post message",
    bodyPlaceholder: "What would you like to share with your Page audience?",
    mediaLabel: "Photo or video",
    mediaPlaceholder: "https://example.com/image.jpg",
    submitLabel: "Publish post",
    defaultContentType: "post",
    contentTypeOptions: [
      { label: "Feed Post", value: "post" },
      { label: "Photo", value: "photo" },
      { label: "Reel", value: "reel" },
      { label: "Video", value: "video" },
    ],
    analyticsTitle: "Facebook analytics",
    trendTitle: "Page reach trend (weekly)",
    metricColumns: ["Reach", "Engagements"],
    kpis: [
      { key: "views", label: "Page reach", base: 18900, delta: "+9.4% vs previous period", positive: true },
      { key: "secondary", label: "Post impressions", base: 27400, delta: "+6.8% vs previous period", positive: true },
      { key: "audience", label: "Engagements", base: 1420, delta: "+4.7% vs previous period", positive: true },
      { key: "rate", label: "Engagement %", base: "5.2%", delta: "+0.4% vs previous period", positive: true },
    ],
    weeklyTrend: [58, 74, 68, 86, 94, 89, 104, 112, 108, 126, 118, 132],
    topRows: [
      { id: "fb-1", title: "Winter flash deals announcement", metric1: "7,420", metric2: "618" },
      { id: "fb-2", title: "Customer spotlight reel", metric1: "4,890", metric2: "410" },
      { id: "fb-3", title: "Weekend store hours update", metric1: "2,310", metric2: "176" },
    ],
    initialPosts: [
      { id: "FB-101", title: "Winter flash deals announcement", caption: "Limited-time offers this weekend", contentType: "post", status: "published", date: "2026-12-09T12:00:00Z" },
      { id: "FB-102", title: "Customer spotlight reel", caption: "Real reviews from happy buyers", contentType: "reel", status: "scheduled", date: "2026-12-20T15:00:00Z" },
      { id: "FB-103", title: "Weekend showcase banner", caption: "Drafting holiday creatives", contentType: "photo", status: "draft", date: "2026-12-13T10:30:00Z" },
    ],
  },
  instagram: {
    key: "instagram",
    label: "Instagram",
    accent: "#e1306c",
    supportsSocialApi: true,
    heading: "Create an Instagram post",
    previewHeading: "Instagram preview",
    titleLabel: "Post title",
    titlePlaceholder: "Give your post a short title",
    bodyLabel: "Caption & hashtags",
    bodyPlaceholder: "Write a caption and add hashtags...",
    mediaLabel: "Image or reel video",
    mediaPlaceholder: "https://example.com/media.jpg",
    submitLabel: "Publish post",
    defaultContentType: "image",
    contentTypeOptions: [
      { label: "Image Post", value: "image" },
      { label: "Reel", value: "reel" },
      { label: "Carousel", value: "carousel" },
      { label: "Story", value: "story" },
    ],
    analyticsTitle: "Instagram analytics",
    trendTitle: "Impressions trend (weekly)",
    metricColumns: ["Impressions", "Likes & saves"],
    kpis: [
      { key: "views", label: "Impressions", base: 24600, delta: "+11.3% vs previous period", positive: true },
      { key: "secondary", label: "Accounts reached", base: 16800, delta: "+7.5% vs previous period", positive: true },
      { key: "audience", label: "Likes & comments", base: 1960, delta: "+5.8% vs previous period", positive: true },
      { key: "rate", label: "Save rate %", base: "6.4%", delta: "+0.9% vs previous period", positive: true },
    ],
    weeklyTrend: [66, 78, 84, 92, 88, 110, 118, 126, 122, 138, 131, 148],
    topRows: [
      { id: "ig-1", title: "Studio winter lookbook reel", metric1: "9,840", metric2: "812" },
      { id: "ig-2", title: "Layering color palette carousel", metric1: "6,420", metric2: "530" },
      { id: "ig-3", title: "Packing orders behind the scenes", metric1: "3,910", metric2: "284" },
    ],
    initialPosts: [
      { id: "IG-101", title: "Studio winter lookbook reel", caption: "Fresh fits for December #winterstyle", contentType: "reel", status: "published", date: "2026-12-11T13:00:00Z" },
      { id: "IG-102", title: "Layering color palette", caption: "Swipe through neutral tones", contentType: "carousel", status: "scheduled", date: "2026-12-21T17:30:00Z" },
      { id: "IG-103", title: "Packing orders BTS", caption: "Quick studio clip", contentType: "image", status: "draft", date: "2026-12-13T11:45:00Z" },
    ],
  },
  whatsapp: {
    key: "whatsapp",
    label: "WhatsApp",
    accent: "#16a34a",
    supportsSocialApi: false,
    heading: "Create WhatsApp broadcast",
    previewHeading: "WhatsApp preview",
    titleLabel: "Campaign title",
    titlePlaceholder: "Give your broadcast a title",
    bodyLabel: "Message template",
    bodyPlaceholder: "Write the broadcast message for opted-in contacts",
    mediaLabel: "Header media (optional)",
    mediaPlaceholder: "https://example.com/brochure.jpg",
    submitLabel: "Send broadcast",
    defaultContentType: "broadcast",
    contentTypeOptions: [
      { label: "Broadcast", value: "broadcast" },
      { label: "Utility Update", value: "utility" },
      { label: "Promo Offer", value: "promotion" },
    ],
    analyticsTitle: "WhatsApp analytics",
    trendTitle: "Messages delivered trend (weekly)",
    metricColumns: ["Delivered", "Replies"],
    kpis: [
      { key: "views", label: "Messages sent", base: 4820, delta: "+7.1% vs previous period", positive: true },
      { key: "secondary", label: "Messages read", base: 4190, delta: "+6.3% vs previous period", positive: true },
      { key: "audience", label: "Customer replies", base: 512, delta: "+3.9% vs previous period", positive: true },
      { key: "rate", label: "Read rate %", base: "86.9%", delta: "+1.4% vs previous period", positive: true },
    ],
    weeklyTrend: [48, 56, 62, 70, 68, 79, 82, 91, 88, 99, 95, 108],
    topRows: [
      { id: "wa-1", title: "Holiday VIP early access", metric1: "1,850", metric2: "214" },
      { id: "wa-2", title: "Order dispatch alert", metric1: "1,420", metric2: "160" },
    ],
    initialPosts: [
      { id: "WA-101", title: "Holiday VIP early access", caption: "Unlock early-bird discounts today", contentType: "broadcast", status: "published", date: "2026-12-10T09:00:00Z" },
      { id: "WA-102", title: "Dispatch confirmation template", caption: "Order tracking notification", contentType: "utility", status: "scheduled", date: "2026-12-17T10:00:00Z" },
    ],
  },
  sms: {
    key: "sms",
    label: "SMS",
    accent: "#6366f1",
    supportsSocialApi: false,
    heading: "Create SMS campaign",
    previewHeading: "SMS preview",
    titleLabel: "Campaign name",
    titlePlaceholder: "Give your SMS campaign a title",
    bodyLabel: "SMS text",
    bodyPlaceholder: "Keep SMS concise (160 characters recommended)",
    mediaLabel: "Attachment (MMS optional)",
    mediaPlaceholder: "https://example.com/offer.png",
    submitLabel: "Send SMS",
    defaultContentType: "sms",
    contentTypeOptions: [
      { label: "Promotional SMS", value: "sms" },
      { label: "Transactional Alert", value: "transactional" },
    ],
    analyticsTitle: "SMS analytics",
    trendTitle: "SMS delivery trend (weekly)",
    metricColumns: ["Delivered", "Link clicks"],
    kpis: [
      { key: "views", label: "SMS sent", base: 3450, delta: "+4.6% vs previous period", positive: true },
      { key: "secondary", label: "Delivered", base: 3320, delta: "+4.1% vs previous period", positive: true },
      { key: "audience", label: "Link clicks", base: 298, delta: "+2.2% vs previous period", positive: true },
      { key: "rate", label: "CTR %", base: "8.9%", delta: "-0.3% vs previous period", positive: false },
    ],
    weeklyTrend: [40, 46, 44, 52, 56, 61, 59, 68, 66, 74, 72, 81],
    topRows: [
      { id: "sm-1", title: "Flash sale reminder", metric1: "1,640", metric2: "152" },
      { id: "sm-2", title: "Cart recovery ping", metric1: "980", metric2: "89" },
    ],
    initialPosts: [
      { id: "SM-101", title: "Flash sale reminder", caption: "Ends tonight at midnight", contentType: "sms", status: "published", date: "2026-12-11T16:00:00Z" },
      { id: "SM-102", title: "Cart recovery alert", caption: "Complete your checkout with 10% off", contentType: "transactional", status: "draft", date: "2026-12-13T12:00:00Z" },
    ],
  },
};

export const getPlatformMeta = (platformKey) =>
  PLATFORM_META[normalizePlatformKey(platformKey)] || PLATFORM_META.youtube;

export const getDateRangeIso = (rangeKey) => {
  const days = RANGE_OPTIONS.find((r) => r.key === rangeKey)?.days || 30;
  const end = new Date();
  const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
};

export const formatCompactCount = (value) => {
  if (typeof value === "string") return value;
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return n.toLocaleString("en-US");
};
