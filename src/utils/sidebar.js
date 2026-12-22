import {
  ROLECOLUMNS,
  USERCOLUMNS,
  blogCategoriesTableColumns,
  blogsTableColumns,
  enquiryLeadsColumns,
  leadsTableColumns,
  locationTableColumns,
  manualLeadsColumns,
  ordersLeadsColumns,
  productCategoriesTableColumns,
  productsTableColumns,
  reviewsTableColumns,
  scheduleTableColumns,
  seoTableColumns,
  cmsTableColumns,
} from "./tableColumns";

const locationTabs = [
  {
    name: "all",
    icon: "MapPin",
    title: "All Locations",
    table: false,
    filter: [],
  },
  {
    name: "documents",
    icon: "Files",
    title: "Document",
    table: true,
    filter: [],
    columns: locationTableColumns,
    adminOnly: true,
  },
  {
    name: "trash",
    icon: "Trash",
    title: "Trash",
    table: true,
    filter: [],
    columns: locationTableColumns,
    adminOnly: true,
  },
];
const locationRoleSection = (name, icon = "Box") => ({
  layoutSidebar: name,
  name: name.toLowerCase(),
  title: name,
  icon,
  tabs: locationTabs,
});
const schedulerTabs = [
  {
    name: "scheduler",
    icon: "Calendar",
    title: "Scheduler",
    table: false,
    filter: [],
  },
  {
    name: "documents",
    icon: "Files",
    title: "Documents",
    table: true,
    filter: [],
    columns: scheduleTableColumns,
    adminOnly: true,
  },
  {
    name: "trash",
    icon: "Trash",
    title: "Trash",
    table: true,
    filter: [],
    columns: scheduleTableColumns,
    adminOnly: true,
  },
];
const schedulerRoleSection = (name) => ({
  layoutSidebar: name,
  name: name.toLowerCase(),
  title: name,
  icon: "Box",
  tabs: schedulerTabs,
});

