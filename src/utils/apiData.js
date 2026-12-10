import {
  LOCATION_COLUMNS,
  SCHEDULE_COLUMNS,
  blogCategoriesTableColumns,
  blogsTableColumns,
  enquiryLeadsColumns,
  leadsTableColumns,
  manualLeadsColumns,
  ordersLeadsColumns,
  productCategoriesTableColumns,
  productsTableColumns,
  reviewsTableColumns,
  rolesTableColumns,
  seoTableColumns,
  usersTableColumns,
} from "./tableColumns";

export * from "./tableColumns";

export const SCHEDULE_FORM_FIELDS = [
  {
    name: "title",
    label: "Task Title",
    type: "text",
    required: true,
    placeholder: "Enter schedule title",
  },
  {
    name: "role",
    label: "Role",
    type: "select",
    required: true,
    defaultValue: "Vendor",
    options: [
      { label: "Vendor", value: "Vendor" },
      { label: "Manager", value: "Manager" },
      { label: "HR", value: "HR" },
      { label: "Accountant", value: "Accountant" },
    ],
  },
  {
    name: "category",
    label: "Category",
    type: "select",
    defaultValue: "Products",
    options: [
      { label: "Products", value: "Products" },
      { label: "Products Category", value: "Products Category" },
      { label: "Blog", value: "Blog" },
      { label: "Blog Category", value: "Blog Category" },
      { label: "Seo", value: "Seo" },
      { label: "Leads", value: "Leads" },
    ],
  },
  {
    name: "priority",
    label: "Priority",
    type: "select",
    defaultValue: "medium",
    options: [
      { label: "Low", value: "low" },
      { label: "Medium", value: "medium" },
      { label: "High", value: "high" },
    ],
  },
  {
    name: "scheduledAt",
    label: "Scheduled Date & Time",
    type: "datetime-local",
    required: true,
  },
];

export const INITIAL_SCHEDULES = [
  {
    id: "SCH-001",
    title: "Vendor Catalog Sync",
    role: "Vendor",
    assignee: "Ashwini Sawant",
    category: "Operations",
    scheduledAt: "2026-12-08T16:20",
    priority: "high",
    description: "Sync inventory stock counts and seasonal pricing updates",
    isActive: true,
    isDeleted: false,
  },
  {
    id: "SCH-002",
    title: "Festive Product Launch",
    role: "Vendor",
    assignee: "Ashwini Sawant",
    category: "Campaign",
    scheduledAt: "2026-12-10T18:20",
    priority: "medium",
    description: "Auto-publish winter PVC curtain catalog updates",
    isActive: true,
    isDeleted: false,
  },
  {
    id: "SCH-003",
    title: "Social Campaign Review",
    role: "Manager",
    assignee: "Priya Verma",
    category: "Campaign",
    scheduledAt: "2026-12-11T10:30",
    priority: "medium",
    description: "Approve weekly social media calendar and ad creatives",
    isActive: true,
    isDeleted: false,
  },
  {
    id: "SCH-004",
    title: "Monthly Onboarding Orientation",
    role: "HR",
    assignee: "Neha Kapoor",
    category: "Payroll & Review",
    scheduledAt: "2026-12-12T11:00",
    priority: "medium",
    description: "Conduct induction session and document verification",
    isActive: true,
    isDeleted: false,
  },
  {
    id: "SCH-005",
    title: "Q4 GST & Invoice Reconciliation",
    role: "Accountant",
    assignee: "Rohan Mehta",
    category: "Audit & Tax",
    scheduledAt: "2026-12-13T14:00",
    priority: "high",
    description: "Reconcile vendor payouts and monthly tax ledger entries",
    isActive: true,
    isDeleted: false,
  },
];

const SCHEDULER_TABS = [
  {
    icon: "Calendar",
    name: "Scheduler",
    value: "scheduler",
    tableLayout: false,
    filter: false,
    count: 0,
    FORMFIELDS: SCHEDULE_FORM_FIELDS,
    addBtnText: "Add Task",
  },
  {
    icon: "File",
    name: "Documents",
    value: "documents",
    tableLayout: true,
    filter: true,
    count: 0,
    columns: SCHEDULE_COLUMNS,
    FORMFIELDS: SCHEDULE_FORM_FIELDS,
    tableTitle: "Scheduled & Auto-Published Tasks",
    tableSubtitle: "All scheduled tasks and records automatically published at their scheduled date & time",
    searchPlaceholder: "Search schedules by ID, title, assignee, or category...",
    addBtnText: "Add Task",
  },
  {
    icon: "trash",
    name: "Trash",
    value: "trash",
    tableLayout: true,
    filter: true,
    count: 0,
    columns: SCHEDULE_COLUMNS,
    tableTitle: "Deleted Schedules",
  },
];

