import React from "react";
import { useDispatch } from "react-redux";

import Container from "../../common/Container";
import Badge from "../../common/Badge";
import Button from "../../common/Button";
import Tab from "../../common/Tab";
import Icon from "../../common/Icon";
import Table from "../../common/Table";
import Modal from "../../common/Modal";
import Skeleton from "../../common/Skeleton";
import FilterForm from "../../forms/sections/FilterForm";
import FormBuilder from "../../forms/FormBuilder";
import {
  STATUS_OPTIONS,
  ROLE_ACCESS_CONFIG,
  getPermissionsForPages,
} from "../../../utils/apiData";
import {
  useCurrentUser,
  setCurrentUser,
  fileToBase64,
  formatDate,
  isAdminOrDevAdmin,
  canPerformAction,
  isFullAccess,
  showToast,
} from "../../../utils";
import { useRoles } from "../../../feature/roleSlice";
import { setAuthUser } from "../../../feature/authSlice";
import { userApi } from "../../../feature/userSlice";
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

const ROLE_CONFIG_LIST = Array.isArray(ROLE_ACCESS_CONFIG)
  ? ROLE_ACCESS_CONFIG
  : Object.entries(ROLE_ACCESS_CONFIG || {}).map(([page, permissions]) => ({
    page,
    label: page,
    permissions: Array.isArray(permissions) ? permissions : [],
  }));

const getPublishedStatusField = (editingItem, userRole) =>
  isAdminOrDevAdmin(userRole)
    ? {
      name: "isActive",
      label: "Published Status",
      type: "switch",
      defaultValue: editingItem?.isActive !== undefined ? Boolean(editingItem.isActive) : true,
    }
    : null;

const sanitizeIsActive = (formData = {}, { userRole, isEditing = false } = {}) => {
  if (!isAdminOrDevAdmin(userRole)) {
    return isEditing && formData.isActive !== undefined ? Boolean(formData.isActive) : false;
  }
  return formData.isActive !== undefined
    ? Boolean(formData.isActive === true || formData.isActive === "true")
    : true;
};

const getActiveCreatorId = (user) =>
  user?._id || user?.id || user?.userId || user?.creatorId || user?.adminId || undefined;

const resolveEntityId = (item) =>
  (typeof item?._id === "string" && item._id) || item?._id?.$oid || item?.id;

