import React from "react";
import MainLayout from "../../components/layout/sections/MainLayout";
import { DEFAULT_PAGE } from "../../utils/apiData";
import { isAdminOrDevAdmin, useCurrentUser } from "../../utils";
import { useUsers } from "../../feature/userSlice";

const sameId = (a, b) => {
  const s1 = String(a?._id?.$oid || a?._id || a?.id || a?.userId || a || "").trim().toLowerCase();
  const s2 = String(b?._id?.$oid || b?._id || b?.id || b?.userId || b || "").trim().toLowerCase();
  return Boolean(s1 && s2 && s1 === s2);
};

const isOwnOrCreatedUser = (u, cur) => {
  if (!u || !cur) return false;
  if (sameId(u, cur) || sameId(u.createdBy || u.createdby, cur)) return true;
  const uEmail = String(u.email || "").toLowerCase().trim();
  const curEmail = String(cur.email || "").toLowerCase().trim();
  if (curEmail && uEmail === curEmail) return true;
  const uMob = String(u.mobile || u.phone || "").trim();
  const curMob = String(cur.mobile || cur.phone || "").trim();
  return Boolean(curMob && uMob === curMob);
};

const User = () => {
  const pageConfig = React.useMemo(() => DEFAULT_PAGE.find((p) => p.path === "/settings/users") || {}, []);
  const { users, total, loading, getUsers, addUser, editUser, removeUser, bulkRemoveUsers } = useUsers();
  const { user: currentUser, role: currentRole } = useCurrentUser();
  const isAdmin = React.useMemo(() => isAdminOrDevAdmin(currentUser || currentRole), [currentUser, currentRole]);

  const syncedUsers = React.useMemo(() => {
    const list = Array.isArray(users) ? users : [];
    const curIds = [currentUser?._id, currentUser?.id].filter(Boolean).map(String);
    const curEmail = String(currentUser?.email || "").toLowerCase().trim();
    const curImg = currentUser?.image || currentUser?.avatar || currentUser?.profileImage || "";
    const cleared = Boolean(currentUser?._avatarCleared && !curImg);

    const mapped = list.map((u) => {
      if (!currentUser) return u;
      const uIds = [u._id, u.id].filter(Boolean).map(String);
      const uEmail = String(u.email || "").toLowerCase().trim();
      if (!uIds.some((id) => curIds.includes(id)) && (!curEmail || uEmail !== curEmail)) return u;
      const img = cleared ? "" : curImg || u.image || u.avatar || u.profileImage || "";
      return {
        ...u,
        fullname: currentUser.fullname || u.fullname,
        name: currentUser.fullname || currentUser.name || u.name,
        email: currentUser.email || u.email,
        mobile: currentUser.mobile || u.mobile,
        image: img,
        avatar: img,
      };
    });

    if (isAdmin || !currentUser) return mapped;
    const filtered = mapped.filter((u) => isOwnOrCreatedUser(u, currentUser));
    return filtered.length > 0 ? filtered : [{
      ...currentUser,
      rolename: currentUser.rolename || currentUser.roleId?.rolename || currentUser.role || "User",
      image: curImg,
      avatar: curImg,
    }];
  }, [users, currentUser, isAdmin]);

  return (
    <MainLayout
      entityName="User"
      itemName="users"
      pageConfig={pageConfig}
      maxVisibleColumns={6}
      data={syncedUsers}
      total={isAdmin ? total : syncedUsers.length}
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