export const DEFAULT_PAGE = [
  {
    name: "dashboard",
    path: "/dashboard",
    icon: "Grid",
    title: "Dashboard",
    description: "Workspace overview and summary",
  },
  {
    name: "location",
    path: "/location",
    icon: "Map",
    title: "Location",
    description: "Manage Location information",
    layout: [
      locationRoleSection("Vendor"),
      locationRoleSection("Manager"),
      locationRoleSection("HR"),
      locationRoleSection("Accountant"),
    ],
  },
  {
    name: "scheduler",
    path: "/scheduler",
    icon: "Calendar",
    title: "Scheduler",
    description: "Manage Scheduler information",
    layout: [
      schedulerRoleSection("Vendor"),
      schedulerRoleSection("Manager"),
      schedulerRoleSection("HR"),
      schedulerRoleSection("Accountant"),
    ],
  },
  {
    name: "projects",
    path: "/management/projects",
    icon: "Builder",
    title: "Project Workspaces",
    description:
      "Manage GitHub, Hostinger, and Social Media integration credentials & project workspaces",
    category: "Features",
    layout: [
      {
        layoutTabs: [
          {
            name: "github",
            icon: "GitHub",
            title: "GitHub",
            table: false,
            filter: ["status", "id"],
          },
          {
            name: "hostinger",
            icon: "Rocket",
            title: "Hostinger",
            table: false,
            filter: ["status", "id"],
          },
          {
            name: "socialmedia",
            icon: "CopyLink",
            title: "Social Media",
            table: false,
            filter: ["status", "id"],
          },
          {
            name: "trash",
            icon: "Trash",
            title: "Trash",
            table: false,
            adminOnly: true,
            filter: ["status", "id"],
          },
        ],
      },
    ],
  },
  {
    name: "builder",
    path: "/management/builder",
    icon: "Building",
    title: "Builder",
    description: "Manage builder information",
    category: "Features",
    layout: [
      {
        layoutSidebar: "Github",
        name: "github",
        icon: "GitHub",
        title: "Github",
        description: "Manage Github information",
        tabs: [
          {
            name: "overview",
            icon: "Analytic",
            title: "Overview",
            table: true,
            filter: [],
            columns: [],
          },
          {
            name: "repos",
            icon: "GitHub",
            title: "Repositories",
            table: true,
            filter: [],
            columns: [],
          },
          {
            name: "pulls",
            icon: "Code",
            title: "Pull Requests",
            table: true,
            filter: [],
            columns: [],
          },
          {
            name: "issues",
            icon: "Alert",
            title: "Issues",
            table: true,
            filter: [],
            columns: [],
          },
          {
            name: "workflows",
            icon: "Zap",
            title: "Workflows",
            table: true,
            filter: [],
            columns: [],
          },
        ],
      },
      {
        layoutSidebar: "Hostinger",
        name: "hostinger",
        icon: "Rocket",
        title: "Hostinger",
        description: "Manage Hostinger information",
        tabs: [
          {
            name: "overview",
            icon: "Analytic",
            title: "Overview",
            table: true,
            filter: [],
            columns: [],
          },
          {
            name: "websites",
            icon: "Globe",
            title: "Websites",
            table: true,
            filter: [],
            columns: [],
          },
          {
            name: "domains",
            icon: "Code",
            title: "Domains & DNS",
            table: true,
            filter: [],
            columns: [],
          },
          {
            name: "vps",
            icon: "Zap",
            title: "VPS Nodes",
            table: true,
            filter: [],
            columns: [],
          },
          {
            name: "subscriptions",
            icon: "Clipboard",
            title: "Subscriptions",
            table: true,
            filter: [],
            columns: [],
          },
        ],
      },
      {
        layoutSidebar: "Clarity",
        name: "clarity",
        icon: "Google Analytic",
        title: "Clarity",
        description: "Manage Clarity information",
        tabs: [
          {
            name: "overview",
            icon: "Analytic",
            title: "Overview",
            table: true,
            filter: [],
            columns: [],
          },
        ],
      },
    ],
  },
  {
    name: "vendor",
    path: "/management/vendor",
    icon: "Task Manager",
    title: "Ecommerce",
    description: "Manage vendor information",
    category: "Management",
    layout: [
      {
        layoutSidebar: "Product",
        name: "product",
        icon: "Box",
        title: "Product",
        description: "Manage product information",
        tabs: [
          {
            name: "all",
            icon: "Box",
            title: "All Products",
            table: true,
            filter: ["status", "id"],
            columns: productsTableColumns,
          },
          {
            name: "review",
            icon: "Box",
            title: "Review",
            table: true,
            filter: ["status", "id"],
            columns: reviewsTableColumns,
          },
          {
            name: "trash",
            icon: "Box",
            title: "Trash",
            table: true,
            filter: [],
            columns: productsTableColumns,
          },
        ],
      },
      {
        layoutSidebar: "Blog",
        name: "blog",
        icon: "Box",
        title: "Blog",
        description: "Manage Blog information",
        tabs: [
          {
            name: "all",
            icon: "Box",
            title: "All Blogs",
            table: true,
            filter: ["status", "id"],
            columns: blogsTableColumns,
          },
          {
            name: "review",
            icon: "Box",
            title: "Review",
            table: true,
            filter: ["status", "id"],
            columns: reviewsTableColumns,
          },
          {
            name: "trash",
            icon: "Box",
            title: "Trash",
            table: true,
            filter: [],
            columns: blogsTableColumns,
          },
        ],
      },
      {
        layoutSidebar: "Product Category",
        name: "product-category",
        icon: "Box",
        title: "Category",
        description: "Manage product category information",
        tabs: [
          {
            name: "all",
            icon: "Box",
            title: "All Category",
            table: true,
            filter: ["status", "id"],
            columns: productCategoriesTableColumns,
          },
          {
            name: "trash",
            icon: "Box",
            title: "Trash",
            table: true,
            filter: [],
            columns: productCategoriesTableColumns,
          },
        ],
      },
      {
        layoutSidebar: "Blog Category",
        name: "blog-category",
        icon: "Box",
        title: "Category",
        description: "Manage blog category information",
        tabs: [
          {
            name: "all",
            icon: "Box",
            title: "All Category",
            table: true,
            filter: ["status", "id"],
            columns: blogCategoriesTableColumns,
          },
          {
            name: "trash",
            icon: "Box",
            title: "Trash",
            table: true,
            filter: [],
            columns: blogCategoriesTableColumns,
          },
        ],
      },
      {
        layoutSidebar: "Leads",
        name: "leads",
        icon: "Box",
        title: "All Leads",
        description: "Manage leads information",
        tabs: [
          {
            name: "enquiry",
            icon: "Box",
            title: "Enquiry",
            table: true,
            filter: ["status", "id"],
            columns: enquiryLeadsColumns,
          },
          {
            name: "orders",
            icon: "Box",
            title: "Orders",
            table: true,
            filter: ["status", "id"],
            columns: ordersLeadsColumns,
          },
          {
            name: "manual",
            icon: "Box",
            title: "Manual",
            table: true,
            filter: ["status", "id"],
            columns: manualLeadsColumns,
          },
          {
            name: "trash",
            icon: "Box",
            title: "Trash",
            table: true,
            filter: [],
            columns: leadsTableColumns,
          },
        ],
      },
      {
        layoutSidebar: "SEO",
        name: "seo",
        icon: "Box",
        title: "SEO",
        description: "Manage Seo information",
        tabs: [
          {
            name: "seo",
            icon: "Box",
            title: "SEO",
            table: true,
            filter: ["status", "id"],
            columns: seoTableColumns,
          },
          {
            name: "trash",
            icon: "Box",
            title: "Trash",
            table: true,
            filter: [],
            columns: seoTableColumns,
          },
        ],
      },
      {
        layoutSidebar: "CMS",
        name: "cms",
        icon: "Box",
        title: "CMS",
        description: "Manage CMS information",
        tabs: [
          {
            name: "cms",
            icon: "Box",
            title: "CMS",
            table: true,
            filter: ["status", "id"],
            columns: cmsTableColumns,
          },
          {
            name: "trash",
            icon: "Box",
            title: "Trash",
            table: true,
            filter: [],
            columns: cmsTableColumns,
          },
        ],
      },
    ],
  },
  {
    name: "manager",
    path: "/management/manager",
    icon: "Box",
    title: "Manager",
    description: "Manage manager information",
    category: "Management",
    layout: [
      {
        layoutSidebar: "Campaign",
        name: "campaign",
        icon: "Box",
        title: "Campaign",
        description: "Manage Campaign information",
        tabs: [
          {
            name: "whatsapp",
            icon: "WhatsApp",
            title: "WhatsApp",
            table: true,
            filter: [],
            columns: [],
          },
          {
            name: "gmail",
            icon: "Google",
            title: "Gmail",
            table: true,
            filter: [],
            columns: [],
          },
          {
            name: "sms",
            icon: "Reviews",
            title: "SMS",
            table: true,
            filter: [],
            columns: [],
          },
        ],
      },
      {
        layoutSidebar: "Social Media",
        name: "social-media",
        icon: "Box",
        title: "Social Media",
        description: "Manage Social Media information",
        tabs: [
          {
            name: "youtube",
            icon: "YouTube",
            title: "YouTube",
            table: true,
            filter: [],
            columns: [],
          },
          {
            name: "facebook",
            icon: "FacebookCircle",
            title: "Facebook",
            table: true,
            filter: [],
            columns: [],
          },
          {
            name: "instagram",
            icon: "Instagram",
            title: "Instagram",
            table: true,
            filter: [],
            columns: [],
          },
        ],
      },
    ],
  },
  {
    name: "hr",
    path: "/management/hr",
    icon: "Reports",
    title: "HR",
    description: "Manage hr information",
    category: "Management",
    layout: [
      {
        layoutSidebar: "Company",
        name: "company",
        icon: "Box",
        title: "Company",
        description: "Manage companies you provide employees to",
        tabs: [
          {
            name: "Overview",
            icon: "Box",
            title: "Overview",
            table: false,
            filter: [],
            columns: [],
          },
          {
            name: "trash",
            icon: "Box",
            title: "Trash",
            table: true,
            filter: [],
            columns: [],
          },
        ],
      },
      {
        layoutSidebar: "Recruitment",
        name: "recruitment",
        icon: "Box",
        title: "Recruitment",
        description: "Manage Recruitment information",
        tabs: [
          {
            name: "Overview",
            icon: "Box",
            title: "Overview",
            table: true,
            filter: ["companyId", "stage"],
            columns: [],
          },
          {
            name: "trash",
            icon: "Box",
            title: "Trash",
            table: true,
            filter: [],
            columns: [],
          },
        ],
      },
      {
        layoutSidebar: "Offer Letters",
        name: "offer-letters",
        icon: "File",
        title: "Offer Letters",
        description: "Manage candidate offer letters",
        tabs: [
          {
            name: "Overview",
            icon: "File",
            title: "Overview",
            table: true,
            filter: ["companyId"],
            columns: [],
          },
        ],
      },
    ],
  },
  {
    name: "accountant",
    path: "/management/accountant",
    icon: "Payment",
    title: "Accountant",
    description: "Manage Accountant information",
    category: "Management",
    layout: [
      {
        layoutSidebar: "Company",
        name: "company",
        icon: "Building",
        title: "Company",
        description: "Manage registered companies and open books",
        tabs: [
          {
            name: "Overview",
            icon: "Building",
            title: "Overview",
            table: true,
            filter: ["status", "id"],
            columns: [],
          },
          {
            name: "trash",
            icon: "Trash",
            title: "Trash",
            table: true,
            filter: [],
            columns: [],
          },
        ],
      },
      {
        layoutSidebar: "Transactions",
        name: "transactions",
        icon: "Payment",
        title: "Transactions",
        description: "Manage income and expense ledger entries",
        tabs: [
          {
            name: "Overview",
            icon: "Payment",
            title: "Overview",
            table: true,
            filter: ["status", "id"],
            columns: [],
          },
          {
            name: "trash",
            icon: "Trash",
            title: "Trash",
            table: true,
            filter: [],
            columns: [],
          },
        ],
      },
      {
        layoutSidebar: "Invoices",
        name: "invoices",
        icon: "Receipt",
        title: "Invoices",
        description: "Create, track, and collect client invoices",
        tabs: [
          {
            name: "Overview",
            icon: "Receipt",
            title: "Overview",
            table: true,
            filter: ["status", "id"],
            columns: [],
          },
          {
            name: "trash",
            icon: "Trash",
            title: "Trash",
            table: true,
            filter: [],
            columns: [],
          },
        ],
      },
      {
        layoutSidebar: "Analytics",
        name: "analytics",
        icon: "Analytic",
        title: "Analytics",
        description: "Financial statements, cash flow, and category breakdown",
        tabs: [
          {
            name: "Statement",
            icon: "Zap",
            title: "Statement",
            table: true,
            filter: [],
            columns: [],
          },
        ],
      },
    ],
  },
  {
    name: "domain",
    path: "/settings/domain",
    icon: "Globe",
    title: "Domain",
    description: "Manage Domain information",
    category: "Settings",
    layout: [
      {
        layoutTabs: [
          {
            name: "domain",
            icon: "Settings",
            title: "Domain",
            table: false,
            filter: [],
          },
        ],
      },
    ],
  },
  {
    name: "users",
    path: "/settings/users",
    icon: "Customers",
    title: "System & Users",
    description: "Manage User information",
    category: "Settings",
    layout: [
      {
        layoutSidebar: "All Users",
        name: "users",
        icon: "Customers",
        title: "All Users",
        description: "Manage All Users information",
        tabs: [
          {
            name: "all-users",
            icon: "Customers",
            title: "All Users",
            table: true,
            filter: ["status", "id"],
            columns: USERCOLUMNS,
          },
          {
            name: "trash",
            icon: "Trash",
            title: "Trash",
            table: true,
            filter: [],
            columns: USERCOLUMNS,
          },
        ],
      },
    ],
  },
  {
    name: "roles",
    path: "/settings/roles",
    icon: "Lock",
    title: "Roles & Permissions",
    description: "Manage Roles information",
    category: "Settings",
    layout: [
      {
        layoutTabs: [
          {
            name: "role",
            icon: "Settings",
            title: "Roles",
            table: true,
            filter: ["status", "id"],
            columns: ROLECOLUMNS,
          },
        ],
      },
    ],
  },
];

