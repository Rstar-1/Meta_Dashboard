import { apiSlice } from "../apiSlice.js";
import axiosInstance from "../server/axiosInstance.js";
import { handleRequest } from "../server/apiHandler.js";

const buildSocialHeaders = ({ projectId, youtubeToken, facebookToken, instagramToken } = {}) => {
  const headers = {};
  if (projectId) headers["x-project-id"] = String(projectId).trim();
  if (youtubeToken) headers["x-youtube-token"] = String(youtubeToken).trim();
  if (facebookToken) headers["x-facebook-token"] = String(facebookToken).trim();
  if (instagramToken) headers["x-instagram-token"] = String(instagramToken).trim();
  return Object.keys(headers).length ? headers : undefined;
};

/**
 * RTK Query Endpoints for Social Media Studio (YouTube, Facebook, Instagram)
 */
export const socialApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getSocialOverview: builder.query({
      query: ({ projectId, youtubeToken, facebookToken, instagramToken, ...params } = {}) => ({
        url: "/api/social/overview",
        method: "GET",
        params,
        headers: buildSocialHeaders({ projectId, youtubeToken, facebookToken, instagramToken }),
      }),
      providesTags: [{ type: "Social", id: "OVERVIEW" }],
    }),
    getSocialFeed: builder.query({
      query: ({ platform = "all", projectId, youtubeToken, facebookToken, instagramToken } = {}) => ({
        url: "/api/social/feed",
        method: "GET",
        params: { platform },
        headers: buildSocialHeaders({ projectId, youtubeToken, facebookToken, instagramToken }),
      }),
      providesTags: [{ type: "Social", id: "FEED" }],
    }),
    getSocialAnalytics: builder.query({
      query: ({ platform = "all", startDate, endDate, projectId, youtubeToken, facebookToken, instagramToken } = {}) => ({
        url: "/api/social/analytics",
        method: "GET",
        params: { platform, ...(startDate ? { startDate } : {}), ...(endDate ? { endDate } : {}) },
        headers: buildSocialHeaders({ projectId, youtubeToken, facebookToken, instagramToken }),
      }),
      providesTags: [{ type: "Social", id: "ANALYTICS" }],
    }),
    getSocialPosts: builder.query({
      query: ({ projectId, ...params } = {}) => ({
        url: "/api/social/posts",
        method: "GET",
        params,
        headers: buildSocialHeaders({ projectId }),
      }),
      providesTags: [{ type: "Social", id: "POSTS" }],
    }),
    getSocialOAuthUrl: builder.query({
      query: ({ platform, projectId, handle, clientProfile, redirectUri } = {}) => ({
        url: `/api/social/${encodeURIComponent(platform)}/oauth/url`,
        method: "GET",
        params: {
          ...(handle ? { handle } : {}),
          ...(clientProfile ? { clientProfile } : {}),
          ...(redirectUri ? { redirectUri } : {}),
        },
        headers: buildSocialHeaders({ projectId }),
      }),
    }),
    getSocialConnections: builder.query({
      query: ({ platform, projectId } = {}) => ({
        url: "/api/social/connections",
        method: "GET",
        params: platform && platform !== "all" ? { platform } : undefined,
        headers: buildSocialHeaders({ projectId }),
      }),
      providesTags: [{ type: "Social", id: "CONNECTIONS" }],
    }),
    connectSocialOAuthCallback: builder.mutation({
      query: ({ platform, projectId, ...data }) => ({
        url: `/api/social/${encodeURIComponent(platform)}/oauth/callback`,
        method: "POST",
        data,
        headers: buildSocialHeaders({ projectId }),
      }),
      invalidatesTags: [
        { type: "Social", id: "OVERVIEW" },
        { type: "Social", id: "CONNECTIONS" },
      ],
    }),
    disconnectSocialConnection: builder.mutation({
      query: ({ id, projectId }) => ({
        url: `/api/social/connections/${encodeURIComponent(id)}`,
        method: "DELETE",
        headers: buildSocialHeaders({ projectId }),
      }),
      invalidatesTags: [
        { type: "Social", id: "OVERVIEW" },
        { type: "Social", id: "CONNECTIONS" },
      ],
    }),
    generateSocialAiContent: builder.mutation({
      query: ({ projectId, ...data }) => ({
        url: "/api/social/ai/generate",
        method: "POST",
        data,
        headers: buildSocialHeaders({ projectId }),
      }),
    }),
    saveSocialCredentials: builder.mutation({
      query: ({ projectId, ...data }) => ({
        url: "/api/social/credentials",
        method: "POST",
        data,
        headers: buildSocialHeaders({ projectId }),
      }),
      invalidatesTags: [
        { type: "Social", id: "OVERVIEW" },
        { type: "Social", id: "CONNECTIONS" },
        { type: "Social", id: "FEED" },
        { type: "Social", id: "ANALYTICS" },
      ],
    }),
    createSocialPost: builder.mutation({
      query: (arg = {}) => {
        if (typeof FormData !== "undefined" && arg instanceof FormData) {
          return { url: "/api/social/posts", method: "POST", data: arg };
        }
        const { projectId, youtubeToken, facebookToken, instagramToken, formData, ...data } = arg;
        const payload = typeof FormData !== "undefined" && formData instanceof FormData ? formData : data;
        return {
          url: "/api/social/posts",
          method: "POST",
          data: payload,
          headers: buildSocialHeaders({ projectId, youtubeToken, facebookToken, instagramToken }),
        };
      },
      invalidatesTags: [
        { type: "Social", id: "OVERVIEW" },
        { type: "Social", id: "POSTS" },
        { type: "Social", id: "FEED" },
      ],
    }),
    updateSocialPost: builder.mutation({
      query: ({ id, projectId, youtubeToken, facebookToken, instagramToken, formData, ...data }) => ({
        url: `/api/social/posts/${encodeURIComponent(id)}`,
        method: "PUT",
        data: typeof FormData !== "undefined" && formData instanceof FormData ? formData : data,
        headers: buildSocialHeaders({ projectId, youtubeToken, facebookToken, instagramToken }),
      }),
      invalidatesTags: [
        { type: "Social", id: "OVERVIEW" },
        { type: "Social", id: "POSTS" },
      ],
    }),
    approveSocialPost: builder.mutation({
      query: ({ id, projectId, youtubeToken, facebookToken, instagramToken, ...data }) => ({
        url: `/api/social/posts/${encodeURIComponent(id)}/approve`,
        method: "POST",
        data,
        headers: buildSocialHeaders({ projectId, youtubeToken, facebookToken, instagramToken }),
      }),
      invalidatesTags: [
        { type: "Social", id: "OVERVIEW" },
        { type: "Social", id: "POSTS" },
        { type: "Social", id: "FEED" },
      ],
    }),
    publishSocialPost: builder.mutation({
      query: ({ id, projectId, youtubeToken, facebookToken, instagramToken }) => ({
        url: `/api/social/posts/${encodeURIComponent(id)}/publish`,
        method: "POST",
        headers: buildSocialHeaders({ projectId, youtubeToken, facebookToken, instagramToken }),
      }),
      invalidatesTags: [
        { type: "Social", id: "OVERVIEW" },
        { type: "Social", id: "POSTS" },
        { type: "Social", id: "FEED" },
        { type: "Social", id: "ANALYTICS" },
      ],
    }),
    deleteSocialPost: builder.mutation({
      query: (id) => ({
        url: `/api/social/posts/${encodeURIComponent(id)}`,
        method: "DELETE",
      }),
      invalidatesTags: [
        { type: "Social", id: "OVERVIEW" },
        { type: "Social", id: "POSTS" },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetSocialOverviewQuery,
  useGetSocialFeedQuery,
  useGetSocialAnalyticsQuery,
  useGetSocialPostsQuery,
  useLazyGetSocialOAuthUrlQuery,
  useGetSocialConnectionsQuery,
  useConnectSocialOAuthCallbackMutation,
  useDisconnectSocialConnectionMutation,
  useSaveSocialCredentialsMutation,
  useGenerateSocialAiContentMutation,
  useCreateSocialPostMutation,
  useUpdateSocialPostMutation,
  useApproveSocialPostMutation,
  usePublishSocialPostMutation,
  useDeleteSocialPostMutation,
} = socialApi;

export const getSocialOverviewApi = (opts = {}) =>
  handleRequest(() =>
    axiosInstance.get("/api/social/overview", { headers: buildSocialHeaders(opts) }),
  );
export const createSocialPostApi = (data, opts = {}) =>
  handleRequest(() =>
    axiosInstance.post("/api/social/posts", data, { headers: buildSocialHeaders(opts) }),
  );

export default {
  getOverview: getSocialOverviewApi,
  createPost: createSocialPostApi,
  socialApi,
};
