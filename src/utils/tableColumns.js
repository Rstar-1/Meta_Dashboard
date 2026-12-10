const col = (header, accessor, ui, minWidth, extra = {}) => ({
  header,
  accessor,
  ui,
  style: { minWidth: `${minWidth}px`, ...(extra.style || {}) },
  ...extra,
});

const checkCol = (maxWidth) =>
  col("", "checkbox", "checkbox", 40, maxWidth ? { style: { minWidth: "40px", maxWidth: `${maxWidth}px` } } : {});

const userCol = (header, accessor, minWidth = 160) =>
  col(header, accessor, "profile", minWidth, { imageKey: "avatar", subKey: "mobile" });

const auditCols = (createdW = 160, vendorW = 160) => [
  userCol("Created By", "createdby", createdW),
  userCol("Vendor", "vendorBy", vendorW),
];

export const commonTableColumns = [
  col("Status", "isActive", "status", 80, { style: { minWidth: "80px", maxWidth: "80px" } }),
  col("Created Date", "createdAt", "date", 120),
  col("Updated Date", "updatedAt", "date", 120),
  col("Actions", "actions", "actions", 130, {
    allowAllRoleActions: true,
    canView: true,
    canEdit: true,
    canDelete: true,
  }),
];

export const SCHEDULE_COLUMNS = [
  checkCol(),
  col("Schedule ID", "id", "code", 95),
  userCol("Created By", "createdby", 160),
  col("Task Title", "title", "profile", 220, { subKey: "description" }),
  col("Role", "role", "badge", 105),
  col("Category", "category", "badge", 145),
  col("Scheduled At", "scheduledAt", "date", 165, { dateFormat: "datetime-long" }),
  col("Publish Status", "publishStatus", "status", 115),
  col("Priority", "priority", "severity", 100),
  col("Status", "isActive", "status", 95),
  col("Actions", "actions", "actions", 110, { allowAllRoleActions: true }),
];

const LOCATION_CORE_COLUMNS = [
  col("Location", "title", "profile", 240, { imageKey: "image", subKey: "address" }),
  col("City", "city", "badge", 100),
  col("Pin Label", "pinLabel", "badge", 120),
  col("Latitude", "lat", "code", 100),
  col("Longitude", "lng", "code", 100),
  col("Rating", "rating", "code", 80),
  ...commonTableColumns,
];

export const LOCATION_COLUMNS = [
  checkCol(),
  col("ID", "id", "code", 90),
  ...auditCols(),
  ...LOCATION_CORE_COLUMNS,
];

export const HR_LOCATION_COLUMNS = [
  checkCol(),
  col("ID", "id", "code", 90),
  userCol("Created By", "createdby", 160),
  userCol("HR", "hrBy", 160),
  ...LOCATION_CORE_COLUMNS,
];

export const rolesTableColumns = [
  checkCol(40),
  col("Role ID", "id", "code", 80),
  col("Role Name", "rolename", "badge", 125, { style: { minWidth: "125px", maxWidth: "125px" } }),
  col("Permissions", "permissions", "badge-list", 300, { style: { minWidth: "300px", maxWidth: "300px" } }),
  col("Pages", "pages", "badge-list", 300, { style: { minWidth: "300px", maxWidth: "300px" } }),
  col("Users Assigned", "usersassigned", "code", 110, {
    className: "text-center",
    style: { minWidth: "110px", maxWidth: "110px" },
  }),
  ...commonTableColumns,
];

export const usersTableColumns = [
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
  col("Status", "isActive", "status", 80, { style: { minWidth: "80px", maxWidth: "80px" } }),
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

const hrAuditCols = [
  userCol("Created By", "createdby", 180),
  userCol("HR", "hrBy", 160),
];

export const companyTableColumns = [
  checkCol(),
  col("Company ID", "id", "code", 100),
  ...hrAuditCols,
  col("Company", "companyName", "profile", 220, { subKey: "website", imageKey: "image" }),
  col("Email", "email", "text", 180),
  col("Phone", "phone", "text", 130),
  col("Website", "website", "code", 160),
  ...commonTableColumns,
];

export const employeeTableColumns = [
  checkCol(),
  col("Employee ID", "id", "code", 100),
  ...hrAuditCols,
  col("Employee", "employeeName", "profile", 220, { subKey: "designation", imageKey: "image" }),
  col("Company", "company", "badge", 150),
  col("Department", "department", "badge", 130),
  col("Email", "email", "text", 180),
  col("Mobile", "mobile", "text", 130),
  col("Salary", "salary", "code", 110),
  col("Joining Date", "joiningDate", "date", 120),
  col("Joining Time", "joiningTime", "code", 110),
  ...commonTableColumns,
];
