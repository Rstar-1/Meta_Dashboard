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

  return (
    <MainLayout
      {...vendorCrud}
      tabs={tabs}
      pagePath={page.path}
      pageConfig={page}
      showSidebar={false}
      showAddButton={page.name !== "leads"}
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
