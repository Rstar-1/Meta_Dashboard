import axiosInstance from "./server/axiosInstance";
import { handleRequest } from "./server/apiHandler";
import { apiSlice } from "./apiSlice.js";

/**
 * ⚡ RTK Query Endpoints for Blog Categories
 */
export const blogCategoryApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getBlogCategories: builder.query({
      query: (params = {}) => ({
        url: "/api/blog-categories",
        method: "GET",
        params,
      }),
      providesTags: (result) =>
        result?.data && Array.isArray(result.data)
          ? [
              ...result.data.map(({ id, _id }) => ({ type: "BlogCategory", id: id || _id })),
              { type: "BlogCategory", id: "LIST" },
            ]
          : [{ type: "BlogCategory", id: "LIST" }],
    }),

    getBlogCategoryById: builder.query({
      query: (id) => `/api/blog-categories/${id}`,
      providesTags: (result, error, id) => [{ type: "BlogCategory", id }],
    }),

    createBlogCategory: builder.mutation({
      query: (data) => ({
        url: "/api/blog-categories",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "BlogCategory", id: "LIST" }],
    }),

    updateBlogCategory: builder.mutation({
      query: ({ id, data }) => ({
        url: `/api/blog-categories/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "BlogCategory", id },
        { type: "BlogCategory", id: "LIST" },
      ],
    }),

    deleteBlogCategory: builder.mutation({
      query: (id) => ({
        url: `/api/blog-categories/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (result, error, id) => [
        { type: "BlogCategory", id },
        { type: "BlogCategory", id: "LIST" },
      ],
    }),

    bulkDeleteBlogCategories: builder.mutation({
      query: (data) => ({
        url: "/api/blog-categories/bulk-delete",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "BlogCategory", id: "LIST" }],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetBlogCategoriesQuery,
  useLazyGetBlogCategoriesQuery,
  useGetBlogCategoryByIdQuery,
  useCreateBlogCategoryMutation,
  useUpdateBlogCategoryMutation,
  useDeleteBlogCategoryMutation,
  useBulkDeleteBlogCategoriesMutation,
} = blogCategoryApi;

/**
 * Classic Promise/Axios API Functions
 */
export const getBlogCategoriesApi = (params = {}) =>
  handleRequest(() => axiosInstance.get("/api/blog-categories", { params }));

export const getBlogCategoryByIdApi = (id) =>
  handleRequest(() => axiosInstance.get(`/api/blog-categories/${id}`));

export const createBlogCategoryApi = (data) =>
  handleRequest(() => axiosInstance.post("/api/blog-categories", data));

export const updateBlogCategoryApi = (id, data) =>
  handleRequest(() => axiosInstance.put(`/api/blog-categories/${id}`, data));

export const deleteBlogCategoryApi = (id) =>
  handleRequest(() => axiosInstance.delete(`/api/blog-categories/${id}`));

export const bulkDeleteBlogCategoriesApi = (data) =>
  handleRequest(() => axiosInstance.post("/api/blog-categories/bulk-delete", data));

export default {
  getBlogCategories: getBlogCategoriesApi,
  getBlogCategoryById: getBlogCategoryByIdApi,
  createBlogCategory: createBlogCategoryApi,
  updateBlogCategory: updateBlogCategoryApi,
  deleteBlogCategory: deleteBlogCategoryApi,
  bulkDeleteBlogCategories: bulkDeleteBlogCategoriesApi,
  blogCategoryApi,
};
