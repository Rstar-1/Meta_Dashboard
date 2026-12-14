import {
  apiSlice,
  createCrudEndpoints,
  createCrudApi,
} from "../apiSlice.js";

/**
 * RTK Query Endpoints for Blogs
 */
export const blogApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    ...createCrudEndpoints(builder, {
      tag: "Blog",
      url: "/api/blogs",
      singular: "blog",
      plural: "blogs",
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
} = blogApi;

const crud = createCrudApi("/api/blogs");
export const getBlogsApi = crud.getAll;
export const getBlogByIdApi = crud.getById;
export const createBlogApi = crud.create;
export const updateBlogApi = crud.update;
export const deleteBlogApi = crud.delete;
export const bulkDeleteBlogsApi = crud.bulkDelete;
export const bulkUploadBlogsApi = crud.bulkUpload;
export const exportBlogsCsvApi = crud.exportCsv;

export default {
  getBlogs: getBlogsApi,
  getBlogById: getBlogByIdApi,
  createBlog: createBlogApi,
  updateBlog: updateBlogApi,
  deleteBlog: deleteBlogApi,
  bulkDeleteBlogs: bulkDeleteBlogsApi,
  blogApi,
};
