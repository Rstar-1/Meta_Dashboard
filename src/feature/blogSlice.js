import { createEntitySlice } from "./sliceHelper.js";
import {
  getBlogsApi,
  getBlogByIdApi,
  createBlogApi,
  updateBlogApi,
  deleteBlogApi,
  bulkDeleteBlogsApi,
  blogApi,
  useGetBlogsQuery,
  useLazyGetBlogsQuery,
  useGetBlogByIdQuery,
  useCreateBlogMutation,
  useUpdateBlogMutation,
  useDeleteBlogMutation,
  useBulkDeleteBlogsMutation,
} from "../api/endpoints/blogApi.js";

export {
  blogApi,
  useGetBlogsQuery,
  useLazyGetBlogsQuery,
  useGetBlogByIdQuery,
  useCreateBlogMutation,
  useUpdateBlogMutation,
  useDeleteBlogMutation,
  useBulkDeleteBlogsMutation,
};

export const normalizeBlog = (b) => {
  if (!b || typeof b !== "object") return b;
  const id = b.id || (b._id?.$oid ? b._id.$oid : b._id) || "";
  const createdby = b.createdby || b.createdBy || null;
  const badges = Array.isArray(b.badges)
    ? b.badges
    : Array.isArray(b.tags)
      ? b.tags
      : [];
  return {
    ...b,
    _id: b._id?.$oid ? b._id.$oid : b._id || id,
    id: String(id),
    blogName: b.blogName || b.title || b.name || "",
    category: b.category || b.categoryName || b.categoryId?.categoryName || "",
    badges,
    comments: Array.isArray(b.comments) ? b.comments.length : (b.comments ?? 0),
    createdby,
    createdBy: createdby,
    vendorBy: b.vendorBy || b.VendorBy || null,
    isActive: b.isActive !== undefined ? Boolean(b.isActive) : true,
    isDeleted: Boolean(b.isDeleted),
    createdAt: b.createdAt?.$date || b.createdAt || new Date().toISOString(),
    updatedAt: b.updatedAt?.$date || b.updatedAt || new Date().toISOString(),
  };
};

const entity = createEntitySlice({
  name: "blogs",
  itemKey: "blogs",
  singular: "blog",
  plural: "blogs",
  api: {
    getAll: getBlogsApi,
    getById: getBlogByIdApi,
    create: createBlogApi,
    update: updateBlogApi,
    delete: deleteBlogApi,
    bulkDelete: bulkDeleteBlogsApi,
  },
  normalizer: normalizeBlog,
});

export const {
  fetchBlogs,
  fetchBlogById,
  createBlog,
  updateBlog,
  deleteBlog,
  bulkDeleteBlogs,
} = entity.thunks;

export const {
  clearBlogError,
  setCurrentBlog,
  setBlogsDirectly,
} = entity.actions;

export const {
  selectBlogs,
  selectBlogsLoading,
  selectBlogsError,
  selectBlogsTotal,
  selectBlogsPage,
  selectBlogsLimit,
  selectBlogsTotalPages,
  selectBlogsPagination,
  selectCurrentBlog,
} = entity.selectors;

export const blogSlice = entity.slice;
export const useBlogs = entity.useHook;
export default entity.reducer;
