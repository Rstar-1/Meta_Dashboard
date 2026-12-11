import React from "react";
import { useLocation } from "react-router-dom";

const AdminVendor = React.lazy(() => import("./sections/AdminVendor"));
const RoleVendor = React.lazy(() => import("./sections/RoleVendor"));

const Vendor = () => {
  const { pathname } = useLocation();
  const isRoleVendor = React.useMemo(() => pathname.startsWith("/overview/vendor"), [pathname]);

  return (
    <React.Suspense fallback={null}>
      {isRoleVendor ? <RoleVendor /> : <AdminVendor />}
    </React.Suspense>
  );
};

export default React.memo(Vendor);
