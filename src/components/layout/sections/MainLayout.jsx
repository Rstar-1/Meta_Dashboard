import React from "react";
import Container from "../../common/Container";
import Badge from "../../common/Badge";
import Button from "../../common/Button";
import Tab from "../../common/Tab";
import Icon from "../../common/Icon";
import Table from "../../common/Table";
import Skeleton from "../../common/Skeleton";
import Modal from "../../common/Modal";
import Fields from "../../forms/Fields";
import { FilterBar, matchesFilters } from "../../forms/sections/FilterForm";
import { CrudModal } from "../../forms/sections/CrudForm";
import { getPageConfigByPath } from "../../../utils/sidebar";
import { buildSampleCsv, formatDate, showToast, useCurrentUser } from "../../../utils";

const ITEMS_PER_PAGE = 5;
const SYNC_EVENT = "sidebar-toggle-sync";
const WIDTH_TRANSITION = "width 0.25s cubic-bezier(0.4, 0, 0.2, 1)";
const getId = (it) => it?.id || it?._id;
const lower = (v) => String(v || "").toLowerCase();
const readValue = (v, fb = "") => (typeof v === "string" ? v : v?.target?.value ?? v?.value ?? v?.name ?? fb);
const mapTabs = (list = []) => list.map((t) => ({ ...t, name: t.title || t.name, value: t.value || t.name }));
const findMatch = (list = [], val, keys = ["key", "name", "layoutSidebar", "title", "label"]) =>
  val ? list.find((it) => keys.some((k) => it?.[k] && lower(it[k]) === lower(val))) : undefined;

const useControllable = (controlled, init) => {
  const [internal, setInternal] = React.useState(init);
  return [controlled !== undefined ? controlled : internal, setInternal];
};

const EntityCard = React.memo(({ item, isTrash, defaultDescription = "", renderBody, onClick, onEdit, onDelete }) => (
  <div onClick={onClick ? () => onClick(item) : undefined} className={`bg-white px-16 py-14 relative rounded-5 ${onClick ? "cursor-pointer" : ""}`}>
    <div className="flex items-center justify-between gap-8 mb-6">
      <p className="mini-text text-gray font-600">{item.id || "ITEM"}</p>
      <Badge size="sm" variant="status" text={isTrash ? "Deleted" : item.isActive !== false ? "Active" : "Inactive"} />
    </div>
    <h3 className="mid-text font-600 text-dark capitalize line-clamp1">{item.title || item.name || item.label || "Item"}</h3>
    {(item.description || defaultDescription) && <p className="mini-text text-gray mt-2 line-clamp2">{item.description || defaultDescription}</p>}
    {renderBody?.(item)}
    <div className="flex items-center justify-between gap-8 bordh py-4 mt-12" onClick={(e) => e.stopPropagation()}>
      <p className="mini-text font-400 text-gray">{item.createdAt ? formatDate(item.createdAt) : ""}</p>
      <div className="flex items-center gap-4">
        {!isTrash && onEdit && <Button version="none" bg="transparent" color="gray" icon="Edit" title="Edit item" className="w-max p-1" onClick={() => onEdit(item)} />}
        {onDelete && <Button version="none" bg="transparent" color="gray" icon="Trash" title={isTrash ? "Delete permanently" : "Move to trash"} className="w-max p-1" onClick={() => onDelete(item)} />}
      </div>
    </div>
  </div>
));
EntityCard.displayName = "EntityCard";

