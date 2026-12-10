import React from "react";
import { useLocation } from "react-router-dom";
import MainLayout from "../../components/layout/sections/MainLayout";
import { VENDOR_PAGE } from "../../utils/apiData";
import { useCatalogSection } from "../../feature/useCatalogSection";

const ROUTE_SECTION_MAP = {
  "/leads": "Leads",
  "/product-category": "Product Category",
  "/blog-category": "Blog Category",
  "/products": "Products",
  "/blogs": "Blogs",
  "/seo": "Seo",
};

const VendorSectionView = ({ activeSection, pageConfig }) => {
  const [activeTab, setActiveTab] = React.useState(
    () => pageConfig.defaultTab || pageConfig.LayoutTabs?.[0]?.value || "all",
  );

  const activeTabCfg = React.useMemo(
    () =>
      (pageConfig.LayoutTabs || []).find((t) => String(t.value || t.name || "").toLowerCase() === activeTab) ||
      pageConfig.LayoutTabs?.[0] ||
      {},
    [pageConfig.LayoutTabs, activeTab],
  );

  const catalog = useCatalogSection({
    activeSection,
    activeTab,
    activeTabCfg,
    sectionTabs: pageConfig.LayoutTabs || [],
  });

  const handleTabChange = React.useCallback(
    (tabVal) => {
      setActiveTab(tabVal || pageConfig.defaultTab || "all");
      catalog.setLeadCategory(null);
      catalog.resetFiltersOnly();
    },
    [catalog, pageConfig.defaultTab],
  );

  return (
    <MainLayout
      entityName={pageConfig.entityName || "Item"}
      itemName={pageConfig.itemName || "items"}
      pageConfig={pageConfig}
      showSidebar={false}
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

const Vendor = ({ section }) => {
  const { pathname } = useLocation();
  const activeSection = section || ROUTE_SECTION_MAP[pathname] || "Products";
  const pageConfig = React.useMemo(
    () =>
      VENDOR_PAGE.find((p) => p.sectionKey === activeSection) ||
      VENDOR_PAGE.find((p) => p.path === pathname) ||
      {},
    [activeSection, pathname],
  );

  return <VendorSectionView key={activeSection} activeSection={activeSection} pageConfig={pageConfig} />;
};

export default React.memo(Vendor);
