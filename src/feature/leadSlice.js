import { createEntitySlice } from "./sliceHelper.js";
import {
  getLeadsApi,
  getLeadByIdApi,
  createLeadApi,
  updateLeadApi,
  deleteLeadApi,
  bulkDeleteLeadsApi,
  leadApi,
  useGetLeadsQuery,
  useLazyGetLeadsQuery,
  useGetLeadByIdQuery,
  useCreateLeadMutation,
  useUpdateLeadMutation,
  useDeleteLeadMutation,
  useBulkDeleteLeadsMutation,
} from "../api/endpoints/leadApi.js";

export {
  leadApi,
  useGetLeadsQuery,
  useLazyGetLeadsQuery,
  useGetLeadByIdQuery,
  useCreateLeadMutation,
  useUpdateLeadMutation,
  useDeleteLeadMutation,
  useBulkDeleteLeadsMutation,
};

export const normalizeLead = (l) => {
  if (!l || typeof l !== "object") return l;
  const id = l.id || (l._id?.$oid ? l._id.$oid : l._id) || "";
  const products = Array.isArray(l.products) ? l.products : [];
  const quantity = l.quantity ?? products.reduce((sum, p) => sum + (Number(p?.quantity) || 1), 0);
  const createdby = l.createdby || l.createdBy || null;
  return {
    ...l,
    _id: l._id?.$oid ? l._id.$oid : l._id || id,
    id: String(id),
    products,
    quantity,
    severity: l.severity || "low",
    createdby,
    createdBy: createdby,
    vendorBy: l.vendorBy || l.VendorBy || null,
    isActive: l.isActive !== undefined ? Boolean(l.isActive) : true,
    isDeleted: Boolean(l.isDeleted),
    createdAt: l.createdAt?.$date || l.createdAt || new Date().toISOString(),
    updatedAt: l.updatedAt?.$date || l.updatedAt || new Date().toISOString(),
  };
};

const entity = createEntitySlice({
  name: "leads",
  itemKey: "leads",
  singular: "lead",
  plural: "leads",
  api: {
    getAll: getLeadsApi,
    getById: getLeadByIdApi,
    create: createLeadApi,
    update: updateLeadApi,
    delete: deleteLeadApi,
    bulkDelete: bulkDeleteLeadsApi,
  },
  normalizer: normalizeLead,
});

export const {
  fetchLeads,
  fetchLeadById,
  createLead,
  updateLead,
  deleteLead,
  bulkDeleteLeads,
} = entity.thunks;

export const {
  clearLeadError,
  setCurrentLead,
  setLeadsDirectly,
} = entity.actions;

export const {
  selectLeads,
  selectLeadsLoading,
  selectLeadsError,
  selectLeadsTotal,
  selectLeadsPage,
  selectLeadsLimit,
  selectLeadsTotalPages,
  selectLeadsPagination,
  selectCurrentLead,
} = entity.selectors;

export const leadSlice = entity.slice;
export const useLeads = entity.useHook;
export default entity.reducer;
