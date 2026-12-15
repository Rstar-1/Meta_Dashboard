import React from "react";
import MainLayout from "../../../components/layout/sections/MainLayout";
import Button from "../../../components/common/Button";
import Fields from "../../../components/forms/Fields";
import { DEFAULT_PAGE } from "../../../utils/sidebar";
import { STATUS_OPTIONS } from "../../../utils/apiData";
import { showToast } from "../../../utils";
import {
  getInvoiceTotals,
  loadAccountantState,
  saveAccountantState,
} from "./accountantData";
import {
  CompanyFormModal,
  InvoiceFormModal,
  InvoiceViewModal,
  TransactionFormModal,
} from "./AccountantModals";
import {
  AccountantAnalyticsView,
  CompanyBooksView,
  CompanyListView,
} from "./AccountantViews";

const lower = (v) => String(v || "").trim().toLowerCase();
const readVal = (v, fb = "") =>
  typeof v === "string" ? v : v?.target?.value ?? v?.value ?? fb;

const AdminAccountant = () => {
  const accountantPage = React.useMemo(
    () => DEFAULT_PAGE.find((p) => p.path === "/management/accountant") || {},
    [],
  );

  const sections = React.useMemo(() => accountantPage.layout || [], [accountantPage]);
  const [selectedKey, setSelectedKey] = React.useState(() => sections[0]?.name || "company");
  const [companyTab, setCompanyTab] = React.useState("overview");
  const [booksTab, setBooksTab] = React.useState("transactions");
  const [openedCompanyId, setOpenedCompanyId] = React.useState(null);

  const [store, setStore] = React.useState(() => loadAccountantState());
  const { companies, transactions, invoices } = store;

  const [statusFilter, setStatusFilter] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [analyticsCompanyId, setAnalyticsCompanyId] = React.useState(() => {
    const firstActive = loadAccountantState().companies.find((c) => !c.isDeleted);
    return firstActive?.id || "all";
  });

  // Modal states
  const [companyModal, setCompanyModal] = React.useState({ open: false, item: null });
  const [txnModalOpen, setTxnModalOpen] = React.useState(false);
  const [invoiceModalOpen, setInvoiceModalOpen] = React.useState(false);
  const [viewingInvoice, setViewingInvoice] = React.useState(null);

  React.useEffect(() => {
    saveAccountantState(store);
  }, [store]);

  const activeSection = React.useMemo(
    () => sections.find((s) => s.name === selectedKey) || sections[0] || {},
    [sections, selectedKey],
  );

  const isAnalytics = lower(activeSection.name) === "analytics";
  const isTrashTab = lower(companyTab) === "trash";

  const activeCompanies = React.useMemo(
    () => companies.filter((c) => !c.isDeleted),
    [companies],
  );

  const openedCompany = React.useMemo(
    () => (openedCompanyId ? activeCompanies.find((c) => c.id === openedCompanyId) || null : null),
    [activeCompanies, openedCompanyId],
  );

  const resolvedAnalyticsCompanyId = React.useMemo(() => {
    if (analyticsCompanyId === "all") return "all";
    if (activeCompanies.some((c) => c.id === analyticsCompanyId)) return analyticsCompanyId;
    return activeCompanies[0]?.id || "all";
  }, [analyticsCompanyId, activeCompanies]);

  const filteredCompanies = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return companies.filter((c) => {
      if (Boolean(c.isDeleted) !== isTrashTab) return false;
      if (!isTrashTab && statusFilter !== "all") {
        const active = c.isActive !== false;
        if (statusFilter === "Active" && !active) return false;
        if (statusFilter === "Inactive" && active) return false;
      }
      if (!q) return true;
      return [c.companyName, c.panVat, c.email, c.phone, c.address]
        .some((val) => String(val || "").toLowerCase().includes(q));
    });
  }, [companies, isTrashTab, statusFilter, searchQuery]);

  const companyInvoices = React.useMemo(
    () => (openedCompany ? invoices.filter((inv) => inv.companyId === openedCompany.id) : []),
    [invoices, openedCompany],
  );

  const nextInvoiceNo = React.useMemo(() => {
    const maxNum = invoices.reduce((max, inv) => {
      const m = String(inv.invoiceNo || "").match(/(\d+)$/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0);
    return `INV-${String(maxNum + 1).padStart(3, "0")}`;
  }, [invoices]);

  // Sidebar & Tab configs
  const sidebarItems = React.useMemo(
    () =>
      sections.map((s) => ({
        key: s.name,
        name: s.layoutSidebar || s.title || s.name,
        icon: s.icon || "Box",
      })),
    [sections],
  );

  const tabs = React.useMemo(() => {
    if (isAnalytics) return [];
    if (openedCompany) {
      return [
        { name: "Transactions", value: "transactions", icon: "Box" },
        { name: `Invoices (${companyInvoices.length})`, value: "invoices", icon: "Box" },
      ];
    }
    return (activeSection.tabs || []).map((t) => ({
      name: t.title || t.name,
      value: lower(t.name),
      icon: t.icon || "Box",
    }));
  }, [isAnalytics, openedCompany, companyInvoices.length, activeSection]);

  const handleSidebarClick = React.useCallback(
    (item) => {
      const next = sections.find((s) => s.name === (item?.key || item?.name));
      setSelectedKey(next?.name || "company");
      setOpenedCompanyId(null);
      setCompanyTab("overview");
      setBooksTab("transactions");
    },
    [sections],
  );

  const handleTabChange = React.useCallback(
    (val) => {
      if (openedCompany) setBooksTab(val);
      else setCompanyTab(val);
    },
    [openedCompany],
  );

  // Company CRUD
  const handleSaveCompany = React.useCallback((payload) => {
    setStore((prev) => {
      if (payload.id) {
        return {
          ...prev,
          companies: prev.companies.map((c) => (c.id === payload.id ? { ...c, ...payload } : c)),
        };
      }
      const newCompany = {
        ...payload,
        id: `cmp-${Date.now()}`,
        isDeleted: false,
        createdAt: new Date().toISOString(),
      };
      return { ...prev, companies: [newCompany, ...prev.companies] };
    });
    showToast(payload.id ? "Company updated" : "Company added", "success");
  }, []);

  const handleTrashCompany = React.useCallback((company) => {
    setStore((prev) => ({
      ...prev,
      companies: prev.companies.map((c) => (c.id === company.id ? { ...c, isDeleted: true } : c)),
    }));
    showToast(`${company.companyName} moved to trash`, "success");
  }, []);

  const handleRestoreCompany = React.useCallback((company) => {
    setStore((prev) => ({
      ...prev,
      companies: prev.companies.map((c) => (c.id === company.id ? { ...c, isDeleted: false } : c)),
    }));
    showToast(`${company.companyName} restored`, "success");
  }, []);

  const handlePermanentDeleteCompany = React.useCallback((company) => {
    setStore((prev) => ({
      ...prev,
      companies: prev.companies.filter((c) => c.id !== company.id),
      transactions: prev.transactions.filter((t) => t.companyId !== company.id),
      invoices: prev.invoices.filter((inv) => inv.companyId !== company.id),
    }));
    showToast(`${company.companyName} permanently deleted`, "success");
  }, []);

  // Transaction & Invoice actions
  const handleAddTransaction = React.useCallback(
    (txn) => {
      if (!openedCompany) return;
      setStore((prev) => ({
        ...prev,
        transactions: [
          { ...txn, id: `txn-${Date.now()}`, companyId: openedCompany.id },
          ...prev.transactions,
        ],
      }));
      showToast("Transaction added", "success");
    },
    [openedCompany],
  );

  const handleDeleteTransaction = React.useCallback((txnId) => {
    setStore((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== txnId),
    }));
    showToast("Transaction deleted", "success");
  }, []);

  const handleCreateInvoice = React.useCallback(
    (inv) => {
      if (!openedCompany) return;
      setStore((prev) => ({
        ...prev,
        invoices: [
          { ...inv, id: `inv-${Date.now()}`, companyId: openedCompany.id },
          ...prev.invoices,
        ],
      }));
      showToast(`Invoice ${inv.invoiceNo} created`, "success");
    },
    [openedCompany],
  );

  const handleMarkInvoicePaid = React.useCallback((invoiceId) => {
    let paidInvoiceNo = "";
    setStore((prev) => {
      const target = prev.invoices.find((inv) => inv.id === invoiceId);
      if (!target || target.status === "Paid") return prev;
      paidInvoiceNo = target.invoiceNo;
      const { total } = getInvoiceTotals(target);
      const paymentTxn = {
        id: `txn-${Date.now()}`,
        companyId: target.companyId,
        date: new Date().toISOString().slice(0, 10),
        type: "Income",
        category: "Services",
        party: `${target.client} (${target.invoiceNo})`,
        amount: total,
      };
      return {
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === invoiceId ? { ...inv, status: "Paid" } : inv,
        ),
        transactions: [paymentTxn, ...prev.transactions],
      };
    });
    if (paidInvoiceNo) showToast(`${paidInvoiceNo} marked as paid`, "success");
  }, []);

  const handleDeleteInvoice = React.useCallback((invoiceId) => {
    setStore((prev) => ({
      ...prev,
      invoices: prev.invoices.filter((inv) => inv.id !== invoiceId),
    }));
    showToast("Invoice deleted", "success");
  }, []);

  // FilterBar config for Company Overview
  const filterFields = React.useMemo(() => {
    if (isAnalytics || openedCompany || isTrashTab) return [];
    return [
      {
        name: "status",
        type: "select",
        label: "Status",
        options: STATUS_OPTIONS,
        value: statusFilter,
        onChange: (v) => setStatusFilter(readVal(v, "all")),
      },
      {
        name: "search",
        type: "text",
        label: "Search",
        placeholder: "Search company, PAN/VAT, email, address...",
        value: searchQuery,
        onChange: (v) => setSearchQuery(readVal(v, "")),
      },
    ];
  }, [isAnalytics, openedCompany, isTrashTab, statusFilter, searchQuery]);

  // Quick Action in Header
  const quickAction = React.useMemo(() => {
    if (isAnalytics) {
      return (
        <div style={{ minWidth: 210, textAlign: "left" }}>
          <Fields
            type="select"
            value={resolvedAnalyticsCompanyId}
            options={[
              { label: "All companies", value: "all" },
              ...activeCompanies.map((c) => ({ label: c.companyName, value: c.id })),
            ]}
            onChange={(v) => setAnalyticsCompanyId(readVal(v, "all"))}
          />
        </div>
      );
    }

    if (openedCompany) {
      return booksTab === "invoices" ? (
        <Button
          text="+ Create Invoice"
          version="v2"
          bg="primary"
          color="white"
          onClick={() => setInvoiceModalOpen(true)}
        />
      ) : (
        <Button
          text="+ Add Transaction"
          version="v2"
          bg="primary"
          color="white"
          onClick={() => setTxnModalOpen(true)}
        />
      );
    }

    if (!isTrashTab) {
      return (
        <Button
          text="+ Add Company"
          version="v2"
          bg="primary"
          color="white"
          onClick={() => setCompanyModal({ open: true, item: null })}
        />
      );
    }

    return null;
  }, [
    isAnalytics,
    resolvedAnalyticsCompanyId,
    activeCompanies,
    openedCompany,
    booksTab,
    isTrashTab,
  ]);

  const headerTitle = React.useMemo(() => {
    if (openedCompany) {
      return (
        <div>
          <button
            type="button"
            onClick={() => {
              setOpenedCompanyId(null);
              setBooksTab("transactions");
            }}
            className="mini-text text-gray font-400 cursor-pointer border-0 bg-transparent p-0 mb-2 block"
            style={{ lineHeight: "16px" }}
          >
            ← Company
          </button>
          <span className="headmini-text text-dark font-500">{openedCompany.companyName}</span>
        </div>
      );
    }
    return activeSection.title || accountantPage.title;
  }, [openedCompany, activeSection.title, accountantPage.title]);

  const headerSub = React.useMemo(() => {
    if (openedCompany) return "";
    if (isAnalytics) return "Income, expense and profit overview";
    return activeSection.description || accountantPage.description;
  }, [openedCompany, isAnalytics, activeSection.description, accountantPage.description]);

  return (
    <>
      <MainLayout
        showSidebar
        sidebarTitle={accountantPage.title || "Accountant"}
        sidebarItems={sidebarItems}
        selectedSidebarItem={activeSection.name}
        onSidebarItemClick={handleSidebarClick}
        headerIcon={activeSection.icon || accountantPage.icon || "Box"}
        headerTitle={headerTitle}
        headerSub={headerSub}
        quickAction={quickAction}
        entityName="Company"
        showTabControls={!isAnalytics}
        tabs={tabs}
        activeTab={openedCompany ? booksTab : companyTab}
        onTabChange={handleTabChange}
        showFilterBar={filterFields.length > 0}
        filterFields={filterFields}
        hasActiveFilters={statusFilter !== "all" || Boolean(searchQuery.trim())}
        onClearAllFilters={() => {
          setStatusFilter("all");
          setSearchQuery("");
        }}
        showTable={false}
        showModal={false}
      >
        {isAnalytics ? (
          <AccountantAnalyticsView
            companies={companies}
            transactions={transactions}
            invoices={invoices}
            selectedCompanyId={resolvedAnalyticsCompanyId}
            onSelectCompany={setAnalyticsCompanyId}
          />
        ) : openedCompany ? (
          <CompanyBooksView
            company={openedCompany}
            activeTab={booksTab}
            transactions={transactions}
            invoices={invoices}
            onDeleteTransaction={handleDeleteTransaction}
            onViewInvoice={setViewingInvoice}
            onMarkInvoicePaid={handleMarkInvoicePaid}
            onDeleteInvoice={handleDeleteInvoice}
          />
        ) : (
          <CompanyListView
            companies={filteredCompanies}
            transactions={transactions}
            invoices={invoices}
            isTrash={isTrashTab}
            onOpenBooks={(cmp) => {
              setOpenedCompanyId(cmp.id);
              setBooksTab("transactions");
            }}
            onEditCompany={(cmp) => setCompanyModal({ open: true, item: cmp })}
            onTrashCompany={handleTrashCompany}
            onRestoreCompany={handleRestoreCompany}
            onPermanentDeleteCompany={handlePermanentDeleteCompany}
          />
        )}
      </MainLayout>

      <CompanyFormModal
        isOpen={companyModal.open}
        onClose={() => setCompanyModal({ open: false, item: null })}
        editingCompany={companyModal.item}
        onSave={handleSaveCompany}
      />

      <TransactionFormModal
        isOpen={txnModalOpen}
        onClose={() => setTxnModalOpen(false)}
        companyName={openedCompany?.companyName}
        onSave={handleAddTransaction}
      />

      <InvoiceFormModal
        isOpen={invoiceModalOpen}
        onClose={() => setInvoiceModalOpen(false)}
        companyName={openedCompany?.companyName}
        nextInvoiceNo={nextInvoiceNo}
        onSave={handleCreateInvoice}
      />

      <InvoiceViewModal
        invoice={viewingInvoice}
        company={openedCompany}
        onClose={() => setViewingInvoice(null)}
      />
    </>
  );
};

export default React.memo(AdminAccountant);
