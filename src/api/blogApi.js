import axiosInstance from "./server/axiosInstance";
import { handleRequest } from "./server/apiHandler";
import { apiSlice } from "./apiSlice.js";

/**
 * ⚡ RTK Query Endpoints for Blogs
 */
export const blogApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getBlogs: builder.query({
      query: (params = {}) => ({
        url: "/api/blogs",
        method: "GET",
        params,
      }),
      providesTags: (result) =>
        result?.data && Array.isArray(result.data)
          ? [
              ...result.data.map(({ id, _id }) => ({ type: "Blog", id: id || _id })),
              { type: "Blog", id: "LIST" },
            ]
          : [{ type: "Blog", id: "LIST" }],
    }),

    getBlogById: builder.query({
      query: (id) => `/api/blogs/${id}`,
      providesTags: (result, error, id) => [{ type: "Blog", id }],
    }),

    createBlog: builder.mutation({
      query: (data) => ({
        url: "/api/blogs",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "Blog", id: "LIST" }],
    }),

    updateBlog: builder.mutation({
      query: ({ id, data }) => ({
        url: `/api/blogs/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Blog", id },
        { type: "Blog", id: "LIST" },
      ],
    }),

    deleteBlog: builder.mutation({
      query: (id) => ({
        url: `/api/blogs/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (result, error, id) => [
        { type: "Blog", id },
        { type: "Blog", id: "LIST" },
      ],
    }),

    bulkDeleteBlogs: builder.mutation({
      query: (data) => ({
        url: "/api/blogs/bulk-delete",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "Blog", id: "LIST" }],
    }),

    addBlogReview: builder.mutation({
      query: ({ id, data }) => ({
        url: `/api/blogs/${id}/reviews`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: "Blog", id }],
    }),

    deleteBlogReview: builder.mutation({
      query: ({ id, reviewId }) => ({
        url: `/api/blogs/${id}/reviews/${reviewId}`,
        method: "DELETE",
      }),
      invalidatesTags: (result, error, { id }) => [{ type: "Blog", id }],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetBlogsQuery,
  useLazyGetBlogsQuery,
  useGetBlogByIdQuery,
  useCreateBlogMutation,
  useUpdateBlogMutation,
  useDeleteBlogMutation,
  useBulkDeleteBlogsMutation,
  useAddBlogReviewMutation,
  useDeleteBlogReviewMutation,
} = blogApi;

/**
 * Classic Promise/Axios API Functions
 */
export const getBlogsApi = (params = {}) =>
  handleRequest(() => axiosInstance.get("/api/blogs", { params }));

export const getBlogByIdApi = (id) =>
  handleRequest(() => axiosInstance.get(`/api/blogs/${id}`));

export const createBlogApi = (data) =>
  handleRequest(() => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    return axiosInstance.post("/api/blogs", data, {
      headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
    });
  });

export const updateBlogApi = (id, data) =>
  handleRequest(() => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    return axiosInstance.put(`/api/blogs/${id}`, data, {
      headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
    });
  });

export const deleteBlogApi = (id) =>
  handleRequest(() => axiosInstance.delete(`/api/blogs/${id}`));

export const bulkDeleteBlogsApi = (data) =>
  handleRequest(() => axiosInstance.post("/api/blogs/bulk-delete", data));

export const addBlogReviewApi = (id, data) =>
  handleRequest(() => axiosInstance.post(`/api/blogs/${id}/reviews`, data));

export const deleteBlogReviewApi = (id, reviewId) =>
  handleRequest(() => axiosInstance.delete(`/api/blogs/${id}/reviews/${reviewId}`));

export default {
  getBlogs: getBlogsApi,
  getBlogById: getBlogByIdApi,
  createBlog: createBlogApi,
  updateBlog: updateBlogApi,
  deleteBlog: deleteBlogApi,
  bulkDeleteBlogs: bulkDeleteBlogsApi,
  addBlogReview: addBlogReviewApi,
  deleteBlogReview: deleteBlogReviewApi,
  blogApi,
};