export const VENDOR_PAGE = [
  {
    name: "dashboard",
    path: "/dashboard",
    icon: "Grid",
    title: "Dashboard",
    description: "Workspace overview and summary",
  },
  {
    name: "location",
    path: "/location",
    icon: "Map",
    title: "Location",
    description: "Manage Location information",
  },
  {
    name: "scheduler",
    path: "/scheduler",
    icon: "Calendar",
    title: "Scheduler",
    description: "Manage Scheduler information",
  },
  {
    name: "product-category",
    path: "/overview/product-category",
    icon: "Cart",
    title: "Product Categories",
    description: "Manage product categories information",
    category: "Category",
    layout: [
      {
        layoutTabs: [
          {
            name: "all-product-categories",
            icon: "Settings",
            title: "All Product Categories",
            table: true,
            filter: ["status", "id"],
            columns: productCategoriesTableColumns,
          },
        ],
      },
    ],
  },
  {
    name: "blog-category",
    path: "/overview/blog-category",
    icon: "Media",
    title: "Blog Categories",
    description: "Manage blog categories information",
    category: "Category",
    layout: [
      {
        layoutTabs: [
          {
            name: "all-blog-categories",
            icon: "Settings",
            title: "All Blog Categories",
            table: true,
            filter: ["status", "id"],
            columns: blogCategoriesTableColumns,
          },
        ],
      },
    ],
  },
  {
    name: "product",
    path: "/overview/product",
    icon: "Cart",
    title: "Products",
    description: "Manage product information",
    category: "Overview",
    layout: [
      {
        layoutTabs: [
          {
            name: "all-products",
            icon: "Settings",
            title: "All Products",
            table: true,
            filter: ["status", "id"],
            columns: productsTableColumns,
          },
          {
            name: "reviews",
            icon: "Settings",
            title: "Reviews",
            table: true,
            filter: ["status", "id"],
            columns: reviewsTableColumns,
          },
        ],
      },
    ],
  },
  {
    name: "blog",
    path: "/overview/blog",
    icon: "Media",
    title: "Blogs",
    description: "Manage blog information",
    category: "Overview",
    layout: [
      {
        layoutTabs: [
          {
            name: "all-blogs",
            icon: "Settings",
            title: "All Blogs",
            table: true,
            filter: ["status", "id"],
            columns: blogsTableColumns,
          },
          {
            name: "reviews",
            icon: "Settings",
            title: "Reviews",
            table: true,
            filter: ["status", "id"],
            columns: reviewsTableColumns,
          },
        ],
      },
    ],
  },
  {
    name: "seo",
    path: "/overview/seo",
    icon: "Trending",
    title: "SEO",
    description: "Manage SEO information",
    category: "Overview",
    layout: [
      {
        layoutTabs: [
          {
            name: "all-seo",
            icon: "Settings",
            title: "All SEO",
            table: true,
            filter: ["status", "id"],
            columns: seoTableColumns,
          },
        ],
      },
    ],
  },
  {
    name: "leads",
    path: "/overview/leads",
    icon: "Customers",
    title: "Leads",
    description: "Manage lead information",
    category: "Overview",
    layout: [
      {
        layoutTabs: [
          {
            name: "enquiry",
            icon: "Settings",
            title: "Enquiry",
            table: true,
            filter: ["status", "id"],
            columns: enquiryLeadsColumns,
          },
          {
            name: "manual",
            icon: "Settings",
            title: "Manual",
            table: true,
            filter: ["status", "id"],
            columns: manualLeadsColumns,
          },
          {
            name: "orders",
            icon: "Settings",
            title: "Orders",
            table: true,
            filter: ["status", "id"],
            columns: ordersLeadsColumns,
          },
        ],
      },
    ],
  },
  {
    name: "cms",
    path: "/overview/cms",
    icon: "CMS",
    title: "CMS",
    description: "Manage CMS pages and dynamic content",
    category: "Overview",
    layout: [
      {
        layoutTabs: [
          {
            name: "cms",
            icon: "CMS",
            title: "Pages",
            table: true,
            filter: ["status", "id"],
            columns: cmsTableColumns,
          },
        ],
      },
    ],
  },
  {
    name: "domain",
    path: "/settings/domain",
    icon: "Globe",
    title: "Domain",
    description: "Manage Domain information",
    category: "Settings",
    layout: [
      {
        layoutTabs: [
          {
            name: "domain",
            icon: "Settings",
            title: "Domain",
            table: false,
            filter: [],
          },
        ],
      },
    ],
  },
  {
    name: "users",
    path: "/settings/users",
    icon: "Customers",
    title: "System & Users",
    description: "Manage User information",
    category: "Settings",
    layout: [
      {
        layoutSidebar: "All Users",
        name: "users",
        icon: "Customers",
        title: "All Users",
        description: "Manage All Users information",
        tabs: [
          {
            name: "all-users",
            icon: "Customers",
            title: "All Users",
            table: true,
            filter: ["status", "id"],
            columns: USERCOLUMNS,
          },
          {
            name: "trash",
            icon: "Trash",
            title: "Trash",
            table: true,
            filter: [],
            columns: USERCOLUMNS,
          },
        ],
      },
    ],
  },
];

