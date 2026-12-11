export * from "./tableColumns";

const crud = (key) => [`view_${key}`, `edit_${key}`, `trash_${key}`];

const CUSTOMER_PAGES = {
  Dashboard: ["view_dashboard"],
  Profile: ["view_profile"],
};

const withBaseAccess = (extras = {}, { scheduler = true } = {}) => ({
  Full_Access: ["Full_Access"],
  ...CUSTOMER_PAGES,
  Domain: ["view_domain"],
  Location: crud("location"),
  ...(scheduler ? { Scheduler: crud("scheduler") } : {}),
  ...extras,
  "System Users": crud("systemuser"),
});

export const ROLE_CONFIGS = {
  admin: { Full_Access: ["Full_Access"] },
  vendor: withBaseAccess({
    "Products Category": crud("product_categories"),
    "Blogs Category": crud("blog_categories"),
    Products: crud("products"),
    Blogs: crud("blogs"),
    SEO: crud("seo"),
    Leads: crud("leads"),
  }),
  manager: withBaseAccess({
    Whatsapp: crud("whatsapp"),
    Gmail: crud("gmail"),
    SMS: crud("sms"),
    YouTube: crud("youtube"),
    Facebook: crud("facebook"),
    Instagram: crud("instagram"),
  }),
  hr: withBaseAccess({
    Company: crud("comapny"),
    Recruitment: crud("recruitment"),
  }),
  accountant: withBaseAccess(
    {
      Statement: crud("statement"),
      Company: crud("comapny"),
      Recruitment: crud("recruitment"),
    },
    { scheduler: false },
  ),
  customer: CUSTOMER_PAGES,
};

export const ICON_NAMES = [
  "Home",
  "Grid",
  "Management",
  "GitHub",
  "CMS",
  "AI",
  "Meta",
  "Json",
  "Builder",
  "Google Analytic",
  "Task Manager",
  "Reviews",
  "Analytic",
  "ChevronRight",
  "ChevronLeft",
  "ChevronDown",
  "ChevronUp",
  "ChevronsUpDown",
  "Info",
  "Alert",
  "Filter",
  "MoreVertical",
  "Users",
  "Customers",
  "Settings",
  "Reports",
  "Sun",
  "Moon",
  "Help",
  "Logout",
  "Lock",
  "Unlock",
  "Star",
  "Search",
  "Loading",
  "Edit",
  "Trash",
  "MapPin",
  "Shield",
  "Grow",
  "Business",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUpRight",
  "ArrowUp",
  "ArrowDown",
  "Google",
  "Trustpilot",
  "FacebookCircle",
  "YouTube",
  "Instagram",
  "Check",
  "WhatsApp",
  "Twitter",
  "LinkedIn",
  "CopyLink",
  "Heart",
  "Trending",
  "Send",
  "LinkedInOutline",
  "TwitterOutline",
  "Cart",
  "Bag",
  "Percent",
  "Receipt",
  "Mail",
  "Map",
  "Clock",
  "Phone",
  "Support",
  "Payment",
  "Refresh",
  "Clipboard",
  "Box",
  "Sheets",
  "GridDots",
  "Building",
  "Media",
  "Globe",
  "Award",
  "Curtain",
  "Film",
  "CurtainAlt",
  "ClearFilm",
  "Menu",
  "Close",
  "Feather",
  "Code",
  "Rocket",
  "Zap",
  "Video",
  "Hangup",
  "Volume",
  "Eye",
  "EyeOff",
  "Calendar",
  "ExternalLink",
  "Upload",
  "File",
  "Plus",
  "Minus",
  "Bot",
  "Sparkles",
  "Battery",
  "Screen",
  "Display",
  "CaseGrid",
  "Play",
  "Swap",
  "Forward",
  "ThumbsUp",
  "ThumbsDown",
  "CheckCircle",
  "Bookmark",
  "Smile",
  "Paperclip",
  "List",
  "Image",
  "Bell",
];

export const AVATAR_PALETTE = [
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#06b6d4",
  "#6366f1",
];

const mergeRoleConfigs = (configs = ROLE_CONFIGS) =>
  Object.assign({}, ...Object.values(configs), configs.admin);

export const ROLE_ACCESS_CONFIG = mergeRoleConfigs();

export const resolveRoleAccessConfig = (roleName = "", configs = ROLE_CONFIGS) => {
  const clean = String(roleName || "").trim().toLowerCase();
  if (/admin|dev/.test(clean)) return configs.admin || ROLE_CONFIGS.admin;
  const key = Object.keys(configs).find((k) => clean.includes(k));
  return (key && configs[key]) || mergeRoleConfigs(configs);
};

export const getPermissionsForPages = (pages = [], roleName = "", configs = ROLE_CONFIGS) => {
  const cfg = resolveRoleAccessConfig(roleName, configs);
  const allCfg = mergeRoleConfigs(configs);
  return Array.from(new Set((pages || []).flatMap((p) => cfg[p] || allCfg[p] || [])));
};

export const getDefaultRoleAccess = (roleName = "", configs = ROLE_CONFIGS) => {
  const cfg = resolveRoleAccessConfig(roleName, configs);
  const specific = Object.keys(cfg).filter((k) => k !== "Full_Access");
  const pages = specific.length ? specific : ["Full_Access"];
  return { pages, permissions: getPermissionsForPages(pages, roleName, configs) };
};

export const STATUS_OPTIONS = [
  { label: "All Status", value: "all" },
  { label: "Active", value: "Active" },
  { label: "Inactive", value: "Inactive" },
];
