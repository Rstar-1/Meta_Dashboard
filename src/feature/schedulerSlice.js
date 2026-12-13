import { createEntitySlice } from "./sliceHelper.js";
import {
  getSchedulesApi,
  getScheduleByIdApi,
  createScheduleApi,
  updateScheduleApi,
  deleteScheduleApi,
  bulkDeleteSchedulesApi,
  schedulerApi,
} from "../api/endpoints/schedulerApi.js";

export { schedulerApi };

export const normalizeSchedule = (s) => {
  if (!s || typeof s !== "object") return s;
  const id = s.id || (s._id?.$oid ? s._id.$oid : s._id) || "";
  const createdby = s.createdby || s.createdBy || null;
  const rawSched = s.scheduledAt?.$date || s.scheduledAt || "";
  const isActive = s.isActive !== undefined ? Boolean(s.isActive) : true;
  return {
    ...s,
    _id: s._id?.$oid ? s._id.$oid : s._id || id,
    id: String(id),
    title: s.title || "",
    role: s.role || "Vendor",
    category: s.category || "Products",
    priority: s.priority || "medium",
    scheduledAt: rawSched,
    publishStatus: s.publishStatus || (!isActive ? "Paused" : "Scheduled"),
    publishedAt: s.publishedAt?.$date || s.publishedAt || "",
    payload: s.payload && typeof s.payload === "object" ? s.payload : {},
    createdby,
    createdBy: createdby,
    vendorBy: s.vendorBy || s.VendorBy || s.payload?.vendorBy || s.payload?.VendorBy || null,
    isActive,
    isDeleted: Boolean(s.isDeleted),
    createdAt: s.createdAt?.$date || s.createdAt || new Date().toISOString(),
    updatedAt: s.updatedAt?.$date || s.updatedAt || new Date().toISOString(),
  };
};

const entity = createEntitySlice({
  name: "schedules",
  itemKey: "schedules",
  singular: "schedule",
  plural: "schedules",
  api: {
    getAll: getSchedulesApi,
    getById: getScheduleByIdApi,
    create: createScheduleApi,
    update: updateScheduleApi,
    delete: deleteScheduleApi,
    bulkDelete: bulkDeleteSchedulesApi,
  },
  normalizer: normalizeSchedule,
});

export const {
  fetchSchedules,
  fetchScheduleById,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  bulkDeleteSchedules,
} = entity.thunks;

export const scheduleSlice = entity.slice;
export const useSchedules = entity.useHook;
export default entity.reducer;
