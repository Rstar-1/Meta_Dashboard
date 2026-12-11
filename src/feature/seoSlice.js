import { createEntitySlice } from "./sliceHelper.js";
import {
  getSeosApi,
  getSeoByIdApi,
  createSeoApi,
  updateSeoApi,
  deleteSeoApi,
  bulkDeleteSeosApi,
  seoApi,
  useGetSeosQuery,
  useLazyGetSeosQuery,
  useGetSeoByIdQuery,
  useCreateSeoMutation,
  useUpdateSeoMutation,
  useDeleteSeoMutation,
  useBulkDeleteSeosMutation,
} from "../api/endpoints/seoApi.js";

export {
  seoApi,
  useGetSeosQuery,
  useLazyGetSeosQuery,
  useGetSeoByIdQuery,
  useCreateSeoMutation,
  useUpdateSeoMutation,
  useDeleteSeoMutation,
  useBulkDeleteSeosMutation,
};

export const normalizeSeo = (s) => {
  if (!s || typeof s !== "object") return s;
  const id = s.id || (s._id?.$oid ? s._id.$oid : s._id) || "";
  const createdby = s.createdby || s.createdBy || null;
  const crumbs = Array.isArray(s.breadcrumbs)
    ? s.breadcrumbs.map((b) => (typeof b === "string" ? b : b?.label || b?.name || "")).filter(Boolean).join(" > ")
    : s.breadcrumbsText || "";
  return {
    ...s,
    _id: s._id?.$oid ? s._id.$oid : s._id || id,
    id: String(id),
    pageName: s.pageName || s.page || s.name || "",
    targetKeyword: s.targetKeyword || s.keywords || "-",
    breadcrumbsText: crumbs || "-",
    seoScore: s.seoScore ?? 0,
    status: s.noindex === true || s.noindex === "true" ? "Inactive" : s.status || "Active",
    canonical: s.canonical || s.path || "-",
    lastCrawled: s.lastCrawled || s.updatedAt,
    createdby,
    createdBy: createdby,
    vendorBy: s.vendorBy || s.VendorBy || null,
    isActive: s.isActive !== undefined ? Boolean(s.isActive) : true,
    isDeleted: Boolean(s.isDeleted),
    createdAt: s.createdAt?.$date || s.createdAt || new Date().toISOString(),
    updatedAt: s.updatedAt?.$date || s.updatedAt || new Date().toISOString(),
  };
};

const entity = createEntitySlice({
  name: "seos",
  itemKey: "seos",
  singular: "seo",
  plural: "seos",
  api: {
    getAll: getSeosApi,
    getById: getSeoByIdApi,
    create: createSeoApi,
    update: updateSeoApi,
    delete: deleteSeoApi,
    bulkDelete: bulkDeleteSeosApi,
  },
  normalizer: normalizeSeo,
});

export const {
  fetchSeos,
  fetchSeoById,
  createSeo,
  updateSeo,
  deleteSeo,
  bulkDeleteSeos,
} = entity.thunks;

export const {
  clearSeoError,
  setCurrentSeo,
  setSeosDirectly,
} = entity.actions;

export const {
  selectSeos,
  selectSeosLoading,
  selectSeosError,
  selectSeosTotal,
  selectSeosPage,
  selectSeosLimit,
  selectSeosTotalPages,
  selectSeosPagination,
  selectCurrentSeo,
} = entity.selectors;

export const seoSlice = entity.slice;
export const useSeos = entity.useHook;
export default entity.reducer;