export const CATALOG_SECTIONS = {
  Products: {
    icon: "Sheets",
    name: "Products",
    key: "Products",
    color: "#1e74db",
    count: 0,
    entityName: "Product",
    itemName: "products",
    headerIcon: "Bag",
    headerTitle: "Products & Inventory",
    headerSub:
      "Manage product master catalog, categories, stock levels, and customer reviews",
    filterDescription:
      "Filter products by inventory status, product category, severity, or search keywords",
    LayoutTabs: [
      {
        icon: "Box",
        name: "All Products",
        value: "all",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: productsTableColumns,
        tableTitle: "Product Master Catalog",
        tableSubtitle:
          "Complete SKU inventory with live pricing, stock availability, and ratings",
        searchPlaceholder:
          "Search by product name, SKU, price, or description...",
        addBtnText: "Add Product",
      },
      {
        icon: "Box",
        name: "Review",
        value: "reviews",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: reviewsTableColumns,
        extraParams: { type: "product" },
        tableTitle: "Product Reviews",
        tableSubtitle: "Customer product ratings and moderation status",
        searchPlaceholder: "Search product reviews...",
        addBtnText: "Add Review",
      },
      {
        icon: "trash",
        name: "Trash",
        value: "trash",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: productsTableColumns,
      },
    ],
  },
  "Product Category": {
    icon: "Clipboard",
    name: "Products Category",
    key: "Product Category",
    color: "#0ea5e9",
    count: 0,
    entityName: "Product Category",
    itemName: "product categories",
    headerIcon: "Box",
    headerTitle: "Product Categories",
    headerSub:
      "Organize SKU inventory by product categories and icon identifiers",
    filterDescription: "Filter product categories by status or search keywords",
    LayoutTabs: [
      {
        icon: "Box",
        name: "All Categories",
        value: "all",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: productCategoriesTableColumns,
        tableTitle: "Product Categories",
        tableSubtitle: "Organize SKU inventory by product category",
        searchPlaceholder: "Search product categories...",
        addBtnText: "Add Category",
      },
      {
        icon: "trash",
        name: "Trash",
        value: "trash",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: productCategoriesTableColumns,
      },
    ],
  },
  Blogs: {
    icon: "Media",
    name: "Blogs",
    key: "Blogs",
    color: "#6366f1",
    count: 0,
    entityName: "Blog",
    itemName: "articles",
    headerIcon: "Reports",
    headerTitle: "Blogs & Editorial",
    headerSub: "Manage editorial articles, read times, and reader reviews",
    filterDescription:
      "Filter articles by publication status, blog category, or keyword search",
    LayoutTabs: [
      {
        icon: "Box",
        name: "All Articles",
        value: "all",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: blogsTableColumns,
        tableTitle: "Editorial Articles Master",
        tableSubtitle:
          "Complete publication master with authors, categories, read times, and comments",
        searchPlaceholder:
          "Search articles by title, excerpt, author, or ID...",
        addBtnText: "Add Article",
      },
      {
        icon: "Box",
        name: "Review",
        value: "reviews",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: reviewsTableColumns,
        extraParams: { type: "blog" },
        tableTitle: "Article Reviews",
        tableSubtitle: "Reader ratings, feedback, and review moderation",
        searchPlaceholder: "Search article reviews...",
        addBtnText: "Add Review",
      },
      {
        icon: "trash",
        name: "Trash",
        value: "trash",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: blogsTableColumns,
      },
    ],
  },
  "Blog Category": {
    icon: "Clipboard",
    name: "Blogs Category",
    key: "Blog Category",
    color: "#8b5cf6",
    count: 0,
    entityName: "Blog Category",
    itemName: "blog categories",
    headerIcon: "Clipboard",
    headerTitle: "Blog Categories",
    headerSub: "Manage editorial topic categories and article counts",
    filterDescription: "Filter blog categories by status or search keywords",
    LayoutTabs: [
      {
        icon: "Box",
        name: "All Categories",
        value: "all",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: blogCategoriesTableColumns,
        tableTitle: "Blog Categories",
        tableSubtitle: "Manage editorial topic categories and article counts",
        searchPlaceholder: "Search blog categories...",
        addBtnText: "Add Category",
      },
      {
        icon: "trash",
        name: "Trash",
        value: "trash",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: blogCategoriesTableColumns,
      },
    ],
  },
  Seo: {
    icon: "Trending",
    name: "Seo",
    key: "Seo",
    color: "#10b981",
    count: 0,
    entityName: "SEO",
    itemName: "pages",
    headerIcon: "Trending",
    headerTitle: "SEO & Page Metadata",
    headerSub:
      "Live status of search engine indexing, target keywords, and on-page metadata",
    filterDescription:
      "Filter pages by indexation health, crawler status, or keywords",
    LayoutTabs: [
      {
        icon: "Box",
        name: "All Pages",
        value: "all",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: seoTableColumns,
        tableTitle: "Page Metadata & Health",
        tableSubtitle:
          "Live status of search engine indexing, target keywords, and on-page metadata",
        searchPlaceholder: "Search by page name, route, title, or keywords...",
        addBtnText: "Add Page SEO",
      },
      {
        icon: "trash",
        name: "Trash",
        value: "trash",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: seoTableColumns,
      },
    ],
  },
  Leads: {
    icon: "Customers",
    name: "Leads",
    key: "Leads",
    color: "#f59e0b",
    count: 0,
    entityName: "Lead",
    itemName: "leads",
    headerIcon: "Customers",
    headerTitle: "Leads & Enquiries",
    headerSub:
      "Manage enquiry leads, manual entries, product orders, and severity status",
    filterDescription: "Filter leads by status, severity, or search keywords",
    defaultTab: "enquiry",
    LayoutTabs: [
      {
        icon: "Box",
        name: "Enquiry",
        value: "enquiry",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: enquiryLeadsColumns,
        extraParams: { category: "enquiry" },
        tableTitle: "Enquiry Leads",
        tableSubtitle:
          "Incoming customer enquiries, vendor assignments, and severity status",
        searchPlaceholder:
          "Search enquiry leads by ID, name, mobile, or email...",
        addBtnText: "Add Lead",
      },
      {
        icon: "Box",
        name: "Manual",
        value: "manual",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: manualLeadsColumns,
        extraParams: { category: "manual" },
        tableTitle: "Manual Leads",
        tableSubtitle:
          "Manually captured customer leads with location and severity",
        searchPlaceholder:
          "Search manual leads by name, mobile, email, or location...",
        addBtnText: "Add Lead",
      },
      {
        icon: "Box",
        name: "Orders",
        value: "orders",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: ordersLeadsColumns,
        extraParams: { category: "product" },
        tableTitle: "Product Order Leads",
        tableSubtitle:
          "Product order requests with specifications and quantities",
        searchPlaceholder: "Search order leads by ID or product...",
        addBtnText: "Add Order Lead",
      },
      {
        icon: "trash",
        name: "Trash",
        value: "trash",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: leadsTableColumns,
        tableTitle: "Deleted Leads",
      },
    ],
  },
};