export const MANAGER_PAGE = [
  {
    name: "dashboard",
    path: "/dashboard",
    icon: "Grid",
    title: "Dashboard",
    description: "Workspace overview and summary",
  },
  {
    name: "location",
    path: "/location",
    icon: "Map",
    title: "Location",
    description: "Manage Location information",
  },
  {
    name: "scheduler",
    path: "/scheduler",
    icon: "Calendar",
    title: "Scheduler",
    description: "Manage Scheduler information",
  },
  {
    name: "whatsapp",
    path: "/overview/whatsapp",
    icon: "WhatsApp",
    title: "WhatsApp",
    description: "Manage WhatsApp information",
    category: "Campaign",
    layout: [
      {
        layoutTabs: [
          {
            name: "whatsapp",
            icon: "WhatsApp",
            title: "Campaign WhatsApp",
            table: false,
            filter: [],
          },
        ],
      },
    ],
  },
  {
    name: "gmail",
    path: "/overview/gmail",
    icon: "Google",
    title: "Gmail",
    description: "Manage Gmail information",
    category: "Campaign",
    layout: [
      {
        layoutTabs: [
          {
            name: "gmail",
            icon: "Google",
            title: "Campaign Gmail",
            table: false,
            filter: [],
          },
        ],
      },
    ],
  },
  {
    name: "sms",
    path: "/overview/sms",
    icon: "Reviews",
    title: "SMS",
    description: "Manage SMS information",
    category: "Campaign",
    layout: [
      {
        layoutTabs: [
          {
            name: "sms",
            icon: "Reviews",
            title: "Campaign SMS",
            table: false,
            filter: [],
          },
        ],
      },
    ],
  },
  {
    name: "youtube",
    path: "/social/youtube",
    icon: "YouTube",
    title: "YouTube",
    description: "Manage YouTube information",
    category: "Social Media",
    layout: [
      {
        layoutTabs: [
          {
            name: "post",
            icon: "Plus",
            title: "Create Post",
            table: false,
            filter: [],
          },
          {
            name: "youtube",
            icon: "YouTube",
            title: "Overview",
            table: false,
            filter: [],
          },
        ],
      },
    ],
  },
  {
    name: "facebook",
    path: "/social/facebook",
    icon: "FacebookCircle",
    title: "Facebook",
    description: "Manage Facebook information",
    category: "Social Media",
    layout: [
      {
        layoutTabs: [
          {
            name: "post",
            icon: "Plus",
            title: "Create Post",
            table: false,
            filter: [],
          },
          {
            name: "facebook",
            icon: "Facebook",
            title: "Overview",
            table: false,
            filter: [],
          },
        ],
      },
    ],
  },
  {
    name: "instagram",
    path: "/social/instagram",
    icon: "Instagram",
    title: "Instagram",
    description: "Manage Instagram information",
    category: "Social Media",
    layout: [
      {
        layoutTabs: [
          {
            name: "post",
            icon: "Plus",
            title: "Create Post",
            table: false,
            filter: [],
          },
          {
            name: "instagram",
            icon: "Instagram",
            title: "Overview",
            table: false,
            filter: [],
          },
        ],
      },
    ],
  },
  {
    name: "domain",
    path: "/settings/domain",
    icon: "Globe",
    title: "Domain",
    description: "Manage Domain information",
    category: "Settings",
    layout: [
      {
        layoutTabs: [
          {
            name: "domain",
            icon: "Settings",
            title: "Domain",
            table: false,
            filter: [],
          },
        ],
      },
    ],
  },
  {
    name: "users",
    path: "/settings/users",
    icon: "Customers",
    title: "System & Users",
    description: "Manage User information",
    category: "Settings",
    layout: [
      {
        layoutSidebar: "All Users",
        name: "users",
        icon: "Customers",
        title: "All Users",
        description: "Manage All Users information",
        tabs: [
          {
            name: "all-users",
            icon: "Customers",
            title: "All Users",
            table: true,
            filter: ["status", "id"],
            columns: USERCOLUMNS,
          },
          {
            name: "trash",
            icon: "Trash",
            title: "Trash",
            table: true,
            filter: [],
            columns: USERCOLUMNS,
          },
        ],
      },
    ],
  },
];

