import { createEntitySlice } from "./sliceHelper.js";
import {
  getBlogCategoriesApi,
  getBlogCategoryByIdApi,
  createBlogCategoryApi,
  updateBlogCategoryApi,
  deleteBlogCategoryApi,
  bulkDeleteBlogCategoriesApi,
  blogCategoryApi,
  useGetBlogCategoriesQuery,
  useLazyGetBlogCategoriesQuery,
  useGetBlogCategoryByIdQuery,
  useCreateBlogCategoryMutation,
  useUpdateBlogCategoryMutation,
  useDeleteBlogCategoryMutation,
  useBulkDeleteBlogCategoriesMutation,
} from "../api/endpoints/blogCategoryApi.js";

export {
  blogCategoryApi,
  useGetBlogCategoriesQuery,
  useLazyGetBlogCategoriesQuery,
  useGetBlogCategoryByIdQuery,
  useCreateBlogCategoryMutation,
  useUpdateBlogCategoryMutation,
  useDeleteBlogCategoryMutation,
  useBulkDeleteBlogCategoriesMutation,
};

export const normalizeBlogCategory = (c) => {
  if (!c || typeof c !== "object") return c;
  const id = c.id || (c._id?.$oid ? c._id.$oid : c._id) || "";
  const createdby = c.createdby || c.createdBy || null;
  return {
    ...c,
    _id: c._id?.$oid ? c._id.$oid : c._id || id,
    id: String(id),
    categoryName: c.categoryName || c.name || c.title || "",
    avatar: c.image || c.avatar || "",
    count: c.count ?? c.blogsCount ?? c.blogCount ?? 0,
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
  name: "blogCategories",
  itemKey: "blogCategories",
  singular: "blogCategory",
  plural: "blogCategories",
  api: {
    getAll: getBlogCategoriesApi,
    getById: getBlogCategoryByIdApi,
    create: createBlogCategoryApi,
    update: updateBlogCategoryApi,
    delete: deleteBlogCategoryApi,
    bulkDelete: bulkDeleteBlogCategoriesApi,
  },
  normalizer: normalizeBlogCategory,
});

export const {
  fetchBlogCategories,
  fetchBlogCategoryById,
  createBlogCategory,
  updateBlogCategory,
  deleteBlogCategory,
  bulkDeleteBlogCategories,
} = entity.thunks;

export const {
  clearBlogCategoryError,
  setCurrentBlogCategory,
  setBlogCategoriesDirectly,
} = entity.actions;

export const {
  selectBlogCategories,
  selectBlogCategoriesLoading,
  selectBlogCategoriesError,
  selectBlogCategoriesTotal,
  selectBlogCategoriesPage,
  selectBlogCategoriesLimit,
  selectBlogCategoriesTotalPages,
  selectBlogCategoriesPagination,
  selectCurrentBlogCategory,
} = entity.selectors;

export const blogCategorySlice = entity.slice;
export const useBlogCategories = entity.useHook;
export default entity.reducer;
