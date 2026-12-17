import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

const capitalize = (str = "") =>
  str ? str.charAt(0).toUpperCase() + str.slice(1) : "";

const LIST_FALLBACK_KEYS = [
  "items",
  "categories",
  "data",
  "results",
  "docs",
  "records",
  "list",
];

const unwrapPayload = (res) => (res?.data !== undefined && !Array.isArray(res) ? res.data : res);

export const createEntitySlice = ({
  name,
  itemKey,
  singular,
  plural,
  api = {},
  normalizer = (x) => x,
}) => {
  const capSingular = capitalize(singular || name);
  const capPlural = capitalize(plural || name);
  const itemsProp = itemKey || plural || name;

  const extractList = (res) => {
    const outer = res || {};
    const payload = unwrapPayload(res);
    if (Array.isArray(payload)) {
      const total = Number(outer?.total ?? outer?.pagination?.total ?? payload.length);
      const page = Number(outer?.page ?? outer?.pagination?.page ?? 1);
      const limit = Number(outer?.limit ?? outer?.pagination?.limit ?? 10);
      const totalPages = Number(
        outer?.totalPages ?? outer?.pagination?.totalPages ?? (Math.ceil(total / limit) || 1)
      );
      return {
        items: payload.map(normalizer),
        total,
        page,
        limit,
        totalPages,
        pagination: { total, page, limit, totalPages },
      };
    }
    const source = payload && typeof payload === "object" ? payload : {};
    const listKey = [itemsProp, ...LIST_FALLBACK_KEYS].find((k) => Array.isArray(source[k]))
      || Object.keys(source).find((k) => Array.isArray(source[k]));
    const list = listKey ? source[listKey] : [];
    const total = Number(source.total ?? source.pagination?.total ?? outer?.total ?? outer?.pagination?.total ?? list.length);
    const page = Number(source.page ?? source.pagination?.page ?? outer?.page ?? outer?.pagination?.page ?? 1);
    const limit = Number(source.limit ?? source.pagination?.limit ?? outer?.limit ?? outer?.pagination?.limit ?? 10);
    const totalPages = Number(
      source.totalPages ?? source.pagination?.totalPages ?? outer?.totalPages ?? outer?.pagination?.totalPages ?? (Math.ceil(total / limit) || 1)
    );
    return {
      items: list.map(normalizer),
      total,
      page,
      limit,
      totalPages,
      pagination: { total, page, limit, totalPages },
    };
  };

  const fetchAllThunk = createAsyncThunk(
    `${name}/fetch${capPlural}`,
    async (params = {}, { rejectWithValue }) => {
      try {
        const res = await api.getAll(params);
        return extractList(res);
      } catch (err) {
        return rejectWithValue(err?.message || `Failed to fetch ${plural}`);
      }
    }
  );

  const fetchByIdThunk = createAsyncThunk(
    `${name}/fetch${capSingular}ById`,
    async (id, { rejectWithValue }) => {
      try {
        const res = await api.getById(id);
        return normalizer(res?.data !== undefined ? res.data : res);
      } catch (err) {
        return rejectWithValue(err?.message || `Failed to fetch ${singular}`);
      }
    }
  );

  const createThunk = createAsyncThunk(
    `${name}/create${capSingular}`,
    async (data, { rejectWithValue }) => {
      try {
        const res = await api.create(data);
        return normalizer(res?.data !== undefined ? res.data : res);
      } catch (err) {
        return rejectWithValue(err?.message || `Failed to create ${singular}`);
      }
    }
  );

  const updateThunk = createAsyncThunk(
    `${name}/update${capSingular}`,
    async ({ id, data }, { rejectWithValue }) => {
      try {
        const res = await api.update(id, data);
        return normalizer(res?.data !== undefined ? res.data : res);
      } catch (err) {
        return rejectWithValue(err?.message || `Failed to update ${singular}`);
      }
    }
  );

  const deleteThunk = createAsyncThunk(
    `${name}/delete${capSingular}`,
    async (arg, { rejectWithValue }) => {
      try {
        const id = typeof arg === "object" ? arg.id : arg;
        const permanent = typeof arg === "object" ? Boolean(arg.permanent) : false;
        await api.delete(id, permanent);
        return { id, permanent };
      } catch (err) {
        return rejectWithValue(err?.message || `Failed to delete ${singular}`);
      }
    }
  );

  const bulkDeleteThunk = createAsyncThunk(
    `${name}/bulkDelete${capPlural}`,
    async (arg, { rejectWithValue }) => {
      try {
        const ids = Array.isArray(arg) ? arg : arg?.ids || [];
        const permanent = typeof arg === "object" && !Array.isArray(arg) ? Boolean(arg.permanent) : false;
        await api.bulkDelete({ ids, permanent });
        return { ids, permanent };
      } catch (err) {
        return rejectWithValue(err?.message || `Failed to bulk delete ${plural}`);
      }
    }
  );

  const initialState = {
    [itemsProp]: [],
    [`current${capSingular}`]: null,
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    pagination: null,
    loading: false,
    error: null,
  };

  const clearErrorKey = `clear${capSingular}Error`;
  const setCurrentKey = `setCurrent${capSingular}`;
  const setDirectlyKey = `set${capPlural}Directly`;

  const slice = createSlice({
    name,
    initialState,
    reducers: {
      [clearErrorKey]: (state) => {
        state.error = null;
      },
      [setCurrentKey]: (state, action) => {
        state[`current${capSingular}`] = action.payload;
      },
      [setDirectlyKey]: (state, action) => {
        state[itemsProp] = Array.isArray(action.payload)
          ? action.payload.map(normalizer)
          : [];
      },
    },
    extraReducers: (builder) => {
      builder
        .addCase(fetchAllThunk.pending, (state) => {
          state.loading = true;
          state.error = null;
        })
        .addCase(fetchAllThunk.fulfilled, (state, action) => {
          state.loading = false;
          state[itemsProp] = action.payload.items;
          state.total = action.payload.total;
          state.page = action.payload.page;
          state.limit = action.payload.limit;
          state.totalPages = action.payload.totalPages;
          state.pagination = action.payload.pagination;
        })
        .addCase(fetchAllThunk.rejected, (state, action) => {
          state.loading = false;
          state.error = action.payload;
        })
        .addCase(fetchByIdThunk.fulfilled, (state, action) => {
          state[`current${capSingular}`] = action.payload;
        })
        .addCase(createThunk.fulfilled, (state, action) => {
          const created = action.payload;
          const cId = created?._id || created?.id;
          const exists = cId && state[itemsProp].some((item) => item?._id === cId || item?.id === cId);
          if (!exists) {
            state[itemsProp].unshift(created);
            state.total += 1;
          }
        })
        .addCase(updateThunk.fulfilled, (state, action) => {
          const updated = action.payload;
          const idx = state[itemsProp].findIndex(
            (item) => item.id === updated?.id || (updated?._id && item._id === updated._id)
          );
          if (idx !== -1) state[itemsProp][idx] = updated;
        })
        .addCase(deleteThunk.fulfilled, (state, action) => {
          const { id } = action.payload;
          state[itemsProp] = state[itemsProp].filter(
            (item) => item.id !== id && item._id !== id
          );
          state.total = Math.max(0, state.total - 1);
        })
        .addCase(bulkDeleteThunk.fulfilled, (state, action) => {
          const idSet = new Set((action.payload?.ids || []).map(String));
          state[itemsProp] = state[itemsProp].filter(
            (item) => !idSet.has(String(item.id)) && !idSet.has(String(item._id))
          );
        });
    },
  });

  const selectors = {
    [`select${capPlural}`]: (state) => state[name]?.[itemsProp] || [],
    [`select${capPlural}Loading`]: (state) => Boolean(state[name]?.loading),
    [`select${capPlural}Error`]: (state) => state[name]?.error || null,
    [`select${capPlural}Total`]: (state) => state[name]?.total || 0,
    [`select${capPlural}Page`]: (state) => state[name]?.page || 1,
    [`select${capPlural}Limit`]: (state) => state[name]?.limit || 10,
    [`select${capPlural}TotalPages`]: (state) => state[name]?.totalPages || 1,
    [`select${capPlural}Pagination`]: (state) => state[name]?.pagination || null,
    [`selectCurrent${capSingular}`]: (state) => state[name]?.[`current${capSingular}`] || null,
  };

  const thunks = {
    [`fetch${capPlural}`]: fetchAllThunk,
    [`fetch${capSingular}ById`]: fetchByIdThunk,
    [`create${capSingular}`]: createThunk,
    [`update${capSingular}`]: updateThunk,
    [`delete${capSingular}`]: deleteThunk,
    [`bulkDelete${capPlural}`]: bulkDeleteThunk,
  };

  const useHook = () => {
    const dispatch = useDispatch();
    return {
      [itemsProp]: useSelector(selectors[`select${capPlural}`]),
      loading: useSelector(selectors[`select${capPlural}Loading`]),
      error: useSelector(selectors[`select${capPlural}Error`]),
      total: useSelector(selectors[`select${capPlural}Total`]),
      page: useSelector(selectors[`select${capPlural}Page`]),
      limit: useSelector(selectors[`select${capPlural}Limit`]),
      totalPages: useSelector(selectors[`select${capPlural}TotalPages`]),
      pagination: useSelector(selectors[`select${capPlural}Pagination`]),
      [`current${capSingular}`]: useSelector(selectors[`selectCurrent${capSingular}`]),
      [`get${capPlural}`]: React.useCallback((params) => dispatch(fetchAllThunk(params)).unwrap(), [dispatch]),
      [`get${capSingular}ById`]: React.useCallback((id) => dispatch(fetchByIdThunk(id)).unwrap(), [dispatch]),
      [`add${capSingular}`]: React.useCallback((data) => dispatch(createThunk(data)).unwrap(), [dispatch]),
      [`edit${capSingular}`]: React.useCallback((id, data) => dispatch(updateThunk({ id, data })).unwrap(), [dispatch]),
      [`remove${capSingular}`]: React.useCallback(
        (idOrArg, arg2 = false, arg3) => {
          const id = typeof idOrArg === "object" ? idOrArg?._id || idOrArg?.id : idOrArg;
          const permanent =
            typeof arg2 === "boolean"
              ? arg2
              : Boolean(
                  arg3?.permanent ??
                    arg3?.force ??
                    (typeof arg2 === "object" ? arg2?.permanent ?? arg2?.force : false) ??
                    idOrArg?.permanent
                );
          return dispatch(deleteThunk({ id, permanent })).unwrap();
        },
        [dispatch]
      ),
      [`bulkRemove${capPlural}`]: React.useCallback(
        (arg, permanent = false) => {
          const ids = Array.isArray(arg) ? arg : arg?.ids || [];
          const isPermanent = Boolean(
            permanent || (!Array.isArray(arg) && (arg?.permanent || arg?.force))
          );
          return dispatch(bulkDeleteThunk({ ids, permanent: isPermanent })).unwrap();
        },
        [dispatch]
      ),
      clearError: React.useCallback(() => dispatch(slice.actions[clearErrorKey]()), [dispatch]),
      dispatch,
    };
  };

  return {
    slice,
    reducer: slice.reducer,
    actions: slice.actions,
    thunks,
    selectors,
    useHook,
  };
};
