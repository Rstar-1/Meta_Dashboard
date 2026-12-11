import React from "react";
import MainLayout from "../../../components/layout/sections/MainLayout";
import { useVendorCrud } from "../../../components/forms/sections/CrudForm";

const AdminVendor = () => {
  const vendorCrud = useVendorCrud();

  return (
    <MainLayout
      pagePath="/management/vendor"
      modalsize="sm"
      maxVisibleColumns={5}
      {...vendorCrud}
    />
  );
};

export default React.memo(AdminVendor);

