import {
  apiSlice,
  createCrudEndpoints,
  createCrudApi,
} from "../apiSlice.js";

/**
 * RTK Query Endpoints for SEO Metadata
 */
export const seoApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    ...createCrudEndpoints(builder, {
      tag: "SEO",
      url: "/api/seo",
      singular: "seo",
      plural: "seos",
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetSeosQuery,
  useLazyGetSeosQuery,
  useGetSeoByIdQuery,
  useCreateSeoMutation,
  useUpdateSeoMutation,
  useDeleteSeoMutation,
  useBulkDeleteSeosMutation,
} = seoApi;

const crud = createCrudApi("/api/seo");
export const getSeosApi = crud.getAll;
export const getSeoByIdApi = crud.getById;
export const createSeoApi = crud.create;
export const updateSeoApi = crud.update;
export const deleteSeoApi = crud.delete;
export const bulkDeleteSeosApi = crud.bulkDelete;
export const bulkUploadSeosApi = crud.bulkUpload;
export const exportSeosCsvApi = crud.exportCsv;

export default {
  getSeos: getSeosApi,
  getSeoById: getSeoByIdApi,
  createSeo: createSeoApi,
  updateSeo: updateSeoApi,
  deleteSeo: deleteSeoApi,
  bulkDeleteSeos: bulkDeleteSeosApi,
  seoApi,
};
