import React from "react";
import Modal from "../../common/Modal";
import Badge from "../../common/Badge";
import Button from "../../common/Button";
import Fields from "../Fields";
import FormBuilder from "../FormBuilder";
import { getUsersApi } from "../../../api/endpoints/userApi";
import { useRoles } from "../../../feature/roleSlice";
import { useUsers } from "../../../feature/userSlice";
import { useLocations } from "../../../feature/locationSlice";
import { getLocationsApi } from "../../../api/endpoints/locationApi";
import { useSchedules } from "../../../feature/schedulerSlice";
import { getSchedulesApi } from "../../../api/endpoints/schedulerApi";
import { getProductCategoriesApi } from "../../../api/endpoints/productCategoryApi";
import { getBlogCategoriesApi } from "../../../api/endpoints/blogCategoryApi";
import { getProductsApi } from "../../../api/endpoints/productApi";
import { bulkUploadEmployeesApi, exportEmployeesCsvApi, getCompaniesApi, getEmployeesApi, sendCandidateOfferApi } from "../../../api/endpoints/hrApi";
import { useCompanies, useEmployees } from "../../../feature/hrSlice";
import { useCmsPages } from "../../../feature/cmsSlice";
import { getCmsTableColumns } from "../../../utils/tableColumns";
import { BULK_UPLOAD_FORMATS } from "../../../utils/apiData";
import {
  applyAuditFields,
  COUNT_APIS,
  extractRows,
  filterCategoriesByVendorList,
  isOwnerOrAssignedVendor,
  matchesUserIdentity,
  resolveUserRef,
  useUserLookup,
  useCatalogSection,
} from "../../../feature/useCatalogSection";
import {
  DEFAULT_PAGE,
  RECRUITMENT_STAGES,
  ROLE_CONFIGS,
  fileToBase64,
  getCandidateFormFields,
  getCompanyFormFields,
  getDefaultRoleAccess,
  getHrOfferColumns,
  getHrRecruitmentColumns,
  getPermissionsForPages,
  getRoleFormFields,
  getLocationFormFields,
  getBlogCategoryFormFields,
  getBlogFormFields,
  getLeadFormFields,
  getProductCategoryFormFields,
  getProductFormFields,
  getSeoFormFields,
  getUserFormFields,
  hrCandidateTrashColumns,
  hrCompanyTrashColumns,
  isAdminOrDevAdmin,
  resolveImageVal,
  resolveRoleAccessConfig,
  sanitizeCrudFormData,
  setCachedRoles,
  showToast,
  useCurrentUser,
} from "../../../utils";

const low = (v) => String(v || "").toLowerCase();
const formatRoleLabel = (name) => (low(name) === "hr" ? "HR" : String(name || "").replace(/^./, (c) => c.toUpperCase()));
const toArr = (v) => (Array.isArray(v) ? v : [v].filter(Boolean));
const getId = (r) => r?._id?.$oid || r?._id || r?.id;
const toggleFullAccess = (arr) =>
  arr.length > 1 && arr.includes("Full_Access")
    ? (arr[0] === "Full_Access" ? arr.filter((p) => p !== "Full_Access") : ["Full_Access"])
    : arr;

const EMPTY_DRAFT = { roleName: undefined, pages: undefined, perms: undefined, touched: false };
const SECTION_MAP = {
  product: "Products",
  blog: "Blogs",
  "product-category": "Product Category",
  "blog-category": "Blog Category",
  leads: "Leads",
  seo: "Seo",
};
const TAB_MAP = { review: "reviews" };
const LEAD_TAB_PARAMS = { enquiry: { category: "enquiry" }, orders: { category: "product" }, manual: { category: "manual" } };
const SCHEDULE_ROLES = ["Vendor", "Manager", "HR", "Accountant"];
const SCHEDULE_CATEGORIES = {
  Vendor: ["Products", "Products Category", "Blog", "Blog Category", "Seo", "Leads"],
  Manager: ["Facebook", "Instagram", "Youtube", "Whatsapp", "Gmail", "SMS"],
  HR: ["Location", "Company", "Employees"],
  Accountant: ["Accounts", "Invoice", "Profit & Loss"],
};
const SCHEDULE_ENTITY_MAP = {
  Products: "Products",
  "Products Category": "Product Category",
  Blog: "Blogs",
  "Blog Category": "Blog Category",
  Seo: "Seo",
  Leads: "Leads",
};
const dateKey = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value).slice(0, 10)
    : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const timeKey = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value).slice(11, 16) : `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useRoleCrud = (roleConfigs = ROLE_CONFIGS) => {
  const { roles, loading, getRoles, addRole, editRole, removeRole, bulkRemoveRoles } = useRoles();
  const [draft, setDraft] = React.useState(EMPTY_DRAFT);
  const editingRef = React.useRef(null);
  const lastMutationAtRef = React.useRef(0);

  const loadRoles = React.useCallback(() => {
    getRoles({ isDeleted: false, limit: 100 })
      .then((res) => { if (res?.roles) setCachedRoles(res.roles); })
      .catch(() => {});
  }, [getRoles]);

  React.useEffect(() => { loadRoles(); }, [loadRoles]);

  React.useEffect(() => {
    const onRealtime = (event) => {
      if (event?.detail?.entityType !== "Role") return;
      if (Date.now() - lastMutationAtRef.current < 2500) return;
      loadRoles();
    };
    window.addEventListener("realtime-entity-updated", onRealtime);
    return () => window.removeEventListener("realtime-entity-updated", onRealtime);
  }, [loadRoles]);

  const onFormChange = React.useCallback((name, value) => {
    if (name === "__reset__") return setDraft(EMPTY_DRAFT);
    const baseRole = editingRef.current?.rolename || editingRef.current?.name || "";
    if (name === "rolename") {
      const nextRole = String(value || "");
      const cfg = resolveRoleAccessConfig(nextRole, roleConfigs);
      const defaults = getDefaultRoleAccess(nextRole, roleConfigs);
      setDraft((prev) => {
        const filtered = prev.touched ? (prev.pages || []).filter((p) => cfg[p]) : [];
        const nextPages = filtered.length ? filtered : defaults.pages;
        return { roleName: nextRole, pages: nextPages, perms: getPermissionsForPages(nextPages, nextRole, roleConfigs), touched: prev.touched };
      });
    } else if (name === "pages") {
      const nextPages = toggleFullAccess(toArr(value));
      setDraft((prev) => ({ ...prev, pages: nextPages, perms: getPermissionsForPages(nextPages, prev.roleName ?? baseRole, roleConfigs), touched: true }));
    } else if (name === "permissions") {
      setDraft((prev) => ({ ...prev, perms: toArr(value), touched: true }));
    }
  }, [roleConfigs]);

  const formFields = React.useCallback(({ editingItem }) => {
    editingRef.current = editingItem || null;
    return getRoleFormFields({ editingRole: editingItem, roleName: draft.roleName, selectedPages: draft.pages, selectedPermissions: draft.perms, roleConfigs });
  }, [draft, roleConfigs]);

  const onSubmitForm = React.useCallback(async (fd, editingItem) => {
    const rolename = (fd.rolename || "").trim();
    const pages = toArr(fd.pages);
    const resolvedPages = pages.length ? pages : getDefaultRoleAccess(rolename, roleConfigs).pages;
    const perms = toArr(fd.permissions);
    const payload = {
      rolename,
      pages: resolvedPages,
      permissions: perms.length ? perms : getPermissionsForPages(resolvedPages, rolename, roleConfigs),
      isActive: fd.isActive !== undefined ? Boolean(fd.isActive) : true,
    };
    const id = getId(editingItem);
    try {
      lastMutationAtRef.current = Date.now();
      await (id ? editRole(id, payload) : addRole(payload));
      showToast(`Role ${id ? "updated" : "created"} successfully!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to save role", "error");
    }
  }, [addRole, editRole, roleConfigs]);

  const onDelete = React.useCallback(async (row) => {
    const id = getId(row);
    if (!id) return;
    try {
      lastMutationAtRef.current = Date.now();
      await removeRole(id, Boolean(row?.isDeleted));
      showToast(`Role "${row.rolename || row.name}" deleted!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete role", "error");
    }
  }, [removeRole]);

  const onBulkDelete = React.useCallback(async (ids, isTrash) => {
    try {
      lastMutationAtRef.current = Date.now();
      await bulkRemoveRoles({ ids, permanent: Boolean(isTrash) });
      showToast(`${ids.length} role(s) deleted!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete roles", "error");
    }
  }, [bulkRemoveRoles]);

  return { data: roles, loading, formFields, onFormChange, onSubmitForm, onDelete, onBulkDelete };
};

const VENDOR_USER_ROLES = new Set(["vendor", "customer"]);

