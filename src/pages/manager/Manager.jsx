import React from "react";
import { useLocation } from "react-router-dom";

const AdminManager = React.lazy(() => import("./sections/AdminManager"));
const RoleManager = React.lazy(() => import("./sections/RoleManager"));

const Manager = () => {
    const { pathname } = useLocation();
    const isRoleManager = React.useMemo(() => pathname.startsWith("/overview/manager"), [pathname]);

    return (
        <React.Suspense fallback={null}>
            {isRoleManager ? <RoleManager /> : <AdminManager />}
        </React.Suspense>
    );
};

export default React.memo(Manager);
