import {
  ICON_NAMES,
  ROLE_CONFIGS,
  getDefaultRoleAccess,
  getPermissionsForPages,
  resolveRoleAccessConfig,
} from "./apiData";
import { getCurrentRole, isAdminOrDevAdmin } from "./utils";

const low = (v) => String(v || "").toLowerCase();
const readVal = (v) =>
  typeof v === "object" ? (v?.value ?? v?.target?.value ?? "") : v;
const opt = (label, value = label) => ({ label, value });

export const resolveImageVal = (raw) => {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (typeof first === "string") return first;
  return typeof File !== "undefined" && first instanceof File
    ? URL.createObjectURL(first)
    : "";
};

const fld = (name, label, type, defaultValue, extra = {}) => ({
  name,
  label,
  type,
  defaultValue,
  ...extra,
});
const textF = (name, label, defaultValue = "", placeholder = "", extra = {}) =>
  fld(name, label, "text", defaultValue, { placeholder, ...extra });
const areaF = (name, label, defaultValue = "", placeholder = "", extra = {}) =>
  fld(name, label, "textarea", defaultValue, {
    placeholder,
    style: { width: "95%" },
    ...extra,
  });
const selF = (name, label, options, defaultValue, extra = {}) =>
  fld(name, label, "select", defaultValue, { options, ...extra });
const imgF = (name, label, defaultValue = [], extra = {}) =>
  fld(name, label, "dragfile", defaultValue, {
    accept: "image/*",
    multiple: false,
    ...extra,
  });
const swF = (name, label, defaultValue = false) =>
  fld(name, label, "switch", Boolean(defaultValue));
const bulkKv = (
  name,
  label,
  firstInputName,
  firstInputLabel,
  secondInputName,
  secondInputLabel,
  addText,
  defaultValue,
  extra = {},
) =>
  fld(name, label, "bulk-inputs", defaultValue, {
    firstInputName,
    firstInputLabel,
    secondInputName,
    secondInputLabel,
    addText,
    ...extra,
  });

export const PRODUCT_UNIT_OPTIONS = [
  "Unit",
  "Kg",
  "Pcs",
  "Rolls",
  "Meters",
  "Grams",
  "Boxes",
  "Sets",
  "Pairs",
  "Packs",
  "Liters",
].map((u) => opt(u));
export const PRODUCT_CATEGORY_ICON_OPTIONS = (ICON_NAMES || []).map((n) =>
  opt(n),
);

const RATING_OPTIONS = [
  opt("★★★★★ (5 Stars - Excellent)", 5),
  opt("★★★★☆ (4 Stars - Very Good)", 4),
  opt("★★★☆☆ (3 Stars - Good)", 3),
  opt("★★☆☆☆ (2 Stars - Average)", 2),
  opt("★☆☆☆☆ (1 Star - Poor)", 1),
];

const SEVERITY_OPTIONS = [
  opt("Pending Review", "pending"),
  opt("Approved for Store", "approved"),
  opt("Rejected / Revision", "rejected"),
];
const PAGE_TYPE_OPTIONS = [
  opt("Website Page", "website"),
  opt("Article / Editorial", "article"),
  opt("Product Page", "product"),
  opt("Business Entity", "business"),
];
const REQ = { required: true };

const getPublishedStatusField = (editingItem, userRole) => {
  const role = userRole ?? getCurrentRole?.();
  return !role || isAdminOrDevAdmin(role)
    ? swF(
        "isActive",
        "Published Status",
        editingItem?.isActive !== undefined ? editingItem.isActive : true,
      )
    : null;
};

const getVendorSelectField = (
  editingItem,
  userRole,
  vendorOptions = [],
  selectedVendor,
  onVendorChange,
) => {
  const role = userRole ?? getCurrentRole?.();
  if (role && !isAdminOrDevAdmin(role)) return null;
  const val =
    editingItem?.vendorBy?._id?.$oid ||
    editingItem?.vendorBy?._id ||
    editingItem?.vendorBy?.id ||
    (typeof editingItem?.vendorBy === "string" ? editingItem.vendorBy : "") ||
    "";
  return selF(
    "vendorBy",
    "Select Vendor",
    [opt("Select Vendor (Optional)", ""), ...vendorOptions],
    val,
    {
      ...(selectedVendor != null ? { value: selectedVendor } : {}),
      ...(onVendorChange ? { onChange: (v) => onVendorChange(readVal(v)) } : {}),
    },
  );
};

