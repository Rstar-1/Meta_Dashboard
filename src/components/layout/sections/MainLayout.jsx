import React from "react";

import Container from "../../common/Container";
import Badge from "../../common/Badge";
import Button from "../../common/Button";
import Tab from "../../common/Tab";
import Icon from "../../common/Icon";
import Table from "../../common/Table";
import Modal from "../../common/Modal";
import FilterForm from "../../forms/sections/FilterForm";
import FormBuilder from "../../forms/FormBuilder";
import { STATUS_OPTIONS } from "../../../utils/apiData";
import { formatDate } from "../../../utils";

/* ---------- constants ---------- */

const ITEMS_PER_PAGE = 5;
const WIDTH_TRANSITION = "width 0.25s cubic-bezier(0.4, 0, 0.2, 1)";
const SYNC_EVENT = "sidebar-toggle-sync";

const STATUS_MATCHERS = {
  Active: (it) => it?.isActive !== false,
  Inactive: (it) => it?.isActive === false,
};

/* ---------- generic helpers ---------- */

const getId = (it) => it?.id || it?._id;
const getItemLabel = (it, fallback = "Item") => it?.title || it?.name || it?.label || fallback;
const lower = (v) => String(v || "").toLowerCase();

/** Reads a value from a string, an input event, or an option object. */
const readValue = (v, fallback = "") =>
  typeof v === "string" ? v : v?.target?.value || v?.value || v?.name || fallback;

const getStatusText = (item, isTrash) =>
  isTrash ? "Deleted" : item.isActive !== false ? "Active" : "Inactive";

const matchesSearch = (item, q) =>
  Object.values(item || {}).some((v) => typeof v !== "object" && lower(v).includes(q));

/** Uses the parent's value when it is passed, otherwise local state. */
const useControllable = (controlledValue, initialValue) => {
  const [internal, setInternal] = React.useState(initialValue);
  return [controlledValue !== undefined ? controlledValue : internal, setInternal];
};

/* ---------- entity card ---------- */

const EntityCard = React.memo(
  ({ item, isTrash = false, defaultDescription = "", renderBody, onClick, onEdit, onDelete }) => {
    const description = item.description || defaultDescription;
    const actions = [
      !isTrash && onEdit && { icon: "Edit", title: "Edit item", handler: onEdit },
      onDelete && { icon: "Trash", title: isTrash ? "Delete permanently" : "Move to trash", handler: onDelete },
    ].filter(Boolean);

    return (
      <div
        onClick={onClick ? () => onClick(item) : undefined}
        className={`bg-white px-16 py-14 relative rounded-5 ${onClick ? "cursor-pointer" : ""}`}
      >
        <div className="flex items-center justify-between gap-8 mb-6">
          <p className="mini-text text-gray font-600">{item.id || "ITEM"}</p>
          <Badge size="sm" variant="status" text={getStatusText(item, isTrash)} />
        </div>
        <h3 className="mid-text font-600 text-dark capitalize line-clamp1">{getItemLabel(item)}</h3>
        {description && <p className="mini-text text-gray mt-2 line-clamp2">{description}</p>}
        {renderBody?.(item)}
        <div className="flex items-center justify-between gap-8 bordh py-4 mt-12" onClick={(e) => e.stopPropagation()}>
          <p className="mini-text font-400 text-gray">{item.createdAt ? formatDate(item.createdAt) : ""}</p>
          <div className="flex items-center gap-4">
            {actions.map(({ icon, title, handler }) => (
              <Button
                key={icon}
                version="none"
                bg="transparent"
                color="gray"
                icon={icon}
                title={title}
                className="w-max p-1"
                onClick={() => handler(item)}
              />
            ))}
          </div>
        </div>
      </div>
    );
  },
);
EntityCard.displayName = "EntityCard";

/* ---------- sidebar ---------- */

const CategoryItem = React.memo(({ cat, selectedItem, onClick, isCollapsed }) => {
  const sel = lower(selectedItem);
  const isActive = Boolean(sel) && [cat.key, cat.name, cat.label].some((v) => v && lower(v) === sel);

  return (
    <div
      onClick={onClick}
      className={`flex items-center rounded-5 cursor-pointer ${isCollapsed ? "justify-center py-5" : "justify-between px-10 py-8"} ${isActive ? "bg-forth text-dark font-600" : "text-gray font-500"}`}
      title={isCollapsed ? cat.name : ""}
    >
      <div className="flex items-center gap-8">
        <div className={`${isCollapsed ? "icon-lg" : "icon-md"} rounded-5`} style={{ backgroundColor: cat.color || "var(--primary)" }}>
          {cat.icon ? (
            <Icon name={cat.icon} width="14" height="14" stroke="#ffffff" strokeWidth="2.5" />
          ) : (
            <p className="small-text text-white font-400">{cat.name?.charAt(0)?.toUpperCase()}</p>
          )}
        </div>
        {!isCollapsed && <p className="small-text line-clamp1">{cat.name || cat.label}</p>}
      </div>
      {!isCollapsed && typeof cat.count === "number" && (
        <p className={`mini-text ${isActive ? "text-secondary font-500" : "text-gray"}`}>{cat.count.toLocaleString()}</p>
      )}
    </div>
  );
});
CategoryItem.displayName = "CategoryItem";

