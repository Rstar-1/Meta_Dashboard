import axiosInstance from "./server/axiosInstance";
import { handleRequest } from "./server/apiHandler";
import { apiSlice } from "./apiSlice.js";

/**
 * ⚡ RTK Query Endpoints for Product Categories
 */
export const productCategoryApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getCategories: builder.query({
      query: (params = {}) => ({
        url: "/api/categories",
        method: "GET",
        params,
      }),
      providesTags: (result) =>
        result?.data && Array.isArray(result.data)
          ? [
              ...result.data.map(({ id, _id }) => ({ type: "ProductCategory", id: id || _id })),
              { type: "ProductCategory", id: "LIST" },
            ]
          : [{ type: "ProductCategory", id: "LIST" }],
    }),

    getCategoryById: builder.query({
      query: (id) => `/api/categories/${id}`,
      providesTags: (result, error, id) => [{ type: "ProductCategory", id }],
    }),

    createCategory: builder.mutation({
      query: (data) => ({
        url: "/api/categories",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "ProductCategory", id: "LIST" }],
    }),

    updateCategory: builder.mutation({
      query: ({ id, data }) => ({
        url: `/api/categories/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "ProductCategory", id },
        { type: "ProductCategory", id: "LIST" },
      ],
    }),

    deleteCategory: builder.mutation({
      query: (id) => ({
        url: `/api/categories/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (result, error, id) => [
        { type: "ProductCategory", id },
        { type: "ProductCategory", id: "LIST" },
      ],
    }),

    bulkDeleteCategories: builder.mutation({
      query: (data) => ({
        url: "/api/categories/bulk-delete",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "ProductCategory", id: "LIST" }],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetCategoriesQuery,
  useLazyGetCategoriesQuery,
  useGetCategoryByIdQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  useBulkDeleteCategoriesMutation,
} = productCategoryApi;

/**
 * Classic Promise/Axios API Functions
 */
export const getCategoriesApi = (params = {}) =>
  handleRequest(() => axiosInstance.get("/api/categories", { params }));

export const getCategoryByIdApi = (id) =>
  handleRequest(() => axiosInstance.get(`/api/categories/${id}`));

export const createCategoryApi = (data) =>
  handleRequest(() => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    return axiosInstance.post("/api/categories", data, {
      headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
    });
  });

export const updateCategoryApi = (id, data) =>
  handleRequest(() => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    return axiosInstance.put(`/api/categories/${id}`, data, {
      headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
    });
  });

export const deleteCategoryApi = (id) =>
  handleRequest(() => axiosInstance.delete(`/api/categories/${id}`));

export const bulkDeleteCategoriesApi = (data) =>
  handleRequest(() => axiosInstance.post("/api/categories/bulk-delete", data));

export default {
  getCategories: getCategoriesApi,
  getCategoryById: getCategoryByIdApi,
  createCategory: createCategoryApi,
  updateCategory: updateCategoryApi,
  deleteCategory: deleteCategoryApi,
  bulkDeleteCategories: bulkDeleteCategoriesApi,
  productCategoryApi,
};
