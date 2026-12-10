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

const ITEMS_PER_PAGE = 5;

const getItemLabel = (it, fallback = "Item") => it?.title || it?.name || it?.label || fallback;

const EntityCard = React.memo(({ item, isTrash = false, defaultDescription = "", renderBody, onClick, onEdit, onDelete }) => (
  <div
    onClick={onClick ? () => onClick(item) : undefined}
    className={`bg-white px-16 py-14 relative rounded-5 ${onClick ? "cursor-pointer" : ""}`}
  >
    <div className="flex items-center justify-between gap-8 mb-6">
      <p className="mini-text text-gray font-600">{item.id || "ITEM"}</p>
      <Badge size="sm" variant="status" text={isTrash ? "Deleted" : item.isActive !== false ? "Active" : "Inactive"} />
    </div>
    <h3 className="mid-text font-600 text-dark capitalize line-clamp1">{getItemLabel(item)}</h3>
    {(item.description || defaultDescription) && (
      <p className="mini-text text-gray mt-2 line-clamp2">{item.description || defaultDescription}</p>
    )}
    {renderBody?.(item)}
    <div className="flex items-center justify-between gap-8 bordh py-4 mt-12" onClick={(e) => e.stopPropagation()}>
      <p className="mini-text font-400 text-gray">{item.createdAt ? formatDate(item.createdAt) : ""}</p>
      <div className="flex items-center gap-4">
        {!isTrash && onEdit && (
          <Button version="none" bg="transparent" color="gray" icon="Edit" title="Edit item" className="w-max p-1" onClick={() => onEdit(item)} />
        )}
        {onDelete && (
          <Button version="none" bg="transparent" color="gray" icon="Trash" title={isTrash ? "Delete permanently" : "Move to trash"} className="w-max p-1" onClick={() => onDelete(item)} />
        )}
      </div>
    </div>
  </div>
));
EntityCard.displayName = "EntityCard";

const CategoryItem = React.memo(({ cat, selectedItem, onClick, isCollapsed }) => {
  const sel = String(selectedItem || "").toLowerCase();
  const isActive = Boolean(sel) && [cat.key, cat.name, cat.label].filter(Boolean).some((v) => String(v).toLowerCase() === sel);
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

const MainLayoutSidebar = React.memo(({ sidebarTitle, sidebarSub, items, selectedItem, isCollapsed, onToggleCollapse, onItemClick }) => (
  <aside
    className={`${isCollapsed ? "w-5" : "w-20 px-10"} bg-white py-6 bordr h-full overflow-y-auto overflow-x-hidden`}
    style={{ transition: "width 0.25s cubic-bezier(0.4, 0, 0.2, 1)", flexShrink: 0, minWidth: isCollapsed ? 60 : 240, boxSizing: "border-box" }}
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
        <CategoryItem key={item.key || item.name || idx} cat={item} selectedItem={selectedItem} onClick={() => onItemClick(item)} isCollapsed={isCollapsed} />
      ))}
    </div>
  </aside>
));
MainLayoutSidebar.displayName = "MainLayoutSidebar";

