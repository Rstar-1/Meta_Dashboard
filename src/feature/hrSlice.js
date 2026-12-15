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

export const normalizeCompany = (c) => {
  if (!c || typeof c !== "object") return c;
  const companyName = c.companyName || c.name || "";
  return {
    ...baseAudit(c),
    companyName,
    title: companyName,
    description: [c.industry, c.address].filter(Boolean).join(" · "),
    industry: c.industry || "",
    phone: c.phone || "",
    email: c.email || "",
    address: c.address || "",
    signatoryName: c.signatoryName || c.authorisedSignatory || "",
    signatoryTitle: c.signatoryTitle || "",
    candidateCount: Number(c.candidateCount || 0),
    hiredCount: Number(c.hiredCount || 0),
  };
};

export const normalizeEmployee = (e) => {
  if (!e || typeof e !== "object") return e;
  const fullName = e.employeeName || e.fullName || e.fullname || e.name || "";
  const cmpObj = e.companyId && typeof e.companyId === "object" ? e.companyId : null;
  const companyId = cmpObj ? String(cmpObj._id || cmpObj.id || "") : String(e.companyId || "");
  const companyName = cmpObj?.companyName || e.company || "-";
  const position = e.designation || e.position || "";
  const expectedSalary = Number(e.salary ?? e.expectedSalary ?? 0);
  return {
    ...baseAudit(e),
    employeeName: fullName,
    fullName,
    phone: e.mobile || e.phone || "",
    mobile: e.mobile || e.phone || "",
    companyId,
    companyObj: cmpObj,
    companyName,
    company: companyName,
    position,
    designation: position,
    expectedSalary,
    salary: expectedSalary,
    salaryLabel: expectedSalary > 0 ? `₹${expectedSalary.toLocaleString("en-IN")} / mo` : "—",
    contactLine: [e.email, e.mobile || e.phone].filter(Boolean).join(" · "),
    stage: e.stage || "Applied",
  };
};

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
