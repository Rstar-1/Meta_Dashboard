import React from "react";
import { useDispatch } from "react-redux";
import { createEntitySlice } from "./sliceHelper.js";
import { resetPassword as authResetPassword } from "./authSlice.js";
import {
  getUsersApi,
  getUserByIdApi,
  createUserApi,
  updateUserApi,
  deleteUserApi,
  bulkDeleteUsersApi,
  userApi,
  useGetUsersQuery,
  useLazyGetUsersQuery,
  useGetUserByIdQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useBulkDeleteUsersMutation,
  useGetUserProfileQuery,
  useUpdateProfileMutation,
} from "../api/endpoints/userApi.js";

export {
  userApi,
  useGetUsersQuery,
  useLazyGetUsersQuery,
  useGetUserByIdQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useBulkDeleteUsersMutation,
  useGetUserProfileQuery,
  useUpdateProfileMutation,
};

const normalizeUserConfig = (raw) => {
  if (Array.isArray(raw)) {
    return raw
      .filter((c) => c && typeof c === "object" && String(c.name || c.key || "").trim())
      .map((c) => ({ name: String(c.name || c.key).trim(), value: Boolean(c.value === true || c.value === "true" || c.value === 1 || c.value === "1") }));
  }
  if (raw && typeof raw === "object") {
    return Object.entries(raw)
      .filter(([k]) => String(k).trim())
      .map(([k, v]) => ({ name: String(k).trim(), value: Boolean(v) }));
  }
  return [];
};

export const normalizeUser = (u) => {
  if (!u || typeof u !== "object") return u;
  const id = u.id || (u._id?.$oid ? u._id.$oid : u._id) || "";
  const rolename = u.roleId?.rolename || u.roleId?.name || u.rolename || u.roleName || u.role || "User";
  return {
    ...u,
    _id: u._id || id,
    id: String(id),
    fullname: u.fullname || u.name || "",
    name: u.fullname || u.name || "",
    email: (u.email || "").toLowerCase().trim(),
    mobile: u.mobile || u.phone || "",
    image: u.image || u.avatar || "",
    alternatelogo: u.alternatelogo || u.alternateLogo || "",
    config: normalizeUserConfig(u.config),
    roleId: u.roleId?._id || u.roleId || "",
    rolename,
    roleName: rolename,
    role: String(rolename).toLowerCase(),
    isActive: u.isActive !== undefined ? Boolean(u.isActive) : true,
    isOtpVerified: Boolean(u.isOtpVerified),
    isDeleted: Boolean(u.isDeleted),
    createdAt: u.createdAt?.$date || u.createdAt || new Date().toISOString(),
    updatedAt: u.updatedAt?.$date || u.updatedAt || new Date().toISOString(),
  };
};

const entity = createEntitySlice({
  name: "users",
  itemKey: "users",
  singular: "user",
  plural: "users",
  api: {
    getAll: getUsersApi,
    getById: getUserByIdApi,
    create: createUserApi,
    update: updateUserApi,
    delete: deleteUserApi,
    bulkDelete: bulkDeleteUsersApi,
  },
  normalizer: normalizeUser,
});

export const {
  fetchUsers,
  fetchUserById,
  createUser,
  updateUser,
  deleteUser,
  bulkDeleteUsers,
} = entity.thunks;

export const {
  clearUserError,
  setCurrentUser: setCurrentUserRecord,
  setUsersDirectly,
} = entity.actions;

export const {
  selectUsers,
  selectUsersLoading,
  selectUsersError,
  selectUsersTotal,
  selectUsersPage,
  selectUsersLimit,
  selectUsersTotalPages,
  selectUsersPagination,
  selectCurrentUser,
} = entity.selectors;

export const userSlice = entity.slice;

export const useUsers = () => {
  const hook = entity.useHook();
  const dispatch = useDispatch();
  const resetPassword = React.useCallback(
    (payload) => dispatch(authResetPassword(payload)),
    [dispatch],
  );
  return { ...hook, resetPassword };
};

export default entity.reducer;
