import React from "react";
import MainLayout from "../../../components/layout/sections/MainLayout";
import { getProductsApi } from "../../../api/endpoints/productApi";
import { getProductCategoriesApi } from "../../../api/endpoints/productCategoryApi";
import { getBlogsApi } from "../../../api/endpoints/blogApi";
import { getBlogCategoriesApi } from "../../../api/endpoints/blogCategoryApi";
import { getSeosApi } from "../../../api/endpoints/seoApi";
import { getLeadsApi } from "../../../api/endpoints/leadApi";
import { useProducts, useReviews } from "../../../feature/productSlice";
import { useProductCategories } from "../../../feature/productCategorySlice";
import { useBlogs } from "../../../feature/blogSlice";
import { useBlogCategories } from "../../../feature/blogCategorySlice";
import { useSeos } from "../../../feature/seoSlice";
import { useLeads } from "../../../feature/leadSlice";
import { useUsers } from "../../../feature/userSlice";
import {
  STATUS_OPTIONS,
  TABS,
  blogCategoriesTableColumns,
  blogsTableColumns,
  leadsTableColumns,
  productCategoriesTableColumns,
  productsTableColumns,
  reviewsTableColumns,
  seoTableColumns,
} from "../../../utils/apiData";
import { fileToBase64, useCurrentUser } from "../../../utils";
import {
  getBlogCategoryFormFields,
  getBlogFormFields,
  getBlogReviewFormFields,
  getLeadFormFields,
  getProductCategoryFormFields,
  getProductFormFields,
  getProductReviewFormFields,
  getSeoFormFields,
  isAdminOrDevAdmin,
  sanitizeCrudFormData,
} from "../../../components/forms/sections/CrudForm";

const SECTION_META = [
  { name: "Products", key: "Products", icon: "Bag", color: "#1e74db", countApi: getProductsApi },
  { name: "Product Category", key: "Product Category", icon: "Box", color: "#0ea5e9", countApi: getProductCategoriesApi },
  { name: "Blogs", key: "Blogs", icon: "Reports", color: "#6366f1", countApi: getBlogsApi },
  { name: "Blog Category", key: "Blog Category", icon: "Clipboard", color: "#8b5cf6", countApi: getBlogCategoriesApi },
  { name: "Seo", key: "Seo", icon: "Trending", color: "#10b981", countApi: getSeosApi },
  { name: "Leads", key: "Leads", icon: "Customers", color: "#f59e0b", countApi: getLeadsApi },
];

const LEAD_SEVERITY_OPTIONS = [
  { label: "All Severities", value: "all" },
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" },
];

