import React from "react";
import { useLocation } from "react-router-dom";
import MainLayout from "../../../components/layout/sections/MainLayout";
import { useVendorCrud } from "../../../components/forms/sections/CrudForm";
import { VENDOR_PAGE } from "../../../utils/sidebar";
import { isAdminOrDevAdmin, useCurrentUser } from "../../../utils";
import CmsContentEditor from "./CmsContentEditor";

const TWO_COL_SECTIONS = new Set(["product", "blog", "seo"]);

const RoleVendorModule = React.memo(({ page }) => {
  const { cmsEditorProps, ...vendorCrud } = useVendorCrud(page.name, { withSidebarCounts: false });
  const isTwoCol = TWO_COL_SECTIONS.has(String(page.name || "").toLowerCase());
  const { user, role } = useCurrentUser();
  const isAdmin = isAdminOrDevAdmin(user || role);
  const tabs = React.useMemo(
    () => (isAdmin
      ? vendorCrud.tabs
      : vendorCrud.tabs.filter((tab) => String(tab.value || tab.name).toLowerCase() !== "trash")),
    [isAdmin, vendorCrud.tabs],
  );
  const columns = React.useMemo(
    () => (isAdmin
      ? vendorCrud.columns
      : (vendorCrud.columns || []).filter(
        (c) => !["vendorBy", "VendorBy"].includes(c?.accessor) && String(c?.header || "").trim().toLowerCase() !== "vendor",
      )),
    [isAdmin, vendorCrud.columns],
  );
  const isManualOrOrders = ["manual", "orders"].includes(String(vendorCrud.activeTab || "").toLowerCase());

  return (
    <MainLayout
      {...vendorCrud}
      columns={columns}
      tabs={cmsEditorProps ? [] : tabs}
      pagePath={page.path}
      pageConfig={page}
      showSidebar={false}
      showAddButton={cmsEditorProps ? false : page.name !== "leads"}
      showBulkAdd={isManualOrOrders ? false : undefined}
      onBulkUpload={isManualOrOrders ? undefined : vendorCrud.onBulkUpload}
      bulkUploadFormat={isManualOrOrders ? null : vendorCrud.bulkUploadFormat}
      modalsize={isTwoCol ? "lg" : "sm"}
      cols={isTwoCol ? "2" : "1"}
      maxVisibleColumns={5}
    >
      {cmsEditorProps && <CmsContentEditor {...cmsEditorProps} />}
    </MainLayout>
  );
});

const RoleVendor = () => {
  const { pathname } = useLocation();
  const page = VENDOR_PAGE.find((item) => item.path === pathname)
    || VENDOR_PAGE.find((item) => item.name === "product");

  return <RoleVendorModule key={page.name} page={page} />;
};

export default React.memo(RoleVendor);
