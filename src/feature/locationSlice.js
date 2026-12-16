import { createEntitySlice } from "./sliceHelper.js";
import {
  getLocationsApi,
  getLocationByIdApi,
  createLocationApi,
  updateLocationApi,
  deleteLocationApi,
  bulkDeleteLocationsApi,
  locationApi,
  useGetLocationsQuery,
  useLazyGetLocationsQuery,
  useGetLocationByIdQuery,
  useCreateLocationMutation,
  useUpdateLocationMutation,
  useDeleteLocationMutation,
  useBulkDeleteLocationsMutation,
} from "../api/endpoints/locationApi.js";

export {
  locationApi,
  useGetLocationsQuery,
  useLazyGetLocationsQuery,
  useGetLocationByIdQuery,
  useCreateLocationMutation,
  useUpdateLocationMutation,
  useDeleteLocationMutation,
  useBulkDeleteLocationsMutation,
};

export const normalizeLocation = (loc) => {
  if (!loc || typeof loc !== "object") return loc;
  const id = loc.id || (loc._id?.$oid ? loc._id.$oid : loc._id) || "";
  const createdby = loc.createdby || loc.createdBy || null;
  return {
    ...loc,
    _id: loc._id?.$oid ? loc._id.$oid : loc._id || id,
    id: String(id),
    title: loc.title || loc.name || "",
    city: loc.city || "Paris",
    address: loc.address || "",
    pinLabel: loc.pinLabel || loc.city || "Pin",
    lat: Number(loc.lat ?? 48.8584),
    lng: Number(loc.lng ?? 2.2945),
    rating: Number(loc.rating ?? 4.5),
    mapType: loc.mapType === "pill" ? "pill" : "landmark",
    image: loc.image || "",
    role: loc.role || "",
    createdby,
    createdBy: createdby,
    vendorBy: loc.vendorBy || loc.VendorBy || null,
    hrBy: loc.hrBy || loc.HrBy || null,
    managerBy: loc.managerBy || loc.ManagerBy || null,
    accountantBy: loc.accountantBy || loc.AccountantBy || null,
    isActive: loc.isActive !== undefined ? Boolean(loc.isActive) : true,
    isDeleted: Boolean(loc.isDeleted),
    createdAt: loc.createdAt?.$date || loc.createdAt || new Date().toISOString(),
    updatedAt: loc.updatedAt?.$date || loc.updatedAt || new Date().toISOString(),
  };
};

const entity = createEntitySlice({
  name: "locations",
  itemKey: "locations",
  singular: "location",
  plural: "locations",
  api: {
    getAll: getLocationsApi,
    getById: getLocationByIdApi,
    create: createLocationApi,
    update: updateLocationApi,
    delete: deleteLocationApi,
    bulkDelete: bulkDeleteLocationsApi,
  },
  normalizer: normalizeLocation,
});

export const {
  fetchLocations,
  fetchLocationById,
  createLocation,
  updateLocation,
  deleteLocation,
  bulkDeleteLocations,
} = entity.thunks;

export const {
  clearLocationError,
  setCurrentLocation,
  setLocationsDirectly,
} = entity.actions;

export const {
  selectLocations,
  selectLocationsLoading,
  selectLocationsError,
  selectLocationsTotal,
  selectLocationsPage,
  selectLocationsLimit,
  selectLocationsTotalPages,
  selectLocationsPagination,
  selectCurrentLocation,
} = entity.selectors;

export const locationSlice = entity.slice;
export const useLocations = entity.useHook;
export default entity.reducer;
