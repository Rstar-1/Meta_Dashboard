import React from "react";
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import {
  getRolesApi,
  getRoleByIdApi,
  createRoleApi,
  updateRoleApi,
  deleteRoleApi,
  bulkDeleteRolesApi,
  roleApi,
  useGetRolesQuery,
  useLazyGetRolesQuery,
  useGetRoleByIdQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
  useBulkDeleteRolesMutation,
} from "../api/endpoints/roleApi.js";

export {
  roleApi,
  useGetRolesQuery,
  useLazyGetRolesQuery,
  useGetRoleByIdQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
  useBulkDeleteRolesMutation,
};

export const normalizeRole = (r) => {
  if (!r || typeof r !== "object") return r;
  const rolename = r.rolename || r.name || r.role || "";
  const id = r.id || (r._id?.$oid ? r._id.$oid : r._id) || "";
  return {
    ...r,
    _id: r._id || id,
    id,
    rolename,
    name: rolename,
    role: rolename.toLowerCase(),
    permissions: Array.isArray(r.permissions) ? r.permissions : [],
    pages: Array.isArray(r.pages) ? r.pages : [],
    count: r.count ?? 0,
    usersassigned: r.count ?? r.usersassigned ?? r.usersCount ?? 0,
    isActive: r.isActive !== undefined ? Boolean(r.isActive) : true,
    isDeleted: Boolean(r.isDeleted),
    createdAt: r.createdAt?.$date || r.createdAt || new Date().toISOString(),
    updatedAt: r.updatedAt?.$date || r.updatedAt || new Date().toISOString(),
  };
};

const getErr = (err, fallback) =>
  err?.response?.data?.message || err?.data?.message || err?.message || (typeof err === "string" ? err : fallback);

export const fetchRoles = createAsyncThunk("roles/fetchAll", async (params = {}, { rejectWithValue }) => {
  try {
    const res = await getRolesApi(params);
    const data = res?.data !== undefined ? res.data : res;
    const raw = Array.isArray(data) ? data : data?.roles || data?.items || data?.data || [];
    return {
      roles: raw.map(normalizeRole),
      total: Number(data?.total ?? res?.total ?? raw.length),
      page: Number(data?.page ?? params?.page ?? 1),
      limit: Number(data?.limit ?? params?.limit ?? 10),
    };
  } catch (err) {
    return rejectWithValue(getErr(err, "Failed to fetch roles"));
  }
});

export const fetchRoleById = createAsyncThunk("roles/fetchById", async (id, { rejectWithValue }) => {
  try {
    const res = await getRoleByIdApi(id);
    return normalizeRole(res?.data || res?.role || res);
  } catch (err) {
    return rejectWithValue(getErr(err, "Failed to fetch role"));
  }
});

export const createRole = createAsyncThunk("roles/create", async (payload, { rejectWithValue }) => {
  try {
    const res = await createRoleApi(payload);
    return normalizeRole(res?.data || res?.role || res);
  } catch (err) {
    return rejectWithValue(getErr(err, "Failed to create role"));
  }
});

export const updateRole = createAsyncThunk("roles/update", async ({ id, data }, { rejectWithValue }) => {
  try {
    const res = await updateRoleApi(id, data);
    return normalizeRole(res?.data || res?.role || res);
  } catch (err) {
    return rejectWithValue(getErr(err, "Failed to update role"));
  }
});

export const deleteRole = createAsyncThunk("roles/delete", async ({ id, permanent = false }, { rejectWithValue }) => {
  try {
    await deleteRoleApi(id, permanent);
    return { id, permanent };
  } catch (err) {
    return rejectWithValue(getErr(err, "Failed to delete role"));
  }
});

export const bulkDeleteRoles = createAsyncThunk("roles/bulkDelete", async (payload, { rejectWithValue }) => {
  try {
    await bulkDeleteRolesApi(payload);
    return payload;
  } catch (err) {
    return rejectWithValue(getErr(err, "Failed to bulk delete roles"));
  }
});

