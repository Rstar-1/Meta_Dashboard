import React from "react";
import MainLayout from "../../../components/layout/sections/MainLayout";
import Badge from "../../../components/common/Badge";
import Button from "../../../components/common/Button";
import {
  TRANSACTION_CATEGORIES,
  computeCompanyMetrics,
  computeExpenseCategories,
  computeMonthlySeries,
  formatRs,
  useAccountCompanies,
  useAccountInvoices,
  useAccountTransactions,
} from "../../../feature/accountSlice";
import { markAccountInvoicePaidApi } from "../../../api/endpoints/accountApi";
import {
  accountCompanyTrashColumns,
  accountTransactionColumns,
  getAccountInvoiceColumns,
} from "../../../utils/tableColumns";
import { showToast, useCurrentUser } from "../../../utils";
import { InvoiceFormModal, InvoiceViewModal } from "./AccountantModals";

const low = (v) => String(v || "").toLowerCase();
const getId = (it) => String(it?._id || it?.id || "");
const readVal = (v, fb = "all") => (typeof v === "string" ? v : v?.target?.value ?? v?.value ?? fb);
const ALL_TXN_CATEGORIES = Array.from(
  new Set([...TRANSACTION_CATEGORIES.Income, ...TRANSACTION_CATEGORIES.Expense]),
).map((c) => ({ label: c, value: c }));

const formatAxisRs = (val = 0) => {
  const num = Number(val) || 0;
  if (num >= 100000) return `${(num / 100000).toFixed(num % 100000 === 0 ? 0 : 1)}L`;
  if (num >= 1000) return `${Math.round(num / 1000)}k`;
  return String(num);
};

const MonthlyCashFlowChart = React.memo(({ series = [] }) => {
  const [hovered, setHovered] = React.useState(null);
  const w = 520;
  const h = 210;
  const pad = { top: 14, right: 10, bottom: 26, left: 42 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;
  const maxVal = Math.max(10000, ...series.flatMap((m) => [m.income, m.expense]));
  const step = Math.ceil(maxVal / 4 / 1000) * 1000 || 1000;
  const yMax = step * 4;
  const slotW = series.length ? plotW / series.length : plotW;
  const barW = Math.min(20, Math.max(8, (slotW - 14) / 2));

  return (
    <div style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: "auto", display: "block" }}>
        {[0, 1, 2, 3, 4].map((t) => {
          const val = t * step;
          const y = pad.top + plotH - (val / yMax) * plotH;
          return (
            <g key={t}>
              <line x1={pad.left} y1={y} x2={w - pad.right} y2={y} stroke="#eef2f7" strokeWidth="1" />
              <text x={pad.left - 6} y={y + 3} textAnchor="end" fontSize="9.5" fill="#94a3b8">
                {formatAxisRs(val)}
              </text>
            </g>
          );
        })}
        {series.map((m, idx) => {
          const cx = pad.left + idx * slotW + slotW / 2;
          const incH = Math.max(2, (m.income / yMax) * plotH);
          const expH = Math.max(2, (m.expense / yMax) * plotH);
          return (
            <g
              key={m.key}
              style={{ cursor: "pointer" }}
              onMouseEnter={() => setHovered({ idx, ...m })}
              onMouseLeave={() => setHovered(null)}
            >
              <rect x={cx - slotW / 2} y={pad.top} width={slotW} height={plotH} fill={hovered?.idx === idx ? "#f8fafc" : "transparent"} />
              <rect x={cx - barW - 2} y={pad.top + plotH - incH} width={barW} height={incH} rx="3" fill="#22c55e" />
              <rect x={cx + 2} y={pad.top + plotH - expH} width={barW} height={expH} rx="3" fill="#ef4444" />
              <text x={cx} y={h - 6} textAnchor="middle" fontSize="10" fill={hovered?.idx === idx ? "#0f172a" : "#64748b"}>
                {m.label}
              </text>
            </g>
          );
        })}
      </svg>
      {hovered && (
        <div
          className="bg-white border-ec rounded-5 p-8 shadow-sm"
          style={{ position: "absolute", top: 6, right: 8, pointerEvents: "none", minWidth: 165 }}
        >
          <p className="mini-text font-700 text-dark mb-4">{hovered.label} ({hovered.key})</p>
          <p className="mini-text text-success">Income: {formatRs(hovered.income)}</p>
          <p className="mini-text text-danger">Expense: {formatRs(hovered.expense)}</p>
          <p className="mini-text font-600 text-dark mt-2">Net: {formatRs(hovered.net)}</p>
        </div>
      )}
    </div>
  );
});
MonthlyCashFlowChart.displayName = "MonthlyCashFlowChart";

