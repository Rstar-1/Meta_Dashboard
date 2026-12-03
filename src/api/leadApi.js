import axiosInstance from "./server/axiosInstance";
import { handleRequest } from "./server/apiHandler";
import { apiSlice } from "./apiSlice.js";

/**
 * Normalizes lead document to match the Mongoose leadSchema:
 * { id: 'LED-001', name, mobile, email, location, description, severity: 'high'|'medium'|'low', isActive, isDeleted, createdBy, createdAt, updatedAt }
 */
export const normalizeLead = (l) => {
  if (!l || typeof l !== "object") return l;
  const id = l.id || (l._id?.$oid ? l._id.$oid : l._id) || "";
  const name = l.name || "";

  // Created By population handling
  const createdByObj =
    typeof l.createdBy === "object" && l.createdBy !== null ? l.createdBy : {};
  const creatorId =
    createdByObj._id ||
    createdByObj.id ||
    (typeof l.createdBy === "string" ? l.createdBy : "");
  const creatorName =
    createdByObj.fullname ||
    createdByObj.name ||
    createdByObj.username ||
    (typeof l.createdby === "string" ? l.createdby : "") ||
    (typeof l.creatorName === "string" ? l.creatorName : "") ||
    "Sales Rep";

  const creatorMobile =
    createdByObj.mobile ||
    createdByObj.phone ||
    createdByObj.email ||
    "";
  const creatorAvatar = createdByObj.avatar || createdByObj.image || "";

  const createdbyData = {
    _id: creatorId,
    id: creatorId,
    fullname: creatorName,
    name: creatorName,
    mobile: creatorMobile || createdByObj.email || "—",
    phone: creatorMobile || createdByObj.email || "—",
    email: createdByObj.email || "",
    avatar: creatorAvatar,
    image: creatorAvatar,
    toString() {
      return creatorName;
    },
    valueOf() {
      return creatorName;
    },
  };

  // Severity enum: ['high', 'medium', 'low'] default: 'low'
  const rawSev = String(l.severity || "low").toLowerCase().trim();
  const severity = ["high", "medium", "low"].includes(rawSev) ? rawSev : "low";
  const severityLabel =
    severity === "high" ? "High" : severity === "medium" ? "Medium" : "Low";

  return {
    ...l,
    _id: l._id || id,
    id,
    name,
    mobile: l.mobile || "",
    phone: l.mobile || l.phone || "",
    email: l.email || "",
    location: l.location || "Direct",
    description: l.description || "",
    severity,
    severityLabel,
    isActive: l.isActive !== undefined ? Boolean(l.isActive) : true,
    isDeleted: Boolean(l.isDeleted),
    createdBy: createdbyData,
    createdby: createdbyData,
    createdAt: l.createdAt || new Date().toISOString(),
    updatedAt: l.updatedAt || new Date().toISOString(),
  };
};

/**
 * ⚡ RTK Query Endpoints for Leads
 * Enhanced with automated caching, polling, and tag-based invalidation
 */
