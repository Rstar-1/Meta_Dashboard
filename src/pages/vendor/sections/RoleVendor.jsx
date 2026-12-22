import React from "react";
import { useLocation } from "react-router-dom";
import MainLayout from "../../../components/layout/sections/MainLayout";
import { useVendorCrud } from "../../../components/forms/sections/CrudForm";
import { VENDOR_PAGE } from "../../../utils/sidebar";
import { isAdminOrDevAdmin, useCurrentUser } from "../../../utils";

const RoleVendorModule = React.memo(({ page }) => {
  const vendorCrud = useVendorCrud(page.name, { withSidebarCounts: false });
  const { user, role } = useCurrentUser();
  const isAdmin = isAdminOrDevAdmin(user || role);
  const tabs = React.useMemo(
    () => (isAdmin
      ? vendorCrud.tabs
      : vendorCrud.tabs.filter((tab) => String(tab.value || tab.name).toLowerCase() !== "trash")),
    [isAdmin, vendorCrud.tabs],
  );
  const isManualOrOrders = ["manual", "orders"].includes(String(vendorCrud.activeTab || "").toLowerCase());

  return (
    <MainLayout
      {...vendorCrud}
      tabs={tabs}
      pagePath={page.path}
      pageConfig={page}
      showSidebar={false}
      showAddButton={page.name !== "leads"}
      showBulkAdd={isManualOrOrders ? false : undefined}
      onBulkUpload={isManualOrOrders ? undefined : vendorCrud.onBulkUpload}
      bulkUploadFormat={isManualOrOrders ? null : vendorCrud.bulkUploadFormat}
      modalsize="sm"
      maxVisibleColumns={5}
    />
  );
});

const RoleVendor = () => {
  const { pathname } = useLocation();
  const page = VENDOR_PAGE.find((item) => item.path === pathname)
    || VENDOR_PAGE.find((item) => item.name === "product");

  return <RoleVendorModule key={page.name} page={page} />;
};

export default React.memo(RoleVendor);
