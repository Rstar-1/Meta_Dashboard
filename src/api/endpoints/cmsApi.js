import axiosInstance from "../server/axiosInstance.js";
import { apiSlice, createCrudEndpoints, createCrudApi } from "../apiSlice.js";

export const cmsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    ...createCrudEndpoints(builder, {
      tag: "CmsPage",
      url: "/api/cms",
      singular: "cmsPage",
      plural: "cmsPages",
    }),
  }),
  overrideExisting: false,
});

export const { useGetCmsPagesQuery } = cmsApi;

const crud = createCrudApi("/api/cms");
export const getCmsPagesApi = crud.getAll;
export const getCmsPageByIdApi = crud.getById;
export const createCmsPageApi = crud.create;
export const updateCmsPageApi = crud.update;
export const deleteCmsPageApi = crud.delete;
export const bulkDeleteCmsPagesApi = crud.bulkDelete;

export const uploadCmsImageApi = (file) => {
  const fd = new FormData();
  fd.append("image", file);
  return axiosInstance
    .post("/api/cms/upload", fd, { headers: { "Content-Type": "multipart/form-data" } })
    .then((r) => r.data?.data?.url || r.data?.url || "");
};

export default cmsApi;
