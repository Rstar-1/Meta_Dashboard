import React from "react";
import { useNavigate, useLocation } from "react-router-dom";

import Container from "../../common/Container";
import Button from "../../common/Button";
import Tab from "../../common/Tab";
import Icon from "../../common/Icon";
import Table from "../../common/Table";
import Modal from "../../common/Modal";
import Skeleton from "../../common/Skeleton";
import Fields from "../../forms/Fields";
import FormBuilder from "../../forms/FormBuilder";
import {
  DEFAULT_PAGE,
  STATUS_OPTIONS,
  ROLE_ACCESS_CONFIG,
  getPermissionsForPages,
} from "../../../utils/apiData";
import {
  canAccessPage,
  useCurrentUser,
  fileToBase64,
  isAdminOrDevAdmin,
  canPerformAction,
  isFullAccess,
  showToast,
} from "../../../utils";
import { useRoles } from "../../../feature/roleSlice";
import { registerApi } from "../../../api";

const ITEMS_PER_PAGE = 5;

const GENERIC_PALETTE = [
  "var(--primary)",
  "var(--success)",
  "var(--secondary)",
  "var(--info)",
  "var(--danger)",
  "var(--warning)",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#10b981",
];

const CATEGORY_COLORS = {
  Dashboard: "#1e74db",
  "System Users": "#6366f1",
  "System & Users": "#6366f1",
  Roles: "#10b981",
  Profile: "#f59e0b",
  Logs: "#06b6d4",
  Active: "#10b981",
  Inactive: "#ef4444",
};

const ROLE_CONFIG_LIST = Array.isArray(ROLE_ACCESS_CONFIG)
  ? ROLE_ACCESS_CONFIG
  : Object.entries(ROLE_ACCESS_CONFIG || {}).map(([page, permissions]) => ({
    page,
    label: page,
    permissions: Array.isArray(permissions) ? permissions : [],
  }));

const getPublishedStatusField = (editingItem, userRole) => {
  if (!isAdminOrDevAdmin(userRole)) return null;
  return {
    name: "isActive",
    label: "Published Status",
    type: "switch",
    defaultValue:
      editingItem?.isActive !== undefined ? Boolean(editingItem.isActive) : true,
  };
};

const sanitizeIsActive = (formData = {}, { userRole, isEditing = false } = {}) => {
  if (!isAdminOrDevAdmin(userRole)) {
    return isEditing && formData.isActive !== undefined ? Boolean(formData.isActive) : false;
  }
  return formData.isActive !== undefined
    ? Boolean(formData.isActive === true || formData.isActive === "true")
    : true;
};

const buildUserFormFields = ({ editingUser, roleOptions = [], userRole } = {}) => {
  const statusField = getPublishedStatusField(editingUser, userRole);
  const currentRole =
    editingUser?.roleId?.rolename?.toLowerCase?.() ||
    editingUser?.roleId?.name?.toLowerCase?.() ||
    editingUser?.rolename?.toLowerCase?.() ||
    editingUser?.role ||
    roleOptions[0]?.value ||
    "user";

  return [
    {
      name: "fullname",
      label: "Full Name",
      type: "text",
      defaultValue: editingUser ? editingUser.fullname || editingUser.name || "" : "",
      placeholder: "e.g. Raj Shetye",
      validation: { required: true },
    },
    {
      name: "email",
      label: "Email Address",
      type: "email",
      defaultValue: editingUser?.email || "",
      placeholder: "e.g. raj@example.com",
      validation: { required: true, email: true },
    },
    {
      name: "mobile",
      label: "Mobile Number",
      type: "tel",
      defaultValue: editingUser?.mobile || "",
      placeholder: "e.g. 9876543210",
      validation: { required: true, mobile: true },
    },
    {
      name: "image",
      label: "Profile Image",
      type: "dragfile",
      accept: "image/*",
      multiple: false,
      defaultValue: editingUser ? editingUser.image || editingUser.avatar || "" : [],
    },
    ...(!editingUser
      ? [
        {
          name: "password",
          label: "Password",
          type: "password",
          placeholder: "Create password",
          validation: { required: true, minLength: 6 },
        },
      ]
      : []),
    {
      name: "role",
      label: "User Role",
      type: "select",
      options: roleOptions,
      defaultValue: currentRole,
      validation: { required: true },
    },
    ...(statusField ? [statusField] : []),
  ];
};

const buildRoleFormFields = ({
  editingRole,
  permissionOptions = [],
  pageOptions = [],
  selectedPages,
  selectedPermissions,
  onPagesChange,
  onPermissionsChange,
  userRole,
} = {}) => {
  const statusField = getPublishedStatusField(editingRole, userRole);
  return [
    {
      name: "rolename",
      label: "Role Name",
      type: "text",
      defaultValue: editingRole ? editingRole.rolename || editingRole.name || "" : "",
      placeholder: "e.g. Operations Manager",
      validation: { required: true },
    },
    {
      name: "pages",
      label: "Allowed Pages",
      type: "multiselect",
      options: pageOptions,
      value: selectedPages ?? (editingRole?.pages?.length ? editingRole.pages : ["Full_Access"]),
      onChange: onPagesChange,
    },
    {
      name: "permissions",
      label: "Permissions",
      type: "multiselect",
      options: permissionOptions,
      value:
        selectedPermissions ??
        (editingRole?.permissions?.length ? editingRole.permissions : ["Full_Access"]),
      onChange: onPermissionsChange,
    },
    ...(statusField ? [statusField] : []),
  ];
};

const resolveItemCount = (item, sidebarCounts, activeTab, data = []) => {
  if (!item) return undefined;
  if (typeof item.count === "number") return item.count;

  if (sidebarCounts && typeof sidebarCounts === "object") {
    const keys = [
      item.status,
      item.level,
      item.role,
      item.name,
      item.name?.toLowerCase().includes("active") && !item.name?.toLowerCase().includes("inactive")
        ? "active"
        : null,
      item.name?.toLowerCase().includes("inactive") ? "inactive" : null,
    ]
      .filter(Boolean)
      .map((k) => String(k).toLowerCase().trim());

    for (const k of keys) {
      if (typeof sidebarCounts[k] === "number") return sidebarCounts[k];
      if (activeTab && typeof sidebarCounts[activeTab]?.[k] === "number") {
        return sidebarCounts[activeTab][k];
      }
    }
    if (keys.includes("all") && typeof sidebarCounts.total === "number") return sidebarCounts.total;
  }

  if (Array.isArray(data) && data.length > 0) {
    const nameLow = String(item.name || "").toLowerCase();
    const statusLow = String(item.status || "").toLowerCase();
    if (statusLow === "active" || (nameLow.includes("active") && !nameLow.includes("inactive"))) {
      return data.filter((d) => d.isActive !== false && !d.isDeleted).length;
    }
    if (statusLow === "inactive" || nameLow.includes("inactive")) {
      return data.filter((d) => d.isActive === false && !d.isDeleted).length;
    }
    if (statusLow === "all" || nameLow.includes("all")) {
      return data.filter((d) => !d.isDeleted).length;
    }
  }
  return undefined;
};

const getActiveCreatorId = (currentUser) =>
  currentUser?._id ||
  currentUser?.id ||
  currentUser?.userId ||
  currentUser?.creatorId ||
  currentUser?.adminId ||
  undefined;