const resolveCategorySelect = (editingItem, categoryOptions = []) => {
  const targetId = String(
    editingItem?.categoryId?._id || editingItem?.categoryId || "",
  ).trim();
  const targetName = String(
    editingItem?.categoryName || editingItem?.category || "",
  ).trim();
  const options = [...categoryOptions];
  let matched = targetId;
  if (targetId || targetName) {
    const found = options.find((o) => {
      const val = String(typeof o === "object" ? o.value : o).trim();
      const oid = String(
        typeof o === "object" ? o.id || o._id || o.mongoId || "" : "",
      ).trim();
      return (
        (targetId && (val === targetId || oid === targetId)) ||
        (targetName &&
          typeof o === "object" &&
          low(o.label) === low(targetName))
      );
    });
    if (found) matched = typeof found === "object" ? found.value : found;
    else if (targetName && !/^[0-9a-fA-F]{24}$/.test(targetName)) {
      matched = targetId || targetName;
      options.unshift({
        label: targetName,
        value: matched,
        id: targetId,
        _id: targetId,
      });
    }
  }
  return {
    options,
    defaultValue: editingItem ? matched : options[0]?.value || "",
  };
};

export const getRoleFormFields = ({
  editingRole,
  roleName,
  selectedPages,
  selectedPermissions,
  roleConfigs = ROLE_CONFIGS,
  userRole,
} = {}) => {
  const activeRole =
    roleName ?? editingRole?.rolename ?? editingRole?.name ?? "";
  const pageConfig = resolveRoleAccessConfig(activeRole, roleConfigs);
  const pageOptions = Object.keys(pageConfig).map((p) => opt(p));
  const fallback = getDefaultRoleAccess(activeRole, roleConfigs);

  const rawPages =
    selectedPages ??
    (editingRole?.pages?.length ? editingRole.pages : fallback.pages);
  const validPages = rawPages.filter((p) => pageConfig[p]);
  const pages =
    selectedPages !== undefined
      ? validPages
      : validPages.length
        ? validPages
        : fallback.pages;

  const allowed = getPermissionsForPages(pages, activeRole, roleConfigs);
  const rawPerms =
    selectedPermissions ??
    (editingRole?.permissions?.length ? editingRole.permissions : allowed);
  const validPerms = rawPerms.filter((p) => allowed.includes(p));
  const perms =
    selectedPermissions !== undefined
      ? validPerms
      : validPerms.length
        ? validPerms
        : allowed;
  const status = getPublishedStatusField(editingRole, userRole);

  return [
    textF(
      "rolename",
      "Role Name",
      editingRole?.rolename || editingRole?.name || "",
      "e.g. Vendor, HR, Manager, Accountant, Customer",
      { validation: REQ },
    ),
    fld("pages", "Allowed Pages", "multiselect", pages, {
      options: pageOptions,
      value: pages,
    }),
    fld("permissions", "Permissions", "multiselect", perms, {
      options: allowed.map((p) => opt(p)),
      value: perms,
    }),
    ...(status ? [status] : []),
  ];
};

export const getUserFormFields = ({
  editingUser,
  roleOptions = [],
  userRole,
  defaultRole,
} = {}) => {
  const status = getPublishedStatusField(editingUser, userRole);
  return [
    textF(
      "fullname",
      "Full Name",
      editingUser ? editingUser.fullname || editingUser.name || "" : "",
      "e.g. Raj Shetye",
      { validation: REQ },
    ),
    fld(
      "email",
      "Email Address",
      "email",
      editingUser ? editingUser.email : "",
      {
        placeholder: "e.g. raj@example.com",
        validation: { required: true, email: true },
      },
    ),
    fld(
      "mobile",
      "Mobile Number",
      "tel",
      editingUser ? editingUser.mobile : "",
      {
        placeholder: "e.g. 9876543210",
        validation: { required: true, mobile: true },
      },
    ),
    imgF(
      "image",
      "Profile Image",
      editingUser ? editingUser.image || editingUser.avatar || "" : [],
    ),
    ...(!editingUser
      ? [
          fld("password", "Password", "password", "", {
            placeholder: "Create password",
            validation: REQ,
          }),
        ]
      : []),
    bulkKv(
      "config",
      "Config",
      "name",
      "Config Name",
      "value",
      "Value",
      "Add Config",
      Array.isArray(editingUser?.config) && editingUser.config.length
        ? editingUser.config.map((c) => ({
            name: c?.name || "",
            value: Boolean(c?.value === true || c?.value === "true" || c?.value === 1 || c?.value === "1"),
          }))
        : [{ name: "", value: false }],
      {
        secondInputType: "switch",
        firstInputPlaceholder: "e.g. Allow Feature",
      },
    ),
    selF(
      "role",
      "User Role",
      roleOptions,
      editingUser
        ? editingUser.role || editingUser.rolename || "customer"
        : defaultRole || roleOptions[0]?.value || "customer",
      { validation: REQ },
    ),
    ...(status ? [status] : []),
  ];
};

