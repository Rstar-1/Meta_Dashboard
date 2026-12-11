import {
  apiSlice,
  createCrudEndpoints,
  createCrudApi,
} from "../apiSlice.js";

/**
 * RTK Query Endpoints for Locations
 */
export const locationApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    ...createCrudEndpoints(builder, {
      tag: "Location",
      url: "/api/locations",
      singular: "location",
      plural: "locations",
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetLocationsQuery,
  useLazyGetLocationsQuery,
  useGetLocationByIdQuery,
  useCreateLocationMutation,
  useUpdateLocationMutation,
  useDeleteLocationMutation,
  useBulkDeleteLocationsMutation,
} = locationApi;

const crud = createCrudApi("/api/locations");
export const getLocationsApi = crud.getAll;
export const getLocationByIdApi = crud.getById;
export const createLocationApi = crud.create;
export const updateLocationApi = crud.update;
export const deleteLocationApi = crud.delete;
export const bulkDeleteLocationsApi = crud.bulkDelete;

export default {
  getLocations: getLocationsApi,
  getLocationById: getLocationByIdApi,
  createLocation: createLocationApi,
  updateLocation: updateLocationApi,
  deleteLocation: deleteLocationApi,
  bulkDeleteLocations: bulkDeleteLocationsApi,
  locationApi,
};
