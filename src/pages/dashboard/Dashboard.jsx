import { Suspense, lazy, memo } from "react";
import Container from "../../components/common/Container";
import { useCurrentUser } from "../../utils";

const VendorDash = lazy(() => import("./sections/VendorDash"));

const Dashboard = () => {
  const { role } = useCurrentUser();
  if (String(role || "").toLowerCase() === "vendor") {
    return (
      <Suspense fallback={null}>
        <VendorDash />
      </Suspense>
    );
  }
  return <Container version="v4">Dashboard</Container>;
};

export default memo(Dashboard);
