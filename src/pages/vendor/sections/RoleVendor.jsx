import React from "react";
import { useLocation } from "react-router-dom";
import MainLayout from "../../../components/layout/sections/MainLayout";
import { useVendorCrud } from "../../../components/forms/sections/CrudForm";
import { VENDOR_PAGE } from "../../../utils/sidebar";

const RoleVendorModule = ({ page }) => {
  const vendorCrud = useVendorCrud(page.name);

  return (
    <MainLayout
      {...vendorCrud}
      pagePath={page.path}
      pageConfig={page}
      showSidebar={false}
      modalsize="sm"
      maxVisibleColumns={5}
    />
  );
};

const RoleVendor = () => {
  const { pathname } = useLocation();
  const page = VENDOR_PAGE.find((item) => item.path === pathname)
    || VENDOR_PAGE.find((item) => item.name === "product");

  return <RoleVendorModule key={page.name} page={page} />;
};

export default React.memo(RoleVendor);
