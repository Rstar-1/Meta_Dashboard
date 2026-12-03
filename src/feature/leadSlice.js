import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  normalizeLead,
  getLeadsApi,
  getLeadByIdApi,
  createLeadApi,
  updateLeadApi,
  updateLeadSeverityApi,
  updateLeadStatusApi,
  deleteLeadApi,
  restoreLeadApi,
  bulkDeleteLeadsApi,
  leadApi,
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
} from "../api/leadApi.js";

// Re-export RTK Query hooks and normalizer for unified feature access
export {
  normalizeLead,
  leadApi,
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
};

// Async Thunks
export const fetchLeads = createAsyncThunk(
  "leads/fetchLeads",
  async (params = {}, { rejectWithValue }) => {
    try {
      const res = await getLeadsApi(params);
      const payload = res?.data !== undefined ? res.data : res;

      let list = [];
      let total = 0;
      let page = Number(params.page) || 1;
      let limit = Number(params.limit) || 10;
      let totalPages = 1;

      if (Array.isArray(payload)) {
        list = payload;
        total = payload.length;
        totalPages = Math.ceil(total / limit) || 1;
      } else if (payload && typeof payload === "object") {
        list = Array.isArray(payload.leads)
          ? payload.leads
          : Array.isArray(payload.data)
          ? payload.data
          : [];
        total = Number(payload.total ?? payload.pagination?.total ?? list.length);
        page = Number(payload.page ?? payload.pagination?.page ?? page);
        limit = Number(payload.limit ?? payload.pagination?.limit ?? limit);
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
    } catch (err) {
      if (err?.isCanceled || err?.name === "CanceledError") {
        return rejectWithValue({ isCanceled: true });
      }
      return rejectWithValue(
        err?.response?.data?.message || err.message || "Failed to fetch leads"
      );
    }
  }
);

export const fetchLeadById = createAsyncThunk(
  "leads/fetchLeadById",
  async (id, { rejectWithValue }) => {
    try {
      const res = await getLeadByIdApi(id);
      return normalizeLead(res?.data !== undefined ? res.data : res);
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err.message || "Failed to fetch lead"
      );
    }
  }
);

export const createLead = createAsyncThunk(
  "leads/createLead",
  async (data, { rejectWithValue }) => {
    try {
      const res = await createLeadApi(data);
      return normalizeLead(res?.data !== undefined ? res.data : res);
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err.message || "Failed to create lead"
      );
    }
  }
);

export const updateLead = createAsyncThunk(
  "leads/updateLead",
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const res = await updateLeadApi(id, data);
      return normalizeLead(res?.data !== undefined ? res.data : res);
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err.message || "Failed to update lead"
      );
    }
  }
);

export const changeLeadSeverity = createAsyncThunk(
  "leads/changeLeadSeverity",
  async ({ id, severity }, { rejectWithValue }) => {
    try {
      const res = await updateLeadSeverityApi(id, severity);
      return normalizeLead(res?.data !== undefined ? res.data : res);
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err.message || "Failed to update severity"
      );
    }
  }
);

export const toggleLeadStatus = createAsyncThunk(
  "leads/toggleLeadStatus",
  async ({ id, isActive }, { rejectWithValue }) => {
    try {
      const res = await updateLeadStatusApi(id, isActive);
      return normalizeLead(res?.data !== undefined ? res.data : res);
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err.message || "Failed to update status"
      );
    }
  }
);

export const deleteLead = createAsyncThunk(
  "leads/deleteLead",
  async ({ id, permanent = false }, { rejectWithValue }) => {
    try {
      await deleteLeadApi(id, permanent);
      return { id, permanent };
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err.message || "Failed to delete lead"
      );
    }
  }
);

export const restoreLead = createAsyncThunk(
  "leads/restoreLead",
  async (id, { rejectWithValue }) => {
    try {
      const res = await restoreLeadApi(id);
      return normalizeLead(res?.data !== undefined ? res.data : res);
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err.message || "Failed to restore lead"
      );
    }
  }
);

export const bulkDeleteLeads = createAsyncThunk(
  "leads/bulkDeleteLeads",
  async ({ ids, permanent = false }, { rejectWithValue }) => {
    try {
      const res = await bulkDeleteLeadsApi({ ids, permanent });
      return { ids, permanent, res };
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err.message || "Failed to bulk delete leads"
      );
    }
  }
);

const initialState = {
  leads: [],
  currentLead: null,
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
  pagination: null,
  loading: false,
  error: null,
  currentRequestId: null,
};