const AccountantKpis = React.memo(({ metrics }) => (
  <div className="grid-cols-4 md-grid-cols-2 sm-grid-cols-1 gap-10 mb-12">
    <div className="bg-white border-ec rounded-5 p-14">
      <p className="mini-text text-gray font-500">Total income</p>
      <h3 className="mid-text font-700 text-success mt-4">{formatRs(metrics.totalIncome)}</h3>
    </div>
    <div className="bg-white border-ec rounded-5 p-14">
      <p className="mini-text text-gray font-500">Total expense</p>
      <h3 className="mid-text font-700 text-danger mt-4">{formatRs(metrics.totalExpense)}</h3>
    </div>
    <div className="bg-white border-ec rounded-5 p-14">
      <p className="mini-text text-gray font-500">Net profit</p>
      <h3 className="mid-text font-700 text-dark mt-4">{formatRs(metrics.netProfit)}</h3>
    </div>
    <div className="bg-white border-ec rounded-5 p-14">
      <p className="mini-text text-gray font-500">Receivable (unpaid)</p>
      <h3 className="mid-text font-700 text-dark mt-4">{formatRs(metrics.receivable)}</h3>
      {metrics.overdueCount > 0 && (
        <p className="mini-text text-danger mt-2">{metrics.overdueCount} overdue</p>
      )}
    </div>
  </div>
));
AccountantKpis.displayName = "AccountantKpis";

