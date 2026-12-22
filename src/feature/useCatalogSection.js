import React from "react";
import { bulkUploadProductsApi, exportProductsCsvApi, getProductsApi, getReviewsApi } from "../api/endpoints/productApi";
import { bulkUploadProductCategoriesApi, exportProductCategoriesCsvApi, getProductCategoriesApi } from "../api/endpoints/productCategoryApi";
import { bulkUploadBlogsApi, exportBlogsCsvApi, getBlogsApi } from "../api/endpoints/blogApi";
import { bulkUploadBlogCategoriesApi, exportBlogCategoriesCsvApi, getBlogCategoriesApi } from "../api/endpoints/blogCategoryApi";
import { bulkUploadSeosApi, exportSeosCsvApi, getSeosApi } from "../api/endpoints/seoApi";
import { bulkUploadLeadsApi, exportLeadsCsvApi, getLeadsApi } from "../api/endpoints/leadApi";
import { useProducts, useReviews } from "./productSlice";
import { useProductCategories } from "./productCategorySlice";
import { useBlogs } from "./blogSlice";
import { useBlogCategories } from "./blogCategorySlice";
import { useSeos } from "./seoSlice";
import { useLeads } from "./leadSlice";
import { useUsers } from "./userSlice";
import { BULK_UPLOAD_FORMATS, STATUS_OPTIONS } from "../utils/apiData";
import {
  fileToBase64,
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
  showToast,
  useCurrentUser,
} from "../utils";

const EXPORT_CONFIG = {
  Products: { api: exportProductsCsvApi, filename: "products" },
  "Product Category": { api: exportProductCategoriesCsvApi, filename: "product-categories" },
  Blogs: { api: exportBlogsCsvApi, filename: "blogs" },
  "Blog Category": { api: exportBlogCategoriesCsvApi, filename: "blog-categories" },
  Seo: { api: exportSeosCsvApi, filename: "seo" },
  Leads: { api: exportLeadsCsvApi, filename: "leads" },
};

const BULK_UPLOAD_APIS = {
  Products: bulkUploadProductsApi,
  "Product Category": bulkUploadProductCategoriesApi,
  Blogs: bulkUploadBlogsApi,
  "Blog Category": bulkUploadBlogCategoriesApi,
  Seo: bulkUploadSeosApi,
  Leads: bulkUploadLeadsApi,
};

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