export const getLocationFormFields = ({
  editingLocation,
  vendorOptions = [],
  managerOptions = [],
  hrOptions = [],
  accountantOptions = [],
  sidebarRole = "Vendor",
  userRole,
} = {}) => {
  const isAdmin = isAdminOrDevAdmin(userRole ?? getCurrentRole?.());
  const fields = [
    textF("title", "Location Name", editingLocation?.title || "", "e.g. Main Office", { validation: REQ }),
    textF("city", "City", editingLocation?.city || "", "City name", { validation: REQ }),
    areaF("address", "Address", editingLocation?.address || "", "Full address", { validation: REQ }),
    textF("lat", "Latitude", editingLocation?.lat ?? 48.8584, "e.g. 48.8584", { validation: REQ }),
    textF("lng", "Longitude", editingLocation?.lng ?? 2.2945, "e.g. 2.2945", { validation: REQ }),
    textF("pinLabel", "Map Pin Label", editingLocation?.pinLabel || "", "Label shown on the map"),
    selF(
      "mapType",
      "Map Marker Style",
      [opt("Landmark", "landmark"), opt("Pill", "pill")],
      editingLocation?.mapType || "landmark",
      { validation: REQ },
    ),
    fld("rating", "Rating", "number", editingLocation?.rating ?? 4.5, { min: 0, max: 5, step: 0.1 }),
    imgF("image", "Location Image", editingLocation?.image ? [editingLocation.image] : []),
  ];
  if (isAdmin) {
    const roleKey = String(sidebarRole).toLowerCase();
    const assignmentKey = `${roleKey}By`;
    const aliasKey = `${roleKey.charAt(0).toUpperCase()}${roleKey.slice(1)}By`;
    const assignedTo = { vendor: vendorOptions, manager: managerOptions, hr: hrOptions, accountant: accountantOptions }[roleKey] || [];
    fields.push(
      selF(
        assignmentKey,
        `Assign ${sidebarRole}`,
        [opt(`Select ${sidebarRole} (Optional)`, ""), ...assignedTo],
        editingLocation?.[assignmentKey]?._id || editingLocation?.[assignmentKey] ||
          editingLocation?.[aliasKey]?._id || editingLocation?.[aliasKey] || "",
      ),
    );
    fields.push(swF("isActive", "Active", editingLocation?.isActive !== false));
  }
  return fields;
};

export const getProjectFormFields = ({
  editingProject,
  activeTab = "github",
  userRole,
} = {}) => {
  const status = getPublishedStatusField(editingProject, userRole);
  const specsDefault =
    Array.isArray(editingProject?.specifications) && editingProject.specifications.length
      ? editingProject.specifications.map((s) => ({
          name: s?.name || "",
          token: s?.token ?? s?.value ?? "",
        }))
      : [{ name: "", token: "" }];
  const defaultType =
    editingProject?.type ||
    (["github", "hostinger", "socialmedia"].includes(activeTab) ? activeTab : "github");

  return [
    textF(
      "title",
      "Project Title",
      editingProject?.title || "",
      "e.g. Single Repo",
      { validation: REQ },
    ),
    areaF(
      "description",
      "Description",
      editingProject?.description || "",
      "Describe this project workspace...",
    ),
    selF(
      "type",
      "Workspace Type",
      [
        opt("GitHub", "github"),
        opt("Hostinger", "hostinger"),
        opt("Social Media", "socialmedia"),
      ],
      defaultType,
      { validation: REQ },
    ),
    bulkKv(
      "specifications",
      "Credentials & Environment Keys",
      "name",
      "Variable Name",
      "token",
      "Token / Value",
      "Add Credential",
      specsDefault,
    ),
    ...(status ? [status] : []),
  ];
};