const toVendorPageConfig = (sectionKey, { title, path, category, icon }) => {
  const sec = CATALOG_SECTIONS[sectionKey];
  return {
    title,
    path,
    ...(category ? { category } : {}),
    icon,
    sectionKey,
    description: sec.headerSub,
    entityName: sec.entityName,
    itemName: sec.itemName,
    headerIcon: sec.headerIcon,
    LayoutTitle: sec.headerTitle,
    LayoutDesc: sec.headerSub,
    filterDescription: sec.filterDescription,
    defaultTab: sec.defaultTab,
    LayoutSidebar: [],
    LayoutTabs: sec.LayoutTabs,
  };
};

const toManagerPageConfig = (
  platform,
  { title, path, icon, desc, category = "Overview" },
) => ({
  title,
  path,
  platform,
  category,
  icon,
  description: desc,
  LayoutTitle: title,
  LayoutDesc: desc,
  LayoutSidebar: [],
  LayoutTabs: [
    {
      icon: "Media",
      name: "Channel",
      value: "channel",
      tableLayout: false,
      filter: false,
      count: 0,
    },
    {
      icon: "Plus",
      name: "Create Post",
      value: "creator",
      tableLayout: false,
      filter: false,
      count: 0,
    },
    {
      icon: "Shield",
      name: "OAuth Connections",
      value: "connections",
      tableLayout: false,
      filter: false,
      count: 0,
    },
    {
      icon: "Reports",
      name: "Published Feed",
      value: "feed",
      tableLayout: true,
      filter: true,
      count: 0,
    },
    {
      icon: "Analytic",
      name: "Analytics",
      value: "analytics",
      tableLayout: true,
      filter: true,
      count: 0,
    },
  ],
});

