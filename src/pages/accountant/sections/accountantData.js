const STORAGE_KEY = "meta_dashboard_accountant_v1";

export const TRANSACTION_CATEGORIES = {
  Income: ["Services", "Consulting", "Sales", "Retainer", "Wholesale", "Other"],
  Expense: ["Salary", "Rent", "Marketing", "Supplies", "Utilities", "Inventory", "Software", "Travel", "Other"],
};

export const INITIAL_COMPANIES = [
  {
    id: "cmp-1",
    companyName: "Himalayan Tech Pvt. Ltd.",
    panVat: "601234567",
    email: "accounts@himalayantech.com",
    phone: "9801112233",
    address: "Baneshwor, Kathmandu",
    isActive: true,
    isDeleted: false,
    createdAt: "2026-06-01T09:00:00.000Z",
  },
  {
    id: "cmp-2",
    companyName: "Everest Retail Co.",
    panVat: "609876543",
    email: "finance@everestretail.com",
    phone: "9812345678",
    address: "Lakeside, Pokhara",
    isActive: true,
    isDeleted: false,
    createdAt: "2026-06-15T09:00:00.000Z",
  },
];

export const INITIAL_TRANSACTIONS = [
  // Himalayan Tech Pvt. Ltd. (Income: 23,10,000 | Expense: 12,10,000 | Net: 11,00,000)
  { id: "txn-101", companyId: "cmp-1", date: "2026-12-10", type: "Expense", category: "Supplies", party: "Stationery House", amount: 18000 },
  { id: "txn-102", companyId: "cmp-1", date: "2026-12-07", type: "Income", category: "Services", party: "Fonepay", amount: 540000 },
  { id: "txn-103", companyId: "cmp-1", date: "2026-11-17", type: "Expense", category: "Rent", party: "Landlord", amount: 45000 },
  { id: "txn-104", companyId: "cmp-1", date: "2026-11-15", type: "Expense", category: "Salary", party: "Staff", amount: 270000 },
  { id: "txn-105", companyId: "cmp-1", date: "2026-11-10", type: "Income", category: "Services", party: "Ncell", amount: 460000 },
  { id: "txn-106", companyId: "cmp-1", date: "2026-10-16", type: "Expense", category: "Utilities", party: "NEA", amount: 12000 },
  { id: "txn-107", companyId: "cmp-1", date: "2026-10-10", type: "Expense", category: "Salary", party: "Staff", amount: 270000 },
  { id: "txn-108", companyId: "cmp-1", date: "2026-10-05", type: "Expense", category: "Marketing", party: "Meta Ads", amount: 30000 },
  { id: "txn-109", companyId: "cmp-1", date: "2026-09-20", type: "Income", category: "Services", party: "Himalayan Bank", amount: 410000 },
  { id: "txn-110", companyId: "cmp-1", date: "2026-08-18", type: "Income", category: "Consulting", party: "Nepal Telecom", amount: 440000 },
  { id: "txn-111", companyId: "cmp-1", date: "2026-08-15", type: "Expense", category: "Salary", party: "Staff", amount: 260000 },
  { id: "txn-112", companyId: "cmp-1", date: "2026-08-05", type: "Expense", category: "Rent", party: "Landlord", amount: 45000 },
  { id: "txn-113", companyId: "cmp-1", date: "2026-06-15", type: "Income", category: "Retainer", party: "WorldLink", amount: 460000 },
  { id: "txn-114", companyId: "cmp-1", date: "2026-06-10", type: "Expense", category: "Salary", party: "Staff", amount: 260000 },

  // Everest Retail Co. (Income: 32,50,000 | Expense: 13,55,000 | Net: 18,95,000)
  { id: "txn-201", companyId: "cmp-2", date: "2026-12-09", type: "Income", category: "Sales", party: "Bhatbhateni Store", amount: 820000 },
  { id: "txn-202", companyId: "cmp-2", date: "2026-12-04", type: "Expense", category: "Inventory", party: "Kathmandu Distributors", amount: 340000 },
  { id: "txn-203", companyId: "cmp-2", date: "2026-11-20", type: "Income", category: "Wholesale", party: "Pokhara Mart", amount: 780000 },
  { id: "txn-204", companyId: "cmp-2", date: "2026-11-12", type: "Expense", category: "Salary", party: "Store Staff", amount: 285000 },
  { id: "txn-205", companyId: "cmp-2", date: "2026-10-22", type: "Income", category: "Sales", party: "Lakeside Outlet", amount: 840000 },
  { id: "txn-206", companyId: "cmp-2", date: "2026-10-14", type: "Expense", category: "Rent", party: "Lakeside Plaza", amount: 160000 },
  { id: "txn-207", companyId: "cmp-2", date: "2026-09-18", type: "Income", category: "Wholesale", party: "Chitwan Traders", amount: 810000 },
  { id: "txn-208", companyId: "cmp-2", date: "2026-09-09", type: "Expense", category: "Inventory", party: "Birgunj Suppliers", amount: 390000 },
  { id: "txn-209", companyId: "cmp-2", date: "2026-08-19", type: "Expense", category: "Marketing", party: "Local Campaigns", amount: 115000 },
  { id: "txn-210", companyId: "cmp-2", date: "2026-08-08", type: "Expense", category: "Utilities", party: "NEA & Internet", amount: 65000 },
];

