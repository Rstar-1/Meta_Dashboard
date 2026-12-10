import { apiSlice, createCrudEndpoints, createCrudApi } from "../apiSlice.js";

export const schedulerApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    ...createCrudEndpoints(builder, {
      tag: "Schedule",
      url: "/api/schedules",
      singular: "schedule",
      plural: "schedules",
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetSchedulesQuery,
  useCreateScheduleMutation,
  useUpdateScheduleMutation,
  useDeleteScheduleMutation,
  useBulkDeleteSchedulesMutation,
} = schedulerApi;

const crud = createCrudApi("/api/schedules");
export const getSchedulesApi = crud.getAll;
export const getScheduleByIdApi = crud.getById;
export const createScheduleApi = crud.create;
export const updateScheduleApi = crud.update;
export const deleteScheduleApi = crud.delete;
export const bulkDeleteSchedulesApi = crud.bulkDelete;

export default {
  getSchedules: getSchedulesApi,
  getScheduleById: getScheduleByIdApi,
  createSchedule: createScheduleApi,
  updateSchedule: updateScheduleApi,
  deleteSchedule: deleteScheduleApi,
  bulkDeleteSchedules: bulkDeleteSchedulesApi,
  schedulerApi,
};