export const SOCIAL_STUDIO_PAGE = {
  title: "Social Media",
  path: "/social",
  category: "Management",
  icon: "Builder",
  headerIcon: "Paperclip",
  description:
    "Create AI captions, connect OAuth channels, publish posts & track analytics across Facebook, Instagram & YouTube",
  LayoutTitle: "Social Media Studio",
  LayoutDesc:
    "Create AI captions, connect OAuth channels, publish posts & track analytics across Facebook, Instagram & YouTube",
  LayoutSidebar: [
    {
      icon: "FacebookCircle",
      name: "Facebook",
      key: "facebook",
      iconFill: "#ffffff",
      color: "#1877F2",
      count: 0,
    },
    {
      icon: "Instagram",
      name: "Instagram",
      key: "instagram",
      iconFill: "#ffffff",
      color: "#E1306C",
      count: 0,
    },
    {
      icon: "YouTube",
      name: "YouTube",
      key: "youtube",
      iconFill: "#ffffff",
      color: "#FF0000",
      count: 0,
    },
  ],
  LayoutTabs: [
    {
      icon: "Plus",
      name: "Content Creator",
      value: "creator",
      tableLayout: false,
      filter: false,
      count: 0,
    },
    {
      icon: "Shield",
      name: "OAuth Connections",
      value: "connections",
      tableLayout: false,
      filter: false,
      count: 0,
    },
    {
      icon: "Media",
      name: "Published Feed",
      value: "feed",
      tableLayout: true,
      filter: true,
      count: 0,
    },
    {
      icon: "Analytic",
      name: "Analytics",
      value: "analytics",
      tableLayout: true,
      filter: true,
      count: 0,
    },
  ],
};

const PROJECT_TABS = [
  {
    name: "GitHub",
    value: "github",
    icon: "GitHub",
    tableLayout: false,
    filter: true,
    params: { isDeleted: false },
  },
  {
    name: "Hostinger",
    value: "hostinger",
    icon: "Rocket",
    tableLayout: false,
    filter: true,
    params: { isDeleted: false },
  },
  {
    name: "Social Media",
    value: "socialmedia",
    icon: "Paperclip",
    tableLayout: false,
    filter: true,
    params: { isDeleted: false },
  },
  {
    name: "Trash",
    value: "trash",
    icon: "Trash",
    tableLayout: false,
    filter: true,
    params: { isDeleted: true },
  },
];

