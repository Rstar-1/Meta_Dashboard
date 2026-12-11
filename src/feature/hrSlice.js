import { createEntitySlice } from "./sliceHelper.js";
import {
  getCompaniesApi,
  getCompanyByIdApi,
  createCompanyApi,
  updateCompanyApi,
  deleteCompanyApi,
  bulkDeleteCompaniesApi,
  getEmployeesApi,
  getEmployeeByIdApi,
  createEmployeeApi,
  updateEmployeeApi,
  deleteEmployeeApi,
  bulkDeleteEmployeesApi,
  hrApi,
} from "../api/endpoints/hrApi.js";

export { hrApi };

const baseAudit = (row) => {
  const id = row.id || (row._id?.$oid ? row._id.$oid : row._id) || "";
  const createdby = row.createdby || row.createdBy || null;
  return {
    ...row,
    _id: row._id?.$oid ? row._id.$oid : row._id || id,
    id: String(id),
    createdby,
    createdBy: createdby,
    hrBy: row.hrBy || row.HrBy || null,
    isActive: row.isActive !== undefined ? Boolean(row.isActive) : true,
    isDeleted: Boolean(row.isDeleted),
    createdAt: row.createdAt?.$date || row.createdAt || new Date().toISOString(),
    updatedAt: row.updatedAt?.$date || row.updatedAt || new Date().toISOString(),
  };
};

export const normalizeCompany = (c) => (!c || typeof c !== "object" ? c : {
  ...baseAudit(c),
  companyName: c.companyName || c.name || "",
});

export const normalizeEmployee = (e) => (!e || typeof e !== "object" ? e : {
  ...baseAudit(e),
  employeeName: e.employeeName || e.fullname || e.name || "",
  company: e.companyId?.companyName || e.company || "-",
});

const companyEntity = createEntitySlice({
  name: "companies",
  itemKey: "companies",
  singular: "company",
  plural: "companies",
  api: {
    getAll: getCompaniesApi,
    getById: getCompanyByIdApi,
    create: createCompanyApi,
    update: updateCompanyApi,
    delete: deleteCompanyApi,
    bulkDelete: bulkDeleteCompaniesApi,
  },
  normalizer: normalizeCompany,
});

const employeeEntity = createEntitySlice({
  name: "employees",
  itemKey: "employees",
  singular: "employee",
  plural: "employees",
  api: {
    getAll: getEmployeesApi,
    getById: getEmployeeByIdApi,
    create: createEmployeeApi,
    update: updateEmployeeApi,
    delete: deleteEmployeeApi,
    bulkDelete: bulkDeleteEmployeesApi,
  },
  normalizer: normalizeEmployee,
});

export const companySlice = companyEntity.slice;
export const employeeSlice = employeeEntity.slice;
export const companyReducer = companyEntity.reducer;
export const employeeReducer = employeeEntity.reducer;
export const useCompanies = companyEntity.useHook;
export const useEmployees = employeeEntity.useHook;
export default companyReducer;
