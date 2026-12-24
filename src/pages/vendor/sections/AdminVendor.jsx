import React from "react";
import MainLayout from "../../../components/layout/sections/MainLayout";
import { useVendorCrud } from "../../../components/forms/sections/CrudForm";
import CmsContentEditor from "./CmsContentEditor";

const TWO_COL_SECTIONS = new Set(["product", "blog", "seo"]);

const AdminVendor = () => {
  const { cmsEditorProps, ...vendorCrud } = useVendorCrud();
  const isTwoCol = TWO_COL_SECTIONS.has(String(vendorCrud.selectedSidebarItem || "").toLowerCase());

  return (
    <MainLayout
      pagePath="/management/vendor"
      modalsize={isTwoCol ? "lg" : "sm"}
      cols={isTwoCol ? "2" : "1"}
      maxVisibleColumns={4}
      {...vendorCrud}
    >
      {cmsEditorProps && <CmsContentEditor {...cmsEditorProps} />}
    </MainLayout>
  );
};

export default React.memo(AdminVendor);
