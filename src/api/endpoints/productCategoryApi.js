import {
  apiSlice,
  createCrudEndpoints,
  createCrudApi,
} from "../apiSlice.js";

/**
 * RTK Query Endpoints for Product Categories
 */
export const productCategoryApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    ...createCrudEndpoints(builder, {
      tag: "ProductCategory",
      url: "/api/product-categories",
      singular: "productCategory",
      plural: "productCategories",
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetProductCategoriesQuery,
  useLazyGetProductCategoriesQuery,
  useGetProductCategoryByIdQuery,
  useCreateProductCategoryMutation,
  useUpdateProductCategoryMutation,
  useDeleteProductCategoryMutation,
  useBulkDeleteProductCategoriesMutation,
} = productCategoryApi;

const crud = createCrudApi("/api/product-categories");
export const getProductCategoriesApi = crud.getAll;
export const getProductCategoryByIdApi = crud.getById;
export const createProductCategoryApi = crud.create;
export const updateProductCategoryApi = crud.update;
export const deleteProductCategoryApi = crud.delete;
export const bulkDeleteProductCategoriesApi = crud.bulkDelete;
export const bulkUploadProductCategoriesApi = crud.bulkUpload;
export const exportProductCategoriesCsvApi = crud.exportCsv;

export default {
  getProductCategories: getProductCategoriesApi,
  getProductCategoryById: getProductCategoryByIdApi,
  createProductCategory: createProductCategoryApi,
  updateProductCategory: updateProductCategoryApi,
  deleteProductCategory: deleteProductCategoryApi,
  bulkDeleteProductCategories: bulkDeleteProductCategoriesApi,
  productCategoryApi,
};
