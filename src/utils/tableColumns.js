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
  col(header, accessor, "profile", minWidth, { imageKey: "avatar", subKey: "mobile" });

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
  fixedCol("Users Assigned", "usersassigned", "code", 110, { className: "text-center" }),
  ...commonTableColumns,
];

export const USERCOLUMNS = [
  checkCol(),
  col("User ID", "id", "code", 80),
  col("Name", "fullname", "profile", 160, { imageKey: "image", subKey: "mobile" }),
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

export const enquiryLeadsColumns = [checkCol(), col("Lead ID", "id", "code", 90), ...auditCols(), ...leadContactCols, ...leadTailCols];
export const manualLeadsColumns = [checkCol(), col("Lead ID", "id", "code", 90), ...auditCols(), ...leadContactCols, col("Location", "location", "text", 100), ...leadTailCols];
export const ordersLeadsColumns = [checkCol(), col("Order ID", "id", "code", 90), ...auditCols(), col("Products", "products", "lead-products", 180), col("Quantity", "quantity", "code", 80), ...leadCommonColumns];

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
  col("Blogs", "blogName", "profile", 100, { subKey: "description", imageKey: "image" }),
  col("Category", "category", "badge", 240),
  col("Tags", "badges", "badge-list", 180),
  col("Comments", "comments", "code", 60, { className: "text-center" }),
  ...commonTableColumns,
];

export const reviewsTableColumns = [
  checkCol(),
  col("Review ID", "id", "code", 100),
  userCol("Created By", "createdby", 150),
  col("Product / Article", "itemName", "profile", 180, { subKey: "subText", imageKey: "image" }),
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
  col("Product Category", "categoryName", "profile", 100, { imageKey: "avatar", subKey: "description" }),
  col("Icon Name", "iconName", "code", 80, { className: "text-center" }),
  col("Products", "count", "code", 80, { className: "text-center" }),
  ...commonTableColumns,
];

export const productsTableColumns = [
  checkCol(),
  col("Product ID", "id", "code", 100),
  ...auditCols(200, 160),
  col("Product", "productName", "profile", 240, { subKey: "description", imageKey: "image" }),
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
  col("Location", "title", "profile", 180, { imageKey: "image", subKey: "pinLabel" }),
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
