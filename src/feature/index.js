/**
 * 📦 Feature Slices Central Store & Exports
 * Central barrel providing all Redux Toolkit slices, reducers,
 * async thunks, actions, selectors, and custom hooks.
 */

// Reducers
import authReducer from "./authSlice.js";
import roleReducer from "./roleSlice.js";
import userReducer from "./userSlice.js";
import projectReducer from "./projectSlice.js";

// Re-export individual reducers
export { authReducer, roleReducer, userReducer, projectReducer };

// Slices
export { authSlice } from "./authSlice.js";
export { roleSlice } from "./roleSlice.js";
export { userSlice } from "./userSlice.js";
export { projectSlice } from "./projectSlice.js";

// Combined reducer map for Redux store configuration
export const featureReducers = {
  auth: authReducer,
  roles: roleReducer,
  users: userReducer,
  projects: projectReducer,
};

// Re-export all actions, thunks, selectors, normalizers, and hooks
export * from "./authSlice.js";
export * from "./roleSlice.js";
export * from "./userSlice.js";
export * from "./projectSlice.js";

// Disambiguate shared exports between authSlice and userSlice
export { resetPassword, useResetPasswordMutation } from "./authSlice.js";

export default featureReducers;
