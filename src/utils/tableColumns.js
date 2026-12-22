const col = (header, accessor, ui, minWidth, extra = {}) => {
  const { maxWidth, style, ...rest } = extra;
  return {
    header,
    accessor,
    ui,
    style: {
      minWidth: `${minWidth}px`,
      ...(maxWidth ? { maxWidth: `${maxWidth}px` } : {}),
      ...style,
    },
    ...rest,
  };
};

const fixedCol = (header, accessor, ui, width, extra = {}) =>
  col(header, accessor, ui, width, { maxWidth: width, ...extra });

const checkCol = () => fixedCol("", "checkbox", "checkbox", 40);

const userCol = (header, accessor, minWidth = 160) =>
  col(header, accessor, "profile", minWidth, {
    imageKey: "avatar",
    subKey: "mobile",
  });

const auditCols = (createdW = 160, vendorW = 160) => [
  userCol("Created By", "createdby", createdW),
  userCol("Vendor", "vendorBy", vendorW),
];

export const commonTableColumns = [
  fixedCol("Status", "isActive", "status", 80),
  col("Created Date", "createdAt", "date", 120),
  col("Updated Date", "updatedAt", "date", 120),
  col("Actions", "actions", "actions", 130, {
    allowAllRoleActions: true,
    canView: true,
    canEdit: true,
    canDelete: true,
  }),
];

export const ROLECOLUMNS = [
  checkCol(),
  col("Role ID", "id", "code", 80),
  fixedCol("Role Name", "rolename", "badge", 125),
  fixedCol("Permissions", "permissions", "badge-list", 240),
  fixedCol("Pages", "pages", "badge-list", 240),
  fixedCol("Users Assigned", "usersassigned", "code", 110, {
    className: "text-center",
  }),
  ...commonTableColumns,
];

export const USERCOLUMNS = [
  checkCol(),
  col("User ID", "id", "code", 80),
  col("Name", "fullname", "profile", 160, {
    imageKey: "image",
    subKey: "mobile",
  }),
  col("Email", "email", "text", 200),
  col("Role", "rolename", "badge", 120),
  col("Last Active", "lastActive", "date", 140),
  col("OTP Verified", "isOtpVerified", "status", 90),
  ...commonTableColumns,
];

const leadCommonColumns = commonTableColumns.map((c) =>
  c.accessor === "actions" ? { ...c, canEdit: false } : c,
);

const leadContactCols = [
  col("Lead Name", "name", "text", 120),
  col("Mobile", "mobile", "text", 100),
  col("Email", "email", "text", 140),
];
const leadTailCols = [
  col("Severity", "severity", "severity", 95),
  col("Description", "description", "desc", 160),
  ...leadCommonColumns,
];

export const enquiryLeadsColumns = [
  checkCol(),
  col("Lead ID", "id", "code", 90),
  ...auditCols(),
  ...leadContactCols,
  ...leadTailCols,
];
export const manualLeadsColumns = [
  checkCol(),
  col("Lead ID", "id", "code", 90),
  ...auditCols(),
  ...leadContactCols,
  col("Location", "location", "text", 100),
  ...leadTailCols,
];
export const ordersLeadsColumns = [
  checkCol(),
  col("Order ID", "id", "code", 90),
  ...auditCols(),
  col("Products", "products", "lead-products", 180),
  col("Quantity", "quantity", "code", 80),
  ...leadCommonColumns,
];

export const leadsTableColumns = [
  checkCol(),
  col("Lead ID", "id", "code", 90),
  col("Category", "category", "lead-category", 95),
  ...auditCols(),
  col("Products", "products", "lead-products", 180),
  col("Quantity", "quantity", "code", 80),
  ...leadContactCols,
  col("Location", "location", "text", 100),
  ...leadTailCols,
];
leadsTableColumns.enquiry = enquiryLeadsColumns;
leadsTableColumns.manual = manualLeadsColumns;
leadsTableColumns.leads = manualLeadsColumns;
leadsTableColumns.product = ordersLeadsColumns;
leadsTableColumns.orders = ordersLeadsColumns;

