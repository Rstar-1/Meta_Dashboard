import {
  apiSlice,
  createCrudEndpoints,
  createCrudApi,
} from "../apiSlice.js";

/**
 * RTK Query Endpoints for Products & Reviews
 */
export const productApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    ...createCrudEndpoints(builder, {
      tag: "Product",
      url: "/api/products",
      singular: "product",
      plural: "products",
    }),
    ...createCrudEndpoints(builder, {
      tag: "Review",
      url: "/api/reviews",
      singular: "review",
      plural: "reviews",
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
  useGetReviewsQuery,
  useLazyGetReviewsQuery,
  useGetReviewByIdQuery,
  useCreateReviewMutation,
  useUpdateReviewMutation,
  useDeleteReviewMutation,
  useBulkDeleteReviewsMutation,
} = productApi;

const crud = createCrudApi("/api/products");
export const getProductsApi = crud.getAll;
export const getProductByIdApi = crud.getById;
export const createProductApi = crud.create;
export const updateProductApi = crud.update;
export const deleteProductApi = crud.delete;
export const bulkDeleteProductsApi = crud.bulkDelete;
export const bulkUploadProductsApi = crud.bulkUpload;
export const exportProductsCsvApi = crud.exportCsv;

const reviewCrud = createCrudApi("/api/reviews");
export const getReviewsApi = reviewCrud.getAll;
export const getReviewByIdApi = reviewCrud.getById;
export const createReviewApi = reviewCrud.create;
export const updateReviewApi = reviewCrud.update;
export const deleteReviewApi = reviewCrud.delete;
export const bulkDeleteReviewsApi = reviewCrud.bulkDelete;

export default {
  getProducts: getProductsApi,
  getProductById: getProductByIdApi,
  createProduct: createProductApi,
  updateProduct: updateProductApi,
  deleteProduct: deleteProductApi,
  bulkDeleteProducts: bulkDeleteProductsApi,
  getReviews: getReviewsApi,
  getReviewById: getReviewByIdApi,
  createReview: createReviewApi,
  updateReview: updateReviewApi,
  deleteReview: deleteReviewApi,
  bulkDeleteReviews: bulkDeleteReviewsApi,
  productApi,
};
