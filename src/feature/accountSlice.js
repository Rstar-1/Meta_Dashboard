import { createEntitySlice } from "./sliceHelper.js";
import {
  accountApi,
  getAccountCompaniesApi,
  getAccountCompanyByIdApi,
  createAccountCompanyApi,
  updateAccountCompanyApi,
  deleteAccountCompanyApi,
  bulkDeleteAccountCompaniesApi,
  getAccountTransactionsApi,
  getAccountTransactionByIdApi,
  createAccountTransactionApi,
  updateAccountTransactionApi,
  deleteAccountTransactionApi,
  bulkDeleteAccountTransactionsApi,
  getAccountInvoicesApi,
  getAccountInvoiceByIdApi,
  createAccountInvoiceApi,
  updateAccountInvoiceApi,
  deleteAccountInvoiceApi,
  bulkDeleteAccountInvoicesApi,
} from "../api/endpoints/accountApi.js";

export { accountApi };

export const TRANSACTION_CATEGORIES = {
  Income: ["Product Sales", "Consulting", "Service Fee", "Invoice Payment", "Other"],
  Expense: ["Payroll", "Rent", "Software", "Marketing", "Utilities", "Inventory", "Travel", "Other"],
};

export const formatRs = (amount = 0) => `Rs. ${Number(amount || 0).toLocaleString("en-IN")}`;

export const formatShortDate = (dateStr) => {
  if (!dateStr) return "-";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return String(dateStr);
  return parsed.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

export const getInvoiceTotals = (invoice) => {
  const items = Array.isArray(invoice?.items) ? invoice.items : [];
  const subtotal = items.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.rate) || 0), 0);
  const taxRate = Number(invoice?.taxRate || 0);
  const tax = (subtotal * taxRate) / 100;
  return { subtotal, taxRate, taxAmount: tax, tax, total: subtotal + tax };
};

const matchCompanyId = (rowCompanyId, companyId) => {
  if (!companyId) return true;
  const cid = String(rowCompanyId?._id || rowCompanyId?.id || rowCompanyId || "");
  return cid === String(companyId);
};

export const computeCompanyMetrics = (transactions = [], invoices = [], companyId = null) => {
  const activeTxns = transactions.filter((t) => !t.isDeleted && matchCompanyId(t.companyId, companyId));
  const activeInvs = invoices.filter((i) => !i.isDeleted && matchCompanyId(i.companyId, companyId));

  const totalIncome = activeTxns.filter((t) => t.type === "Income").reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const totalExpense = activeTxns.filter((t) => t.type === "Expense").reduce((s, t) => s + (Number(t.amount) || 0), 0);

  let receivable = 0;
  let overdueCount = 0;
  const today = new Date().toISOString().slice(0, 10);

  activeInvs
    .filter((i) => i.status === "Unpaid")
    .forEach((inv) => {
      receivable += inv.total ?? getInvoiceTotals(inv).total;
      if (inv.dueDate && inv.dueDate < today) overdueCount += 1;
    });

  return {
    totalIncome,
    totalExpense,
    netProfit: totalIncome - totalExpense,
    receivable,
    overdueCount,
    transactionCount: activeTxns.length,
    invoiceCount: activeInvs.length,
  };
};