export const INITIAL_INVOICES = [
  {
    id: "inv-1",
    companyId: "cmp-1",
    invoiceNo: "INV-001",
    client: "Nabil Bank",
    date: "2026-11-25",
    dueDate: "2026-12-25",
    taxRate: 13,
    status: "Unpaid",
    items: [
      { description: "Website maintenance", qty: 3, rate: 50000 },
    ],
  },
  {
    id: "inv-2",
    companyId: "cmp-2",
    invoiceNo: "INV-101",
    client: "Pokhara Grand Hotel",
    date: "2026-11-18",
    dueDate: "2026-12-18",
    taxRate: 13,
    status: "Paid",
    items: [
      { description: "Retail supply batch #42", qty: 4, rate: 45000 },
    ],
  },
];

export const loadAccountantState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        companies: INITIAL_COMPANIES,
        transactions: INITIAL_TRANSACTIONS,
        invoices: INITIAL_INVOICES,
      };
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.companies)) throw new Error("Invalid state");
    return {
      companies: parsed.companies,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : INITIAL_TRANSACTIONS,
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : INITIAL_INVOICES,
    };
  } catch {
    return {
      companies: INITIAL_COMPANIES,
      transactions: INITIAL_TRANSACTIONS,
      invoices: INITIAL_INVOICES,
    };
  }
};

export const saveAccountantState = (state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
};

export const formatRs = (amount, { showSign = false } = {}) => {
  const num = Number(amount) || 0;
  const absFormatted = `Rs. ${Math.abs(num).toLocaleString("en-IN")}`;
  if (showSign) {
    return num < 0 ? `- ${absFormatted}` : `+ ${absFormatted}`;
  }
  return num < 0 ? `- ${absFormatted}` : absFormatted;
};

export const formatShortDate = (dateStr) => {
  if (!dateStr) return "—";
  const d = new Date(`${String(dateStr).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

export const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

export const getInvoiceTotals = (invoice) => {
  const items = Array.isArray(invoice?.items) ? invoice.items : [];
  const subtotal = items.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.rate) || 0), 0);
  const taxRate = Number(invoice?.taxRate ?? 13);
  const taxAmount = Math.round((subtotal * taxRate) / 100);
  const total = subtotal + taxAmount;
  return { subtotal, taxRate, taxAmount, total };
};

export const computeCompanyMetrics = (companyId, transactions = [], invoices = []) => {
  const scopedTxns = companyId === "all" ? transactions : transactions.filter((t) => t.companyId === companyId);
  const scopedInvs = companyId === "all" ? invoices : invoices.filter((inv) => inv.companyId === companyId);

  let totalIncome = 0;
  let totalExpense = 0;
  for (const t of scopedTxns) {
    const amt = Number(t.amount) || 0;
    if (t.type === "Income") totalIncome += amt;
    else totalExpense += amt;
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  let receivable = 0;
  let overdueCount = 0;
  for (const inv of scopedInvs) {
    if (inv.status !== "Paid") {
      receivable += getInvoiceTotals(inv).total;
      if (inv.dueDate && inv.dueDate < todayStr) overdueCount += 1;
    }
  }

  return {
    totalIncome,
    totalExpense,
    netProfit: totalIncome - totalExpense,
    receivable,
    overdueCount,
  };
};

export const computeMonthlySeries = (transactions = [], monthsCount = 6) => {
  const anchorDates = transactions
    .map((t) => new Date(`${String(t.date || "").slice(0, 10)}T00:00:00`))
    .filter((d) => !Number.isNaN(d.getTime()))
    .sort((a, b) => b - a);

  const now = new Date();
  const latest = anchorDates[0] && anchorDates[0] > now ? anchorDates[0] : (anchorDates[0] || now);
  const buckets = [];

  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    const d = new Date(latest.getFullYear(), latest.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", { month: "short" });
    buckets.push({ key, label, income: 0, expense: 0 });
  }

  const bucketMap = Object.fromEntries(buckets.map((b) => [b.key, b]));
  for (const t of transactions) {
    const key = String(t.date || "").slice(0, 7);
    const bucket = bucketMap[key];
    if (!bucket) continue;
    const amt = Number(t.amount) || 0;
    if (t.type === "Income") bucket.income += amt;
    else bucket.expense += amt;
  }

  return buckets;
};

export const computeExpenseCategories = (transactions = []) => {
  const map = {};
  for (const t of transactions) {
    if (t.type !== "Expense") continue;
    const cat = t.category || "Other";
    map[cat] = (map[cat] || 0) + (Number(t.amount) || 0);
  }
  return Object.entries(map)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
};