// Admin Sidebar
export const DEFAULT_PAGE = [
  {
    title: "Dashboard",
    path: "/dashboard",
    icon: "Grid",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Scheduler",
    path: "/scheduler",
    icon: "Calendar",
    description: "Manage product master catalog",
    LayoutTitle: "Calendar",
    LayoutDesc:
      "Manage product master catalog, categories, stock levels, and customer reviews",
    LayoutSidebar: ["Vendor", "Manager", "HR", "Accountant"].map((name) => ({
      icon: "Box",
      name,
      count: 0,
      LayoutTabs: SCHEDULER_TABS,
    })),
    LayoutTabs: SCHEDULER_TABS,
  },
  {
    title: "Location",
    path: "/location",
    icon: "Map",
    headerIcon: "MapPin",
    description:
      "Browse curated destinations, water activities, guided tours, and live map pins",
    LayoutTitle: "Map Explorer",
    LayoutDesc:
      "Browse curated destinations, water activities, guided tours, and live map pins",
    LayoutSidebar: [
      {
        icon: "Box",
        name: "Vendor",
        count: 0,
        LayoutTabs: [
          {
            icon: "MapPin",
            name: "All Locations",
            value: "all",
            tableLayout: false,
            filter: false,
            count: 0,
          },
        ],
      },
      {
        icon: "Box",
        name: "HR",
        count: 0,
        LayoutTabs: [
          {
            icon: "MapPin",
            name: "All Locations",
            value: "all",
            tableLayout: false,
            filter: false,
            count: 0,
          },
          {
            icon: "File",
            name: "Document",
            value: "document",
            tableLayout: true,
            filter: true,
            count: 0,
            columns: LOCATION_COLUMNS,
            tableTitle: "Locations Directory",
            tableSubtitle:
              "All mapped and newly added locations with coordinates",
            searchPlaceholder: "Search locations by city, title, or address...",
            addBtnText: "Add Location",
          },
          {
            icon: "Trash",
            name: "Trash",
            value: "trash",
            tableLayout: true,
            filter: true,
            count: 0,
            columns: LOCATION_COLUMNS,
            tableTitle: "Deleted Locations",
          },
        ],
      },
    ],
  },
  {
    title: "Projects",
    path: "/projects",
    category: "Overview",
    icon: "Clipboard",
    headerIcon: "Builder",
    description:
      "Manage GitHub, Hostinger, and Social Media integration credentials & project workspaces",
    LayoutTitle: "Project Workspaces",
    LayoutDesc:
      "Manage GitHub, Hostinger, and Social Media integration credentials & project workspaces",
    LayoutSidebar: [],
    LayoutTabs: PROJECT_TABS,
  },
  {
    title: "HR Management",
    path: "/hr-management",
    category: "Management",
    icon: "Users",
    headerIcon: "Users",
    description:
      "Manage company departments, employee records, attendance, and payroll operations",
    LayoutTitle: "HR Management",
    LayoutDesc:
      "Manage company departments, employee records, attendance, and payroll operations",
    LayoutSidebar: [
      {
        icon: "Building",
        name: "Company",
        key: "Company",
        count: 0,
        LayoutTabs: [
          {
            icon: "Box",
            name: "Overview",
            value: "overview",
            tableLayout: false,
            filter: false,
            count: 0,
          },
          {
            icon: "Building",
            name: "Departments",
            value: "all",
            tableLayout: true,
            filter: true,
            count: 0,
          },
          {
            icon: "Trash",
            name: "Trash",
            value: "trash",
            tableLayout: true,
            filter: true,
            count: 0,
          },
        ],
      },
      {
        icon: "Users",
        name: "Employees",
        key: "Employees",
        count: 0,
        LayoutTabs: [
          {
            icon: "Users",
            name: "All Employees",
            value: "all",
            tableLayout: true,
            filter: true,
            count: 0,
          },
          {
            icon: "Calendar",
            name: "Attendance",
            value: "attendance",
            tableLayout: true,
            filter: true,
            count: 0,
          },
          {
            icon: "Trash",
            name: "Trash",
            value: "trash",
            tableLayout: true,
            filter: true,
            count: 0,
          },
        ],
      },
    ],
    LayoutTabs: [
      {
        icon: "Box",
        name: "Overview",
        value: "overview",
        tableLayout: false,
        filter: false,
        count: 0,
      },
      {
        icon: "Users",
        name: "All Records",
        value: "all",
        tableLayout: true,
        filter: true,
        count: 0,
      },
      {
        icon: "Trash",
        name: "Trash",
        value: "trash",
        tableLayout: true,
        filter: true,
        count: 0,
      },
    ],
  },
  {
    title: "Ecommerce",
    path: "/management",
    category: "Management",
    icon: "File",
    description: "Manage product master catalog",
    LayoutTitle: "Ecommerce",
    LayoutDesc:
      "Manage product master catalog, categories, stock levels, and customer reviews",
    LayoutSidebar: Object.values(CATALOG_SECTIONS),
    LayoutTabs: CATALOG_SECTIONS.Products.LayoutTabs,
  },
  {
    title: "Accounts",
    path: "/accounts",
    category: "Management",
    icon: "Task Manager",
    headerIcon: "Wallet",
    description:
      "Manage ledger accounts, profit & loss statements, invoices, and financial transactions",
    LayoutTitle: "Accounts & Finance",
    LayoutDesc:
      "Manage ledger accounts, profit & loss statements, invoices, and financial transactions",
    LayoutSidebar: [
      {
        icon: "Chart",
        name: "Profit & Loss",
        key: "ProfitLoss",
        count: 0,
        LayoutTabs: [
          {
            icon: "Chart",
            name: "Summary",
            value: "overview",
            tableLayout: false,
            filter: false,
            count: 0,
          },
          {
            icon: "Reports",
            name: "Statements",
            value: "all",
            tableLayout: true,
            filter: true,
            count: 0,
          },
          {
            icon: "Trash",
            name: "Trash",
            value: "trash",
            tableLayout: true,
            filter: true,
            count: 0,
          },
        ],
      },
      {
        icon: "Wallet",
        name: "Accounts",
        key: "Accounts",
        count: 0,
        LayoutTabs: [
          {
            icon: "Wallet",
            name: "Ledgers",
            value: "all",
            tableLayout: true,
            filter: true,
            count: 0,
          },
          {
            icon: "Trash",
            name: "Trash",
            value: "trash",
            tableLayout: true,
            filter: true,
            count: 0,
          },
        ],
      },
      {
        icon: "FileText",
        name: "Invoice",
        key: "Invoice",
        count: 0,
        LayoutTabs: [
          {
            icon: "FileText",
            name: "All Invoices",
            value: "all",
            tableLayout: true,
            filter: true,
            count: 0,
          },
          {
            icon: "Trash",
            name: "Trash",
            value: "trash",
            tableLayout: true,
            filter: true,
            count: 0,
          },
        ],
      },
    ],
    LayoutTabs: [
      {
        icon: "Wallet",
        name: "All Transactions",
        value: "all",
        tableLayout: true,
        filter: true,
        count: 0,
      },
      {
        icon: "Chart",
        name: "Summary",
        value: "overview",
        tableLayout: false,
        filter: false,
        count: 0,
      },
      {
        icon: "Trash",
        name: "Trash",
        value: "trash",
        tableLayout: true,
        filter: true,
        count: 0,
      },
    ],
  },
  toManagerPageConfig("facebook", {
    title: "Facebook",
    path: "/facebook",
    category: "Management",
    icon: "FacebookCircle",
    desc: "Manage connected Facebook Pages, publish feed posts or reels, and inspect channel activity",
  }),
  toManagerPageConfig("instagram", {
    title: "Instagram",
    path: "/instagram",
    category: "Management",
    icon: "Instagram",
    desc: "Manage connected Instagram Business profiles, publish posts or reels, and inspect channel media",
  }),
  toManagerPageConfig("youtube", {
    title: "Youtube",
    path: "/youtube",
    category: "Management",
    icon: "YouTube",
    desc: "Manage your YouTube channel library, upload videos or Shorts, and review channel analytics",
  }),
  {
    title: "System & Users",
    path: "/settings/users",
    category: "Settings",
    icon: "Customers",
    description:
      "Manage authorized platform operators, credential assignments, and access roles",
    LayoutTitle: "System Users",
    LayoutDesc:
      "Manage authorized platform operators, credential assignments, active sessions, and access roles",
    LayoutSidebar: [
      { icon: "Users", name: "All Users", role: "all", count: 0 },
    ],
    LayoutTabs: [
      {
        icon: "Users",
        name: "All Users",
        value: "all",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: usersTableColumns,
        tableTitle: "User Directory",
        searchPlaceholder: "Search users by name, email, role, or phone...",
        addBtnText: "Add User",
      },
      {
        icon: "trash",
        name: "Trash",
        value: "trash",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: usersTableColumns,
        tableTitle: "Deleted Users",
      },
    ],
  },
  {
    title: "Roles",
    path: "/settings/roles",
    category: "Settings",
    icon: "Settings",
    description:
      "Define security profiles, granular permissions, and access roles",
    LayoutTitle: "Role Permissions & RBAC",
    LayoutDesc:
      "Define security profiles, granular permissions, privilege hierarchies, and user assignments",
    LayoutSidebar: [],
    LayoutTabs: [
      {
        icon: "Shield",
        name: "All Roles",
        value: "all",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: rolesTableColumns,
        tableTitle: "Access Roles & Policies",
        tableSubtitle:
          "Define security profiles, granular permissions, privilege hierarchies, and user assignments",
        searchPlaceholder: "Search roles by name or key...",
        addBtnText: "Add Role",
      },
      {
        icon: "trash",
        name: "Trash",
        value: "trash",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: rolesTableColumns,
        tableTitle: "Deleted Roles",
      },
    ],
  },
];

