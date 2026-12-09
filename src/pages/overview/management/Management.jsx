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
import { DEFAULT_PAGE, STATUS_OPTIONS } from "../../../utils/apiData";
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

const COUNT_APIS = {
  Products: getProductsApi,
  "Product Category": getProductCategoriesApi,
  Blogs: getBlogsApi,
  "Blog Category": getBlogCategoriesApi,
  Seo: getSeosApi,
  Leads: getLeadsApi,
};

const FILTER_OPTIONS = {
  leadSeverity: [
    { label: "All Severities", value: "all" },
    { label: "Low", value: "low" },
    { label: "Medium", value: "medium" },
    { label: "High", value: "high" },
  ],
  productSeverity: [
    { label: "All Severities", value: "all" },
    { label: "Pending", value: "pending" },
    { label: "Approved", value: "approved" },
    { label: "Rejected", value: "rejected" },
  ],
  indexStatus: [
    { label: "All Index Status", value: "all" },
    { label: "Index, Follow", value: "false" },
    { label: "NoIndex, NoFollow", value: "true" },
  ],
  seoType: [
    { label: "All Page Types", value: "all" },
    { label: "Website Page", value: "website" },
    { label: "Article / Editorial", value: "article" },
    { label: "Product Page", value: "product" },
    { label: "Business Entity", value: "business" },
  ],
};

const LIST_KEYS = [
  "products", "productCategories", "categories", "blogs", "blogCategories",
  "reviews", "seo", "seos", "pages", "leads", "items", "data", "results", "docs", "records", "list",
];

const toSlice = (s, listKey, singular, plural = `${singular}s`) => ({
  items: s[listKey],
  total: s.total,
  loading: s.loading,
  fetch: s[`get${plural}`],
  add: s[`add${singular}`],
  edit: s[`edit${singular}`],
  remove: s[`remove${singular}`],
  bulkRemove: s[`bulkRemove${plural}`],
});

const extractRows = (res) => {
  if (!res) return { rows: [], total: 0 };
  const top = res?.status && res?.headers && res?.data !== undefined ? res.data : res;
  const payload = top?.data !== undefined && !Array.isArray(top) ? top.data : top;
  if (Array.isArray(payload)) return { rows: payload, total: Number(top?.total ?? top?.pagination?.total ?? payload.length) };
  if (!payload || typeof payload !== "object") return { rows: [], total: 0 };
  const key = LIST_KEYS.find((k) => Array.isArray(payload[k])) || Object.keys(payload).find((k) => Array.isArray(payload[k]));
  const rows = key ? payload[key] : [];
  return { rows, total: Number(payload.total ?? payload.pagination?.total ?? top?.total ?? top?.pagination?.total ?? rows.length) };
};

const normId = (val) => String(val?._id?.$oid || val?._id || val?.id || val?.$oid || val || "").trim().toLowerCase();

const resolveUserRef = (val, usersMap, fallbackName = "") => {
  if (val && typeof val === "object" && (val.fullname || val.name || val.email || val.mobile)) {
    return { ...val, fullname: val.fullname || val.name || "User", avatar: val.avatar || val.image || "", mobile: val.mobile || val.phone || val.email || "" };
  }
  const id = typeof val === "string" ? val.trim() : String(val?._id || val?.id || "").trim();
  return (id && usersMap?.[id]) || (fallbackName ? { fullname: fallbackName, mobile: "", avatar: "" } : null);
};

