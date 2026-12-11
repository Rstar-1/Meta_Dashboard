import React from "react";
import { useLocation } from "react-router-dom";

const AdminAccountant = React.lazy(() => import("./sections/AdminAccountant"));
const RoleAccountant = React.lazy(() => import("./sections/RoleAccountant"));

const Accountant = () => {
    const { pathname } = useLocation();
    const isRoleAccountant = React.useMemo(() => pathname.startsWith("/overview/accountant"), [pathname]);

    return (
        <React.Suspense fallback={null}>
            {isRoleAccountant ? <RoleAccountant /> : <AdminAccountant />}
        </React.Suspense>
    );
};

export default React.memo(Accountant);
