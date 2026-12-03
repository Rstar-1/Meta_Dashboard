import axiosInstance from "./server/axiosInstance";
import { handleRequest } from "./server/apiHandler";
import { apiSlice } from "./apiSlice.js";

/**
 * ⚡ RTK Query Endpoints for Products
 */
export const productApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query({
      query: (params = {}) => ({
        url: "/api/products",
        method: "GET",
        params,
      }),
      providesTags: (result) =>
        result?.data && Array.isArray(result.data)
          ? [
              ...result.data.map(({ id, _id }) => ({ type: "Product", id: id || _id })),
              { type: "Product", id: "LIST" },
            ]
          : [{ type: "Product", id: "LIST" }],
    }),

    getProductById: builder.query({
      query: (id) => `/api/products/${id}`,
      providesTags: (result, error, id) => [{ type: "Product", id }],
    }),

    createProduct: builder.mutation({
      query: (data) => ({
        url: "/api/products",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "Product", id: "LIST" }],
    }),

    updateProduct: builder.mutation({
      query: ({ id, data }) => ({
        url: `/api/products/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Product", id },
        { type: "Product", id: "LIST" },
      ],
    }),

    deleteProduct: builder.mutation({
      query: (id) => ({
        url: `/api/products/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (result, error, id) => [
        { type: "Product", id },
        { type: "Product", id: "LIST" },
      ],
    }),

    bulkDeleteProducts: builder.mutation({
      query: (data) => ({
        url: "/api/products/bulk-delete",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "Product", id: "LIST" }],
    }),

    addProductReview: builder.mutation({
      query: ({ id, data }) => ({
        url: `/api/products/${id}/reviews`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: "Product", id }],
    }),

    deleteProductReview: builder.mutation({
      query: ({ productId, reviewId }) => ({
        url: `/api/products/${productId}/reviews/${reviewId}`,
        method: "DELETE",
      }),
      invalidatesTags: (result, error, { productId }) => [{ type: "Product", id: productId }],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetProductsQuery,
  useLazyGetProductsQuery,
  useGetProductByIdQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useBulkDeleteProductsMutation,
  useAddProductReviewMutation,
  useDeleteProductReviewMutation,
} = productApi;

/**
 * Classic Promise/Axios API Functions
 */
export const getProductsApi = (params = {}) =>
  handleRequest(() => axiosInstance.get("/api/products", { params }));

export const getProductByIdApi = (id) =>
  handleRequest(() => axiosInstance.get(`/api/products/${id}`));

export const createProductApi = (data) =>
  handleRequest(() => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    return axiosInstance.post("/api/products", data, {
      headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
    });
  });

export const updateProductApi = (id, data) =>
  handleRequest(() => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    return axiosInstance.put(`/api/products/${id}`, data, {
      headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
    });
  });

export const deleteProductApi = (id) =>
  handleRequest(() => axiosInstance.delete(`/api/products/${id}`));

export const bulkDeleteProductsApi = (data) =>
  handleRequest(() => axiosInstance.post("/api/products/bulk-delete", data));

export const addProductReviewApi = (id, data) =>
  handleRequest(() => axiosInstance.post(`/api/products/${id}/reviews`, data));

export const deleteProductReviewApi = (productId, reviewId) =>
  handleRequest(() => axiosInstance.delete(`/api/products/${productId}/reviews/${reviewId}`));

export default {
  getProducts: getProductsApi,
  getProductById: getProductByIdApi,
  createProduct: createProductApi,
  updateProduct: updateProductApi,
  deleteProduct: deleteProductApi,
  bulkDeleteProducts: bulkDeleteProductsApi,
  addProductReview: addProductReviewApi,
  deleteProductReview: deleteProductReviewApi,
  productApi,
};