const AdminAccountant = ({ pagePath = "/management/accountant", roleScoped = false }) => {
  const { user: currentUser, isAdmin } = useCurrentUser();
  const currentUserId = React.useMemo(
    () => String(currentUser?._id?.$oid || currentUser?._id || currentUser?.id || "").trim(),
    [currentUser],
  );

  const {
    companies: rawCompanies = [],
    loading: cmpLoading,
    getAccountCompanies,
    addAccountCompany,
    editAccountCompany,
    removeAccountCompany,
    bulkRemoveAccountCompanies,
  } = useAccountCompanies();

  const {
    transactions: rawTransactions = [],
    loading: txnLoading,
    getAccountTransactions,
    addAccountTransaction,
    editAccountTransaction,
    removeAccountTransaction,
    bulkRemoveAccountTransactions,
  } = useAccountTransactions();

  const {
    invoices: rawInvoices = [],
    loading: invLoading,
    getAccountInvoices,
    addAccountInvoice,
    editAccountInvoice,
    removeAccountInvoice,
    bulkRemoveAccountInvoices,
  } = useAccountInvoices();

  const [selectedKey, setSelectedKey] = React.useState("company");
  const [activeTab, setActiveTab] = React.useState("Overview");
  const [companyFilter, setCompanyFilter] = React.useState("all");
  const [typeFilter, setTypeFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [invoiceModalState, setInvoiceModalState] = React.useState({ open: false, item: null });
  const [viewingInvoice, setViewingInvoice] = React.useState(null);

  const refreshAll = React.useCallback(() => {
    getAccountCompanies();
    getAccountTransactions();
    getAccountInvoices();
  }, [getAccountCompanies, getAccountTransactions, getAccountInvoices]);

  React.useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  React.useEffect(() => {
    const onRealtime = (e) => {
      const entity = e?.detail?.entityType;
      if (entity === "AccountCompany" || entity === "AccountTransaction" || entity === "AccountInvoice") {
        refreshAll();
      }
    };
    window.addEventListener("realtime-entity-updated", onRealtime);
    return () => window.removeEventListener("realtime-entity-updated", onRealtime);
  }, [refreshAll]);

  const scopeMatches = React.useCallback(
    (row) => {
      if (!roleScoped || isAdmin || !currentUserId) return true;
      const assigned = String(row?.accountantBy?._id || row?.accountantBy?.id || row?.accountantBy || "");
      const creator = String(row?.createdBy?._id || row?.createdBy?.id || row?.createdBy || "");
      return !assigned || assigned === currentUserId || creator === currentUserId;
    },
    [roleScoped, isAdmin, currentUserId],
  );

  const companies = React.useMemo(() => rawCompanies.filter(scopeMatches), [rawCompanies, scopeMatches]);
  const transactions = React.useMemo(() => rawTransactions.filter(scopeMatches), [rawTransactions, scopeMatches]);
  const invoices = React.useMemo(() => rawInvoices.filter(scopeMatches), [rawInvoices, scopeMatches]);

  const activeCompanies = React.useMemo(() => companies.filter((c) => !c.isDeleted), [companies]);
  const activeTransactions = React.useMemo(() => transactions.filter((t) => !t.isDeleted), [transactions]);
  const activeInvoices = React.useMemo(() => invoices.filter((i) => !i.isDeleted), [invoices]);

  const enrichedCompanies = React.useMemo(
    () =>
      companies.map((c) => {
        const m = computeCompanyMetrics(transactions, invoices, getId(c));
        return {
          ...c,
          transactionCount: m.transactionCount || c.transactionCount || 0,
          invoiceCount: m.invoiceCount || c.invoiceCount || 0,
          totalIncome: m.totalIncome,
          totalExpense: m.totalExpense,
          netProfit: m.netProfit,
          receivable: m.receivable,
        };
      }),
    [companies, transactions, invoices],
  );

  const isCompany = selectedKey === "company";
  const isTransactions = selectedKey === "transactions";
  const isInvoices = selectedKey === "invoices";
  const isAnalytics = selectedKey === "analytics";
  const isTrash = low(activeTab) === "trash";

  const openBooks = React.useCallback((company) => {
    setCompanyFilter(getId(company));
    setSelectedKey("transactions");
    setActiveTab("Overview");
  }, []);

  const handleMarkPaid = React.useCallback(async (invoice) => {
    try {
      await markAccountInvoicePaidApi(getId(invoice));
      showToast(`${invoice.invoiceNo} marked as Paid and recorded as Income`, "success");
      refreshAll();
    } catch (err) {
      showToast(err?.message || "Failed to mark invoice paid", "error");
    }
  }, [refreshAll]);

  const handleDeleteRecord = React.useCallback(
    async (entity, row) => {
      const id = getId(row);
      if (!id) return;
      const perm = Boolean(row?.isDeleted);
      try {
        if (entity === "company") await removeAccountCompany(id, perm);
        else if (entity === "transaction") await removeAccountTransaction(id, perm);
        else await removeAccountInvoice(id, perm);
        showToast(`${perm ? "Permanently deleted" : "Moved to trash"}!`, "success");
        refreshAll();
      } catch (err) {
        showToast(err?.message || "Failed to delete record", "error");
      }
    },
    [removeAccountCompany, removeAccountTransaction, removeAccountInvoice, refreshAll],
  );

  const invoiceColumns = React.useMemo(
    () =>
      getAccountInvoiceColumns({
        renderStatus: (row) => (
          <Badge size="sm" theme={row.status === "Paid" ? "success" : "danger"} text={row.status} />
        ),
        renderInvoiceActions: (row) => (
          <div className="flex items-center gap-4">
            <Button text="View" version="v0" variant="outline" border="#cbd5e1" color="dark" onClick={() => setViewingInvoice(row)} />
            {!row.isDeleted && row.status === "Unpaid" && (
              <Button text="Mark paid" version="v0" bg="light-success" color="success" onClick={() => handleMarkPaid(row)} />
            )}
            {!row.isDeleted && (
              <Button icon="Edit" version="icon" bg="light-primary" color="primary" title="Edit invoice" onClick={() => setInvoiceModalState({ open: true, item: row })} />
            )}
            <Button icon="Trash" version="icon" bg="light-danger" color="danger" title={row.isDeleted ? "Delete permanently" : "Move to trash"} onClick={() => handleDeleteRecord("invoice", row)} />
          </div>
        ),
      }),
    [handleMarkPaid, handleDeleteRecord],
  );

  const companyOptions = React.useMemo(
    () => activeCompanies.map((c) => ({ label: c.companyName, value: getId(c) })),
    [activeCompanies],
  );

  const formFields = React.useMemo(() => {
    if (isCompany) {
      return [
        { name: "companyName", label: "Company Name", type: "text", required: true, placeholder: "e.g. Himalayan Tech Pvt. Ltd." },
        { name: "panVat", label: "PAN / VAT", type: "text", placeholder: "e.g. 601234567" },
        { name: "email", label: "Email", type: "email", placeholder: "accounts@company.com" },
        { name: "phone", label: "Phone", type: "text", placeholder: "9801112233" },
        { name: "address", label: "Address", type: "text", placeholder: "Baneshwor, Kathmandu" },
      ];
    }
    if (isTransactions) {
      return [
        {
          name: "companyId",
          label: "Company",
          type: "select",
          required: true,
          ...(companyFilter !== "all" ? { defaultValue: companyFilter } : {}),
          options: companyOptions,
        },
        { name: "type", label: "Type", type: "select", required: true, defaultValue: "Income", options: [{ label: "Income", value: "Income" }, { label: "Expense", value: "Expense" }] },
        { name: "date", label: "Date", type: "date", required: true, defaultValue: new Date().toISOString().slice(0, 10) },
        { name: "category", label: "Category", type: "select", required: true, options: ALL_TXN_CATEGORIES },
        { name: "party", label: "Party / Note", type: "text", required: true, placeholder: "e.g. Stationery House, Fonepay" },
        { name: "amount", label: "Amount (Rs.)", type: "number", required: true, placeholder: "e.g. 25000" },
      ];
    }
    return [];
  }, [isCompany, isTransactions, companyOptions, companyFilter]);

  const onSubmitForm = React.useCallback(
    async (fd, editingItem) => {
      const id = getId(editingItem);
      const scopeExtra = roleScoped && !isAdmin && currentUserId ? { accountantBy: currentUserId } : {};
      try {
        if (isCompany) {
          await (id ? editAccountCompany(id, fd) : addAccountCompany({ ...fd, ...scopeExtra }));
          showToast(`Company ${id ? "updated" : "created"} successfully!`, "success");
        } else if (isTransactions) {
          const payload = { ...fd, amount: Math.max(0, Number(fd.amount) || 0), ...scopeExtra };
          await (id ? editAccountTransaction(id, payload) : addAccountTransaction(payload));
          showToast(`Transaction ${id ? "updated" : "added"} successfully!`, "success");
        }
        refreshAll();
      } catch (err) {
        showToast(err?.message || "Failed to save record", "error");
      }
    },
    [isCompany, isTransactions, roleScoped, isAdmin, currentUserId, addAccountCompany, editAccountCompany, addAccountTransaction, editAccountTransaction, refreshAll],
  );

  const handleSaveInvoiceModal = React.useCallback(
    async (payload, editingInvoice) => {
      const id = getId(editingInvoice);
      const scopeExtra = roleScoped && !isAdmin && currentUserId ? { accountantBy: currentUserId } : {};
      try {
        await (id ? editAccountInvoice(id, payload) : addAccountInvoice({ ...payload, ...scopeExtra }));
        showToast(`Invoice ${id ? "updated" : "created"} successfully!`, "success");
        refreshAll();
      } catch (err) {
        showToast(err?.message || "Failed to save invoice", "error");
      }
    },
    [roleScoped, isAdmin, currentUserId, addAccountInvoice, editAccountInvoice, refreshAll],
  );

  const onBulkDelete = React.useCallback(
    async (ids, permanent) => {
      try {
        const body = { ids, permanent: Boolean(permanent) };
        if (isCompany) await bulkRemoveAccountCompanies(body);
        else if (isTransactions) await bulkRemoveAccountTransactions(body);
        else if (isInvoices) await bulkRemoveAccountInvoices(body);
        showToast(`${ids.length} item(s) ${permanent ? "permanently deleted" : "moved to trash"}!`, "success");
        refreshAll();
      } catch (err) {
        showToast(err?.message || "Bulk delete failed", "error");
      }
    },
    [isCompany, isTransactions, isInvoices, bulkRemoveAccountCompanies, bulkRemoveAccountTransactions, bulkRemoveAccountInvoices, refreshAll],
  );

  const filteredTransactions = React.useMemo(
    () =>
      transactions.filter((t) => {
        if (Boolean(t.isDeleted) !== isTrash) return false;
        if (companyFilter !== "all" && t.companyId !== companyFilter) return false;
        if (typeFilter !== "all" && t.type !== typeFilter) return false;
        return true;
      }),
    [transactions, isTrash, companyFilter, typeFilter],
  );

  const filteredInvoices = React.useMemo(
    () =>
      invoices.filter((i) => {
        if (Boolean(i.isDeleted) !== isTrash) return false;
        if (companyFilter !== "all" && i.companyId !== companyFilter) return false;
        if (statusFilter !== "all" && i.status !== statusFilter) return false;
        return true;
      }),
    [invoices, isTrash, companyFilter, statusFilter],
  );

  const overallMetrics = React.useMemo(() => computeCompanyMetrics(transactions, invoices), [transactions, invoices]);
  const monthlySeries = React.useMemo(() => computeMonthlySeries(transactions), [transactions]);
  const expenseCategories = React.useMemo(() => computeExpenseCategories(transactions), [transactions]);

  const filterFields = React.useMemo(() => {
    if (isCompany || isAnalytics) return [];
    const list = [
      {
        name: "companyId",
        type: "select",
        label: "Company",
        value: companyFilter,
        onChange: (v) => setCompanyFilter(readVal(v)),
        options: [{ label: "All Companies", value: "all" }, ...companyOptions],
      },
    ];
    if (isTransactions) {
      list.push({
        name: "type",
        type: "select",
        label: "Type",
        value: typeFilter,
        onChange: (v) => setTypeFilter(readVal(v)),
        options: [{ label: "All Types", value: "all" }, { label: "Income", value: "Income" }, { label: "Expense", value: "Expense" }],
      });
    } else if (isInvoices) {
      list.push({
        name: "status",
        type: "select",
        label: "Status",
        value: statusFilter,
        onChange: (v) => setStatusFilter(readVal(v)),
        options: [{ label: "All Status", value: "all" }, { label: "Paid", value: "Paid" }, { label: "Unpaid", value: "Unpaid" }],
      });
    }
    return list;
  }, [isCompany, isAnalytics, isTransactions, isInvoices, companyFilter, companyOptions, typeFilter, statusFilter]);

  const renderCompanyCardBody = React.useCallback(
    (item) => {
      const contact = [item.email, item.phone].filter(Boolean).join(" · ");
      return (
        <div className="mt-8 flex flex-column gap-8">
          {contact && <p className="mini-text text-gray line-clamp1">{contact}</p>}
          <p className="mini-text text-dark font-600 line-clamp1">Net Balance: {formatRs(item.netProfit)}</p>
          <div className="flex items-center gap-6">
            <Badge size="sm" theme="info" text={`${item.transactionCount || 0} Transactions`} />
            <Badge size="sm" theme="success" text={`${item.invoiceCount || 0} Invoices`} />
          </div>
          <div onClick={(e) => e.stopPropagation()} className="mt-4">
            <Button text="Open books" version="v2" bg="primary" color="white" onClick={() => openBooks(item)} />
          </div>
        </div>
      );
    },
    [openBooks],
  );

  const invoiceQuickAction = isInvoices && !isTrash ? (
    <Button
      text="Create Invoice"
      version="v2"
      bg="primary"
      variant="outline"
      border="primary"
      color="white"
      onClick={() => setInvoiceModalState({ open: true, item: null })}
    />
  ) : undefined;

  return (
    <>
      <MainLayout
        pagePath={pagePath}
        showSidebar
        selectedSidebarItem={selectedKey}
        onSidebarItemClick={(item) => {
          setSelectedKey(item?.key || "company");
          setActiveTab("Overview");
        }}
        sidebarCounts={{
          company: activeCompanies.length,
          transactions: activeTransactions.length,
          invoices: activeInvoices.length,
        }}
        quickAction={invoiceQuickAction}
        showTabControls={!isAnalytics}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        tabCounts={{
          overview: isCompany ? activeCompanies.length : isTransactions ? filteredTransactions.length : filteredInvoices.length,
          trash: isCompany
            ? companies.filter((c) => c.isDeleted).length
            : isTransactions
              ? transactions.filter((t) => t.isDeleted).length
              : invoices.filter((i) => i.isDeleted).length,
        }}
        filterFields={filterFields}
        showFilterBar={filterFields.length > 0}
        filterDescription={
          isTransactions
            ? "Filter transactions by company or type"
            : isInvoices
              ? "Filter invoices by company or status"
              : "Filter companies by status or search keywords"
        }
        hasActiveFilters={companyFilter !== "all" || typeFilter !== "all" || statusFilter !== "all"}
        onClearAllFilters={() => { setCompanyFilter("all"); setTypeFilter("all"); setStatusFilter("all"); }}
        entityName={isCompany ? "Company" : isTransactions ? "Transaction" : "Invoice"}
        addBtnText={isCompany ? "Add Company" : "Add Transaction"}
        itemName={isCompany ? "companies" : isTransactions ? "transactions" : "invoices"}
        showAddButton={!isAnalytics && !isInvoices}
        data={isCompany ? enrichedCompanies : isTransactions ? filteredTransactions : filteredInvoices}
        columns={isCompany ? accountCompanyTrashColumns : isTransactions ? accountTransactionColumns : invoiceColumns}
        loading={isCompany ? cmpLoading : isTransactions ? txnLoading : invLoading}
        showCards={isCompany && !isTrash}
        renderCardBody={renderCompanyCardBody}
        onCardClick={isCompany && !isTrash ? openBooks : undefined}
        showTable={!isAnalytics && (!isCompany || isTrash)}
        maxVisibleColumns={7}
        formFields={formFields}
        onSubmitForm={onSubmitForm}
        onDelete={(row) => handleDeleteRecord(isCompany ? "company" : isTransactions ? "transaction" : "invoice", row)}
        onBulkDelete={onBulkDelete}
        tableTitle={
          isTrash
            ? `Deleted ${isCompany ? "Companies" : isTransactions ? "Transactions" : "Invoices"}`
            : isTransactions
              ? "Transactions Ledger"
              : "Invoices"
        }
      >
        {isAnalytics && (
          <div className="flex flex-column gap-14">
            <AccountantKpis metrics={overallMetrics} />
            <div className="grid-cols-12 md-grid-cols-1 gap-12">
              <div className="bg-white border-ec rounded-5 p-16" style={{ gridColumn: "span 7 / span 7" }}>
                <div className="flex items-center justify-between gap-8 mb-10">
                  <h4 className="small-text font-600 text-dark">Income vs Expense (Monthly)</h4>
                  <div className="flex items-center gap-12 mini-text text-gray">
                    <span className="flex items-center gap-4">
                      <span style={{ width: 9, height: 9, borderRadius: 2, background: "#22c55e", display: "inline-block" }} /> Income
                    </span>
                    <span className="flex items-center gap-4">
                      <span style={{ width: 9, height: 9, borderRadius: 2, background: "#ef4444", display: "inline-block" }} /> Expense
                    </span>
                  </div>
                </div>
                <MonthlyCashFlowChart series={monthlySeries} />
              </div>

              <div className="bg-white border-ec rounded-5 p-16" style={{ gridColumn: "span 5 / span 5" }}>
                <h4 className="small-text font-600 text-dark mb-12">Expense Categories</h4>
                <div className="flex flex-column gap-10">
                  {expenseCategories.length === 0 ? (
                    <p className="mini-text text-gray">No expenses recorded yet.</p>
                  ) : (
                    expenseCategories.map((cat) => (
                      <div key={cat.category} className="flex flex-column gap-4">
                        <div className="flex items-center justify-between mini-text">
                          <span className="text-dark font-500">{cat.category}</span>
                          <span className="text-gray font-500">{formatRs(cat.amount)} ({cat.pct}%)</span>
                        </div>
                        <div className="w-full rounded-5 overflow-hidden" style={{ height: 6, background: "#eef2f7" }}>
                          <div style={{ width: `${cat.pct}%`, height: "100%", background: "#0f172a", borderRadius: 4 }} />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white border-ec rounded-5 p-14">
              <h4 className="small-text font-600 text-dark mb-10">Company Financial Breakdown</h4>
              <div className="flex flex-column gap-6">
                {activeCompanies.map((cmp) => {
                  const m = computeCompanyMetrics(transactions, invoices, getId(cmp));
                  return (
                    <div
                      key={getId(cmp)}
                      onClick={() => openBooks(cmp)}
                      className="grid-cols-5 sm-grid-cols-2 gap-10 items-center p-10 rounded-5 bordb cursor-pointer"
                    >
                      <span className="small-text font-600 text-dark">{cmp.companyName}</span>
                      <span className="small-text font-500 text-success">Income: {formatRs(m.totalIncome)}</span>
                      <span className="small-text font-500 text-danger">Expense: {formatRs(m.totalExpense)}</span>
                      <span className="small-text font-600 text-dark">Net: {formatRs(m.netProfit)}</span>
                      <span className="small-text text-gray text-right">Unpaid: {formatRs(m.receivable)}</span>
                    </div>
                  );
                })}
                {activeCompanies.length === 0 && (
                  <p className="mini-text text-gray text-center p-12">No companies available.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </MainLayout>

      <InvoiceFormModal
        isOpen={invoiceModalState.open}
        onClose={() => setInvoiceModalState({ open: false, item: null })}
        companies={activeCompanies}
        defaultCompanyId={companyFilter !== "all" ? companyFilter : ""}
        editingInvoice={invoiceModalState.item}
        onSave={handleSaveInvoiceModal}
      />

      <InvoiceViewModal
        invoice={viewingInvoice}
        company={activeCompanies.find((c) => getId(c) === viewingInvoice?.companyId)}
        onClose={() => setViewingInvoice(null)}
        onMarkPaid={handleMarkPaid}
      />
    </>
  );
};

export default React.memo(AdminAccountant);