const initialState = {
  roles: [],
  currentRole: null,
  loading: false,
  error: null,
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
};

export const roleSlice = createSlice({
  name: "roles",
  initialState,
  reducers: {
    clearRoleError: (state) => {
      state.error = null;
    },
    setCurrentRole: (state, action) => {
      state.currentRole = action.payload;
    },
    setRolesDirectly: (state, action) => {
      state.roles = Array.isArray(action.payload) ? action.payload : [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRoles.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRoles.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.roles = payload.roles;
        state.total = payload.total;
        state.page = payload.page;
        state.limit = payload.limit;
        state.totalPages = Math.max(1, Math.ceil(payload.total / (payload.limit || 10)));
      })
      .addCase(fetchRoles.rejected, (state, { payload }) => {
        state.loading = false;
        state.error = payload;
      })
      .addCase(fetchRoleById.fulfilled, (state, { payload }) => {
        state.currentRole = payload;
      })
      .addCase(createRole.fulfilled, (state, { payload }) => {
        if (payload) state.roles.unshift(payload);
      })
      .addCase(updateRole.fulfilled, (state, { payload }) => {
        if (!payload) return;
        state.roles = state.roles.map((r) => (r.id === payload.id || r._id === payload._id ? payload : r));
      })
      .addCase(deleteRole.fulfilled, (state, { payload }) => {
        state.roles = state.roles.filter((r) => r.id !== payload.id && r._id !== payload.id);
      })
      .addCase(bulkDeleteRoles.fulfilled, (state, { payload }) => {
        const ids = new Set(payload?.ids || []);
        state.roles = state.roles.filter((r) => !ids.has(r.id) && !ids.has(r._id));
      });
  },
});

export const { clearRoleError, setCurrentRole, setRolesDirectly } = roleSlice.actions;

export const selectRoles = (s) => s.roles?.roles ?? [];
export const selectRolesLoading = (s) => s.roles?.loading ?? false;
export const selectRolesError = (s) => s.roles?.error ?? null;
export const selectRolesTotal = (s) => s.roles?.total ?? 0;
export const selectRolesPage = (s) => s.roles?.page ?? 1;
export const selectRolesLimit = (s) => s.roles?.limit ?? 10;
export const selectRolesTotalPages = (s) => s.roles?.totalPages ?? 1;
export const selectRolesPagination = (s) => ({
  page: selectRolesPage(s),
  limit: selectRolesLimit(s),
  total: selectRolesTotal(s),
  totalPages: selectRolesTotalPages(s),
});
export const selectCurrentRole = (s) => s.roles?.currentRole ?? null;

export const useRoles = () => {
  const dispatch = useDispatch();
  const roles = useSelector(selectRoles);
  const loading = useSelector(selectRolesLoading);
  const error = useSelector(selectRolesError);
  const total = useSelector(selectRolesTotal);

  return {
    roles,
    loading,
    error,
    total,
    getRoles: React.useCallback((params) => dispatch(fetchRoles(params)).unwrap(), [dispatch]),
    fetchRoles: React.useCallback((params) => dispatch(fetchRoles(params)).unwrap(), [dispatch]),
    getRoleById: React.useCallback((id) => dispatch(fetchRoleById(id)).unwrap(), [dispatch]),
    addRole: React.useCallback((data) => dispatch(createRole(data)).unwrap(), [dispatch]),
    editRole: React.useCallback((id, data) => dispatch(updateRole({ id, data })).unwrap(), [dispatch]),
    removeRole: React.useCallback((id, permanent = false) => dispatch(deleteRole({ id, permanent })).unwrap(), [dispatch]),
    bulkRemoveRoles: React.useCallback((payload) => dispatch(bulkDeleteRoles(payload)).unwrap(), [dispatch]),
  };
};

export default roleSlice.reducer;