export const computeMonthlySeries = (transactions = [], monthsCount = 6) => {
  const active = transactions.filter((t) => !t.isDeleted && t.date);
  const map = new Map();
  active.forEach((t) => {
    const key = String(t.date).slice(0, 7);
    if (!map.has(key)) map.set(key, { key, income: 0, expense: 0 });
    const entry = map.get(key);
    if (t.type === "Income") entry.income += Number(t.amount) || 0;
    else entry.expense += Number(t.amount) || 0;
  });

  if (map.size === 0) {
    const now = new Date();
    for (let i = monthsCount - 1; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      map.set(key, { key, income: 0, expense: 0 });
    }
  }

  return Array.from(map.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .slice(-monthsCount)
    .map((m) => {
      const [yr, mo] = m.key.split("-");
      const label = new Date(Number(yr), Number(mo) - 1, 1).toLocaleDateString("en-US", { month: "short" });
      return { ...m, label, net: m.income - m.expense };
    });
};

export const computeExpenseCategories = (transactions = []) => {
  const activeExpenses = transactions.filter((t) => !t.isDeleted && t.type === "Expense");
  const total = activeExpenses.reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const grouped = new Map();
  activeExpenses.forEach((t) => {
    const cat = t.category || "Other";
    grouped.set(cat, (grouped.get(cat) || 0) + (Number(t.amount) || 0));
  });
  return Array.from(grouped.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      pct: total > 0 ? Math.round((amount / total) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
};

const baseAudit = (row) => {
  const id = row.id || (row._id?.$oid ? row._id.$oid : row._id) || "";
  const createdby = row.createdby || row.createdBy || null;
  return {
    ...row,
    _id: row._id?.$oid ? row._id.$oid : row._id || id,
    id: String(id),
    createdby,
    createdBy: createdby,
    accountantBy: row.accountantBy || row.AccountantBy || null,
    isActive: row.isActive !== undefined ? Boolean(row.isActive) : true,
    isDeleted: Boolean(row.isDeleted),
    createdAt: row.createdAt?.$date || row.createdAt || new Date().toISOString(),
    updatedAt: row.updatedAt?.$date || row.updatedAt || new Date().toISOString(),
  };
};

export const normalizeAccountCompany = (c) => {
  if (!c || typeof c !== "object") return c;
  const companyName = c.companyName || c.name || "";
  const totalIncome = Number(c.totalIncome || 0);
  const totalExpense = Number(c.totalExpense || 0);
  const netProfit = c.netProfit !== undefined ? Number(c.netProfit) : totalIncome - totalExpense;
  return {
    ...baseAudit(c),
    companyName,
    name: companyName,
    title: companyName,
    panVat: c.panVat || c.pan || "",
    email: c.email || "",
    phone: c.phone || "",
    address: c.address || "",
    description: [c.panVat ? `PAN/VAT: ${c.panVat}` : "", c.address].filter(Boolean).join(" · "),
    transactionCount: Number(c.transactionCount || 0),
    invoiceCount: Number(c.invoiceCount || 0),
    unpaidInvoiceCount: Number(c.unpaidInvoiceCount || 0),
    totalIncome,
    totalExpense,
    netProfit,
    receivable: Number(c.receivable || 0),
  };
};

export const normalizeAccountTransaction = (t) => {
  if (!t || typeof t !== "object") return t;
  const cmpObj = t.companyId && typeof t.companyId === "object" ? t.companyId : null;
  const companyId = cmpObj ? String(cmpObj._id || cmpObj.id || "") : String(t.companyId || "");
  const companyName = cmpObj?.companyName || t.companyName || "-";
  const amount = Number(t.amount || 0);
  const type = t.type === "Expense" ? "Expense" : "Income";
  return {
    ...baseAudit(t),
    companyId,
    companyObj: cmpObj,
    companyName,
    date: t.date || new Date().toISOString().slice(0, 10),
    dateLabel: formatShortDate(t.date),
    type,
    category: t.category || "Other",
    party: t.party || "",
    amount,
    amountLabel: `${type === "Income" ? "+" : "-"}${formatRs(amount)}`,
    notes: t.notes || "",
  };
};

export const normalizeAccountInvoice = (inv) => {
  if (!inv || typeof inv !== "object") return inv;
  const cmpObj = inv.companyId && typeof inv.companyId === "object" ? inv.companyId : null;
  const companyId = cmpObj ? String(cmpObj._id || cmpObj.id || "") : String(inv.companyId || "");
  const companyName = cmpObj?.companyName || inv.companyName || "-";
  const totals = getInvoiceTotals(inv);
  const invoiceNo = inv.invoiceNo || inv.id || "";
  return {
    ...baseAudit(inv),
    companyId,
    companyObj: cmpObj,
    companyName,
    invoiceNo,
    client: inv.client || "",
    date: inv.date || new Date().toISOString().slice(0, 10),
    dateLabel: formatShortDate(inv.date),
    dueDate: inv.dueDate || "",
    dueDateLabel: formatShortDate(inv.dueDate),
    taxRate: Number(inv.taxRate ?? 13),
    status: inv.status === "Paid" ? "Paid" : "Unpaid",
    items: Array.isArray(inv.items) ? inv.items : [],
    notes: inv.notes || "",
    subtotal: Number(inv.subtotal ?? totals.subtotal),
    tax: Number(inv.tax ?? totals.tax),
    total: Number(inv.total ?? totals.total),
    totalLabel: formatRs(inv.total ?? totals.total),
  };
};

const accountCompanyEntity = createEntitySlice({
  name: "accountCompanies",
  itemKey: "companies",
  singular: "accountCompany",
  plural: "accountCompanies",
  api: {
    getAll: getAccountCompaniesApi,
    getById: getAccountCompanyByIdApi,
    create: createAccountCompanyApi,
    update: updateAccountCompanyApi,
    delete: deleteAccountCompanyApi,
    bulkDelete: bulkDeleteAccountCompaniesApi,
  },
  normalizer: normalizeAccountCompany,
});

const accountTransactionEntity = createEntitySlice({
  name: "accountTransactions",
  itemKey: "transactions",
  singular: "accountTransaction",
  plural: "accountTransactions",
  api: {
    getAll: getAccountTransactionsApi,
    getById: getAccountTransactionByIdApi,
    create: createAccountTransactionApi,
    update: updateAccountTransactionApi,
    delete: deleteAccountTransactionApi,
    bulkDelete: bulkDeleteAccountTransactionsApi,
  },
  normalizer: normalizeAccountTransaction,
});

const accountInvoiceEntity = createEntitySlice({
  name: "accountInvoices",
  itemKey: "invoices",
  singular: "accountInvoice",
  plural: "accountInvoices",
  api: {
    getAll: getAccountInvoicesApi,
    getById: getAccountInvoiceByIdApi,
    create: createAccountInvoiceApi,
    update: updateAccountInvoiceApi,
    delete: deleteAccountInvoiceApi,
    bulkDelete: bulkDeleteAccountInvoicesApi,
  },
  normalizer: normalizeAccountInvoice,
});

export const accountCompanySlice = accountCompanyEntity.slice;
export const accountTransactionSlice = accountTransactionEntity.slice;
export const accountInvoiceSlice = accountInvoiceEntity.slice;

export const accountCompanyReducer = accountCompanyEntity.reducer;
export const accountTransactionReducer = accountTransactionEntity.reducer;
export const accountInvoiceReducer = accountInvoiceEntity.reducer;

export const useAccountCompanies = accountCompanyEntity.useHook;
export const useAccountTransactions = accountTransactionEntity.useHook;
export const useAccountInvoices = accountInvoiceEntity.useHook;

export default accountCompanyReducer;