export const HR_PAGE = [
  {
    name: "dashboard",
    path: "/dashboard",
    icon: "Grid",
    title: "Dashboard",
    description: "Workspace overview and summary",
  },
  {
    name: "location",
    path: "/location",
    icon: "Map",
    title: "Location",
    description: "Manage Location information",
  },
  {
    name: "scheduler",
    path: "/scheduler",
    icon: "Calendar",
    title: "Scheduler",
    description: "Manage Scheduler information",
  },
  {
    name: "company",
    path: "/overview/company",
    icon: "Building",
    title: "Company",
    description: "Manage company information",
    category: "Overview",
    layout: [
      {
        layoutTabs: [
          {
            name: "overview",
            icon: "Settings",
            title: "Company Overview",
            table: true,
            filter: ["status", "id"],
            columns: [],
          },
        ],
      },
    ],
  },
  {
    name: "recruitment",
    path: "/overview/recruitment",
    icon: "Building",
    title: "Recruitment",
    description: "Manage recruitment information",
    category: "Overview",
    layout: [
      {
        layoutTabs: [
          {
            name: "overview",
            icon: "Settings",
            title: "Recruitment Overview",
            table: true,
            filter: ["status", "id"],
            columns: [],
          },
        ],
      },
    ],
  },
  {
    name: "domain",
    path: "/settings/domain",
    icon: "Globe",
    title: "Domain",
    description: "Manage Domain information",
    category: "Settings",
    layout: [
      {
        layoutTabs: [
          {
            name: "domain",
            icon: "Settings",
            title: "Domain",
            table: false,
            filter: [],
          },
        ],
      },
    ],
  },
  {
    name: "users",
    path: "/settings/users",
    icon: "Customers",
    title: "System & Users",
    description: "Manage User information",
    category: "Settings",
    layout: [
      {
        layoutSidebar: "All Users",
        name: "users",
        icon: "Customers",
        title: "All Users",
        description: "Manage All Users information",
        tabs: [
          {
            name: "all-users",
            icon: "Customers",
            title: "All Users",
            table: true,
            filter: ["status", "id"],
            columns: USERCOLUMNS,
          },
          {
            name: "trash",
            icon: "Trash",
            title: "Trash",
            table: true,
            filter: [],
            columns: USERCOLUMNS,
          },
        ],
      },
    ],
  },
];