// Vendor Sidebar
export const VENDOR_PAGE = [
  {
    title: "Dashboard",
    path: "/dashboard",
    icon: "Grid",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Scheduler",
    path: "/scheduler",
    icon: "Calendar",
    description: "Manage product master catalog",
  },
  {
    title: "Location",
    path: "/location",
    icon: "Map",
    headerIcon: "MapPin",
    description:
      "Browse curated destinations, water activities, guided tours, and live map pins",
    LayoutTitle: "Map Explorer",
    LayoutDesc:
      "Browse curated destinations, water activities, guided tours, and live map pins",
    LayoutSidebar: [],
    LayoutTabs: [
      {
        icon: "MapPin",
        name: "All Locations",
        value: "all",
        tableLayout: false,
        filter: false,
        count: 0,
      },
    ],
  },
  toVendorPageConfig("Leads", {
    title: "Leads",
    path: "/leads",
    icon: "Calendar",
  }),
  toVendorPageConfig("Product Category", {
    title: "Products",
    path: "/product-category",
    category: "Category",
    icon: "Map",
  }),
  toVendorPageConfig("Blog Category", {
    title: "Blogs",
    path: "/blog-category",
    category: "Category",
    icon: "File",
  }),
  toVendorPageConfig("Products", {
    title: "Products",
    path: "/products",
    category: "Management",
    icon: "Map",
  }),
  toVendorPageConfig("Blogs", {
    title: "Blogs",
    path: "/blogs",
    category: "Management",
    icon: "File",
  }),
  toVendorPageConfig("Seo", {
    title: "SEO",
    path: "/seo",
    category: "Management",
    icon: "File",
  }),
  {
    title: "Domain",
    path: "/domain",
    category: "Settings",
    icon: "Globe",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "System & Users",
    path: "/settings/users",
    category: "Settings",
    icon: "Customers",
    description:
      "Manage authorized platform operators, credential assignments, and access roles",
  },
];

