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
import leadReducer from "./leadSlice.js";
import blogReducer from "./blogSlice.js";
import blogCategoryReducer from "./blogCategorySlice.js";
import productReducer, { reviewReducer } from "./productSlice.js";
import productCategoryReducer from "./productCategorySlice.js";
import seoReducer from "./seoSlice.js";
import locationReducer from "./locationSlice.js";
import scheduleReducer from "./schedulerSlice.js";
import { companyReducer, employeeReducer } from "./hrSlice.js";
import {
  accountCompanyReducer,
  accountTransactionReducer,
  accountInvoiceReducer,
} from "./accountSlice.js";
import cmsReducer from "./cmsSlice.js";

// Re-export individual reducers
export {
  authReducer,
  roleReducer,
  userReducer,
  projectReducer,
  leadReducer,
  blogReducer,
  blogCategoryReducer,
  productReducer,
  productCategoryReducer,
  seoReducer,
  locationReducer,
  scheduleReducer,
  companyReducer,
  employeeReducer,
  accountCompanyReducer,
  accountTransactionReducer,
  accountInvoiceReducer,
  cmsReducer,
  reviewReducer,
};

// Slices
export { authSlice } from "./authSlice.js";
export { roleSlice } from "./roleSlice.js";
export { userSlice } from "./userSlice.js";
export { projectSlice } from "./projectSlice.js";
export { leadSlice } from "./leadSlice.js";
export { blogSlice } from "./blogSlice.js";
export { blogCategorySlice } from "./blogCategorySlice.js";
export { productSlice, reviewSlice } from "./productSlice.js";
export { productCategorySlice } from "./productCategorySlice.js";
export { seoSlice } from "./seoSlice.js";
export { locationSlice } from "./locationSlice.js";
export { scheduleSlice } from "./schedulerSlice.js";
export { companySlice, employeeSlice } from "./hrSlice.js";
export {
  accountCompanySlice,
  accountTransactionSlice,
  accountInvoiceSlice,
} from "./accountSlice.js";
export { cmsSlice } from "./cmsSlice.js";

// Combined reducer map for Redux store configuration
export const featureReducers = {
  auth: authReducer,
  roles: roleReducer,
  users: userReducer,
  projects: projectReducer,
  leads: leadReducer,
  blogs: blogReducer,
  blogCategories: blogCategoryReducer,
  products: productReducer,
  productCategories: productCategoryReducer,
  seos: seoReducer,
  locations: locationReducer,
  schedules: scheduleReducer,
  companies: companyReducer,
  employees: employeeReducer,
  accountCompanies: accountCompanyReducer,
  accountTransactions: accountTransactionReducer,
  accountInvoices: accountInvoiceReducer,
  cmsPages: cmsReducer,
  reviews: reviewReducer,
};

// Re-export all actions, thunks, selectors, normalizers, and hooks
export * from "./authSlice.js";
export * from "./roleSlice.js";
export * from "./userSlice.js";
export * from "./projectSlice.js";
export * from "./leadSlice.js";
export * from "./blogSlice.js";
export * from "./blogCategorySlice.js";
export * from "./productSlice.js";
export * from "./productCategorySlice.js";
export * from "./seoSlice.js";
export * from "./locationSlice.js";
export * from "./schedulerSlice.js";
export * from "./hrSlice.js";
export * from "./accountSlice.js";
export * from "./cmsSlice.js";

// Disambiguate shared exports between authSlice and userSlice
export { resetPassword, useResetPasswordMutation } from "./authSlice.js";

export default featureReducers;