export const blogCategoriesTableColumns = [
  checkCol(),
  col("Category ID", "id", "code", 60),
  ...auditCols(80, 120),
  col("Category Name", "categoryName", "text", 340),
  col("Blogs", "count", "code", 50),
  ...commonTableColumns,
];

export const blogsTableColumns = [
  checkCol(),
  col("Blog ID", "id", "code", 90),
  ...auditCols(140, 140),
  col("Blogs", "blogName", "profile", 100, {
    subKey: "description",
    imageKey: "image",
  }),
  col("Category", "category", "badge", 240),
  col("Tags", "badges", "badge-list", 180),
  col("Comments", "comments", "code", 60, { className: "text-center" }),
  ...commonTableColumns,
];

export const reviewsTableColumns = [
  checkCol(),
  col("Review ID", "id", "code", 100),
  userCol("Created By", "createdby", 150),
  col("Product / Article", "itemName", "profile", 180, {
    subKey: "subText",
    imageKey: "image",
  }),
  col("Rating", "ratingDisplay", "code", 110),
  col("Comment", "comment", "desc", 260),
  fixedCol("Status", "isActive", "status", 80),
  col("Date", "createdAt", "date", 120),
  col("Actions", "actions", "actions", 110),
];

export const productCategoriesTableColumns = [
  checkCol(),
  col("Category ID", "id", "code", 80),
  ...auditCols(140, 140),
  col("Product Category", "categoryName", "profile", 100, {
    imageKey: "avatar",
    subKey: "description",
  }),
  col("Icon Name", "iconName", "code", 80, { className: "text-center" }),
  col("Products", "count", "code", 80, { className: "text-center" }),
  ...commonTableColumns,
];

export const productsTableColumns = [
  checkCol(),
  col("Product ID", "id", "code", 100),
  ...auditCols(200, 160),
  col("Product", "productName", "profile", 240, {
    subKey: "description",
    imageKey: "image",
  }),
  col("Category", "category", "badge", 140),
  col("Price", "price", "code", 110),
  col("Stock", "stock", "text", 100),
  col("Unit", "unit", "badge", 90),
  col("Severity", "severity", "severity", 110),
  ...commonTableColumns,
];

export const seoTableColumns = [
  checkCol(),
  col("Page & Route", "pageName", "profile", 180, { subKey: "path" }),
  col("Page ID", "id", "code", 100),
  ...auditCols(200, 160),
  col("Page Type", "type", "badge", 110),
  col("Meta Title", "title", "text", 250),
  col("Meta Description", "description", "desc", 280),
  col("Target Keyword", "targetKeyword", "badge", 170),
  col("Breadcrumbs", "breadcrumbsText", "text", 170),
  col("Score", "seoScore", "code", 90),
  col("Index Status", "status", "status", 120),
  col("Canonical URL", "canonical", "code", 220),
  col("Last Crawled", "lastCrawled", "date", 120),
  ...commonTableColumns,
];

export const locationTableColumns = [
  checkCol(),
  col("Location ID", "id", "code", 90),
  ...auditCols(),
  col("Location", "title", "profile", 180, {
    imageKey: "image",
    subKey: "pinLabel",
  }),
  col("City", "city", "text", 120),
  col("Address", "address", "desc", 220),
  col("Latitude", "lat", "code", 100),
  col("Longitude", "lng", "code", 100),
  col("Map Type", "mapType", "badge", 100),
  ...commonTableColumns,
];

export const scheduleTableColumns = [
  checkCol(),
  col("Task", "title", "text", 220),
  ...auditCols(),
  col("Role", "role", "badge", 120),
  col("Category", "category", "badge", 160),
  col("Priority", "priority", "severity", 100),
  col("Scheduled At", "scheduledAt", "date", 170),
  col("Publish Status", "publishStatus", "status", 130),
  ...commonTableColumns,
];

export const projectWorkspacesTableColumns = [
  checkCol(),
  col("Project ID", "id", "code", 90),
  col("Project", "title", "text", 200, { style: { fontWeight: 600 } }),
  col("Type", "type", "badge", 120),
  col("Description", "description", "desc", 220),
  ...commonTableColumns,
];