export const leadApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getLeads: builder.query({
      query: (params = {}) => ({
        url: "/api/leads",
        method: "GET",
        params,
      }),
      transformResponse: (res) => {
        const payload = res?.data !== undefined ? res.data : res;
        let list = [];
        let total = 0;
        let page = 1;
        let limit = 10;
        let totalPages = 1;

        if (Array.isArray(payload)) {
          list = payload;
          total = payload.length;
        } else if (payload && typeof payload === "object") {
          list = Array.isArray(payload.leads)
            ? payload.leads
            : Array.isArray(payload.data)
            ? payload.data
            : [];
          total = Number(payload.total ?? payload.pagination?.total ?? list.length);
          page = Number(payload.page ?? payload.pagination?.page ?? 1);
          limit = Number(payload.limit ?? payload.pagination?.limit ?? 10);
          totalPages = Number(
            payload.totalPages ??
              payload.pagination?.totalPages ??
              (Math.ceil(total / limit) || 1)
          );
        }

        return {
          leads: list.map(normalizeLead),
          total,
          page,
          limit,
          totalPages,
          pagination: { total, page, limit, totalPages },
        };
      },
      providesTags: (result) =>
        result?.leads
          ? [
              ...result.leads.map(({ id, _id }) => ({ type: "Lead", id: id || _id })),
              { type: "Lead", id: "LIST" },
            ]
          : [{ type: "Lead", id: "LIST" }],
    }),

    getLeadById: builder.query({
      query: (id) => `/api/leads/${id}`,
      transformResponse: (res) => normalizeLead(res?.data !== undefined ? res.data : res),
      providesTags: (result, error, id) => [{ type: "Lead", id }],
    }),

    getLeadStatusCounts: builder.query({
      async queryFn(_arg, _queryApi, _extraOptions, fetchWithBQ) {
        try {
          const [allRes, activeRes, inactiveRes, highRes, medRes, lowRes] = await Promise.all([
            fetchWithBQ({ url: "/api/leads", params: { isDeleted: false, page: 1, limit: 1 } }),
            fetchWithBQ({ url: "/api/leads", params: { isDeleted: false, isActive: true, page: 1, limit: 1 } }),
            fetchWithBQ({ url: "/api/leads", params: { isDeleted: false, isActive: false, page: 1, limit: 1 } }),
            fetchWithBQ({ url: "/api/leads", params: { isDeleted: false, severity: "high", page: 1, limit: 1 } }),
            fetchWithBQ({ url: "/api/leads", params: { isDeleted: false, severity: "medium", page: 1, limit: 1 } }),
            fetchWithBQ({ url: "/api/leads", params: { isDeleted: false, severity: "low", page: 1, limit: 1 } }),
          ]);

          const parseCount = (res) => {
            if (!res?.data) return 0;
            const p = res.data?.data !== undefined ? res.data.data : res.data;
            return Number(p?.pagination?.total ?? p?.total ?? (Array.isArray(p) ? p.length : 0)) || 0;
          };

          const allCount = parseCount(allRes);
          const activeCount = parseCount(activeRes);
          const inactiveCount = parseCount(inactiveRes);
          const highCount = parseCount(highRes);
          const medCount = parseCount(medRes);
          const lowCount = parseCount(lowRes);

          return {
            data: {
              all: allCount || (activeCount + inactiveCount),
              active: activeCount,
              inactive: inactiveCount,
              high: highCount,
              medium: medCount,
              low: lowCount,
            },
          };
        } catch (err) {
          return { error: err };
        }
      },
      providesTags: [{ type: "Lead", id: "COUNTS" }],
    }),

    createLead: builder.mutation({
      query: (data) => ({
        url: "/api/leads",
        method: "POST",
        body: data,
      }),
      transformResponse: (res) => normalizeLead(res?.data !== undefined ? res.data : res),
      invalidatesTags: [{ type: "Lead", id: "LIST" }, { type: "Lead", id: "COUNTS" }],
    }),

    updateLead: builder.mutation({
      query: ({ id, data }) => ({
        url: `/api/leads/${id}`,
        method: "PUT",
        body: data,
      }),
      transformResponse: (res) => normalizeLead(res?.data !== undefined ? res.data : res),
      invalidatesTags: (result, error, { id }) => [
        { type: "Lead", id },
        { type: "Lead", id: "LIST" },
        { type: "Lead", id: "COUNTS" },
      ],
    }),

    updateLeadSeverity: builder.mutation({
      query: ({ id, severity }) => ({
        url: `/api/leads/${id}/severity`,
        method: "PATCH",
        body: { severity: String(severity).toLowerCase().trim() },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Lead", id },
        { type: "Lead", id: "LIST" },
        { type: "Lead", id: "COUNTS" },
      ],
    }),

    updateLeadStatus: builder.mutation({
      query: ({ id, isActive }) => ({
        url: `/api/leads/${id}/status`,
        method: "PATCH",
        body: { isActive: Boolean(isActive) },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Lead", id },
        { type: "Lead", id: "LIST" },
        { type: "Lead", id: "COUNTS" },
      ],
    }),

    deleteLead: builder.mutation({
      query: ({ id, permanent = false }) => ({
        url: `/api/leads/${id}`,
        method: "DELETE",
        params: permanent ? { permanent: true } : undefined,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Lead", id },
        { type: "Lead", id: "LIST" },
        { type: "Lead", id: "COUNTS" },
      ],
    }),

    restoreLead: builder.mutation({
      query: (id) => ({
        url: `/api/leads/${id}/restore`,
        method: "PATCH",
      }),
      invalidatesTags: (result, error, id) => [
        { type: "Lead", id },
        { type: "Lead", id: "LIST" },
        { type: "Lead", id: "COUNTS" },
      ],
    }),

    bulkDeleteLeads: builder.mutation({
      query: ({ ids, permanent = false }) => ({
        url: "/api/leads/bulk-delete",
        method: "POST",
        body: { ids, permanent: Boolean(permanent) },
      }),
      invalidatesTags: [{ type: "Lead", id: "LIST" }, { type: "Lead", id: "COUNTS" }],
    }),
  }),
  overrideExisting: false,
});

