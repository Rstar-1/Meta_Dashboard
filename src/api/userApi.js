import axiosInstance from "./server/axiosInstance";
import { handleRequest } from "./server/apiHandler";
import { apiSlice } from "./apiSlice.js";

/**
 * ⚡ RTK Query Endpoints for Users
 */
export const userApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query({
      query: (params = {}) => ({
        url: "/api/users",
        method: "GET",
        params,
      }),
      providesTags: (result) =>
        result?.data && Array.isArray(result.data)
          ? [
              ...result.data.map(({ id, _id }) => ({ type: "User", id: id || _id })),
              { type: "User", id: "LIST" },
            ]
          : [{ type: "User", id: "LIST" }],
    }),

    getUserProfile: builder.query({
      query: () => "/api/users/profile",
      providesTags: [{ type: "User", id: "PROFILE" }],
    }),

    getUserById: builder.query({
      query: (id) => `/api/users/${id}`,
      providesTags: (result, error, id) => [{ type: "User", id }],
    }),

    updateProfile: builder.mutation({
      query: (data) => ({
        url: "/api/users/profile",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: [{ type: "User", id: "PROFILE" }, { type: "User", id: "LIST" }],
    }),

    updateUser: builder.mutation({
      query: ({ id, data }) => ({
        url: `/api/users/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "User", id },
        { type: "User", id: "LIST" },
      ],
    }),

    deleteUser: builder.mutation({
      query: (id) => ({
        url: `/api/users/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (result, error, id) => [
        { type: "User", id },
        { type: "User", id: "LIST" },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetUsersQuery,
  useLazyGetUsersQuery,
  useGetUserProfileQuery,
  useGetUserByIdQuery,
  useUpdateProfileMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
} = userApi;

/**
 * Classic Promise/Axios API Functions
 */
export const getUsersApi = (params = {}) =>
  handleRequest(() => axiosInstance.get("/api/users", { params }));

export const getUserProfileApi = () =>
  handleRequest(() => axiosInstance.get("/api/users/profile"));

export const updateProfileApi = (data) =>
  handleRequest(() => axiosInstance.put("/api/users/profile", data));

export const getUserByIdApi = (id) =>
  handleRequest(() => axiosInstance.get(`/api/users/${id}`));

export const updateUserApi = (id, data) =>
  handleRequest(() => axiosInstance.put(`/api/users/${id}`, data));

export const deleteUserApi = (id) =>
  handleRequest(() => axiosInstance.delete(`/api/users/${id}`));

export default {
  getUsers: getUsersApi,
  getUserProfile: getUserProfileApi,
  updateProfile: updateProfileApi,
  getUserById: getUserByIdApi,
  updateUser: updateUserApi,
  deleteUser: deleteUserApi,
  userApi,
};