// Manager Sidebar
export const MANAGER_PAGE = [
  {
    title: "Dashboard",
    path: "/dashboard",
    icon: "Grid",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Scheduler",
    path: "/scheduler",
    icon: "Calendar",
    description: "Manage product master catalog",
  },
  toManagerPageConfig("facebook", {
    title: "Facebook",
    path: "/facebook",
    icon: "FacebookCircle",
    desc: "Manage connected Facebook Pages, publish feed posts or reels, and inspect channel activity",
  }),
  toManagerPageConfig("instagram", {
    title: "Instagram",
    path: "/instagram",
    icon: "Instagram",
    desc: "Manage connected Instagram Business profiles, publish posts or reels, and inspect channel media",
  }),
  toManagerPageConfig("youtube", {
    title: "Youtube",
    path: "/youtube",
    icon: "YouTube",
    desc: "Manage your YouTube channel library, upload videos or Shorts, and review channel analytics",
  }),
  {
    title: "Whatsapp",
    path: "/whatsapp",
    category: "Campaign",
    icon: "WhatsApp",
    description:
      "Interactive location directory and regional territory map explorer",
  },
  {
    title: "Gmail",
    path: "/gmail",
    category: "Campaign",
    icon: "Google",
    description:
      "Interactive location directory and regional territory map explorer",
  },
  {
    title: "SMS",
    path: "/sms",
    category: "Campaign",
    icon: "Reviews",
    description:
      "Interactive location directory and regional territory map explorer",
  },
  {
    title: "Domain",
    path: "/domain",
    category: "Settings",
    icon: "Globe",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "System & Users",
    path: "/settings/users",
    category: "Settings",
    icon: "Customers",
    description:
      "Manage authorized platform operators, credential assignments, and access roles",
  },
];

// HR Sidebar
export const HR_PAGE = [
  {
    title: "Dashboard",
    path: "/dashboard",
    icon: "Grid",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Scheduler",
    path: "/scheduler",
    icon: "Calendar",
    description: "Manage product master catalog",
  },
  {
    title: "Location",
    path: "/location",
    icon: "Map",
    headerIcon: "MapPin",
    description:
      "Browse curated destinations, water activities, guided tours, and live map pins",
    LayoutTitle: "Map Explorer",
    LayoutDesc:
      "Browse curated destinations, water activities, guided tours, and live map pins",
    LayoutSidebar: [],
    LayoutTabs: [
      {
        icon: "MapPin",
        name: "All Locations",
        value: "all",
        tableLayout: false,
        filter: false,
        count: 0,
      },
      {
        icon: "File",
        name: "Document",
        value: "document",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: LOCATION_COLUMNS,
        tableTitle: "Locations Directory",
        tableSubtitle: "All mapped and newly added locations with coordinates",
        searchPlaceholder: "Search locations by city, title, or address...",
        addBtnText: "Add Location",
      },
    ],
  },
  {
    title: "Company",
    path: "/company",
    category: "Management",
    icon: "Globe",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Employes",
    path: "/employes",
    category: "Management",
    icon: "Globe",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Domain",
    path: "/domain",
    category: "Settings",
    icon: "Globe",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "System & Users",
    path: "/settings/users",
    category: "Settings",
    icon: "Customers",
    description:
      "Manage authorized platform operators, credential assignments, and access roles",
  },
];

// Accountant Sidebar
export const ACCOUNTANT_PAGE = [
  {
    title: "Dashboard",
    path: "/dashboard",
    icon: "Grid",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Scheduler",
    path: "/scheduler",
    icon: "Calendar",
    description: "Manage product master catalog",
  },
  {
    title: "Location",
    path: "/location",
    icon: "Map",
    headerIcon: "MapPin",
    description:
      "Browse curated destinations, water activities, guided tours, and live map pins",
    LayoutTitle: "Map Explorer",
    LayoutDesc:
      "Browse curated destinations, water activities, guided tours, and live map pins",
    LayoutSidebar: [],
    LayoutTabs: [
      {
        icon: "MapPin",
        name: "All Locations",
        value: "all",
        tableLayout: false,
        filter: false,
        count: 0,
      },
      {
        icon: "File",
        name: "Document",
        value: "document",
        tableLayout: true,
        filter: true,
        count: 0,
        columns: LOCATION_COLUMNS,
        tableTitle: "Locations Directory",
        tableSubtitle: "All mapped and newly added locations with coordinates",
        searchPlaceholder: "Search locations by city, title, or address...",
        addBtnText: "Add Location",
      },
    ],
  },
  {
    title: "Profit & Loss",
    path: "/monitoring",
    category: "Management",
    icon: "Globe",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Accounts",
    path: "/accounts",
    category: "Management",
    icon: "Globe",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Invoice",
    path: "/invoice",
    category: "Management",
    icon: "Globe",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "Domain",
    path: "/domain",
    category: "Settings",
    icon: "Globe",
    description:
      "Lorem  dolor sit amet consectetur adipisicing elit. Quisquam, quod.ipsum",
  },
  {
    title: "System & Users",
    path: "/settings/users",
    category: "Settings",
    icon: "Customers",
    description:
      "Manage authorized platform operators, credential assignments, and access roles",
  },
];

