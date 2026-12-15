import axiosInstance from "../server/axiosInstance.js";
import { apiSlice, createCrudEndpoints, createCrudApi } from "../apiSlice.js";

export const hrApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    ...createCrudEndpoints(builder, { tag: "Company", url: "/api/companies", singular: "company", plural: "companies" }),
    ...createCrudEndpoints(builder, { tag: "Employee", url: "/api/employees", singular: "employee", plural: "employees" }),
  }),
  overrideExisting: false,
});

export const {
  useGetCompaniesQuery,
  useGetEmployeesQuery,
} = hrApi;

const companyCrud = createCrudApi("/api/companies");
export const getCompaniesApi = companyCrud.getAll;
export const getCompanyByIdApi = companyCrud.getById;
export const createCompanyApi = companyCrud.create;
export const updateCompanyApi = companyCrud.update;
export const deleteCompanyApi = companyCrud.delete;
export const bulkDeleteCompaniesApi = companyCrud.bulkDelete;

const employeeCrud = createCrudApi("/api/employees");
export const getEmployeesApi = employeeCrud.getAll;
export const getEmployeeByIdApi = employeeCrud.getById;
export const createEmployeeApi = employeeCrud.create;
export const updateEmployeeApi = employeeCrud.update;
export const deleteEmployeeApi = employeeCrud.delete;
export const bulkDeleteEmployeesApi = employeeCrud.bulkDelete;
export const bulkUploadEmployeesApi = employeeCrud.bulkUpload;
export const exportEmployeesCsvApi = employeeCrud.exportCsv;
export const sendCandidateOfferApi = (id, data = {}) =>
  axiosInstance.post(`/api/employees/${id}/offer-letter`, data).then((r) => r.data?.data ?? r.data);

export default hrApi;
