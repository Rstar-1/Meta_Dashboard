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

export const BULK_UPLOAD_FORMATS = {
  Products: {
    title: "Products CSV / Excel Format",
    filename: "products-sample.csv",
    columns: [
      { header: "Product Name", required: true, note: "Product title", example: "Standard PVC Strip Curtain" },
      { header: "Category", required: true, note: "Category name or ID (PCAT-001)", example: "PVC Strip Curtains" },
      { header: "Price", required: true, note: "Numeric price in INR", example: "1499" },
      { header: "Stock", required: false, note: "Total stock quantity", example: "50" },
      { header: "Unit", required: false, note: "Pcs, Kg, Rolls, Meters, Sets, Boxes...", example: "Rolls" },
      { header: "Currency", required: false, note: "Default: INR", example: "INR" },
      { header: "In Stock", required: false, note: "Yes / No (true / false)", example: "Yes" },
      { header: "Trending", required: false, note: "Yes / No (true / false)", example: "No" },
      { header: "Severity", required: false, note: "pending | approved | rejected", example: "approved" },
      { header: "Short Description", required: false, note: "Brief summary", example: "Transparent cold storage curtain" },
      { header: "Description", required: false, note: "Full product description", example: "2mm thick industrial PVC curtain roll" },
      { header: "Tags", required: false, note: "Comma-separated badges", example: "Bestseller, Cold Storage" },
      { header: "Vendor", required: false, note: "Vendor name, mobile, email, or ID", example: "Jubliant Metal" },
      { header: "Active", required: false, note: "Yes / No (default: Yes)", example: "Yes" },
    ],
  },
  "Product Category": {
    title: "Product Category CSV / Excel Format",
    filename: "product-categories-sample.csv",
    columns: [
      { header: "Category Name", required: true, note: "Unique category name", example: "Cold Storage Curtains" },
      { header: "Description", required: false, note: "Category summary", example: "Insulated door curtains for cold rooms" },
      { header: "Icon Name", required: false, note: "Icon identifier from ICON_NAMES", example: "Curtain" },
      { header: "Slug", required: false, note: "URL slug (auto-generated if omitted)", example: "cold-storage-curtains" },
      { header: "Vendor", required: false, note: "Vendor name, mobile, email, or ID", example: "Jubliant Metal" },
      { header: "Active", required: false, note: "Yes / No (default: Yes)", example: "Yes" },
    ],
  },
  Blogs: {
    title: "Blogs CSV / Excel Format",
    filename: "blogs-sample.csv",
    columns: [
      { header: "Blog Title", required: true, note: "Article title", example: "Cold Storage PVC Curtain Guide" },
      { header: "Category", required: true, note: "Blog category name or ID (BCAT-001)", example: "Warehouse & Cold Storage" },
      { header: "Description", required: true, note: "Full article content", example: "Detailed guide for freezer curtain installation..." },
      { header: "Short Description", required: false, note: "Brief article excerpt", example: "How PVC curtains save energy in cold rooms" },
      { header: "Quote", required: false, note: "Featured pull quote", example: "Cut cooling loss by up to 40%" },
      { header: "Tags", required: false, note: "Comma-separated tags", example: "Warehouse, Efficiency" },
      { header: "Vendor", required: false, note: "Vendor name, mobile, email, or ID", example: "Jubliant Metal" },
      { header: "Active", required: false, note: "Yes / No (default: Yes)", example: "Yes" },
    ],
  },
  "Blog Category": {
    title: "Blog Category CSV / Excel Format",
    filename: "blog-categories-sample.csv",
    columns: [
      { header: "Category Name", required: true, note: "Unique blog category name", example: "Warehouse & Cold Storage" },
      { header: "Vendor", required: false, note: "Vendor name, mobile, email, or ID", example: "Jubliant Metal" },
      { header: "Active", required: false, note: "Yes / No (default: Yes)", example: "Yes" },
    ],
  },
  Seo: {
    title: "SEO CSV / Excel Format",
    filename: "seo-sample.csv",
    columns: [
      { header: "Name", required: true, note: "Unique internal identifier key", example: "cold-curtains" },
      { header: "Path", required: true, note: "Canonical route URL path", example: "/products/cold-curtains" },
      { header: "Page", required: false, note: "Display page name", example: "Cold Curtains Page" },
      { header: "Page Type", required: false, note: "website | article | product | business", example: "product" },
      { header: "Meta Title", required: false, note: "SEO title tag (50-65 chars)", example: "PVC Strip Curtains | Ashmita Vinyls" },
      { header: "Meta Description", required: false, note: "SEO meta description (120-160 chars)", example: "Industrial PVC strip curtains supplier in India." },
      { header: "Keywords", required: false, note: "Comma-separated target keywords", example: "pvc strip curtains, freezer curtains" },
      { header: "NoIndex", required: false, note: "Yes / No (default: No)", example: "No" },
      { header: "Vendor", required: false, note: "Vendor name, mobile, email, or ID", example: "Jubliant Metal" },
      { header: "Active", required: false, note: "Yes / No (default: Yes)", example: "Yes" },
    ],
  },
  Leads: {
    title: "Leads CSV / Excel Format",
    filename: "leads-sample.csv",
    columns: [
      { header: "Category", required: false, note: "enquiry | manual (default: enquiry)", example: "enquiry" },
      { header: "Name", required: true, note: "Lead contact full name", example: "Rahul Sharma" },
      { header: "Mobile", required: false, note: "10-digit phone number", example: "9876543210" },
      { header: "Email", required: false, note: "Contact email address", example: "rahul@company.com" },
      { header: "Location", required: false, note: "City / address", example: "Mumbai, Maharashtra" },
      { header: "Severity", required: false, note: "low | medium | high", example: "high" },
      { header: "Description", required: false, note: "Requirement details / notes", example: "Need 100 rolls of 2mm PVC curtain" },
      { header: "Quantity", required: false, note: "Numeric quantity", example: "100" },
      { header: "Vendor", required: false, note: "Vendor name, mobile, email, or ID", example: "Jubliant Metal" },
      { header: "Active", required: false, note: "Yes / No (default: Yes)", example: "Yes" },
    ],
  },
  Candidate: {
    title: "Candidates CSV / Excel Format",
    filename: "candidates-sample.csv",
    columns: [
      { header: "Company", required: false, note: "Company name or ID", example: "Himalayan Tech Pvt. Ltd." },
      { header: "Full Name", required: true, note: "Candidate full name", example: "Pooja KC" },
      { header: "Email", required: false, note: "Candidate email address", example: "pooja@mail.com" },
      { header: "Phone", required: false, note: "10-digit mobile number", example: "9841000003" },
      { header: "Position", required: true, note: "Role / designation applied", example: "Store Manager" },
      { header: "Salary", required: false, note: "Monthly expected salary", example: "35000" },
      { header: "Stage", required: false, note: "Applied | Screening | Interview | Selected | Offer Sent | Hired | Rejected", example: "Applied" },
      { header: "Active", required: false, note: "Yes / No (default: Yes)", example: "Yes" },
    ],
  },
};

export const buildSampleCsv = (format) => {
  if (!format?.columns?.length) return "";
  const esc = (v) => {
    const s = String(v ?? "");
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const headers = format.columns.map((c) => esc(c.header)).join(",");
  const sample = format.columns.map((c) => esc(c.example)).join(",");
  return `\uFEFF${headers}\r\n${sample}\r\n`;
};