const MainLayoutSidebar = React.memo(({ sidebarTitle, sidebarSub, items, selectedItem, isCollapsed, onToggleCollapse, onItemClick }) => (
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
      <Button onClick={onToggleCollapse} bg="tertiary" color="gray" colorHover="dark" version="icon" icon={isCollapsed ? "ChevronRight" : "ChevronLeft"} title={`${isCollapsed ? "Expand" : "Collapse"} ${sidebarTitle}`} className="p-13" />
    </div>
    <div className="grid-cols-1 gap-4">
      {items.map((cat, idx) => {
        const active = Boolean(selectedItem) && Boolean(findMatch([cat], selectedItem, ["key", "name", "label"]));
        return (
          <div
            key={cat.key || cat.name || idx}
            onClick={() => onItemClick(cat)}
            className={`flex items-center rounded-5 cursor-pointer ${isCollapsed ? "justify-center py-5" : "justify-between px-10 py-8"} ${active ? "bg-forth text-dark font-600" : "text-gray font-500"}`}
            title={isCollapsed ? cat.name : ""}
          >
            <div className="flex items-center gap-8">
              <div className={`${isCollapsed ? "icon-lg" : "icon-md"} rounded-5`} style={{ backgroundColor: cat.color || "var(--primary)" }}>
                {cat.icon ? <Icon name={cat.icon} width="14" height="14" stroke="#ffffff" strokeWidth="2.5" /> : <p className="small-text text-white font-400">{cat.name?.charAt(0)?.toUpperCase()}</p>}
              </div>
              {!isCollapsed && <p className="small-text line-clamp1">{cat.name || cat.label}</p>}
            </div>
            {!isCollapsed && typeof cat.count === "number" && <p className={`mini-text ${active ? "text-secondary font-500" : "text-gray"}`}>{cat.count.toLocaleString()}</p>}
          </div>
        );
      })}
    </div>
  </aside>
));
MainLayoutSidebar.displayName = "MainLayoutSidebar";