export const ACCOUNTANT_PAGE = [
  {
    name: "dashboard",
    path: "/dashboard",
    icon: "Grid",
    title: "Dashboard",
    description: "Workspace overview and summary",
  },
  {
    name: "location",
    path: "/location",
    icon: "Map",
    title: "Location",
    description: "Manage Location information",
  },
  {
    name: "scheduler",
    path: "/scheduler",
    icon: "Calendar",
    title: "Scheduler",
    description: "Manage Scheduler information",
  },
  {
    name: "accountant",
    path: "/overview/accountant",
    icon: "Payment",
    title: "Accountant",
    description: "Manage Company books, transactions, invoices & analytics",
    category: "Overview",
    layout: [
      {
        layoutSidebar: "Company",
        name: "company",
        icon: "Building",
        title: "Company",
        description: "Manage registered companies and open books",
        tabs: [
          {
            name: "Overview",
            icon: "Building",
            title: "Overview",
            table: true,
            filter: ["status", "id"],
            columns: [],
          },
          {
            name: "trash",
            icon: "Trash",
            title: "Trash",
            table: true,
            filter: [],
            columns: [],
          },
        ],
      },
      {
        layoutSidebar: "Transactions",
        name: "transactions",
        icon: "Payment",
        title: "Transactions",
        description: "Manage income and expense ledger entries",
        tabs: [
          {
            name: "Overview",
            icon: "Payment",
            title: "Overview",
            table: true,
            filter: ["status", "id"],
            columns: [],
          },
          {
            name: "trash",
            icon: "Trash",
            title: "Trash",
            table: true,
            filter: [],
            columns: [],
          },
        ],
      },
      {
        layoutSidebar: "Invoices",
        name: "invoices",
        icon: "Receipt",
        title: "Invoices",
        description: "Create, track, and collect client invoices",
        tabs: [
          {
            name: "Overview",
            icon: "Receipt",
            title: "Overview",
            table: true,
            filter: ["status", "id"],
            columns: [],
          },
          {
            name: "trash",
            icon: "Trash",
            title: "Trash",
            table: true,
            filter: [],
            columns: [],
          },
        ],
      },
      {
        layoutSidebar: "Analytics",
        name: "analytics",
        icon: "Analytic",
        title: "Analytics",
        description: "Financial statements, cash flow, and category breakdown",
        tabs: [
          {
            name: "Statement",
            icon: "Zap",
            title: "Statement",
            table: true,
            filter: [],
            columns: [],
          },
        ],
      },
    ],
  },
  {
    name: "domain",
    path: "/settings/domain",
    icon: "Globe",
    title: "Domain",
    description: "Manage Domain information",
    category: "Settings",
    layout: [
      {
        layoutTabs: [
          {
            name: "domain",
            icon: "Settings",
            title: "Domain",
            table: false,
            filter: [],
          },
        ],
      },
    ],
  },
  {
    name: "users",
    path: "/settings/users",
    icon: "Customers",
    title: "System & Users",
    description: "Manage User information",
    category: "Settings",
    layout: [
      {
        layoutSidebar: "All Users",
        name: "users",
        icon: "Customers",
        title: "All Users",
        description: "Manage All Users information",
        tabs: [
          {
            name: "all-users",
            icon: "Customers",
            title: "All Users",
            table: true,
            filter: ["status", "id"],
            columns: USERCOLUMNS,
          },
          {
            name: "trash",
            icon: "Trash",
            title: "Trash",
            table: true,
            filter: [],
            columns: USERCOLUMNS,
          },
        ],
      },
    ],
  },
];

