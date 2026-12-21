import React from "react";
import AdminAccountant from "./AdminAccountant";

const RoleAccountant = () => (
  <AdminAccountant pagePath="/overview/accountant" roleScoped />
);

export default React.memo(RoleAccountant);
