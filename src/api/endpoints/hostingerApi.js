import { apiSlice } from "../apiSlice.js";
import axiosInstance from "../server/axiosInstance.js";
import { handleRequest } from "../server/apiHandler.js";

/**
 * RTK Query Endpoints for Hostinger Cloud & Hosting Management
 */
export const hostingerApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getHostingerOverview: builder.query({
      query: (params = {}) => ({ url: "/api/hostinger/overview", method: "GET", params }),
      providesTags: [{ type: "Hostinger", id: "OVERVIEW" }],
    }),
    getHostingerDomains: builder.query({
      query: () => ({ url: "/api/hostinger/domains", method: "GET" }),
      providesTags: [{ type: "Hostinger", id: "DOMAINS" }],
    }),
    getHostingerDnsZone: builder.query({
      query: (domain) => ({
        url: `/api/hostinger/domains/${encodeURIComponent(domain)}/dns`,
        method: "GET",
      }),
    }),
    getHostingerWebsites: builder.query({
      query: (params = {}) => ({ url: "/api/hostinger/websites", method: "GET", params }),
      providesTags: [{ type: "Hostinger", id: "WEBSITES" }],
    }),
    getHostingerWebsiteAnalytics: builder.query({
      query: ({ domain, range = "7d" }) => ({
        url: `/api/hostinger/websites/${encodeURIComponent(domain)}/analytics`,
        method: "GET",
        params: { range },
      }),
      providesTags: (_res, _err, { domain }) => [{ type: "Hostinger", id: `ANALYTICS_${domain}` }],
    }),
    getHostingerSubscriptions: builder.query({
      query: () => ({ url: "/api/hostinger/subscriptions", method: "GET" }),
      providesTags: [{ type: "Hostinger", id: "SUBSCRIPTIONS" }],
    }),
    getHostingerVpsList: builder.query({
      query: () => ({ url: "/api/hostinger/vps", method: "GET" }),
      providesTags: [{ type: "Hostinger", id: "VPS" }],
    }),
    getHostingerVpsMetrics: builder.query({
      query: ({ id, ...params }) => ({
        url: `/api/hostinger/vps/${encodeURIComponent(id)}/metrics`,
        method: "GET",
        params,
      }),
    }),
    controlHostingerVps: builder.mutation({
      query: ({ id, action }) => ({
        url: `/api/hostinger/vps/${encodeURIComponent(id)}/${action}`,
        method: "POST",
      }),
      invalidatesTags: [
        { type: "Hostinger", id: "OVERVIEW" },
        { type: "Hostinger", id: "VPS" },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetHostingerOverviewQuery,
  useLazyGetHostingerOverviewQuery,
  useGetHostingerDomainsQuery,
  useLazyGetHostingerDnsZoneQuery,
  useGetHostingerWebsitesQuery,
  useGetHostingerWebsiteAnalyticsQuery,
  useLazyGetHostingerWebsiteAnalyticsQuery,
  useGetHostingerSubscriptionsQuery,
  useGetHostingerVpsListQuery,
  useLazyGetHostingerVpsMetricsQuery,
  useControlHostingerVpsMutation,
} = hostingerApi;

// Classic Axios API helpers
export const getHostingerOverviewApi = () =>
  handleRequest(() => axiosInstance.get("/api/hostinger/overview"));
export const getHostingerDomainsApi = () =>
  handleRequest(() => axiosInstance.get("/api/hostinger/domains"));
export const getHostingerDnsZoneApi = (domain) =>
  handleRequest(() => axiosInstance.get(`/api/hostinger/domains/${encodeURIComponent(domain)}/dns`));
export const getHostingerWebsitesApi = (params = {}) =>
  handleRequest(() => axiosInstance.get("/api/hostinger/websites", { params }));
export const getHostingerWebsiteAnalyticsApi = (domain, params = {}) =>
  handleRequest(() =>
    axiosInstance.get(`/api/hostinger/websites/${encodeURIComponent(domain)}/analytics`, { params })
  );
export const getHostingerSubscriptionsApi = () =>
  handleRequest(() => axiosInstance.get("/api/hostinger/subscriptions"));
export const getHostingerVpsListApi = () =>
  handleRequest(() => axiosInstance.get("/api/hostinger/vps"));
export const getHostingerVpsMetricsApi = (id, params = {}) =>
  handleRequest(() =>
    axiosInstance.get(`/api/hostinger/vps/${encodeURIComponent(id)}/metrics`, { params })
  );
export const controlHostingerVpsApi = (id, action) =>
  handleRequest(() =>
    axiosInstance.post(`/api/hostinger/vps/${encodeURIComponent(id)}/${action}`)
  );

export default {
  getOverview: getHostingerOverviewApi,
  getDomains: getHostingerDomainsApi,
  getDnsZone: getHostingerDnsZoneApi,
  getWebsites: getHostingerWebsitesApi,
  getWebsiteAnalytics: getHostingerWebsiteAnalyticsApi,
  getSubscriptions: getHostingerSubscriptionsApi,
  getVpsList: getHostingerVpsListApi,
  getVpsMetrics: getHostingerVpsMetricsApi,
  controlVps: controlHostingerVpsApi,
  hostingerApi,
};