// eslint-disable-next-line react-refresh/only-export-components
export const useUserCrud = () => {
  const { user: currentUser, role: currentRole } = useCurrentUser();
  const isAdmin = isAdminOrDevAdmin(currentUser || currentRole);
  const isVendorUser = !isAdmin && low(currentRole).includes("vendor");
  const { users, loading, getUsers, addUser, editUser, removeUser, bulkRemoveUsers } = useUsers();
  const { roles, getRoles } = useRoles();
  const [selectedRole, setSelectedRole] = React.useState(isVendorUser ? "vendor" : "all");
  const [activeTab, setActiveTab] = React.useState("all-users");
  const [cachedActiveUsers, setCachedActiveUsers] = React.useState([]);
  const lastMutationAtRef = React.useRef(0);
  const isTrash = low(activeTab) === "trash";

  React.useEffect(() => {
    getRoles({ isDeleted: false, limit: 100 }).catch(() => {});
  }, [getRoles]);

  const activeRoles = React.useMemo(() => roles.filter((r) => !r.isDeleted), [roles]);
  const visibleRoles = React.useMemo(
    () => (isVendorUser
      ? activeRoles.filter((r) => VENDOR_USER_ROLES.has(low(r.rolename || r.name)))
      : activeRoles),
    [activeRoles, isVendorUser],
  );

  const effectiveSelectedRole = React.useMemo(() => {
    if (!isVendorUser) return selectedRole;
    if (VENDOR_USER_ROLES.has(selectedRole)) return selectedRole;
    return visibleRoles.some((r) => low(r.rolename || r.name) === "vendor")
      ? "vendor"
      : low(visibleRoles[0]?.rolename || visibleRoles[0]?.name || "vendor");
  }, [isVendorUser, selectedRole, visibleRoles]);

  const fetchUsers = React.useCallback(() => {
    getUsers({ isDeleted: isTrash, limit: "all" })
      .then((res) => {
        if (!isTrash && Array.isArray(res?.items)) setCachedActiveUsers(res.items);
      })
      .catch(() => {});
  }, [getUsers, isTrash]);

  React.useEffect(() => { fetchUsers(); }, [fetchUsers]);

  React.useEffect(() => {
    if (isTrash && cachedActiveUsers.length === 0) {
      getUsersApi({ isDeleted: false, limit: "all" })
        .then((res) => setCachedActiveUsers(extractRows(res).rows))
        .catch(() => {});
    }
  }, [isTrash, cachedActiveUsers.length]);

  React.useEffect(() => {
    const onRealtime = (event) => {
      const entity = event?.detail?.entityType;
      if (entity !== "User" && entity !== "Role") return;
      if (Date.now() - lastMutationAtRef.current < 2500) return;
      if (entity === "Role") getRoles({ isDeleted: false, limit: 100 }).catch(() => {});
      fetchUsers();
    };
    window.addEventListener("realtime-entity-updated", onRealtime);
    return () => window.removeEventListener("realtime-entity-updated", onRealtime);
  }, [fetchUsers, getRoles]);

  const activeUsersForCounts = React.useMemo(
    () => (!isTrash ? (Array.isArray(users) ? users.filter((u) => !u?.isDeleted) : []) : cachedActiveUsers),
    [isTrash, users, cachedActiveUsers],
  );

  const sidebarItems = React.useMemo(() => {
    const roleItems = visibleRoles.map((r) => {
      const key = low(r.rolename || r.name);
      const label = formatRoleLabel(r.rolename || r.name);
      return {
        key,
        name: label,
        title: `${label} Users`,
        description: `Manage ${label} users and account access`,
        icon: key === "admin" ? "Lock" : "Users",
        count: activeUsersForCounts.filter((u) => low(u.roleId?.rolename || u.rolename || u.role) === key).length,
      };
    });
    if (isVendorUser) return roleItems;
    return [
      { key: "all", name: "All Users", title: "All Users", description: "Manage All Users information", icon: "Customers", count: activeUsersForCounts.length },
      ...roleItems,
    ];
  }, [visibleRoles, activeUsersForCounts, isVendorUser]);

  const roleOptions = React.useMemo(
    () => visibleRoles.map((r) => ({ label: formatRoleLabel(r.rolename || r.name), value: low(r.rolename || r.name) })),
    [visibleRoles],
  );

  const scopedUsers = React.useMemo(() => {
    const list = Array.isArray(users) ? users : [];
    return list.filter((u) => {
      if (Boolean(u?.isDeleted) !== isTrash) return false;
      const roleName = low(u.roleId?.rolename || u.rolename || u.role);
      if (isVendorUser && !VENDOR_USER_ROLES.has(roleName)) return false;
      if (effectiveSelectedRole !== "all" && roleName !== effectiveSelectedRole) return false;
      return true;
    });
  }, [users, isTrash, isVendorUser, effectiveSelectedRole]);

  const formFields = React.useCallback(
    ({ editingItem }) => getUserFormFields({ editingUser: editingItem, roleOptions, defaultRole: effectiveSelectedRole !== "all" ? effectiveSelectedRole : undefined }),
    [roleOptions, effectiveSelectedRole],
  );

  const onSubmitForm = React.useCallback(async (fd, editingItem) => {
    const id = getId(editingItem);
    const matchedRole = visibleRoles.find((r) => low(r.rolename || r.name) === low(fd.role));
    const payload = { ...fd, ...(matchedRole?._id ? { roleId: matchedRole._id } : {}) };
    if (Array.isArray(payload.config)) {
      payload.config = payload.config
        .filter((c) => c && String(c.name || "").trim())
        .map((c) => ({ name: String(c.name).trim(), value: Boolean(c.value) }));
    }
    if (id && !payload.password) delete payload.password;

    const rawImg = Array.isArray(payload.image) ? payload.image[0] : payload.image;
    const isFileUpload =
      (typeof File !== "undefined" && rawImg instanceof File) ||
      (typeof Blob !== "undefined" && rawImg instanceof Blob);

    let submitPayload = payload;
    if (isFileUpload) {
      const formBody = new FormData();
      Object.entries(payload).forEach(([k, v]) => {
        if (k === "image") formBody.append("image", rawImg);
        else if (v !== undefined && v !== null) formBody.append(k, typeof v === "object" ? JSON.stringify(v) : String(v));
      });
      submitPayload = formBody;
    } else if (!rawImg) {
      delete payload.image;
    } else {
      payload.image = resolveImageVal(rawImg);
    }

    try {
      lastMutationAtRef.current = Date.now();
      await (id ? editUser(id, submitPayload) : addUser(submitPayload));
      showToast(`User ${id ? "updated" : "created"} successfully!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to save user", "error");
    }
  }, [visibleRoles, addUser, editUser]);

  const onDelete = React.useCallback(async (row) => {
    const id = getId(row);
    if (!id) return;
    try {
      lastMutationAtRef.current = Date.now();
      await removeUser(id, Boolean(row?.isDeleted));
      if (!isTrash) {
        setCachedActiveUsers((prev) => prev.filter((u) => String(getId(u)) !== String(id)));
      }
      showToast(row.isDeleted ? `User "${row.fullname}" removed permanently!` : `User "${row.fullname}" moved to trash!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete user", "error");
    }
  }, [removeUser, isTrash]);

  const onBulkDelete = React.useCallback(async (ids, isTrashTab) => {
    try {
      lastMutationAtRef.current = Date.now();
      await bulkRemoveUsers({ ids, permanent: Boolean(isTrashTab) });
      if (!isTrash) {
        const idSet = new Set(ids.map(String));
        setCachedActiveUsers((prev) => prev.filter((u) => !idSet.has(String(getId(u)))));
      }
      showToast(`${ids.length} user(s) ${isTrashTab ? "removed permanently" : "moved to trash"}!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete users", "error");
    }
  }, [bulkRemoveUsers, isTrash]);

  const onSidebarItemClick = React.useCallback((item) => setSelectedRole(low(item?.key || (isVendorUser ? "vendor" : "all"))), [isVendorUser]);

  return {
    data: scopedUsers,
    loading,
    sidebarItems,
    selectedSidebarItem: effectiveSelectedRole,
    onSidebarItemClick,
    activeTab,
    onTabChange: setActiveTab,
    formFields,
    onSubmitForm,
    onDelete,
    onBulkDelete,
  };
};

// eslint-disable-next-line react-refresh/only-export-components
export const useVendorCrud = (initialSectionKey, { withSidebarCounts = true } = {}) => {
  const { user: currentUser, role: currentRole } = useCurrentUser();
  const isAdmin = React.useMemo(() => low(currentRole).includes("admin"), [currentRole]);
  const currentUserId = React.useMemo(
    () => String(currentUser?._id?.$oid || currentUser?._id || currentUser?.id || currentUser?.userId || "").trim(),
    [currentUser],
  );
  const sections = React.useMemo(() => DEFAULT_PAGE.find((p) => p.path === "/management/vendor")?.layout || [], []);
  const initialSection = sections.find((section) => section.name === initialSectionKey) || sections[0];
  const [sectionKey, setSectionKey] = React.useState(initialSection?.name || "product");
  const [activeTab, setActiveTab] = React.useState(initialSection?.tabs?.[0]?.name || "all");
  const [sidebarCounts, setSidebarCounts] = React.useState({});

  const activeSection = React.useMemo(() => sections.find((s) => s.name === sectionKey) || sections[0] || {}, [sections, sectionKey]);
  const catalogSection = SECTION_MAP[sectionKey] || "Products";
  const catalogTab = TAB_MAP[low(activeTab)] || low(activeTab);

  const mappedTabs = React.useMemo(
    () => (activeSection.tabs || []).map((t) => ({
      ...t,
      name: t.title || t.name,
      value: TAB_MAP[low(t.name)] || low(t.name),
      extraParams: sectionKey === "leads" ? LEAD_TAB_PARAMS[low(t.name)] : undefined,
    })),
    [activeSection.tabs, sectionKey],
  );
  const activeTabCfg = React.useMemo(() => mappedTabs.find((t) => t.value === catalogTab) || mappedTabs[0] || {}, [mappedTabs, catalogTab]);

  const refreshSidebarCounts = React.useCallback((onlySectionName = null) => {
    if (!withSidebarCounts) return;
    const entries = onlySectionName
      ? Object.entries(COUNT_APIS).filter(([secKey]) => secKey === onlySectionName)
      : Object.entries(COUNT_APIS);
    if (!entries.length) return;
    Promise.allSettled(
      entries.map(([secKey, apiFn]) =>
        apiFn({
          page: 1,
          limit: 1,
          isDeleted: false,
          ...(!isAdmin && currentUserId ? { vendorBy: currentUserId } : {}),
        }).then((res) => {
          const { rows, total } = extractRows(res);
          const count = Number(total ?? (isAdmin ? 0 : rows.filter((r) => isOwnerOrAssignedVendor(r, currentUser)).length));
          const sidebarKey = Object.keys(SECTION_MAP).find((k) => SECTION_MAP[k] === secKey);
          return [sidebarKey, count];
        }),
      ),
    ).then((results) => {
      setSidebarCounts((prev) => {
        const next = { ...prev };
        results.forEach((r) => { if (r.status === "fulfilled" && r.value[0]) next[r.value[0]] = r.value[1]; });
        return next;
      });
    });
  }, [withSidebarCounts, isAdmin, currentUser, currentUserId]);

  const handleListCount = React.useCallback((secName, count) => {
    const sidebarKey = Object.keys(SECTION_MAP).find((k) => SECTION_MAP[k] === secName);
    if (sidebarKey) setSidebarCounts((prev) => ({ ...prev, [sidebarKey]: count }));
  }, []);

  const catalog = useCatalogSection({
    activeSection: catalogSection,
    activeTab: catalogTab,
    activeTabCfg,
    sectionTabs: mappedTabs,
    onMutationSuccess: refreshSidebarCounts,
    onListCount: handleListCount,
  });

  React.useEffect(() => { refreshSidebarCounts(); }, [refreshSidebarCounts]);

  const { handleFetch, page, setLeadCategory, setSelectedVendor, setSelectedCategoryId } = catalog;
  const isCms = sectionKey === "cms";
  const {
    pages: rawCmsPages = [],
    loading: cmsLoading,
    getCmsPages,
    addCmsPage,
    editCmsPage,
    removeCmsPage,
    bulkRemoveCmsPages,
  } = useCmsPages();
  const [cmsPageId, setCmsPageId] = React.useState(null);
  const [cmsSaving, setCmsSaving] = React.useState(false);
  const [cmsVendorFilter, setCmsVendorFilter] = React.useState("all");
  const [cmsBlockModal, setCmsBlockModal] = React.useState({ open: false, field: null });
  const { vendorOptions: cmsVendorOptions } = useUserLookup(currentUser);

  const loadCmsPages = React.useCallback(() => {
    getCmsPages({ limit: "all", isDeleted: "all" }).catch(() => {});
  }, [getCmsPages]);

  React.useEffect(() => {
    loadCmsPages();
    const onRealtime = (e) => {
      if (e?.detail?.entityType === "CmsPage") loadCmsPages();
    };
    window.addEventListener("realtime-entity-updated", onRealtime);
    window.addEventListener("notification-action-completed", loadCmsPages);
    return () => {
      window.removeEventListener("realtime-entity-updated", onRealtime);
      window.removeEventListener("notification-action-completed", loadCmsPages);
    };
  }, [loadCmsPages]);

  const scopedCmsPages = React.useMemo(
    () => (isAdmin ? rawCmsPages : rawCmsPages.filter((p) => isOwnerOrAssignedVendor(p, currentUser))),
    [rawCmsPages, isAdmin, currentUser],
  );
  const activeCmsPages = React.useMemo(() => scopedCmsPages.filter((p) => !p.isDeleted), [scopedCmsPages]);
  const trashCmsPages = React.useMemo(() => scopedCmsPages.filter((p) => p.isDeleted), [scopedCmsPages]);
  const selectedCmsPage = React.useMemo(
    () => activeCmsPages.find((p) => String(getId(p)) === String(cmsPageId)) || null,
    [activeCmsPages, cmsPageId],
  );

  React.useEffect(() => {
    if (isCms) {
      loadCmsPages();
      return;
    }
    handleFetch({ page, limit: 100, isDeleted: catalogTab === "trash" });
  }, [isCms, loadCmsPages, handleFetch, catalogSection, catalogTab, page]);

  const sidebarItems = React.useMemo(
    () =>
      sections.map((s) => ({
        key: s.name,
        name: s.layoutSidebar || s.title,
        title: s.title,
        description: s.description,
        icon: s.icon || "Box",
        count: s.name === "cms" ? activeCmsPages.length : (sidebarCounts[s.name] ?? 0),
      })),
    [sections, sidebarCounts, activeCmsPages.length],
  );

  const onSidebarItemClick = React.useCallback((item) => {
    const next = sections.find((s) => low(s.name) === low(item?.key || item?.name)) || sections[0];
    setSectionKey(next?.name || "product");
    setActiveTab(next?.tabs?.[0]?.name || "all");
    setCmsPageId(null);
    setCmsBlockModal({ open: false, field: null });
    setLeadCategory(null);
    setSelectedVendor(null);
    setSelectedCategoryId(null);
  }, [sections, setLeadCategory, setSelectedVendor, setSelectedCategoryId]);

  const onTabChange = React.useCallback((nextTab) => {
    const rawKey = activeSection.tabs?.find((t) => (TAB_MAP[low(t.name)] || low(t.name)) === low(nextTab))?.name || nextTab;
    setActiveTab(rawKey);
    setCmsPageId(null);
    setCmsBlockModal({ open: false, field: null });
    setLeadCategory(null);
    setSelectedVendor(null);
    setSelectedCategoryId(null);
  }, [activeSection.tabs, setLeadCategory, setSelectedVendor, setSelectedCategoryId]);

  const onFormChange = React.useCallback((name) => {
    if (name === "__reset__") {
      setLeadCategory(null);
      setSelectedVendor(null);
      setSelectedCategoryId(null);
    }
  }, [setLeadCategory, setSelectedVendor, setSelectedCategoryId]);

  const onSubmitForm = React.useCallback(async (fd, editingItem) => {
    const id = getId(editingItem);
    try {
      const payload = await catalog.transformPayload(fd, { editingItem, basePayload: fd });
      await (id ? catalog.handleEdit(id, payload) : catalog.handleAdd(payload));
      if (catalogTab === "reviews") {
        handleFetch({ page, limit: 100, isDeleted: false });
      }
      showToast(`${activeSection.layoutSidebar || "Item"} ${id ? "updated" : "created"} successfully!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to save item", "error");
    }
  }, [catalog, handleFetch, page, catalogTab, activeSection.layoutSidebar]);

  const onDelete = React.useCallback(async (row) => {
    const id = getId(row);
    if (!id) return;
    try {
      await catalog.handleDelete(id, Boolean(row?.isDeleted || catalogTab === "trash"));
      if (catalogTab === "reviews") {
        handleFetch({ page, limit: 100, isDeleted: false });
      }
      showToast(row?.isDeleted ? "Removed permanently!" : "Moved to trash!", "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete item", "error");
    }
  }, [catalog, handleFetch, page, catalogTab]);

  const onBulkDelete = React.useCallback(async (ids, isTrash) => {
    try {
      await catalog.handleBulkDelete({ ids, permanent: Boolean(isTrash) });
      if (catalogTab === "reviews") {
        handleFetch({ page, limit: 100, isDeleted: false });
      }
      showToast(`${ids.length} item(s) ${isTrash ? "removed permanently" : "moved to trash"}!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete items", "error");
    }
  }, [catalog, handleFetch, page, catalogTab]);

  const cmsIsTrash = low(catalogTab) === "trash";
  const cmsRows = React.useMemo(
    () =>
      (cmsIsTrash ? trashCmsPages : activeCmsPages).filter((p) => {
        if (isAdmin && cmsVendorFilter !== "all") {
          const vid = String(p.vendorBy?._id || p.vendorBy?.id || p.vendorBy || "");
          if (vid !== String(cmsVendorFilter)) return false;
        }
        return true;
      }),
    [cmsIsTrash, trashCmsPages, activeCmsPages, isAdmin, cmsVendorFilter],
  );

  const openCmsPage = React.useCallback((row) => {
    setCmsPageId(String(getId(row)));
    setCmsBlockModal((p) => ({ open: true, field: null, key: (p?.key || 0) + 1 }));
  }, []);

  const closeCmsPage = React.useCallback(() => {
    setCmsPageId(null);
    setCmsBlockModal({ open: false, field: null, key: 0 });
  }, []);

  const onOpenCmsAdd = React.useCallback(() => setCmsBlockModal((p) => ({ open: true, field: null, key: (p?.key || 0) + 1 })), []);
  const onOpenCmsEdit = React.useCallback((field) => setCmsBlockModal((p) => ({ open: true, field, key: (p?.key || 0) + 1 })), []);
  const onCloseCmsModal = React.useCallback(() => setCmsBlockModal((p) => ({ open: true, field: null, key: (p?.key || 0) + 1 })), []);

  const onCmsRestore = React.useCallback(async (row) => {
    const id = getId(row);
    if (!id) return;
    try {
      await editCmsPage(id, { isDeleted: false });
      showToast("Page restored!", "success");
      loadCmsPages();
    } catch (err) {
      showToast(err?.message || "Failed to restore page", "error");
    }
  }, [editCmsPage, loadCmsPages]);

  const cmsColumns = React.useMemo(() => {
    const cols = getCmsTableColumns(
      (row) =>
        cmsIsTrash ? (
          <Button text="Restore" icon="Refresh" version="v0" variant="outline" border="#cbd5e1" color="dark" onClick={() => onCmsRestore(row)} />
        ) : (
          <Button text="Edit content" version="v0" variant="outline" border="#cbd5e1" color="dark" onClick={() => openCmsPage(row)} />
        ),
      (row) =>
        cmsIsTrash ? (
          <span className="small-text font-600 text-dark">{row.pageName}</span>
        ) : (
          <button
            type="button"
            onClick={() => openCmsPage(row)}
            className="small-text font-600 text-primary cursor-pointer"
            style={{ background: "transparent", border: "none", padding: 0, textAlign: "left" }}
          >
            {row.pageName}
          </button>
        ),
    );
    return isAdmin
      ? cols
      : cols.filter((c) => !["vendorBy", "VendorBy"].includes(c?.accessor) && low(c?.header) !== "vendor");
  }, [cmsIsTrash, openCmsPage, onCmsRestore, isAdmin]);

  const cmsFormFields = React.useCallback(({ editingItem } = {}) => {
    const vendorVal = String(editingItem?.vendorBy?._id || editingItem?.vendorBy?.id || editingItem?.vendorBy || "");
    const list = [
      {
        name: "pageName",
        label: "Page Name",
        type: "text",
        required: true,
        defaultValue: editingItem?.pageName || editingItem?.name || "",
        placeholder: "e.g. Home, About, Contact",
      },
    ];
    if (isAdmin && cmsVendorOptions.length > 0) {
      list.push({
        name: "vendorBy",
        label: "Vendor (Optional)",
        type: "select",
        defaultValue: vendorVal,
        options: [{ label: "Select", value: "" }, ...cmsVendorOptions],
      });
    }
    if (isAdmin) {
      list.push({
        name: "isActive",
        label: "Published Status",
        type: "switch",
        defaultValue: editingItem?.isActive !== undefined ? Boolean(editingItem.isActive) : true,
      });
    }
    return list;
  }, [isAdmin, cmsVendorOptions]);

  const cmsFilterFields = React.useMemo(() => {
    if (!isAdmin || cmsVendorOptions.length === 0) return [];
    const pick = (fn) => (val) => fn(typeof val === "string" ? val : val?.target?.value ?? val?.value ?? "all");
    return [
      {
        name: "cmsVendor",
        type: "select",
        label: "Vendor",
        value: cmsVendorFilter,
        onChange: pick(setCmsVendorFilter),
        options: [{ label: "All Vendors", value: "all" }, ...cmsVendorOptions],
      },
    ];
  }, [isAdmin, cmsVendorOptions, cmsVendorFilter]);

  const handleSaveCmsFields = React.useCallback(async (nextFields) => {
    if (!selectedCmsPage) return;
    setCmsSaving(true);
    try {
      await editCmsPage(String(getId(selectedCmsPage)), { fields: nextFields });
      showToast("Page content saved", "success");
    } catch (err) {
      showToast(err?.message || "Failed to save page content", "error");
    } finally {
      setCmsSaving(false);
    }
  }, [selectedCmsPage, editCmsPage]);

  const onCmsSubmit = React.useCallback(async (fd, editingItem) => {
    const id = getId(editingItem);
    try {
      const payload = {
        ...fd,
        isActive: isAdmin
          ? fd.isActive !== undefined
            ? Boolean(fd.isActive)
            : true
          : Boolean(editingItem?.isActive),
        ...(!id && currentUserId ? { createdBy: currentUserId } : {}),
        ...(isAdmin ? {} : { vendorBy: null }),
      };
      await (id ? editCmsPage(id, payload) : addCmsPage(payload));
      showToast(`Page ${id ? "updated" : "created"} successfully!`, "success");
      loadCmsPages();
    } catch (err) {
      showToast(err?.message || "Failed to save page", "error");
    }
  }, [isAdmin, currentUserId, addCmsPage, editCmsPage, loadCmsPages]);

  const onCmsDelete = React.useCallback(async (row) => {
    const id = getId(row);
    if (!id) return;
    try {
      await removeCmsPage(id, Boolean(row?.isDeleted || cmsIsTrash));
      showToast(row?.isDeleted ? "Page removed permanently!" : "Page moved to trash!", "success");
      loadCmsPages();
    } catch (err) {
      showToast(err?.message || "Failed to delete page", "error");
    }
  }, [removeCmsPage, cmsIsTrash, loadCmsPages]);

  const onCmsBulkDelete = React.useCallback(async (ids, permanent) => {
    try {
      await bulkRemoveCmsPages({ ids, permanent: Boolean(permanent) });
      showToast(`${ids.length} page(s) ${permanent ? "removed permanently" : "moved to trash"}!`, "success");
      loadCmsPages();
    } catch (err) {
      showToast(err?.message || "Bulk delete failed", "error");
    }
  }, [bulkRemoveCmsPages, loadCmsPages]);

  const isEditingCmsContent = Boolean(selectedCmsPage && !cmsIsTrash);

  const cmsEditorProps = React.useMemo(
    () =>
      isEditingCmsContent
        ? {
            page: selectedCmsPage,
            saving: cmsSaving,
            modalState: cmsBlockModal,
            onCloseModal: onCloseCmsModal,
            onOpenAdd: onOpenCmsAdd,
            onOpenEdit: onOpenCmsEdit,
            onSaveFields: handleSaveCmsFields,
          }
        : null,
    [isEditingCmsContent, selectedCmsPage, cmsSaving, cmsBlockModal, onCloseCmsModal, onOpenCmsAdd, onOpenCmsEdit, handleSaveCmsFields],
  );

  if (isCms) {
    return {
      data: cmsRows,
      loading: cmsLoading,
      columns: cmsColumns,
      tabs: [
        { name: "Pages", value: "cms", count: activeCmsPages.length },
        ...(isAdmin ? [{ name: "Trash", value: "trash", count: trashCmsPages.length }] : []),
      ],
      filterFields: cmsFilterFields,
      hasActiveFilters: cmsVendorFilter !== "all" ? true : undefined,
      onClearAllFilters: cmsVendorFilter !== "all" ? () => setCmsVendorFilter("all") : undefined,
      sidebarItems,
      selectedSidebarItem: sectionKey,
      onSidebarItemClick,
      activeTab: catalogTab,
      onTabChange,
      entityName: "Page",
      addBtnText: "Add page",
      itemName: "pages",
      tableTitle: cmsIsTrash ? "Deleted Pages" : `Pages (${cmsRows.length})`,
      tableSubtitle: cmsIsTrash ? "Restore or permanently remove pages" : "Home, About and other site pages",
      formFields: cmsFormFields,
      onFormChange,
      onSubmitForm: onCmsSubmit,
      onDelete: onCmsDelete,
      onBulkDelete: onCmsBulkDelete,
      showTabControls: !isEditingCmsContent,
      showTable: !isEditingCmsContent,
      showAddButton: !isEditingCmsContent,
      showFilterBar: !isEditingCmsContent,
      headerTitle: isEditingCmsContent ? selectedCmsPage.pageName : undefined,
      headerSub: isEditingCmsContent ? (
        <button
          type="button"
          onClick={closeCmsPage}
          className="mini-text text-primary font-500 cursor-pointer"
          style={{ background: "transparent", border: "none", padding: 0 }}
        >
          ← Back to Pages · {selectedCmsPage.slug}
        </button>
      ) : undefined,
      quickAction: isEditingCmsContent ? (
        <Button text="+ Add content" version="v2" bg="primary" color="white" onClick={onOpenCmsAdd} />
      ) : undefined,
      cmsEditorProps,
    };
  }

  return {
    data: catalog.rows,
    loading: catalog.loading,
    columns: catalog.visibleColumns,
    tabs: catalog.tabsWithCounts.map((t) => ({ ...t, name: t.title || t.name })),
    filterFields: catalog.filterFields,
    hasActiveFilters: catalog.hasActiveFilters,
    onClearAllFilters: catalog.resetFiltersOnly,
    sidebarItems,
    selectedSidebarItem: sectionKey,
    onSidebarItemClick,
    activeTab: catalogTab,
    onTabChange,
    formFields: catalog.formFields,
    onFormChange,
    onSubmitForm,
    onDelete,
    onBulkDelete,
    onBulkUpload: isAdmin && catalogTab !== "reviews" ? catalog.handleBulkUpload : undefined,
    bulkVendorOptions: isAdmin && catalogTab !== "reviews" ? catalog.bulkVendorOptions : [],
    bulkUploadFormat: isAdmin && catalogTab !== "reviews" ? catalog.bulkUploadFormat : null,
    onExportCsv: isAdmin ? catalog.handleExportCsv : undefined,
    exportingCsv: catalog.exportingCsv,
  };
};

// eslint-disable-next-line react-refresh/only-export-components
export const useSchedulerCrud = () => {
  const { user: currentUser, role: currentRole } = useCurrentUser();
  const userRole = currentUser || currentRole;
  const isAdmin = isAdminOrDevAdmin(userRole);
  const roleName = SCHEDULE_ROLES.find((role) => low(role) === low(currentRole)) || "Vendor";
  const { schedules, loading, getSchedules, getScheduleById, addSchedule, editSchedule, removeSchedule, bulkRemoveSchedules } = useSchedules();
  const { vendorOptions, usersMap } = useUserLookup(currentUser);
  const pageConfig = React.useMemo(() => DEFAULT_PAGE.find((page) => page.path === "/scheduler") || {}, []);
  const sections = React.useMemo(() => pageConfig.layout || [], [pageConfig]);
  const [selectedRole, setSelectedRole] = React.useState(isAdmin ? "vendor" : roleName.toLowerCase());
  const [activeTab, setActiveTab] = React.useState("scheduler");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [draftRole, setDraftRole] = React.useState(null);
  const [leadCategory, setLeadCategory] = React.useState(null);
  const [schedVendor, setSchedVendor] = React.useState(null);
  const [schedCategoryId, setSchedCategoryId] = React.useState(null);
  const activeCatRef = React.useRef("Products");
  const lookupsLoadedRef = React.useRef(false);
  const lookupsPromiseRef = React.useRef(null);
  const [lookups, setLookups] = React.useState({ productCategories: [], blogCategories: [], products: [] });
  const [roleCounts, setRoleCounts] = React.useState({});
  const activeRole = isAdmin
    ? SCHEDULE_ROLES.find((role) => low(role) === selectedRole) || "Vendor"
    : roleName;
  const selectedSection = React.useMemo(
    () => sections.find((section) => section.name === selectedRole) || sections[0] || {},
    [sections, selectedRole],
  );
  const categoriesForRole = React.useMemo(() => {
    const list = SCHEDULE_CATEGORIES[activeRole] || SCHEDULE_CATEGORIES.Vendor;
    return !isAdmin && activeRole === "Vendor"
      ? list.filter((category) => category !== "Leads")
      : list;
  }, [activeRole, isAdmin]);
  const isTrashTab = activeTab === "trash";

  const ensureLookups = React.useCallback(() => {
    if (lookupsLoadedRef.current) return Promise.resolve();
    if (lookupsPromiseRef.current) return lookupsPromiseRef.current;
    lookupsPromiseRef.current = Promise.allSettled([
      getProductCategoriesApi({ page: 1, limit: 500, isDeleted: false }),
      getBlogCategoriesApi({ page: 1, limit: 500, isDeleted: false }),
      getProductsApi({ page: 1, limit: 100, isDeleted: false, isActive: true }),
    ])
      .then((results) => {
        const readRows = (result) => (result.status === "fulfilled" ? extractRows(result.value).rows : []);
        const readOptions = (result, key) =>
          readRows(result)
            .map((item) => ({
              label: item[key] || item.title || item.name || item.id || "Item",
              value: String(item._id?.$oid || item._id || item.id || ""),
              id: item._id?.$oid || item._id || item.id,
              _id: item._id?.$oid || item._id || item.id,
            }))
            .filter((option) => option.value);
        setLookups({
          productCategories: readRows(results[0]),
          blogCategories: readRows(results[1]),
          products: readOptions(results[2], "productName"),
        });
        lookupsLoadedRef.current = true;
      })
      .finally(() => {
        lookupsPromiseRef.current = null;
      });
    return lookupsPromiseRef.current;
  }, []);

  const refreshRoleCounts = React.useCallback(() => {
    if (!isAdmin) return;
    getSchedulesApi({ countsOnly: true })
      .then((res) => {
        const rawCounts = res?.data?.counts || res?.counts || {};
        const counts = {};
        SCHEDULE_ROLES.forEach((role) => {
          const key = role.toLowerCase();
          counts[key] = {
            active: Number(rawCounts[key]?.active || 0),
            trash: Number(rawCounts[key]?.trash || 0),
          };
        });
        setRoleCounts(counts);
      })
      .catch(() => {});
  }, [isAdmin]);

  React.useEffect(() => { refreshRoleCounts(); }, [refreshRoleCounts]);

  const fetchSchedules = React.useCallback(() => {
    const isCalendar = activeTab === "scheduler";
    return getSchedules({
      page: 1,
      limit: !isAdmin || !isCalendar ? 500 : 200,
      isDeleted: isTrashTab,
      role: activeRole,
      ...(isCalendar ? { lite: true } : {}),
    })
      .then(() => { void ensureLookups(); })
      .catch((err) => showToast(err?.message || "Failed to load scheduler items", "error"));
  }, [getSchedules, ensureLookups, isAdmin, activeTab, isTrashTab, activeRole]);

  React.useEffect(() => { fetchSchedules(); }, [fetchSchedules]);

  React.useEffect(() => {
    let timer = null;
    const onRealtime = (event) => {
      const entity = event?.detail?.entityType;
      if (entity && entity !== "Schedule") return;
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        fetchSchedules();
        refreshRoleCounts();
      }, 120);
    };
    window.addEventListener("realtime-entity-updated", onRealtime);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("realtime-entity-updated", onRealtime);
    };
  }, [fetchSchedules, refreshRoleCounts]);

  const resolveFullSchedule = React.useCallback(async (item) => {
    void ensureLookups();
    const id = getId(item);
    if (!id || !item?.__lite) return item;
    try {
      const full = await getScheduleById(id);
      return full || item;
    } catch {
      return item;
    }
  }, [ensureLookups, getScheduleById]);

  const data = React.useMemo(
    () => (Array.isArray(schedules) ? schedules : [])
      .filter((item) => {
        if (low(item.role) !== low(activeRole) || Boolean(item.isDeleted) !== isTrashTab) return false;
        if (isAdmin) return true;
        const effective = item.vendorBy || item.VendorBy
          ? item
          : { ...item, vendorBy: item.payload?.vendorBy || item.payload?.VendorBy || null };
        return isOwnerOrAssignedVendor(effective, currentUser);
      })
      .map((item) => {
        const createdby = resolveUserRef(item.createdby || item.createdBy || item.creator || item.userId, usersMap, item.createdByName || "") || item.createdby || item.createdBy || null;
        const rawVendor = item.vendorBy || item.VendorBy || item.payload?.vendorBy || item.payload?.VendorBy || null;
        const vendorBy = resolveUserRef(rawVendor, usersMap, item.vendorByName || "") || rawVendor;
        return { ...item, createdby, createdBy: createdby, vendorBy };
      }),
    [schedules, activeRole, isTrashTab, isAdmin, currentUser, usersMap],
  );
  const filteredData = React.useMemo(
    () => activeTab === "scheduler" && categoryFilter !== "all"
      ? data.filter((item) => low(item.category) === low(categoryFilter))
      : data,
    [data, activeTab, categoryFilter],
  );

  const handleSchedVendorChange = React.useCallback((nextVendor) => {
    const clean = String(nextVendor || "").trim();
    setSchedVendor(clean);
    const catName = activeCatRef.current;
    const rawList = catName === "Products" ? lookups.productCategories : catName === "Blog" ? lookups.blogCategories : [];
    const nextOpts = filterCategoriesByVendorList(rawList, clean, usersMap, { isPrivilegedAdmin: isAdmin, currentUser });
    setSchedCategoryId(nextOpts[0]?.value || "");
  }, [lookups.productCategories, lookups.blogCategories, usersMap, isAdmin, currentUser]);

  const onFormChange = React.useCallback((name, value) => {
    if (name === "__reset__") {
      setDraftRole(null);
      setLeadCategory(null);
      setSchedVendor(null);
      setSchedCategoryId(null);
      return;
    }
    const nextValue = typeof value === "object" ? value?.value ?? value?.target?.value ?? "" : value;
    if (name === "role") {
      setDraftRole(nextValue);
      setSchedCategoryId(null);
    } else if (name === "mod__category") {
      setLeadCategory(nextValue);
    } else if (name === "mod__vendorBy") {
      handleSchedVendorChange(nextValue);
    }
  }, [handleSchedVendorChange]);

  const buildModuleFields = React.useCallback((category, editingMod) => {
    const itemVendor = editingMod?.vendorBy?._id?.$oid || editingMod?.vendorBy?._id || editingMod?.vendorBy?.id || (typeof editingMod?.vendorBy === "string" ? editingMod.vendorBy : "") || "";
    const activeVendor = schedVendor !== null ? schedVendor : itemVendor;
    const rawCatList = category === "Products" ? lookups.productCategories : lookups.blogCategories;
    const scopedCategories = filterCategoriesByVendorList(rawCatList, activeVendor, usersMap, { isPrivilegedAdmin: isAdmin, currentUser });
    const fieldOptions = {
      editingProduct: editingMod,
      editingCategory: editingMod,
      editingBlog: editingMod,
      editingSeo: editingMod,
      editingLead: editingMod,
      categoryOptions: scopedCategories,
      vendorOptions,
      userRole,
      selectedVendor: schedVendor,
      onVendorChange: handleSchedVendorChange,
      selectedCategoryId: schedCategoryId,
      productOptions: lookups.products,
      selectedCategory: leadCategory || editingMod?.category || "enquiry",
      onCategoryChange: category === "Leads" ? setLeadCategory : setSchedCategoryId,
    };
    const fields = category === "Products"
      ? getProductFormFields(fieldOptions)
      : category === "Products Category"
        ? getProductCategoryFormFields(fieldOptions)
        : category === "Blog"
          ? getBlogFormFields(fieldOptions)
          : category === "Blog Category"
            ? getBlogCategoryFormFields(fieldOptions)
            : category === "Seo"
              ? getSeoFormFields(fieldOptions)
              : category === "Leads"
                ? getLeadFormFields(fieldOptions)
                : [];
    return fields.map((field) => ({ ...field, name: `mod__${field.name}` }));
  }, [lookups, vendorOptions, userRole, leadCategory, schedVendor, schedCategoryId, handleSchedVendorChange, usersMap, isAdmin, currentUser]);

  const formFields = React.useCallback(({ editingItem, prefill }) => {
    const editingSchedule = getId(editingItem) ? editingItem : null;
    const seed = editingSchedule || prefill || {};
    const role = draftRole || seed.role || activeRole;
    const rawCategories = SCHEDULE_CATEGORIES[role] || SCHEDULE_CATEGORIES.Vendor;
    const availableCategories = !isAdmin && role === "Vendor"
      ? rawCategories.filter((cat) => cat !== "Leads")
      : rawCategories;
    const outsideCategory = categoryFilter !== "all" ? categoryFilter : availableCategories[0];
    const rawCategory = editingSchedule?.category || seed.category || outsideCategory;
    const category = availableCategories.includes(rawCategory) ? rawCategory : availableCategories[0];
    activeCatRef.current = category;
    const moduleFields = buildModuleFields(category, editingSchedule?.payload || null);
    return [
      { name: "title", label: "Task Title", type: "text", defaultValue: seed.title || "", placeholder: "Enter schedule title", validation: { required: true } },
      {
        name: "role",
        label: "Role",
        type: "select",
        value: role,
        options: (isAdmin ? SCHEDULE_ROLES : [activeRole]).map((option) => ({ label: option, value: option })),
        validation: { required: true },
      },
      {
        name: "priority",
        label: "Priority",
        type: "select",
        defaultValue: seed.priority || "medium",
        options: [{ label: "Low", value: "low" }, { label: "Medium", value: "medium" }, { label: "High", value: "high" }],
      },
      {
        name: "scheduledDate",
        label: "Scheduled Date",
        type: "datepicker",
        defaultValue: dateKey(seed.scheduledAt || seed.scheduledDate),
        validation: { required: true },
      },
      {
        name: "scheduledTime",
        label: "Scheduled Time",
        type: "timepicker",
        defaultValue: timeKey(seed.scheduledAt) || seed.scheduledTime || "10:00",
        validation: { required: true },
      },
      ...moduleFields,
    ];
  }, [draftRole, activeRole, categoryFilter, isAdmin, buildModuleFields]);

  const onSubmitForm = React.useCallback(async (formData, editingItem) => {
    const editingSchedule = getId(editingItem) ? editingItem : null;
    const id = getId(editingSchedule);
    try {
      const role = isAdmin ? formData.role || activeRole : activeRole;
      const rawCategories = SCHEDULE_CATEGORIES[role] || SCHEDULE_CATEGORIES.Vendor;
      const availableCategories = !isAdmin && role === "Vendor"
        ? rawCategories.filter((cat) => cat !== "Leads")
        : rawCategories;
      const fallbackCategory = categoryFilter !== "all" && availableCategories.includes(categoryFilter)
        ? categoryFilter
        : availableCategories[0] || "Products";
      const category = editingSchedule?.category || formData.category || fallbackCategory;
      const activeFields = new Set(buildModuleFields(category, editingSchedule?.payload || null).map((field) => field.name));
      const rawModule = {};
      Object.entries(formData).forEach(([key, value]) => {
        if (key.startsWith("mod__") && activeFields.has(key)) rawModule[key.slice(5)] = value;
      });
      const resolveUpload = async (value) => {
        const file = Array.isArray(value) ? value[0] : value;
        if (typeof File !== "undefined" && file instanceof File) return fileToBase64(file);
        if (typeof Blob !== "undefined" && file instanceof Blob) return fileToBase64(file);
        return typeof file === "string" ? file.trim() : file?.url || file?.src || "";
      };
      if (rawModule.image !== undefined) rawModule.image = await resolveUpload(rawModule.image);
      if (Array.isArray(rawModule.images)) rawModule.images = (await Promise.all(rawModule.images.map(resolveUpload))).filter(Boolean);
      ["price", "totalStock", "rating"].forEach((key) => {
        if (rawModule[key] !== undefined && rawModule[key] !== "") rawModule[key] = Number(rawModule[key]);
      });
      if (rawModule.noindex !== undefined) rawModule.noindex = rawModule.noindex === true || rawModule.noindex === "true";
      const moduleEntity = SCHEDULE_ENTITY_MAP[category] || category;
      const auditedModule = applyAuditFields(rawModule, currentUser, Boolean(editingSchedule));
      const cleanModule = sanitizeCrudFormData(auditedModule, { userRole, isEditing: Boolean(editingSchedule), entity: moduleEntity });
      const topVendor = cleanModule.vendorBy ?? (formData.vendorBy || undefined);
      const payload = {
        title: String(formData.title || "").trim(),
        role,
        category,
        priority: formData.priority || "medium",
        scheduledAt: formData.scheduledDate
          ? `${formData.scheduledDate}T${formData.scheduledTime || "10:00"}:00`
          : editingSchedule?.scheduledAt || "",
        isActive: formData.isActive !== undefined ? Boolean(formData.isActive) : true,
        ...(topVendor !== undefined ? { vendorBy: topVendor } : editingSchedule ? { vendorBy: null } : {}),
        payload: cleanModule,
      };
      await (id ? editSchedule(id, payload) : addSchedule(payload));
      fetchSchedules();
      refreshRoleCounts();
      showToast(`Schedule ${id ? "updated" : "created"} successfully`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to save schedule", "error");
    }
  }, [isAdmin, activeRole, categoryFilter, buildModuleFields, currentUser, userRole, editSchedule, addSchedule, fetchSchedules, refreshRoleCounts]);

  const onDelete = React.useCallback(async (row) => {
    const id = getId(row);
    if (!id) return;
    try {
      await removeSchedule(id, Boolean(row?.isDeleted));
      fetchSchedules();
      refreshRoleCounts();
      showToast(row?.isDeleted ? "Schedule permanently deleted" : "Schedule moved to trash", "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete schedule", "error");
    }
  }, [removeSchedule, fetchSchedules, refreshRoleCounts]);

  const onBulkDelete = React.useCallback(async (ids, isTrash) => {
    try {
      await bulkRemoveSchedules({ ids, permanent: Boolean(isTrash) });
      fetchSchedules();
      refreshRoleCounts();
      showToast(`${ids.length} schedule(s) deleted`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete schedules", "error");
    }
  }, [bulkRemoveSchedules, fetchSchedules, refreshRoleCounts]);

  const sidebarItems = React.useMemo(
    () => isAdmin ? sections.map((section) => ({
      key: section.name,
      name: section.layoutSidebar || section.title,
      title: section.title,
      icon: section.icon,
      count: roleCounts[section.name]?.active || 0,
    })) : [],
    [isAdmin, sections, roleCounts],
  );
  const tabs = React.useMemo(
    () => (selectedSection.tabs || [])
      .filter((tab) => (!tab.adminOnly && tab.name !== "trash" && tab.name !== "documents") || isAdmin)
      .map((tab) => ({
        ...tab,
        name: tab.title || tab.name,
        value: tab.name,
        count: tab.name === "trash" ? roleCounts[selectedRole]?.trash || 0 : roleCounts[selectedRole]?.active || data.length,
      })),
    [selectedSection, isAdmin, roleCounts, selectedRole, data.length],
  );
  const onSidebarItemClick = React.useCallback((item) => {
    const next = sections.find((section) => section.name === (item?.key || item?.name));
    if (!next) return;
    setSelectedRole(next.name);
    setCategoryFilter("all");
    setActiveTab("scheduler");
  }, [sections]);
  const onTabChange = React.useCallback((tab) => {
    setActiveTab(typeof tab === "string" ? tab : tab?.value || tab?.name || "scheduler");
  }, []);

  return {
    data: filteredData,
    loading,
    tabs,
    activeTab,
    onTabChange,
    sidebarItems,
    selectedSidebarItem: selectedRole,
    activeRole,
    onSidebarItemClick,
    showSidebar: isAdmin,
    sidebarTitle: "Scheduler",
    sidebarSub: "Manage scheduled work",
    headerIcon: "Calendar",
    headerTitle: "Scheduler",
    headerSub: "Plan and manage scheduled tasks",
    entityName: "Schedule",
    itemName: "schedules",
    tableTitle: isTrashTab ? "Deleted Schedules" : "Scheduled Tasks",
    tableSubtitle: "Manage scheduled tasks and publishing status",
    columns: selectedSection.tabs?.find((tab) => tab.name === activeTab)?.columns || [],
    formFields,
    onFormChange,
    onSubmitForm,
    onDelete,
    onBulkDelete,
    showAddButton: false,
    categoryFilter,
    setCategoryFilter,
    categoriesForRole,
    isAdmin,
    refreshRoleCounts,
    resolveFullSchedule,
    ensureLookups,
  };
};

// Hooks are exported here alongside the CRUD modal for existing feature consumers.
// eslint-disable-next-line react-refresh/only-export-components
export const useLocationCrud = () => {
  const { user: currentUser, role: currentRole } = useCurrentUser();
  const userRole = currentUser || currentRole;
  const isAdmin = isAdminOrDevAdmin(userRole);
  const normalizedRole = low(currentRole);
  const isHr = normalizedRole.includes("hr");
  const isVendor = low(currentRole).includes("vendor");
  const defaultSection = normalizedRole.includes("manager")
    ? "manager"
    : normalizedRole.includes("accountant")
      ? "accountant"
      : isHr
        ? "hr"
        : "vendor";
  const sections = React.useMemo(
    () => DEFAULT_PAGE.find((page) => page.path === "/location")?.layout || [],
    [],
  );
  const [selectedRole, setSelectedRole] = React.useState(isAdmin ? "vendor" : defaultSection);
  const activeRoleKey = isAdmin ? selectedRole : defaultSection;
  const { locations, loading, getLocations, addLocation, editLocation, removeLocation, bulkRemoveLocations } = useLocations();
  const { combinedUsers, usersMap, vendorOptions, hrOptions } = useUserLookup(currentUser, { fetchAll: isAdmin });
  const [activeTab, setActiveTab] = React.useState("all");
  const [otherTabCounts, setOtherTabCounts] = React.useState({});
  const lastMutationAtRef = React.useRef(0);
  const selectedSection = React.useMemo(
    () => sections.find((section) => section.name === activeRoleKey) || sections[0] || {},
    [sections, activeRoleKey],
  );
  const isTrashTab = activeTab === "trash";

  const fetchLocations = React.useCallback(() => {
    getLocations({
      page: 1,
      isDeleted: isTrashTab,
      limit: 500,
      ...(!isAdmin && activeRoleKey ? { role: activeRoleKey } : {}),
    }).catch((err) => {
      showToast(err?.message || "Failed to load locations", "error");
    });
  }, [getLocations, isTrashTab, isAdmin, activeRoleKey]);

  React.useEffect(() => { fetchLocations(); }, [fetchLocations]);

  const getRoleKey = React.useCallback((roleName) => {
    const key = low(roleName);
    return key === "hr" ? "hr" : key;
  }, []);
  const matchesRole = React.useCallback((row, roleName) => {
    const key = getRoleKey(roleName);
    const alias = `${key.charAt(0).toUpperCase()}${key.slice(1)}By`;
    const assignment = row?.[`${key}By`] || row?.[alias];
    if (assignment) return true;
    const rowRole = low(row?.role);
    if (rowRole) return rowRole === key;
    const creator = row?.createdby || row?.createdBy;
    const creatorId = typeof creator === "object"
      ? String(creator?._id?.$oid || creator?._id || creator?.id || creator?.userId || "")
      : String(creator || "");
    const creatorUser = combinedUsers.find((user) =>
      [user?._id?.$oid, user?._id, user?.id, user?.userId]
        .filter(Boolean)
        .some((id) => String(id) === creatorId),
    );
    const creatorRole = low(
      creator?.roleId?.rolename || creator?.rolename || creator?.role ||
      creatorUser?.roleId?.rolename || creatorUser?.rolename || creatorUser?.role || "",
    );
    if (creatorRole.includes(key)) return true;
    const hasAnyAssignee = Boolean(row?.vendorBy || row?.VendorBy || row?.hrBy || row?.HrBy || row?.managerBy || row?.ManagerBy || row?.accountantBy || row?.AccountantBy);
    return !hasAnyAssignee && key === "vendor";
  }, [getRoleKey, combinedUsers]);

  const refreshOtherTabCounts = React.useCallback(() => {
    if (!isAdmin) return;
    getLocationsApi({ page: 1, isDeleted: !isTrashTab, limit: 500 })
      .then((res) => {
        const rows = extractRows(res).rows;
        const next = {};
        sections.forEach((section) => {
          next[section.name] = rows.filter((row) => matchesRole(row, section.name)).length;
        });
        setOtherTabCounts(next);
      })
      .catch(() => {});
  }, [isAdmin, isTrashTab, sections, matchesRole]);

  React.useEffect(() => { refreshOtherTabCounts(); }, [refreshOtherTabCounts]);

  React.useEffect(() => {
    const onRealtime = (event) => {
      if (event?.detail?.entityType !== "Location") return;
      if (Date.now() - lastMutationAtRef.current < 2500) return;
      fetchLocations();
      refreshOtherTabCounts();
    };
    window.addEventListener("realtime-entity-updated", onRealtime);
    return () => window.removeEventListener("realtime-entity-updated", onRealtime);
  }, [fetchLocations, refreshOtherTabCounts]);

  const isAssignedToCurrentUser = React.useCallback((row) => {
    const roleKey = getRoleKey(currentRole || "vendor");
    const alias = `${roleKey.charAt(0).toUpperCase()}${roleKey.slice(1)}By`;
    const explicit = [row?.[`${roleKey}By`], row?.[alias], row?.vendorBy, row?.VendorBy, row?.hrBy, row?.HrBy, row?.managerBy, row?.ManagerBy, row?.accountantBy, row?.AccountantBy].filter(Boolean);
    const refs = explicit.length ? explicit : [row?.createdby, row?.createdBy, row?.createdByName].filter(Boolean);
    return refs.some((ref) => matchesUserIdentity(ref, currentUser));
  }, [getRoleKey, currentRole, currentUser]);

  const data = React.useMemo(() => {
    const scoped = locations.filter((row) => Boolean(row?.isDeleted) === isTrashTab && matchesRole(row, activeRoleKey));
    const list = isAdmin ? scoped : scoped.filter((row) => isAssignedToCurrentUser(row) && isOwnerOrAssignedVendor(row, currentUser));
    return list.map((row) => {
      const createdby = resolveUserRef(row.createdby || row.createdBy || row.creator || row.userId, usersMap, row.createdByName || "") || row.createdby || row.createdBy || null;
      const assignKey = `${activeRoleKey}By`;
      const assignAlias = `${activeRoleKey.charAt(0).toUpperCase()}${activeRoleKey.slice(1)}By`;
      const rawVendor = row?.[assignKey] || row?.[assignAlias] || row.vendorBy || row.VendorBy || row.hrBy || row.HrBy || row.managerBy || row.ManagerBy || row.accountantBy || row.AccountantBy || null;
      const vendorBy = resolveUserRef(rawVendor, usersMap, row.vendorByName || "") || rawVendor;
      return { ...row, createdby, createdBy: createdby, vendorBy };
    });
  }, [locations, isTrashTab, matchesRole, activeRoleKey, isAdmin, isAssignedToCurrentUser, currentUser, usersMap]);

  const roleCounts = React.useMemo(() => {
    const next = {};
    sections.forEach((section) => {
      const currentCount = isAdmin
        ? locations.filter((row) => Boolean(row?.isDeleted) === isTrashTab && matchesRole(row, section.name)).length
        : (section.name === activeRoleKey ? data.length : 0);
      next[section.name] = isTrashTab
        ? { active: isAdmin ? (otherTabCounts[section.name] ?? 0) : 0, trash: currentCount }
        : { active: currentCount, trash: isAdmin ? (otherTabCounts[section.name] ?? 0) : 0 };
    });
    return next;
  }, [sections, isAdmin, locations, isTrashTab, matchesRole, activeRoleKey, data.length, otherTabCounts]);

  const formFields = React.useCallback(
    ({ editingItem }) => getLocationFormFields({
      editingLocation: editingItem,
      vendorOptions,
      hrOptions,
      managerOptions: combinedUsers
        .filter((user) => low(user?.roleId?.rolename || user?.rolename || user?.role).includes("manager"))
        .map((user) => ({ label: user.fullname || user.name || "Manager", value: String(user?._id?.$oid || user?._id || user?.id || "") }))
        .filter((option) => option.value),
      accountantOptions: combinedUsers
        .filter((user) => low(user?.roleId?.rolename || user?.rolename || user?.role).includes("accountant"))
        .map((user) => ({ label: user.fullname || user.name || "Accountant", value: String(user?._id?.$oid || user?._id || user?.id || "") }))
        .filter((option) => option.value),
      sidebarRole: activeRoleKey,
      userRole,
    }),
    [vendorOptions, hrOptions, combinedUsers, activeRoleKey, userRole],
  );

  const onSubmitForm = React.useCallback(async (formData, editingItem) => {
    const id = getId(editingItem);
    try {
      const payload = sanitizeCrudFormData(formData, { userRole, isEditing: Boolean(editingItem), entity: "Locations" });
      const rawImage = Array.isArray(payload.image) ? payload.image[0] : payload.image;
      if (typeof File !== "undefined" && rawImage instanceof File) payload.image = await fileToBase64(rawImage);
      else if (!rawImage) delete payload.image;
      else payload.image = resolveImageVal(rawImage);
      payload.lat = Number(payload.lat);
      payload.lng = Number(payload.lng);
      payload.rating = Number(payload.rating ?? 4.5);
      payload.role = activeRoleKey;
      const assignmentKey = `${activeRoleKey}By`;
      const aliasKey = `${activeRoleKey.charAt(0).toUpperCase()}${activeRoleKey.slice(1)}By`;
      const audited = applyAuditFields(payload, currentUser, Boolean(editingItem), assignmentKey, aliasKey);
      lastMutationAtRef.current = Date.now();
      await (id ? editLocation(id, audited) : addLocation(audited));
      showToast(`Location ${id ? "updated" : "created"} successfully!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to save location", "error");
    }
  }, [userRole, currentUser, activeRoleKey, editLocation, addLocation]);

  const onDelete = React.useCallback(async (row) => {
    const id = getId(row);
    if (!id) return;
    try {
      const permanent = Boolean(row?.isDeleted);
      lastMutationAtRef.current = Date.now();
      await removeLocation(id, permanent);
      if (!permanent && !isTrashTab) {
        setOtherTabCounts((prev) => ({ ...prev, [activeRoleKey]: (prev[activeRoleKey] ?? 0) + 1 }));
      }
      showToast(permanent ? "Location permanently deleted" : "Location moved to trash", "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete location", "error");
    }
  }, [removeLocation, isTrashTab, activeRoleKey]);

  const onBulkDelete = React.useCallback(async (ids, isTrash) => {
    try {
      lastMutationAtRef.current = Date.now();
      await bulkRemoveLocations({ ids, permanent: Boolean(isTrash) });
      if (!isTrash && !isTrashTab) {
        setOtherTabCounts((prev) => ({ ...prev, [activeRoleKey]: (prev[activeRoleKey] ?? 0) + ids.length }));
      }
      showToast(`${ids.length} location(s) deleted`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete locations", "error");
    }
  }, [bulkRemoveLocations, isTrashTab, activeRoleKey]);

  const sidebarItems = React.useMemo(
    () => isAdmin ? sections.map((section) => ({
      key: section.name,
      name: section.layoutSidebar || section.title,
      title: section.title,
      icon: section.icon,
      count: roleCounts[section.name]?.active || 0,
    })) : [],
    [isAdmin, sections, roleCounts],
  );
  const activeRoleCount = isAdmin
    ? (roleCounts[activeRoleKey]?.active ?? (isTrashTab ? 0 : data.length))
    : (isTrashTab ? 0 : data.length);
  const tabs = React.useMemo(
    () => (selectedSection.tabs || [])
      .filter((tab) => (!tab.adminOnly && tab.name !== "trash" && tab.name !== "documents") || isAdmin)
      .map((tab) => ({
        ...tab,
        value: tab.name,
        count: tab.name === "trash" ? (roleCounts[activeRoleKey]?.trash || 0) : activeRoleCount,
      })),
    [selectedSection, isAdmin, roleCounts, activeRoleKey, activeRoleCount],
  );

  const onSidebarItemClick = React.useCallback((item) => {
    const section = sections.find((candidate) => candidate.name === (item?.key || item?.name));
    if (!section) return;
    setSelectedRole(section.name);
    setActiveTab("all");
  }, [sections]);

  const onTabChange = React.useCallback((nextTab) => {
    setActiveTab(typeof nextTab === "string" ? nextTab : nextTab?.value || nextTab?.name || "all");
  }, []);

  return {
    data,
    loading,
    activeTab,
    onTabChange,
    tabs,
    sidebarItems,
    selectedSidebarItem: activeRoleKey,
    onSidebarItemClick,
    showSidebar: isAdmin,
    sidebarTitle: "Map Explorer",
    sidebarSub: "Barasingha Developer",
    headerIcon: "MapPin",
    headerTitle: "Map Explorer",
    headerSub: "Browse curated destinations, water activities, guided tours, and live map pins",
    formFields,
    onSubmitForm,
    onDelete,
    onBulkDelete,
    showAddButton: !isVendor,
    entityName: "Location",
    itemName: "locations",
    tabCounts: { all: activeRoleCount, documents: activeRoleCount, trash: roleCounts[activeRoleKey]?.trash || 0 },
  };
};

const HR_OFFER_ELIGIBLE = new Set(["Selected", "Offer Sent", "Hired"]);
const HR_SUMMARY_KEYS = [
  { key: "total", label: "Total" },
  { key: "Applied", label: "Applied" },
  { key: "Interview", label: "Interview" },
  { key: "Selected", label: "Selected" },
  { key: "Offer Sent", label: "Offer Sent" },
  { key: "Hired", label: "Hired" },
];
const parseCsvRows = (text = "") => {
  const lines = String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const splitLine = (line) => {
    const out = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
      else if (ch === '"') inQuotes = !inQuotes;
      else if (ch === "," && !inQuotes) { out.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };
  const headers = splitLine(lines[0]).map((h) => h.toLowerCase());
  return lines.slice(1).map((line) => {
    const vals = splitLine(line);
    return headers.reduce((acc, h, idx) => { acc[h] = vals[idx] ?? ""; return acc; }, {});
  });
};
const buildCandidateCsv = (rows = []) => {
  const esc = (v) => {
    const s = String(v ?? "");
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const headers = ["Company", "Full Name", "Email", "Phone", "Position", "Salary", "Stage", "Active", "Created Date"];
  const body = rows.map((r) => [
    r.companyName || "",
    r.fullName || r.employeeName || "",
    r.email || "",
    r.phone || r.mobile || "",
    r.position || r.designation || "",
    r.expectedSalary ?? r.salary ?? 0,
    r.stage || "Applied",
    r.isActive !== false ? "Yes" : "No",
    r.createdAt || "",
  ].map(esc).join(","));
  return `\uFEFF${headers.join(",")}\r\n${body.join("\r\n")}\r\n`;
};
const totalOf = (res) =>
  res.status === "fulfilled"
    ? Number(res.value?.data?.total ?? res.value?.total ?? (Array.isArray(res.value?.data) ? res.value.data.length : 0))
    : 0;
const readSelectVal = (v, fb = "all") => (typeof v === "object" ? v?.value ?? v?.target?.value ?? fb : v || fb);

// eslint-disable-next-line react-refresh/only-export-components
export const useHrCrud = () => {
  const [selectedKey, setSelectedKey] = React.useState("company");
  const [activeTab, setActiveTab] = React.useState("Overview");
  const [companyFilter, setCompanyFilter] = React.useState("all");
  const [stageFilter, setStageFilter] = React.useState("all");
  const [offerModal, setOfferModal] = React.useState(null);
  const [offerNote, setOfferNote] = React.useState("");
  const [offerBusy, setOfferBusy] = React.useState(false);
  const [exportingCsv, setExportingCsv] = React.useState(false);
  const lastMutationAtRef = React.useRef(0);
  const [counts, setCounts] = React.useState({ companies: 0, candidates: 0, offerLetters: 0, cmpTrash: 0, empTrash: 0 });

  const { companies, loading: cmpLoading, getCompanies, addCompany, editCompany, removeCompany, bulkRemoveCompanies } = useCompanies();
  const { employees, loading: empLoading, getEmployees, addEmployee, editEmployee, removeEmployee, bulkRemoveEmployees } = useEmployees();

  const isCompany = selectedKey === "company";
  const isOffers = selectedKey === "offer-letters";
  const isTrash = low(activeTab) === "trash";

  const refreshAll = React.useCallback(() => {
    Promise.allSettled([
      getCompanies({ page: 1, limit: 500, isDeleted: isCompany && isTrash }),
      getEmployees({ page: 1, limit: 500, isDeleted: !isCompany && isTrash }),
      ...(isCompany && !isTrash ? [getCompaniesApi({ page: 1, limit: 1, isDeleted: true })] : []),
      ...(!isCompany && !isTrash ? [getEmployeesApi({ page: 1, limit: 1, isDeleted: true })] : []),
    ]).then((res) => {
      const cmpItems = res[0].status === "fulfilled" ? (res[0].value?.items || []) : null;
      const empItems = res[1].status === "fulfilled" ? (res[1].value?.items || []) : null;
      setCounts((prev) => ({
        companies: !(isCompany && isTrash) && cmpItems ? cmpItems.filter((c) => !c.isDeleted).length : prev.companies,
        candidates: !(!isCompany && isTrash) && empItems ? empItems.filter((e) => !e.isDeleted).length : prev.candidates,
        offerLetters: !(!isCompany && isTrash) && empItems ? empItems.filter((e) => !e.isDeleted && (e.stage === "Offer Sent" || e.stage === "Hired")).length : prev.offerLetters,
        cmpTrash: isCompany && !isTrash && res[2] ? totalOf(res[2]) : isCompany && isTrash && cmpItems ? cmpItems.length : prev.cmpTrash,
        empTrash: !isCompany && !isTrash && res[2] ? totalOf(res[2]) : !isCompany && isTrash && empItems ? empItems.length : prev.empTrash,
      }));
    });
  }, [getCompanies, getEmployees, isCompany, isTrash]);

  React.useEffect(() => { refreshAll(); }, [refreshAll]);

  React.useEffect(() => {
    const onRealtime = (e) => {
      if (!["Company", "Employee"].includes(e?.detail?.entityType)) return;
      if (Date.now() - lastMutationAtRef.current < 2500) return;
      refreshAll();
    };
    window.addEventListener("realtime-entity-updated", onRealtime);
    return () => window.removeEventListener("realtime-entity-updated", onRealtime);
  }, [refreshAll]);

  const activeCompanies = React.useMemo(() => companies.filter((c) => !c.isDeleted), [companies]);
  const companyMap = React.useMemo(
    () => new Map(activeCompanies.map((c) => [String(getId(c)), c.companyName || c.name || ""])),
    [activeCompanies],
  );
  const companyOptions = React.useMemo(
    () => activeCompanies.map((c) => ({ label: c.companyName || c.name || "Company", value: String(getId(c)) })).filter((o) => o.value),
    [activeCompanies],
  );

  const openRecruitment = React.useCallback((cmp) => {
    setCompanyFilter(String(getId(cmp) || "all"));
    setStageFilter("all");
    setSelectedKey("recruitment");
    setActiveTab("Overview");
  }, []);

  const handleStageChange = React.useCallback(async (row, stage) => {
    const id = getId(row);
    if (!id || !stage) return;
    try {
      lastMutationAtRef.current = Date.now();
      await editEmployee(id, { stage });
      showToast(`Stage updated to ${stage}`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to update stage", "error");
    }
  }, [editEmployee]);

  const openOfferPreview = React.useCallback((row) => {
    setOfferNote(row.offerNote || "");
    setOfferModal(row);
  }, []);

  const handleSendOffer = React.useCallback(async (markHired = false) => {
    const id = getId(offerModal);
    if (!id) return;
    setOfferBusy(true);
    try {
      lastMutationAtRef.current = Date.now();
      if (markHired) {
        await editEmployee(id, { stage: "Hired", offerNote });
      } else {
        await sendCandidateOfferApi(id, { offerNote });
        await getEmployees({ page: 1, limit: 500, isDeleted: !isCompany && isTrash });
      }
      setOfferModal(null);
      showToast(markHired ? "Candidate marked as Hired" : "Offer letter sent", "success");
    } catch (err) {
      showToast(err?.response?.data?.message || err?.message || "Offer action failed", "error");
    } finally {
      setOfferBusy(false);
    }
  }, [offerModal, offerNote, editEmployee, getEmployees, isCompany, isTrash]);

  const companyScopedCandidates = React.useMemo(
    () => employees
      .filter((e) => Boolean(e.isDeleted) === isTrash && (companyFilter === "all" || String(e.companyId) === String(companyFilter)))
      .map((e) => ({
        ...e,
        companyName: companyMap.get(String(e.companyId)) || e.companyName || "-",
      })),
    [employees, isTrash, companyFilter, companyMap],
  );

  const stageCounts = React.useMemo(() => {
    const map = { total: companyScopedCandidates.length };
    RECRUITMENT_STAGES.forEach((s) => { map[s] = 0; });
    companyScopedCandidates.forEach((c) => { map[c.stage || "Applied"] = (map[c.stage || "Applied"] || 0) + 1; });
    return map;
  }, [companyScopedCandidates]);

  const data = React.useMemo(() => {
    if (isCompany) return companies.filter((c) => Boolean(c.isDeleted) === isTrash);
    return companyScopedCandidates.filter((e) => {
      if (isOffers) return e.stage === "Offer Sent" || e.stage === "Hired";
      return stageFilter === "all" || e.stage === stageFilter;
    });
  }, [isCompany, companies, isTrash, companyScopedCandidates, isOffers, stageFilter]);

  const columns = React.useMemo(() => {
    if (isCompany) return isTrash ? hrCompanyTrashColumns : [];
    if (isTrash) return hrCandidateTrashColumns;
    if (isOffers) {
      return getHrOfferColumns((row) => (
        <Button text="View Offer" version="v2" bg="primary" variant="outline" border="primary" onClick={() => openOfferPreview(row)} />
      ));
    }
    return getHrRecruitmentColumns({
      renderStage: (row) => (
        <div onClick={(e) => e.stopPropagation()} style={{ minWidth: 145 }}>
          <Fields
            type="select"
            value={row.stage || "Applied"}
            options={RECRUITMENT_STAGES.map((s) => ({ label: s, value: s }))}
            onChange={(val) => handleStageChange(row, readSelectVal(val, row.stage))}
          />
        </div>
      ),
      renderOffer: (row) => (
        HR_OFFER_ELIGIBLE.has(row.stage)
          ? <Button text={row.stage === "Selected" ? "Send Offer" : "View Offer"} version="v2" bg="primary" variant="outline" border="primary" onClick={() => openOfferPreview(row)} />
          : <span className="mini-text text-gray">Select first</span>
      ),
    });
  }, [isCompany, isTrash, isOffers, handleStageChange, openOfferPreview]);

  const filterFields = React.useMemo(() => {
    if (isCompany || isTrash) return [];
    return [
      {
        name: "companyId",
        type: "select",
        label: "Company",
        options: [{ label: "All companies", value: "all" }, ...companyOptions],
        value: companyFilter,
        onChange: (v) => setCompanyFilter(readSelectVal(v)),
      },
      ...(!isOffers ? [{
        name: "stage",
        type: "select",
        label: "Stage",
        options: [{ label: "All stages", value: "all" }, ...RECRUITMENT_STAGES.map((s) => ({ label: s, value: s }))],
        value: stageFilter,
        onChange: (v) => setStageFilter(readSelectVal(v)),
      }] : []),
    ];
  }, [isCompany, isTrash, isOffers, companyOptions, companyFilter, stageFilter]);

  const formFields = React.useCallback(
    ({ editingItem }) => (
      isCompany
        ? getCompanyFormFields({ editingCompany: editingItem })
        : getCandidateFormFields({
            editingCandidate: editingItem,
            companyOptions,
            defaultCompanyId: companyFilter !== "all" ? companyFilter : "",
          })
    ),
    [isCompany, companyOptions, companyFilter],
  );

  const onSubmitForm = React.useCallback(async (fd, editingItem) => {
    const id = getId(editingItem);
    try {
      lastMutationAtRef.current = Date.now();
      await (isCompany ? (id ? editCompany(id, fd) : addCompany(fd)) : (id ? editEmployee(id, fd) : addEmployee(fd)));
      showToast(`${isCompany ? "Company" : "Candidate"} ${id ? "updated" : "saved"}`, "success");
    } catch (err) {
      showToast(err?.message || "Save failed", "error");
    }
  }, [isCompany, editCompany, addCompany, editEmployee, addEmployee]);

  const onDelete = React.useCallback(async (row) => {
    const id = getId(row);
    if (!id) return;
    try {
      lastMutationAtRef.current = Date.now();
      const permanent = Boolean(row?.isDeleted);
      await (isCompany ? removeCompany(id, permanent) : removeEmployee(id, permanent));
      if (!permanent && !isTrash) {
        setCounts((prev) => ({
          ...prev,
          ...(isCompany ? { cmpTrash: prev.cmpTrash + 1 } : { empTrash: prev.empTrash + 1 }),
        }));
      }
      showToast(permanent ? "Permanently deleted" : "Moved to trash", "success");
    } catch (err) {
      showToast(err?.message || "Delete failed", "error");
    }
  }, [isCompany, removeCompany, removeEmployee, isTrash]);

  const onBulkDelete = React.useCallback(async (ids, permanent) => {
    try {
      lastMutationAtRef.current = Date.now();
      await (isCompany ? bulkRemoveCompanies({ ids, permanent: Boolean(permanent) }) : bulkRemoveEmployees({ ids, permanent: Boolean(permanent) }));
      if (!permanent && !isTrash) {
        setCounts((prev) => ({
          ...prev,
          ...(isCompany ? { cmpTrash: prev.cmpTrash + ids.length } : { empTrash: prev.empTrash + ids.length }),
        }));
      }
      showToast(`${ids.length} item(s) deleted`, "success");
    } catch (err) {
      showToast(err?.message || "Bulk delete failed", "error");
    }
  }, [isCompany, bulkRemoveCompanies, bulkRemoveEmployees, isTrash]);

  const onBulkUpload = React.useCallback(async (fileOrCsv) => {
    const isBinary = (typeof File !== "undefined" && fileOrCsv instanceof File) || (typeof Blob !== "undefined" && fileOrCsv instanceof Blob);
    const fd = new FormData();
    if (isBinary) fd.append("file", fileOrCsv);
    try {
      const res = await bulkUploadEmployeesApi(isBinary ? fd : { csv: String(fileOrCsv || "") });
      const summary = res?.data || res || {};
      const created = Number(summary.createdCount ?? 0);
      showToast(`${created || "Candidates"} uploaded successfully`, "success");
      refreshAll();
      return res;
    } catch (err) {
      const status = err?.status || err?.response?.status;
      if (status && status !== 404 && status !== 405 && status !== 501) throw err;
      const csvText = typeof fileOrCsv?.text === "function" ? await fileOrCsv.text() : String(fileOrCsv || "");
      const parsed = parseCsvRows(csvText);
      if (!parsed.length) throw new Error("CSV file has no candidate rows", { cause: err });
      const nameToId = new Map(activeCompanies.map((c) => [low(c.companyName || c.name), String(getId(c))]));
      let createdCount = 0;
      for (const row of parsed) {
        const fullName = row["full name"] || row.fullname || row.name || row.employeename || "";
        const designation = row.position || row.designation || "";
        if (!fullName || !designation) continue;
        const rawCompany = row.company || row.companyid || "";
        const companyId = companyMap.has(rawCompany)
          ? rawCompany
          : nameToId.get(low(rawCompany)) || (companyFilter !== "all" ? companyFilter : activeCompanies[0] && String(getId(activeCompanies[0]))) || "";
        const stageVal = RECRUITMENT_STAGES.find((s) => low(s) === low(row.stage)) || (isOffers ? "Offer Sent" : "Applied");
        await addEmployee({
          ...(companyId ? { companyId } : {}),
          employeeName: fullName,
          email: row.email || "",
          mobile: row.phone || row.mobile || "",
          designation,
          salary: Number(row.salary) || 0,
          stage: stageVal,
          isActive: row.active ? low(row.active) !== "no" && low(row.active) !== "false" : true,
        });
        createdCount += 1;
      }
      if (!createdCount) throw new Error("No valid candidate rows found (Full Name and Position are required)", { cause: err });
      showToast(`${createdCount} candidate(s) uploaded successfully`, "success");
      refreshAll();
      return { createdCount };
    }
  }, [activeCompanies, companyMap, companyFilter, isOffers, addEmployee, refreshAll]);

  const onExportCsv = React.useCallback(async () => {
    if (exportingCsv || !data.length) return;
    setExportingCsv(true);
    try {
      let blob;
      try {
        const payload = await exportEmployeesCsvApi({
          isDeleted: isTrash,
          ...(companyFilter !== "all" ? { companyId: companyFilter } : {}),
          ...(isOffers ? { stage: "Offer Sent,Hired" } : stageFilter !== "all" ? { stage: stageFilter } : {}),
        });
        if (payload instanceof Blob && payload.size > 0 && !payload.type.includes("json") && !payload.type.includes("html")) blob = payload;
        else if (typeof payload === "string" && payload.includes(",")) blob = new Blob([payload], { type: "text/csv;charset=utf-8;" });
      } catch {
        // Fallback to client-side CSV export of visible rows
      }
      if (!blob) blob = new Blob([buildCandidateCsv(data)], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${isOffers ? "offer-letters" : "candidates"}${isTrash ? "-trash" : ""}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast(`${isOffers ? "Offer letters" : "Candidates"} CSV exported`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to export CSV", "error");
    } finally {
      setExportingCsv(false);
    }
  }, [exportingCsv, data, isTrash, companyFilter, isOffers, stageFilter]);

  const renderCardBody = React.useCallback((item) => {
    const contact = [item.email, item.phone].filter(Boolean).join(" · ");
    const sig = [item.signatoryName, item.signatoryTitle].filter(Boolean).join(", ");
    return (
      <div className="mt-8 flex flex-column gap-8">
        {contact && <p className="mini-text text-gray line-clamp1">{contact}</p>}
        {sig && <p className="mini-text text-dark line-clamp1">Signatory: {sig}</p>}
        <div className="flex items-center gap-6">
          <Badge size="sm" theme="info" text={`${item.candidateCount || 0} candidates`} />
          <Badge size="sm" theme="success" text={`${item.hiredCount || 0} hired`} />
        </div>
        <div onClick={(e) => e.stopPropagation()} className="mt-4">
          <Button text="Open recruitment" version="v2" bg="primary" color="white" onClick={() => openRecruitment(item)} />
        </div>
      </div>
    );
  }, [openRecruitment]);

  const offerCompany = offerModal?.companyObj || activeCompanies.find((c) => String(getId(c)) === String(offerModal?.companyId)) || {};

  const activeEmpList = React.useMemo(() => employees.filter((e) => !e.isDeleted), [employees]);
  const liveOfferCount = React.useMemo(
    () => activeEmpList.filter((e) => e.stage === "Offer Sent" || e.stage === "Hired").length,
    [activeEmpList],
  );
  const companyCount = isCompany && isTrash ? counts.companies : activeCompanies.length;
  const candidateCount = !isCompany && isTrash ? counts.candidates : activeEmpList.length;
  const offerCount = !isCompany && isTrash ? counts.offerLetters : liveOfferCount;

  return {
    pagePath: "/management/hr",
    showSidebar: true,
    selectedSidebarItem: selectedKey,
    onSidebarItemClick: (item) => { setSelectedKey(item?.key || "company"); setActiveTab("Overview"); },
    sidebarCounts: { company: companyCount, recruitment: candidateCount, "offer-letters": offerCount },
    activeTab,
    onTabChange: setActiveTab,
    tabCounts: {
      overview: isOffers ? offerCount : undefined,
      trash: isCompany ? counts.cmpTrash : counts.empTrash,
    },
    entityName: isCompany ? "Company" : "Candidate",
    addBtnText: isCompany ? "Add Company" : "Add Candidate",
    itemName: isCompany ? "companies" : "candidates",
    showAddButton: !isOffers,
    showBulkAdd: !isCompany && !isTrash,
    onBulkUpload: !isCompany && !isTrash ? onBulkUpload : undefined,
    bulkUploadFormat: !isCompany && !isTrash ? BULK_UPLOAD_FORMATS.Candidate : null,
    onExportCsv: !isCompany ? onExportCsv : undefined,
    exportingCsv,
    filterFields,
    showFilterBar: filterFields.length > 0,
    hasActiveFilters: companyFilter !== "all" || stageFilter !== "all",
    onClearAllFilters: () => { setCompanyFilter("all"); setStageFilter("all"); },
    data,
    columns,
    loading: isCompany ? cmpLoading : empLoading,
    showCards: isCompany && !isTrash,
    renderCardBody,
    showTable: !isCompany || isTrash,
    maxVisibleColumns: 7,
    formFields,
    onSubmitForm,
    onDelete,
    onBulkDelete,
    tableTitle: isTrash ? `Deleted ${isCompany ? "Companies" : "Candidates"}` : isOffers ? "Offer Letters" : "Recruitment Pipeline",
    isCompany,
    isOffers,
    isTrash,
    summaryKeys: HR_SUMMARY_KEYS,
    stageCounts,
    offerModal,
    setOfferModal,
    offerNote,
    setOfferNote,
    offerBusy,
    handleSendOffer,
    offerCompany,
  };
};

export const CrudModal = React.memo(({
  isOpen, onClose, entityName = "Item", editingItem = null, activeTab, title, description,
  fields, formFields, onFormChange, onSubmit, submitText, loading = false,
  size = "sm", type = "sidebar", placement = "right", col = "1", children,
}) => {
  const editingId = getId(editingItem);
  const isEditing = Boolean(editingId);
  const prefill = editingItem && !isEditing ? editingItem : null;
  const resolvedFields = React.useMemo(() => {
    if (!isOpen) return [];
    const src = fields ?? formFields;
    return typeof src === "function" ? src({ editingItem: isEditing ? editingItem : null, prefill, activeTab, entityName }) : src || [];
  }, [isOpen, fields, formFields, editingItem, isEditing, prefill, activeTab, entityName]);

  if (!isOpen || !resolvedFields.length) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title || (isEditing ? `Edit ${entityName}` : `Add New ${entityName}`)} description={description} size={size} type={type} placement={placement} footer={null}>
      {children}
      <FormBuilder key={isEditing ? `${editingId}` : "new-crud-item"} fields={resolvedFields} submitType="json" onChange={onFormChange} onSubmit={(fd) => { onSubmit?.(fd, isEditing ? editingItem : null); onClose?.(); }} submitText={submitText || (isEditing ? `Update ${entityName}` : `Save ${entityName}`)} isSubmitting={loading} col={col} />
    </Modal>
  );
});
CrudModal.displayName = "CrudModal";

export default CrudModal;