const useTableState = ({ initialTab = "all", initialCategory = "All", sidebarData = null } = {}) => {
  const [activeTab, setActiveTab] = React.useState(initialTab);
  const [prevInitialCat, setPrevInitialCat] = React.useState(initialCategory);
  const [selectedCategory, setSelectedCategory] = React.useState(
    () => sidebarData?.items?.[0]?.name || initialCategory,
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [currentPage, setCurrentPage] = React.useState(1);
  const [selectedIds, setSelectedIds] = React.useState([]);

  if (prevInitialCat !== initialCategory) {
    setPrevInitialCat(initialCategory);
    setSelectedCategory(sidebarData?.items?.[0]?.name || initialCategory);
  }

  const handleSearchChange = React.useCallback((value) => {
    setSearchQuery(typeof value === "string" ? value : value?.target?.value || "");
    setCurrentPage(1);
  }, []);

  const handlePageChange = React.useCallback((page) => setCurrentPage(page), []);

  const handleStatusFilterChange = React.useCallback((value) => {
    setStatusFilter(typeof value === "string" ? value : value?.target?.value || "all");
    setCurrentPage(1);
  }, []);

  const handleSidebarItemClick = React.useCallback((itemOrName) => {
    const name =
      typeof itemOrName === "string"
        ? itemOrName
        : itemOrName?.name || itemOrName?.role || itemOrName?.status || "";
    setSelectedCategory(name);
    setCurrentPage(1);
    setSelectedIds([]);
  }, []);

  const handleTabChange = React.useCallback((tabValue) => {
    setActiveTab(typeof tabValue === "string" ? tabValue : tabValue?.value || "all");
    setCurrentPage(1);
    setSelectedIds([]);
  }, []);

  const handleSelectRow = React.useCallback((rowOrId) => {
    const id = typeof rowOrId === "object" ? rowOrId?.id || rowOrId?._id : rowOrId;
    if (!id) return;
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  }, []);

  const handleSelectAll = React.useCallback((listOrChecked) => {
    if (Array.isArray(listOrChecked)) {
      const allIds = listOrChecked.map((it) => it.id || it._id).filter(Boolean);
      setSelectedIds((prev) => (prev.length === allIds.length && allIds.length > 0 ? [] : allIds));
    } else if (listOrChecked === false) {
      setSelectedIds([]);
    }
  }, []);

  const resetFilters = React.useCallback(() => {
    setStatusFilter("all");
    setSearchQuery("");
    setSelectedCategory(initialCategory);
    setCurrentPage(1);
    setSelectedIds([]);
  }, [initialCategory]);

  return {
    activeTab,
    setActiveTab,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    statusFilter,
    currentPage,
    setCurrentPage,
    selectedIds,
    setSelectedIds,
    handleSearchChange,
    handlePageChange,
    handleStatusFilterChange,
    handleSidebarItemClick,
    handleTabChange,
    handleSelectRow,
    handleSelectAll,
    resetFilters,
  };
};

// Filter bar fields grid (keeps the exact MainLayout filter drawer UI)
const FilterForm = React.memo(({ fields = [], cols = 4, gap = "gap-12", className = "" }) => (
  <div className={`grid-cols-${cols} sm-grid-cols-1 ${gap} ${className}`.trim()}>
    {Array.isArray(fields) &&
      fields.map((field, idx) => {
        if (!field) return null;
        const {
          type = "select",
          label,
          placeholder,
          options = [],
          value,
          onChange,
          name,
          id,
          className: fieldClassName,
          wrapperClassName,
          disabled,
          ...rest
        } = field;

        return (
          <Fields
            key={name || id || idx}
            type={type}
            name={name}
            label={label}
            placeholder={placeholder}
            options={options}
            value={value}
            onChange={onChange}
            className={fieldClassName}
            wrapperClassName={wrapperClassName}
            disabled={disabled}
            {...rest}
          />
        );
      })}
  </div>
));
FilterForm.displayName = "FilterForm";

const CategoryItem = React.memo(({ cat, selectedItem, onClick, isCollapsed }) => {
  const sel = String(selectedItem || "").toLowerCase();
  const isActive =
    Boolean(sel) &&
    [cat.name, cat.role, cat.status, cat.label]
      .filter(Boolean)
      .some((val) => String(val).toLowerCase() === sel);

  return (
    <div
      onClick={onClick}
      className={`flex items-center rounded-5 cursor-pointer ${isCollapsed ? "justify-center py-4" : "justify-between p-12"
        } ${isActive ? "bg-forth text-dark font-600" : "text-gray font-500"}`}
      title={isCollapsed ? cat.name : ""}
    >
      <div className="flex items-center gap-8">
        <div
          className={`${isCollapsed ? 'icon-lg' : 'icon'} rounded-5`}
          style={{
            backgroundColor:
              cat.color || CATEGORY_COLORS[cat.name] || CATEGORY_COLORS[cat.status],

          }}
        >
          {cat.icon ? (
            <Icon name={cat.icon} width="14" height="14" stroke="#ffffff" strokeWidth="2.5" />
          ) : (
            <p className="small-text text-white font-400">{cat.name?.charAt(0)?.toUpperCase()}</p>
          )}
        </div>
        {!isCollapsed && <p className="small-text line-clamp1">{cat.name || cat.label}</p>}
      </div>
      {!isCollapsed && typeof cat.count === "number" && (
        <p className={`mini-text ${isActive ? "text-secondary font-500" : "text-gray"}`}>
          {cat.count.toLocaleString()}
        </p>
      )}
    </div>
  );
});
CategoryItem.displayName = "CategoryItem";

const MainLayoutSidebar = React.memo(
  ({ sidebarTitle, items, selectedItem, isCollapsed, onToggleCollapse, onItemClick }) => (
    <aside
      className={`${isCollapsed ? "w-5" : "w-20 px-10"} bg-white py-6 bordr h-full overflow-y-auto overflow-x-hidden`}
      style={{
        transition: "width 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
        flexShrink: 0,
        minWidth: isCollapsed ? 60 : 240,
        boxSizing: "border-box",
      }}
    >
      <div>
        <div
          className={`flex items-center mt-6 mb-12 ${isCollapsed ? "justify-center" : "justify-between"
            }`}
        >
          {!isCollapsed && (
            <div>
              <h4 className="mid-text text-dark font-600 text-muted uppercase">{sidebarTitle}</h4>
              <p className="mini-text text-gray font-400 capitalize">Barasingha Developer</p>
            </div>
          )}
          <Button
            onClick={onToggleCollapse}
            bg="tertiary"
            color="gray"
            colorHover="dark"
            version="icon"
            icon={isCollapsed ? "ChevronRight" : "ChevronLeft"}
            title={`${isCollapsed ? "Expand" : "Collapse"} ${sidebarTitle}`}
            className='p-13'
          />
        </div>
        <div className="grid-cols-1 gap-4">
          {items.map((item, idx) => (
            <CategoryItem
              key={item.name || item.role || item.status || idx}
              cat={item}
              selectedItem={selectedItem}
              onClick={() => onItemClick(item)}
              isCollapsed={isCollapsed}
            />
          ))}
        </div>
      </div>
    </aside>
  ),
);
MainLayoutSidebar.displayName = "MainLayoutSidebar";

const MainLayoutHeader = React.memo(
  ({
    headerIcon,
    headerTitle,
    headerSub,
    quickAction,
    quickStyle,
    showTabControls,
    tabs,
    activeTab,
    onTabChange,
    filterDescription,
    filterInputs,
    hasActiveFilters,
    onClearAllFilters,
    showFilters,
    onToggleFilters,
  }) => {
    const showFilterControls =
      showTabControls &&
      activeTab !== "Analytic" &&
      (filterDescription || filterInputs || hasActiveFilters);

    return (
      <div className="sticky top-0 left-0 w-full z-99">
        <div className="flex items-center justify-between bg-white px-14 py-9 bordb">
          <div className="flex items-center gap-12">
            {headerIcon && (
              <div className="bg-light-primary text-primary rounded-5 icon-lg">
                {typeof headerIcon === "string" ? (
                  <Icon name={headerIcon} width="18" height="18" />
                ) : (
                  headerIcon
                )}
              </div>
            )}
            <div>
              <h2 className="headmini-text text-dark font-500">{headerTitle}</h2>
              {headerSub && <p className="mini-text text-gray">{headerSub}</p>}
            </div>
          </div>
          {quickAction && (
            <div className="text-right" style={quickStyle}>
              {quickAction}
            </div>
          )}
        </div>

        {showTabControls && (
          <div className="bg-white bordb">
            {tabs?.length > 0 && <Tab tabs={tabs} activeTab={activeTab} onChange={onTabChange} />}

            {showFilterControls && (
              <div>
                <div className="flex items-center justify-between py-12 px-12 bg-white">
                  <p className="small-text text-gray">{filterDescription}</p>
                  <div className="flex items-center gap-8">
                    {filterInputs && (
                      <Button
                        version="v2"
                        bg={showFilters ? "secondary" : "white"}
                        color={showFilters ? "white" : "secondary"}
                        border="secondary"
                        onClick={onToggleFilters}
                        className="flex items-center gap-4"
                      >
                        <Icon name="Filter" width="12" height="12" strokeWidth="2.5" className="mr-4" />
                        {showFilters ? "Hide Filters" : "Filters"}
                      </Button>
                    )}
                    {hasActiveFilters && String(activeTab).toLowerCase() !== "trash" && (
                      <Button
                        version="v2"
                        bg="forth"
                        color="gray"
                        onClick={onClearAllFilters}
                        className="flex items-center gap-4"
                      >
                        <Icon name="Close" width="12" height="12" strokeWidth="2.5" className="mr-4" />
                        Clear Filters
                      </Button>
                    )}
                  </div>
                </div>

                {showFilters && filterInputs && (
                  <div className="p-12 bordh bg-forth">{filterInputs}</div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  },
);
MainLayoutHeader.displayName = "MainLayoutHeader";

const ModalFormSkeleton = React.memo(({ cols = "1", fieldCount = 4 }) => {
  const isTwoCol = String(cols) === "2" || cols === 2;
  const count = isTwoCol
    ? Math.max(6, fieldCount || 6)
    : Math.min(Math.max(3, fieldCount || 3), 6);

  return (
    <div className="w-full flex flex-column gap-16 py-10" style={{ minHeight: "260px" }}>
      <div className={isTwoCol ? "grid-cols-2 gap-16" : "grid-cols-1 gap-14"}>
        {Array.from({ length: count }).map((_, idx) => (
          <div key={idx} className="flex flex-column gap-6">
            <Skeleton
              width={["30%", "38%", "26%", "34%", "42%"][idx % 5]}
              height="14px"
              borderRadius="4px"
            />
            <Skeleton
              width="100%"
              height={isTwoCol && (idx === 4 || idx === 5) ? "90px" : "42px"}
              borderRadius="6px"
            />
          </div>
        ))}
      </div>
      <div className="flex justify-center mt-14">
        <Skeleton width="150px" height="40px" borderRadius="6px" />
      </div>
    </div>
  );
});
ModalFormSkeleton.displayName = "ModalFormSkeleton";

const MainLayout = React.memo(
  ({
    sidebarTitle,
    sidebarData,
    sidebarItems = [],
    sidebarCounts,
    selectedSidebarItem,
    onSidebarItemClick,
    showSidebar,
    userRole,

    headerIcon,
    headerTitle,
    headerSub,
    quickAction,
    quickStyle,
    showTabControls = true,
    tabs = [],
    activeTab: controlledActiveTab,
    onTabChange: controlledOnTabChange,
    filterDescription = "",
    filterInputs,
    hasActiveFilters: controlledHasActiveFilters,
    onClearAllFilters: controlledOnClearAllFilters,
    defaultShowFilters = false,

    entityName = "Item",
    itemName,
    data,
    columns,
    total,
    itemsPerPage = ITEMS_PER_PAGE,
    loading = false,
    tableTitle,
    tableSubtitle,
    searchPlaceholder,
    maxVisibleColumns = 5,
    minWidth = "1050px",
    collapsible = true,
    showTable = true,
    emptyAction,

    filterFields,
    extraFilters,
    showStatusFilter = true,
    onClearFilters,

    onFetch,
    onAdd,
    onEdit,
    onDelete,
    onBulkDelete,
    onView,
    onAddOpen,
    onEditOpen,
    getFormFields,
    formFields: staticFormFields,
    formSubmitType = "json",
    formCols = "1",
    transformPayload,
    onSubmit,

    showModal = true,
    modalTitle,
    modalSize = "sm",
    modalType = "sidebar",
    modalPlacement = "right",
    customModal,
    addBtnText,
    showAddButton = true,
    extraQuickActions,

    viewTitle,
    editTitle,
    deleteTitle,

    children,
    childrenPlacement = "beforeTable",

    currentPage: controlledPage,
    onPageChange: controlledOnPageChange,
    searchQuery: controlledSearch,
    onSearchChange: controlledOnSearchChange,
    selectedRows: controlledSelectedRows,
    onSelectRow: controlledOnSelectRow,
    onSelectAll: controlledOnSelectAll,
    isModalOpen: controlledIsModalOpen,
    onCloseModal: controlledOnCloseModal,
    editingItem: controlledEditingItem,
  }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(true);
    const [showFilters, setShowFilters] = React.useState(defaultShowFilters);
    const [internalIsModalOpen, setInternalIsModalOpen] = React.useState(false);
    const [internalEditingItem, setInternalEditingItem] = React.useState(null);
    const [isFormSubmitting, setIsFormSubmitting] = React.useState(false);

    const isModalOpen =
      controlledIsModalOpen !== undefined ? controlledIsModalOpen : internalIsModalOpen;
    const editingItem =
      controlledEditingItem !== undefined ? controlledEditingItem : internalEditingItem;

    const { role: currentRole, user: currentUser, isAdmin } = useCurrentUser();
    const { roles, getRoles, fetchRoles: fetchRolesList } = useRoles();

    const isPrivilegedUser = React.useMemo(() => {
      const roleStr = String(currentRole || currentUser?.role || currentUser?.rolename || "")
        .toLowerCase()
        .trim();
      return Boolean(
        isAdmin ||
        isAdminOrDevAdmin(currentRole || currentUser) ||
        roleStr.includes("admin") ||
        isFullAccess(currentUser?.permissions || currentUser?.pages),
      );
    }, [currentRole, currentUser, isAdmin]);

    const effectiveIsAdmin = Boolean(
      isPrivilegedUser ||
      (userRole && (String(userRole).toLowerCase().includes("admin") || isFullAccess(userRole))),
    );

    const loggedInUserRoleName = React.useMemo(
      () =>
        String(
          currentUser?.rolename || currentUser?.role || currentUser?.roleId?.rolename || currentRole || "",
        ).trim(),
      [currentUser, currentRole],
    );
    const loggedInUserRoleKey = React.useMemo(
      () => loggedInUserRoleName.toLowerCase(),
      [loggedInUserRoleName],
    );
    const loggedInUserRoleId = React.useMemo(
      () => currentUser?.roleId?._id || currentUser?.roleId || null,
      [currentUser],
    );
    const loggedInRole = loggedInUserRoleKey || "guest";
    const activeRole =
      userRole && userRole !== "admin" ? userRole : currentUser || currentRole || loggedInRole;

    React.useEffect(() => {
      if (entityName === "User") {
        const loader = fetchRolesList || getRoles;
        loader?.({ isDeleted: false, limit: 100 });
      }
    }, [entityName, fetchRolesList, getRoles]);

    const dynamicRoleOptions = React.useMemo(() => {
      if (entityName === "User" && !isPrivilegedUser && loggedInUserRoleKey) {
        const displayName =
          loggedInUserRoleName.charAt(0).toUpperCase() + loggedInUserRoleName.slice(1);
        return [{ label: displayName, value: loggedInUserRoleKey }];
      }
      const map = new Map();
      (roles || []).forEach((r) => {
        if (r.isDeleted) return;
        const name = String(r.rolename || r.role || r.name || "").trim();
        const val = name.toLowerCase();
        if (val && !map.has(val)) {
          map.set(val, name.charAt(0).toUpperCase() + name.slice(1));
        }
      });
      return Array.from(map.entries()).map(([value, label]) => ({ label, value }));
    }, [roles, entityName, isPrivilegedUser, loggedInUserRoleKey, loggedInUserRoleName]);

    const rolePageOptions = React.useMemo(
      () => ROLE_CONFIG_LIST.map((it) => ({ label: it.label || it.page, value: it.page })),
      [],
    );

    const rolePermissionOptions = React.useMemo(() => {
      const list = [];
      ROLE_CONFIG_LIST.forEach((item) => {
        (item.permissions || []).forEach((perm) => {
          if (perm && !list.some((o) => o.value === perm)) {
            list.push({ label: perm, value: perm });
          }
        });
      });
      return list;
    }, []);

    const [roleFilter, setRoleFilter] = React.useState("all");
    const [permissionFilter, setPermissionFilter] = React.useState("all");
    const [userRoleFilter, setUserRoleFilter] = React.useState(() =>
      !isPrivilegedUser && loggedInUserRoleKey && loggedInUserRoleKey !== "vendor"
        ? loggedInUserRoleKey
        : "all",
    );
    const [userCategory, setUserCategory] = React.useState(() =>
      !isPrivilegedUser && loggedInUserRoleName
        ? loggedInUserRoleKey === "vendor"
          ? "My Users"
          : `${loggedInUserRoleName.charAt(0).toUpperCase() + loggedInUserRoleName.slice(1)} Users`
        : "All Users",
    );
    const [roleSelectedPages, setRoleSelectedPages] = React.useState(null);
    const [roleSelectedPermissions, setRoleSelectedPermissions] = React.useState(null);

    const handleRolePagesChange = React.useCallback((newPages) => {
      let pagesArr = Array.isArray(newPages) ? newPages : [newPages].filter(Boolean);
      if (pagesArr.length > 1 && pagesArr.includes("Full_Access")) {
        pagesArr =
          pagesArr[0] === "Full_Access"
            ? pagesArr.filter((p) => p !== "Full_Access")
            : ["Full_Access"];
      }
      setRoleSelectedPages(pagesArr);
      setRoleSelectedPermissions(getPermissionsForPages(pagesArr));
    }, []);

    const handleRolePermissionsChange = React.useCallback((newPerms) => {
      setRoleSelectedPermissions(Array.isArray(newPerms) ? newPerms : [newPerms].filter(Boolean));
    }, []);

    const handleModalFormChange = React.useCallback(
      (name, value) => {
        if (entityName === "Role") {
          if (name === "pages") handleRolePagesChange(value);
          else if (name === "permissions") handleRolePermissionsChange(value);
        }
      },
      [entityName, handleRolePagesChange, handleRolePermissionsChange],
    );

    const userSidebarItems = React.useMemo(() => {
      if (entityName !== "User") return null;

      if (!isPrivilegedUser && loggedInUserRoleKey) {
        const displayName =
          loggedInUserRoleKey === "vendor"
            ? "My Users"
            : `${loggedInUserRoleName.charAt(0).toUpperCase() + loggedInUserRoleName.slice(1)} Users`;
        return [
          {
            name: displayName,
            role: loggedInUserRoleKey === "vendor" ? "all" : loggedInUserRoleKey,
            color: GENERIC_PALETTE[0],
            icon: "Users",
            count: total || (Array.isArray(data) ? data.length : 0),
          },
        ];
      }

      const counts = (Array.isArray(data) ? data : []).reduce((acc, u) => {
        const rKey = String(u.role || u.rolename || "").toLowerCase();
        if (rKey) acc[rKey] = (acc[rKey] || 0) + 1;
        return acc;
      }, {});

      const list = [
        {
          name: "All Users",
          role: "all",
          color: GENERIC_PALETTE[0],
          icon: "Users",
          count: total || (Array.isArray(data) ? data.length : 0),
        },
      ];
      const seen = new Set();

      (roles || []).forEach((r, idx) => {
        if (r.isDeleted) return;
        const rName = String(r.rolename || r.name || r.role || "").trim();
        const rKey = rName.toLowerCase();
        if (!rKey || seen.has(rKey)) return;
        seen.add(rKey);

        const displayName = rName.charAt(0).toUpperCase() + rName.slice(1);
        const assignedCount =
          r.usersassigned > 0 ? r.usersassigned : r.count > 0 ? r.count : counts[rKey] || 0;

        list.push({
          name: displayName,
          role: rKey,
          color: r.color || GENERIC_PALETTE[(idx + 1) % GENERIC_PALETTE.length],
          icon: "Users",
          count: assignedCount,
        });
      });

      return list;
    }, [entityName, isPrivilegedUser, loggedInUserRoleKey, loggedInUserRoleName, total, data, roles]);

    const sanitizedTabs = React.useMemo(() => {
      if (!Array.isArray(tabs)) return [];
      if (effectiveIsAdmin) return tabs;
      return tabs.filter((t) => (t?.value || "").toLowerCase() !== "trash");
    }, [tabs, effectiveIsAdmin]);

    const defaultInitialTab =
      controlledActiveTab ||
      (sanitizedTabs[0]?.value || sanitizedTabs[0]?.name || "all");
    const defaultInitialCategory =
      selectedSidebarItem ||
      (entityName === "User" ? userCategory : sidebarData?.items?.[0]?.name) ||
      "All";

    const tableState = useTableState({
      initialTab: defaultInitialTab,
      initialCategory: defaultInitialCategory,
      sidebarData,
    });

    const activeTab =
      controlledActiveTab !== undefined ? controlledActiveTab : tableState.activeTab;
    const activePage =
      controlledPage !== undefined ? controlledPage : tableState.currentPage;
    const activeSearch =
      controlledSearch !== undefined ? controlledSearch : tableState.searchQuery;
    const activeStatus = tableState.statusFilter;
    const activeSelectedIds =
      controlledSelectedRows !== undefined ? controlledSelectedRows : tableState.selectedIds;

    React.useEffect(() => {
      if (!effectiveIsAdmin && String(activeTab).toLowerCase() === "trash") {
        const fallback = sanitizedTabs?.[0]?.value || sanitizedTabs?.[0]?.name || "all";
        if (controlledOnTabChange) controlledOnTabChange(fallback);
        else tableState.setActiveTab(fallback);
      } else if (
        sanitizedTabs?.length > 0 &&
        !sanitizedTabs.some((t) => (t?.value || t?.name) === activeTab)
      ) {
        const fallback = sanitizedTabs[0]?.value || sanitizedTabs[0]?.name;
        if (fallback) {
          if (controlledOnTabChange) controlledOnTabChange(fallback);
          else tableState.setActiveTab(fallback);
        }
      }
    }, [effectiveIsAdmin, activeTab, controlledOnTabChange, tableState, sanitizedTabs]);

    const entityConfig = React.useMemo(() => {
      switch (entityName) {
        case "Role":
          return {
            showSidebar: showSidebar !== undefined ? showSidebar : false,
            sidebarTitle: sidebarTitle || "Roles",
            tableTitle: tableTitle || "Access Roles & Policies",
            tableSubtitle:
              tableSubtitle ||
              "Define security profiles, granular permissions, privilege hierarchies, and user assignments",
            searchPlaceholder: searchPlaceholder || "Search roles by name or key...",
            addBtnText: addBtnText || "Add Role",
            headerIcon: headerIcon || "Shield",
            headerTitle: headerTitle || "Role Permissions & RBAC",
            headerSub:
              headerSub ||
              "Define security profiles, granular permissions, privilege hierarchies, and user assignments",
            formFields: (ctx) =>
              buildRoleFormFields({
                editingRole: ctx.editingRole || ctx.editingItem,
                pageOptions: rolePageOptions,
                permissionOptions: rolePermissionOptions,
                userRole: activeRole,
                selectedPages: roleSelectedPages ?? (ctx.editingRole || ctx.editingItem)?.pages,
                selectedPermissions:
                  roleSelectedPermissions ?? (ctx.editingRole || ctx.editingItem)?.permissions,
                onPagesChange: handleRolePagesChange,
                onPermissionsChange: handleRolePermissionsChange,
              }),
          };
        case "User":
          return {
            showSidebar: showSidebar !== undefined ? showSidebar : true,
            sidebarTitle: sidebarTitle || "Roles",
            tableTitle: tableTitle || "User Directory",
            tableSubtitle:
              tableSubtitle ||
              (activeTab === "trash"
                ? "Deactivated system users in trash"
                : userRoleFilter && userRoleFilter !== "all"
                  ? `Authenticated platform operators for ${userCategory || userRoleFilter} role`
                  : "Authenticated platform operators, administrators, and vendor partners"),
            searchPlaceholder:
              searchPlaceholder || "Search users by name, email, role, or phone...",
            addBtnText: addBtnText || "Add User",
            headerIcon: headerIcon || "Users",
            headerTitle: headerTitle || "System Users",
            headerSub:
              headerSub ||
              "Manage authorized platform operators, credential assignments, active sessions, and access roles",
            formFields: (ctx) =>
              buildUserFormFields({
                editingUser: ctx.editingUser || ctx.editingItem,
                roleOptions: dynamicRoleOptions,
                userRole: activeRole,
              }),
          };
        default:
          return {
            showSidebar: showSidebar !== undefined ? showSidebar : true,
            sidebarTitle: sidebarTitle || sidebarData?.title || "Categories",
            tableTitle: tableTitle || `${entityName} List`,
            tableSubtitle:
              tableSubtitle ||
              `Manage ${entityName.toLowerCase()} entries, details, and status updates`,
            searchPlaceholder: searchPlaceholder || `Search ${itemName || entityName.toLowerCase()}...`,
            addBtnText: addBtnText || `Add ${entityName || "Item"}`,
            headerIcon,
            headerTitle,
            headerSub,
            formFields: null,
          };
      }
    }, [
      entityName,
      showSidebar,
      sidebarTitle,
      sidebarData,
      tableTitle,
      tableSubtitle,
      searchPlaceholder,
      addBtnText,
      headerIcon,
      headerTitle,
      headerSub,
      activeTab,
      userRoleFilter,
      userCategory,
      itemName,
      rolePageOptions,
      rolePermissionOptions,
      dynamicRoleOptions,
      activeRole,
      roleSelectedPages,
      roleSelectedPermissions,
      handleRolePagesChange,
      handleRolePermissionsChange,
    ]);

    const handleToggleSidebar = React.useCallback(
      () => setIsSidebarCollapsed((prev) => !prev),
      [],
    );
    const handleToggleFilters = React.useCallback(() => setShowFilters((prev) => !prev), []);

    const defaultSidebarItems = React.useMemo(
      () =>
        (DEFAULT_PAGE || [])
          .filter((page) => canAccessPage(activeRole, page.title, page.category))
          .map((page) => ({
            name: page.title,
            route: page.path,
            icon: page.icon,
            color: CATEGORY_COLORS[page.title] || "#1e74db",
          })),
      [activeRole],
    );

    const rawItems =
      sidebarItems?.length > 0
        ? sidebarItems
        : userSidebarItems || sidebarData?.items || defaultSidebarItems;
    const isUsingDefault = rawItems === defaultSidebarItems;

    const effectiveSidebarCounts = React.useMemo(() => {
      const base = sidebarCounts && typeof sidebarCounts === "object" ? sidebarCounts : {};
      if (base.active !== undefined && base.inactive !== undefined) return base;
      const list = Array.isArray(data) ? data : [];
      return {
        ...base,
        all: base.all !== undefined ? base.all : total || list.length,
        active:
          base.active !== undefined
            ? base.active
            : list.filter((it) => it.isActive !== false && !it.isDeleted).length,
        inactive:
          base.inactive !== undefined
            ? base.inactive
            : list.filter((it) => it.isActive === false && !it.isDeleted).length,
      };
    }, [sidebarCounts, data, total]);

    const resolvedItems = React.useMemo(
      () =>
        rawItems.map((item) => {
          const count = resolveItemCount(item, effectiveSidebarCounts, activeTab, data);
          return count !== undefined ? { ...item, count } : item;
        }),
      [rawItems, effectiveSidebarCounts, activeTab, data],
    );

    const resolvedSelectedItem = React.useMemo(() => {
      if (entityName === "User") {
        return selectedSidebarItem || userCategory || tableState.selectedCategory;
      }
      if (!isUsingDefault) return selectedSidebarItem || tableState.selectedCategory;
      return defaultSidebarItems.find((item) => item.route === location.pathname)?.name || "";
    }, [
      entityName,
      selectedSidebarItem,
      userCategory,
      isUsingDefault,
      tableState.selectedCategory,
      defaultSidebarItems,
      location.pathname,
    ]);

    const handleSidebarClick = React.useCallback(
      (item) => {
        if (isUsingDefault) {
          navigate(item.route);
        } else if (onSidebarItemClick) {
          onSidebarItemClick(item.name || item.role || item.status || item);
        } else if (entityName === "User") {
          if (!isPrivilegedUser) return;
          const targetCategory = item.name || "All Users";
          const targetRole =
            item.role ||
            (targetCategory.toLowerCase() === "all users" ? "all" : targetCategory.toLowerCase());
          setUserCategory(targetCategory);
          setUserRoleFilter(targetRole);
          tableState.setSelectedCategory(targetCategory);
          tableState.setCurrentPage(1);
        } else {
          tableState.handleSidebarItemClick(item.name || item.role || item.status || item);
        }
      },
      [isUsingDefault, navigate, onSidebarItemClick, entityName, isPrivilegedUser, tableState],
    );

    const lastParamsRef = React.useRef("");
    const onFetchRef = React.useRef(onFetch);
    const rolesRef = React.useRef(roles);
    React.useEffect(() => {
      onFetchRef.current = onFetch;
    }, [onFetch]);
    React.useEffect(() => {
      rolesRef.current = roles;
    }, [roles]);

    const extraFiltersKey = JSON.stringify(extraFilters || {});

    const fetchData = React.useCallback(
      (force = false) => {
        if (!onFetchRef.current) return;
        const params = {
          page: activePage,
          limit: itemsPerPage,
          isDeleted: activeTab === "trash",
        };
        const trimmed = typeof activeSearch === "string" ? activeSearch.trim() : "";
        if (trimmed) params.search = trimmed;
        if (activeStatus && activeStatus !== "all") {
          params.isActive = activeStatus === "Active";
        }

        if (entityName === "User") {
          const currentRoles = rolesRef.current || [];
          if (!isPrivilegedUser && loggedInUserRoleKey === "vendor") {
            const uId = getActiveCreatorId(currentUser);
            if (uId) params.userId = uId;
          } else if (!isPrivilegedUser && loggedInUserRoleKey) {
            const matched = currentRoles.find(
              (r) =>
                String(r.rolename || r.role || r.name || "").toLowerCase().trim() ===
                loggedInUserRoleKey || String(r._id) === String(loggedInUserRoleId),
            );
            if (matched?._id || loggedInUserRoleId) {
              params.roleId = matched?._id || loggedInUserRoleId;
            }
            params.role =
              matched?.rolename || matched?.name || loggedInUserRoleName || loggedInUserRoleKey;
          } else if (userRoleFilter && userRoleFilter !== "all") {
            const target = userRoleFilter.toLowerCase().trim();
            const matched = currentRoles.find(
              (r) => String(r.rolename || r.role || r.name || "").toLowerCase().trim() === target,
            );
            if (matched?._id) params.roleId = matched._id;
            params.role = matched?.rolename || matched?.name || target;
          }
        } else if (entityName === "Role" && roleFilter && roleFilter !== "all") {
          params.search = roleFilter;
        }

        if (extraFiltersKey !== "{}") {
          try {
            Object.assign(params, JSON.parse(extraFiltersKey));
          } catch {
            // ignore invalid serialized filters
          }
        }

        const paramsKey = `${entityName}:${JSON.stringify(params)}`;
        if (!force && lastParamsRef.current === paramsKey) return;
        lastParamsRef.current = paramsKey;
        onFetchRef.current(params);
      },
      [
        activePage,
        itemsPerPage,
        activeTab,
        activeSearch,
        activeStatus,
        entityName,
        isPrivilegedUser,
        currentUser,
        loggedInUserRoleKey,
        loggedInUserRoleId,
        loggedInUserRoleName,
        userRoleFilter,
        roleFilter,
        extraFiltersKey,
      ],
    );

    React.useEffect(() => {
      fetchData();
    }, [fetchData]);

    const handleSearchChange = React.useCallback(
      (val) => (controlledOnSearchChange ? controlledOnSearchChange(val) : tableState.handleSearchChange(val)),
      [controlledOnSearchChange, tableState],
    );
    const handlePageChange = React.useCallback(
      (page) => (controlledOnPageChange ? controlledOnPageChange(page) : tableState.handlePageChange(page)),
      [controlledOnPageChange, tableState],
    );
    const handleTabChange = React.useCallback(
      (tabValue) => {
        const next = typeof tabValue === "string" ? tabValue : tabValue?.value || "all";
        if (controlledOnTabChange) controlledOnTabChange(next);
        else tableState.handleTabChange(next);
      },
      [controlledOnTabChange, tableState],
    );

    const handleSelectRow = React.useCallback(
      (idOrRow, row) =>
        controlledOnSelectRow ? controlledOnSelectRow(idOrRow, row) : tableState.handleSelectRow(row || idOrRow),
      [controlledOnSelectRow, tableState],
    );
    const handleSelectAll = React.useCallback(
      (checked) =>
        controlledOnSelectAll ? controlledOnSelectAll(checked) : tableState.handleSelectAll(checked ? data : false),
      [controlledOnSelectAll, tableState, data],
    );

    const handleOpenAddModal = React.useCallback(() => {
      onAddOpen?.();
      setInternalEditingItem(null);
      if (entityName === "Role") {
        setRoleSelectedPages(["Full_Access"]);
        setRoleSelectedPermissions(["Full_Access"]);
      }
      setInternalIsModalOpen(true);
    }, [onAddOpen, entityName]);

    const handleCloseModal = React.useCallback(() => {
      setIsFormSubmitting(false);
      if (controlledOnCloseModal) controlledOnCloseModal();
      else {
        setInternalIsModalOpen(false);
        setInternalEditingItem(null);
      }
      if (entityName === "Role") {
        setRoleSelectedPages(null);
        setRoleSelectedPermissions(null);
      }
    }, [controlledOnCloseModal, entityName]);

    const handleEdit = React.useCallback(
      (row) => {
        onEditOpen?.(row);
        setInternalEditingItem(row);
        if (entityName === "Role" && row) {
          const rawPages = Array.isArray(row.pages) && row.pages.length ? row.pages : ["Full_Access"];
          setRoleSelectedPages(rawPages);
          const rawPerms =
            Array.isArray(row.permissions) && row.permissions.length
              ? row.permissions
              : getPermissionsForPages(rawPages);
          setRoleSelectedPermissions(rawPerms);
        }
        setInternalIsModalOpen(true);
      },
      [onEditOpen, entityName],
    );

    const handleView = React.useCallback((row) => onView?.(row), [onView]);

    const handleDelete = React.useCallback(
      async (row) => {
        if (!onDelete && !onBulkDelete) return;
        const targetId =
          (typeof row?._id === "string" && row._id) || row?._id?.$oid || row?.id;
        const altId = row?.id || row?._id;
        const name = row?.rolename || row?.fullname || row?.name || row?.title || entityName;
        const isTrash = activeTab === "trash" || Boolean(row?.isDeleted);
        try {
          let res;
          if (isTrash && onBulkDelete) {
            try {
              res = await onBulkDelete({ ids: [targetId], permanent: true, force: true });
            } catch (bulkErr) {
              if (!onDelete) throw bulkErr;
              res = await onDelete(targetId, true);
            }
          } else if (onDelete) {
            res = await onDelete(targetId, isTrash);
          } else if (onBulkDelete) {
            res = await onBulkDelete({ ids: [targetId], permanent: isTrash, force: isTrash });
          }
          if (res && typeof res.unwrap === "function") await res.unwrap();
          showToast(
            `${entityName} "${name}" ${isTrash ? "permanently removed!" : "moved to trash!"}`,
            "success",
          );
          tableState.setSelectedIds((prev) =>
            prev.filter((i) => i !== targetId && i !== altId),
          );
          fetchData(true);
        } catch (err) {
          const errMsg = typeof err === "string" ? err : err?.message;
          showToast(errMsg || `Failed to delete ${entityName.toLowerCase()}`, "danger");
        }
      },
      [onDelete, onBulkDelete, entityName, activeTab, tableState, fetchData],
    );

    const handleBulkDelete = React.useCallback(async () => {
      if (!activeSelectedIds.length) return;
      const isTrash = activeTab === "trash";
      const idSet = new Set();
      activeSelectedIds.forEach((sid) => {
        const found = (Array.isArray(data) ? data : []).find(
          (item) => item?.id === sid || item?._id === sid,
        );
        const resolved =
          (typeof found?._id === "string" && found._id) ||
          found?._id?.$oid ||
          found?.id ||
          sid;
        if (resolved) idSet.add(resolved);
      });
      const allIds = Array.from(idSet);

      try {
        if (onBulkDelete) {
          const res = await onBulkDelete({
            ids: allIds,
            permanent: isTrash,
            force: isTrash,
          });
          if (res && typeof res.unwrap === "function") await res.unwrap();
        } else if (onDelete) {
          await Promise.all(
            allIds.map(async (id) => {
              const res = await onDelete(id, isTrash);
              if (res && typeof res.unwrap === "function") await res.unwrap();
            }),
          );
        } else {
          return;
        }
        showToast(
          `${activeSelectedIds.length} ${entityName.toLowerCase()}(s) ${isTrash ? "permanently removed!" : "moved to trash!"
          }`,
          "success",
        );
        if (controlledSelectedRows && controlledOnSelectAll) controlledOnSelectAll(false);
        else tableState.setSelectedIds([]);
        fetchData(true);
      } catch (err) {
        const errMsg = typeof err === "string" ? err : err?.message;
        showToast(errMsg || `Failed to bulk delete ${entityName.toLowerCase()}s`, "danger");
      }
    }, [
      onBulkDelete,
      onDelete,
      activeSelectedIds,
      activeTab,
      entityName,
      data,
      controlledSelectedRows,
      controlledOnSelectAll,
      tableState,
      fetchData,
    ]);

    const handleFormSubmit = React.useCallback(
      async (formData) => {
        setIsFormSubmitting(true);
        if (onSubmit) {
          try {
            await onSubmit(formData, { editingItem, handleCloseModal, refreshData: fetchData });
          } finally {
            setIsFormSubmitting(false);
          }
          return;
        }

        let payload = { ...formData };
        if (formData.image !== undefined) {
          const rawImg = formData.image;
          let imageVal = "";
          if (Array.isArray(rawImg) && rawImg.length > 0) {
            const first = rawImg[0];
            if (first instanceof File || first instanceof Blob) {
              try {
                imageVal = await fileToBase64(first);
              } catch {
                imageVal = first.name || "";
              }
            } else if (typeof first === "string") {
              imageVal = first.trim();
            }
          } else if (rawImg instanceof File || rawImg instanceof Blob) {
            try {
              imageVal = await fileToBase64(rawImg);
            } catch {
              imageVal = rawImg.name || "";
            }
          } else if (typeof rawImg === "string") {
            imageVal = rawImg.trim();
          } else if (editingItem?.image) {
            imageVal = editingItem.image;
          }
          payload.image = imageVal;
        }

        const activeCreatorId = getActiveCreatorId(currentUser);
        if (activeCreatorId) payload.createdBy = activeCreatorId;

        if (formData.isActive !== undefined) {
          payload.isActive = sanitizeIsActive(formData, {
            userRole: activeRole,
            isEditing: Boolean(editingItem),
          });
        }

        if (entityName === "User") {
          const roleInput = String(formData.roleId || formData.role || "").trim();
          const matchedRole = (roles || []).find(
            (r) =>
              String(r._id || "") === roleInput ||
              String(r.id || "") === roleInput ||
              String(r.rolename || r.role || r.name || "").toLowerCase() === roleInput.toLowerCase(),
          );
          delete payload.role;
          if (matchedRole?._id) payload.roleId = matchedRole._id;
          else if (formData.roleId) payload.roleId = formData.roleId;
          if (formData.password) payload.password = formData.password;
        } else if (entityName === "Role") {
          const validPerms = new Set(rolePermissionOptions.map((o) => o.value));
          let cleanPerms = Array.isArray(payload.permissions)
            ? payload.permissions.filter((p) => validPerms.has(p))
            : [];
          if (Array.isArray(payload.pages)) {
            if (payload.pages.includes("Full_Access")) {
              cleanPerms = ["Full_Access"];
              payload.pages = ["Full_Access"];
            } else if (!cleanPerms.length) {
              cleanPerms = getPermissionsForPages(payload.pages);
            }
          }
          payload.permissions = cleanPerms.length ? cleanPerms : ["Full_Access"];
          payload.pages =
            Array.isArray(payload.pages) && payload.pages.length ? payload.pages : ["Full_Access"];
        }

        if (transformPayload) {
          payload = await transformPayload(formData, {
            editingItem,
            currentUser,
            activeCreatorId,
            basePayload: payload,
          });
        }

        try {
          if (editingItem) {
            const targetId = editingItem.id || editingItem._id;
            const res = await onEdit?.(targetId, payload);
            if (res && typeof res.unwrap === "function") await res.unwrap();
            const name = payload.rolename || payload.fullname || payload.name || entityName;
            showToast(`${entityName} "${name}" updated successfully!`, "success");
          } else {
            if (onAdd) {
              const res = await onAdd(payload);
              if (res && typeof res.unwrap === "function") await res.unwrap();
            } else if (entityName === "User") {
              await registerApi({ ...payload, isOtpVerified: true });
            }
            const name = payload.rolename || payload.fullname || payload.name || entityName;
            showToast(`${entityName} "${name}" created successfully!`, "success");
          }
          handleCloseModal();
          fetchData(true);
        } catch (err) {
          showToast(err?.message || `Failed to save ${entityName.toLowerCase()}`, "danger");
        } finally {
          setIsFormSubmitting(false);
        }
      },
      [
        onSubmit,
        editingItem,
        handleCloseModal,
        fetchData,
        currentUser,
        activeRole,
        entityName,
        roles,
        rolePermissionOptions,
        transformPayload,
        onEdit,
        onAdd,
      ],
    );

    const canEditEntity = effectiveIsAdmin || canPerformAction(activeRole, "edit", entityName);
    const canTrashEntity = effectiveIsAdmin || canPerformAction(activeRole, "delete", entityName);
    const hasCrudForm = Boolean(
      getFormFields || entityConfig.formFields || (staticFormFields && staticFormFields.length > 0),
    );

    const resolvedQuickAction =
      quickAction || (
        <div className="flex items-center gap-8">
          {activeSelectedIds.length > 0 && (onBulkDelete || onDelete) && canTrashEntity && (
            <Button
              text={`Delete (${activeSelectedIds.length})`}
              version="v2"
              bg="danger"
              variant="outline"
              border="danger"
              color="white"
              icon="Trash"
              onClick={handleBulkDelete}
            />
          )}
          {extraQuickActions}
          {showAddButton && (onAdd || onAddOpen || entityName === "User") && canEditEntity && (
            <Button
              text={entityConfig.addBtnText}
              version="v2"
              bg="primary"
              variant="outline"
              border="primary"
              color="white"
              icon="Plus"
              onClick={handleOpenAddModal}
            />
          )}
        </div>
      );

    const defaultRoleFilterFields = React.useMemo(() => {
      if (entityName !== "Role") return null;
      return [
        {
          type: "select",
          label: "Role Filter",
          options: [{ label: "All Roles", value: "all" }, ...dynamicRoleOptions],
          value: roleFilter,
          onChange: (v) => {
            setRoleFilter(typeof v === "string" ? v : v?.value || "all");
            tableState.setCurrentPage(1);
          },
        },
        {
          type: "select",
          label: "Role Status",
          options: STATUS_OPTIONS,
          value: activeStatus,
          onChange: tableState.handleStatusFilterChange,
        },
        {
          type: "select",
          label: "Required Permission Capability",
          options: [{ label: "All Permissions", value: "all" }, ...rolePermissionOptions],
          value: permissionFilter,
          onChange: (v) => {
            setPermissionFilter(typeof v === "string" ? v : v?.value || "all");
            tableState.setCurrentPage(1);
          },
        },
      ];
    }, [entityName, dynamicRoleOptions, roleFilter, activeStatus, rolePermissionOptions, permissionFilter, tableState]);

    const resolvedFilterInputs =
      filterInputs ||
      (filterFields?.length > 0 ? (
        <FilterForm fields={filterFields} />
      ) : defaultRoleFilterFields ? (
        <FilterForm fields={defaultRoleFilterFields} />
      ) : showStatusFilter ? (
        <FilterForm
          fields={[
            {
              type: "select",
              label: `${entityName || "Item"} Status`,
              options: STATUS_OPTIONS,
              value: activeStatus,
              onChange: tableState.handleStatusFilterChange,
            },
          ]}
        />
      ) : null);

    const hasActiveFilters =
      controlledHasActiveFilters !== undefined
        ? controlledHasActiveFilters
        : String(activeTab).toLowerCase() !== "trash" &&
        (activeStatus !== "all" ||
          Boolean(activeSearch) ||
          roleFilter !== "all" ||
          permissionFilter !== "all" ||
          (entityName === "User" && isPrivilegedUser && userRoleFilter !== "all"));

    const handleClearAllFilters = React.useCallback(() => {
      if (controlledOnClearAllFilters) return controlledOnClearAllFilters();
      if (onClearFilters) return onClearFilters();
      tableState.resetFilters();
      setRoleFilter("all");
      setPermissionFilter("all");
      if (entityName === "User" && isPrivilegedUser) {
        setUserRoleFilter("all");
        setUserCategory("All Users");
      }
      showToast(`${entityName} filters reset`, "info");
    }, [controlledOnClearAllFilters, onClearFilters, tableState, entityName, isPrivilegedUser]);

    const resolvedFormFields = React.useMemo(() => {
      if (!isModalOpen) return [];
      const ctx = {
        editingRole: editingItem,
        editingUser: editingItem,
        editingItem,
        userRole: activeRole,
        currentUser,
        roleOptions: dynamicRoleOptions,
      };
      if (typeof getFormFields === "function") return getFormFields(ctx);
      if (entityConfig.formFields) return entityConfig.formFields(ctx);
      return staticFormFields || [];
    }, [isModalOpen, getFormFields, entityConfig, staticFormFields, editingItem, activeRole, currentUser, dynamicRoleOptions]);

    const resolvedData = React.useMemo(() => {
      let list = Array.isArray(data) ? data : [];
      if (entityName === "Role") {
        if (permissionFilter !== "all") {
          list = list.filter(
            (r) => Array.isArray(r.permissions) && r.permissions.includes(permissionFilter),
          );
        }
        if (roleFilter !== "all") {
          const target = roleFilter.toLowerCase().trim();
          list = list.filter(
            (r) => String(r.rolename || r.role || r.name || "").toLowerCase().trim() === target,
          );
        }
      } else if (entityName === "User" && userRoleFilter && userRoleFilter !== "all") {
        const target = userRoleFilter.toLowerCase().trim();
        const matched = (roles || []).find(
          (r) => String(r.rolename || r.role || r.name || "").toLowerCase().trim() === target,
        );
        const targetId = String(matched?._id || "").trim();
        list = list.filter((u) => {
          const uRole = String(u.role || u.rolename || "").toLowerCase().trim();
          const uRoleId = String(u.roleId?._id || u.roleId || "").trim();
          return uRole === target || (targetId && uRoleId === targetId);
        });
      }
      return list;
    }, [data, entityName, permissionFilter, roleFilter, userRoleFilter, roles]);

    const currentTableColumns = React.useMemo(() => {
      const cols = typeof columns === "function" ? columns(activeTab) : columns;
      if (!Array.isArray(cols)) return cols;
      return cols.map((c) => {
        const acc = String(c?.accessor || "").toLowerCase();
        const hdr = String(c?.header || "").toLowerCase();
        if (
          acc === "createdat" ||
          acc === "updatedat" ||
          hdr.includes("created") ||
          hdr.includes("updated")
        ) {
          return {
            ...c,
            dateFormat: c.dateFormat || "datetime-long",
            style: { minWidth: "175px", ...(c.style || {}) },
          };
        }
        return c;
      });
    }, [columns, activeTab]);

    const currentTotalItems =
      total !== undefined && total !== null
        ? Math.max(Number(total) || 0, resolvedData.length)
        : resolvedData.length;

    const paginatedData = React.useMemo(() => {
      if (resolvedData.length > itemsPerPage) {
        const start = (activePage - 1) * itemsPerPage;
        return resolvedData.slice(start, start + itemsPerPage);
      }
      return resolvedData;
    }, [resolvedData, itemsPerPage, activePage]);

    return (
      <Container version="v0" style={{ height: "100%" }}>
        <div className="flex w-full h-full overflow-hidden bg-forth">
          {entityConfig.showSidebar && (
            <MainLayoutSidebar
              sidebarTitle={entityConfig.sidebarTitle}
              items={resolvedItems}
              selectedItem={resolvedSelectedItem}
              isCollapsed={isSidebarCollapsed}
              onToggleCollapse={handleToggleSidebar}
              onItemClick={handleSidebarClick}
            />
          )}
          <div
            className={`${!entityConfig.showSidebar ? "w-full" : isSidebarCollapsed ? "w-95" : "w-80"} h-full overflow-y-auto`}
            style={{ transition: "width 0.25s cubic-bezier(0.4, 0, 0.2, 1)", minWidth: 0, flex: 1 }}
          >
            <MainLayoutHeader
              headerIcon={entityConfig.headerIcon}
              headerTitle={entityConfig.headerTitle}
              headerSub={entityConfig.headerSub}
              quickAction={resolvedQuickAction}
              quickStyle={quickStyle}
              showTabControls={showTabControls}
              tabs={sanitizedTabs}
              activeTab={activeTab}
              onTabChange={handleTabChange}
              filterDescription={
                filterDescription || `Filter ${entityName?.toLowerCase()}s by status or search keywords`
              }
              filterInputs={resolvedFilterInputs}
              hasActiveFilters={hasActiveFilters}
              onClearAllFilters={handleClearAllFilters}
              showFilters={showFilters}
              onToggleFilters={handleToggleFilters}
            />
            <div className="p-12 bg-forth">
              {childrenPlacement === "beforeTable" && children}

              {showTable && currentTableColumns?.length > 0 && (
                <div className="bg-white p-14 rounded-10">
                  <Table
                    title={entityConfig.tableTitle}
                    subtitle={entityConfig.tableSubtitle}
                    data={paginatedData}
                    columns={currentTableColumns}
                    totalItems={currentTotalItems}
                    itemsPerPage={itemsPerPage}
                    page={activePage}
                    onPageChange={handlePageChange}
                    searchQuery={activeSearch}
                    onSearchChange={handleSearchChange}
                    searchPlaceholder={entityConfig.searchPlaceholder}
                    itemName={itemName || entityName?.toLowerCase() || "item"}
                    entity={entityName}
                    collapsible={collapsible}
                    maxVisibleColumns={maxVisibleColumns}
                    minWidth={minWidth}
                    loading={loading}
                    showInactive={true}
                    allowInactive={true}
                    allowAllRoleActions={effectiveIsAdmin}
                    showActionsForAllRoles={effectiveIsAdmin}
                    currentRole={activeRole}
                    userRole={activeRole}
                    selectedRows={activeSelectedIds}
                    onSelectRow={handleSelectRow}
                    onSelectAll={handleSelectAll}
                    onView={handleView}
                    onEdit={onEdit || onEditOpen || hasCrudForm ? handleEdit : undefined}
                    onDelete={onDelete || onBulkDelete ? handleDelete : undefined}
                    viewTitle={viewTitle || `View ${entityName} Details`}
                    editTitle={editTitle || `Edit ${entityName}`}
                    deleteTitle={
                      deleteTitle ||
                      (activeTab === "trash"
                        ? `Permanently Delete ${entityName}`
                        : `Delete ${entityName}`)
                    }
                    emptyAction={emptyAction}
                  />
                </div>
              )}

              {childrenPlacement === "afterTable" && children}

              {showModal && hasCrudForm && (
                <Modal
                  isOpen={isModalOpen}
                  onClose={handleCloseModal}
                  title={
                    modalTitle ||
                    (editingItem
                      ? `Edit ${entityName}: ${editingItem.rolename ||
                      editingItem.fullname ||
                      editingItem.name ||
                      editingItem.title ||
                      ""
                      }`
                      : `Add New ${entityName}`)
                  }
                  size={modalSize}
                  type={modalType}
                  placement={modalPlacement}
                  footer={null}
                >
                  {isFormSubmitting ? (
                    <ModalFormSkeleton
                      cols={formCols}
                      fieldCount={Array.isArray(resolvedFormFields) ? resolvedFormFields.length : 4}
                    />
                  ) : (
                    <FormBuilder
                      key={editingItem ? editingItem.id || editingItem._id : "new-crud-item"}
                      fields={resolvedFormFields}
                      submitType={formSubmitType}
                      onChange={handleModalFormChange}
                      onSubmit={handleFormSubmit}
                      isSubmitting={isFormSubmitting}
                      submitText={editingItem ? `Update ${entityName}` : `Save ${entityName}`}
                      col={formCols}
                    />
                  )}
                </Modal>
              )}

              {customModal}
            </div>
          </div>
        </div>
      </Container>
    );
  },
);

MainLayout.displayName = "MainLayout";
export default MainLayout;
