import React from "react";
import Container from "../../components/common/Container";
import VendorDash from "./sections/VendorDash";
import { useCurrentUser } from "../../utils";

const Dashboard = () => {
  const { user, role } = useCurrentUser();
  const resolvedRole = String(
    role || user?.role || user?.rolename || user?.roleId?.rolename || user?.roleId?.name || "",
  )
    .toLowerCase()
    .trim();

  if (resolvedRole === "vendor" || resolvedRole.includes("vendor")) {
    return <VendorDash />;
  }

  return <Container version="v4">Dashboard</Container>;
};

export default React.memo(Dashboard);