const MainLayoutHeader = React.memo(({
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
                  {hasActiveFilters && (
                    <Button version="v2" bg="forth" color="gray" onClick={onClearAllFilters} className="flex items-center gap-4">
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
});
MainLayoutHeader.displayName = "MainLayoutHeader";

const MainLayout = React.memo(
  React.forwardRef(({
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
  }, ref) => {
    const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(true);
    const [showFilters, setShowFilters] = React.useState(false);
    const [internalSidebarItem, setInternalSidebarItem] = React.useState(sidebarItems[0]?.name || "");
    const [internalTab, setInternalTab] = React.useState(() => tabs[0]?.value || tabs[0]?.name || "all");
    const [searchQuery, setSearchQuery] = React.useState("");
    const [statusFilter, setStatusFilter] = React.useState("all");
    const [currentPage, setCurrentPage] = React.useState(1);
    const [selectedIds, setSelectedIds] = React.useState([]);
    const [isModalOpen, setIsModalOpen] = React.useState(false);
    const [editingItem, setEditingItem] = React.useState(null);

    const activeTab = controlledActiveTab !== undefined ? controlledActiveTab : internalTab;
    const activeSidebar = selectedSidebarItem !== undefined ? selectedSidebarItem : internalSidebarItem;
    const hasSidebar = showSidebar ?? sidebarItems.length > 0;

    React.useEffect(() => {
      const onSync = (e) => {
        if (e.detail?.opened === "app") setIsSidebarCollapsed(true);
      };
      window.addEventListener("sidebar-toggle-sync", onSync);
      return () => window.removeEventListener("sidebar-toggle-sync", onSync);
    }, []);

    const handleToggleSidebar = React.useCallback(() => {
      setIsSidebarCollapsed((prev) => {
        const next = !prev;
        if (!next && typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("sidebar-toggle-sync", { detail: { opened: "mainlayout" } }));
        }
        return next;
      });
    }, []);

    const handleSidebarClick = React.useCallback(
      (item) => {
        if (onSidebarItemClick) return onSidebarItemClick(item);
        setInternalSidebarItem(item?.key || item?.name || "");
        setCurrentPage(1);
      },
      [onSidebarItemClick],
    );

    const handleTabChange = React.useCallback(
      (tab) => {
        const next = typeof tab === "string" ? tab : tab?.value || tab?.name || "all";
        if (controlledOnTabChange) return controlledOnTabChange(next);
        setInternalTab(next);
        setCurrentPage(1);
        setSelectedIds([]);
      },
      [controlledOnTabChange],
    );

    const handleOpenAdd = React.useCallback((prefill = null) => {
      setEditingItem(prefill && typeof prefill === "object" && !prefill.nativeEvent ? prefill : null);
      setIsModalOpen(true);
    }, []);

    const handleOpenEdit = React.useCallback((row) => {
      setEditingItem(row);
      setIsModalOpen(true);
    }, []);

    const handleCloseModal = React.useCallback(() => {
      setIsModalOpen(false);
      setEditingItem(null);
    }, []);

    React.useImperativeHandle(
      ref,
      () => ({ openAdd: handleOpenAdd, openEdit: handleOpenEdit }),
      [handleOpenAdd, handleOpenEdit],
    );

    const filteredData = React.useMemo(() => {
      let list = Array.isArray(data) ? data : [];
      if (statusFilter === "Active") list = list.filter((it) => it?.isActive !== false);
      else if (statusFilter === "Inactive") list = list.filter((it) => it?.isActive === false);
      const q = searchQuery.trim().toLowerCase();
      if (q) list = list.filter((it) => Object.values(it || {}).some((v) => typeof v !== "object" && String(v || "").toLowerCase().includes(q)));
      return list;
    }, [data, statusFilter, searchQuery]);

    const paginatedData = React.useMemo(
      () => (filteredData.length > ITEMS_PER_PAGE ? filteredData.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE) : filteredData),
      [filteredData, currentPage],
    );

    const hasModalFields = Array.isArray(formFields) ? formFields.length > 0 : typeof formFields === "function";
    const resolvedFormFields = React.useMemo(() => {
      if (!isModalOpen) return [];
      return typeof formFields === "function" ? formFields({ editingItem, activeTab, entityName }) : formFields;
    }, [isModalOpen, formFields, editingItem, activeTab, entityName]);

    const filterInputs = React.useMemo(() => {
      if (filterFields.length > 0) return <FilterForm fields={filterFields} className="sm-grid-cols-1" />;
      if (!showStatusFilter) return null;
      return (
        <FilterForm
          className="sm-grid-cols-1"
          fields={[{
            type: "select",
            label: `${entityName} Status`,
            options: STATUS_OPTIONS,
            value: statusFilter,
            onChange: (v) => { setStatusFilter(typeof v === "string" ? v : v?.value || "all"); setCurrentPage(1); },
          }]}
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
            style={{ transition: "width 0.25s cubic-bezier(0.4, 0, 0.2, 1)", minWidth: 0, flex: 1 }}
          >
            <MainLayoutHeader
              headerIcon={headerIcon}
              headerTitle={headerTitle}
              headerSub={headerSub}
              quickAction={
                quickAction || (showAddButton && hasModalFields ? (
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
                ) : null)
              }
              showTabControls={showTabControls}
              tabs={tabs}
              activeTab={activeTab}
              onTabChange={handleTabChange}
              filterDescription={filterDescription || `Filter ${entityName.toLowerCase()}s by status or search keywords`}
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
                      onEdit={hasModalFields ? handleOpenEdit : undefined}
                    />
                  ))}
                </div>
              )}

              {showTable && columns.length > 0 && (
                <div className="bg-white p-14 rounded-10">
                  <Table
                    title={tableTitle || `${entityName} List`}
                    subtitle={tableSubtitle || `Manage ${entityName.toLowerCase()} records and status updates`}
                    data={paginatedData}
                    columns={columns}
                    totalItems={filteredData.length}
                    itemsPerPage={ITEMS_PER_PAGE}
                    page={currentPage}
                    onPageChange={setCurrentPage}
                    searchQuery={searchQuery}
                    onSearchChange={(v) => { setSearchQuery(typeof v === "string" ? v : v?.target?.value ?? ""); setCurrentPage(1); }}
                    searchPlaceholder={searchPlaceholder || `Search ${itemName}...`}
                    itemName={itemName}
                    entity={entityName}
                    collapsible={collapsible}
                    maxVisibleColumns={maxVisibleColumns}
                    minWidth={minWidth}
                    selectedRows={selectedIds}
                    onSelectRow={(rowOrId) => {
                      const id = typeof rowOrId === "object" ? rowOrId?.id || rowOrId?._id : rowOrId;
                      if (id) setSelectedIds((p) => (p.includes(id) ? p.filter((i) => i !== id) : [...p, id]));
                    }}
                    onSelectAll={(checked) => {
                      if (!checked) return setSelectedIds([]);
                      setSelectedIds(filteredData.map((it) => it.id || it._id).filter(Boolean));
                    }}
                    onEdit={hasModalFields ? handleOpenEdit : undefined}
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
                    key={editingItem ? `${editingItem.id || editingItem._id}` : "new-static-item"}
                    fields={resolvedFormFields}
                    submitType="json"
                    onChange={onFormChange}
                    onSubmit={(formData) => {
                      onSubmitForm?.(formData, editingItem);
                      handleCloseModal();
                    }}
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
  }),
);

MainLayout.displayName = "MainLayout";
export default MainLayout;