const MainLayoutSidebar = React.memo(
  ({ sidebarTitle, sidebarSub, items, selectedItem, isCollapsed, onToggleCollapse, onItemClick }) => (
    <aside
      className={`${isCollapsed ? "w-5" : "w-20 px-10"} bg-white py-6 bordr h-full overflow-y-auto overflow-x-hidden`}
      style={{ transition: WIDTH_TRANSITION, flexShrink: 0, minWidth: isCollapsed ? 60 : 240, boxSizing: "border-box" }}
    >
      <div className={`flex items-center mt-6 mb-12 ${isCollapsed ? "justify-center" : "justify-between"}`}>
        {!isCollapsed && (
          <div>
            <h4 className="mid-text text-dark font-600 text-muted uppercase">{sidebarTitle}</h4>
            {sidebarSub && <p className="mini-text text-gray font-400 capitalize">{sidebarSub}</p>}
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
            key={item.key || item.name || idx}
            cat={item}
            selectedItem={selectedItem}
            onClick={() => onItemClick(item)}
            isCollapsed={isCollapsed}
          />
        ))}
      </div>
    </aside>
  ),
);
MainLayoutSidebar.displayName = "MainLayoutSidebar";

/* ---------- header ---------- */

const FilterActionButton = ({ icon, label, ...props }) => (
  <Button version="v2" className="flex items-center gap-4" {...props}>
    <Icon name={icon} width="12" height="12" strokeWidth="2.5" className="mr-4" />
    {label}
  </Button>
);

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
    const showFilterControls = showFilterBar && showTabControls && (filterDescription || filterInputs || hasActiveFilters);

    return (
      <div className="sticky top-0 left-0 w-full z-99">
        <div className="flex items-center justify-between bg-white px-14 py-9 bordb">
          <div className="flex items-center gap-12">
            {headerIcon && (
              <div className="bg-light-primary text-primary rounded-5 icon-lg">
                {typeof headerIcon === "string" ? <Icon name={headerIcon} width="18" height="18" /> : headerIcon}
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
                      <FilterActionButton
                        icon="Filter"
                        label={showFilters ? "Hide Filters" : "Filters"}
                        bg={showFilters ? "secondary" : "white"}
                        color={showFilters ? "white" : "secondary"}
                        border="secondary"
                        onClick={onToggleFilters}
                      />
                    )}
                    {hasActiveFilters && (
                      <FilterActionButton icon="Close" label="Clear Filters" bg="forth" color="gray" onClick={onClearAllFilters} />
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

/* ---------- main layout ---------- */

const MainLayout = React.memo(
  React.forwardRef(
    (
      {
        sidebarTitle = "Categories",
        sidebarSub = "Barasingha Developer",
        sidebarItems = [],
        selectedSidebarItem,
        onSidebarItemClick,
        showSidebar,
        headerIcon = "Grid",
        headerTitle = "Dashboard Section",
        headerSub = "",
        quickAction,
        showTabControls = true,
        tabs = [],
        activeTab: controlledActiveTab,
        onTabChange: controlledOnTabChange,
        filterDescription = "",
        filterFields = [],
        showFilterBar = true,
        showStatusFilter = true,
        hasActiveFilters: controlledHasActiveFilters,
        onClearAllFilters: controlledOnClearAllFilters,
        entityName = "Item",
        itemName = "items",
        data = [],
        columns = [],
        tableTitle,
        tableSubtitle,
        searchPlaceholder,
        maxVisibleColumns = 5,
        minWidth = "1050px",
        collapsible = true,
        showTable = true,
        showCards = false,
        defaultDescription = "",
        renderCardBody,
        onCardClick,
        showModal = true,
        showAddButton = true,
        addBtnText,
        formFields = [],
        onFormChange,
        onSubmitForm,
        customModal,
        children,
      },
      ref,
    ) => {
      const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(true);
      const [showFilters, setShowFilters] = React.useState(false);
      const [searchQuery, setSearchQuery] = React.useState("");
      const [statusFilter, setStatusFilter] = React.useState("all");
      const [currentPage, setCurrentPage] = React.useState(1);
      const [selectedIds, setSelectedIds] = React.useState([]);
      const [modal, setModal] = React.useState({ open: false, item: null });

      const [activeTab, setInternalTab] = useControllable(controlledActiveTab, () => tabs[0]?.value || tabs[0]?.name || "all");
      const [activeSidebar, setInternalSidebarItem] = useControllable(selectedSidebarItem, sidebarItems[0]?.name || "");

      const { open: isModalOpen, item: editingItem } = modal;
      const hasSidebar = showSidebar ?? sidebarItems.length > 0;
      const entityLower = entityName.toLowerCase();
      const hasModalFields = Array.isArray(formFields) ? formFields.length > 0 : typeof formFields === "function";

      /* sidebar sync with the app sidebar */
      React.useEffect(() => {
        const onSync = (e) => e.detail?.opened === "app" && setIsSidebarCollapsed(true);
        window.addEventListener(SYNC_EVENT, onSync);
        return () => window.removeEventListener(SYNC_EVENT, onSync);
      }, []);

      const handleToggleSidebar = React.useCallback(() => {
        const next = !isSidebarCollapsed;
        setIsSidebarCollapsed(next);
        if (!next) window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { opened: "mainlayout" } }));
      }, [isSidebarCollapsed]);

      const handleSidebarClick = React.useCallback(
        (item) => {
          if (onSidebarItemClick) return onSidebarItemClick(item);
          setInternalSidebarItem(item?.key || item?.name || "");
          setCurrentPage(1);
        },
        [onSidebarItemClick, setInternalSidebarItem],
      );

      const handleTabChange = React.useCallback(
        (tab) => {
          const next = readValue(tab, "all");
          if (controlledOnTabChange) return controlledOnTabChange(next);
          setInternalTab(next);
          setCurrentPage(1);
          setSelectedIds([]);
        },
        [controlledOnTabChange, setInternalTab],
      );

      /* modal */
      const handleOpenAdd = React.useCallback((prefill = null) => {
        const isItem = prefill && typeof prefill === "object" && !prefill.nativeEvent;
        setModal({ open: true, item: isItem ? prefill : null });
      }, []);
      const handleOpenEdit = React.useCallback((row) => setModal({ open: true, item: row }), []);
      const handleCloseModal = React.useCallback(() => setModal({ open: false, item: null }), []);
      const editHandler = hasModalFields ? handleOpenEdit : undefined;

      React.useImperativeHandle(ref, () => ({ openAdd: handleOpenAdd, openEdit: handleOpenEdit }), [handleOpenAdd, handleOpenEdit]);

      /* data */
      const filteredData = React.useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const matchStatus = STATUS_MATCHERS[statusFilter];
        return (Array.isArray(data) ? data : []).filter(
          (it) => (!matchStatus || matchStatus(it)) && (!q || matchesSearch(it, q)),
        );
      }, [data, statusFilter, searchQuery]);

      const paginatedData = React.useMemo(() => {
        if (filteredData.length <= ITEMS_PER_PAGE) return filteredData;
        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredData.slice(start, start + ITEMS_PER_PAGE);
      }, [filteredData, currentPage]);

      const resolvedFormFields = React.useMemo(() => {
        if (!isModalOpen) return [];
        return typeof formFields === "function" ? formFields({ editingItem, activeTab, entityName }) : formFields;
      }, [isModalOpen, formFields, editingItem, activeTab, entityName]);

      /* filters */
      const filterInputs = React.useMemo(() => {
        if (filterFields.length > 0) return <FilterForm fields={filterFields} className="sm-grid-cols-1" />;
        if (!showStatusFilter) return null;
        return (
          <FilterForm
            className="sm-grid-cols-1"
            fields={[
              {
                type: "select",
                label: `${entityName} Status`,
                options: STATUS_OPTIONS,
                value: statusFilter,
                onChange: (v) => {
                  setStatusFilter(readValue(v, "all"));
                  setCurrentPage(1);
                },
              },
            ]}
          />
        );
      }, [filterFields, showStatusFilter, entityName, statusFilter]);

      const hasActiveFilters = controlledHasActiveFilters ?? (statusFilter !== "all" || Boolean(searchQuery));

      const handleClearAllFilters = React.useCallback(() => {
        if (controlledOnClearAllFilters) return controlledOnClearAllFilters();
        setStatusFilter("all");
        setSearchQuery("");
        setCurrentPage(1);
      }, [controlledOnClearAllFilters]);

      /* table handlers */
      const handleSearchChange = React.useCallback((v) => {
        setSearchQuery(readValue(v));
        setCurrentPage(1);
      }, []);

      const handleSelectRow = React.useCallback((rowOrId) => {
        const id = typeof rowOrId === "object" ? getId(rowOrId) : rowOrId;
        if (id) setSelectedIds((p) => (p.includes(id) ? p.filter((i) => i !== id) : [...p, id]));
      }, []);

      const handleSelectAll = React.useCallback(
        (checked) => setSelectedIds(checked ? filteredData.map(getId).filter(Boolean) : []),
        [filteredData],
      );

      const handleSubmit = React.useCallback(
        (formData) => {
          onSubmitForm?.(formData, editingItem);
          handleCloseModal();
        },
        [onSubmitForm, editingItem, handleCloseModal],
      );

      const defaultQuickAction =
        showAddButton && hasModalFields ? (
          <Button
            text={addBtnText || `Add ${entityName}`}
            version="v2"
            bg="primary"
            variant="outline"
            border="primary"
            color="white"
            icon="Plus"
            onClick={() => handleOpenAdd(null)}
          />
        ) : null;

      return (
        <Container version="v0" style={{ height: "100%" }}>
          <div className="flex w-full h-full overflow-hidden bg-forth">
            {hasSidebar && (
              <MainLayoutSidebar
                sidebarTitle={sidebarTitle}
                sidebarSub={sidebarSub}
                items={sidebarItems}
                selectedItem={activeSidebar}
                isCollapsed={isSidebarCollapsed}
                onToggleCollapse={handleToggleSidebar}
                onItemClick={handleSidebarClick}
              />
            )}

            <div
              className={`${!hasSidebar ? "w-full" : isSidebarCollapsed ? "w-95" : "w-80"} h-full overflow-y-auto`}
              style={{ transition: WIDTH_TRANSITION, minWidth: 0, flex: 1 }}
            >
              <MainLayoutHeader
                headerIcon={headerIcon}
                headerTitle={headerTitle}
                headerSub={headerSub}
                quickAction={quickAction || defaultQuickAction}
                showTabControls={showTabControls}
                tabs={tabs}
                activeTab={activeTab}
                onTabChange={handleTabChange}
                filterDescription={filterDescription || `Filter ${entityLower}s by status or search keywords`}
                filterInputs={filterInputs}
                hasActiveFilters={hasActiveFilters}
                onClearAllFilters={handleClearAllFilters}
                showFilters={showFilters}
                showFilterBar={showFilterBar}
                onToggleFilters={() => setShowFilters((p) => !p)}
              />

              <div className="p-12 bg-forth">
                {children}

                {showCards && (
                  <div className="grid-cols-3 md-grid-cols-2 sm-grid-cols-1 gap-12">
                    {filteredData.map((item, idx) => (
                      <EntityCard
                        key={item._id || item.id || idx}
                        item={item}
                        isTrash={activeTab === "trash"}
                        defaultDescription={defaultDescription}
                        renderBody={renderCardBody}
                        onClick={onCardClick}
                        onEdit={editHandler}
                      />
                    ))}
                  </div>
                )}

                {showTable && columns.length > 0 && (
                  <div className="bg-white p-14 rounded-10">
                    <Table
                      title={tableTitle || `${entityName} List`}
                      subtitle={tableSubtitle || `Manage ${entityLower} records and status updates`}
                      data={paginatedData}
                      columns={columns}
                      totalItems={filteredData.length}
                      itemsPerPage={ITEMS_PER_PAGE}
                      page={currentPage}
                      onPageChange={setCurrentPage}
                      searchQuery={searchQuery}
                      onSearchChange={handleSearchChange}
                      searchPlaceholder={searchPlaceholder || `Search ${itemName}...`}
                      itemName={itemName}
                      entity={entityName}
                      collapsible={collapsible}
                      maxVisibleColumns={maxVisibleColumns}
                      minWidth={minWidth}
                      selectedRows={selectedIds}
                      onSelectRow={handleSelectRow}
                      onSelectAll={handleSelectAll}
                      onEdit={editHandler}
                    />
                  </div>
                )}

                {showModal && hasModalFields && (
                  <Modal
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    title={editingItem ? `Edit ${entityName}` : `Add New ${entityName}`}
                    size="md"
                    type="sidebar"
                    placement="right"
                    footer={null}
                  >
                    <FormBuilder
                      key={editingItem ? `${getId(editingItem)}` : "new-static-item"}
                      fields={resolvedFormFields}
                      submitType="json"
                      onChange={onFormChange}
                      onSubmit={handleSubmit}
                      submitText={editingItem ? `Update ${entityName}` : `Save ${entityName}`}
                      col="1"
                    />
                  </Modal>
                )}

                {customModal}
              </div>
            </div>
          </div>
        </Container>
      );
    },
  ),
);

MainLayout.displayName = "MainLayout";
export default MainLayout;