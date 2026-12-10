/**
 * Feature Slices Central Store & Exports
 */
import roleReducer from "./roleSlice.js";

export { roleReducer };
export { roleSlice } from "./roleSlice.js";

export const featureReducers = {
  roles: roleReducer,
};

export * from "./roleSlice.js";

export default featureReducers;