export const getLeadFormFields = ({
  editingLead,
  userRole,
  productOptions = [],
  vendorOptions = [],
  selectedCategory,
  onCategoryChange,
  selectedVendor,
  onVendorChange,
} = {}) => {
  const status = getPublishedStatusField(editingLead, userRole);
  const cat = low(selectedCategory || editingLead?.category || "enquiry");
  const vendor = getVendorSelectField(editingLead, userRole, vendorOptions);
  if (vendor) {
    if (selectedVendor != null) vendor.value = selectedVendor;
    if (onVendorChange) vendor.onChange = (v) => onVendorChange(readVal(v));
  }

  const catField = selF(
    "category",
    "Lead Category",
    [
      opt("Enquiry", "enquiry"),
      opt("Manual", "manual"),
      opt("Product", "product"),
    ],
    cat,
    {
      value: cat,
      validation: REQ,
      onChange: (v) => onCategoryChange?.(readVal(v)),
    },
  );

  const rawProds = editingLead?.products;
  const productsDefault =
    Array.isArray(rawProds) && rawProds.length
      ? rawProds.map((it) => {
          const obj = it && typeof it === "object" ? (it.product ?? it) : it;
          const pid =
            obj && typeof obj === "object"
              ? obj.id || obj.productId || obj._id || obj.value
              : it?.productId || it?.id || obj;
          return {
            product: pid ? String(pid) : "",
            quantity: Number(it?.quantity ?? editingLead?.quantity) || 1,
          };
        })
      : rawProds
        ? [
            {
              product: String(
                (typeof rawProds === "object"
                  ? rawProds?.id || rawProds?.productId || rawProds?._id
                  : editingLead?.productId || editingLead?.id || rawProds) ||
                  "",
              ),
              quantity: Number(editingLead?.quantity) || 1,
            },
          ]
        : [{ product: String(productOptions[0]?.value || ""), quantity: 1 }];

  if (cat === "product") {
    return [
      catField,
      vendor,
      bulkKv(
        "products",
        "Product Specifications & Quantity",
        "product",
        "Product",
        "quantity",
        "Quantity",
        "Add Product",
        productsDefault,
        {
          firstInputType: "select",
          firstInputOptions: productOptions,
          firstInputPlaceholder: "Select Product",
          secondInputType: "number",
          secondInputMin: 1,
          secondInputPlaceholder: "Quantity",
          value: editingLead ? productsDefault : undefined,
          validation: REQ,
        },
      ),
    ].filter(Boolean);
  }

  return [
    catField,
    vendor,
    textF(
      "name",
      "Lead Full Name",
      editingLead?.name || "",
      "e.g. Rahul Sharma",
      { validation: REQ },
    ),
    fld("email", "Email Address", "email", editingLead?.email || "", {
      placeholder: "e.g. rahul@company.com",
      validation: { email: true },
    }),
    fld("mobile", "Mobile Number", "tel", editingLead?.mobile || "", {
      placeholder: "e.g. 9876543210",
      validation: { required: true, mobile: true },
    }),
    ...(cat === "enquiry"
      ? []
      : [
          textF(
            "location",
            "Location",
            editingLead?.location || "",
            "e.g. Mumbai, Maharashtra",
          ),
        ]),
    selF(
      "severity",
      "Severity",
      [opt("Low", "low"), opt("Medium", "medium"), opt("High", "high")],
      low(editingLead?.severity || "low"),
    ),
    areaF(
      "description",
      "Requirement Details & Notes",
      editingLead?.description || editingLead?.notes || "",
      "Enter enquiry requirements, projected order volume, commercial terms...",
    ),
    status,
  ].filter(Boolean);
};

