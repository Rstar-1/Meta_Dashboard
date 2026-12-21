import axiosInstance from "../server/axiosInstance.js";
import { apiSlice, createCrudEndpoints, createCrudApi } from "../apiSlice.js";

export const accountApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    ...createCrudEndpoints(builder, {
      tag: "AccountCompany",
      url: "/api/account/companies",
      singular: "accountCompany",
      plural: "accountCompanies",
    }),
    ...createCrudEndpoints(builder, {
      tag: "AccountTransaction",
      url: "/api/account/transactions",
      singular: "accountTransaction",
      plural: "accountTransactions",
    }),
    ...createCrudEndpoints(builder, {
      tag: "AccountInvoice",
      url: "/api/account/invoices",
      singular: "accountInvoice",
      plural: "accountInvoices",
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetAccountCompaniesQuery,
  useGetAccountTransactionsQuery,
  useGetAccountInvoicesQuery,
} = accountApi;

const companyCrud = createCrudApi("/api/account/companies");
export const getAccountCompaniesApi = companyCrud.getAll;
export const getAccountCompanyByIdApi = companyCrud.getById;
export const createAccountCompanyApi = companyCrud.create;
export const updateAccountCompanyApi = companyCrud.update;
export const deleteAccountCompanyApi = companyCrud.delete;
export const bulkDeleteAccountCompaniesApi = companyCrud.bulkDelete;

const txnCrud = createCrudApi("/api/account/transactions");
export const getAccountTransactionsApi = txnCrud.getAll;
export const getAccountTransactionByIdApi = txnCrud.getById;
export const createAccountTransactionApi = txnCrud.create;
export const updateAccountTransactionApi = txnCrud.update;
export const deleteAccountTransactionApi = txnCrud.delete;
export const bulkDeleteAccountTransactionsApi = txnCrud.bulkDelete;

const invoiceCrud = createCrudApi("/api/account/invoices");
export const getAccountInvoicesApi = invoiceCrud.getAll;
export const getAccountInvoiceByIdApi = invoiceCrud.getById;
export const createAccountInvoiceApi = invoiceCrud.create;
export const updateAccountInvoiceApi = invoiceCrud.update;
export const deleteAccountInvoiceApi = invoiceCrud.delete;
export const bulkDeleteAccountInvoicesApi = invoiceCrud.bulkDelete;
export const markAccountInvoicePaidApi = (id) =>
  axiosInstance.post(`/api/account/invoices/${id}/mark-paid`).then((r) => r.data?.data ?? r.data);

export default accountApi;
