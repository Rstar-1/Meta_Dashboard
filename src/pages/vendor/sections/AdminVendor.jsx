import React from "react";
import MainLayout from "../../../components/layout/sections/MainLayout";
import { useVendorCrud } from "../../../components/forms/sections/CrudForm";
import CmsContentEditor from "./CmsContentEditor";

const AdminVendor = () => {
  const { cmsEditorProps, ...vendorCrud } = useVendorCrud();

  return (
    <MainLayout
      pagePath="/management/vendor"
      modalsize="sm"
      maxVisibleColumns={4}
      {...vendorCrud}
    >
      {cmsEditorProps && <CmsContentEditor {...cmsEditorProps} />}
    </MainLayout>
  );
};

export default React.memo(AdminVendor);
