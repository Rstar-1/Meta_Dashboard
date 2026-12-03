/**
 * 📦 Feature Slices Central Store & Exports
 * Central barrel providing all Redux Toolkit slices, reducers,
 * async thunks, actions, selectors, and custom hooks.
 */

// Reducers
import authReducer from "./authSlice.js";
import roleReducer from "./roleSlice.js";

// Re-export individual reducers
export { authReducer, roleReducer };

// Slices
export { authSlice } from "./authSlice.js";
export { roleSlice } from "./roleSlice.js";

// Combined reducer map for Redux store configuration
export const featureReducers = {
  auth: authReducer,
  roles: roleReducer,
};

// Re-export all actions, thunks, selectors, normalizers, and hooks
export * from "./authSlice.js";
export * from "./roleSlice.js";

// Disambiguate shared exports between authSlice and userSlice
export { resetPassword, useResetPasswordMutation } from "./authSlice.js";

export default featureReducers;