const ROLE_SIDEBAR_PAGES = {
  admin: DEFAULT_PAGE,
  vendor: VENDOR_PAGE,
  manager: MANAGER_PAGE,
  hr: HR_PAGE,
  accountant: ACCOUNTANT_PAGE,
};

export const getSidebarPages = (role = "vendor") => {
  const raw =
    typeof role === "object"
      ? role?.role ||
        role?.rolename ||
        role?.name ||
        role?.roleId?.rolename ||
        role?.roleId?.name
      : role;
  const low = String(raw || "vendor")
    .toLowerCase()
    .trim();
  const resolved =
    low === "admin" ||
    low === "dev admin" ||
    low === "dev_admin" ||
    low === "devadmin" ||
    low === "developer" ||
    low === "superadmin" ||
    low.includes("admin") ||
    low.includes("dev")
      ? "admin"
      : low === "hr" || low.includes("hr")
        ? "hr"
        : low.includes("manager")
          ? "manager"
          : low.includes("accountant")
            ? "accountant"
            : low.includes("vendor")
              ? "vendor"
              : low;
  return [...(ROLE_SIDEBAR_PAGES[resolved] || VENDOR_PAGE)];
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

export const ROLE_ACCESS_CONFIG = {
  Full_Access: ["Full_Access"],
  Dashboard: ["view_dashboard"],
  Profile: ["view_profile"],
  Domain: ["view_domain"],
  "Products Category": [
    "view_product_categories",
    "edit_product_categories",
    "trash_product_categories",
  ],
  "Blogs Category": [
    "view_blog_categories",
    "edit_blog_categories",
    "trash_blog_categories",
  ],
  Products: ["view_products", "edit_products", "trash_products"],
  Blogs: ["view_blogs", "edit_blogs", "trash_blogs"],
  SEO: ["view_seo", "edit_seo", "trash_seo"],
  Leads: ["view_leads", "edit_leads", "trash_leads"],
  "System Users": ["view_systemuser", "edit_systemuser", "trash_systemuser"],
  Roles: ["view_roles", "edit_roles", "trash_roles"],
};

export const getPermissionsForPages = (pages = []) =>
  Array.from(new Set(pages.flatMap((p) => ROLE_ACCESS_CONFIG[p] || [])));

export const STATUS_OPTIONS = [
  { label: "All Status", value: "all" },
  { label: "Active", value: "Active" },
  { label: "Inactive", value: "Inactive" },
];

export const TABS = {
  roles: [
    { name: "All Roles", value: "all", params: { isDeleted: false } },
    { name: "Trash", value: "trash", params: { isDeleted: true } },
  ],
  users: [
    { name: "All Users", value: "all", params: { isDeleted: false } },
    { name: "Trash", value: "trash", params: { isDeleted: true } },
  ],
  projects: PROJECT_TABS,
  products: [
    { name: "All Products", value: "all", params: { isDeleted: false } },
    { name: "Reviews", value: "reviews", params: { isDeleted: false } },
    { name: "Trash", value: "trash", params: { isDeleted: true } },
  ],
  productCategories: [
    { name: "All Categories", value: "all", params: { isDeleted: false } },
    { name: "Trash", value: "trash", params: { isDeleted: true } },
  ],
  blogs: [
    { name: "All Articles", value: "all", params: { isDeleted: false } },
    { name: "Reviews", value: "reviews", params: { isDeleted: false } },
    { name: "Trash", value: "trash", params: { isDeleted: true } },
  ],
  blogCategories: [
    { name: "All Categories", value: "all", params: { isDeleted: false } },
    { name: "Trash", value: "trash", params: { isDeleted: true } },
  ],
  seo: [
    { name: "All Pages", value: "all", params: { isDeleted: false } },
    { name: "Trash", value: "trash", params: { isDeleted: true } },
  ],
  leads: [
    { name: "Enquiry", value: "enquiry", params: { isDeleted: false } },
    { name: "Manual", value: "manual", params: { isDeleted: false } },
    { name: "Orders", value: "orders", params: { isDeleted: false } },
    { name: "Trash", value: "trash", params: { isDeleted: true } },
  ],
};