const MainLayout = React.memo(React.forwardRef((props, ref) => {
  const {
    pagePath, pageConfig: customPageConfig, sidebarTitle, sidebarSub = "Barasingha Developer", sidebarItems = [], sidebarCounts,
    selectedSidebarItem, onSidebarItemClick, showSidebar, headerIcon, headerTitle, headerSub, quickAction,
    showTabControls = true, tabs = [], tabCounts, activeTab: controlledActiveTab, onTabChange: controlledOnTabChange,
    filterDescription = "", filterFields = [], filter: controlledFilterKeys, showFilterBar = true, showStatusFilter = true,
    hasActiveFilters: controlledHasActiveFilters, onClearAllFilters: controlledOnClearAllFilters, entityName, itemName = "items",
    data = [], columns = [], loading = false, tableTitle, tableSubtitle, searchPlaceholder, maxVisibleColumns = 5,
    minWidth = "1050px", collapsible = true, showTable = true, showCards = false, defaultDescription = "", renderCardBody,
    onCardClick, showModal = true, showAddButton = true, showBulkAdd, addBtnText, onBulkUpload, bulkUploadFormat = null, bulkVendorOptions = [],
    onExportCsv, exportCsvText = "Export CSV", exportingCsv = false,
    formFields = [], onFormChange, onSubmitForm,
    onDelete, onBulkDelete, customModal, children, modalsize = "sm", cols = '1'
  } = props;

  const { role, isAdmin } = useCurrentUser();
  const pageConfig = React.useMemo(() => customPageConfig || getPageConfigByPath(pagePath, role) || {}, [customPageConfig, pagePath, role]);
  const sections = React.useMemo(() => (Array.isArray(pageConfig.layout) ? pageConfig.layout : []), [pageConfig]);
  const hasLayoutSidebar = React.useMemo(() => sections.some((s) => Boolean(s?.layoutSidebar)), [sections]);

  const derivedSidebar = React.useMemo(() => {
    const base = sidebarItems.length
      ? sidebarItems
      : hasLayoutSidebar
        ? sections.map((s) => ({ key: s.name || s.layoutSidebar, name: s.layoutSidebar || s.title || s.name, icon: s.icon || "Box" }))
        : [];
    if (!sidebarCounts) return base;
    return base.map((item) => {
      const c = sidebarCounts[item.key] ?? sidebarCounts[lower(item.key)] ?? sidebarCounts[item.name];
      return c !== undefined && item.count === undefined ? { ...item, count: c } : item;
    });
  }, [sidebarItems, hasLayoutSidebar, sections, sidebarCounts]);

  const [activeSidebar, setSidebar] = useControllable(selectedSidebarItem, derivedSidebar[0]?.key || derivedSidebar[0]?.name || "");
  const activeSidebarItem = React.useMemo(() => findMatch(derivedSidebar, activeSidebar, ["key", "name", "label"]) || derivedSidebar[0] || {}, [derivedSidebar, activeSidebar]);
  const activeSection = React.useMemo(() => (hasLayoutSidebar && findMatch(sections, activeSidebar, ["name", "layoutSidebar", "title"])) || sections[0] || {}, [sections, hasLayoutSidebar, activeSidebar]);

  const resolvedTabs = React.useMemo(() => {
    const base = tabs.length
      ? tabs
      : mapTabs((activeSection.layoutTabs || activeSection.tabs || []).filter((t) => !t?.adminOnly || isAdmin));
    if (!tabCounts) return base;
    return base.map((t) => {
      const k = lower(t.value || t.name);
      const c = tabCounts[t.value] ?? tabCounts[k];
      return c !== undefined && t.count === undefined ? { ...t, count: c } : t;
    });
  }, [tabs, activeSection, isAdmin, tabCounts]);
  const [activeTab, setTab] = useControllable(controlledActiveTab, () => resolvedTabs[0]?.value || resolvedTabs[0]?.name || "all");
  const activeTabConfig = React.useMemo(() => findMatch(resolvedTabs, activeTab, ["value", "name"]) || resolvedTabs[0] || {}, [resolvedTabs, activeTab]);

  const [isCollapsed, setIsCollapsed] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [filterValues, setFilterValues] = React.useState({});
  const [currentPage, setCurrentPage] = React.useState(1);
  const [selectedIds, setSelectedIds] = React.useState([]);
  const [modal, setModal] = React.useState({ open: false, item: null });
  const [submitting, setSubmitting] = React.useState(false);
  const [bulkModalOpen, setBulkModalOpen] = React.useState(false);
  const [formatModalOpen, setFormatModalOpen] = React.useState(false);
  const [bulkFile, setBulkFile] = React.useState(null);
  const [bulkVendorId, setBulkVendorId] = React.useState("");
  const [bulkUploading, setBulkUploading] = React.useState(false);

  const hasSidebar = showSidebar ?? derivedSidebar.length > 0;
  const resolvedEntity = entityName || activeSection.layoutSidebar || activeSection.title || pageConfig.title || "Item";
  const resolvedColumns = columns.length ? columns : activeTabConfig.columns || [];
  const hasModalFields = Array.isArray(formFields) ? formFields.length > 0 : typeof formFields === "function";
  const isTrashTab = lower(activeTab) === "trash";
  const hasTrashTab = resolvedTabs.some((t) => lower(t.value || t.name) === "trash");

  React.useEffect(() => {
    const onSync = (e) => e.detail?.opened === "app" && setIsCollapsed(true);
    window.addEventListener(SYNC_EVENT, onSync);
    return () => window.removeEventListener(SYNC_EVENT, onSync);
  }, []);

  const toggleSidebar = React.useCallback(() => {
    setIsCollapsed((prev) => {
      if (prev) window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { opened: "mainlayout" } }));
      return !prev;
    });
  }, []);

  const handleSidebarClick = React.useCallback((item) => {
    setCurrentPage(1);
    setSelectedIds([]);
    setSearchQuery("");
    setStatusFilter("all");
    setFilterValues({});
    if (onSidebarItemClick) return onSidebarItemClick(item);
    const nextKey = item?.key || item?.name || "";
    const nextSec = findMatch(sections, nextKey, ["name", "layoutSidebar"]);
    setSidebar(nextKey);
    setTab(mapTabs(nextSec?.layoutTabs || nextSec?.tabs || [])[0]?.value || "all");
  }, [onSidebarItemClick, sections, setSidebar, setTab]);

  const handleTabChange = React.useCallback((tab) => {
    const next = readValue(tab, "all");
    setCurrentPage(1);
    setSelectedIds([]);
    if (controlledOnTabChange) return controlledOnTabChange(next);
    setTab(next);
  }, [controlledOnTabChange, setTab]);

  const openModal = React.useCallback((open, item = null) => {
    onFormChange?.("__reset__", null);
    setModal({ open, item });
  }, [onFormChange]);

  const handleOpenAdd = React.useCallback((p = null) => openModal(true, p && typeof p === "object" && !p.nativeEvent ? p : null), [openModal]);
  const handleOpenEdit = React.useCallback((row) => openModal(true, row), [openModal]);
  const handleCloseModal = React.useCallback(() => openModal(false, null), [openModal]);
  const handleFormSubmit = React.useCallback(async (fd, editingItem) => {
    if (!onSubmitForm) return;
    setSubmitting(true);
    try {
      await onSubmitForm(fd, editingItem);
    } finally {
      setSubmitting(false);
    }
  }, [onSubmitForm]);
  const handleBulkUploadSubmit = React.useCallback(async () => {
    if (!onBulkUpload || !bulkFile || bulkUploading) return;
    setBulkUploading(true);
    setSubmitting(true);
    try {
      await onBulkUpload(bulkFile, bulkVendorId);
      setBulkModalOpen(false);
      setBulkFile(null);
      setBulkVendorId("");
    } catch (err) {
      showToast(err?.message || `Failed to upload ${resolvedEntity} CSV`, "error");
    } finally {
      setBulkUploading(false);
      setSubmitting(false);
    }
  }, [onBulkUpload, bulkFile, bulkVendorId, bulkUploading, resolvedEntity]);
  const handleDownloadSampleCsv = React.useCallback(() => {
    const csv = buildSampleCsv(bulkUploadFormat);
    if (!csv) return;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = bulkUploadFormat?.filename || "sample.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [bulkUploadFormat]);
  const canAddHere = showAddButton && hasModalFields && !isTrashTab;
  const editHandler = hasModalFields && !isTrashTab ? handleOpenEdit : undefined;

  React.useImperativeHandle(ref, () => ({ openAdd: handleOpenAdd, openEdit: handleOpenEdit }), [handleOpenAdd, handleOpenEdit]);

  const filteredData = React.useMemo(
    () => (Array.isArray(data) ? data : []).filter((it) => (hasTrashTab ? Boolean(it?.isDeleted) === isTrashTab : it?.isDeleted !== true) && matchesFilters(it, { statusFilter, filterValues, searchQuery })),
    [data, hasTrashTab, isTrashTab, statusFilter, filterValues, searchQuery],
  );
  const paginatedData = React.useMemo(
    () => (filteredData.length > ITEMS_PER_PAGE ? filteredData.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE) : filteredData),
    [filteredData, currentPage],
  );
  const hasActiveFilters = controlledHasActiveFilters ?? (statusFilter !== "all" || Boolean(searchQuery) || Object.values(filterValues).some((v) => Boolean(String(v || "").trim())));

  const clearFilters = React.useCallback(() => {
    if (controlledOnClearAllFilters) return controlledOnClearAllFilters();
    setStatusFilter("all");
    setFilterValues({});
    setSearchQuery("");
    setCurrentPage(1);
  }, [controlledOnClearAllFilters]);

  const resolvedHeaderIcon = headerIcon || activeSidebarItem.icon || activeSection.icon || pageConfig.icon || "Grid";
  const resolvedHeaderTitle = headerTitle || activeSidebarItem.title || activeSection.title || activeSidebarItem.name || pageConfig.title || "Dashboard Section";
  const resolvedHeaderSub = headerSub ?? (activeSidebarItem.description || activeSection.description || pageConfig.description);

  const canExportCsv = Boolean(isAdmin && onExportCsv);
  const isHiddenBulkTab = isTrashTab || lower(activeTab) === "manual" || lower(activeTab) === "orders";
  const canBulkAdd = Boolean(isAdmin && !isHiddenBulkTab && onBulkUpload && (showBulkAdd ?? canAddHere));
  const canViewFormat = Boolean(isAdmin && !isHiddenBulkTab && bulkUploadFormat && (showBulkAdd ?? canAddHere));
  const isExportDisabled = exportingCsv || filteredData.length === 0;
  const resolvedQuickAction = quickAction || ((selectedIds.length > 0 && onBulkDelete) || canExportCsv || canBulkAdd || canViewFormat || canAddHere ? (
    <div className="flex items-center gap-8">
      {canBulkAdd && (
        <Button text="Bulk Deploy" version="v2" bg="primary" border="primary" color="white" onClick={() => { setBulkFile(null); setBulkVendorId(""); setBulkModalOpen(true); }} />
      )}
      {canAddHere && (
        <Button text={addBtnText || `Add ${resolvedEntity}`} version="v2" bg="primary" variant="outline" border="primary" color="white" onClick={() => handleOpenAdd(null)} />
      )}
      {selectedIds.length > 0 && onBulkDelete && (
        <Button title={`Delete (${selectedIds.length})`} version="icon" bg="danger" variant="outline" border="danger" color="white" icon="Trash" onClick={async () => { await onBulkDelete(selectedIds, isTrashTab); setSelectedIds([]); }} />
      )}
      {canExportCsv && (
        <Button title={exportingCsv ? "Exporting..." : exportCsvText} version="icon" bg="secondary" variant="outline" border="secondary" color="white" icon="Download" disabled={isExportDisabled} onClick={() => !isExportDisabled && onExportCsv()} />
      )}
    </div>
  ) : null);

  return (
    <Container version="v0" style={{ height: "100%" }}>
      <div className="flex w-full h-full overflow-hidden bg-forth">
        {hasSidebar && (
          <MainLayoutSidebar
            sidebarTitle={sidebarTitle || pageConfig.title || "Categories"}
            sidebarSub={sidebarSub}
            items={derivedSidebar}
            selectedItem={activeSidebar}
            isCollapsed={isCollapsed}
            onToggleCollapse={toggleSidebar}
            onItemClick={handleSidebarClick}
          />
        )}

        <div className={`${!hasSidebar ? "w-full" : isCollapsed ? "w-95" : "w-80"} h-full overflow-y-auto`} style={{ transition: WIDTH_TRANSITION, minWidth: 0, flex: 1 }}>
          <div className="sticky top-0 left-0 w-full z-99">
            <div className="flex items-center justify-between bg-white px-14 py-9 bordb">
              <div className="flex items-center gap-12">
                {resolvedHeaderIcon && <div className="bg-light-primary text-primary rounded-5 icon-lg">{typeof resolvedHeaderIcon === "string" ? <Icon name={resolvedHeaderIcon} width="18" height="18" /> : resolvedHeaderIcon}</div>}
                <div>
                  <h2 className="headmini-text text-dark font-500">{resolvedHeaderTitle}</h2>
                  {resolvedHeaderSub && <p className="mini-text text-gray">{resolvedHeaderSub}</p>}
                </div>
              </div>
              {resolvedQuickAction && <div className="text-right">{resolvedQuickAction}</div>}
            </div>

            {showTabControls && (
              <div className="bg-white bordb">
                {resolvedTabs.length > 0 && <Tab tabs={resolvedTabs} activeTab={activeTab} onChange={handleTabChange} />}
                <FilterBar
                  entityName={resolvedEntity}
                  filterDescription={filterDescription}
                  filterFields={filterFields}
                  filterKeys={controlledFilterKeys !== undefined ? controlledFilterKeys : activeTabConfig.filter}
                  showFilterBar={showFilterBar}
                  showStatusFilter={showStatusFilter}
                  statusFilter={statusFilter}
                  onStatusChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}
                  filterValues={filterValues}
                  onFilterValueChange={(k, v) => { setFilterValues((p) => ({ ...p, [k]: v })); setCurrentPage(1); }}
                  hasActiveFilters={hasActiveFilters}
                  onClearAllFilters={clearFilters}
                />
              </div>
            )}
          </div>

          <div className="p-12 bg-forth">
            {children}

            {showCards && (
              (loading || submitting) && filteredData.length === 0 ? (
                <div className="grid-cols-3 md-grid-cols-2 sm-grid-cols-1 gap-12">
                  {[1, 2, 3].map((idx) => <Skeleton key={idx} variant="card" />)}
                </div>
              ) : filteredData.length === 0 ? (
                <div className="bg-white rounded-5 p-24 text-center">
                  <p className="small-text text-gray">No {itemName} found.</p>
                </div>
              ) : (
                <div className="grid-cols-3 md-grid-cols-2 sm-grid-cols-1 gap-12">
                  {filteredData.map((item, idx) => (
                    <EntityCard
                      key={getId(item) || idx}
                      item={item}
                      isTrash={isTrashTab}
                      defaultDescription={defaultDescription}
                      renderBody={renderCardBody}
                      onClick={onCardClick ? (clicked) => onCardClick(clicked, editHandler) : undefined}
                      onEdit={editHandler}
                      onDelete={onDelete}
                    />
                  ))}
                </div>
              )
            )}

            {showTable && activeTabConfig.table !== false && resolvedColumns.length > 0 && (
              <div className="bg-white p-14 rounded-10">
                {loading && filteredData.length === 0 ? (
                  <div className="py-8">
                    <h2 className="headmini-text text-dark font-500 mb-4">{tableTitle || `${resolvedEntity} List`}</h2>
                    <p className="text-gray font-400 mini-text mb-12">{tableSubtitle || `Manage ${resolvedEntity.toLowerCase()} records and status updates`}</p>
                    <Skeleton variant="table" count={6} />
                  </div>
                ) : (
                  <Table
                    title={tableTitle || `${resolvedEntity} List`}
                    subtitle={tableSubtitle || `Manage ${resolvedEntity.toLowerCase()} records and status updates`}
                    data={paginatedData}
                    columns={resolvedColumns}
                    totalItems={filteredData.length}
                    itemsPerPage={ITEMS_PER_PAGE}
                    page={currentPage}
                    onPageChange={setCurrentPage}
                    searchQuery={searchQuery}
                    onSearchChange={(v) => { setSearchQuery(readValue(v)); setCurrentPage(1); }}
                    searchPlaceholder={searchPlaceholder || `Search ${itemName}...`}
                    itemName={itemName}
                    entity={resolvedEntity}
                    loading={loading || submitting}
                    collapsible={collapsible}
                    maxVisibleColumns={maxVisibleColumns}
                    minWidth={minWidth}
                    selectedRows={selectedIds}
                    onSelectRow={(r) => { const id = typeof r === "object" ? getId(r) : r; if (id) setSelectedIds((p) => (p.includes(id) ? p.filter((i) => i !== id) : [...p, id])); }}
                    onSelectAll={(checked) => setSelectedIds(checked ? filteredData.map(getId).filter(Boolean) : [])}
                    onEdit={editHandler}
                    onDelete={onDelete}
                  />
                )}
              </div>
            )}

            {showModal && hasModalFields && (
              <CrudModal
                isOpen={modal.open}
                onClose={handleCloseModal}
                entityName={resolvedEntity}
                editingItem={modal.item}
                activeTab={activeTab}
                formFields={formFields}
                onFormChange={onFormChange}
                onSubmit={handleFormSubmit}
                size={modalsize}
                col={cols}
              />
            )}

            {canBulkAdd && bulkModalOpen && (
              <Modal
                isOpen={bulkModalOpen}
                onClose={() => { if (!bulkUploading) { setBulkModalOpen(false); setBulkFile(null); setBulkVendorId(""); } }}
                title={`Bulk Add ${resolvedEntity}`}
                size="md"
                footer={null}
              >
                <div className="p-16 flex flex-column gap-12">
                  {Array.isArray(bulkVendorOptions) && bulkVendorOptions.length > 0 && (
                    <Fields
                      type="select"
                      label="Select Vendor"
                      placeholder="Select vendor (Optional)"
                      value={bulkVendorId}
                      options={bulkVendorOptions}
                      onChange={(val) => setBulkVendorId(readValue(val))}
                    />
                  )}
                  <Fields
                    type="dragfile"
                    label={`Upload ${resolvedEntity} CSV (.csv exported from Excel)`}
                    accept=".csv,text/csv"
                    multiple={false}
                    value={bulkFile ? [bulkFile] : []}
                    onChange={(val) => {
                      const picked = Array.isArray(val) ? val[0] : val;
                      setBulkFile(picked || null);
                    }}
                  />
                  {bulkUploadFormat && (
                    <div className="flex items-center justify-between bg-forth p-10 rounded-5 border-ec">
                      <p className="mini-text text-gray">Need the Excel/CSV column structure?</p>
                      <div className="flex items-center gap-8">
                        <Button text="View Format" version="v0" bg="white" color="primary" border="primary" variant="outline" onClick={() => setFormatModalOpen(true)} />
                        <Button text="Sample CSV" version="v0" bg="secondary" color="white" icon="Download" onClick={handleDownloadSampleCsv} />
                      </div>
                    </div>
                  )}
                  <div className="flex items-center justify-end gap-8 mt-6">
                    <Button text="Cancel" version="v2" bg="forth" color="gray" disabled={bulkUploading} onClick={() => { setBulkModalOpen(false); setBulkFile(null); setBulkVendorId(""); }} />
                    <Button text={bulkUploading ? "Uploading..." : "Upload CSV"} version="v2" bg="primary" color="white" icon="Upload" disabled={!bulkFile || bulkUploading} onClick={handleBulkUploadSubmit} />
                  </div>
                </div>
              </Modal>
            )}

            {canViewFormat && formatModalOpen && (
              <Modal
                isOpen={formatModalOpen}
                onClose={() => setFormatModalOpen(false)}
                title={bulkUploadFormat.title || `${resolvedEntity} Bulk CSV Format`}
                size="lg"
                footer={null}
              >
                <div className="p-16 flex flex-column gap-12">
                  <div className="flex items-center justify-between gap-8">
                    <p className="small-text text-gray">Save your Excel sheet as CSV (UTF-8) using the headers below before uploading.</p>
                    <Button text="Download Sample CSV" version="v2" bg="primary" color="white" icon="Download" onClick={handleDownloadSampleCsv} />
                  </div>
                  <div className="border-ec rounded-5 overflow-auto" style={{ maxHeight: "55vh" }}>
                    <table className="w-full" style={{ borderCollapse: "collapse" }}>
                      <thead>
                        <tr className="bg-primary text-white">
                          <th className="p-10 text-left mini-text font-600">Column Header</th>
                          <th className="p-10 text-left mini-text font-600">Required</th>
                          <th className="p-10 text-left mini-text font-600">Notes / Allowed Values</th>
                          <th className="p-10 text-left mini-text font-600">Example</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bulkUploadFormat.columns.map((col) => (
                          <tr key={col.header} className="bordb">
                            <td className="p-10 small-text font-600 text-dark">{col.header}</td>
                            <td className="p-10 mini-text">
                              <Badge size="sm" variant="status" text={col.required ? "Required" : "Optional"} />
                            </td>
                            <td className="p-10 mini-text text-gray">{col.note}</td>
                            <td className="p-10 mini-text text-primary font-500">{col.example}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </Modal>
            )}

            {customModal}
          </div>
        </div>
      </div>
    </Container>
  );
}));

MainLayout.displayName = "MainLayout";
export default MainLayout;
