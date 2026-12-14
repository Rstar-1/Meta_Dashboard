import {
  apiSlice,
  createCrudEndpoints,
  createCrudApi,
} from "../apiSlice.js";

/**
 * RTK Query Endpoints for Leads
 */
export const leadApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    ...createCrudEndpoints(builder, {
      tag: "Lead",
      url: "/api/leads",
      singular: "lead",
      plural: "leads",
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetLeadsQuery,
  useLazyGetLeadsQuery,
  useGetLeadByIdQuery,
  useCreateLeadMutation,
  useUpdateLeadMutation,
  useDeleteLeadMutation,
  useBulkDeleteLeadsMutation,
} = leadApi;

const crud = createCrudApi("/api/leads");
export const getLeadsApi = crud.getAll;
export const getLeadByIdApi = crud.getById;
export const createLeadApi = crud.create;
export const updateLeadApi = crud.update;
export const deleteLeadApi = crud.delete;
export const bulkDeleteLeadsApi = crud.bulkDelete;
export const bulkUploadLeadsApi = crud.bulkUpload;
export const exportLeadsCsvApi = crud.exportCsv;

export default {
  getLeads: getLeadsApi,
  getLeadById: getLeadByIdApi,
  createLead: createLeadApi,
  updateLead: updateLeadApi,
  deleteLead: deleteLeadApi,
  bulkDeleteLeads: bulkDeleteLeadsApi,
  leadApi,
};
