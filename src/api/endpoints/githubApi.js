import { apiSlice } from "../apiSlice.js";
import axiosInstance from "../server/axiosInstance.js";
import { handleRequest } from "../server/apiHandler.js";

const buildGithubHeaders = (token, projectId) => {
  const headers = {};
  const cleanToken = String(token || "").replace(/^GITHUB_TOKEN=/i, "").trim();
  const cleanProject = String(projectId || "").trim();
  if (cleanToken) headers["x-github-token"] = cleanToken;
  if (cleanProject) headers["x-project-id"] = cleanProject;
  return Object.keys(headers).length ? headers : undefined;
};

/**
 * RTK Query Endpoints for GitHub Repositories & DevOps Dashboard
 */
export const githubApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getGithubOverview: builder.query({
      query: ({ token, projectId, ...params } = {}) => ({
        url: "/api/github/overview",
        method: "GET",
        params,
        headers: buildGithubHeaders(token, projectId),
      }),
      providesTags: [{ type: "Github", id: "OVERVIEW" }],
    }),
    getGithubRepos: builder.query({
      query: ({ token, projectId, ...params } = {}) => ({
        url: "/api/github/repos",
        method: "GET",
        params,
        headers: buildGithubHeaders(token, projectId),
      }),
      providesTags: [{ type: "Github", id: "REPOS" }],
    }),
    getGithubPulls: builder.query({
      query: ({ token, projectId, ...params } = {}) => ({
        url: "/api/github/pulls",
        method: "GET",
        params,
        headers: buildGithubHeaders(token, projectId),
      }),
      providesTags: [{ type: "Github", id: "PULLS" }],
    }),
    getGithubIssues: builder.query({
      query: ({ token, projectId, ...params } = {}) => ({
        url: "/api/github/issues",
        method: "GET",
        params,
        headers: buildGithubHeaders(token, projectId),
      }),
      providesTags: [{ type: "Github", id: "ISSUES" }],
    }),
    getGithubWorkflows: builder.query({
      query: ({ token, projectId, ...params } = {}) => ({
        url: "/api/github/workflows",
        method: "GET",
        params,
        headers: buildGithubHeaders(token, projectId),
      }),
      providesTags: [{ type: "Github", id: "WORKFLOWS" }],
    }),
    getGithubRepoDetails: builder.query({
      query: ({ owner, repo, token, projectId } = {}) => ({
        url: `/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
        method: "GET",
        headers: buildGithubHeaders(token, projectId),
      }),
      providesTags: (_res, _err, { owner, repo }) => [{ type: "Github", id: `REPO_${owner}_${repo}` }],
    }),
    getGithubRepoCommits: builder.query({
      query: ({ owner, repo, token, projectId, ...params } = {}) => ({
        url: `/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits`,
        method: "GET",
        params,
        headers: buildGithubHeaders(token, projectId),
      }),
    }),
    getGithubRepoWorkflows: builder.query({
      query: ({ owner, repo, token, projectId, ...params } = {}) => ({
        url: `/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/workflows`,
        method: "GET",
        params,
        headers: buildGithubHeaders(token, projectId),
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetGithubOverviewQuery,
  useLazyGetGithubOverviewQuery,
  useGetGithubReposQuery,
  useGetGithubPullsQuery,
  useGetGithubIssuesQuery,
  useGetGithubWorkflowsQuery,
  useGetGithubRepoDetailsQuery,
  useLazyGetGithubRepoCommitsQuery,
  useLazyGetGithubRepoWorkflowsQuery,
} = githubApi;

// Classic Axios API helpers
export const getGithubOverviewApi = (params = {}, token, projectId) =>
  handleRequest(() =>
    axiosInstance.get("/api/github/overview", { params, headers: buildGithubHeaders(token, projectId) })
  );
export const getGithubReposApi = (params = {}, token, projectId) =>
  handleRequest(() =>
    axiosInstance.get("/api/github/repos", { params, headers: buildGithubHeaders(token, projectId) })
  );
export const getGithubRepoDetailsApi = (owner, repo, token, projectId) =>
  handleRequest(() =>
    axiosInstance.get(`/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
      headers: buildGithubHeaders(token, projectId),
    })
  );

export default {
  getOverview: getGithubOverviewApi,
  getRepos: getGithubReposApi,
  getRepoDetails: getGithubRepoDetailsApi,
  githubApi,
};
