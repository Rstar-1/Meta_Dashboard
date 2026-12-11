import React from "react";
import { useLocation } from "react-router-dom";

const AdminHr = React.lazy(() => import("./sections/AdminHr"));
const RoleHr = React.lazy(() => import("./sections/RoleHr"));

const Hr = () => {
    const { pathname } = useLocation();
    const isRoleHr = React.useMemo(() => pathname.startsWith("/overview/hr"), [pathname]);

    return (
        <React.Suspense fallback={null}>
            {isRoleHr ? <RoleHr /> : <AdminHr />}
        </React.Suspense>
    );
};

export default React.memo(Hr);