const matchesUserIdentity = (ref, cur) => {
  if (!ref || !cur) return false;
  const curId = normId(cur._id || cur.id || cur.userId);
  const curEmail = String(cur.email || "").trim().toLowerCase();
  const curMobile = String(cur.mobile || cur.phone || "").trim().toLowerCase();
  const curName = String(cur.fullname || cur.name || "").trim().toLowerCase();
  if (typeof ref === "string") {
    const low = ref.trim().toLowerCase();
    return Boolean((curId && low === curId) || (curEmail && low === curEmail) || (curMobile && low === curMobile) || (curName && low === curName));
  }
  if (typeof ref !== "object") return false;
  const refId = normId(ref._id?.$oid || ref._id || ref.id || ref.userId);
  const refEmail = String(ref.email || "").trim().toLowerCase();
  const refMobile = String(ref.mobile || ref.phone || "").trim().toLowerCase();
  const refName = String(ref.fullname || ref.name || "").trim().toLowerCase();
  return (curId && refId) ? curId === refId : (curEmail && refEmail) ? curEmail === refEmail : (curMobile && refMobile) ? curMobile === refMobile : Boolean(curName && refName && curName === refName);
};

const isOwnerOrAssignedVendor = (item, currentUser) =>
  Boolean(item && currentUser && [item.createdby, item.createdBy, item.creator, item.userId, item.author, item.createdByName].some((r) => matchesUserIdentity(r, currentUser)));

const normalizeRow = (row, sectionKey, activeTab, usersMap = {}) => {
  if (!row || typeof row !== "object") return row;
  const createdby = resolveUserRef(row.createdby || row.createdBy || row.creator || row.userId, usersMap, row.createdByName || "") || row.createdby || row.createdBy || null;
  const vendorBy = resolveUserRef(row.vendorBy || row.VendorBy || row.vendorId || row.vendor, usersMap) || row.vendorBy || row.VendorBy || null;
  const base = { ...row, createdby, createdBy: createdby, vendorBy };

  if (sectionKey === "Product Category" || sectionKey === "Blog Category") {
    return { ...base, categoryName: row.categoryName || row.name || row.title || "", iconName: row.iconName || row.icon || "", avatar: row.image || row.avatar || "", count: row.count ?? row.productsCount ?? row.productCount ?? row.blogsCount ?? row.blogCount ?? 0 };
  }
  if (sectionKey === "Leads") {
    const products = Array.isArray(row.products) ? row.products : [];
    return { ...base, products, quantity: row.quantity ?? products.reduce((s, p) => s + (Number(p?.quantity) || 1), 0), severity: row.severity || "low" };
  }
  if (activeTab === "reviews") {
    return { ...base, itemName: row.itemName || row.productName || row.blogName || "-", ratingDisplay: row.ratingDisplay || (row.rating ? `${row.rating}/5` : "-") };
  }
  if (sectionKey === "Products") {
    const rawPrice = row.rawPrice ?? row.price;
    return { ...base, rawPrice, productName: row.productName || row.title || row.name || "", category: row.category || row.categoryName || row.categoryId?.categoryName || "", price: rawPrice !== undefined && rawPrice !== "" ? `₹${rawPrice}` : "-", stock: row.stock ?? `${row.totalStock ?? 0} ${row.unit || ""}`.trim(), unit: row.unit || "Pcs", severity: row.severity || "pending" };
  }
  if (sectionKey === "Blogs") {
    return { ...base, blogName: row.blogName || row.title || row.name || "", category: row.category || row.categoryName || row.categoryId?.categoryName || "", comments: Array.isArray(row.comments) ? row.comments.length : (row.comments ?? 0) };
  }
  if (sectionKey === "Seo") {
    const crumbs = Array.isArray(row.breadcrumbs) ? row.breadcrumbs.map((b) => (typeof b === "string" ? b : b?.label || b?.name || "")).filter(Boolean).join(" > ") : row.breadcrumbsText || "";
    return { ...base, pageName: row.pageName || row.page || row.name || "", targetKeyword: row.targetKeyword || row.keywords || "-", breadcrumbsText: crumbs || "-", seoScore: row.seoScore ?? 0, status: row.noindex === true || row.noindex === "true" ? "Inactive" : row.status || "Active", canonical: row.canonical || row.path || "-", lastCrawled: row.lastCrawled || row.updatedAt };
  }
  return base;
};