const resolveImageValue = async (rawImg, fallback = "") => {
  const item = Array.isArray(rawImg) ? rawImg[0] : rawImg;
  if (item instanceof File || item instanceof Blob) {
    try {
      return await fileToBase64(item);
    } catch {
      return item.name || "";
    }
  }
  if (typeof item === "string") return item.trim();
  if (item && typeof item === "object") return item.url || item.src || item.preview || item.path || "";
  return Array.isArray(rawImg) ? "" : fallback;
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

const PROJECT_DEFAULT_SPECS = {
  github: [
    { name: "GITHUB_TOKEN", token: "" },
    { name: "GITHUB_OWNER", token: "" },
    { name: "GITHUB_REPO", token: "" },
  ],
  hostinger: [{ name: "HOSTINGER_TOKEN", token: "" }],
  socialmedia: [
    { name: "YOUTUBE_CLIENT_ID", token: "" },
    { name: "YOUTUBE_CLIENT_SECRET", token: "" },
    { name: "YOUTUBE_REDIRECT_URI", token: "http://localhost:5000/api/social/youtube/oauth/callback" },
    { name: "YOUTUBE_ACCESS_TOKEN", token: "" },
    { name: "YOUTUBE_REFRESH_TOKEN", token: "" },
    { name: "YOUTUBE_CHANNEL_ID", token: "" },
    { name: "YOUTUBE_API_KEY", token: "" },
    { name: "META_APP_ID", token: "" },
    { name: "META_APP_SECRET", token: "" },
    { name: "META_REDIRECT_URI", token: "http://localhost:5000/api/social/facebook/oauth/callback" },
    { name: "META_GRAPH_VERSION", token: "v22.0" },
    { name: "FACEBOOK_PAGE_ID", token: "" },
    { name: "FACEBOOK_PAGE_ACCESS_TOKEN", token: "" },
    { name: "INSTAGRAM_BUSINESS_ACCOUNT_ID", token: "" },
    { name: "INSTAGRAM_ACCESS_TOKEN", token: "" },
    { name: "INSTAGRAM_REDIRECT_URI", token: "http://localhost:5000/api/social/instagram/oauth/callback" },
  ],
};

const PROJECT_TYPE_OPTIONS = [
  { label: "GitHub", value: "github" },
  { label: "Hostinger", value: "hostinger" },
  { label: "Social Media", value: "socialmedia" },
];

const SOCIAL_SPEC_TABS = [
  { value: "youtube", label: "YouTube", icon: "YouTube", prefix: "YOUTUBE_", match: (name) => /^YOUTUBE_/i.test(String(name || "")) },
  { value: "facebook", label: "Facebook", icon: "FacebookCircle", prefix: "FACEBOOK_", match: (name) => /^(?:META_|FACEBOOK_)/i.test(String(name || "")) },
  { value: "instagram", label: "Instagram", icon: "Instagram", prefix: "INSTAGRAM_", match: (name) => /^INSTAGRAM_/i.test(String(name || "")) },
];

const buildProjectFormFields = ({ editingProject, activeTab = "github", selectedType, specsOverride, userRole } = {}) => {
  const fallbackType = PROJECT_TYPE_OPTIONS.some((o) => o.value === editingProject?.type)
    ? editingProject.type
    : PROJECT_TYPE_OPTIONS.some((o) => o.value === activeTab)
      ? activeTab
      : "github";
  const resolvedType = PROJECT_TYPE_OPTIONS.some((o) => o.value === selectedType) ? selectedType : fallbackType;
  const specs =
    Array.isArray(editingProject?.specifications) && editingProject.specifications.length > 0
      ? editingProject.specifications
      : (PROJECT_DEFAULT_SPECS[resolvedType] || []).map((s) => ({ ...s }));
  const statusField = getPublishedStatusField(editingProject, userRole);

  return [
    {
      name: "title",
      label: "Project Title",
      type: "text",
      defaultValue: editingProject?.title || "",
      placeholder: "e.g. Production Workspace",
      validation: { required: true },
    },
    {
      name: "type",
      label: "Workspace Type",
      type: "select",
      options: PROJECT_TYPE_OPTIONS,
      defaultValue: fallbackType,
      validation: { required: true },
    },
    {
      name: "description",
      label: "Description",
      type: "textarea",
      defaultValue: editingProject?.description || "",
      placeholder: "Short workspace description...",
    },
    {
      name: "specifications",
      label: "Specifications (Env Variables & Tokens)",
      type: "bulk-inputs",
      firstInputName: "name",
      firstInputLabel: "Variable Name",
      firstInputPlaceholder: "e.g. GITHUB_TOKEN",
      secondInputName: "token",
      secondInputLabel: "Token / Value",
      secondInputPlaceholder: "Paste token or value...",
      addText: "Add Specification",
      tabs: resolvedType === "socialmedia" ? SOCIAL_SPEC_TABS : undefined,
      defaultValue: specs,
      ...(Array.isArray(specsOverride) ? { value: specsOverride } : {}),
    },
    ...(statusField ? [{ ...statusField, label: "Active Status" }] : []),
  ];
};

const EntityCard = React.memo(
  ({
    item,
    isTrash = false,
    defaultDescription = "",
    renderBody,
    onClick,
    onEdit,
    onDelete,
    onRestore,
    disabled = false,
  }) => {
    const handleOpen = React.useCallback(() => onClick?.(item), [onClick, item]);
    const handleEdit = React.useCallback(() => onEdit?.(item), [onEdit, item]);
    const handleDelete = React.useCallback(() => onDelete?.(item), [onDelete, item]);
    const handleRestore = React.useCallback(() => onRestore?.(item), [onRestore, item]);
    const stopActions = React.useCallback((e) => e.stopPropagation(), []);

    return (
      <div
        onClick={onClick ? handleOpen : undefined}
        className={`bg-white px-16 py-14 relative rounded-5 ${onClick ? "cursor-pointer" : ""
          }`}
      >
        <div className="flex items-center justify-between gap-8 mb-6">
          <p className="mini-text text-gray font-600">{item.id || "ITEM"}</p>
          <Badge
            size="sm"
            variant="status"
            text={isTrash ? "Deleted" : item.isActive ? "Active" : "Inactive"}
          />
        </div>

        <h3 className="mid-text font-600 text-dark capitalize line-clamp1">{item.title || item.name}</h3>
        {(item.description || defaultDescription) && (
          <p className="mini-text text-gray mt-2 line-clamp2">
            {item.description || defaultDescription}
          </p>
        )}

        {renderBody?.(item)}

        <div
          className="flex items-center justify-between gap-8 bordh py-4 mt-12"
          onClick={stopActions}
        >
          <p className="mini-text font-400 text-gray">
            {item.createdAt ? formatDate(item.createdAt) : ""}
          </p>
          <div className="flex items-center gap-4">
            {isTrash && onRestore && (
              <Button
                version="none"
                bg="transparent"
                color="primary"
                icon="Refresh"
                title="Restore from trash"
                className="w-max p-1"
                disabled={disabled}
                onClick={handleRestore}
              />
            )}
            {!isTrash && onEdit && (
              <Button
                version="none"
                bg="transparent"
                color="gray"
                icon="Edit"
                title="Edit item"
                className="w-max p-1"
                disabled={disabled}
                onClick={handleEdit}
              />
            )}
            {onDelete && (
              <Button
                version="none"
                bg="transparent"
                color="gray"
                icon="Trash"
                title={isTrash ? "Delete permanently" : "Move to trash"}
                className="w-max p-1"
                disabled={disabled}
                onClick={handleDelete}
              />
            )}
          </div>
        </div>
      </div>
    );
  },
);
EntityCard.displayName = "EntityCard";

const MainLayoutCardGrid = React.memo(
  ({
    items = [],
    loading = false,
    errorMessage = "",
    errorTitle = "Unable to load items",
    onRetry,
    isTrash = false,
    defaultDescription = "",
    renderCardBody,
    onCardClick,
    onCardEdit,
    onCardDelete,
    onCardRestore,
    cardActionDisabled = false,
    emptyText = "No items found.",
    emptyActionText = "",
    onEmptyAction,
  }) => (
    <>
      {errorMessage && (
        <div
          className="bg-white border-ec rounded-10 p-16 mb-12 flex items-center justify-between gap-12 d-shadow"
          style={{ borderLeft: "4px solid var(--danger)" }}
        >
          <div>
            <p className="small-text font-600 text-danger">{errorTitle}</p>
            <p className="mini-text text-gray mt-2">{errorMessage}</p>
          </div>
          {onRetry && (
            <Button version="v2" variant="outline" bg="danger" text="Retry" onClick={onRetry} />
          )}
        </div>
      )}

      {loading ? (
        <div className="grid-cols-3 md-grid-cols-2 sm-grid-cols-1 gap-12">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white border-ec rounded-10 p-16">
              <Skeleton height="150px" />
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="grid-cols-3 md-grid-cols-2 sm-grid-cols-1 gap-12">
            {items.map((item) => (
              <EntityCard
                key={item._id || item.id}
                item={item}
                isTrash={isTrash}
                defaultDescription={defaultDescription}
                renderBody={renderCardBody}
                onClick={onCardClick}
                onEdit={onCardEdit}
                onDelete={onCardDelete}
                onRestore={onCardRestore}
                disabled={cardActionDisabled}
              />
            ))}
          </div>

          {items.length === 0 && !errorMessage && (
            <div className="bg-white border-ec rounded-10 p-20 text-center d-shadow">
              <p className="small-text text-gray">{emptyText}</p>
              {!isTrash && emptyActionText && onEmptyAction && (
                <Button
                  version="v2"
                  bg="primary"
                  color="white"
                  icon="Plus"
                  text={emptyActionText}
                  onClick={onEmptyAction}
                  className="mt-10"
                />
              )}
            </div>
          )}
        </>
      )}
    </>
  ),
);
MainLayoutCardGrid.displayName = "MainLayoutCardGrid";

const CategoryItem = React.memo(({ cat, selectedItem, onClick, isCollapsed }) => {
  const sel = String(selectedItem || "").toLowerCase();
  const isActive =
    Boolean(sel) &&
    [cat.name, cat.role, cat.label].filter(Boolean).some((v) => String(v).toLowerCase() === sel);

  return (
    <div
      onClick={onClick}
      className={`flex items-center rounded-5 cursor-pointer ${isCollapsed ? "justify-center py-5" : "justify-between px-10 py-8"
        } ${isActive ? "bg-forth text-dark font-600" : "text-gray font-500"}`}
      title={isCollapsed ? cat.name : ""}
    >
      <div className="flex items-center gap-8">
        <div
          className={`${isCollapsed ? "icon-lg" : "icon-md"} rounded-5`}
          style={{ backgroundColor: cat.color || "var(--primary)" }}
        >
          {cat.icon ? (
            <Icon
              name={cat.icon}
              width="14"
              height="14"
              stroke="#ffffff"
              strokeWidth="2.5"
              {...(cat.iconFill ? { fill: cat.iconFill } : {})}
            />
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
        <div className={`flex items-center mt-6 mb-12 ${isCollapsed ? "justify-center" : "justify-between"}`}>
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
            className="p-13"
          />
        </div>
        <div className="grid-cols-1 gap-4">
          {items.map((item, idx) => (
            <CategoryItem
              key={item.name || item.role || idx}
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
    showTabControls,
    tabs,
    activeTab,
    onTabChange,
    filterDescription,
    filterInputs,
    hasActiveFilters,
    onClearAllFilters,
    showFilters,
    showFilterBar = true,
    onToggleFilters,
  }) => {
    const showFilterControls =
      showFilterBar &&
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
          {quickAction && <div className="text-right">{quickAction}</div>}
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
                {showFilters && filterInputs && <div className="p-12 bordh bg-forth">{filterInputs}</div>}
              </div>
            )}
          </div>
        )}
      </div>
    );
  },
);
MainLayoutHeader.displayName = "MainLayoutHeader";

const ModalFormSkeleton = React.memo(({ fieldCount = 4 }) => {
  const count = Math.min(Math.max(3, fieldCount || 3), 6);
  return (
    <div className="w-full flex flex-column gap-16 py-10" style={{ minHeight: "260px" }}>
      <div className="grid-cols-1 gap-14">
        {Array.from({ length: count }).map((_, idx) => (
          <div key={idx} className="flex flex-column gap-6">
            <Skeleton width={["30%", "38%", "26%", "34%", "42%"][idx % 5]} height="14px" borderRadius="4px" />
            <Skeleton width="100%" height="42px" borderRadius="6px" />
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
    sidebarItems = [],
    selectedSidebarItem,
    onSidebarItemClick,
    showSidebar,

    headerIcon,
    headerTitle,
    headerSub,
    quickAction,
    showTabControls = true,
    tabs = [],
    activeTab: controlledActiveTab,
    onTabChange: controlledOnTabChange,
    filterDescription = "",
    hasActiveFilters: controlledHasActiveFilters,
    onClearAllFilters: controlledOnClearAllFilters,

    entityName = "Item",
    itemName,
    data,
    columns,
    total,
    loading = false,
    tableTitle,
    tableSubtitle,
    searchPlaceholder,
    maxVisibleColumns = 5,
    minWidth = "1050px",
    collapsible = true,
    showTable = true,
    showCards = false,
    cardError = "",
    cardErrorTitle = "",
    onRetry,
    cardDefaultDescription = "",
    renderCardBody,
    onCardClick,
    onCardEdit,
    onCardDelete,
    onCardRestore,
    cardActionDisabled = false,
    cardEmptyText = "",
    cardEmptyActionText = "",
    onCardEmptyAction,

    filterFields,
    showFilterBar = true,
    showStatusFilter = true,
    onClearFilters,

    onFetch,
    onAdd,
    onEdit,
    onDelete,
    onBulkDelete,
    transformPayload,
    formFields,
    addBtnText,

    showModal = true,
    showAddButton = true,
    customModal,
    children,

    currentPage: controlledPage,
    onPageChange: controlledOnPageChange,
    searchQuery: controlledSearch,
    onSearchChange: controlledOnSearchChange,
  }) => {
    const dispatch = useDispatch();
    const { role: currentRole, user: currentUser, isAdmin } = useCurrentUser();
    const { roles, getRoles, fetchRoles: fetchRolesList } = useRoles();

    const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(true);
    const [showFilters, setShowFilters] = React.useState(false);
    const [internalIsModalOpen, setInternalIsModalOpen] = React.useState(false);
    const [internalEditingItem, setInternalEditingItem] = React.useState(null);
    const [isFormSubmitting, setIsFormSubmitting] = React.useState(false);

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
    const activeRole = currentUser || currentRole || loggedInUserRoleKey || "guest";

    React.useEffect(() => {
      if (entityName === "User") {
        (fetchRolesList || getRoles)?.({ isDeleted: false, limit: 100 });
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
    const [projectSelectedType, setProjectSelectedType] = React.useState(null);
    const [projectSpecsOverride, setProjectSpecsOverride] = React.useState(null);

    const sanitizedTabs = React.useMemo(() => {
      if (!Array.isArray(tabs)) return [];
      return isPrivilegedUser ? tabs : tabs.filter((t) => (t?.value || "").toLowerCase() !== "trash");
    }, [tabs, isPrivilegedUser]);

    const [internalTab, setInternalTab] = React.useState(
      () => controlledActiveTab || sanitizedTabs[0]?.value || sanitizedTabs[0]?.name || "all",
    );
    const [internalSearch, setInternalSearch] = React.useState("");
    const [statusFilter, setStatusFilter] = React.useState("all");
    const [internalPage, setInternalPage] = React.useState(1);
    const [selectedIds, setSelectedIds] = React.useState([]);

    const activeTab = controlledActiveTab !== undefined ? controlledActiveTab : internalTab;
    const activePage = controlledPage !== undefined ? controlledPage : internalPage;
    const activeSearch = controlledSearch !== undefined ? controlledSearch : internalSearch;

    React.useEffect(() => {
      if (!isPrivilegedUser && String(activeTab).toLowerCase() === "trash") {
        const fallback = sanitizedTabs[0]?.value || sanitizedTabs[0]?.name || "all";
        if (controlledOnTabChange) controlledOnTabChange(fallback);
        else setInternalTab(fallback);
      } else if (
        sanitizedTabs.length > 0 &&
        !sanitizedTabs.some((t) => (t?.value || t?.name) === activeTab)
      ) {
        const fallback = sanitizedTabs[0]?.value || sanitizedTabs[0]?.name;
        if (fallback) {
          if (controlledOnTabChange) controlledOnTabChange(fallback);
          else setInternalTab(fallback);
        }
      }
    }, [isPrivilegedUser, activeTab, controlledOnTabChange, sanitizedTabs]);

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
          return;
        }
        if (entityName === "Project") {
          if (name === "type") {
            setProjectSelectedType(value);
            if (!internalEditingItem?.specifications?.length) {
              setProjectSpecsOverride((PROJECT_DEFAULT_SPECS[value] || []).map((s) => ({ ...s })));
            }
          } else if (name === "specifications" && projectSpecsOverride !== null) {
            setProjectSpecsOverride(Array.isArray(value) ? value : []);
          }
        }
      },
      [entityName, handleRolePagesChange, handleRolePermissionsChange, internalEditingItem, projectSpecsOverride],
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
        list.push({
          name: rName.charAt(0).toUpperCase() + rName.slice(1),
          role: rKey,
          color: r.color || GENERIC_PALETTE[(idx + 1) % GENERIC_PALETTE.length],
          icon: "Users",
          count: r.usersassigned > 0 ? r.usersassigned : r.count > 0 ? r.count : counts[rKey] || 0,
        });
      });
      return list;
    }, [entityName, isPrivilegedUser, loggedInUserRoleKey, loggedInUserRoleName, total, data, roles]);

    const resolvedSidebarItems = sidebarItems.length > 0 ? sidebarItems : userSidebarItems || [];

    const entityConfig = React.useMemo(() => {
      if (entityName === "Role") {
        return {
          showSidebar: showSidebar !== undefined ? showSidebar : false,
          sidebarTitle: sidebarTitle || "Roles",
          tableTitle: tableTitle || "Access Roles & Policies",
          tableSubtitle:
            tableSubtitle ||
            "Define security profiles, granular permissions, privilege hierarchies, and user assignments",
          searchPlaceholder: searchPlaceholder || "Search roles by name or key...",
          addBtnText: "Add Role",
          headerIcon: headerIcon || "Shield",
          headerTitle: headerTitle || "Role Permissions & RBAC",
          headerSub:
            headerSub ||
            "Define security profiles, granular permissions, privilege hierarchies, and user assignments",
          formFields: (ctx) =>
            buildRoleFormFields({
              editingRole: ctx.editingItem,
              pageOptions: rolePageOptions,
              permissionOptions: rolePermissionOptions,
              userRole: activeRole,
              selectedPages: roleSelectedPages ?? ctx.editingItem?.pages,
              selectedPermissions: roleSelectedPermissions ?? ctx.editingItem?.permissions,
              onPagesChange: handleRolePagesChange,
              onPermissionsChange: handleRolePermissionsChange,
            }),
        };
      }
      if (entityName === "User") {
        return {
          showSidebar: showSidebar !== undefined ? showSidebar : true,
          sidebarTitle: sidebarTitle || "Roles",
          tableTitle: tableTitle || "User Directory",
          tableSubtitle:
            tableSubtitle ||
            (activeTab === "trash"
              ? "Deactivated system users in trash"
              : userRoleFilter !== "all"
                ? `Authenticated platform operators for ${userCategory || userRoleFilter} role`
                : "Authenticated platform operators, administrators, and vendor partners"),
          searchPlaceholder: searchPlaceholder || "Search users by name, email, role, or phone...",
          addBtnText: "Add User",
          headerIcon: headerIcon || "Users",
          headerTitle: headerTitle || "System Users",
          headerSub:
            headerSub ||
            "Manage authorized platform operators, credential assignments, active sessions, and access roles",
          formFields: (ctx) =>
            buildUserFormFields({
              editingUser: ctx.editingItem,
              roleOptions: dynamicRoleOptions,
              userRole: activeRole,
            }),
        };
      }
      if (entityName === "Project") {
        return {
          showSidebar: showSidebar !== undefined ? showSidebar : false,
          sidebarTitle: sidebarTitle || "Workspaces",
          tableTitle: tableTitle || "Project Workspaces",
          tableSubtitle:
            tableSubtitle || "Manage GitHub, Hostinger, and Social Media integration credentials",
          searchPlaceholder: searchPlaceholder || "Search projects...",
          addBtnText: "Add Project",
          headerIcon: headerIcon || "Builder",
          headerTitle: headerTitle || "Project Workspaces",
          headerSub:
            headerSub ||
            "Manage GitHub, Hostinger, and Social Media integration credentials & project workspaces",
          formFields: (ctx) =>
            buildProjectFormFields({
              editingProject: ctx.editingItem,
              activeTab,
              selectedType: projectSelectedType,
              specsOverride: projectSpecsOverride,
              userRole: activeRole,
            }),
        };
      }
      return {
        showSidebar: showSidebar !== undefined ? showSidebar : resolvedSidebarItems.length > 0,
        sidebarTitle: sidebarTitle || "Categories",
        tableTitle: tableTitle || `${entityName} List`,
        tableSubtitle:
          tableSubtitle || `Manage ${entityName.toLowerCase()} entries, details, and status updates`,
        searchPlaceholder: searchPlaceholder || `Search ${itemName || entityName.toLowerCase()}...`,
        addBtnText: addBtnText || `Add ${entityName || "Item"}`,
        headerIcon,
        headerTitle,
        headerSub,
        formFields: null,
      };
    }, [
      entityName,
      showSidebar,
      resolvedSidebarItems.length,
      sidebarTitle,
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
      projectSelectedType,
      projectSpecsOverride,
    ]);

    const lastParamsRef = React.useRef("");
    const onFetchRef = React.useRef(onFetch);
    const rolesRef = React.useRef(roles);
    React.useEffect(() => {
      onFetchRef.current = onFetch;
    }, [onFetch]);
    React.useEffect(() => {
      rolesRef.current = roles;
    }, [roles]);

    const fetchData = React.useCallback(
      (force = false) => {
        if (!onFetchRef.current) return;
        const params = {
          page: activePage,
          limit: showCards ? 100 : ITEMS_PER_PAGE,
          isDeleted: activeTab === "trash",
        };
        const trimmed = typeof activeSearch === "string" ? activeSearch.trim() : "";
        if (trimmed) params.search = trimmed;
        if (statusFilter !== "all") params.isActive = statusFilter === "Active";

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
            params.role = matched?.rolename || matched?.name || loggedInUserRoleName || loggedInUserRoleKey;
          } else if (userRoleFilter !== "all") {
            const target = userRoleFilter.toLowerCase().trim();
            const matched = currentRoles.find(
              (r) => String(r.rolename || r.role || r.name || "").toLowerCase().trim() === target,
            );
            if (matched?._id) params.roleId = matched._id;
            params.role = matched?.rolename || matched?.name || target;
          }
        } else if (entityName === "Role" && roleFilter !== "all") {
          params.search = roleFilter;
        }

        const paramsKey = `${entityName}:${activeTab}:${JSON.stringify(params)}`;
        if (!force && lastParamsRef.current === paramsKey) return;
        lastParamsRef.current = paramsKey;
        onFetchRef.current(params, { activeTab, entityName });
      },
      [
        activePage,
        showCards,
        activeTab,
        activeSearch,
        statusFilter,
        entityName,
        isPrivilegedUser,
        currentUser,
        loggedInUserRoleKey,
        loggedInUserRoleId,
        loggedInUserRoleName,
        userRoleFilter,
        roleFilter,
      ],
    );

    React.useEffect(() => {
      fetchData();
    }, [fetchData]);

    React.useEffect(() => {
      const handleSync = (e) => {
        if (e.detail?.opened === "app") setIsSidebarCollapsed(true);
      };
      window.addEventListener("sidebar-toggle-sync", handleSync);
      return () => window.removeEventListener("sidebar-toggle-sync", handleSync);
    }, []);

    const handleToggleSidebar = React.useCallback(() => {
      const nextCollapsed = !isSidebarCollapsed;
      setIsSidebarCollapsed(nextCollapsed);
      if (!nextCollapsed && typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("sidebar-toggle-sync", { detail: { opened: "mainlayout" } }));
      }
    }, [isSidebarCollapsed]);
    const handleToggleFilters = React.useCallback(() => setShowFilters((p) => !p), []);

    const handleSidebarClick = React.useCallback(
      (item) => {
        if (onSidebarItemClick) return onSidebarItemClick(item);
        if (entityName !== "User" || !isPrivilegedUser) return;
        const targetCategory = item.name || "All Users";
        setUserCategory(targetCategory);
        setUserRoleFilter(
          item.role || (targetCategory.toLowerCase() === "all users" ? "all" : targetCategory.toLowerCase()),
        );
        setInternalPage(1);
      },
      [onSidebarItemClick, entityName, isPrivilegedUser],
    );

    const handleSearchChange = React.useCallback(
      (val) => {
        if (controlledOnSearchChange) return controlledOnSearchChange(val);
        setInternalSearch(typeof val === "string" ? val : val?.target?.value || "");
        setInternalPage(1);
      },
      [controlledOnSearchChange],
    );

    const handlePageChange = React.useCallback(
      (p) => (controlledOnPageChange ? controlledOnPageChange(p) : setInternalPage(p)),
      [controlledOnPageChange],
    );

    const handleTabChange = React.useCallback(
      (tabValue) => {
        const next = typeof tabValue === "string" ? tabValue : tabValue?.value || "all";
        if (controlledOnTabChange) return controlledOnTabChange(next);
        setInternalTab(next);
        setInternalPage(1);
        setSelectedIds([]);
      },
      [controlledOnTabChange],
    );

    const handleStatusFilterChange = React.useCallback((val) => {
      setStatusFilter(typeof val === "string" ? val : val?.target?.value || "all");
      setInternalPage(1);
    }, []);

    const handleSelectRow = React.useCallback((rowOrId) => {
      const id = typeof rowOrId === "object" ? rowOrId?.id || rowOrId?._id : rowOrId;
      if (id) setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
    }, []);

    const handleSelectAll = React.useCallback(
      (checked) => {
        if (!checked || !Array.isArray(data)) return setSelectedIds([]);
        const allIds = data.map((it) => it.id || it._id).filter(Boolean);
        setSelectedIds((prev) => (prev.length === allIds.length && allIds.length > 0 ? [] : allIds));
      },
      [data],
    );

    const handleOpenAddModal = React.useCallback(() => {
      setInternalEditingItem(null);
      if (entityName === "Role") {
        setRoleSelectedPages(["Full_Access"]);
        setRoleSelectedPermissions(["Full_Access"]);
      } else if (entityName === "Project") {
        setProjectSelectedType(null);
        setProjectSpecsOverride(null);
      }
      setInternalIsModalOpen(true);
    }, [entityName]);

    const handleCloseModal = React.useCallback(() => {
      setIsFormSubmitting(false);
      setInternalIsModalOpen(false);
      setInternalEditingItem(null);
      if (entityName === "Role") {
        setRoleSelectedPages(null);
        setRoleSelectedPermissions(null);
      } else if (entityName === "Project") {
        setProjectSelectedType(null);
        setProjectSpecsOverride(null);
      }
    }, [entityName]);

    const handleEdit = React.useCallback(
      (row) => {
        setInternalEditingItem(row);
        if (entityName === "Project") {
          setProjectSelectedType(row?.type || null);
          setProjectSpecsOverride(null);
        }
        if (entityName === "Role" && row) {
          const rawPages = Array.isArray(row.pages) && row.pages.length ? row.pages : ["Full_Access"];
          setRoleSelectedPages(rawPages);
          setRoleSelectedPermissions(
            Array.isArray(row.permissions) && row.permissions.length
              ? row.permissions
              : getPermissionsForPages(rawPages),
          );
        }
        setInternalIsModalOpen(true);
      },
      [entityName],
    );

    const handleDelete = React.useCallback(
      async (row) => {
        if (!onDelete && !onBulkDelete) return;
        const targetId = resolveEntityId(row);
        const name = row?.rolename || row?.fullname || row?.name || row?.title || entityName;
        const isTrash = activeTab === "trash" || Boolean(row?.isDeleted);
        try {
          let res;
          if (isTrash && onBulkDelete) {
            try {
              res = await onBulkDelete({ ids: [targetId], permanent: true, force: true });
            } catch (err) {
              if (!onDelete) throw err;
              res = await onDelete(targetId, true);
            }
          } else if (onDelete) {
            res = await onDelete(targetId, isTrash);
          } else {
            res = await onBulkDelete({ ids: [targetId], permanent: isTrash, force: isTrash });
          }
          if (res?.unwrap) await res.unwrap();
          showToast(`${entityName} "${name}" ${isTrash ? "permanently removed!" : "moved to trash!"}`, "success");
          setSelectedIds((prev) => prev.filter((i) => i !== targetId && i !== row?.id && i !== row?._id));
          fetchData(true);
        } catch (err) {
          showToast(err?.message || (typeof err === "string" ? err : `Failed to delete ${entityName.toLowerCase()}`), "danger");
        }
      },
      [onDelete, onBulkDelete, entityName, activeTab, fetchData],
    );

    const handleRestore = React.useCallback(
      async (row) => {
        if (!onEdit) return;
        const targetId = resolveEntityId(row);
        const name = row?.rolename || row?.fullname || row?.name || row?.title || entityName;
        try {
          const res = await onEdit(targetId, { isDeleted: false });
          if (res?.unwrap) await res.unwrap();
          showToast(`${entityName} "${name}" restored from trash!`, "success");
          fetchData(true);
        } catch (err) {
          showToast(err?.message || (typeof err === "string" ? err : `Failed to restore ${entityName.toLowerCase()}`), "danger");
        }
      },
      [onEdit, entityName, fetchData],
    );

    const handleBulkDelete = React.useCallback(async () => {
      if (!selectedIds.length || (!onBulkDelete && !onDelete)) return;
      const isTrash = activeTab === "trash";
      const allIds = Array.from(
        new Set(
          selectedIds
            .map((sid) => {
              const found = (Array.isArray(data) ? data : []).find((it) => it?.id === sid || it?._id === sid);
              return resolveEntityId(found) || sid;
            })
            .filter(Boolean),
        ),
      );
      try {
        if (onBulkDelete) {
          const res = await onBulkDelete({ ids: allIds, permanent: isTrash, force: isTrash });
          if (res?.unwrap) await res.unwrap();
        } else {
          await Promise.all(allIds.map((id) => Promise.resolve(onDelete(id, isTrash)).then((r) => (r?.unwrap ? r.unwrap() : r))));
        }
        showToast(
          `${selectedIds.length} ${entityName.toLowerCase()}(s) ${isTrash ? "permanently removed!" : "moved to trash!"}`,
          "success",
        );
        setSelectedIds([]);
        fetchData(true);
      } catch (err) {
        showToast(err?.message || (typeof err === "string" ? err : `Failed to bulk delete ${entityName.toLowerCase()}s`), "danger");
      }
    }, [onBulkDelete, onDelete, selectedIds, activeTab, entityName, data, fetchData]);

    const handleFormSubmit = React.useCallback(
      async (formData) => {
        setIsFormSubmitting(true);
        let payload = { ...formData };
        if (formData.image !== undefined) {
          payload.image = await resolveImageValue(formData.image, internalEditingItem?.image || "");
        }
        const activeCreatorId = getActiveCreatorId(currentUser);
        if (activeCreatorId) payload.createdBy = activeCreatorId;
        if (formData.isActive !== undefined) {
          payload.isActive = sanitizeIsActive(formData, {
            userRole: activeRole,
            isEditing: Boolean(internalEditingItem),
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
          payload.pages = Array.isArray(payload.pages) && payload.pages.length ? payload.pages : ["Full_Access"];
        }

        try {
          if (transformPayload) {
            payload = await transformPayload(formData, {
              editingItem: internalEditingItem,
              currentUser,
              activeCreatorId,
              basePayload: payload,
            });
          }

          if (internalEditingItem) {
            const targetId = resolveEntityId(internalEditingItem);
            const res = await onEdit?.(targetId, payload);
            const unwrapped = res?.unwrap ? await res.unwrap() : res;
            if (entityName === "User" && currentUser) {
              const curIds = [currentUser._id, currentUser.id].filter(Boolean).map(String);
              const editIds = [internalEditingItem._id, internalEditingItem.id].filter(Boolean).map(String);
              const curEmail = String(currentUser.email || "").toLowerCase().trim();
              const editEmail = String(internalEditingItem.email || payload.email || "").toLowerCase().trim();
              if (editIds.some((id) => curIds.includes(id)) || (curEmail && curEmail === editEmail)) {
                const rawSaved = unwrapped?.user || unwrapped?.data || unwrapped;
                const savedObj = rawSaved && typeof rawSaved === "object" ? rawSaved : {};
                const nextImg = payload.image === "" ? "" : savedObj.image || savedObj.avatar || payload.image || "";
                const syncedUser = {
                  ...currentUser,
                  ...internalEditingItem,
                  ...payload,
                  ...savedObj,
                  image: nextImg,
                  avatar: nextImg,
                  _avatarCleared: payload.image === "",
                };
                setCurrentUser(syncedUser);
                dispatch(setAuthUser(syncedUser));
                dispatch(userApi.util.invalidateTags(["User", "Auth"]));
              }
            }
            const name = payload.rolename || payload.fullname || payload.title || payload.name || entityName;
            showToast(`${entityName} "${name}" updated successfully!`, "success");
          } else {
            if (onAdd) {
              const res = await onAdd(payload);
              if (res?.unwrap) await res.unwrap();
            } else if (entityName === "User") {
              await registerApi({ ...payload, isOtpVerified: true });
            }
            const name = payload.rolename || payload.fullname || payload.title || payload.name || entityName;
            showToast(`${entityName} "${name}" created successfully!`, "success");
          }
          handleCloseModal();
          fetchData(true);
        } catch (err) {
          showToast(err?.message || (typeof err === "string" ? err : `Failed to save ${entityName.toLowerCase()}`), "danger");
        } finally {
          setIsFormSubmitting(false);
        }
      },
      [
        internalEditingItem,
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
        dispatch,
      ],
    );

    const canEditEntity = isPrivilegedUser || canPerformAction(activeRole, "edit", entityName);
    const canTrashEntity = isPrivilegedUser || canPerformAction(activeRole, "delete", entityName);
    const hasCrudForm = Boolean(entityConfig.formFields || formFields);

    const handleRetry = React.useCallback(() => fetchData(true), [fetchData]);
    const handleCardActionClick = React.useCallback(
      (item) => (onCardClick ? onCardClick(item, handleEdit) : hasCrudForm ? handleEdit(item) : undefined),
      [onCardClick, hasCrudForm, handleEdit],
    );

    const resolvedQuickAction = React.useMemo(
      () =>
        quickAction || (
          <div className="flex items-center gap-8">
            {selectedIds.length > 0 && (onBulkDelete || onDelete) && canTrashEntity && (
              <Button
                text={`Delete (${selectedIds.length})`}
                version="v2"
                bg="danger"
                variant="outline"
                border="danger"
                color="white"
                icon="Trash"
                onClick={handleBulkDelete}
              />
            )}
            {showAddButton && (onAdd || entityName === "User") && canEditEntity && (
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
        ),
      [
        quickAction,
        selectedIds.length,
        onBulkDelete,
        onDelete,
        canTrashEntity,
        handleBulkDelete,
        showAddButton,
        onAdd,
        entityName,
        canEditEntity,
        entityConfig.addBtnText,
        handleOpenAddModal,
      ],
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
            setInternalPage(1);
          },
        },
        {
          type: "select",
          label: "Role Status",
          options: STATUS_OPTIONS,
          value: statusFilter,
          onChange: handleStatusFilterChange,
        },
        {
          type: "select",
          label: "Required Permission Capability",
          options: [{ label: "All Permissions", value: "all" }, ...rolePermissionOptions],
          value: permissionFilter,
          onChange: (v) => {
            setPermissionFilter(typeof v === "string" ? v : v?.value || "all");
            setInternalPage(1);
          },
        },
      ];
    }, [entityName, dynamicRoleOptions, roleFilter, statusFilter, handleStatusFilterChange, rolePermissionOptions, permissionFilter]);

    const resolvedFilterInputs = React.useMemo(() => {
      if (filterFields?.length > 0) return <FilterForm fields={filterFields} className="sm-grid-cols-1" />;
      if (defaultRoleFilterFields) return <FilterForm fields={defaultRoleFilterFields} className="sm-grid-cols-1" />;
      if (showStatusFilter) {
        return (
          <FilterForm
            className="sm-grid-cols-1"
            fields={[
              {
                type: "select",
                label: `${entityName || "Item"} Status`,
                options: STATUS_OPTIONS,
                value: statusFilter,
                onChange: handleStatusFilterChange,
              },
            ]}
          />
        );
      }
      return null;
    }, [filterFields, defaultRoleFilterFields, showStatusFilter, entityName, statusFilter, handleStatusFilterChange]);

    const hasActiveFilters =
      controlledHasActiveFilters !== undefined
        ? controlledHasActiveFilters
        : String(activeTab).toLowerCase() !== "trash" &&
        (statusFilter !== "all" ||
          Boolean(activeSearch) ||
          roleFilter !== "all" ||
          permissionFilter !== "all" ||
          (entityName === "User" && isPrivilegedUser && userRoleFilter !== "all"));

    const handleClearAllFilters = React.useCallback(() => {
      if (controlledOnClearAllFilters) return controlledOnClearAllFilters();
      if (onClearFilters) return onClearFilters();
      setStatusFilter("all");
      setInternalSearch("");
      setInternalPage(1);
      setSelectedIds([]);
      setRoleFilter("all");
      setPermissionFilter("all");
      if (entityName === "User" && isPrivilegedUser) {
        setUserRoleFilter("all");
        setUserCategory("All Users");
      }
      showToast(`${entityName} filters reset`, "info");
    }, [controlledOnClearAllFilters, onClearFilters, entityName, isPrivilegedUser]);

    const resolvedFormFields = React.useMemo(() => {
      if (!internalIsModalOpen) return [];
      if (entityConfig.formFields) return entityConfig.formFields({ editingItem: internalEditingItem });
      if (typeof formFields === "function") return formFields({ editingItem: internalEditingItem, activeTab, entityName });
      return Array.isArray(formFields) ? formFields : [];
    }, [internalIsModalOpen, entityConfig, formFields, internalEditingItem, activeTab, entityName]);

    const resolvedData = React.useMemo(() => {
      let list = Array.isArray(data) ? data : [];
      if (entityName === "Role") {
        if (permissionFilter !== "all") {
          list = list.filter((r) => Array.isArray(r.permissions) && r.permissions.includes(permissionFilter));
        }
        if (roleFilter !== "all") {
          const target = roleFilter.toLowerCase().trim();
          list = list.filter((r) => String(r.rolename || r.role || r.name || "").toLowerCase().trim() === target);
        }
      } else if (entityName === "User" && userRoleFilter !== "all") {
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
      } else if (entityName === "Project" && activeTab !== "trash" && activeTab !== "all") {
        const target = String(activeTab || "").toLowerCase();
        list = list.filter((p) => String(p?.type || "").toLowerCase() === target);
      }
      return list;
    }, [data, entityName, activeTab, permissionFilter, roleFilter, userRoleFilter, roles]);

    const currentTableColumns = React.useMemo(() => {
      const cols = typeof columns === "function" ? columns(activeTab) : columns;
      if (!Array.isArray(cols)) return cols;
      return cols.map((c) => {
        const acc = String(c?.accessor || "").toLowerCase();
        const hdr = String(c?.header || "").toLowerCase();
        return acc === "createdat" || acc === "updatedat" || hdr.includes("created") || hdr.includes("updated")
          ? { ...c, dateFormat: c.dateFormat || "datetime-long", style: { minWidth: "175px", ...(c.style || {}) } }
          : c;
      });
    }, [columns, activeTab]);

    const currentTotalItems =
      total !== undefined && total !== null
        ? Math.max(Number(total) || 0, resolvedData.length)
        : resolvedData.length;

    const paginatedData = React.useMemo(
      () =>
        resolvedData.length > ITEMS_PER_PAGE
          ? resolvedData.slice((activePage - 1) * ITEMS_PER_PAGE, activePage * ITEMS_PER_PAGE)
          : resolvedData,
      [resolvedData, activePage],
    );

    return (
      <Container version="v0" style={{ height: "100%" }}>
        <div className="flex w-full h-full overflow-hidden bg-forth">
          {entityConfig.showSidebar && (
            <MainLayoutSidebar
              sidebarTitle={entityConfig.sidebarTitle}
              items={resolvedSidebarItems}
              selectedItem={selectedSidebarItem !== undefined ? selectedSidebarItem : userCategory}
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
              showFilterBar={showFilterBar}
              onToggleFilters={handleToggleFilters}
            />

            <div className="p-12 bg-forth">
              {children}

              {showCards && (
                <MainLayoutCardGrid
                  items={resolvedData}
                  loading={loading}
                  errorMessage={cardError}
                  errorTitle={cardErrorTitle || `Unable to load ${entityName.toLowerCase()}s`}
                  onRetry={onRetry || handleRetry}
                  isTrash={activeTab === "trash"}
                  defaultDescription={cardDefaultDescription}
                  renderCardBody={renderCardBody}
                  onCardClick={onCardClick || hasCrudForm ? handleCardActionClick : undefined}
                  onCardEdit={onCardEdit || (hasCrudForm ? handleEdit : undefined)}
                  onCardDelete={onCardDelete || (onDelete || onBulkDelete ? handleDelete : undefined)}
                  onCardRestore={onCardRestore || (onEdit ? handleRestore : undefined)}
                  cardActionDisabled={cardActionDisabled}
                  emptyText={
                    cardEmptyText ||
                    (activeTab === "trash"
                      ? `No deleted ${entityName.toLowerCase()}s in trash.`
                      : `No ${entityName.toLowerCase()}s found.`)
                  }
                  emptyActionText={cardEmptyActionText || entityConfig.addBtnText}
                  onEmptyAction={onCardEmptyAction || (hasCrudForm ? handleOpenAddModal : undefined)}
                />
              )}

              {showTable && currentTableColumns?.length > 0 && (
                <div className="bg-white p-14 rounded-10">
                  <Table
                    title={entityConfig.tableTitle}
                    subtitle={entityConfig.tableSubtitle}
                    data={paginatedData}
                    columns={currentTableColumns}
                    totalItems={currentTotalItems}
                    itemsPerPage={ITEMS_PER_PAGE}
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
                    allowAllRoleActions={isPrivilegedUser}
                    showActionsForAllRoles={isPrivilegedUser}
                    currentRole={activeRole}
                    userRole={activeRole}
                    selectedRows={selectedIds}
                    onSelectRow={handleSelectRow}
                    onSelectAll={handleSelectAll}
                    onEdit={onEdit || hasCrudForm ? handleEdit : undefined}
                    onDelete={onDelete || onBulkDelete ? handleDelete : undefined}
                    viewTitle={`View ${entityName} Details`}
                    editTitle={`Edit ${entityName}`}
                    deleteTitle={
                      activeTab === "trash" ? `Permanently Delete ${entityName}` : `Delete ${entityName}`
                    }
                  />
                </div>
              )}

              {showModal && hasCrudForm && (
                <Modal
                  isOpen={internalIsModalOpen}
                  onClose={handleCloseModal}
                  title={
                    internalEditingItem
                      ? `Edit ${entityName}: ${internalEditingItem.rolename ||
                      internalEditingItem.fullname ||
                      internalEditingItem.productName ||
                      internalEditingItem.blogName ||
                      internalEditingItem.categoryName ||
                      internalEditingItem.pageName ||
                      internalEditingItem.name ||
                      internalEditingItem.title ||
                      ""
                      }`
                      : `Add New ${entityName}`
                  }
                  size={entityName === "User" || entityName === "Role" ? "sm" : "md"}
                  type="sidebar"
                  placement="right"
                  footer={null}
                >
                  {isFormSubmitting ? (
                    <ModalFormSkeleton fieldCount={resolvedFormFields.length || 4} />
                  ) : (
                    <FormBuilder
                      key={internalEditingItem ? internalEditingItem.id || internalEditingItem._id : "new-crud-item"}
                      fields={resolvedFormFields}
                      submitType="json"
                      onChange={handleModalFormChange}
                      onSubmit={handleFormSubmit}
                      isSubmitting={isFormSubmitting}
                      submitText={internalEditingItem ? `Update ${entityName}` : `Save ${entityName}`}
                      col="1"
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