export const getPagesForRole = (role = "") => {
  const normalizedRole = String(role).toLowerCase();
  if (normalizedRole.includes("vendor")) return VENDOR_PAGE;
  if (normalizedRole.includes("manager")) return MANAGER_PAGE;
  if (normalizedRole.includes("accountant")) return ACCOUNTANT_PAGE;
  if (
    normalizedRole.includes("human resource") ||
    /(^|[^a-z])hr([^a-z]|$)/.test(normalizedRole)
  )
    return HR_PAGE;
  return DEFAULT_PAGE;
};

export const getPageConfigByPath = (pagePath, role = "") => {
  if (!pagePath) return undefined;
  const rolePages = getPagesForRole(role);
  const allPages = [
    DEFAULT_PAGE,
    VENDOR_PAGE,
    MANAGER_PAGE,
    HR_PAGE,
    ACCOUNTANT_PAGE,
  ].flat();
  const rolePage = rolePages.find((page) => page.path === pagePath);
  const sharedPage = allPages.find(
    (page) => page.path === pagePath && page.layout?.length,
  );
  if (rolePage?.layout?.length || !sharedPage)
    return rolePage || allPages.find((page) => page.path === pagePath);
  return { ...sharedPage, ...rolePage, layout: sharedPage.layout };
};
