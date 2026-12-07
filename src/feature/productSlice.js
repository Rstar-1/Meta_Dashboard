import { createEntitySlice } from "./sliceHelper.js";
import {
  getProductsApi,
  getProductByIdApi,
  createProductApi,
  updateProductApi,
  deleteProductApi,
  bulkDeleteProductsApi,
  getReviewsApi,
  getReviewByIdApi,
  createReviewApi,
  updateReviewApi,
  deleteReviewApi,
  bulkDeleteReviewsApi,
  productApi,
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
} from "../api/endpoints/productApi.js";

export {
  productApi,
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
};

export const normalizeProduct = (p) => {
  if (!p || typeof p !== "object") return p;
  const id = p.id || (p._id?.$oid ? p._id.$oid : p._id) || "";
  const rawPrice = p.rawPrice ?? p.price;
  const createdby = p.createdby || p.createdBy || null;
  return {
    ...p,
    _id: p._id?.$oid ? p._id.$oid : p._id || id,
    id: String(id),
    rawPrice,
    productName: p.productName || p.title || p.name || "",
    category: p.category || p.categoryName || p.categoryId?.categoryName || "",
    price: rawPrice !== undefined && rawPrice !== "" ? `₹${rawPrice}` : "-",
    stock: p.stock ?? `${p.totalStock ?? 0} ${p.unit || ""}`.trim(),
    unit: p.unit || "Pcs",
    severity: p.severity || "pending",
    image: p.image || p.images?.[0] || "",
    createdby,
    createdBy: createdby,
    vendorBy: p.vendorBy || p.VendorBy || null,
    isActive: p.isActive !== undefined ? Boolean(p.isActive) : true,
    isDeleted: Boolean(p.isDeleted),
    createdAt: p.createdAt?.$date || p.createdAt || new Date().toISOString(),
    updatedAt: p.updatedAt?.$date || p.updatedAt || new Date().toISOString(),
  };
};

export const normalizeReview = (r) => {
  if (!r || typeof r !== "object") return r;
  const id = r.id || (r._id?.$oid ? r._id.$oid : r._id) || "";
  const createdby = r.createdby || r.createdBy || null;
  return {
    ...r,
    _id: r._id?.$oid ? r._id.$oid : r._id || id,
    id: String(id),
    itemName: r.itemName || r.productName || r.blogName || "-",
    ratingDisplay: r.ratingDisplay || (r.rating ? `${r.rating}/5` : "-"),
    createdby,
    createdBy: createdby,
    isActive: r.isActive !== undefined ? Boolean(r.isActive) : true,
    isDeleted: Boolean(r.isDeleted),
    createdAt: r.createdAt?.$date || r.createdAt || new Date().toISOString(),
    updatedAt: r.updatedAt?.$date || r.updatedAt || new Date().toISOString(),
  };
};

const entity = createEntitySlice({
  name: "products",
  itemKey: "products",
  singular: "product",
  plural: "products",
  api: {
    getAll: getProductsApi,
    getById: getProductByIdApi,
    create: createProductApi,
    update: updateProductApi,
    delete: deleteProductApi,
    bulkDelete: bulkDeleteProductsApi,
  },
  normalizer: normalizeProduct,
});

const reviewEntity = createEntitySlice({
  name: "reviews",
  itemKey: "reviews",
  singular: "review",
  plural: "reviews",
  api: {
    getAll: getReviewsApi,
    getById: getReviewByIdApi,
    create: createReviewApi,
    update: updateReviewApi,
    delete: deleteReviewApi,
    bulkDelete: bulkDeleteReviewsApi,
  },
  normalizer: normalizeReview,
});

export const {
  fetchProducts,
  fetchProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  bulkDeleteProducts,
} = entity.thunks;

export const {
  clearProductError,
  setCurrentProduct,
  setProductsDirectly,
} = entity.actions;

export const {
  selectProducts,
  selectProductsLoading,
  selectProductsError,
  selectProductsTotal,
  selectProductsPage,
  selectProductsLimit,
  selectProductsTotalPages,
  selectProductsPagination,
  selectCurrentProduct,
} = entity.selectors;

export const {
  fetchReviews,
  fetchReviewById,
  createReview,
  updateReview,
  deleteReview,
  bulkDeleteReviews,
} = reviewEntity.thunks;

export const {
  clearReviewError,
  setCurrentReview,
  setReviewsDirectly,
} = reviewEntity.actions;

export const {
  selectReviews,
  selectReviewsLoading,
  selectReviewsError,
  selectReviewsTotal,
  selectReviewsPage,
  selectReviewsLimit,
  selectReviewsTotalPages,
  selectReviewsPagination,
  selectCurrentReview,
} = reviewEntity.selectors;

export const productSlice = entity.slice;
export const reviewSlice = reviewEntity.slice;
export const reviewReducer = reviewEntity.reducer;
export const useProducts = entity.useHook;
export const useReviews = reviewEntity.useHook;
export default entity.reducer;