const SEVERITY_FILTER_OPTIONS = [
  { label: "All Severities", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
];

const INDEX_FILTER_OPTIONS = [
  { label: "All Index Status", value: "all" },
  { label: "Index, Follow", value: "false" },
  { label: "NoIndex, NoFollow", value: "true" },
];

const SEO_TYPE_OPTIONS = [
  { label: "All Page Types", value: "all" },
  { label: "Website Page", value: "website" },
  { label: "Article / Editorial", value: "article" },
  { label: "Product Page", value: "product" },
  { label: "Business Entity", value: "business" },
];

const SECTION_CONFIG = {
  Products: {
    entityName: "Product",
    itemName: "products",
    headerIcon: "Bag",
    headerTitle: "Products & Inventory",
    headerSub: "Manage product master catalog, categories, stock levels, and customer reviews",
    filterDescription: "Filter products by inventory status, product category, severity, or search keywords",
    tabs: TABS.products,
    getTabMeta: (tab) => {
      if (tab === "reviews") {
        return {
          extraParams: { type: "product" },
          columns: reviewsTableColumns,
          tableTitle: "Product Reviews",
          tableSubtitle: "Customer product ratings and moderation status",
          searchPlaceholder: "Search product reviews...",
          addBtnText: "Add Review",
        };
      }
      return {
        columns: productsTableColumns,
        tableTitle: "Product Master Catalog",
        tableSubtitle: "Complete SKU inventory with live pricing, stock availability, and ratings",
        searchPlaceholder: "Search by product name, SKU, price, or description...",
        addBtnText: "Add Product",
      };
    },
  },
  "Product Category": {
    entityName: "Product Category",
    itemName: "product categories",
    headerIcon: "Box",
    headerTitle: "Product Categories",
    headerSub: "Organize SKU inventory by product categories and icon identifiers",
    filterDescription: "Filter product categories by status or search keywords",
    tabs: TABS.productCategories,
    getTabMeta: () => ({
      columns: productCategoriesTableColumns,
      tableTitle: "Product Categories",
      tableSubtitle: "Organize SKU inventory by product category",
      searchPlaceholder: "Search product categories...",
      addBtnText: "Add Category",
    }),
  },
  Blogs: {
    entityName: "Blog",
    itemName: "articles",
    headerIcon: "Reports",
    headerTitle: "Blogs & Editorial",
    headerSub: "Manage editorial articles, read times, and reader reviews",
    filterDescription: "Filter articles by publication status, blog category, or keyword search",
    tabs: TABS.blogs,
    getTabMeta: (tab) => {
      if (tab === "reviews") {
        return {
          extraParams: { type: "blog" },
          columns: reviewsTableColumns,
          tableTitle: "Article Reviews",
          tableSubtitle: "Reader ratings, feedback, and review moderation",
          searchPlaceholder: "Search article reviews...",
          addBtnText: "Add Review",
        };
      }
      return {
        columns: blogsTableColumns,
        tableTitle: "Editorial Articles Master",
        tableSubtitle: "Complete publication master with authors, categories, read times, and comments",
        searchPlaceholder: "Search articles by title, excerpt, author, or ID...",
        addBtnText: "Add Article",
      };
    },
  },
  "Blog Category": {
    entityName: "Blog Category",
    itemName: "blog categories",
    headerIcon: "Clipboard",
    headerTitle: "Blog Categories",
    headerSub: "Manage editorial topic categories and article counts",
    filterDescription: "Filter blog categories by status or search keywords",
    tabs: TABS.blogCategories,
    getTabMeta: () => ({
      columns: blogCategoriesTableColumns,
      tableTitle: "Blog Categories",
      tableSubtitle: "Manage editorial topic categories and article counts",
      searchPlaceholder: "Search blog categories...",
      addBtnText: "Add Category",
    }),
  },
  Seo: {
    entityName: "SEO",
    itemName: "pages",
    headerIcon: "Trending",
    headerTitle: "SEO & Page Metadata",
    headerSub: "Live status of search engine indexing, target keywords, and on-page metadata",
    filterDescription: "Filter pages by indexation health, crawler status, or keywords",
    tabs: TABS.seo,
    getTabMeta: () => ({
      columns: seoTableColumns,
      tableTitle: "Page Metadata & Health",
      tableSubtitle: "Live status of search engine indexing, target keywords, and on-page metadata",
      searchPlaceholder: "Search by page name, route, title, or keywords...",
      addBtnText: "Add Page SEO",
    }),
  },
  Leads: {
    entityName: "Lead",
    itemName: "leads",
    headerIcon: "Customers",
    headerTitle: "Leads & Enquiries",
    headerSub: "Manage enquiry leads, manual entries, product orders, and severity status",
    filterDescription: "Filter leads by status, severity, or search keywords",
    tabs: TABS.leads,
    defaultTab: "enquiry",
    getTabMeta: (tab) => {
      if (tab === "manual") {
        return {
          extraParams: { category: "manual" },
          columns: leadsTableColumns.manual,
          tableTitle: "Manual Leads",
          tableSubtitle: "Manually captured customer leads with location and severity",
          searchPlaceholder: "Search manual leads by name, mobile, email, or location...",
          addBtnText: "Add Lead",
        };
      }
      if (tab === "orders") {
        return {
          extraParams: { category: "product" },
          columns: leadsTableColumns.orders,
          tableTitle: "Product Order Leads",
          tableSubtitle: "Product order requests with specifications and quantities",
          searchPlaceholder: "Search order leads by ID or product...",
          addBtnText: "Add Order Lead",
        };
      }
      return {
        extraParams: tab === "trash" ? undefined : { category: "enquiry" },
        columns: tab === "trash" ? leadsTableColumns : leadsTableColumns.enquiry,
        tableTitle: tab === "trash" ? "Deleted Leads" : "Enquiry Leads",
        tableSubtitle: "Incoming customer enquiries, vendor assignments, and severity status",
        searchPlaceholder: "Search enquiry leads by ID, name, mobile, or email...",
        addBtnText: "Add Lead",
      };
    },
  },
};

const LIST_KEYS = [
  "products",
  "productCategories",
  "categories",
  "blogs",
  "blogCategories",
  "reviews",
  "seo",
  "seos",
  "pages",
  "leads",
  "items",
  "data",
  "results",
  "docs",
  "records",
  "list",
];

const extractRows = (res) => {
  if (!res) return { rows: [], total: 0 };
  if (Array.isArray(res)) return { rows: res, total: res.length };
  const top = res?.status && res?.headers && res?.data !== undefined ? res.data : res;
  if (Array.isArray(top)) return { rows: top, total: top.length };
  const payload = top?.data !== undefined && !Array.isArray(top) ? top.data : top;
  if (Array.isArray(payload)) {
    const total = Number(top?.total ?? top?.pagination?.total ?? payload.length);
    return { rows: payload, total };
  }
  const source = payload && typeof payload === "object" ? payload : top;
  if (!source || typeof source !== "object") return { rows: [], total: 0 };
  const listKey =
    LIST_KEYS.find((k) => Array.isArray(source[k])) ||
    Object.keys(source).find((k) => Array.isArray(source[k]));
  const rows = listKey ? source[listKey] : [];
  const total = Number(
    source.total ??
      source.pagination?.total ??
      top?.total ??
      top?.pagination?.total ??
      rows.length,
  );
  return { rows, total };
};

const resolveUserRef = (val, usersMap, fallbackName = "") => {
  if (val && typeof val === "object" && (val.fullname || val.name || val.email || val.mobile)) {
    return {
      ...val,
      fullname: val.fullname || val.name || "User",
      avatar: val.avatar || val.image || "",
      mobile: val.mobile || val.phone || val.email || "",
    };
  }
  const id = typeof val === "string" ? val.trim() : String(val?._id || val?.id || "").trim();
  if (id && usersMap?.[id]) return usersMap[id];
  if (fallbackName) return { fullname: fallbackName, mobile: "", avatar: "" };
  return null;
};

const normalizeIdentity = (val) => String(val?._id?.$oid || val?._id || val?.id || val?.$oid || val || "").trim().toLowerCase();

const matchesUserIdentity = (ref, currentUser) => {
  if (!ref || !currentUser) return false;
  const curId = normalizeIdentity(currentUser._id || currentUser.id || currentUser.userId);
  const curEmail = String(currentUser.email || "").trim().toLowerCase();
  const curMobile = String(currentUser.mobile || currentUser.phone || "").trim().toLowerCase();
  const curName = String(currentUser.fullname || currentUser.name || "").trim().toLowerCase();

  if (typeof ref === "string") {
    const refLow = ref.trim().toLowerCase();
    return Boolean(
      (curId && refLow === curId) ||
      (curEmail && refLow === curEmail) ||
      (curMobile && refLow === curMobile) ||
      (curName && refLow === curName),
    );
  }
  if (typeof ref === "object") {
    const refId = normalizeIdentity(ref._id?.$oid || ref._id || ref.id || ref.userId);
    const refEmail = String(ref.email || "").trim().toLowerCase();
    const refMobile = String(ref.mobile || ref.phone || "").trim().toLowerCase();
    const refName = String(ref.fullname || ref.name || "").trim().toLowerCase();
    if (curId && refId) return curId === refId;
    if (curEmail && refEmail) return curEmail === refEmail;
    if (curMobile && refMobile) return curMobile === refMobile;
    return Boolean(curName && refName && curName === refName);
  }
  return false;
};

const isOwnerOrAssignedVendor = (item, currentUser) => {
  if (!item || !currentUser) return false;
  const creatorRefs = [item.createdby, item.createdBy, item.creator, item.userId, item.author, item.createdByName];
  return creatorRefs.some((ref) => matchesUserIdentity(ref, currentUser));
};

const normalizeRow = (row, sectionKey, activeTab, usersMap = {}) => {
  if (!row || typeof row !== "object") return row;
  const createdby =
    resolveUserRef(
      row.createdby || row.createdBy || row.creator || row.userId,
      usersMap,
      row.createdByName || "",
    ) || row.createdby || row.createdBy || null;
  const vendorBy =
    resolveUserRef(
      row.vendorBy || row.VendorBy || row.vendorId || row.vendor,
      usersMap,
    ) || row.vendorBy || row.VendorBy || null;
  const baseRow = { ...row, createdby, createdBy: createdby, vendorBy };

  if (sectionKey === "Product Category" || sectionKey === "Blog Category") {
    return {
      ...baseRow,
      categoryName: row.categoryName || row.name || row.title || "",
      iconName: row.iconName || row.icon || "",
      avatar: row.image || row.avatar || "",
      count: row.count ?? row.productsCount ?? row.productCount ?? row.blogsCount ?? row.blogCount ?? 0,
    };
  }
  if (sectionKey === "Leads") {
    const products = Array.isArray(row.products) ? row.products : [];
    const quantity = row.quantity ?? products.reduce((sum, p) => sum + (Number(p?.quantity) || 1), 0);
    return { ...baseRow, products, quantity, severity: row.severity || "low" };
  }
  if (activeTab === "reviews") {
    return {
      ...baseRow,
      itemName: row.itemName || row.productName || row.blogName || "-",
      ratingDisplay: row.ratingDisplay || (row.rating ? `${row.rating}/5` : "-"),
    };
  }
  if (sectionKey === "Products") {
    const rawPrice = row.rawPrice ?? row.price;
    return {
      ...baseRow,
      rawPrice,
      productName: row.productName || row.title || row.name || "",
      category: row.category || row.categoryName || row.categoryId?.categoryName || "",
      price: rawPrice !== undefined && rawPrice !== "" ? `₹${rawPrice}` : "-",
      stock: row.stock ?? `${row.totalStock ?? 0} ${row.unit || ""}`.trim(),
      unit: row.unit || "Pcs",
      severity: row.severity || "pending",
    };
  }
  if (sectionKey === "Blogs") {
    return {
      ...baseRow,
      blogName: row.blogName || row.title || row.name || "",
      category: row.category || row.categoryName || row.categoryId?.categoryName || "",
      comments: Array.isArray(row.comments) ? row.comments.length : (row.comments ?? 0),
    };
  }
  if (sectionKey === "Seo") {
    const crumbs = Array.isArray(row.breadcrumbs)
      ? row.breadcrumbs.map((b) => (typeof b === "string" ? b : b?.label || b?.name || "")).filter(Boolean).join(" > ")
      : row.breadcrumbsText || "";
    return {
      ...baseRow,
      pageName: row.pageName || row.page || row.name || "",
      targetKeyword: row.targetKeyword || row.keywords || "-",
      breadcrumbsText: crumbs || "-",
      seoScore: row.seoScore ?? 0,
      status: row.noindex === true || row.noindex === "true" ? "Inactive" : row.status || "Active",
      canonical: row.canonical || row.path || "-",
      lastCrawled: row.lastCrawled || row.updatedAt,
    };
  }
  return baseRow;
};

const Management = () => {
  const { user: currentUser, role: currentRole } = useCurrentUser();
  const userRole = currentUser || currentRole;
  const isPrivilegedAdmin = React.useMemo(() => isAdminOrDevAdmin(userRole), [userRole]);

  const productsSlice = useProducts();
  const productCategoriesSlice = useProductCategories();
  const blogsSlice = useBlogs();
  const blogCategoriesSlice = useBlogCategories();
  const seosSlice = useSeos();
  const leadsSlice = useLeads();
  const reviewsSlice = useReviews();
  const { users: usersList, getUsers } = useUsers();

  const [activeSection, setActiveSection] = React.useState("Products");
  const [activeTab, setActiveTab] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [severityFilter, setSeverityFilter] = React.useState("all");
  const [noindexFilter, setNoindexFilter] = React.useState("all");
  const [seoTypeFilter, setSeoTypeFilter] = React.useState("all");

  const [sectionCounts, setSectionCounts] = React.useState({
    Products: 0,
    "Product Category": 0,
    Blogs: 0,
    "Blog Category": 0,
    Seo: 0,
    Leads: 0,
  });
  const [categoryOptions, setCategoryOptions] = React.useState([]);
  const [targetItems, setTargetItems] = React.useState([]);
  const [leadCategory, setLeadCategory] = React.useState(null);
  const lastBaseParamsRef = React.useRef({ page: 1, limit: 10, isDeleted: false });
  const prevFiltersRef = React.useRef({
    activeSection: "Products",
    activeTab: "all",
    statusFilter: "all",
    categoryFilter: "all",
    severityFilter: "all",
    noindexFilter: "all",
    seoTypeFilter: "all",
  });

  const section = SECTION_CONFIG[activeSection] || SECTION_CONFIG.Products;
  const tabMeta = React.useMemo(() => section.getTabMeta(activeTab), [section, activeTab]);

  const activeSlice = React.useMemo(() => {
    if (activeSection === "Products") {
      if (activeTab === "reviews") {
        return {
          items: reviewsSlice.reviews,
          total: reviewsSlice.total,
          loading: reviewsSlice.loading,
          fetch: reviewsSlice.getReviews,
          add: reviewsSlice.addReview,
          edit: reviewsSlice.editReview,
          remove: reviewsSlice.removeReview,
          bulkRemove: reviewsSlice.bulkRemoveReviews,
        };
      }
      return {
        items: productsSlice.products,
        total: productsSlice.total,
        loading: productsSlice.loading,
        fetch: productsSlice.getProducts,
        add: productsSlice.addProduct,
        edit: productsSlice.editProduct,
        remove: productsSlice.removeProduct,
        bulkRemove: productsSlice.bulkRemoveProducts,
      };
    }
    if (activeSection === "Product Category") {
      return {
        items: productCategoriesSlice.productCategories,
        total: productCategoriesSlice.total,
        loading: productCategoriesSlice.loading,
        fetch: productCategoriesSlice.getProductCategories,
        add: productCategoriesSlice.addProductCategory,
        edit: productCategoriesSlice.editProductCategory,
        remove: productCategoriesSlice.removeProductCategory,
        bulkRemove: productCategoriesSlice.bulkRemoveProductCategories,
      };
    }
    if (activeSection === "Blogs") {
      if (activeTab === "reviews") {
        return {
          items: reviewsSlice.reviews,
          total: reviewsSlice.total,
          loading: reviewsSlice.loading,
          fetch: reviewsSlice.getReviews,
          add: reviewsSlice.addReview,
          edit: reviewsSlice.editReview,
          remove: reviewsSlice.removeReview,
          bulkRemove: reviewsSlice.bulkRemoveReviews,
        };
      }
      return {
        items: blogsSlice.blogs,
        total: blogsSlice.total,
        loading: blogsSlice.loading,
        fetch: blogsSlice.getBlogs,
        add: blogsSlice.addBlog,
        edit: blogsSlice.editBlog,
        remove: blogsSlice.removeBlog,
        bulkRemove: blogsSlice.bulkRemoveBlogs,
      };
    }
    if (activeSection === "Blog Category") {
      return {
        items: blogCategoriesSlice.blogCategories,
        total: blogCategoriesSlice.total,
        loading: blogCategoriesSlice.loading,
        fetch: blogCategoriesSlice.getBlogCategories,
        add: blogCategoriesSlice.addBlogCategory,
        edit: blogCategoriesSlice.editBlogCategory,
        remove: blogCategoriesSlice.removeBlogCategory,
        bulkRemove: blogCategoriesSlice.bulkRemoveBlogCategories,
      };
    }
    if (activeSection === "Seo") {
      return {
        items: seosSlice.seos,
        total: seosSlice.total,
        loading: seosSlice.loading,
        fetch: seosSlice.getSeos,
        add: seosSlice.addSeo,
        edit: seosSlice.editSeo,
        remove: seosSlice.removeSeo,
        bulkRemove: seosSlice.bulkRemoveSeos,
      };
    }
    return {
      items: leadsSlice.leads,
      total: leadsSlice.total,
      loading: leadsSlice.loading,
      fetch: leadsSlice.getLeads,
      add: leadsSlice.addLead,
      edit: leadsSlice.editLead,
      remove: leadsSlice.removeLead,
      bulkRemove: leadsSlice.bulkRemoveLeads,
    };
  }, [
    activeSection,
    activeTab,
    productsSlice,
    productCategoriesSlice,
    blogsSlice,
    blogCategoriesSlice,
    seosSlice,
    leadsSlice,
    reviewsSlice,
  ]);

  const refreshSectionCounts = React.useCallback(() => {
    const countLimit = isPrivilegedAdmin ? 1 : 500;
    Promise.allSettled(
      SECTION_META.map((sec) => sec.countApi({ limit: countLimit, isDeleted: false })),
    ).then((results) => {
      const next = { Products: 0, "Product Category": 0, Blogs: 0, "Blog Category": 0, Seo: 0, Leads: 0 };
      results.forEach((res, idx) => {
        if (res.status === "fulfilled") {
          const extracted = extractRows(res.value);
          next[SECTION_META[idx].key] = isPrivilegedAdmin
            ? extracted.total
            : extracted.rows.filter((r) => isOwnerOrAssignedVendor(r, currentUser)).length;
        }
      });
      setSectionCounts(next);
    });
  }, [isPrivilegedAdmin, currentUser]);

  React.useEffect(() => {
    refreshSectionCounts();
  }, [refreshSectionCounts]);

  React.useEffect(() => {
    getUsers({ isDeleted: false, limit: 500 }).catch(() => {});
  }, [getUsers]);

  const usersMap = React.useMemo(() => {
    const map = {};
    usersList.forEach((u) => {
      const id = String(u?._id || u?.id || "").trim();
      if (id) {
        map[id] = {
          ...u,
          fullname: u.fullname || u.name || "User",
          avatar: u.avatar || u.image || "",
          mobile: u.mobile || u.phone || u.email || "",
        };
      }
    });
    if (currentUser) {
      const cid = String(currentUser._id || currentUser.id || "").trim();
      if (cid && !map[cid]) {
        map[cid] = {
          ...currentUser,
          fullname: currentUser.fullname || currentUser.name || "User",
          avatar: currentUser.avatar || currentUser.image || "",
          mobile: currentUser.mobile || currentUser.phone || currentUser.email || "",
        };
      }
    }
    return map;
  }, [usersList, currentUser]);

  const vendorOptions = React.useMemo(
    () =>
      usersList
        .filter((u) => {
          const r = String(u?.roleId?.rolename || u?.rolename || u?.role || "").toLowerCase();
          return r === "vendor" || r.includes("vendor");
        })
        .map((u) => ({
          label: `${u.fullname || u.name || "Vendor"}${u.mobile ? ` (${u.mobile})` : ""}`,
          value: String(u._id || u.id),
        })),
    [usersList],
  );

  React.useEffect(() => {
    let active = true;
    const catGetter =
      activeSection === "Products"
        ? getProductCategoriesApi
        : activeSection === "Blogs"
          ? getBlogCategoriesApi
          : null;
    if (!catGetter) return undefined;
    catGetter({ limit: 100, isDeleted: false })
      .then((res) => {
        if (!active) return;
        const { rows: catRows } = extractRows(res);
        const scopedCats = isPrivilegedAdmin
          ? catRows
          : catRows.filter((c) => isOwnerOrAssignedVendor(c, currentUser));
        setCategoryOptions(
          scopedCats.map((c) => ({
            label: c.categoryName || c.name || "Category",
            value: String(c._id || c.id),
            id: c._id || c.id,
            _id: c._id || c.id,
          })),
        );
      })
      .catch(() => {
        if (active) setCategoryOptions([]);
      });
    return () => {
      active = false;
    };
  }, [activeSection, isPrivilegedAdmin, currentUser]);

  React.useEffect(() => {
    if (activeTab !== "reviews" && activeSection !== "Leads") return undefined;
    let active = true;
    const targetGetter =
      activeSection === "Leads" || activeSection === "Products" ? getProductsApi : getBlogsApi;
    targetGetter({ limit: 100, isDeleted: false })
      .then((res) => {
        if (!active) return;
        const { rows: targetRows } = extractRows(res);
        setTargetItems(
          isPrivilegedAdmin
            ? targetRows
            : targetRows.filter((item) => isOwnerOrAssignedVendor(item, currentUser)),
        );
      })
      .catch(() => {
        if (active) setTargetItems([]);
      });
    return () => {
      active = false;
    };
  }, [activeSection, activeTab, isPrivilegedAdmin, currentUser]);

  const leadProductOptions = React.useMemo(
    () =>
      targetItems.map((p) => ({
        label: p.productName || p.title || p.name || p.id || "Product",
        value: String(p._id || p.id),
      })),
    [targetItems],
  );

  const sidebarItems = React.useMemo(
    () =>
      SECTION_META.map((sec) => ({
        ...sec,
        count: sectionCounts[sec.key] ?? 0,
      })),
    [sectionCounts],
  );

  const resetFiltersOnly = React.useCallback(() => {
    setStatusFilter("all");
    setCategoryFilter("all");
    setSeverityFilter("all");
    setNoindexFilter("all");
    setSeoTypeFilter("all");
    setSearch("");
    setPage(1);
  }, []);

  const handleSidebarClick = React.useCallback(
    (item) => {
      const next = item?.key || item?.name || "Products";
      const nextConfig = SECTION_CONFIG[next] || SECTION_CONFIG.Products;
      setActiveSection(next);
      setActiveTab(nextConfig.defaultTab || "all");
      resetFiltersOnly();
      setLeadCategory(null);
      setCategoryOptions([]);
      setTargetItems([]);
    },
    [resetFiltersOnly],
  );

  const handleTabChange = React.useCallback(
    (tabVal) => {
      setActiveTab(tabVal || "all");
      setLeadCategory(null);
      resetFiltersOnly();
    },
    [resetFiltersOnly],
  );

  const handleSearchChange = React.useCallback((val) => {
    setSearch(typeof val === "string" ? val : val?.target?.value ?? "");
    setPage(1);
  }, []);

  const rows = React.useMemo(() => {
    const normalized = (activeSlice.items || []).map((r) => normalizeRow(r, activeSection, activeTab, usersMap));
    if (isPrivilegedAdmin) return normalized;
    return normalized.filter((r) => isOwnerOrAssignedVendor(r, currentUser));
  }, [activeSlice.items, activeSection, activeTab, usersMap, isPrivilegedAdmin, currentUser]);

  const total = isPrivilegedAdmin ? (activeSlice.total ?? 0) : rows.length;
  const loading = Boolean(activeSlice.loading);

  const visibleColumns = React.useMemo(() => {
    const cols = Array.isArray(tabMeta.columns) ? tabMeta.columns : [];
    if (isPrivilegedAdmin) return cols;
    return cols.filter(
      (c) =>
        !["vendorBy", "VendorBy"].includes(c?.accessor) &&
        String(c?.header || "").trim().toLowerCase() !== "vendor",
    );
  }, [tabMeta.columns, isPrivilegedAdmin]);

  const handleFetch = React.useCallback(
    async (params = {}) => {
      lastBaseParamsRef.current = params;
      try {
        const queryParams = { ...params, ...(tabMeta.extraParams || {}) };
        if (!isPrivilegedAdmin) {
          queryParams.page = 1;
          queryParams.limit = 500;
        }
        if (statusFilter !== "all") queryParams.isActive = statusFilter === "Active";
        if (categoryFilter !== "all") queryParams.categoryId = categoryFilter;
        if (severityFilter !== "all") queryParams.severity = severityFilter;
        if (noindexFilter !== "all") queryParams.noindex = noindexFilter === "true";
        if (seoTypeFilter !== "all") queryParams.type = seoTypeFilter;

        const res = await activeSlice.fetch(queryParams);
        if (activeTab === "all" && activeSection !== "Leads" && statusFilter === "all" && !search.trim()) {
          const nextCount = isPrivilegedAdmin
            ? Number(res?.total ?? 0)
            : (Array.isArray(res?.items) ? res.items.filter((r) => isOwnerOrAssignedVendor(r, currentUser)).length : 0);
          setSectionCounts((prev) => ({ ...prev, [activeSection]: nextCount }));
        }
      } catch {
        // slice state captures error cleanly
      }
    },
    [
      activeSlice,
      tabMeta.extraParams,
      isPrivilegedAdmin,
      currentUser,
      activeSection,
      activeTab,
      statusFilter,
      categoryFilter,
      severityFilter,
      noindexFilter,
      seoTypeFilter,
      search,
    ],
  );

  React.useEffect(() => {
    const prev = prevFiltersRef.current;
    const sameContext = prev.activeSection === activeSection && prev.activeTab === activeTab;
    const filterChanged =
      prev.statusFilter !== statusFilter ||
      prev.categoryFilter !== categoryFilter ||
      prev.severityFilter !== severityFilter ||
      prev.noindexFilter !== noindexFilter ||
      prev.seoTypeFilter !== seoTypeFilter;
    prevFiltersRef.current = {
      activeSection,
      activeTab,
      statusFilter,
      categoryFilter,
      severityFilter,
      noindexFilter,
      seoTypeFilter,
    };
    if (sameContext && filterChanged) {
      handleFetch(lastBaseParamsRef.current);
    }
  }, [activeSection, activeTab, statusFilter, categoryFilter, severityFilter, noindexFilter, seoTypeFilter, handleFetch]);

  const transformPayload = React.useCallback(
    async (_formData, { editingItem, basePayload }) => {
      const cleaned = sanitizeCrudFormData(
        { ...(tabMeta.extraParams || {}), ...basePayload },
        { userRole, isEditing: Boolean(editingItem) },
      );

      if (Array.isArray(cleaned.images)) {
        cleaned.images = (
          await Promise.all(
            cleaned.images.map(async (img) => {
              if (img instanceof File || img instanceof Blob) return fileToBase64(img);
              if (typeof img === "string") return img.trim();
              return img?.url || img?.src || "";
            }),
          )
        ).filter(Boolean);
      }
      if (cleaned.price !== undefined && cleaned.price !== "") cleaned.price = Number(cleaned.price);
      if (cleaned.totalStock !== undefined && cleaned.totalStock !== "") cleaned.totalStock = Number(cleaned.totalStock);
      if (cleaned.rating !== undefined && cleaned.rating !== "") cleaned.rating = Number(cleaned.rating);
      if (cleaned.noindex !== undefined) cleaned.noindex = cleaned.noindex === true || cleaned.noindex === "true";
      const creatorId =
        currentUser?._id?.$oid || currentUser?._id || currentUser?.id || currentUser?.userId || "";
      if (!editingItem && !cleaned.createdBy && creatorId) {
        cleaned.createdBy = creatorId;
      }
      if (activeSection === "Leads") {
        setLeadCategory(null);
      }

      return cleaned;
    },
    [tabMeta.extraParams, userRole, currentUser, activeSection],
  );

  const handleAdd = React.useCallback(
    async (payload) => {
      const res = await activeSlice.add(payload);
      refreshSectionCounts();
      return res;
    },
    [activeSlice, refreshSectionCounts],
  );

  const handleEdit = React.useCallback(
    async (id, payload) => activeSlice.edit(id, payload),
    [activeSlice],
  );

  const handleDelete = React.useCallback(
    async (id, permanent = false) => {
      const res = await activeSlice.remove(id, permanent);
      refreshSectionCounts();
      return res;
    },
    [activeSlice, refreshSectionCounts],
  );

  const handleBulkDelete = React.useCallback(
    async (data) => {
      const res = await activeSlice.bulkRemove(data);
      refreshSectionCounts();
      return res;
    },
    [activeSlice, refreshSectionCounts],
  );

  const formFields = React.useCallback(
    ({ editingItem }) => {
      if (activeSection === "Products") {
        if (activeTab === "reviews") return getProductReviewFormFields({ products: targetItems, userRole });
        return getProductFormFields({ editingProduct: editingItem, categoryOptions, vendorOptions, userRole });
      }
      if (activeSection === "Product Category") {
        return getProductCategoryFormFields({ editingCategory: editingItem, vendorOptions, userRole });
      }
      if (activeSection === "Blogs") {
        if (activeTab === "reviews") return getBlogReviewFormFields({ blogs: targetItems, userRole });
        return getBlogFormFields({ editingBlog: editingItem, categoryOptions, vendorOptions, userRole });
      }
      if (activeSection === "Blog Category") {
        return getBlogCategoryFormFields({ editingCategory: editingItem, vendorOptions, userRole });
      }
      if (activeSection === "Leads") {
        const defaultCat = activeTab === "orders" ? "product" : activeTab === "trash" ? "enquiry" : activeTab;
        return getLeadFormFields({
          editingLead: editingItem,
          userRole,
          productOptions: leadProductOptions,
          vendorOptions,
          selectedCategory: leadCategory || editingItem?.category || defaultCat,
          onCategoryChange: setLeadCategory,
        });
      }
      return getSeoFormFields({ editingSeo: editingItem, vendorOptions, userRole });
    },
    [activeSection, activeTab, categoryOptions, targetItems, leadProductOptions, leadCategory, vendorOptions, userRole],
  );

  const filterFields = React.useMemo(() => {
    const updateFilter = (setter) => (v) => {
      setter(typeof v === "string" ? v : v?.value || "all");
      setPage(1);
    };
    const fields = [
      {
        type: "select",
        label: "Status",
        options: STATUS_OPTIONS,
        value: statusFilter,
        onChange: updateFilter(setStatusFilter),
      },
    ];
    if ((activeSection === "Products" || activeSection === "Blogs") && (activeTab === "all" || activeTab === "trash")) {
      fields.push({
        type: "select",
        label: "Category",
        options: [{ label: "All Categories", value: "all" }, ...categoryOptions],
        value: categoryFilter,
        onChange: updateFilter(setCategoryFilter),
      });
    }
    if (activeSection === "Products" && (activeTab === "all" || activeTab === "trash")) {
      fields.push({
        type: "select",
        label: "Severity",
        options: SEVERITY_FILTER_OPTIONS,
        value: severityFilter,
        onChange: updateFilter(setSeverityFilter),
      });
    }
    if (activeSection === "Leads" && activeTab !== "orders") {
      fields.push({
        type: "select",
        label: "Severity",
        options: LEAD_SEVERITY_OPTIONS,
        value: severityFilter,
        onChange: updateFilter(setSeverityFilter),
      });
    }
    if (activeSection === "Seo") {
      fields.push(
        {
          type: "select",
          label: "Index Status",
          options: INDEX_FILTER_OPTIONS,
          value: noindexFilter,
          onChange: updateFilter(setNoindexFilter),
        },
        {
          type: "select",
          label: "Page Type",
          options: SEO_TYPE_OPTIONS,
          value: seoTypeFilter,
          onChange: updateFilter(setSeoTypeFilter),
        },
      );
    }
    return fields;
  }, [activeSection, activeTab, statusFilter, categoryFilter, categoryOptions, severityFilter, noindexFilter, seoTypeFilter]);

  const hasActiveFilters = Boolean(
    search ||
      statusFilter !== "all" ||
      categoryFilter !== "all" ||
      severityFilter !== "all" ||
      noindexFilter !== "all" ||
      seoTypeFilter !== "all",
  );

  return (
    <MainLayout
      entityName={section.entityName}
      itemName={section.itemName}
      sidebarTitle="Management"
      sidebarItems={sidebarItems}
      selectedSidebarItem={activeSection}
      onSidebarItemClick={handleSidebarClick}
      showSidebar={true}
      headerIcon={section.headerIcon}
      headerTitle={section.headerTitle}
      headerSub={section.headerSub}
      tabs={section.tabs}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      filterDescription={section.filterDescription}
      filterFields={filterFields}
      hasActiveFilters={hasActiveFilters}
      onClearAllFilters={resetFiltersOnly}
      tableTitle={tabMeta.tableTitle}
      tableSubtitle={tabMeta.tableSubtitle}
      searchQuery={search}
      onSearchChange={handleSearchChange}
      searchPlaceholder={tabMeta.searchPlaceholder}
      currentPage={page}
      onPageChange={setPage}
      addBtnText={tabMeta.addBtnText}
      columns={visibleColumns}
      data={rows}
      total={total}
      loading={loading}
      maxVisibleColumns={6}
      formFields={formFields}
      transformPayload={transformPayload}
      onFetch={handleFetch}
      onAdd={handleAdd}
      onEdit={handleEdit}
      onDelete={handleDelete}
      onBulkDelete={handleBulkDelete}
    />
  );
};

export default React.memo(Management);
