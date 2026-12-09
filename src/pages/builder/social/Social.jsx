import { memo, useMemo } from "react";
import MainLayout from "../../../components/layout/sections/MainLayout";
import Button from "../../../components/common/Button";
import {
  ANALYTICS_COLUMNS,
  FEED_COLUMNS,
  PLATFORM_OPTIONS,
  useSocialStudio,
} from "./socialConstants";
import {
  SocialAnalyticsPanel,
  SocialCard,
  SocialConnectionsPanel,
  SocialCreatorPanel,
  SocialQuickAction,
} from "./socialShared";

const Social = () => {
  const studio = useSocialStudio({ initialTab: "creator", redirectPath: "/social" });
  const {
    activePlatform,
    activeTab,
    setActiveTab,
    platformFilter,
    setPlatformFilter,
    search,
    setSearch,
    page,
    setPage,
    platformCfg,
    platformConnections,
    feedRows,
    platformAnalyticsRows,
    totals,
    analyticsChart,
    sidebarItems,
    apiError,
    isLoading,
    handleSidebarClick,
    handleRefresh,
  } = studio;

  const tabs = useMemo(
    () => [
      { name: "Content Creator", value: "creator", icon: "Plus" },
      { name: "OAuth Connections", value: "connections", count: platformConnections.length, icon: "Shield" },
      { name: "Published Feed", value: "feed", count: feedRows.length, icon: "Media" },
      { name: "Analytics", value: "analytics", icon: "Analytic" },
    ],
    [platformConnections.length, feedRows.length],
  );

  const activeTable = useMemo(() => {
    if (activeTab === "feed") {
      return {
        title: `${platformCfg.label} Published Posts`,
        subtitle: "Live content fetched across connected social channels",
        data: feedRows,
        columns: FEED_COLUMNS,
        placeholder: "Search published posts by title, caption, or platform...",
      };
    }
    if (activeTab === "analytics") {
      return {
        title: "Platform Metrics Breakdown",
        subtitle: "Views, likes, comments, shares, reach, impressions & engagement",
        data: platformAnalyticsRows,
        columns: ANALYTICS_COLUMNS,
        placeholder: "Search platform analytics...",
      };
    }
    return null;
  }, [activeTab, platformCfg.label, feedRows, platformAnalyticsRows]);

  const hideFilterBar = activeTab === "creator" || activeTab === "connections";

  return (
    <MainLayout
      entityName="Social"
      itemName="posts"
      sidebarTitle="Social Channels"
      sidebarItems={sidebarItems}
      selectedSidebarItem={platformCfg.label}
      onSidebarItemClick={handleSidebarClick}
      showSidebar={true}
      headerIcon="Paperclip"
      headerTitle="Social Media Studio"
      headerSub="Create AI captions, connect OAuth channels, publish posts & track analytics across Facebook, Instagram & YouTube"
      quickAction={<SocialQuickAction studio={studio} onCreateClick={() => setActiveTab("creator")} />}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={(t) => {
        setActiveTab(t);
        setPage(1);
      }}
      showFilters={!hideFilterBar}
      showFilterBar={!hideFilterBar}
      filterDescription="Filter published posts and analytics by platform or keyword"
      filterFields={[
        {
          type: "select",
          label: "Platform",
          options: PLATFORM_OPTIONS,
          value: platformFilter,
          onChange: (v) => {
            setPlatformFilter(typeof v === "string" ? v : v?.value || "all");
            setPage(1);
          },
        },
      ]}
      showStatusFilter={false}
      hasActiveFilters={Boolean(search.trim() || platformFilter !== activePlatform)}
      onClearAllFilters={() => {
        setSearch("");
        setPlatformFilter(activePlatform);
        setPage(1);
      }}
      showTable={Boolean(activeTable)}
      tableTitle={activeTable?.title}
      tableSubtitle={activeTable?.subtitle}
      data={activeTable?.data || []}
      columns={activeTable?.columns || []}
      loading={isLoading}
      searchQuery={search}
      onSearchChange={(val) => {
        setSearch(typeof val === "string" ? val : val?.target?.value ?? "");
        setPage(1);
      }}
      searchPlaceholder={activeTable?.placeholder}
      currentPage={page}
      onPageChange={setPage}
      collapsible={false}
      minWidth="100%"
      maxVisibleColumns={7}
      showModal={false}
      showAddButton={false}
    >
      <div className="flex flex-column gap-12">
        {apiError && (
          <SocialCard className="flex items-center justify-between gap-12" style={{ borderLeft: "4px solid var(--danger)" }}>
            <div>
              <p className="small-text font-600 text-danger">Social Service Connection Issue</p>
              <p className="mini-text text-gray mt-2">{apiError}</p>
            </div>
            <Button version="v2" variant="outline" bg="danger" text="Retry" onClick={handleRefresh} />
          </SocialCard>
        )}

        {activeTab === "creator" && <SocialCreatorPanel studio={studio} />}
        {activeTab === "connections" && <SocialConnectionsPanel studio={studio} showAllPlatforms={true} />}
        {activeTab === "analytics" && <SocialAnalyticsPanel totals={totals} analyticsChart={analyticsChart} />}
      </div>
    </MainLayout>
  );
};

export default memo(Social);