export const getProductFormFields = ({
  editingProduct,
  categoryOptions = [],
  unitOptions = PRODUCT_UNIT_OPTIONS,
  severityOptions = SEVERITY_OPTIONS,
  vendorOptions = [],
  selectedVendor,
  onVendorChange,
  selectedCategoryId,
  onCategoryChange,
  userRole,
} = {}) => {
  const status = getPublishedStatusField(editingProduct, userRole);
  const vendor = getVendorSelectField(
    editingProduct,
    userRole,
    vendorOptions,
    selectedVendor,
    onVendorChange,
  );
  const activeUnit = editingProduct?.unit || "Pcs";
  const matchedUnit = unitOptions.find(
    (o) => low(typeof o === "object" ? o.value : o) === low(activeUnit),
  );
  const resolvedUnit = matchedUnit
    ? typeof matchedUnit === "object"
      ? matchedUnit.value
      : matchedUnit
    : activeUnit;
  const cat = resolveCategorySelect(editingProduct, categoryOptions);

  return [
    textF(
      "productName",
      "Product Name",
      editingProduct
        ? editingProduct.productName ||
            editingProduct.title ||
            editingProduct.name ||
            ""
        : "",
      "e.g. Standard PVC Strip Curtain",
      { validation: REQ },
    ),
    ...(vendor ? [vendor] : []),
    selF("categoryId", "Product Category", cat.options, cat.defaultValue, {
      ...(selectedCategoryId != null ? { value: selectedCategoryId } : {}),
      ...(onCategoryChange
        ? { onChange: (v) => onCategoryChange(readVal(v)) }
        : {}),
      validation: REQ,
    }),
    fld(
      "price",
      "Price (INR)",
      "number",
      editingProduct
        ? (editingProduct.rawPrice ?? editingProduct.price ?? "")
        : "",
      { placeholder: "e.g. 1499", validation: REQ },
    ),
    fld(
      "totalStock",
      "Total Stock Inventory",
      "number",
      editingProduct
        ? (editingProduct.totalStock ?? editingProduct.stock ?? 0)
        : 0,
      { placeholder: "e.g. 50" },
    ),
    selF(
      "unit",
      "Unit of Measurement",
      matchedUnit ? unitOptions : [opt(activeUnit), ...unitOptions],
      resolvedUnit,
      { placeholder: "Select unit of measurement" },
    ),
    selF(
      "severity",
      "Catalog Severity / Review Status",
      severityOptions,
      editingProduct?.severity || "pending",
    ),
    areaF(
      "description",
      "Detailed Description",
      editingProduct?.description || "",
      "Detailed specifications, features, and warranty details...",
    ),
    areaF(
      "shortDesc",
      "Short Description",
      editingProduct?.shortDesc || "",
      "e.g. Durable PVC door strips for temperature control",
    ),
    imgF(
      "image",
      "Featured Cover Image",
      resolveImageVal(editingProduct?.image),
    ),
    fld(
      "images",
      "Gallery Images (Max 5)",
      "bulk-image",
      Array.isArray(editingProduct?.images) ? editingProduct.images : [],
      { cols: 3, max: 5, accept: "image/*" },
    ),
    fld(
      "badges",
      "Product Badges",
      "bulk-badge",
      Array.isArray(editingProduct?.badges) ? editingProduct.badges : [],
      {
        addText: "Add Badge",
        placeholder: "e.g. Bestseller, Hot Deal, Eco Friendly",
      },
    ),
    bulkKv(
      "specifications",
      "Product Specifications",
      "name",
      "Specification Name",
      "value",
      "Value",
      "Add Specification",
      Array.isArray(editingProduct?.specifications) &&
        editingProduct.specifications.length
        ? editingProduct.specifications
        : [{ name: "", value: "" }],
    ),
    swF("isTrending", "Trending Product Highlight", editingProduct?.isTrending),
    swF(
      "stockStatus",
      "In Stock Availability",
      editingProduct ? editingProduct.stockStatus : true,
    ),
    ...(status ? [status] : []),
  ];
};

const getReviewFormFields = (
  idKey,
  targetLabel,
  ratingLabel,
  commentPlaceholder,
  items = [],
  target,
  ratingOptions = RATING_OPTIONS,
  userRole,
) => {
  const status = getPublishedStatusField(null, userRole);
  const options = items.map((it) =>
    opt(
      `${it.productName || it.blogName || it.title || it.name}${it.sku || it.id ? ` (${it.sku || it.id})` : ""}`,
      String(it._id || it.id),
    ),
  );
  const def = target
    ? String(target._id || target.id)
    : String(items[0]?._id || items[0]?.id || "");
  return [
    selF(idKey, targetLabel, options, def, { validation: REQ }),
    selF("rating", ratingLabel, ratingOptions, 5, { validation: REQ }),
    areaF(
      "comment",
      commentPlaceholder === "article"
        ? "Reader Review / Feedback"
        : "Feedback Comment",
      "",
      commentPlaceholder === "article"
        ? "Share your thoughts or feedback about this article..."
        : "Share detailed review and customer feedback...",
      { validation: REQ },
    ),
    ...(status ? [status] : []),
  ];
};

