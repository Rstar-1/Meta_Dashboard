import React from "react";
import { useLocation } from "react-router-dom";
import MainLayout from "../../components/layout/sections/MainLayout";
import Button from "../../components/common/Button";
import { MANAGER_PAGE } from "../../utils/apiData";
import {
  ANALYTICS_COLUMNS,
  FEED_COLUMNS,
  useSocialStudio,
} from "../builder/social/socialConstants";
import {
  SocialAnalyticsPanel,
  SocialCard,
  SocialChannelGrid,
  SocialConnectionsPanel,
  SocialCreatorPanel,
  SocialQuickAction,
} from "../builder/social/socialShared";

const ROUTE_PLATFORM_MAP = {
  "/facebook": "facebook",
  "/instagram": "instagram",
  "/youtube": "youtube",
};

const ManagerPlatformView = ({ activePlatform, pageConfig }) => {
  const studio = useSocialStudio({
    fixedPlatform: activePlatform,
    initialTab: "channel",
    redirectPath: "/social",
  });

  const {
    activeTab,
    setActiveTab,
    search,
    setSearch,
    page,
    setPage,
    platformCfg,
    platformConnections,
    selectedAccount,
    channelItems,
    feedRows,
    platformAnalyticsRows,
    totals,
    analyticsChart,
    apiError,
    isLoading,
    handleRefresh,
  } = studio;

  const tabs = React.useMemo(
    () =>
      (pageConfig.LayoutTabs || []).map((t) => {
        const val = String(t.value || t.name || "").toLowerCase();
        const count =
          val === "channel"
            ? channelItems.length
            : val === "feed"
              ? feedRows.length
              : val === "connections"
                ? platformConnections.length
                : t.count;
        return { ...t, value: val, count };
      }),
    [pageConfig.LayoutTabs, channelItems.length, feedRows.length, platformConnections.length],
  );

  const activeTable = React.useMemo(() => {
    if (activeTab === "feed") {
      return {
        title: `${platformCfg.label} Published Posts`,
        subtitle: `Live ${platformCfg.label} content and engagement metrics`,
        data: feedRows,
        columns: FEED_COLUMNS,
        placeholder: `Search ${platformCfg.label} posts by title or caption...`,
      };
    }
    if (activeTab === "analytics") {
      return {
        title: `${platformCfg.label} Metrics Breakdown`,
        subtitle: "Views, likes, comments, shares, reach, impressions & engagement",
        data: platformAnalyticsRows,
        columns: ANALYTICS_COLUMNS,
        placeholder: `Search ${platformCfg.label} analytics...`,
      };
    }
    return null;
  }, [activeTab, platformCfg.label, feedRows, platformAnalyticsRows]);

  return (
    <MainLayout
      entityName={platformCfg.label}
      itemName="posts"
      pageConfig={pageConfig}
      showSidebar={false}
      quickAction={<SocialQuickAction studio={studio} showProjectSelect={false} showCreateButton={false} />}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={(t) => {
        setActiveTab(t);
        setPage(1);
      }}
      filterFields={[]}
      showStatusFilter={false}
      hasActiveFilters={Boolean(search.trim())}
      onClearAllFilters={() => {
        setSearch("");
        setPage(1);
      }}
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

        {activeTab === "channel" && (
          <SocialChannelGrid
            items={channelItems}
            platformCfg={platformCfg}
            selectedAccount={selectedAccount}
            loading={isLoading}
            onCreateClick={() => setActiveTab("creator")}
            onConnectClick={() => setActiveTab("connections")}
          />
        )}
        {activeTab === "creator" && <SocialCreatorPanel studio={studio} />}
        {activeTab === "connections" && <SocialConnectionsPanel studio={studio} showAllPlatforms={false} />}
        {activeTab === "analytics" && <SocialAnalyticsPanel totals={totals} analyticsChart={analyticsChart} />}
      </div>
    </MainLayout>
  );
};

const Manager = ({ platform }) => {
  const { pathname } = useLocation();
  const activePlatform = platform || ROUTE_PLATFORM_MAP[pathname] || "facebook";
  const pageConfig = React.useMemo(
    () =>
      MANAGER_PAGE.find((p) => String(p.platform || "").toLowerCase() === activePlatform) ||
      MANAGER_PAGE.find((p) => p.path === pathname) ||
      {},
    [activePlatform, pathname],
  );

  return <ManagerPlatformView key={activePlatform} activePlatform={activePlatform} pageConfig={pageConfig} />;
};

export default React.memo(Manager);