export const useUserLookup = (currentUser, { fetchAll = true } = {}) => {
  const { users: usersList, getUsers } = useUsers();

  React.useEffect(() => {
    if (!fetchAll || usersList.length > 0) return;
    getUsers({ isDeleted: false, limit: 500 }).catch(() => {});
  }, [fetchAll, usersList.length, getUsers]);

  const combinedUsers = React.useMemo(() => {
    const byKey = new Map();
    [...usersList, ...(currentUser ? [currentUser] : [])].forEach((u) => {
      if (!u || typeof u !== "object") return;
      const k = normId(u._id) || normId(u.id) || String(u.email || "").toLowerCase();
      if (k && !byKey.has(k)) byKey.set(k, u);
    });
    return Array.from(byKey.values());
  }, [usersList, currentUser]);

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

export const filterCategoriesByVendorList = (
  categories = [],
  vendorId = "",
  usersMap = {},
  { isPrivilegedAdmin = true, currentUser = null } = {},
) => {
  const cleanVendor = String(vendorId || "").trim();
  const targetUser = isPrivilegedAdmin
    ? (cleanVendor ? usersMap?.[cleanVendor.toLowerCase()] || { _id: cleanVendor, id: cleanVendor } : null)
    : currentUser;
  const matched = targetUser
    ? (categories || []).filter((c) => {
        const explicitVendorRefs = [c.vendorBy, c.VendorBy, c.vendorId, c.vendor, c.vendorByName].filter(Boolean);
        const refs = explicitVendorRefs.length
          ? explicitVendorRefs
          : [c.createdby, c.createdBy, c.creator, c.userId, c.createdByName].filter(Boolean);
        return refs.some((r) => matchesUserIdentity(r, targetUser));
      })
    : categories || [];
  return matched
    .map((c) => ({
      label: c.categoryName || c.name || c.title || "Category",
      value: String(c._id?.$oid || c._id || c.id || ""),
      id: c._id?.$oid || c._id || c.id,
      _id: c._id?.$oid || c._id || c.id,
    }))
    .filter((o) => o.value);
};

export const matchesUserIdentity = (ref, cur) => {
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

export const isOwnerOrAssignedVendor = (item, currentUser) => {
  if (!item || !currentUser) return false;
  const explicitAssignees = [
    item.vendorBy,
    item.VendorBy,
    item.hrBy,
    item.HrBy,
    item.managerBy,
    item.ManagerBy,
    item.accountantBy,
    item.AccountantBy,
    item.vendorId,
    item.vendor,
    item.vendorByName,
  ].filter(Boolean);
  const refs = explicitAssignees.length
    ? explicitAssignees
    : [item.createdby, item.createdBy, item.creator, item.userId, item.author, item.createdByName].filter(Boolean);
  return refs.some((r) => matchesUserIdentity(r, currentUser));
};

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
  const currentUserId = React.useMemo(
    () => String(currentUser?._id?.$oid || currentUser?._id || currentUser?.id || currentUser?.userId || "").trim(),
    [currentUser],
  );

  const productsSlice = useProducts();
  const productCategoriesSlice = useProductCategories();
  const blogsSlice = useBlogs();
  const blogCategoriesSlice = useBlogCategories();
  const seosSlice = useSeos();
  const leadsSlice = useLeads();
  const reviewsSlice = useReviews();
  const { usersMap, vendorOptions } = useUserLookup(currentUser, { fetchAll: isPrivilegedAdmin });

  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [vendorFilter, setVendorFilter] = React.useState("all");
  const [exportingCsv, setExportingCsv] = React.useState(false);
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [severityFilter, setSeverityFilter] = React.useState("all");
  const [noindexFilter, setNoindexFilter] = React.useState("all");
  const [seoTypeFilter, setSeoTypeFilter] = React.useState("all");
  const [allCategories, setAllCategories] = React.useState([]);
  const [categoryOptions, setCategoryOptions] = React.useState([]);
  const [targetItems, setTargetItems] = React.useState([]);
  const [leadCategory, setLeadCategory] = React.useState(null);
  const [selectedVendor, setSelectedVendor] = React.useState(null);
  const [selectedCategoryId, setSelectedCategoryId] = React.useState(null);
  const [tabCounts, setTabCounts] = React.useState({});

  const lastBaseParamsRef = React.useRef({ page: 1, limit: 10, isDeleted: false });
  const lastMutationAtRef = React.useRef(0);
  const prevFiltersRef = React.useRef({ activeSection, activeTab, statusFilter: "all", vendorFilter: "all", categoryFilter: "all", severityFilter: "all", noindexFilter: "all", seoTypeFilter: "all" });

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
    getter({ limit: 100, isDeleted: false, ...(!isPrivilegedAdmin && currentUserId ? { vendorBy: currentUserId } : {}) })
      .then((res) => {
        if (!active) return;
        const list = extractRows(res).rows;
        const scoped = isPrivilegedAdmin ? list : list.filter((c) => isOwnerOrAssignedVendor(c, currentUser));
        setAllCategories(scoped);
        setCategoryOptions(scoped.map((c) => ({ label: c.categoryName || c.name || "Category", value: String(c._id || c.id), id: c._id || c.id, _id: c._id || c.id })));
      })
      .catch(() => { if (active) { setAllCategories([]); setCategoryOptions([]); } });
    return () => { active = false; };
  }, [activeSection, isPrivilegedAdmin, currentUser, currentUserId]);

  React.useEffect(() => {
    if (activeTab !== "reviews" && activeSection !== "Leads") return undefined;
    let active = true;
    (activeSection === "Leads" || activeSection === "Products" ? getProductsApi : getBlogsApi)({
      limit: 100,
      isDeleted: false,
      ...(activeSection === "Leads" ? { isActive: true } : {}),
      ...(!isPrivilegedAdmin && currentUserId ? { vendorBy: currentUserId } : {}),
    })
      .then((res) => {
        if (!active) return;
        const list = extractRows(res).rows;
        const scoped = isPrivilegedAdmin ? list : list.filter((it) => isOwnerOrAssignedVendor(it, currentUser));
        setTargetItems(activeSection === "Leads" ? scoped.filter((it) => it?.isActive === true && it?.isDeleted !== true) : scoped);
      })
      .catch(() => { if (active) setTargetItems([]); });
    return () => { active = false; };
  }, [activeSection, activeTab, isPrivilegedAdmin, currentUser, currentUserId]);

  const leadProductOptions = React.useMemo(
    () =>
      targetItems
        .filter((p) => p?.isActive === true && p?.isDeleted !== true)
        .map((p) => ({ label: p.productName || p.title || p.name || p.id || "Product", value: String(p._id || p.id) })),
    [targetItems],
  );

  const resetFiltersOnly = React.useCallback(() => {
    setStatusFilter("all");
    setVendorFilter("all");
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
    setSelectedVendor(null);
    setSelectedCategoryId(null);
    setAllCategories([]);
    setCategoryOptions([]);
    setTargetItems([]);
  }, [resetFiltersOnly]);

  const handleSearchChange = React.useCallback((val) => {
    setSearch(typeof val === "string" ? val : val?.target?.value ?? "");
    setPage(1);
  }, []);

  const rows = React.useMemo(() => {
    const normalized = (activeSlice.items || []).map((r) => normalizeRow(r, activeSection, activeTab, usersMap));
    if (!isPrivilegedAdmin) return normalized.filter((r) => isOwnerOrAssignedVendor(r, currentUser));
    if (vendorFilter !== "all") {
      const targetVendor = usersMap?.[vendorFilter.toLowerCase()] || { _id: vendorFilter, id: vendorFilter };
      return normalized.filter((r) => isOwnerOrAssignedVendor(r, targetVendor));
    }
    return normalized;
  }, [activeSlice.items, activeSection, activeTab, usersMap, isPrivilegedAdmin, currentUser, vendorFilter]);

  const total = !isPrivilegedAdmin || vendorFilter !== "all" ? rows.length : (activeSlice.total ?? 0);

  const visibleColumns = React.useMemo(() => {
    const cols = Array.isArray(activeTabCfg.columns) ? activeTabCfg.columns : [];
    if (isPrivilegedAdmin) {
      return activeSection === "Leads"
        ? cols.map((c) => (c?.accessor === "actions" ? { ...c, canEdit: true } : c))
        : cols;
    }
    return cols.filter((c) => !["vendorBy", "VendorBy"].includes(c?.accessor) && String(c?.header || "").trim().toLowerCase() !== "vendor");
  }, [activeTabCfg.columns, activeSection, isPrivilegedAdmin]);

  const fetchActiveSlice = activeSlice.fetch;
  const handleFetch = React.useCallback(
    async (params = {}) => {
      lastBaseParamsRef.current = params;
      try {
        const q = { ...params, ...(activeTabCfg.extraParams || {}) };
        if (!isPrivilegedAdmin) {
          q.page = 1;
          q.limit = params.limit || 100;
          if (currentUserId) q.vendorBy = currentUserId;
        } else if (vendorFilter !== "all") {
          q.page = 1;
          q.limit = params.limit || 100;
          q.vendorBy = vendorFilter;
        }
        if (statusFilter !== "all") q.isActive = statusFilter === "Active";
        if (categoryFilter !== "all") q.categoryId = categoryFilter;
        if (severityFilter !== "all") q.severity = severityFilter;
        if (noindexFilter !== "all") q.noindex = noindexFilter === "true";
        if (seoTypeFilter !== "all") q.type = seoTypeFilter;

        const res = await fetchActiveSlice(q);
        const noFilters =
          statusFilter === "all" &&
          vendorFilter === "all" &&
          categoryFilter === "all" &&
          severityFilter === "all" &&
          noindexFilter === "all" &&
          seoTypeFilter === "all" &&
          !search.trim();
        if (noFilters) {
          const count = Number(
            res?.total ??
              (isPrivilegedAdmin
                ? 0
                : Array.isArray(res?.items)
                  ? res.items.filter((r) => isOwnerOrAssignedVendor(r, currentUser)).length
                  : 0),
          );
          setTabCounts((prev) => ({ ...prev, [activeTab]: count }));
          if (onListCount && activeTab === "all" && activeSection !== "Leads") {
            onListCount(activeSection, count);
          }
        }
      } catch {
        // slice captures error state
      }
    },
    [fetchActiveSlice, activeTabCfg.extraParams, isPrivilegedAdmin, currentUser, currentUserId, activeSection, activeTab, statusFilter, vendorFilter, categoryFilter, severityFilter, noindexFilter, seoTypeFilter, search, onListCount],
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
          page: 1,
          limit: 1,
          isDeleted: val === "trash",
          ...(!isPrivilegedAdmin && currentUserId ? { vendorBy: currentUserId } : {}),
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
          next[val] = Number(fetchedTotal ?? (isPrivilegedAdmin ? 0 : fetchedRows.filter((it) => isOwnerOrAssignedVendor(it, currentUser)).length));
        }
      });
      setTabCounts(next);
    });
    return () => { active = false; };
  }, [activeSection, sectionTabs, isPrivilegedAdmin, currentUser, currentUserId]);

  React.useEffect(() => refreshTabCounts(), [refreshTabCounts]);

  React.useEffect(() => {
    const onNotifAction = () => {
      handleFetch(lastBaseParamsRef.current);
      refreshTabCounts();
    };
    const sectionEntityMap = {
      Products: "Product",
      "Product Category": "ProductCategory",
      Blogs: "Blog",
      "Blog Category": "BlogCategory",
      Seo: "SEO",
      Leads: "Lead",
    };
    const onRealtime = (event) => {
      const targetEntity = sectionEntityMap[activeSection];
      const incoming = event?.detail?.entityType;
      if (!targetEntity || (incoming !== targetEntity && incoming !== "Review")) return;
      if (Date.now() - lastMutationAtRef.current < 2500) return;
      handleFetch(lastBaseParamsRef.current);
      refreshTabCounts();
    };
    window.addEventListener("notification-action-completed", onNotifAction);
    window.addEventListener("realtime-entity-updated", onRealtime);
    return () => {
      window.removeEventListener("notification-action-completed", onNotifAction);
      window.removeEventListener("realtime-entity-updated", onRealtime);
    };
  }, [activeSection, handleFetch, refreshTabCounts]);

  React.useEffect(() => {
    const prev = prevFiltersRef.current;
    const sameCtx = prev.activeSection === activeSection && prev.activeTab === activeTab;
    const changed = prev.statusFilter !== statusFilter || prev.vendorFilter !== vendorFilter || prev.categoryFilter !== categoryFilter || prev.severityFilter !== severityFilter || prev.noindexFilter !== noindexFilter || prev.seoTypeFilter !== seoTypeFilter;
    prevFiltersRef.current = { activeSection, activeTab, statusFilter, vendorFilter, categoryFilter, severityFilter, noindexFilter, seoTypeFilter };
    if (sameCtx && changed) handleFetch(lastBaseParamsRef.current);
  }, [activeSection, activeTab, statusFilter, vendorFilter, categoryFilter, severityFilter, noindexFilter, seoTypeFilter, handleFetch]);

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
      const isFileOrBlob = (v) => (typeof File !== "undefined" && v instanceof File) || (typeof Blob !== "undefined" && v instanceof Blob);
      await Promise.all([
        isFileOrBlob(cleaned.image)
          ? fileToBase64(cleaned.image).then((res) => { cleaned.image = res; })
          : Promise.resolve(),
        Array.isArray(cleaned.images)
          ? Promise.all(
              cleaned.images.map((img) => (isFileOrBlob(img) ? fileToBase64(img) : typeof img === "string" ? img.trim() : img?.url || img?.src || "")),
            ).then((res) => { cleaned.images = res.filter(Boolean); })
          : Promise.resolve(),
      ]);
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

  const handleAdd = React.useCallback(async (payload) => {
    lastMutationAtRef.current = Date.now();
    const r = await activeSlice.add(payload);
    setTabCounts((prev) => ({ ...prev, [activeTab]: (prev[activeTab] ?? total) + 1 }));
    if (onListCount && activeTab === "all" && activeSection !== "Leads") {
      onListCount(activeSection, (tabCounts.all ?? total) + 1);
    }
    onMutationSuccess?.(activeSection);
    return r;
  }, [activeSlice, activeTab, activeSection, total, tabCounts.all, onListCount, onMutationSuccess]);
  const handleEdit = React.useCallback(async (id, payload) => {
    lastMutationAtRef.current = Date.now();
    const r = await activeSlice.edit(id, payload);
    onMutationSuccess?.(activeSection);
    return r;
  }, [activeSlice, activeSection, onMutationSuccess]);
  const handleDelete = React.useCallback(async (id, permanent = false) => {
    lastMutationAtRef.current = Date.now();
    const r = await activeSlice.remove(id, permanent);
    setTabCounts((prev) => ({ ...prev, [activeTab]: Math.max(0, (prev[activeTab] ?? total) - 1) }));
    refreshTabCounts();
    onMutationSuccess?.(activeSection);
    return r;
  }, [activeSlice, activeTab, activeSection, total, refreshTabCounts, onMutationSuccess]);
  const handleBulkDelete = React.useCallback(async (d) => {
    lastMutationAtRef.current = Date.now();
    const r = await activeSlice.bulkRemove(d);
    const removed = Array.isArray(d?.ids) ? d.ids.length : 1;
    setTabCounts((prev) => ({ ...prev, [activeTab]: Math.max(0, (prev[activeTab] ?? total) - removed) }));
    refreshTabCounts();
    onMutationSuccess?.(activeSection);
    return r;
  }, [activeSlice, activeTab, activeSection, total, refreshTabCounts, onMutationSuccess]);

  const handleBulkUpload = React.useCallback(async (fileOrCsv, vendorBy = "") => {
    lastMutationAtRef.current = Date.now();
    const apiFn = BULK_UPLOAD_APIS[activeSection];
    if (!apiFn || !isPrivilegedAdmin) return null;
    const cleanVendor = String(vendorBy || "").trim();
    const payload = typeof File !== "undefined" && (fileOrCsv instanceof File || (typeof Blob !== "undefined" && fileOrCsv instanceof Blob))
      ? (() => {
          const fd = new FormData();
          fd.append("file", fileOrCsv);
          if (cleanVendor) fd.append("vendorBy", cleanVendor);
          return fd;
        })()
      : { csv: String(fileOrCsv || ""), ...(cleanVendor ? { vendorBy: cleanVendor } : {}) };
    const res = await apiFn(payload);
    const summary = res?.data || res || {};
    const created = Number(summary.createdCount ?? 0);
    const failed = Number(summary.failedCount ?? 0);
    if (failed > 0 && summary.errors?.[0]?.message) {
      showToast(`${created} ${activeSection} uploaded, ${failed} failed (${summary.errors[0].message})`, created > 0 ? "warning" : "error");
    } else {
      showToast(`${created} ${activeSection} uploaded successfully`, "success");
    }
    await handleFetch(lastBaseParamsRef.current);
    refreshTabCounts();
    onMutationSuccess?.(activeSection);
    return res;
  }, [activeSection, isPrivilegedAdmin, handleFetch, refreshTabCounts, onMutationSuccess]);

  const handleExportCsv = React.useCallback(async () => {
    const cfg = EXPORT_CONFIG[activeSection];
    if (!cfg || !isPrivilegedAdmin || exportingCsv || rows.length === 0) return;
    setExportingCsv(true);
    try {
      const q = {
        isDeleted: activeTab === "trash",
        ...(activeTabCfg.extraParams || {}),
        ...(statusFilter !== "all" ? { isActive: statusFilter === "Active" } : {}),
        ...(vendorFilter !== "all" ? { vendorBy: vendorFilter } : {}),
        ...(categoryFilter !== "all" ? { categoryId: categoryFilter } : {}),
        ...(severityFilter !== "all" ? { severity: severityFilter } : {}),
        ...(seoTypeFilter !== "all" ? { type: seoTypeFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      };
      const payload = await cfg.api(q);
      if (!payload) return;
      const blob = payload instanceof Blob ? payload : new Blob([String(payload)], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${cfg.filename}${activeTab === "trash" ? "-trash" : ""}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast(`${activeSection} CSV exported successfully`, "success");
    } catch (err) {
      showToast(err?.message || `Failed to export ${activeSection} CSV`, "error");
    } finally {
      setExportingCsv(false);
    }
  }, [activeSection, isPrivilegedAdmin, exportingCsv, rows.length, activeTab, activeTabCfg.extraParams, statusFilter, vendorFilter, categoryFilter, severityFilter, seoTypeFilter, search]);

  const filterCategoriesByVendor = React.useCallback(
    (vendorId) => filterCategoriesByVendorList(allCategories, vendorId, usersMap, { isPrivilegedAdmin, currentUser }),
    [allCategories, isPrivilegedAdmin, usersMap, currentUser],
  );

  const handleVendorChange = React.useCallback(
    (nextVendor) => {
      const clean = String(nextVendor || "").trim();
      setSelectedVendor(clean);
      const nextOpts = filterCategoriesByVendor(clean);
      setSelectedCategoryId(nextOpts[0]?.value || "");
    },
    [filterCategoriesByVendor],
  );

  const formFields = React.useCallback(
    ({ editingItem }) => {
      const itemVendor = editingItem?.vendorBy?._id?.$oid || editingItem?.vendorBy?._id || editingItem?.vendorBy?.id || (typeof editingItem?.vendorBy === "string" ? editingItem.vendorBy : "") || "";
      const activeVendor = selectedVendor !== null ? selectedVendor : itemVendor;
      const scopedCategories = filterCategoriesByVendor(activeVendor);
      if (activeSection === "Products") {
        return activeTab === "reviews"
          ? getProductReviewFormFields({ products: targetItems, userRole })
          : getProductFormFields({
              editingProduct: editingItem,
              categoryOptions: scopedCategories,
              vendorOptions,
              selectedVendor,
              onVendorChange: handleVendorChange,
              selectedCategoryId,
              onCategoryChange: setSelectedCategoryId,
              userRole,
            });
      }
      if (activeSection === "Product Category") return getProductCategoryFormFields({ editingCategory: editingItem, vendorOptions, userRole });
      if (activeSection === "Blogs") {
        return activeTab === "reviews"
          ? getBlogReviewFormFields({ blogs: targetItems, userRole })
          : getBlogFormFields({
              editingBlog: editingItem,
              categoryOptions: scopedCategories,
              vendorOptions,
              selectedVendor,
              onVendorChange: handleVendorChange,
              selectedCategoryId,
              onCategoryChange: setSelectedCategoryId,
              userRole,
            });
      }
      if (activeSection === "Blog Category") return getBlogCategoryFormFields({ editingCategory: editingItem, vendorOptions, userRole });
      if (activeSection === "Leads") {
        const defaultCat = activeTab === "orders" ? "product" : activeTab === "trash" ? "enquiry" : activeTab;
        return getLeadFormFields({ editingLead: editingItem, userRole, productOptions: leadProductOptions, vendorOptions, selectedCategory: leadCategory || editingItem?.category || defaultCat, onCategoryChange: setLeadCategory });
      }
      return getSeoFormFields({ editingSeo: editingItem, vendorOptions, userRole });
    },
    [activeSection, activeTab, filterCategoriesByVendor, selectedVendor, handleVendorChange, selectedCategoryId, targetItems, leadProductOptions, leadCategory, vendorOptions, userRole],
  );

  const filterFields = React.useMemo(() => {
    const pick = (setter) => (v) => { setter(typeof v === "string" ? v : v?.value || "all"); setPage(1); };
    const fields = [{ type: "select", label: "Status", options: STATUS_OPTIONS, value: statusFilter, onChange: pick(setStatusFilter) }];
    if (isPrivilegedAdmin) {
      fields.push({ type: "select", label: "Vendor", options: [{ label: "All Vendors", value: "all" }, ...vendorOptions], value: vendorFilter, onChange: pick(setVendorFilter) });
    }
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
  }, [isPrivilegedAdmin, vendorOptions, vendorFilter, activeSection, activeTab, statusFilter, categoryFilter, categoryOptions, severityFilter, noindexFilter, seoTypeFilter]);

  const hasActiveFilters = Boolean(search || statusFilter !== "all" || vendorFilter !== "all" || categoryFilter !== "all" || severityFilter !== "all" || noindexFilter !== "all" || seoTypeFilter !== "all");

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
    handleBulkUpload,
    bulkVendorOptions: isPrivilegedAdmin ? [{ label: "Default (Use CSV / Unassigned)", value: "" }, ...vendorOptions] : [],
    bulkUploadFormat: BULK_UPLOAD_FORMATS[activeSection] || null,
    handleExportCsv,
    exportingCsv,
    handleSearchChange,
    resetFiltersOnly,
    resetSectionContext,
    setLeadCategory,
    setSelectedVendor,
    setSelectedCategoryId,
  };
};