export const getProductReviewFormFields = ({
  products = [],
  reviewTargetProduct = null,
  ratingOptions = RATING_OPTIONS,
  userRole,
} = {}) =>
  getReviewFormFields(
    "productId",
    "Select Target Product",
    "Star Rating (1 to 5)",
    "product",
    products,
    reviewTargetProduct,
    ratingOptions,
    userRole,
  );

export const getBlogReviewFormFields = ({
  blogs = [],
  reviewTargetBlog = null,
  ratingOptions = RATING_OPTIONS,
  userRole,
} = {}) =>
  getReviewFormFields(
    "blogId",
    "Select Article",
    "Reader Rating",
    "article",
    blogs,
    reviewTargetBlog,
    ratingOptions,
    userRole,
  );

export const getProductCategoryFormFields = ({
  editingCategory,
  userRole,
  vendorOptions = [],
} = {}) => {
  const status = getPublishedStatusField(editingCategory, userRole);
  const vendor = getVendorSelectField(editingCategory, userRole, vendorOptions);
  const rawIcon = String(editingCategory?.iconName || "").trim();
  const matchedIcon =
    ICON_NAMES.find((n) => low(n) === low(rawIcon)) || rawIcon;
  return [
    textF(
      "categoryName",
      "Category Name",
      editingCategory
        ? editingCategory.categoryName || editingCategory.name || ""
        : "",
      "e.g. PVC strip Curtain Rolls",
      { validation: REQ },
    ),
    areaF(
      "description",
      "Description",
      editingCategory?.description || "",
      "Provide brief description...",
    ),
    imgF(
      "image",
      "Category Image",
      editingCategory
        ? editingCategory.image || editingCategory.icon || ""
        : [],
    ),
    selF(
      "iconName",
      "Icon Identifier (Optional)",
      PRODUCT_CATEGORY_ICON_OPTIONS,
      matchedIcon,
      { placeholder: "Select Icon" },
    ),
    ...(vendor ? [vendor] : []),
    ...(status ? [status] : []),
  ];
};

export const getBlogCategoryFormFields = ({
  editingCategory,
  userRole,
  vendorOptions = [],
} = {}) => {
  const status = getPublishedStatusField(editingCategory, userRole);
  const vendor = getVendorSelectField(editingCategory, userRole, vendorOptions);
  return [
    textF(
      "categoryName",
      "Category Name",
      editingCategory
        ? editingCategory.categoryName || editingCategory.name || ""
        : "",
      "e.g. Warehouse & Cold Storage",
      { validation: REQ },
    ),
    ...(vendor ? [vendor] : []),
    ...(status ? [status] : []),
  ];
};

export const getBlogFormFields = ({
  editingBlog,
  categoryOptions = [],
  userRole,
  vendorOptions = [],
  selectedVendor,
  onVendorChange,
  selectedCategoryId,
  onCategoryChange,
} = {}) => {
  const status = getPublishedStatusField(editingBlog, userRole);
  const vendor = getVendorSelectField(
    editingBlog,
    userRole,
    vendorOptions,
    selectedVendor,
    onVendorChange,
  );
  const cat = resolveCategorySelect(editingBlog, categoryOptions);
  return [
    textF(
      "blogName",
      "Article Title",
      editingBlog ? editingBlog.blogName || editingBlog.title || "" : "",
      "e.g. Complete PVC Curtain Installation & Thermal Guide",
      { validation: REQ },
    ),
    ...(vendor ? [vendor] : []),
    selF("categoryId", "Blog Category", cat.options, cat.defaultValue, {
      ...(selectedCategoryId != null ? { value: selectedCategoryId } : {}),
      ...(onCategoryChange
        ? { onChange: (v) => onCategoryChange(readVal(v)) }
        : {}),
      validation: REQ,
    }),
    textF(
      "shortDesc",
      "Article Summary / Excerpt",
      editingBlog?.shortDesc || "",
      "Short brief overview of the article...",
    ),
    textF(
      "quote",
      "Featured Quote",
      editingBlog?.quote || "",
      "e.g. Featured Quote",
    ),
    areaF(
      "description",
      "Article Full Content",
      editingBlog?.description || "",
      "Write in-depth article content, technical insights, and guidelines...",
      { validation: REQ },
    ),
    fld(
      "badges",
      "Article Tags",
      "bulk-badge",
      Array.isArray(editingBlog?.badges) ? editingBlog.badges : [],
      {
        addText: "Add Tag",
        placeholder: "e.g. Warehouse, Compliance, Energy Efficiency",
      },
    ),
    imgF(
      "image",
      "Featured Cover Image",
      editingBlog ? editingBlog.image || "" : [],
    ),
    bulkKv(
      "specifications",
      "Meta Properties (Key: Value)",
      "name",
      "Property Name",
      "value",
      "Value",
      "Add Property",
      Array.isArray(editingBlog?.specifications) &&
        editingBlog.specifications.length
        ? editingBlog.specifications
        : [{ name: "", value: "" }],
    ),
    ...(status ? [status] : []),
  ];
};