// Auto-generated RTK Query Hooks
export const {
  useGetLeadsQuery,
  useLazyGetLeadsQuery,
  useGetLeadByIdQuery,
  useGetLeadStatusCountsQuery,
  useCreateLeadMutation,
  useUpdateLeadMutation,
  useUpdateLeadSeverityMutation,
  useUpdateLeadStatusMutation,
  useDeleteLeadMutation,
  useRestoreLeadMutation,
  useBulkDeleteLeadsMutation,
} = leadApi;

/**
 * Classic Promise/Axios API Functions
 * Preserved for seamless backward compatibility across non-RTK consumers
 */

// Fetch all leads with query params (page, limit, search, severity, isActive, isDeleted)
export const getLeadsApi = (params = {}) =>
  handleRequest(() => axiosInstance.get("/api/leads", { params }));

// Fetch single lead by ID or _id
export const getLeadByIdApi = (id) =>
  handleRequest(() => axiosInstance.get(`/api/leads/${id}`));

// Create new lead (id is auto-generated as LED-001 by pre-validate hook if omitted)
export const createLeadApi = (data) =>
  handleRequest(() => axiosInstance.post("/api/leads", data));

// Update existing lead by ID
export const updateLeadApi = (id, data) =>
  handleRequest(() => axiosInstance.put(`/api/leads/${id}`, data));

// Update severity ('high' | 'medium' | 'low')
export const updateLeadSeverityApi = (id, severity) =>
  handleRequest(() =>
    axiosInstance.patch(`/api/leads/${id}/severity`, {
      severity: String(severity).toLowerCase().trim(),
    })
  );

// Toggle or set isActive status
export const updateLeadStatusApi = (id, isActive) =>
  handleRequest(() =>
    axiosInstance.patch(`/api/leads/${id}/status`, {
      isActive: Boolean(isActive),
    })
  );

// Delete lead (soft delete default, permanent=true deletes from database)
export const deleteLeadApi = (id, permanent = false) =>
  handleRequest(() =>
    axiosInstance.delete(`/api/leads/${id}`, {
      params: permanent ? { permanent: true } : undefined,
    })
  );

// Restore a soft-deleted lead from trash
export const restoreLeadApi = (id) =>
  handleRequest(() => axiosInstance.patch(`/api/leads/${id}/restore`));

// Bulk delete leads
export const bulkDeleteLeadsApi = (data) =>
  handleRequest(() => axiosInstance.post("/api/leads/bulk-delete", data));

export default {
  getLeads: getLeadsApi,
  getLeadById: getLeadByIdApi,
  createLead: createLeadApi,
  updateLead: updateLeadApi,
  updateLeadSeverity: updateLeadSeverityApi,
  updateLeadStatus: updateLeadStatusApi,
  deleteLead: deleteLeadApi,
  restoreLead: restoreLeadApi,
  bulkDeleteLeads: bulkDeleteLeadsApi,
  leadApi,
};
