import { apiSlice } from "../apiSlice.js";
import axiosInstance from "../server/axiosInstance.js";
import { handleRequest } from "../server/apiHandler.js";

const buildHostingerHeaders = (token, projectId) => {
  const headers = {};
  const cleanToken = String(token || "").replace(/^HOSTINGER_TOKEN=/i, "").trim();
  const cleanProject = String(projectId || "").trim();
  if (cleanToken) headers["x-hostinger-token"] = cleanToken;
  if (cleanProject) headers["x-project-id"] = cleanProject;
  return Object.keys(headers).length ? headers : undefined;
};

/**
 * RTK Query Endpoints for Hostinger Cloud & Hosting Management
 */
export const hostingerApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getHostingerOverview: builder.query({
      query: ({ token, projectId, ...params } = {}) => ({
        url: "/api/hostinger/overview",
        method: "GET",
        params,
        headers: buildHostingerHeaders(token, projectId),
      }),
      providesTags: [{ type: "Hostinger", id: "OVERVIEW" }],
    }),
    getHostingerDomains: builder.query({
      query: ({ token, projectId } = {}) => ({
        url: "/api/hostinger/domains",
        method: "GET",
        headers: buildHostingerHeaders(token, projectId),
      }),
      providesTags: [{ type: "Hostinger", id: "DOMAINS" }],
    }),
    getHostingerDnsZone: builder.query({
      query: (arg) => {
        const domain = typeof arg === "string" ? arg : arg?.domain;
        const token = typeof arg === "object" ? arg?.token : undefined;
        const projectId = typeof arg === "object" ? arg?.projectId : undefined;
        return {
          url: `/api/hostinger/domains/${encodeURIComponent(domain)}/dns`,
          method: "GET",
          headers: buildHostingerHeaders(token, projectId),
        };
      },
    }),
    getHostingerWebsites: builder.query({
      query: ({ token, projectId, ...params } = {}) => ({
        url: "/api/hostinger/websites",
        method: "GET",
        params,
        headers: buildHostingerHeaders(token, projectId),
      }),
      providesTags: [{ type: "Hostinger", id: "WEBSITES" }],
    }),
    getHostingerWebsiteAnalytics: builder.query({
      query: ({ domain, range = "7d", token, projectId }) => ({
        url: `/api/hostinger/websites/${encodeURIComponent(domain)}/analytics`,
        method: "GET",
        params: { range },
        headers: buildHostingerHeaders(token, projectId),
      }),
      providesTags: (_res, _err, { domain }) => [{ type: "Hostinger", id: `ANALYTICS_${domain}` }],
    }),
    getHostingerSubscriptions: builder.query({
      query: ({ token, projectId } = {}) => ({
        url: "/api/hostinger/subscriptions",
        method: "GET",
        headers: buildHostingerHeaders(token, projectId),
      }),
      providesTags: [{ type: "Hostinger", id: "SUBSCRIPTIONS" }],
    }),
    getHostingerVpsList: builder.query({
      query: ({ token, projectId } = {}) => ({
        url: "/api/hostinger/vps",
        method: "GET",
        headers: buildHostingerHeaders(token, projectId),
      }),
      providesTags: [{ type: "Hostinger", id: "VPS" }],
    }),
    getHostingerVpsMetrics: builder.query({
      query: ({ id, token, projectId, ...params }) => ({
        url: `/api/hostinger/vps/${encodeURIComponent(id)}/metrics`,
        method: "GET",
        params,
        headers: buildHostingerHeaders(token, projectId),
      }),
    }),
    controlHostingerVps: builder.mutation({
      query: ({ id, action, token, projectId }) => ({
        url: `/api/hostinger/vps/${encodeURIComponent(id)}/${action}`,
        method: "POST",
        headers: buildHostingerHeaders(token, projectId),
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
export const getHostingerOverviewApi = (token, projectId) =>
  handleRequest(() =>
    axiosInstance.get("/api/hostinger/overview", { headers: buildHostingerHeaders(token, projectId) })
  );
export const getHostingerDomainsApi = (token, projectId) =>
  handleRequest(() =>
    axiosInstance.get("/api/hostinger/domains", { headers: buildHostingerHeaders(token, projectId) })
  );
export const getHostingerDnsZoneApi = (domain, token, projectId) =>
  handleRequest(() =>
    axiosInstance.get(`/api/hostinger/domains/${encodeURIComponent(domain)}/dns`, {
      headers: buildHostingerHeaders(token, projectId),
    })
  );
export const getHostingerWebsitesApi = (params = {}, token, projectId) =>
  handleRequest(() =>
    axiosInstance.get("/api/hostinger/websites", {
      params,
      headers: buildHostingerHeaders(token, projectId),
    })
  );
export const getHostingerWebsiteAnalyticsApi = (domain, params = {}, token, projectId) =>
  handleRequest(() =>
    axiosInstance.get(`/api/hostinger/websites/${encodeURIComponent(domain)}/analytics`, {
      params,
      headers: buildHostingerHeaders(token, projectId),
    })
  );
export const getHostingerSubscriptionsApi = (token, projectId) =>
  handleRequest(() =>
    axiosInstance.get("/api/hostinger/subscriptions", { headers: buildHostingerHeaders(token, projectId) })
  );
export const getHostingerVpsListApi = (token, projectId) =>
  handleRequest(() =>
    axiosInstance.get("/api/hostinger/vps", { headers: buildHostingerHeaders(token, projectId) })
  );
export const getHostingerVpsMetricsApi = (id, params = {}, token, projectId) =>
  handleRequest(() =>
    axiosInstance.get(`/api/hostinger/vps/${encodeURIComponent(id)}/metrics`, {
      params,
      headers: buildHostingerHeaders(token, projectId),
    })
  );
export const controlHostingerVpsApi = (id, action, token, projectId) =>
  handleRequest(() =>
    axiosInstance.post(`/api/hostinger/vps/${encodeURIComponent(id)}/${action}`, null, {
      headers: buildHostingerHeaders(token, projectId),
    })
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
