import React from "react";
import Modal from "../../common/Modal";
import FormBuilder from "../FormBuilder";
import { getRolesApi } from "../../../api/endpoints/roleApi";
import { getUsersApi } from "../../../api/endpoints/userApi";
import { useRoles } from "../../../feature/roleSlice";
import { useUsers } from "../../../feature/userSlice";
import {
  COUNT_APIS,
  extractRows,
  isOwnerOrAssignedVendor,
  useCatalogSection,
} from "../../../feature/useCatalogSection";
import {
  DEFAULT_PAGE,
  ROLE_CONFIGS,
  fileToBase64,
  getDefaultRoleAccess,
  getPermissionsForPages,
  getRoleFormFields,
  getUserFormFields,
  resolveImageVal,
  resolveRoleAccessConfig,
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

export const useVendorCrud = (initialSectionKey) => {
  const { user: currentUser, role: currentRole } = useCurrentUser();
  const isAdmin = React.useMemo(() => low(currentRole).includes("admin"), [currentRole]);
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

  const refreshSidebarCounts = React.useCallback(() => {
    Promise.allSettled(
      Object.entries(COUNT_APIS).map(([secKey, apiFn]) =>
        apiFn({ page: 1, limit: isAdmin ? 100 : 500, isDeleted: false }).then((res) => {
          const { rows, total } = extractRows(res);
          const count = isAdmin ? total : rows.filter((r) => isOwnerOrAssignedVendor(r, currentUser)).length;
          const sidebarKey = Object.keys(SECTION_MAP).find((k) => SECTION_MAP[k] === secKey);
          return [sidebarKey, count];
        }),
      ),
    ).then((results) => {
      const next = {};
      results.forEach((r) => { if (r.status === "fulfilled" && r.value[0]) next[r.value[0]] = r.value[1]; });
      setSidebarCounts(next);
    });
  }, [isAdmin, currentUser]);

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

  const { handleFetch, page, setLeadCategory } = catalog;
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
  }, [sections, setLeadCategory]);

  const onTabChange = React.useCallback((nextTab) => {
    const rawKey = activeSection.tabs?.find((t) => (TAB_MAP[low(t.name)] || low(t.name)) === low(nextTab))?.name || nextTab;
    setActiveTab(rawKey);
    setLeadCategory(null);
  }, [activeSection.tabs, setLeadCategory]);

  const onFormChange = React.useCallback((name) => {
    if (name === "__reset__") setLeadCategory(null);
  }, [setLeadCategory]);

  const onSubmitForm = React.useCallback(async (fd, editingItem) => {
    const id = getId(editingItem);
    try {
      const payload = await catalog.transformPayload(fd, { editingItem, basePayload: fd });
      await (id ? catalog.handleEdit(id, payload) : catalog.handleAdd(payload));
      handleFetch({ page, limit: 100, isDeleted: catalogTab === "trash" });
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
      handleFetch({ page, limit: 100, isDeleted: catalogTab === "trash" });
      showToast(row?.isDeleted ? "Removed permanently!" : "Moved to trash!", "success");
    } catch (err) {
      showToast(err?.message || "Failed to delete item", "error");
    }
  }, [catalog, handleFetch, page, catalogTab]);

  const onBulkDelete = React.useCallback(async (ids, isTrash) => {
    try {
      await catalog.handleBulkDelete({ ids, permanent: Boolean(isTrash) });
      handleFetch({ page, limit: 100, isDeleted: catalogTab === "trash" });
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
  };
};

export const CrudModal = React.memo(({
  isOpen, onClose, entityName = "Item", editingItem = null, activeTab, title, description,
  fields, formFields, onFormChange, onSubmit, submitText, loading = false,
  size = "sm", type = "sidebar", placement = "right", col = "1", children,
}) => {
  const resolvedFields = React.useMemo(() => {
    if (!isOpen) return [];
    const src = fields ?? formFields;
    return typeof src === "function" ? src({ editingItem, activeTab, entityName }) : src || [];
  }, [isOpen, fields, formFields, editingItem, activeTab, entityName]);

  if (!isOpen || !resolvedFields.length) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title || (editingItem ? `Edit ${entityName}` : `Add New ${entityName}`)} description={description} size={size} type={type} placement={placement} footer={null}>
      {children}
      <FormBuilder key={editingItem ? `${getId(editingItem)}` : "new-crud-item"} fields={resolvedFields} submitType="json" onChange={onFormChange} onSubmit={(fd) => { onSubmit?.(fd, editingItem); onClose?.(); }} submitText={submitText || (editingItem ? `Update ${entityName}` : `Save ${entityName}`)} isSubmitting={loading} col={col} />
    </Modal>
  );
});
CrudModal.displayName = "CrudModal";

export default CrudModal;
