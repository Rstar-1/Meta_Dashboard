import { apiSlice, createCrudEndpoints, createCrudApi } from "../apiSlice.js";
import axiosInstance from "../server/axiosInstance.js";
import { handleRequest } from "../server/apiHandler.js";

const buildPayloadConfig = (data) =>
  typeof FormData !== "undefined" && data instanceof FormData
    ? { headers: { "Content-Type": "multipart/form-data" } }
    : undefined;

export const userApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    ...createCrudEndpoints(builder, {
      tag: "User",
      url: "/api/users",
      singular: "user",
      plural: "users",
    }),
    getUserProfile: builder.query({
      query: () => ({ url: "/api/users/profile", method: "GET" }),
      providesTags: ["User", "Auth"],
    }),
    updateProfile: builder.mutation({
      query: (data) => ({ url: "/api/users/profile", method: "PUT", data }),
      invalidatesTags: ["User", "Auth"],
    }),
    resetPassword: builder.mutation({
      query: (data) => ({ url: "/api/auth/reset-password", method: "POST", data }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetUsersQuery,
  useLazyGetUsersQuery,
  useGetUserByIdQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useBulkDeleteUsersMutation,
  useGetUserProfileQuery,
  useUpdateProfileMutation,
  useResetPasswordMutation,
} = userApi;

const crud = createCrudApi("/api/users");
export const getUsersApi = crud.getAll;
export const getUserByIdApi = crud.getById;
export const createUserApi = crud.create;
export const updateUserApi = crud.update;
export const deleteUserApi = crud.delete;
export const bulkDeleteUsersApi = crud.bulkDelete;

export const getUserProfileApi = () =>
  handleRequest(() => axiosInstance.get("/api/users/profile"));

export const updateProfileApi = (data) =>
  handleRequest(() => axiosInstance.put("/api/users/profile", data, buildPayloadConfig(data)));

export const resetPasswordApi = (data) =>
  handleRequest(() => axiosInstance.post("/api/auth/reset-password", data));

export default {
  getUsers: getUsersApi,
  getUserById: getUserByIdApi,
  createUser: createUserApi,
  updateUser: updateUserApi,
  deleteUser: deleteUserApi,
  bulkDeleteUsers: bulkDeleteUsersApi,
  getUserProfile: getUserProfileApi,
  updateProfile: updateProfileApi,
  resetPassword: resetPasswordApi,
  userApi,
};
