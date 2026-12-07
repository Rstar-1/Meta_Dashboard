import React from "react";
import MainLayout from "../../components/layout/sections/MainLayout";
import { usersTableColumns, TABS } from "../../utils/apiData";
import { useCurrentUser } from "../../utils";
import { useUsers } from "../../feature/userSlice";

const User = () => {
  const { users, total, loading, getUsers, addUser, editUser, removeUser, bulkRemoveUsers } =
    useUsers();
  const { user: currentUser } = useCurrentUser();

  const syncedUsers = React.useMemo(() => {
    if (!Array.isArray(users) || !currentUser) return users;
    const curIds = [currentUser._id, currentUser.id].filter(Boolean).map(String);
    const curEmail = String(currentUser.email || "").toLowerCase().trim();
    if (!curIds.length && !curEmail) return users;

    const curImg = currentUser.image || currentUser.avatar || currentUser.profileImage || "";
    const cleared = Boolean(currentUser._avatarCleared && !curImg);

    return users.map((u) => {
      const uIds = [u._id, u.id].filter(Boolean).map(String);
      const uEmail = String(u.email || "").toLowerCase().trim();
      const isSameUser =
        uIds.some((id) => curIds.includes(id)) || (curEmail && uEmail === curEmail);
      if (!isSameUser) return u;
      const mergedImg = cleared ? "" : curImg || u.image || u.avatar || u.profileImage || "";
      return {
        ...u,
        fullname: currentUser.fullname || u.fullname,
        name: currentUser.fullname || currentUser.name || u.name,
        email: currentUser.email || u.email,
        mobile: currentUser.mobile || u.mobile,
        image: mergedImg,
        avatar: mergedImg,
      };
    });
  }, [users, currentUser]);

  return (
    <MainLayout
      entityName="User"
      itemName="users"
      headerTitle="System Users"
      headerSub="Manage authorized platform operators, credential assignments, active sessions, and access roles"
      headerIcon="Users"
      tabs={TABS.users}
      tableTitle="User Directory"
      columns={usersTableColumns}
      maxVisibleColumns={6}
      data={syncedUsers}
      total={total}
      loading={loading}
      onFetch={getUsers}
      onAdd={addUser}
      onEdit={editUser}
      onDelete={removeUser}
      onBulkDelete={bulkRemoveUsers}
    />
  );
};

export default React.memo(User);