export const getSeoFormFields = ({
  editingSeo,
  pageTypes = PAGE_TYPE_OPTIONS,
  vendorOptions = [],
  userRole,
} = {}) => {
  let rawCrumbs = [];
  if (Array.isArray(editingSeo?.breadcrumbs))
    rawCrumbs = editingSeo.breadcrumbs;
  else if (typeof editingSeo?.breadcrumbs === "string") {
    try {
      const parsed = JSON.parse(editingSeo.breadcrumbs);
      if (Array.isArray(parsed)) rawCrumbs = parsed;
    } catch {
      /* ignore */
    }
  }
  const crumbs = rawCrumbs.length
    ? rawCrumbs.map((b) =>
        typeof b === "string"
          ? b.includes(":")
            ? {
                label: b.split(":")[0].trim(),
                path: b.slice(b.indexOf(":") + 1).trim(),
              }
            : { label: b.trim(), path: "/" }
          : {
              label: b?.label || b?.name || "",
              path: b?.path || b?.value || "",
            },
      )
    : [{ label: "Home", path: "/" }];

  const status = getPublishedStatusField(editingSeo, userRole);
  const vendor = getVendorSelectField(editingSeo, userRole, vendorOptions);
  const areaStyle = { style: { width: "100%", minHeight: "90px" } };

  return [
    textF(
      "name",
      "Identifier Key (Internal Name)",
      editingSeo?.name || "",
      "e.g. home, about, products, blog, contact",
      { validation: REQ },
    ),
    textF(
      "page",
      "Display Page Name",
      editingSeo?.page || editingSeo?.name || "",
      "e.g. Home Page, About Us, Industrial Solutions",
    ),
    textF(
      "path",
      "Canonical URL Path",
      editingSeo?.path || "",
      "e.g. /, /about, /products, /contact-us",
      { validation: REQ },
    ),
    selF(
      "type",
      "Schema / OpenGraph Page Type",
      pageTypes,
      editingSeo?.type ? low(editingSeo.type) : "website",
      { validation: REQ },
    ),
    textF(
      "title",
      "Meta Title Tag (50-65 characters)",
      editingSeo?.title || "",
      "e.g. PVC Vinyl Products Supplier in India | Ashmita Vinyls",
      { validation: REQ },
    ),
    selF(
      "noindex",
      "Robots Indexing Status",
      [
        opt("Index, Follow (Allow in Search Engines)", "false"),
        opt("NoIndex, NoFollow (Block Crawlers)", "true"),
      ],
      editingSeo ? String(Boolean(editingSeo.noindex)) : "false",
      { validation: REQ },
    ),
    areaF(
      "description",
      "Meta Description Tag (120-160 characters)",
      editingSeo?.description || "",
      "Provide concise on-page search engine description with high-converting keywords...",
      { validation: REQ, ...areaStyle },
    ),
    areaF(
      "keywords",
      "Target Keywords (Comma Separated)",
      editingSeo?.keywords || "",
      "e.g. PVC strip curtains, industrial vinyl rolls, polar freezer curtains",
      areaStyle,
    ),
    imgF(
      "image",
      "Social OpenGraph Image",
      editingSeo?.image
        ? Array.isArray(editingSeo.image)
          ? editingSeo.image
          : [editingSeo.image]
        : [],
    ),
    bulkKv(
      "breadcrumbs",
      "Breadcrumbs Trail",
      "label",
      "Label",
      "path",
      "Path",
      "Add Breadcrumb",
      crumbs,
    ),
    ...(vendor ? [vendor] : []),
    ...(status ? [status] : []),
  ];
};

