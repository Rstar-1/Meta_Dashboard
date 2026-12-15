import React from "react";
import Modal from "../../common/Modal";
import FormBuilder from "../FormBuilder";
import { getRolesApi } from "../../../api/endpoints/roleApi";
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
  ROLE_CONFIGS,
  fileToBase64,
  getDefaultRoleAccess,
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

  const loadRoles = React.useCallback(() => {
    getRoles({ isDeleted: false, limit: 100 })
      .then((res) => { if (res?.roles) setCachedRoles(res.roles); })
      .catch(() => {});
  }, [getRoles]);

  React.useEffect(() => { loadRoles(); }, [loadRoles]);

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
      await (id ? editRole(id, payload) : addRole(payload));
      loadRoles();
      showToast(`Role ${id ? "updated" : "created"} successfully!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to save role", "error");
    }
  }, [addRole, editRole, loadRoles, roleConfigs]);

  const onDelete = React.useCallback(async (row) => {
    const id = getId(row);
    if (!id) return;
    try {
      await removeRole(id, Boolean(row?.isDeleted));
      loadRoles();
      showToast(`Role "${row.rolename || row.name}" deleted!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete role", "error");
    }
  }, [removeRole, loadRoles]);

  const onBulkDelete = React.useCallback(async (ids, isTrash) => {
    try {
      await bulkRemoveRoles({ ids, permanent: Boolean(isTrash) });
      loadRoles();
      showToast(`${ids.length} role(s) deleted!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete roles", "error");
    }
  }, [bulkRemoveRoles, loadRoles]);

  return { data: roles, loading, formFields, onFormChange, onSubmitForm, onDelete, onBulkDelete };
};

// eslint-disable-next-line react-refresh/only-export-components
export const useUserCrud = () => {
  const { users, loading, getUsers, addUser, editUser, removeUser, bulkRemoveUsers } = useUsers();
  const { roles, getRoles } = useRoles();
  const [selectedRole, setSelectedRole] = React.useState("all");
  const [activeTab, setActiveTab] = React.useState("all-users");
  const [allActiveUsers, setAllActiveUsers] = React.useState([]);

  const refreshCounts = React.useCallback(() => {
    getUsersApi({ isDeleted: false, limit: "all" })
      .then((res) => setAllActiveUsers(extractRows(res).rows))
      .catch(() => {});
  }, []);

  const fetchUsers = React.useCallback(() => {
    const isTrash = low(activeTab) === "trash";
    getUsers({ isDeleted: isTrash, limit: "all", ...(selectedRole !== "all" ? { role: selectedRole } : {}) }).catch(() => {});
  }, [getUsers, activeTab, selectedRole]);

  React.useEffect(() => {
    getRoles({ isDeleted: false, limit: 100 }).catch(() => {});
    getRolesApi({ isDeleted: false, limit: 100 }).catch(() => {});
    refreshCounts();
  }, [getRoles, refreshCounts]);

  React.useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const activeRoles = React.useMemo(() => roles.filter((r) => !r.isDeleted), [roles]);

  const sidebarItems = React.useMemo(() => [
    { key: "all", name: "All Users", title: "All Users", description: "Manage All Users information", icon: "Customers", count: allActiveUsers.length },
    ...activeRoles.map((r) => {
      const key = low(r.rolename || r.name);
      const label = formatRoleLabel(r.rolename || r.name);
      return {
        key,
        name: label,
        title: `${label} Users`,
        description: `Manage ${label} users and account access`,
        icon: key === "admin" ? "Lock" : "Users",
        count: allActiveUsers.filter((u) => low(u.roleId?.rolename || u.rolename || u.role) === key).length,
      };
    }),
  ], [activeRoles, allActiveUsers]);

  const roleOptions = React.useMemo(
    () => activeRoles.map((r) => ({ label: formatRoleLabel(r.rolename || r.name), value: low(r.rolename || r.name) })),
    [activeRoles],
  );

  const formFields = React.useCallback(
    ({ editingItem }) => getUserFormFields({ editingUser: editingItem, roleOptions, defaultRole: selectedRole !== "all" ? selectedRole : undefined }),
    [roleOptions, selectedRole],
  );

  const onSubmitForm = React.useCallback(async (fd, editingItem) => {
    const id = getId(editingItem);
    const matchedRole = activeRoles.find((r) => low(r.rolename || r.name) === low(fd.role));
    const payload = { ...fd, ...(matchedRole?._id ? { roleId: matchedRole._id } : {}) };
    if (id && !payload.password) delete payload.password;
    const rawImg = Array.isArray(payload.image) ? payload.image[0] : payload.image;
    if (typeof File !== "undefined" && rawImg instanceof File) payload.image = await fileToBase64(rawImg);
    else if (!rawImg) delete payload.image;
    else payload.image = resolveImageVal(rawImg);

    try {
      await (id ? editUser(id, payload) : addUser(payload));
      fetchUsers();
      refreshCounts();
      showToast(`User ${id ? "updated" : "created"} successfully!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to save user", "error");
    }
  }, [activeRoles, addUser, editUser, fetchUsers, refreshCounts]);

  const onDelete = React.useCallback(async (row) => {
    const id = getId(row);
    if (!id) return;
    try {
      await removeUser(id, Boolean(row?.isDeleted));
      fetchUsers();
      refreshCounts();
      showToast(row.isDeleted ? `User "${row.fullname}" removed permanently!` : `User "${row.fullname}" moved to trash!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete user", "error");
    }
  }, [removeUser, fetchUsers, refreshCounts]);

  const onBulkDelete = React.useCallback(async (ids, isTrash) => {
    try {
      await bulkRemoveUsers({ ids, permanent: Boolean(isTrash) });
      fetchUsers();
      refreshCounts();
      showToast(`${ids.length} user(s) ${isTrash ? "removed permanently" : "moved to trash"}!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete users", "error");
    }
  }, [bulkRemoveUsers, fetchUsers, refreshCounts]);

  const onSidebarItemClick = React.useCallback((item) => setSelectedRole(low(item?.key || "all")), []);

  return {
    data: users,
    loading,
    sidebarItems,
    selectedSidebarItem: selectedRole,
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
  React.useEffect(() => {
    handleFetch({ page, limit: 100, isDeleted: catalogTab === "trash" });
  }, [handleFetch, catalogSection, catalogTab, page]);

  const sidebarItems = React.useMemo(
    () => sections.map((s) => ({ key: s.name, name: s.layoutSidebar || s.title, title: s.title, description: s.description, icon: s.icon || "Box", count: sidebarCounts[s.name] ?? 0 })),
    [sections, sidebarCounts],
  );

  const onSidebarItemClick = React.useCallback((item) => {
    const next = sections.find((s) => low(s.name) === low(item?.key || item?.name)) || sections[0];
    setSectionKey(next?.name || "product");
    setActiveTab(next?.tabs?.[0]?.name || "all");
    setLeadCategory(null);
    setSelectedVendor(null);
    setSelectedCategoryId(null);
  }, [sections, setLeadCategory, setSelectedVendor, setSelectedCategoryId]);

  const onTabChange = React.useCallback((nextTab) => {
    const rawKey = activeSection.tabs?.find((t) => (TAB_MAP[low(t.name)] || low(t.name)) === low(nextTab))?.name || nextTab;
    setActiveTab(rawKey);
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
  const { schedules, loading, getSchedules, addSchedule, editSchedule, removeSchedule, bulkRemoveSchedules } = useSchedules();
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
  const [lookups, setLookups] = React.useState({ productCategories: [], blogCategories: [], products: [] });
  const [roleCounts, setRoleCounts] = React.useState({});
  const activeRole = isAdmin
    ? SCHEDULE_ROLES.find((role) => low(role) === selectedRole) || "Vendor"
    : roleName;
  const selectedSection = React.useMemo(
    () => sections.find((section) => section.name === selectedRole) || sections[0] || {},
    [sections, selectedRole],
  );
  const categoriesForRole = SCHEDULE_CATEGORIES[activeRole] || SCHEDULE_CATEGORIES.Vendor;
  const isTrashTab = activeTab === "trash";

  React.useEffect(() => {
    let active = true;
    Promise.allSettled([
      getProductCategoriesApi({ page: 1, limit: 500, isDeleted: false }),
      getBlogCategoriesApi({ page: 1, limit: 500, isDeleted: false }),
      getProductsApi({ page: 1, limit: 100, isDeleted: false, isActive: true }),
    ]).then((results) => {
      if (!active) return;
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
      if (results.some((result) => result.status === "rejected")) {
        showToast("Some scheduler form options could not be loaded", "error");
      }
    });
    return () => { active = false; };
  }, []);

  const refreshRoleCounts = React.useCallback(() => {
    if (!isAdmin) return;
    Promise.allSettled([
      getSchedulesApi({ page: 1, limit: 500, isDeleted: false }),
      getSchedulesApi({ page: 1, limit: 500, isDeleted: true }),
    ]).then(([activeResult, trashResult]) => {
      const activeRows = activeResult.status === "fulfilled" ? extractRows(activeResult.value).rows : [];
      const trashRows = trashResult.status === "fulfilled" ? extractRows(trashResult.value).rows : [];
      if (activeResult.status === "rejected" || trashResult.status === "rejected") {
        showToast("Some scheduler counts could not be refreshed", "error");
      }
      const counts = {};
      SCHEDULE_ROLES.forEach((role) => {
        const key = role.toLowerCase();
        counts[key] = {
          active: activeRows.filter((item) => low(item.role) === key).length,
          trash: trashRows.filter((item) => low(item.role) === key).length,
        };
      });
      setRoleCounts(counts);
    });
  }, [isAdmin]);

  React.useEffect(() => { refreshRoleCounts(); }, [refreshRoleCounts]);

  const fetchSchedules = React.useCallback(() => {
    getSchedules({
      page: 1,
      limit: !isAdmin || activeTab === "documents" || isTrashTab ? 500 : 200,
      isDeleted: isTrashTab,
      role: activeRole,
    }).catch((err) => showToast(err?.message || "Failed to load scheduler items", "error"));
  }, [getSchedules, isAdmin, activeTab, isTrashTab, activeRole]);

  React.useEffect(() => { fetchSchedules(); }, [fetchSchedules]);

  React.useEffect(() => {
    const onRealtime = (event) => {
      const entity = event?.detail?.entityType;
      if (entity && entity !== "Schedule") return;
      fetchSchedules();
      refreshRoleCounts();
    };
    window.addEventListener("realtime-entity-updated", onRealtime);
    return () => window.removeEventListener("realtime-entity-updated", onRealtime);
  }, [fetchSchedules, refreshRoleCounts]);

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
    const availableCategories = SCHEDULE_CATEGORIES[role] || SCHEDULE_CATEGORIES.Vendor;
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
      const availableCategories = SCHEDULE_CATEGORIES[role] || SCHEDULE_CATEGORIES.Vendor;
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
    refreshRoleCounts,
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
  const { locations, loading, getLocations, addLocation, editLocation, removeLocation, bulkRemoveLocations } = useLocations();
  const { combinedUsers, usersMap, vendorOptions, hrOptions } = useUserLookup(currentUser);
  const [activeTab, setActiveTab] = React.useState("all");
  const [roleCounts, setRoleCounts] = React.useState({});
  const selectedSection = React.useMemo(
    () => sections.find((section) => section.name === selectedRole) || sections[0] || {},
    [sections, selectedRole],
  );
  const isTrashTab = activeTab === "trash";

  const fetchLocations = React.useCallback(() => {
    getLocations({ page: 1, isDeleted: isTrashTab, limit: 500 }).catch((err) => {
      showToast(err?.message || "Failed to load locations", "error");
    });
  }, [getLocations, isTrashTab]);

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
    return creatorRole.includes(key);
  }, [getRoleKey, combinedUsers]);

  const refreshRoleCounts = React.useCallback(() => {
    if (!isAdmin) return;
    Promise.all([
      getLocationsApi({ page: 1, isDeleted: false, limit: 500 }),
      getLocationsApi({ page: 1, isDeleted: true, limit: 500 }),
    ]).then(([activeResponse, trashResponse]) => {
      const activeRows = extractRows(activeResponse).rows;
      const trashRows = extractRows(trashResponse).rows;
      const next = {};
      sections.forEach((section) => {
        next[section.name] = {
          active: activeRows.filter((row) => matchesRole(row, section.name)).length,
          trash: trashRows.filter((row) => matchesRole(row, section.name)).length,
        };
      });
      setRoleCounts(next);
    }).catch((err) => {
      showToast(err?.message || "Failed to load location counts", "error");
    });
  }, [isAdmin, sections, matchesRole]);

  React.useEffect(() => { refreshRoleCounts(); }, [refreshRoleCounts]);

  const isAssignedToCurrentUser = React.useCallback((row) => {
    const roleKey = getRoleKey(currentRole || "vendor");
    const alias = `${roleKey.charAt(0).toUpperCase()}${roleKey.slice(1)}By`;
    const explicit = [row?.[`${roleKey}By`], row?.[alias], row?.vendorBy, row?.VendorBy, row?.hrBy, row?.HrBy].filter(Boolean);
    const refs = explicit.length ? explicit : [row?.createdby, row?.createdBy, row?.createdByName].filter(Boolean);
    return refs.some((ref) => matchesUserIdentity(ref, currentUser));
  }, [getRoleKey, currentRole, currentUser]);

  const data = React.useMemo(() => {
    const scoped = locations.filter((row) => matchesRole(row, selectedRole));
    const list = isAdmin ? scoped : scoped.filter((row) => isAssignedToCurrentUser(row) && isOwnerOrAssignedVendor(row, currentUser));
    return list.map((row) => {
      const createdby = resolveUserRef(row.createdby || row.createdBy || row.creator || row.userId, usersMap, row.createdByName || "") || row.createdby || row.createdBy || null;
      const vendorBy = resolveUserRef(row.vendorBy || row.VendorBy || row.hrBy || row.HrBy, usersMap, row.vendorByName || "") || row.vendorBy || row.VendorBy || null;
      return { ...row, createdby, createdBy: createdby, vendorBy };
    });
  }, [locations, matchesRole, selectedRole, isAdmin, isAssignedToCurrentUser, currentUser, usersMap]);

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
      sidebarRole: selectedRole,
      userRole,
    }),
    [vendorOptions, hrOptions, combinedUsers, selectedRole, userRole],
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
      const assignmentKey = `${selectedRole}By`;
      const aliasKey = `${selectedRole.charAt(0).toUpperCase()}${selectedRole.slice(1)}By`;
      const audited = applyAuditFields(payload, currentUser, Boolean(editingItem), assignmentKey, aliasKey);
      await (id ? editLocation(id, audited) : addLocation(audited));
      fetchLocations();
      refreshRoleCounts();
      showToast(`Location ${id ? "updated" : "created"} successfully!`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to save location", "error");
    }
  }, [userRole, currentUser, selectedRole, editLocation, addLocation, fetchLocations, refreshRoleCounts]);

  const onDelete = React.useCallback(async (row) => {
    const id = getId(row);
    if (!id) return;
    try {
      await removeLocation(id, Boolean(row?.isDeleted));
      fetchLocations();
      refreshRoleCounts();
      showToast("Location moved to trash", "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete location", "error");
    }
  }, [removeLocation, fetchLocations, refreshRoleCounts]);

  const onBulkDelete = React.useCallback(async (ids, isTrash) => {
    try {
      await bulkRemoveLocations({ ids, permanent: Boolean(isTrash) });
      fetchLocations();
      refreshRoleCounts();
      showToast(`${ids.length} location(s) deleted`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete locations", "error");
    }
  }, [bulkRemoveLocations, fetchLocations, refreshRoleCounts]);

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
  const activeRoleCount = roleCounts[selectedRole]?.active ?? (isTrashTab ? 0 : data.length);
  const tabs = React.useMemo(
    () => (selectedSection.tabs || [])
      .filter((tab) => (!tab.adminOnly && tab.name !== "trash" && tab.name !== "documents") || isAdmin)
      .map((tab) => ({
        ...tab,
        value: tab.name,
        count: tab.name === "trash" ? roleCounts[selectedRole]?.trash || 0 : activeRoleCount,
      })),
    [selectedSection, isAdmin, roleCounts, selectedRole, activeRoleCount],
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
    selectedSidebarItem: selectedRole,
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
    tabCounts: { all: activeRoleCount, documents: activeRoleCount, trash: roleCounts[selectedRole]?.trash || 0 },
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