export const clarityTableColumns = [
  { header: "Workspace ID", accessor: "projectId", ui: "code" },
  { header: "Project", accessor: "title", style: { fontWeight: 600 } },
  { header: "Description", accessor: "description" },
  { header: "Status", accessor: "isActive", ui: "status" },
];

export const githubTableColumns = {
  repos: [
    { header: "Repository", accessor: "full_name", style: { fontWeight: 600 } },
    { header: "Visibility", accessor: "visibilityLabel", ui: "badge" },
    { header: "Language", accessor: "languageLabel" },
    { header: "Stars", accessor: "stargazers_count" },
    { header: "Forks", accessor: "forks_count" },
    { header: "Open Issues", accessor: "open_issues_count" },
    { header: "Pushed", accessor: "pushedLabel" },
    {
      header: "Actions",
      accessor: "actions",
      ui: "actions",
      allowAllRoleActions: true,
    },
  ],
  pulls: [
    { header: "#", accessor: "number", ui: "code" },
    { header: "Title", accessor: "title", style: { fontWeight: 600 } },
    { header: "Repository", accessor: "repository" },
    { header: "Author", accessor: "authorLabel" },
    { header: "State", accessor: "state", ui: "status" },
    { header: "Updated", accessor: "updatedLabel" },
  ],
  issues: [
    { header: "#", accessor: "number", ui: "code" },
    { header: "Title", accessor: "title", style: { fontWeight: 600 } },
    { header: "Repository", accessor: "repository" },
    { header: "Author", accessor: "authorLabel" },
    { header: "State", accessor: "state", ui: "status" },
    { header: "Updated", accessor: "updatedLabel" },
  ],
  workflows: [
    { header: "Workflow", accessor: "name", style: { fontWeight: 600 } },
    { header: "Repository", accessor: "repository" },
    { header: "Branch", accessor: "head_branch", ui: "code" },
    { header: "Event", accessor: "event", ui: "badge" },
    { header: "Status", accessor: "runState", ui: "status" },
    { header: "Updated", accessor: "updatedLabel" },
  ],
  commits: [
    { header: "SHA", accessor: "shortSha", ui: "code" },
    { header: "Message", accessor: "messageLabel", style: { fontWeight: 600 } },
    { header: "Author", accessor: "authorLabel" },
    { header: "Date", accessor: "dateLabel" },
  ],
};

export const hostingerTableColumns = {
  websites: [
    { header: "Domain", accessor: "domain", style: { fontWeight: 600 } },
    { header: "Type", accessor: "vhost_type", ui: "badge" },
    { header: "Username", accessor: "username" },
    { header: "Status", accessor: "statusLabel", ui: "status" },
    { header: "Created", accessor: "createdLabel" },
    {
      header: "Actions",
      accessor: "actions",
      ui: "actions",
      allowAllRoleActions: true,
    },
  ],
  domains: [
    { header: "Domain", accessor: "domain", style: { fontWeight: 600 } },
    { header: "Type", accessor: "type", ui: "badge" },
    { header: "Status", accessor: "status", ui: "status" },
    { header: "Expires", accessor: "expiryLabel" },
    {
      header: "Actions",
      accessor: "actions",
      ui: "actions",
      allowAllRoleActions: true,
    },
  ],
  vps: [
    { header: "Hostname", accessor: "hostname", style: { fontWeight: 600 } },
    { header: "Plan", accessor: "plan" },
    { header: "State", accessor: "state", ui: "status" },
    { header: "Specs", accessor: "specsLabel" },
    {
      header: "Actions",
      accessor: "actions",
      ui: "actions",
      allowAllRoleActions: true,
    },
  ],
  subscriptions: [
    { header: "Plan", accessor: "name", style: { fontWeight: 600 } },
    { header: "ID", accessor: "id", ui: "code" },
    { header: "Status", accessor: "status", ui: "status" },
    { header: "Cycle", accessor: "cycle" },
    { header: "Price", accessor: "priceLabel" },
    { header: "Next Billing / Expiry", accessor: "renewalDate" },
  ],
  dns: [
    { header: "Type", accessor: "type", ui: "badge" },
    { header: "Name", accessor: "name", ui: "code" },
    { header: "TTL", accessor: "ttl" },
    { header: "Records", accessor: "content" },
  ],
  files: [
    { header: "Name", accessor: "name", style: { fontWeight: 600 } },
    { header: "Path", accessor: "path", ui: "code" },
    { header: "Type", accessor: "type", ui: "badge" },
    { header: "Size", accessor: "sizeLabel" },
  ],
  readiness: [
    { header: "Check", accessor: "label", style: { fontWeight: 600 } },
    { header: "Status", accessor: "status", ui: "status" },
    { header: "Details", accessor: "detail" },
  ],
};

