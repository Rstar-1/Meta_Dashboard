import React from "react";
import { getProductsApi, getReviewsApi } from "../api/endpoints/productApi";
import { getProductCategoriesApi } from "../api/endpoints/productCategoryApi";
import { getBlogsApi } from "../api/endpoints/blogApi";
import { getBlogCategoriesApi } from "../api/endpoints/blogCategoryApi";
import { getSeosApi } from "../api/endpoints/seoApi";
import { getLeadsApi } from "../api/endpoints/leadApi";
import { useProducts, useReviews } from "./productSlice";
import { useProductCategories } from "./productCategorySlice";
import { useBlogs } from "./blogSlice";
import { useBlogCategories } from "./blogCategorySlice";
import { useSeos } from "./seoSlice";
import { useLeads } from "./leadSlice";
import { useUsers } from "./userSlice";
import { getUsersApi } from "../api/endpoints/userApi";
import { STATUS_OPTIONS } from "../utils/apiData";
import { fileToBase64, useCurrentUser } from "../utils";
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
} from "../components/forms/sections/CrudForm";

export const COUNT_APIS = {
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

export const extractRows = (res) => {
  if (!res) return { rows: [], total: 0 };
  const top = res?.status && res?.headers && res?.data !== undefined ? res.data : res;
  const payload = top?.data !== undefined && !Array.isArray(top) ? top.data : top;
  if (Array.isArray(payload)) return { rows: payload, total: Number(top?.total ?? top?.pagination?.total ?? payload.length) };
  if (!payload || typeof payload !== "object") return { rows: [], total: 0 };
  const key = LIST_KEYS.find((k) => Array.isArray(payload[k])) || Object.keys(payload).find((k) => Array.isArray(payload[k]));
  const rows = key ? payload[key] : [];
  return { rows, total: Number(payload.total ?? payload.pagination?.total ?? top?.total ?? top?.pagination?.total ?? rows.length) };
};

const normId = (val) => String(val?._id?.$oid || val?._id || val?.id || val?.userId || val?.value || val?.$oid || val || "").trim().toLowerCase();

const resolveUserRef = (val, usersMap, fallbackName = "") => {
  const id = normId(val);
  const mapped = id && usersMap?.[id];
  if (val && typeof val === "object" && (val.fullname || val.name || val.email || val.mobile)) {
    return {
      ...(mapped || {}),
      ...val,
      fullname: val.fullname || val.name || mapped?.fullname || "User",
      avatar: val.avatar || val.image || mapped?.avatar || "",
      mobile: val.mobile || val.phone || val.email || mapped?.mobile || "",
    };
  }
  return mapped || (fallbackName ? { fullname: fallbackName, mobile: "", avatar: "" } : null);
};

export { resolveUserRef };

export const applyAuditFields = (payload = {}, currentUser, isEditing = false, assignKey = "vendorBy", assignAlias = "VendorBy") => {
  const cleaned = { ...payload };
  const creatorId = currentUser?._id?.$oid || currentUser?._id || currentUser?.id || currentUser?.userId || "";
  if (!isEditing && !cleaned.createdBy && creatorId) cleaned.createdBy = creatorId;
  const rawAssign = cleaned[assignKey] ?? cleaned[assignAlias];
  const aId = rawAssign && typeof rawAssign === "object"
    ? String(rawAssign._id?.$oid || rawAssign._id || rawAssign.id || rawAssign.value || "").trim()
    : String(rawAssign || "").trim();
  if (aId && aId !== "[object Object]") {
    cleaned[assignKey] = aId;
  } else if (isEditing) {
    cleaned[assignKey] = null;
    delete cleaned[assignAlias];
  } else {
    delete cleaned[assignKey];
    delete cleaned[assignAlias];
  }
  return cleaned;
};

const buildRoleUserOptions = (users, matchFn, fallbackLabel) =>
  users
    .filter((u) => matchFn(String(u?.roleId?.rolename || u?.rolename || u?.role || "").toLowerCase()))
    .map((u) => ({
      label: `${u.fullname || u.name || fallbackLabel}${u.mobile ? ` (${u.mobile})` : ""}`,
      value: String(u?._id?.$oid || u?._id || u?.id || "").trim(),
    }))
    .filter((o) => Boolean(o.value));

export const useUserLookup = (currentUser) => {
  const { users: usersList, getUsers } = useUsers();
  const [allUsers, setAllUsers] = React.useState([]);

  React.useEffect(() => {
    let active = true;
    getUsers({ isDeleted: false, limit: 500 }).catch(() => {});
    getUsersApi({ isDeleted: false, limit: 500 })
      .then((res) => {
        if (!active) return;
        const { rows: fetchedUsers } = extractRows(res);
        if (fetchedUsers.length) setAllUsers(fetchedUsers);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [getUsers]);

  const combinedUsers = React.useMemo(() => {
    const byKey = new Map();
    [...allUsers, ...usersList, ...(currentUser ? [currentUser] : [])].forEach((u) => {
      if (!u || typeof u !== "object") return;
      const k = normId(u._id) || normId(u.id) || String(u.email || "").toLowerCase();
      if (k && !byKey.has(k)) byKey.set(k, u);
    });
    return Array.from(byKey.values());
  }, [allUsers, usersList, currentUser]);

  const usersMap = React.useMemo(() => {
    const map = {};
    combinedUsers.forEach((u) => {
      const entry = { ...u, fullname: u.fullname || u.name || "User", avatar: u.avatar || u.image || "", mobile: u.mobile || u.phone || u.email || "" };
      [u?._id?.$oid, u?._id, u?.id, u?.userId, u?.email].filter(Boolean).forEach((rawKey) => {
        const key = String(rawKey).trim();
        if (key) {
          map[key] = entry;
          map[key.toLowerCase()] = entry;
        }
      });
    });
    return map;
  }, [combinedUsers]);

  const vendorOptions = React.useMemo(
    () => buildRoleUserOptions(combinedUsers, (r) => r.includes("vendor"), "Vendor"),
    [combinedUsers],
  );

  const hrOptions = React.useMemo(
    () => buildRoleUserOptions(combinedUsers, (r) => /\bhr\b/.test(r), "HR"),
    [combinedUsers],
  );

  return { combinedUsers, usersMap, vendorOptions, hrOptions };
};

const matchesUserIdentity = (ref, cur) => {
  if (!ref || !cur) return false;
  const curIds = [normId(cur._id), normId(cur.id), normId(cur.userId)].filter(Boolean);
  const curEmail = String(cur.email || "").trim().toLowerCase();
  const curMobile = String(cur.mobile || cur.phone || "").trim().toLowerCase();
  const curName = String(cur.fullname || cur.name || "").trim().toLowerCase();
  if (typeof ref === "string") {
    const low = ref.trim().toLowerCase();
    return Boolean((low && curIds.includes(low)) || (curEmail && low === curEmail) || (curMobile && low === curMobile) || (curName && low === curName));
  }
  if (typeof ref !== "object") return false;
  const refIds = [normId(ref._id), normId(ref.id), normId(ref.userId)].filter(Boolean);
  const refEmail = String(ref.email || "").trim().toLowerCase();
  const refMobile = String(ref.mobile || ref.phone || "").trim().toLowerCase();
  const refName = String(ref.fullname || ref.name || "").trim().toLowerCase();
  if (curIds.length && refIds.some((id) => curIds.includes(id))) return true;
  if (curEmail && refEmail) return curEmail === refEmail;
  if (curMobile && refMobile) return curMobile === refMobile;
  return Boolean(curName && refName && curName === refName);
};

export const isOwnerOrAssignedVendor = (item, currentUser) =>
  Boolean(
    item &&
      currentUser &&
      [
        item.vendorBy,
        item.VendorBy,
        item.hrBy,
        item.HrBy,
        item.vendorId,
        item.vendor,
        item.vendorByName,
        item.createdby,
        item.createdBy,
        item.creator,
        item.userId,
        item.author,
        item.createdByName,
      ].some((r) => matchesUserIdentity(r, currentUser)),
  );

const normalizeRow = (row, sectionKey, activeTab, usersMap = {}) => {
  if (!row || typeof row !== "object") return row;
  const createdby = resolveUserRef(row.createdby || row.createdBy || row.creator || row.userId, usersMap, row.createdByName || "") || row.createdby || row.createdBy || null;
  const vendorBy = resolveUserRef(row.vendorBy || row.VendorBy || row.vendorId || row.vendor, usersMap, row.vendorByName || row.VendorByName || "") || row.vendorBy || row.VendorBy || null;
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

export const useCatalogSection = ({ activeSection, activeTab, activeTabCfg = {}, sectionTabs = [], onMutationSuccess, onListCount }) => {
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
  const { usersMap, vendorOptions } = useUserLookup(currentUser);

  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [severityFilter, setSeverityFilter] = React.useState("all");
  const [noindexFilter, setNoindexFilter] = React.useState("all");
  const [seoTypeFilter, setSeoTypeFilter] = React.useState("all");
  const [categoryOptions, setCategoryOptions] = React.useState([]);
  const [targetItems, setTargetItems] = React.useState([]);
  const [leadCategory, setLeadCategory] = React.useState(null);
  const [tabCounts, setTabCounts] = React.useState({});

  const lastBaseParamsRef = React.useRef({ page: 1, limit: 10, isDeleted: false });
  const prevFiltersRef = React.useRef({ activeSection, activeTab, statusFilter: "all", categoryFilter: "all", severityFilter: "all", noindexFilter: "all", seoTypeFilter: "all" });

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

  const resetSectionContext = React.useCallback(() => {
    resetFiltersOnly();
    setLeadCategory(null);
    setCategoryOptions([]);
    setTargetItems([]);
  }, [resetFiltersOnly]);

  const handleSearchChange = React.useCallback((val) => {
    setSearch(typeof val === "string" ? val : val?.target?.value ?? "");
    setPage(1);
  }, []);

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
        const noFilters =
          statusFilter === "all" &&
          categoryFilter === "all" &&
          severityFilter === "all" &&
          noindexFilter === "all" &&
          seoTypeFilter === "all" &&
          !search.trim();
        if (noFilters) {
          const count = isPrivilegedAdmin
            ? Number(res?.total ?? 0)
            : Array.isArray(res?.items)
              ? res.items.filter((r) => isOwnerOrAssignedVendor(r, currentUser)).length
              : 0;
          setTabCounts((prev) => ({ ...prev, [activeTab]: count }));
          if (onListCount && activeTab === "all" && activeSection !== "Leads") {
            onListCount(activeSection, count);
          }
        }
      } catch {
        // slice captures error state
      }
    },
    [activeSlice, activeTabCfg.extraParams, isPrivilegedAdmin, currentUser, activeSection, activeTab, statusFilter, categoryFilter, severityFilter, noindexFilter, seoTypeFilter, search, onListCount],
  );

  const refreshTabCounts = React.useCallback(() => {
    const baseApi = COUNT_APIS[activeSection];
    if (!baseApi || !Array.isArray(sectionTabs) || !sectionTabs.length) return;
    let active = true;
    Promise.allSettled(
      sectionTabs.map((t) => {
        const val = String(t.value || t.name || "all").toLowerCase();
        const apiFn = val === "reviews" ? getReviewsApi : baseApi;
        return apiFn({
          limit: isPrivilegedAdmin ? 100 : 500,
          isDeleted: val === "trash",
          ...(t.extraParams || {}),
        }).then((res) => ({ val, res }));
      }),
    ).then((results) => {
      if (!active) return;
      const next = {};
      results.forEach((r) => {
        if (r.status === "fulfilled") {
          const { val, res } = r.value;
          const { rows: fetchedRows, total: fetchedTotal } = extractRows(res);
          next[val] = isPrivilegedAdmin ? fetchedTotal : fetchedRows.filter((it) => isOwnerOrAssignedVendor(it, currentUser)).length;
        }
      });
      setTabCounts(next);
    });
    return () => { active = false; };
  }, [activeSection, sectionTabs, isPrivilegedAdmin, currentUser]);

  React.useEffect(() => refreshTabCounts(), [refreshTabCounts]);

  React.useEffect(() => {
    const onNotifAction = () => {
      handleFetch(lastBaseParamsRef.current);
      refreshTabCounts();
    };
    window.addEventListener("notification-action-completed", onNotifAction);
    return () => window.removeEventListener("notification-action-completed", onNotifAction);
  }, [handleFetch, refreshTabCounts]);

  React.useEffect(() => {
    const prev = prevFiltersRef.current;
    const sameCtx = prev.activeSection === activeSection && prev.activeTab === activeTab;
    const changed = prev.statusFilter !== statusFilter || prev.categoryFilter !== categoryFilter || prev.severityFilter !== severityFilter || prev.noindexFilter !== noindexFilter || prev.seoTypeFilter !== seoTypeFilter;
    prevFiltersRef.current = { activeSection, activeTab, statusFilter, categoryFilter, severityFilter, noindexFilter, seoTypeFilter };
    if (sameCtx && changed) handleFetch(lastBaseParamsRef.current);
  }, [activeSection, activeTab, statusFilter, categoryFilter, severityFilter, noindexFilter, seoTypeFilter, handleFetch]);

  const transformPayload = React.useCallback(
    async (_formData, { editingItem, basePayload }) => {
      const entity = activeTab === "reviews" ? "reviews" : activeSection;
      const cleaned = sanitizeCrudFormData(
        { ...(activeTabCfg.extraParams || {}), ...basePayload },
        { userRole, isEditing: Boolean(editingItem), entity },
      );
      if (editingItem && cleaned.isActive === undefined && editingItem.isActive !== undefined) {
        cleaned.isActive = Boolean(editingItem.isActive);
      }
      if (Array.isArray(cleaned.images)) {
        cleaned.images = (await Promise.all(cleaned.images.map((img) => (img instanceof File || img instanceof Blob ? fileToBase64(img) : typeof img === "string" ? img.trim() : img?.url || img?.src || "")))).filter(Boolean);
      }
      if (["price", "totalStock", "rating"].some((k) => cleaned[k] !== undefined)) {
        ["price", "totalStock", "rating"].forEach((k) => { if (cleaned[k] !== undefined && cleaned[k] !== "") cleaned[k] = Number(cleaned[k]); });
      }
      if (cleaned.noindex !== undefined) cleaned.noindex = cleaned.noindex === true || cleaned.noindex === "true";
      const audited = applyAuditFields(cleaned, currentUser, Boolean(editingItem));
      if (activeSection === "Leads") setLeadCategory(null);
      return audited;
    },
    [activeTab, activeTabCfg.extraParams, userRole, currentUser, activeSection],
  );

  const handleAdd = React.useCallback(async (payload) => { const r = await activeSlice.add(payload); refreshTabCounts(); onMutationSuccess?.(); return r; }, [activeSlice, refreshTabCounts, onMutationSuccess]);
  const handleEdit = React.useCallback(async (id, payload) => { const r = await activeSlice.edit(id, payload); refreshTabCounts(); onMutationSuccess?.(); return r; }, [activeSlice, refreshTabCounts, onMutationSuccess]);
  const handleDelete = React.useCallback(async (id, permanent = false) => { const r = await activeSlice.remove(id, permanent); refreshTabCounts(); onMutationSuccess?.(); return r; }, [activeSlice, refreshTabCounts, onMutationSuccess]);
  const handleBulkDelete = React.useCallback(async (d) => { const r = await activeSlice.bulkRemove(d); refreshTabCounts(); onMutationSuccess?.(); return r; }, [activeSlice, refreshTabCounts, onMutationSuccess]);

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

  const tabsWithCounts = React.useMemo(
    () =>
      (Array.isArray(sectionTabs) ? sectionTabs : []).map((t) => {
        const val = String(t.value || t.name || "all").toLowerCase();
        return { ...t, value: val, count: tabCounts[val] ?? t.count ?? 0 };
      }),
    [sectionTabs, tabCounts],
  );

  return {
    currentUser,
    isPrivilegedAdmin,
    page,
    setPage,
    search,
    rows,
    total,
    tabsWithCounts,
    loading: Boolean(activeSlice.loading),
    visibleColumns,
    filterFields,
    hasActiveFilters,
    formFields,
    transformPayload,
    handleFetch,
    handleAdd,
    handleEdit,
    handleDelete,
    handleBulkDelete,
    handleSearchChange,
    resetFiltersOnly,
    resetSectionContext,
    setLeadCategory,
  };
};
