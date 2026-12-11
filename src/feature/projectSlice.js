import { createEntitySlice } from "./sliceHelper.js";
import {
  getProjectsApi,
  getProjectByIdApi,
  createProjectApi,
  updateProjectApi,
  deleteProjectApi,
  bulkDeleteProjectsApi,
  projectApi,
  useGetProjectsQuery,
  useLazyGetProjectsQuery,
  useGetProjectByIdQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
  useBulkDeleteProjectsMutation,
} from "../api/endpoints/projectApi.js";

export {
  projectApi,
  useGetProjectsQuery,
  useLazyGetProjectsQuery,
  useGetProjectByIdQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
  useBulkDeleteProjectsMutation,
};

export const normalizeProject = (p) => {
  if (!p || typeof p !== "object") return p;
  const id = p.id || (p._id?.$oid ? p._id.$oid : p._id) || "";
  const specs = Array.isArray(p.specifications)
    ? p.specifications.map((s) => ({
        _id: s?._id?.$oid ? s._id.$oid : s?._id,
        name: String(s?.name || "").trim(),
        token: String(s?.token ?? s?.value ?? "").trim(),
      }))
    : [];

  return {
    ...p,
    _id: p._id?.$oid ? p._id.$oid : p._id || id,
    id: String(id),
    title: p.title || "",
    description: p.description || "",
    type: String(p.type || "pending").toLowerCase().trim(),
    specifications: specs,
    isActive: p.isActive !== undefined ? Boolean(p.isActive) : true,
    isDeleted: Boolean(p.isDeleted),
    createdAt: p.createdAt?.$date || p.createdAt || new Date().toISOString(),
    updatedAt: p.updatedAt?.$date || p.updatedAt || new Date().toISOString(),
  };
};

const entity = createEntitySlice({
  name: "projects",
  itemKey: "projects",
  singular: "project",
  plural: "projects",
  api: {
    getAll: getProjectsApi,
    getById: getProjectByIdApi,
    create: createProjectApi,
    update: updateProjectApi,
    delete: deleteProjectApi,
    bulkDelete: bulkDeleteProjectsApi,
  },
  normalizer: normalizeProject,
});

export const {
  fetchProjects,
  fetchProjectById,
  createProject,
  updateProject,
  deleteProject,
  bulkDeleteProjects,
} = entity.thunks;

export const {
  clearProjectError,
  setCurrentProject,
  setProjectsDirectly,
} = entity.actions;

export const {
  selectProjects,
  selectProjectsLoading,
  selectProjectsError,
  selectProjectsTotal,
  selectProjectsPage,
  selectProjectsLimit,
  selectProjectsTotalPages,
  selectProjectsPagination,
  selectCurrentProject,
} = entity.selectors;

export const projectSlice = entity.slice;
export const useProjects = entity.useHook;
export default entity.reducer;
