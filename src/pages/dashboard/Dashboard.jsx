import { Suspense, lazy, memo } from "react";
import Container from "../../components/common/Container";
import { useCurrentUser } from "../../utils";

const AdminDash = lazy(() => import("./sections/AdminDash"));
const VendorDash = lazy(() => import("./sections/VendorDash"));

const Dashboard = () => {
  const { role } = useCurrentUser();
  const normalizedRole = String(role || "").toLowerCase();

  if (normalizedRole === "vendor") {
    return (
      <Suspense fallback={null}>
        <VendorDash />
      </Suspense>
    );
  }

  if (normalizedRole === "admin" || normalizedRole.includes("admin")) {
    return (
      <Suspense fallback={null}>
        <AdminDash />
      </Suspense>
    );
  }

  return <Container version="v4">Dashboard</Container>;
};

export default memo(Dashboard);
