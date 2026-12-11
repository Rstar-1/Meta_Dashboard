import React from "react";
import MainLayout from "../../components/layout/sections/MainLayout";
import { useRoleCrud } from "../../components/forms/sections/CrudForm";
import { ROLE_CONFIGS } from "../../utils";

const Roles = () => {
    const roleCrud = useRoleCrud(ROLE_CONFIGS);

    return (
        <MainLayout
            pagePath="/settings/roles"
            entityName="Role"
            itemName="roles"
            modalsize="sm"
            maxVisibleColumns={5}
            {...roleCrud}
        />
    );
};

export default React.memo(Roles);