export const socialPostsTableColumns = [
  { header: "Post ID", accessor: "id", ui: "code" },
  {
    header: "Created By",
    accessor: "createdBy",
    ui: "profile",
    imageKey: "avatar",
    subKey: "mobile",
  },
  { header: "Title", accessor: "titleDisplay", style: { fontWeight: 500 } },
  { header: "Type", accessor: "contentTypeLabel", ui: "badge" },
  { header: "Publish State", accessor: "statusLabel", ui: "status" },
  { header: "Date", accessor: "dateLabel" },
  { header: "Status", accessor: "isActive", ui: "status", collapsed: true },
  {
    header: "Created Date",
    accessor: "createdAt",
    ui: "date",
    collapsed: true,
  },
  {
    header: "Updated Date",
    accessor: "updatedAt",
    ui: "date",
    collapsed: true,
  },
  {
    header: "Actions",
    accessor: "actions",
    ui: "actions",
    allowAllRoleActions: true,
  },
];

export const getSocialAnalyticsColumns = (
  metricColumns = ["Views", "Engagement"],
) => [
  { header: "Content", accessor: "title", style: { fontWeight: 500 } },
  { header: metricColumns[0], accessor: "metric1" },
  { header: metricColumns[1], accessor: "metric2" },
];

export const hrDetailColumns = [
  { header: "Status", accessor: "isActive", ui: "status", collapsed: true },
  {
    header: "Created Date",
    accessor: "createdAt",
    ui: "date",
    collapsed: true,
  },
  {
    header: "Updated Date",
    accessor: "updatedAt",
    ui: "date",
    collapsed: true,
  },
];

export const hrCompanyTrashColumns = [
  checkCol(),
  { header: "ID", accessor: "id", ui: "code", width: 90 },
  {
    header: "Company",
    accessor: "companyName",
    style: { fontWeight: 600 },
    width: 200,
  },
  { header: "Industry", accessor: "industry", width: 130 },
  { header: "Email", accessor: "email", width: 180 },
  { header: "Phone", accessor: "phone", width: 130 },
  ...hrDetailColumns,
  { header: "Actions", accessor: "actions", ui: "actions", width: 120 },
];

const hrCandidateBaseColumns = [
  checkCol(),
  {
    header: "Candidate",
    accessor: "employeeName",
    ui: "profile",
    subKey: "contactLine",
    width: 230,
  },
  { header: "Company", accessor: "companyName", width: 170 },
  { header: "Position", accessor: "position", width: 150 },
];

export const hrCandidateTrashColumns = [
  ...hrCandidateBaseColumns,
  { header: "Stage", accessor: "stage", ui: "badge", width: 120 },
  ...hrDetailColumns,
  { header: "Actions", accessor: "actions", ui: "actions", width: 120 },
];

export const getHrOfferColumns = (renderOfferAction) => [
  ...hrCandidateBaseColumns,
  { header: "Salary", accessor: "salaryLabel", ui: "code", width: 130 },
  { header: "Status", accessor: "stage", ui: "badge", width: 120 },
  {
    header: "Offer Letter",
    accessor: "offerAction",
    width: 150,
    render: renderOfferAction,
  },
  ...hrDetailColumns,
  { header: "Actions", accessor: "actions", ui: "actions", width: 110 },
];

