import { createEntitySlice } from "./sliceHelper.js";
import {
  getProductCategoriesApi,
  getProductCategoryByIdApi,
  createProductCategoryApi,
  updateProductCategoryApi,
  deleteProductCategoryApi,
  bulkDeleteProductCategoriesApi,
  productCategoryApi,
  useGetProductCategoriesQuery,
  useLazyGetProductCategoriesQuery,
  useGetProductCategoryByIdQuery,
  useCreateProductCategoryMutation,
  useUpdateProductCategoryMutation,
  useDeleteProductCategoryMutation,
  useBulkDeleteProductCategoriesMutation,
} from "../api/endpoints/productCategoryApi.js";

export {
  productCategoryApi,
  useGetProductCategoriesQuery,
  useLazyGetProductCategoriesQuery,
  useGetProductCategoryByIdQuery,
  useCreateProductCategoryMutation,
  useUpdateProductCategoryMutation,
  useDeleteProductCategoryMutation,
  useBulkDeleteProductCategoriesMutation,
};

export const normalizeProductCategory = (c) => {
  if (!c || typeof c !== "object") return c;
  const id = c.id || (c._id?.$oid ? c._id.$oid : c._id) || "";
  const createdby = c.createdby || c.createdBy || null;
  return {
    ...c,
    _id: c._id?.$oid ? c._id.$oid : c._id || id,
    id: String(id),
    categoryName: c.categoryName || c.name || c.title || "",
    iconName: c.iconName || c.icon || "",
    avatar: c.image || c.avatar || "",
    count: c.count ?? c.productsCount ?? c.productCount ?? 0,
    createdby,
    createdBy: createdby,
    vendorBy: c.vendorBy || c.VendorBy || null,
    isActive: c.isActive !== undefined ? Boolean(c.isActive) : true,
    isDeleted: Boolean(c.isDeleted),
    createdAt: c.createdAt?.$date || c.createdAt || new Date().toISOString(),
    updatedAt: c.updatedAt?.$date || c.updatedAt || new Date().toISOString(),
  };
};

const entity = createEntitySlice({
  name: "productCategories",
  itemKey: "productCategories",
  singular: "productCategory",
  plural: "productCategories",
  api: {
    getAll: getProductCategoriesApi,
    getById: getProductCategoryByIdApi,
    create: createProductCategoryApi,
    update: updateProductCategoryApi,
    delete: deleteProductCategoryApi,
    bulkDelete: bulkDeleteProductCategoriesApi,
  },
  normalizer: normalizeProductCategory,
});

export const {
  fetchProductCategories,
  fetchProductCategoryById,
  createProductCategory,
  updateProductCategory,
  deleteProductCategory,
  bulkDeleteProductCategories,
} = entity.thunks;

export const {
  clearProductCategoryError,
  setCurrentProductCategory,
  setProductCategoriesDirectly,
} = entity.actions;

export const {
  selectProductCategories,
  selectProductCategoriesLoading,
  selectProductCategoriesError,
  selectProductCategoriesTotal,
  selectProductCategoriesPage,
  selectProductCategoriesLimit,
  selectProductCategoriesTotalPages,
  selectProductCategoriesPagination,
  selectCurrentProductCategory,
} = entity.selectors;

export const productCategorySlice = entity.slice;
export const useProductCategories = entity.useHook;
export default entity.reducer;
