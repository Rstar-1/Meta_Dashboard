import { apiSlice } from "../apiSlice.js";

export const notificationApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query({
      query: ({ limit = 5, unreadOnly } = {}) => ({
        url: "/api/notifications",
        method: "GET",
        params: { limit, ...(unreadOnly !== undefined ? { unreadOnly } : {}) },
      }),
      providesTags: [{ type: "Notification", id: "LIST" }],
    }),
    markNotificationRead: builder.mutation({
      query: (id) => ({ url: `/api/notifications/${id}/read`, method: "PATCH" }),
      invalidatesTags: [{ type: "Notification", id: "LIST" }],
    }),
    markAllNotificationsRead: builder.mutation({
      query: () => ({ url: "/api/notifications/mark-all-read", method: "PATCH" }),
      invalidatesTags: [{ type: "Notification", id: "LIST" }],
    }),
    clearAllNotifications: builder.mutation({
      query: () => ({ url: "/api/notifications/clear-all", method: "PATCH" }),
      invalidatesTags: [{ type: "Notification", id: "LIST" }],
    }),
    respondNotificationAction: builder.mutation({
      query: ({ id, action }) => ({
        url: `/api/notifications/${id}/action`,
        method: "PATCH",
        data: { action },
      }),
      invalidatesTags: [
        { type: "Notification", id: "LIST" },
        "Product",
        "ProductCategory",
        "Blog",
        "BlogCategory",
        "SEO",
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useClearAllNotificationsMutation,
  useRespondNotificationActionMutation,
} = notificationApi;

export default notificationApi;
