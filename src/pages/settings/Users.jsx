import React from "react";
import MainLayout from "../../components/layout/sections/MainLayout";
import { useUserCrud } from "../../components/forms/sections/CrudForm";
import { useCurrentUser } from "../../utils";

const Users = () => {
    const { isAdmin } = useCurrentUser();
    const userCrud = useUserCrud();

    return (
        <MainLayout
            pagePath="/settings/users"
            entityName="User"
            itemName="users"
            modalsize="sm"
            maxVisibleColumns={5}
            {...userCrud}
            showAddButton={isAdmin}
        />
    );
};

export default React.memo(Users);
