import axiosInstance from "./server/axiosInstance";
import { handleRequest } from "./server/apiHandler";
import { apiSlice } from "./apiSlice.js";

/**
 * ⚡ RTK Query Endpoints for Roles
 */
export const roleApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getRoles: builder.query({
      query: (params = {}) => ({
        url: "/api/roles",
        method: "GET",
        params,
      }),
      providesTags: (result) =>
        result?.data && Array.isArray(result.data)
          ? [
              ...result.data.map(({ id, _id }) => ({ type: "Role", id: id || _id })),
              { type: "Role", id: "LIST" },
            ]
          : [{ type: "Role", id: "LIST" }],
    }),

    getRoleById: builder.query({
      query: (id) => `/api/roles/${id}`,
      providesTags: (result, error, id) => [{ type: "Role", id }],
    }),

    createRole: builder.mutation({
      query: (data) => ({
        url: "/api/roles",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "Role", id: "LIST" }],
    }),

    updateRole: builder.mutation({
      query: ({ id, data }) => ({
        url: `/api/roles/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Role", id },
        { type: "Role", id: "LIST" },
      ],
    }),

    deleteRole: builder.mutation({
      query: (id) => ({
        url: `/api/roles/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (result, error, id) => [
        { type: "Role", id },
        { type: "Role", id: "LIST" },
      ],
    }),

    bulkDeleteRoles: builder.mutation({
      query: (data) => ({
        url: "/api/roles/bulk-delete",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "Role", id: "LIST" }],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetRolesQuery,
  useLazyGetRolesQuery,
  useGetRoleByIdQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
  useBulkDeleteRolesMutation,
} = roleApi;

/**
 * Classic Promise/Axios API Functions
 */
export const getRolesApi = (params = {}) =>
  handleRequest(() => axiosInstance.get("/api/roles", { params }));

export const getRoleByIdApi = (id) =>
  handleRequest(() => axiosInstance.get(`/api/roles/${id}`));

export const createRoleApi = (data) =>
  handleRequest(() => axiosInstance.post("/api/roles", data));

export const updateRoleApi = (id, data) =>
  handleRequest(() => axiosInstance.put(`/api/roles/${id}`, data));

export const deleteRoleApi = (id) =>
  handleRequest(() => axiosInstance.delete(`/api/roles/${id}`));

export const bulkDeleteRolesApi = (data) =>
  handleRequest(() => axiosInstance.post("/api/roles/bulk-delete", data));

export default {
  getRoles: getRolesApi,
  getRoleById: getRoleByIdApi,
  createRole: createRoleApi,
  updateRole: updateRoleApi,
  deleteRole: deleteRoleApi,
  bulkDeleteRoles: bulkDeleteRolesApi,
  roleApi,
};