export const RECRUITMENT_STAGES = [
  "Applied",
  "Screening",
  "Interview",
  "Selected",
  "Offer Sent",
  "Hired",
  "Rejected",
];

export const getCompanyFormFields = ({ editingCompany } = {}) => [
  textF("companyName", "Company name", editingCompany?.companyName || editingCompany?.name || "", "e.g. Himalayan Tech Pvt. Ltd.", { validation: REQ }),
  textF("industry", "Industry", editingCompany?.industry || "", "e.g. Software"),
  fld("phone", "Phone", "tel", editingCompany?.phone || "", { placeholder: "e.g. 9801112233" }),
  fld("email", "Email", "email", editingCompany?.email || "", { placeholder: "e.g. hr@company.com", validation: { email: true } }),
  textF("address", "Address", editingCompany?.address || "", "e.g. Baneshwor, Kathmandu"),
  textF("signatoryName", "Authorised signatory", editingCompany?.signatoryName || "", "e.g. Sita Sharma"),
  textF("signatoryTitle", "Signatory title", editingCompany?.signatoryTitle || "HR Manager", "HR Manager"),
];

export const getCandidateFormFields = ({ editingCandidate, companyOptions = [], defaultCompanyId = "" } = {}) => {
  const companyVal = editingCandidate?.companyId?._id || editingCandidate?.companyId || defaultCompanyId || companyOptions[0]?.value || "";
  return [
    selF("companyId", "Company", companyOptions.length ? companyOptions : [opt("Select Company", "")], String(companyVal), { validation: REQ }),
    textF("employeeName", "Full name", editingCandidate?.employeeName || editingCandidate?.fullName || "", "e.g. Pooja KC", { validation: REQ }),
    fld("email", "Email", "email", editingCandidate?.email || "", { placeholder: "e.g. candidate@mail.com", validation: { email: true } }),
    fld("mobile", "Phone", "tel", editingCandidate?.mobile || editingCandidate?.phone || "", { placeholder: "e.g. 9841000003" }),
    textF("designation", "Position applied", editingCandidate?.designation || editingCandidate?.position || "", "e.g. Store Manager", { validation: REQ }),
    fld("salary", "Expected salary / month", "number", editingCandidate?.salary ?? editingCandidate?.expectedSalary ?? "", { placeholder: "e.g. 35000" }),
    selF("stage", "Stage", RECRUITMENT_STAGES.map((s) => opt(s)), editingCandidate?.stage || "Applied"),
  ];
};

const SINGLE_IMAGE_ENTITIES = new Set(["Products", "Product Category", "Blogs", "Seo"]);

export const sanitizeCrudFormData = (raw = {}, { userRole, isEditing = false, entity = "" } = {}) => {
  const cleaned = { ...raw };
  Object.keys(cleaned).forEach((k) => {
    if (cleaned[k] === undefined || (k === "categoryId" && cleaned[k] === "")) delete cleaned[k];
  });
  if (Array.isArray(cleaned.specifications)) {
    cleaned.specifications = cleaned.specifications.filter((s) => s && (String(s.name || "").trim() || String(s.value || "").trim()));
  }
  if (Array.isArray(cleaned.breadcrumbs)) {
    cleaned.breadcrumbs = cleaned.breadcrumbs.filter((b) => b && (String(b.label || "").trim() || String(b.path || "").trim()));
  }
  if (Array.isArray(cleaned.products)) {
    cleaned.products = cleaned.products
      .map((p) => ({ product: p?.product || p?.productId || "", quantity: Math.max(1, Number(p?.quantity) || 1) }))
      .filter((p) => p.product);
  }
  if (cleaned.image !== undefined) {
    const first = Array.isArray(cleaned.image) ? cleaned.image[0] : cleaned.image;
    if (!first || (Array.isArray(cleaned.image) && cleaned.image.length === 0)) {
      if (!isEditing) delete cleaned.image;
      else if (SINGLE_IMAGE_ENTITIES.has(entity)) cleaned.image = "";
    } else {
      cleaned.image = first;
    }
  }
  if (!isEditing && userRole && !isAdminOrDevAdmin(userRole) && entity !== "Leads" && cleaned.isActive === undefined) {
    cleaned.isActive = false;
  }
  return cleaned;
};
