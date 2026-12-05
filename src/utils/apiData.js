export const DEFAULT_PAGE = [
  {
    title: "Dashboard",
    path: "/dashboard",
    icon: "Grid",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Analytics",
    path: "/analytic",
    icon: "Zap",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Scheduler",
    path: "/scheduler",
    icon: "Calendar",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Github",
    path: "/github",
    category: "Builder",
    icon: "Code",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Social Media",
    path: "/social-media",
    category: "Builder",
    icon: "Paperclip",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Hostinger",
    path: "/hostinger",
    category: "Builder",
    icon: "Rocket",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Architecture",
    path: "/arc",
    category: "Overview",
    icon: "Box",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Projects",
    path: "/projects",
    category: "Overview",
    icon: "Clipboard",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Management",
    path: "/management",
    category: "Overview",
    icon: "File",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "System & Users",
    path: "/users",
    category: "Settings",
    icon: "Customers",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Roles",
    path: "/roles",
    category: "Settings",
    icon: "Settings",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
];

const createInfoTree = (projectName, category, sectionName, label) => [
  {
    id: "src",
    name: "src",
    type: "folder",
    defaultOpen: true,
    children: [
      {
        id: "components",
        name: "components",
        type: "folder",
        defaultOpen: true,
        children: [
          {
            id: "Info.txt",
            name: "Info.txt",
            type: "file",
            path: "src / components / Info.txt",
            code: `Project: ${projectName}\nCategory: ${category}\nSection: ${sectionName}\nItem: ${label}\n`,
          },
        ],
      },
    ],
  },
];

const createSidebarItems = (projectId, projectName, category, sections) => {
  const prefix = projectId.toLowerCase();
  const baseInfo = [
    { label: "Project", value: projectName },
    { label: "Category", value: category },
  ];

  return sections.map((sec, sIdx) => ({
    id: `${prefix}-sec-${sIdx + 1}`,
    name: sec.name,
    isOpen: Boolean(sec.isOpen ?? sIdx === 0),
    files: sec.files || createInfoTree(projectName, category, sec.name, sec.children.map((c) => (typeof c === "string" ? c : c.name)).join(", ")),
    info: [
      ...baseInfo,
      { label: "Type", value: "Folder" },
      { label: "Items", value: `${sec.children.length} Files` },
      { label: "Created By", value: "Admin" },
      { label: "Modified", value: "Sep 17, 2020 4:25" },
    ],
    children: sec.children.map((child, cIdx) => {
      const item = typeof child === "string" ? { name: child } : child;
      return {
        id: item.id || `${prefix}-file-${sIdx + 1}-${cIdx + 1}`,
        name: item.name,
        files: item.files || createInfoTree(projectName, category, sec.name, item.name),
        info: item.info || [
          ...baseInfo,
          { label: "Section", value: sec.name },
          { label: "Type", value: "File" },
          { label: "Created By", value: "Admin" },
          { label: "Modified", value: "Sep 17, 2020 4:25" },
          { label: "Created", value: "Sep 10, 2020 2:25" },
        ],
      };
    }),
  }));
};

const createProject = (id, name, category, sections) => ({
  id,
  name,
  category,
  sidebarItems: createSidebarItems(id, name, category, sections),
});

const CLIENT_SECTIONS = [
  { name: "Information", children: ["Overview", "Components"] },
  { name: "Updates", children: ["15-02-2026", "17-02-2026", "21-02-2026"] },
];

const CLIENT_PROJECTS = [
  ["Inra Click", "Company"],
  ["Krishi Engineering", "Metal"],
  ["Jubliant Metal", "Metal"],
  ["United Brothers", "Carpet"],
  ["Shri Hari", "Hospital"],
  ["Real Rainwear", "Raincoat"],
  ["Petset Pro", "Pet"],
  ["Mayur Computers", "Printer"],
  ["Ashmita Vinyls", "PVC"],
];

export const APPDATA = [
  createProject("PRJ-001", "Generic", "Sections", [
    { name: "Common", children: ["Header", "Footer", "Components"] },
    { name: "Sections", children: ["HeroBanner", "Banner", "AboutUs", "Product", "Blogs", "Testimonial"] },
  ]),
  ...CLIENT_PROJECTS.map(([name, category], idx) =>
    createProject(`PRJ-${String(idx + 2).padStart(3, "0")}`, name, category, CLIENT_SECTIONS),
  ),
];

export const SIDEBAR_ITEMS = APPDATA[0]?.sidebarItems || [];

export const SETTINGS_LIST = [
  { key: "completed", label: "Completed", defaultValue: true },
  { key: "active", label: "Active", defaultValue: false },
];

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
