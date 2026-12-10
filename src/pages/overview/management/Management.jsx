import React from "react";
import MainLayout from "../../../components/layout/sections/MainLayout";
import { DEFAULT_PAGE } from "../../../utils/apiData";
import { COUNT_APIS, extractRows, isOwnerOrAssignedVendor, useCatalogSection } from "../../../feature/useCatalogSection";

const Management = () => {
  const pageConfig = React.useMemo(() => DEFAULT_PAGE.find((p) => p.path === "/management") || {}, []);
  const [activeSection, setActiveSection] = React.useState("Products");
  const [activeTab, setActiveTab] = React.useState("all");
  const [sectionCounts, setSectionCounts] = React.useState({
    Products: 0,
    "Product Category": 0,
    Blogs: 0,
    "Blog Category": 0,
    Seo: 0,
    Leads: 0,
  });

  const sidebarItems = React.useMemo(
    () => (pageConfig.LayoutSidebar || []).map((s) => ({ ...s, count: sectionCounts[s.key || s.name] ?? 0 })),
    [pageConfig.LayoutSidebar, sectionCounts],
  );
  const activeSidebarCfg = React.useMemo(
    () => sidebarItems.find((s) => (s.key || s.name) === activeSection) || sidebarItems[0] || {},
    [sidebarItems, activeSection],
  );
  const activeTabCfg = React.useMemo(
    () =>
      (activeSidebarCfg.LayoutTabs || []).find((t) => String(t.value || t.name || "").toLowerCase() === activeTab) ||
      activeSidebarCfg.LayoutTabs?.[0] ||
      {},
    [activeSidebarCfg, activeTab],
  );

  const handleListCount = React.useCallback((sec, count) => {
    setSectionCounts((prev) => ({ ...prev, [sec]: count }));
  }, []);

  const refreshCountsRef = React.useRef(() => {});
  const catalog = useCatalogSection({
    activeSection,
    activeTab,
    activeTabCfg,
    sectionTabs: activeSidebarCfg.LayoutTabs || [],
    onMutationSuccess: () => refreshCountsRef.current(),
    onListCount: handleListCount,
  });

  const refreshSectionCounts = React.useCallback(() => {
    const entries = Object.entries(COUNT_APIS);
    Promise.allSettled(entries.map(([, api]) => api({ limit: catalog.isPrivilegedAdmin ? 100 : 500, isDeleted: false }))).then((results) => {
      const next = {};
      results.forEach((res, idx) => {
        const key = entries[idx][0];
        if (res.status === "fulfilled") {
          const { rows, total } = extractRows(res.value);
          next[key] = catalog.isPrivilegedAdmin ? total : rows.filter((r) => isOwnerOrAssignedVendor(r, catalog.currentUser)).length;
        } else next[key] = 0;
      });
      setSectionCounts(next);
    });
  }, [catalog.isPrivilegedAdmin, catalog.currentUser]);

  React.useEffect(() => {
    refreshCountsRef.current = refreshSectionCounts;
    refreshSectionCounts();
  }, [refreshSectionCounts]);

  const handleSidebarClick = React.useCallback(
    (item) => {
      const next = item?.key || item?.name || "Products";
      const cfg = (pageConfig.LayoutSidebar || []).find((s) => (s.key || s.name) === next) || {};
      setActiveSection(next);
      setActiveTab(cfg.defaultTab || cfg.LayoutTabs?.[0]?.value || "all");
      catalog.resetSectionContext();
    },
    [pageConfig.LayoutSidebar, catalog],
  );

  const handleTabChange = React.useCallback(
    (tabVal) => {
      setActiveTab(tabVal || "all");
      catalog.setLeadCategory(null);
      catalog.resetFiltersOnly();
    },
    [catalog],
  );

  return (
    <MainLayout
      entityName={activeSidebarCfg.entityName || "Product"}
      itemName={activeSidebarCfg.itemName || "products"}
      pageConfig={pageConfig}
      sidebarTitle={pageConfig.LayoutTitle || "Management"}
      sidebarItems={sidebarItems}
      selectedSidebarItem={activeSidebarCfg.name}
      onSidebarItemClick={handleSidebarClick}
      tabs={catalog.tabsWithCounts}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      filterFields={catalog.filterFields}
      hasActiveFilters={catalog.hasActiveFilters}
      onClearAllFilters={catalog.resetFiltersOnly}
      searchQuery={catalog.search}
      onSearchChange={catalog.handleSearchChange}
      currentPage={catalog.page}
      onPageChange={catalog.setPage}
      columns={catalog.visibleColumns}
      data={catalog.rows}
      total={catalog.total}
      loading={catalog.loading}
      maxVisibleColumns={6}
      formFields={catalog.formFields}
      transformPayload={catalog.transformPayload}
      showAddButton={activeSection !== "Leads"}
      onFetch={catalog.handleFetch}
      onAdd={catalog.handleAdd}
      onEdit={activeSection === "Leads" ? undefined : catalog.handleEdit}
      onDelete={catalog.handleDelete}
      onBulkDelete={catalog.handleBulkDelete}
    />
  );
};

export default React.memo(Management);