export const leadSlice = createSlice({
  name: "leads",
  initialState,
  reducers: {
    clearLeadError: (state) => {
      state.error = null;
    },
    setCurrentLead: (state, action) => {
      state.currentLead = action.payload;
    },
    setLeadsDirectly: (state, action) => {
      state.leads = Array.isArray(action.payload)
        ? action.payload.map(normalizeLead)
        : [];
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch
      .addCase(fetchLeads.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchLeads.fulfilled, (state, action) => {
        if (state.currentRequestId === action.meta.requestId) {
          state.loading = false;
          state.leads = action.payload.leads;
          state.total = action.payload.total;
          state.page = action.payload.page;
          state.limit = action.payload.limit;
          state.totalPages = action.payload.totalPages;
          state.pagination = action.payload.pagination;
        }
      })
      .addCase(fetchLeads.rejected, (state, action) => {
        if (state.currentRequestId === action.meta.requestId) {
          state.loading = false;
          if (!action.payload?.isCanceled) {
            state.error = action.payload;
          }
        }
      })

      // Create
      .addCase(createLead.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createLead.fulfilled, (state, action) => {
        state.loading = false;
        const newLead = action.payload;
        const idx = state.leads.findIndex(
          (l) => l.id === newLead.id || (newLead._id && l._id === newLead._id)
        );
        if (idx !== -1) {
          state.leads[idx] = newLead;
        } else {
          state.leads.unshift(newLead);
          state.total += 1;
        }
      })
      .addCase(createLead.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Update
      .addCase(updateLead.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateLead.fulfilled, (state, action) => {
        state.loading = false;
        const updated = action.payload;
        const idx = state.leads.findIndex(
          (l) => l.id === updated.id || (updated._id && l._id === updated._id)
        );
        if (idx !== -1) state.leads[idx] = updated;
        if (
          state.currentLead &&
          (state.currentLead.id === updated.id || state.currentLead._id === updated._id)
        ) {
          state.currentLead = updated;
        }
      })
      .addCase(updateLead.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Change Severity
      .addCase(changeLeadSeverity.fulfilled, (state, action) => {
        const updated = action.payload;
        const idx = state.leads.findIndex(
          (l) => l.id === updated.id || (updated._id && l._id === updated._id)
        );
        if (idx !== -1) state.leads[idx] = updated;
      })

      // Toggle Status
      .addCase(toggleLeadStatus.fulfilled, (state, action) => {
        const updated = action.payload;
        const idx = state.leads.findIndex(
          (l) => l.id === updated.id || (updated._id && l._id === updated._id)
        );
        if (idx !== -1) state.leads[idx] = updated;
      })

      // Restore Lead
      .addCase(restoreLead.fulfilled, (state, action) => {
        const restored = action.payload;
        const idx = state.leads.findIndex(
          (l) => l.id === restored.id || (restored._id && l._id === restored._id)
        );
        if (idx !== -1) {
          state.leads[idx] = restored;
        }
      })

      // Delete Lead
      .addCase(deleteLead.fulfilled, (state, action) => {
        const { id, permanent } = action.payload;
        const idx = state.leads.findIndex((l) => l.id === id || l._id === id);
        if (idx !== -1) {
          if (permanent || state.leads[idx].isDeleted) {
            state.leads.splice(idx, 1);
            state.total = Math.max(0, state.total - 1);
          } else {
            state.leads[idx].isDeleted = true;
          }
        }
      })

      // Bulk Delete
      .addCase(bulkDeleteLeads.fulfilled, (state, action) => {
        const { ids, permanent } = action.payload;
        const idSet = new Set(ids.map(String));
        if (permanent) {
          state.leads = state.leads.filter(
            (l) => !idSet.has(String(l.id)) && !idSet.has(String(l._id))
          );
        } else {
          state.leads = state.leads.map((l) =>
            idSet.has(String(l.id)) || idSet.has(String(l._id))
              ? { ...l, isDeleted: true }
              : l
          );
        }
      });
  },
});

export const { clearLeadError, setCurrentLead, setLeadsDirectly } = leadSlice.actions;

// Selectors
export const selectLeads = (state) => state.leads?.leads || [];
export const selectLeadsLoading = (state) => Boolean(state.leads?.loading);
export const selectLeadsError = (state) => state.leads?.error || null;
export const selectLeadsTotal = (state) => state.leads?.total || 0;
export const selectLeadsPage = (state) => state.leads?.page || 1;
export const selectLeadsLimit = (state) => state.leads?.limit || 10;
export const selectLeadsTotalPages = (state) => state.leads?.totalPages || 1;
export const selectLeadsPagination = (state) => state.leads?.pagination || null;
export const selectCurrentLead = (state) => state.leads?.currentLead || null;

// Unified useLeads Hook enhanced with RTK Query capabilities
export const useLeads = () => {
  const dispatch = useDispatch();
  const leads = useSelector(selectLeads);
  const loading = useSelector(selectLeadsLoading);
  const error = useSelector(selectLeadsError);
  const total = useSelector(selectLeadsTotal);
  const page = useSelector(selectLeadsPage);
  const limit = useSelector(selectLeadsLimit);
  const totalPages = useSelector(selectLeadsTotalPages);
  const pagination = useSelector(selectLeadsPagination);
  const currentLead = useSelector(selectCurrentLead);

  // RTK Query Mutation Triggers
  const [createLeadMutation] = useCreateLeadMutation();
  const [updateLeadMutation] = useUpdateLeadMutation();
  const [deleteLeadMutation] = useDeleteLeadMutation();
  const [bulkDeleteLeadsMutation] = useBulkDeleteLeadsMutation();
  const [changeSeverityMutation] = useUpdateLeadSeverityMutation();
  const [toggleStatusMutation] = useUpdateLeadStatusMutation();
  const [restoreMutation] = useRestoreLeadMutation();

  return {
    leads,
    currentLead,
    loading,
    error,
    total,
    page,
    limit,
    totalPages,
    pagination,
    getLeads: React.useCallback(
      (params) => dispatch(fetchLeads(params)).unwrap(),
      [dispatch]
    ),
    fetchLeads: React.useCallback(
      (params) => dispatch(fetchLeads(params)).unwrap(),
      [dispatch]
    ),
    getLeadById: React.useCallback(
      (id) => dispatch(fetchLeadById(id)).unwrap(),
      [dispatch]
    ),
    addLead: React.useCallback(
      async (data) => {
        try {
          return await createLeadMutation(data).unwrap();
        } catch {
          return await dispatch(createLead(data)).unwrap();
        }
      },
      [createLeadMutation, dispatch]
    ),
    createLead: React.useCallback(
      async (data) => {
        try {
          return await createLeadMutation(data).unwrap();
        } catch {
          return await dispatch(createLead(data)).unwrap();
        }
      },
      [createLeadMutation, dispatch]
    ),
    editLead: React.useCallback(
      async (id, data) => {
        try {
          return await updateLeadMutation({ id, data }).unwrap();
        } catch {
          return await dispatch(updateLead({ id, data })).unwrap();
        }
      },
      [updateLeadMutation, dispatch]
    ),
    updateLead: React.useCallback(
      async (id, data) => {
        try {
          return await updateLeadMutation({ id, data }).unwrap();
        } catch {
          return await dispatch(updateLead({ id, data })).unwrap();
        }
      },
      [updateLeadMutation, dispatch]
    ),
    setLeadSeverity: React.useCallback(
      async (id, severity) => {
        try {
          return await changeSeverityMutation({ id, severity }).unwrap();
        } catch {
          return await dispatch(changeLeadSeverity({ id, severity })).unwrap();
        }
      },
      [changeSeverityMutation, dispatch]
    ),
    setLeadStatus: React.useCallback(
      async (id, isActive) => {
        try {
          return await toggleStatusMutation({ id, isActive }).unwrap();
        } catch {
          return await dispatch(toggleLeadStatus({ id, isActive })).unwrap();
        }
      },
      [toggleStatusMutation, dispatch]
    ),
    removeLead: React.useCallback(
      async (id, permanent = false) => {
        try {
          return await deleteLeadMutation({ id, permanent }).unwrap();
        } catch {
          return await dispatch(deleteLead({ id, permanent })).unwrap();
        }
      },
      [deleteLeadMutation, dispatch]
    ),
    deleteLead: React.useCallback(
      async (id, permanent = false) => {
        try {
          return await deleteLeadMutation({ id, permanent }).unwrap();
        } catch {
          return await dispatch(deleteLead({ id, permanent })).unwrap();
        }
      },
      [deleteLeadMutation, dispatch]
    ),
    restoreLead: React.useCallback(
      async (id) => {
        try {
          return await restoreMutation(id).unwrap();
        } catch {
          return await dispatch(restoreLead(id)).unwrap();
        }
      },
      [restoreMutation, dispatch]
    ),
    bulkRemoveLeads: React.useCallback(
      async (ids, permanent = false) => {
        try {
          return await bulkDeleteLeadsMutation({ ids, permanent }).unwrap();
        } catch {
          return await dispatch(bulkDeleteLeads({ ids, permanent })).unwrap();
        }
      },
      [bulkDeleteLeadsMutation, dispatch]
    ),
    bulkDeleteLeads: React.useCallback(
      async (ids, permanent = false) => {
        try {
          return await bulkDeleteLeadsMutation({ ids, permanent }).unwrap();
        } catch {
          return await dispatch(bulkDeleteLeads({ ids, permanent })).unwrap();
        }
      },
      [bulkDeleteLeadsMutation, dispatch]
    ),
    clearError: React.useCallback(
      () => dispatch(clearLeadError()),
      [dispatch]
    ),
    dispatch,
  };
};

export default leadSlice.reducer;
