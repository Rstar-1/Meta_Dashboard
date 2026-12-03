import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

/**
 * Base RTK Query API Slice
 * Configured with automatic authorization header injection and tag types for cache invalidation.
 */
const getBaseUrl = () => {
  return import.meta.env?.VITE_API_URL || "http://13.236.165.16:5000";
};

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: getBaseUrl(),
    prepareHeaders: (headers) => {
      try {
        const token = localStorage.getItem("token");
        if (token && token !== "null" && token !== "undefined") {
          headers.set("Authorization", `Bearer ${token}`);
        }
      } catch {
        // Safe localStorage access fallback
      }
      return headers;
    },
  }),
  tagTypes: [
    "Lead",
    "Product",
    "ProductCategory",
    "Blog",
    "BlogCategory",
    "User",
    "Role",
    "SEO",
    "Domain",
    "Campaign",
    "Auth",
  ],
  endpoints: () => ({}),
});

export default apiSlice;
