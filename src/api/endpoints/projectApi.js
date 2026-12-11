import {
  apiSlice,
  createCrudEndpoints,
  createCrudApi,
} from "../apiSlice.js";

/**
 * ⚡ RTK Query Endpoints for Projects
 */
export const projectApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    ...createCrudEndpoints(builder, {
      tag: "Project",
      url: "/api/projects",
      singular: "project",
      plural: "projects",
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetProjectsQuery,
  useLazyGetProjectsQuery,
  useGetProjectByIdQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
  useBulkDeleteProjectsMutation,
} = projectApi;

// Classic Axios API
const crud = createCrudApi("/api/projects");
export const getProjectsApi = crud.getAll;
export const getProjectByIdApi = crud.getById;
export const createProjectApi = crud.create;
export const updateProjectApi = crud.update;
export const deleteProjectApi = crud.delete;
export const bulkDeleteProjectsApi = crud.bulkDelete;

export default {
  getProjects: getProjectsApi,
  getProjectById: getProjectByIdApi,
  createProject: createProjectApi,
  updateProject: updateProjectApi,
  deleteProject: deleteProjectApi,
  bulkDeleteProjects: bulkDeleteProjectsApi,
  projectApi,
};
