import React from "react";
import MainLayout from "../../components/layout/sections/MainLayout";
import { DEFAULT_PAGE, getPermissionsForPages } from "../../utils/apiData";
import { useRoles } from "../../feature/roleSlice";

const Role = () => {
  const pageConfig = React.useMemo(() => DEFAULT_PAGE.find((p) => p.path === "/settings/roles") || {}, []);
  const { roles, total, loading, getRoles, addRole, editRole, removeRole, bulkRemoveRoles } = useRoles();

  const transformPayload = React.useCallback((_formData, { basePayload }) => {
    const payload = { ...basePayload };
    if (Array.isArray(payload.pages)) {
      if (payload.pages.includes("Full_Access")) {
        payload.pages = ["Full_Access"];
        payload.permissions = ["Full_Access"];
      } else {
        const allowed = new Set(getPermissionsForPages(payload.pages));
        const perms = Array.isArray(payload.permissions) ? payload.permissions.filter((p) => allowed.has(p)) : [];
        payload.permissions = perms.length ? perms : Array.from(allowed);
      }
    }
    return payload;
  }, []);

  return (
    <MainLayout
      entityName="Role"
      itemName="role"
      pageConfig={pageConfig}
      maxVisibleColumns={5}
      data={roles}
      total={total}
      loading={loading}
      onFetch={getRoles}
      onAdd={addRole}
      onEdit={editRole}
      onDelete={removeRole}
      onBulkDelete={bulkRemoveRoles}
      transformPayload={transformPayload}
    />
  );
};

export default React.memo(Role);