export const getHrRecruitmentColumns = ({ renderStage, renderOffer } = {}) => [
  ...hrCandidateBaseColumns,
  { header: "Salary", accessor: "salaryLabel", ui: "code", width: 125 },
  { header: "Stage", accessor: "stage", width: 175, render: renderStage },
  { header: "Offer", accessor: "offer", width: 135, render: renderOffer },
  ...hrDetailColumns,
  { header: "Actions", accessor: "actions", ui: "actions", width: 110 },
];

export const accountCompanyTrashColumns = [
  checkCol(),
  { header: "ID", accessor: "id", ui: "code", width: 95 },
  {
    header: "Company",
    accessor: "companyName",
    style: { fontWeight: 600 },
    width: 200,
  },
  { header: "PAN / VAT", accessor: "panVat", ui: "code", width: 130 },
  { header: "Email", accessor: "email", width: 180 },
  { header: "Phone", accessor: "phone", width: 130 },
  ...hrDetailColumns,
  {
    header: "Actions",
    accessor: "actions",
    ui: "actions",
    allowAllRoleActions: true,
    width: 110,
  },
];

export const accountTransactionColumns = [
  checkCol(),
  { header: "ID", accessor: "id", ui: "code", width: 95 },
  { header: "Date", accessor: "dateLabel", width: 120 },
  {
    header: "Company",
    accessor: "companyName",
    style: { fontWeight: 500 },
    width: 175,
  },
  { header: "Category", accessor: "category", width: 140 },
  {
    header: "Party",
    accessor: "party",
    style: { fontWeight: 500 },
    width: 190,
  },
  { header: "Type", accessor: "type", ui: "badge", width: 105 },
  { header: "Amount", accessor: "amountLabel", ui: "code", width: 140 },
  ...hrDetailColumns,
  {
    header: "Actions",
    accessor: "actions",
    ui: "actions",
    allowAllRoleActions: true,
    width: 110,
  },
];

export const getAccountInvoiceColumns = ({
  renderStatus,
  renderInvoiceActions,
} = {}) => [
  checkCol(),
  { header: "Invoice No.", accessor: "invoiceNo", ui: "code", width: 115 },
  {
    header: "Company",
    accessor: "companyName",
    style: { fontWeight: 500 },
    width: 175,
  },
  {
    header: "Client",
    accessor: "client",
    style: { fontWeight: 500 },
    width: 180,
  },
  { header: "Date", accessor: "dateLabel", width: 115 },
  { header: "Due", accessor: "dueDateLabel", width: 115 },
  { header: "Total", accessor: "totalLabel", ui: "code", width: 130 },
  { header: "Status", accessor: "status", width: 100, render: renderStatus },
  {
    header: "Manage",
    accessor: "manage",
    width: 220,
    render: renderInvoiceActions,
  },
  ...hrDetailColumns,
];

export const cmsTableColumns = [
  checkCol(),
  col("ID", "id", "code", 85),
  ...auditCols(),
  col("Page", "pageName", "text", 150, { style: { fontWeight: 600 } }),
  fixedCol("Text", "textCount", "code", 75),
  fixedCol("Images", "imageCount", "code", 85),
  fixedCol("Arrays", "arrayCount", "code", 85),
  ...commonTableColumns,
];

export const getCmsTableColumns = (onOpenContent, renderPageLink) => [
  checkCol(),
  col("ID", "id", "code", 85),
  ...auditCols(),
  {
    header: "Page",
    accessor: "pageName",
    style: { fontWeight: 600, minWidth: "150px" },
    render: renderPageLink,
  },
  {
    header: "Content",
    accessor: "manageContent",
    style: { minWidth: "130px" },
    render: onOpenContent,
  },
  fixedCol("Text", "textCount", "code", 75),
  fixedCol("Images", "imageCount", "code", 85),
  fixedCol("Arrays", "arrayCount", "code", 85),
  ...commonTableColumns,
];