const Management = () => {
  const { user: currentUser, role: currentRole } = useCurrentUser();
  const userRole = currentUser || currentRole;
  const isPrivilegedAdmin = React.useMemo(() => isAdminOrDevAdmin(userRole), [userRole]);

  const pageConfig = React.useMemo(() => DEFAULT_PAGE.find((p) => p.path === "/management") || {}, []);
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
  const [sectionCounts, setSectionCounts] = React.useState({ Products: 0, "Product Category": 0, Blogs: 0, "Blog Category": 0, Seo: 0, Leads: 0 });
  const [categoryOptions, setCategoryOptions] = React.useState([]);
  const [targetItems, setTargetItems] = React.useState([]);
  const [leadCategory, setLeadCategory] = React.useState(null);

  const lastBaseParamsRef = React.useRef({ page: 1, limit: 10, isDeleted: false });
  const prevFiltersRef = React.useRef({ activeSection: "Products", activeTab: "all", statusFilter: "all", categoryFilter: "all", severityFilter: "all", noindexFilter: "all", seoTypeFilter: "all" });

  const sidebarItems = React.useMemo(
    () => (pageConfig.LayoutSidebar || []).map((s) => ({ ...s, count: sectionCounts[s.key || s.name] ?? 0 })),
    [pageConfig.LayoutSidebar, sectionCounts],
  );
  const activeSidebarCfg = React.useMemo(
    () => sidebarItems.find((s) => (s.key || s.name) === activeSection) || sidebarItems[0] || {},
    [sidebarItems, activeSection],
  );
  const activeTabCfg = React.useMemo(
    () => (activeSidebarCfg.LayoutTabs || []).find((t) => String(t.value || t.name || "").toLowerCase() === activeTab) || activeSidebarCfg.LayoutTabs?.[0] || {},
    [activeSidebarCfg, activeTab],
  );

  const activeSlice = React.useMemo(() => {
    if ((activeSection === "Products" || activeSection === "Blogs") && activeTab === "reviews") return toSlice(reviewsSlice, "reviews", "Review");
    const map = {
      Products: toSlice(productsSlice, "products", "Product"),
      "Product Category": toSlice(productCategoriesSlice, "productCategories", "ProductCategory", "ProductCategories"),
      Blogs: toSlice(blogsSlice, "blogs", "Blog"),
      "Blog Category": toSlice(blogCategoriesSlice, "blogCategories", "BlogCategory", "BlogCategories"),
      Seo: toSlice(seosSlice, "seos", "Seo"),
      Leads: toSlice(leadsSlice, "leads", "Lead"),
    };
    return map[activeSection] || map.Products;
  }, [activeSection, activeTab, productsSlice, productCategoriesSlice, blogsSlice, blogCategoriesSlice, seosSlice, leadsSlice, reviewsSlice]);

  const refreshSectionCounts = React.useCallback(() => {
    const entries = Object.entries(COUNT_APIS);
    Promise.allSettled(entries.map(([, api]) => api({ limit: isPrivilegedAdmin ? 1 : 500, isDeleted: false }))).then((results) => {
      const next = {};
      results.forEach((res, idx) => {
        const key = entries[idx][0];
        if (res.status === "fulfilled") {
          const { rows: list, total: t } = extractRows(res.value);
          next[key] = isPrivilegedAdmin ? t : list.filter((r) => isOwnerOrAssignedVendor(r, currentUser)).length;
        } else next[key] = 0;
      });
      setSectionCounts(next);
    });
  }, [isPrivilegedAdmin, currentUser]);

  React.useEffect(() => { refreshSectionCounts(); }, [refreshSectionCounts]);
  React.useEffect(() => { getUsers({ isDeleted: false, limit: 500 }).catch(() => {}); }, [getUsers]);

  const usersMap = React.useMemo(() => {
    const map = {};
    [...usersList, ...(currentUser ? [currentUser] : [])].forEach((u) => {
      const id = String(u?._id || u?.id || "").trim();
      if (id && !map[id]) map[id] = { ...u, fullname: u.fullname || u.name || "User", avatar: u.avatar || u.image || "", mobile: u.mobile || u.phone || u.email || "" };
    });
    return map;
  }, [usersList, currentUser]);

  const vendorOptions = React.useMemo(
    () => usersList.filter((u) => String(u?.roleId?.rolename || u?.rolename || u?.role || "").toLowerCase().includes("vendor")).map((u) => ({ label: `${u.fullname || u.name || "Vendor"}${u.mobile ? ` (${u.mobile})` : ""}`, value: String(u._id || u.id) })),
    [usersList],
  );

  React.useEffect(() => {
    const getter = activeSection === "Products" ? getProductCategoriesApi : activeSection === "Blogs" ? getBlogCategoriesApi : null;
    if (!getter) return undefined;
    let active = true;
    getter({ limit: 100, isDeleted: false })
      .then((res) => {
        if (!active) return;
        const list = extractRows(res).rows;
        const scoped = isPrivilegedAdmin ? list : list.filter((c) => isOwnerOrAssignedVendor(c, currentUser));
        setCategoryOptions(scoped.map((c) => ({ label: c.categoryName || c.name || "Category", value: String(c._id || c.id), id: c._id || c.id, _id: c._id || c.id })));
      })
      .catch(() => { if (active) setCategoryOptions([]); });
    return () => { active = false; };
  }, [activeSection, isPrivilegedAdmin, currentUser]);

  React.useEffect(() => {
    if (activeTab !== "reviews" && activeSection !== "Leads") return undefined;
    let active = true;
    (activeSection === "Leads" || activeSection === "Products" ? getProductsApi : getBlogsApi)({ limit: 100, isDeleted: false })
      .then((res) => {
        if (!active) return;
        const list = extractRows(res).rows;
        setTargetItems(isPrivilegedAdmin ? list : list.filter((it) => isOwnerOrAssignedVendor(it, currentUser)));
      })
      .catch(() => { if (active) setTargetItems([]); });
    return () => { active = false; };
  }, [activeSection, activeTab, isPrivilegedAdmin, currentUser]);

  const leadProductOptions = React.useMemo(
    () => targetItems.map((p) => ({ label: p.productName || p.title || p.name || p.id || "Product", value: String(p._id || p.id) })),
    [targetItems],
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
      const cfg = (pageConfig.LayoutSidebar || []).find((s) => (s.key || s.name) === next) || {};
      setActiveSection(next);
      setActiveTab(cfg.defaultTab || cfg.LayoutTabs?.[0]?.value || "all");
      resetFiltersOnly();
      setLeadCategory(null);
      setCategoryOptions([]);
      setTargetItems([]);
    },
    [pageConfig.LayoutSidebar, resetFiltersOnly],
  );

  const handleTabChange = React.useCallback((tabVal) => { setActiveTab(tabVal || "all"); setLeadCategory(null); resetFiltersOnly(); }, [resetFiltersOnly]);
  const handleSearchChange = React.useCallback((val) => { setSearch(typeof val === "string" ? val : val?.target?.value ?? ""); setPage(1); }, []);

  const rows = React.useMemo(() => {
    const normalized = (activeSlice.items || []).map((r) => normalizeRow(r, activeSection, activeTab, usersMap));
    return isPrivilegedAdmin ? normalized : normalized.filter((r) => isOwnerOrAssignedVendor(r, currentUser));
  }, [activeSlice.items, activeSection, activeTab, usersMap, isPrivilegedAdmin, currentUser]);

  const total = isPrivilegedAdmin ? (activeSlice.total ?? 0) : rows.length;
  const visibleColumns = React.useMemo(() => {
    const cols = Array.isArray(activeTabCfg.columns) ? activeTabCfg.columns : [];
    return isPrivilegedAdmin ? cols : cols.filter((c) => !["vendorBy", "VendorBy"].includes(c?.accessor) && String(c?.header || "").trim().toLowerCase() !== "vendor");
  }, [activeTabCfg.columns, isPrivilegedAdmin]);

  const handleFetch = React.useCallback(
    async (params = {}) => {
      lastBaseParamsRef.current = params;
      try {
        const q = { ...params, ...(activeTabCfg.extraParams || {}) };
        if (!isPrivilegedAdmin) { q.page = 1; q.limit = 500; }
        if (statusFilter !== "all") q.isActive = statusFilter === "Active";
        if (categoryFilter !== "all") q.categoryId = categoryFilter;
        if (severityFilter !== "all") q.severity = severityFilter;
        if (noindexFilter !== "all") q.noindex = noindexFilter === "true";
        if (seoTypeFilter !== "all") q.type = seoTypeFilter;

        const res = await activeSlice.fetch(q);
        if (activeTab === "all" && activeSection !== "Leads" && statusFilter === "all" && !search.trim()) {
          const count = isPrivilegedAdmin ? Number(res?.total ?? 0) : (Array.isArray(res?.items) ? res.items.filter((r) => isOwnerOrAssignedVendor(r, currentUser)).length : 0);
          setSectionCounts((prev) => ({ ...prev, [activeSection]: count }));
        }
      } catch {
        // slice captures error state
      }
    },
    [activeSlice, activeTabCfg.extraParams, isPrivilegedAdmin, currentUser, activeSection, activeTab, statusFilter, categoryFilter, severityFilter, noindexFilter, seoTypeFilter, search],
  );

  React.useEffect(() => {
    const prev = prevFiltersRef.current;
    const sameCtx = prev.activeSection === activeSection && prev.activeTab === activeTab;
    const changed = prev.statusFilter !== statusFilter || prev.categoryFilter !== categoryFilter || prev.severityFilter !== severityFilter || prev.noindexFilter !== noindexFilter || prev.seoTypeFilter !== seoTypeFilter;
    prevFiltersRef.current = { activeSection, activeTab, statusFilter, categoryFilter, severityFilter, noindexFilter, seoTypeFilter };
    if (sameCtx && changed) handleFetch(lastBaseParamsRef.current);
  }, [activeSection, activeTab, statusFilter, categoryFilter, severityFilter, noindexFilter, seoTypeFilter, handleFetch]);

  const transformPayload = React.useCallback(
    async (_formData, { editingItem, basePayload }) => {
      const cleaned = sanitizeCrudFormData({ ...(activeTabCfg.extraParams || {}), ...basePayload }, { userRole, isEditing: Boolean(editingItem) });
      if (Array.isArray(cleaned.images)) {
        cleaned.images = (await Promise.all(cleaned.images.map((img) => (img instanceof File || img instanceof Blob ? fileToBase64(img) : typeof img === "string" ? img.trim() : img?.url || img?.src || "")))).filter(Boolean);
      }
      ["price", "totalStock", "rating"].forEach((k) => { if (cleaned[k] !== undefined && cleaned[k] !== "") cleaned[k] = Number(cleaned[k]); });
      if (cleaned.noindex !== undefined) cleaned.noindex = cleaned.noindex === true || cleaned.noindex === "true";
      const creatorId = currentUser?._id?.$oid || currentUser?._id || currentUser?.id || currentUser?.userId || "";
      if (!editingItem && !cleaned.createdBy && creatorId) cleaned.createdBy = creatorId;
      if (activeSection === "Leads") setLeadCategory(null);
      return cleaned;
    },
    [activeTabCfg.extraParams, userRole, currentUser, activeSection],
  );

  const handleAdd = React.useCallback(async (payload) => { const r = await activeSlice.add(payload); refreshSectionCounts(); return r; }, [activeSlice, refreshSectionCounts]);
  const handleEdit = React.useCallback(async (id, payload) => activeSlice.edit(id, payload), [activeSlice]);
  const handleDelete = React.useCallback(async (id, permanent = false) => { const r = await activeSlice.remove(id, permanent); refreshSectionCounts(); return r; }, [activeSlice, refreshSectionCounts]);
  const handleBulkDelete = React.useCallback(async (d) => { const r = await activeSlice.bulkRemove(d); refreshSectionCounts(); return r; }, [activeSlice, refreshSectionCounts]);

  const formFields = React.useCallback(
    ({ editingItem }) => {
      if (activeSection === "Products") return activeTab === "reviews" ? getProductReviewFormFields({ products: targetItems, userRole }) : getProductFormFields({ editingProduct: editingItem, categoryOptions, vendorOptions, userRole });
      if (activeSection === "Product Category") return getProductCategoryFormFields({ editingCategory: editingItem, vendorOptions, userRole });
      if (activeSection === "Blogs") return activeTab === "reviews" ? getBlogReviewFormFields({ blogs: targetItems, userRole }) : getBlogFormFields({ editingBlog: editingItem, categoryOptions, vendorOptions, userRole });
      if (activeSection === "Blog Category") return getBlogCategoryFormFields({ editingCategory: editingItem, vendorOptions, userRole });
      if (activeSection === "Leads") {
        const defaultCat = activeTab === "orders" ? "product" : activeTab === "trash" ? "enquiry" : activeTab;
        return getLeadFormFields({ editingLead: editingItem, userRole, productOptions: leadProductOptions, vendorOptions, selectedCategory: leadCategory || editingItem?.category || defaultCat, onCategoryChange: setLeadCategory });
      }
      return getSeoFormFields({ editingSeo: editingItem, vendorOptions, userRole });
    },
    [activeSection, activeTab, categoryOptions, targetItems, leadProductOptions, leadCategory, vendorOptions, userRole],
  );

  const filterFields = React.useMemo(() => {
    const pick = (setter) => (v) => { setter(typeof v === "string" ? v : v?.value || "all"); setPage(1); };
    const fields = [{ type: "select", label: "Status", options: STATUS_OPTIONS, value: statusFilter, onChange: pick(setStatusFilter) }];
    if ((activeSection === "Products" || activeSection === "Blogs") && (activeTab === "all" || activeTab === "trash")) {
      fields.push({ type: "select", label: "Category", options: [{ label: "All Categories", value: "all" }, ...categoryOptions], value: categoryFilter, onChange: pick(setCategoryFilter) });
    }
    if (activeSection === "Products" && (activeTab === "all" || activeTab === "trash")) fields.push({ type: "select", label: "Severity", options: FILTER_OPTIONS.productSeverity, value: severityFilter, onChange: pick(setSeverityFilter) });
    if (activeSection === "Leads" && activeTab !== "orders") fields.push({ type: "select", label: "Severity", options: FILTER_OPTIONS.leadSeverity, value: severityFilter, onChange: pick(setSeverityFilter) });
    if (activeSection === "Seo") {
      fields.push(
        { type: "select", label: "Index Status", options: FILTER_OPTIONS.indexStatus, value: noindexFilter, onChange: pick(setNoindexFilter) },
        { type: "select", label: "Page Type", options: FILTER_OPTIONS.seoType, value: seoTypeFilter, onChange: pick(setSeoTypeFilter) },
      );
    }
    return fields;
  }, [activeSection, activeTab, statusFilter, categoryFilter, categoryOptions, severityFilter, noindexFilter, seoTypeFilter]);

  const hasActiveFilters = Boolean(search || statusFilter !== "all" || categoryFilter !== "all" || severityFilter !== "all" || noindexFilter !== "all" || seoTypeFilter !== "all");

  return (
    <MainLayout
      entityName={activeSidebarCfg.entityName || "Product"}
      itemName={activeSidebarCfg.itemName || "products"}
      pageConfig={pageConfig}
      sidebarTitle={pageConfig.LayoutTitle || "Management"}
      sidebarItems={sidebarItems}
      selectedSidebarItem={activeSidebarCfg.name}
      onSidebarItemClick={handleSidebarClick}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      filterFields={filterFields}
      hasActiveFilters={hasActiveFilters}
      onClearAllFilters={resetFiltersOnly}
      searchQuery={search}
      onSearchChange={handleSearchChange}
      currentPage={page}
      onPageChange={setPage}
      columns={visibleColumns}
      data={rows}
      total={total}
      loading={Boolean(activeSlice.loading)}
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
