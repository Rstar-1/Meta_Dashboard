import React from "react";
import Modal from "../../../components/common/Modal";
import Button from "../../../components/common/Button";
import Badge from "../../../components/common/Badge";
import Fields from "../../../components/forms/Fields";
import {
  TRANSACTION_CATEGORIES,
  formatRs,
  formatShortDate,
  getInvoiceTotals,
} from "./accountantData";

const readVal = (v, fallback = "") => {
  if (v === null || v === undefined) return fallback;
  if (typeof v === "string" || typeof v === "number") return String(v);
  return String(v?.target?.value ?? v?.value ?? fallback);
};

const getTodayIso = () => new Date().toISOString().slice(0, 10);

const addDaysIso = (dateStr, days = 30) => {
  const base = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return getTodayIso();
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
};

export const CompanyFormModal = React.memo(({ isOpen, onClose, editingCompany, onSave }) => {
  const [form, setForm] = React.useState({
    companyName: "",
    panVat: "",
    status: "Active",
    email: "",
    phone: "",
    address: "",
  });
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (!isOpen) return;
    setError("");
    if (editingCompany) {
      setForm({
        companyName: editingCompany.companyName || "",
        panVat: editingCompany.panVat || "",
        status: editingCompany.isActive !== false ? "Active" : "Inactive",
        email: editingCompany.email || "",
        phone: editingCompany.phone || "",
        address: editingCompany.address || "",
      });
    } else {
      setForm({
        companyName: "",
        panVat: "",
        status: "Active",
        email: "",
        phone: "",
        address: "",
      });
    }
  }, [isOpen, editingCompany]);

  const setField = (key) => (val) => {
    const nextVal = readVal(val);
    setForm((prev) => ({ ...prev, [key]: nextVal }));
    if (key === "companyName" && error) setError("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = form.companyName.trim();
    if (!trimmedName) {
      setError("Company name is required");
      return;
    }
    onSave({
      ...(editingCompany || {}),
      companyName: trimmedName,
      panVat: form.panVat.trim(),
      isActive: form.status !== "Inactive",
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingCompany ? "Edit Company" : "Add Company"}
      size="md"
      footer={null}
    >
      <form onSubmit={handleSubmit} className="py-8 flex flex-column gap-12">
        <Fields
          type="text"
          label="Company name *"
          placeholder="e.g. Himalayan Tech Pvt. Ltd."
          value={form.companyName}
          onChange={setField("companyName")}
          error={error}
        />

        <div className="grid-cols-2 sm-grid-cols-1 gap-12">
          <Fields
            type="text"
            label="PAN / VAT no."
            placeholder="e.g. 601234567"
            value={form.panVat}
            onChange={setField("panVat")}
          />
          <Fields
            type="select"
            label="Status"
            value={form.status}
            options={[
              { label: "Active", value: "Active" },
              { label: "Inactive", value: "Inactive" },
            ]}
            onChange={setField("status")}
          />
        </div>

        <div className="grid-cols-2 sm-grid-cols-1 gap-12">
          <Fields
            type="email"
            label="Email"
            placeholder="e.g. accounts@company.com"
            value={form.email}
            onChange={setField("email")}
          />
          <Fields
            type="tel"
            label="Phone"
            placeholder="e.g. 9801112233"
            value={form.phone}
            onChange={setField("phone")}
          />
        </div>

        <Fields
          type="text"
          label="Address"
          placeholder="e.g. Baneshwor, Kathmandu"
          value={form.address}
          onChange={setField("address")}
        />

        <div className="flex items-center justify-end gap-8 mt-8 pt-10 bordh">
          <Button
            text="Cancel"
            version="v2"
            variant="outline"
            border="#cbd5e1"
            color="dark"
            onClick={onClose}
          />
          <Button
            type="submit"
            text="Save"
            version="v2"
            bg="primary"
            color="white"
          />
        </div>
      </form>
    </Modal>
  );
});
CompanyFormModal.displayName = "CompanyFormModal";

export const TransactionFormModal = React.memo(({ isOpen, onClose, companyName, onSave }) => {
  const [form, setForm] = React.useState({
    type: "Expense",
    date: getTodayIso(),
    category: "Supplies",
    party: "",
    amount: "",
  });
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (!isOpen) return;
    setError("");
    setForm({
      type: "Expense",
      date: getTodayIso(),
      category: TRANSACTION_CATEGORIES.Expense[0],
      party: "",
      amount: "",
    });
  }, [isOpen]);

  const categories = TRANSACTION_CATEGORIES[form.type] || TRANSACTION_CATEGORIES.Expense;

  const handleTypeChange = (val) => {
    const nextType = readVal(val, "Expense");
    const nextCats = TRANSACTION_CATEGORIES[nextType] || [];
    setForm((prev) => ({
      ...prev,
      type: nextType,
      category: nextCats.includes(prev.category) ? prev.category : nextCats[0] || "Other",
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericAmount = Number(form.amount);
    if (!form.date) {
      setError("Please select a transaction date");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Please enter a valid amount greater than 0");
      return;
    }
    onSave({
      type: form.type,
      date: form.date,
      category: form.category || "Other",
      party: form.party.trim() || "—",
      amount: Math.round(numericAmount),
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={companyName ? `Add Transaction — ${companyName}` : "Add Transaction"}
      size="md"
      footer={null}
    >
      <form onSubmit={handleSubmit} className="py-8 flex flex-column gap-12">
        <div className="grid-cols-2 sm-grid-cols-1 gap-12">
          <Fields
            type="select"
            label="Type"
            value={form.type}
            options={[
              { label: "Income", value: "Income" },
              { label: "Expense", value: "Expense" },
            ]}
            onChange={handleTypeChange}
          />
          <Fields
            type="date"
            label="Date *"
            value={form.date}
            onChange={(val) => setForm((p) => ({ ...p, date: readVal(val) }))}
          />
        </div>

        <div className="grid-cols-2 sm-grid-cols-1 gap-12">
          <Fields
            type="select"
            label="Category *"
            value={form.category}
            options={categories.map((c) => ({ label: c, value: c }))}
            onChange={(val) => setForm((p) => ({ ...p, category: readVal(val) }))}
          />
          <Fields
            type="number"
            label="Amount (Rs.) *"
            placeholder="e.g. 25000"
            value={form.amount}
            onChange={(val) => {
              setForm((p) => ({ ...p, amount: readVal(val) }));
              if (error) setError("");
            }}
          />
        </div>

        <Fields
          type="text"
          label="Party / note"
          placeholder="e.g. Stationery House, Fonepay, Landlord"
          value={form.party}
          onChange={(val) => setForm((p) => ({ ...p, party: readVal(val) }))}
        />

        {error && <p className="mini-text text-danger">{error}</p>}

        <div className="flex items-center justify-end gap-8 mt-8 pt-10 bordh">
          <Button
            text="Cancel"
            version="v2"
            variant="outline"
            border="#cbd5e1"
            color="dark"
            onClick={onClose}
          />
          <Button
            type="submit"
            text="Save Transaction"
            version="v2"
            bg="primary"
            color="white"
          />
        </div>
      </form>
    </Modal>
  );
});
TransactionFormModal.displayName = "TransactionFormModal";

export const InvoiceFormModal = React.memo(({ isOpen, onClose, companyName, nextInvoiceNo, onSave }) => {
  const [form, setForm] = React.useState({
    invoiceNo: nextInvoiceNo || "INV-001",
    client: "",
    date: getTodayIso(),
    dueDate: addDaysIso(getTodayIso(), 30),
    taxRate: "13",
    items: [{ description: "", qty: 1, rate: "" }],
  });
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (!isOpen) return;
    const today = getTodayIso();
    setError("");
    setForm({
      invoiceNo: nextInvoiceNo || "INV-001",
      client: "",
      date: today,
      dueDate: addDaysIso(today, 30),
      taxRate: "13",
      items: [{ description: "", qty: 1, rate: "" }],
    });
  }, [isOpen, nextInvoiceNo]);

  const updateItem = (idx, key, val) => {
    const nextVal = readVal(val);
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, [key]: nextVal } : it)),
    }));
    if (error) setError("");
  };

  const addItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { description: "", qty: 1, rate: "" }],
    }));
  };

  const removeItem = (idx) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.length > 1 ? prev.items.filter((_, i) => i !== idx) : prev.items,
    }));
  };

  const totals = React.useMemo(() => getInvoiceTotals(form), [form]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.client.trim()) {
      setError("Client name is required");
      return;
    }
    const validItems = form.items
      .map((it) => ({
        description: String(it.description || "").trim(),
        qty: Math.max(1, Number(it.qty) || 1),
        rate: Number(it.rate) || 0,
      }))
      .filter((it) => it.description && it.rate > 0);

    if (!validItems.length) {
      setError("Add at least one line item with description and rate");
      return;
    }

    onSave({
      invoiceNo: form.invoiceNo.trim() || nextInvoiceNo || "INV-001",
      client: form.client.trim(),
      date: form.date || getTodayIso(),
      dueDate: form.dueDate || addDaysIso(form.date || getTodayIso(), 30),
      taxRate: Math.max(0, Number(form.taxRate) || 0),
      status: "Unpaid",
      items: validItems,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={companyName ? `Create Invoice — ${companyName}` : "Create Invoice"}
      size="lg"
      footer={null}
    >
      <form onSubmit={handleSubmit} className="py-8 flex flex-column gap-12">
        <div className="grid-cols-2 sm-grid-cols-1 gap-12">
          <Fields
            type="text"
            label="Invoice No."
            value={form.invoiceNo}
            onChange={(val) => setForm((p) => ({ ...p, invoiceNo: readVal(val) }))}
          />
          <Fields
            type="text"
            label="Client *"
            placeholder="e.g. Nabil Bank"
            value={form.client}
            onChange={(val) => {
              setForm((p) => ({ ...p, client: readVal(val) }));
              if (error) setError("");
            }}
          />
        </div>

        <div className="grid-cols-3 sm-grid-cols-1 gap-12">
          <Fields
            type="date"
            label="Date *"
            value={form.date}
            onChange={(val) => setForm((p) => ({ ...p, date: readVal(val) }))}
          />
          <Fields
            type="date"
            label="Due date *"
            value={form.dueDate}
            onChange={(val) => setForm((p) => ({ ...p, dueDate: readVal(val) }))}
          />
          <Fields
            type="number"
            label="Tax (%)"
            value={form.taxRate}
            onChange={(val) => setForm((p) => ({ ...p, taxRate: readVal(val) }))}
          />
        </div>

        <div className="border-ec rounded-5 p-12 bg-forth">
          <div className="flex items-center justify-between mb-8">
            <p className="mini-text font-600 text-dark">Line items</p>
            <Button
              text="+ Add item"
              version="v0"
              variant="outline"
              border="#cbd5e1"
              color="dark"
              onClick={addItem}
            />
          </div>
          <div className="flex flex-column gap-8">
            {form.items.map((item, idx) => (
              <div
                key={idx}
                className="grid-cols-12 sm-grid-cols-1 gap-8 items-end"
              >
                <div className="col-span-6 sm-col-span-full" style={{ gridColumn: "span 6 / span 6" }}>
                  <Fields
                    type="text"
                    label={idx === 0 ? "Description *" : ""}
                    placeholder="e.g. Website maintenance"
                    value={item.description}
                    onChange={(val) => updateItem(idx, "description", val)}
                  />
                </div>
                <div className="col-span-2 sm-col-span-full" style={{ gridColumn: "span 2 / span 2" }}>
                  <Fields
                    type="number"
                    label={idx === 0 ? "Qty" : ""}
                    value={item.qty}
                    onChange={(val) => updateItem(idx, "qty", val)}
                  />
                </div>
                <div className="col-span-3 sm-col-span-full" style={{ gridColumn: "span 3 / span 3" }}>
                  <Fields
                    type="number"
                    label={idx === 0 ? "Rate (Rs.)" : ""}
                    placeholder="50000"
                    value={item.rate}
                    onChange={(val) => updateItem(idx, "rate", val)}
                  />
                </div>
                <div className="flex items-center justify-end pb-4">
                  <Button
                    icon="Trash"
                    version="icon"
                    bg="light-danger"
                    color="danger"
                    disabled={form.items.length === 1}
                    onClick={() => removeItem(idx)}
                    title="Remove line"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <div style={{ minWidth: 220 }} className="flex flex-column gap-4">
            <div className="flex items-center justify-between mini-text text-gray">
              <span>Subtotal</span>
              <span className="text-dark font-500">{formatRs(totals.subtotal)}</span>
            </div>
            <div className="flex items-center justify-between mini-text text-gray">
              <span>Tax ({totals.taxRate}%)</span>
              <span className="text-dark font-500">{formatRs(totals.taxAmount)}</span>
            </div>
            <div className="flex items-center justify-between small-text font-700 text-dark pt-6 bordh">
              <span>Total</span>
              <span>{formatRs(totals.total)}</span>
            </div>
          </div>
        </div>

        {error && <p className="mini-text text-danger">{error}</p>}

        <div className="flex items-center justify-end gap-8 mt-4 pt-10 bordh">
          <Button
            text="Cancel"
            version="v2"
            variant="outline"
            border="#cbd5e1"
            color="dark"
            onClick={onClose}
          />
          <Button
            type="submit"
            text="Create Invoice"
            version="v2"
            bg="primary"
            color="white"
          />
        </div>
      </form>
    </Modal>
  );
});
InvoiceFormModal.displayName = "InvoiceFormModal";

export const InvoiceViewModal = React.memo(({ invoice, company, onClose }) => {
  if (!invoice) return null;
  const { subtotal, taxRate, taxAmount, total } = getInvoiceTotals(invoice);
  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const isPaid = invoice.status === "Paid";

  return (
    <Modal
      isOpen={Boolean(invoice)}
      onClose={onClose}
      title={`Invoice ${invoice.invoiceNo}`}
      size="lg"
      footer={null}
    >
      <div className="py-12 flex flex-column" style={{ gap: 18 }}>
        {/* Header block */}
        <div className="flex items-start justify-between flex-wrap gap-12 pb-14" style={{ borderBottom: "2px solid var(--dark)" }}>
          <div>
            <h3 className="mid-text font-700 text-dark">{company?.companyName || "Company"}</h3>
            {company?.address && <p className="mini-text text-gray mt-2">{company.address}</p>}
            {(company?.panVat || company?.email) && (
              <p className="mini-text text-gray mt-2">
                {[company?.panVat ? `PAN/VAT: ${company.panVat}` : "", company?.email].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
          <div className="text-right">
            <h3 className="mid-text font-700 text-dark uppercase">INVOICE</h3>
            <p className="small-text font-500 text-dark mt-2">{invoice.invoiceNo}</p>
            <p className="mini-text text-gray mt-2">Date: {formatShortDate(invoice.date)}</p>
            <p className="mini-text text-gray mt-2">Due: {formatShortDate(invoice.dueDate)}</p>
          </div>
        </div>

        {/* Bill to */}
        <div>
          <p className="mini-text text-gray">Bill to</p>
          <p className="small-text font-700 text-dark mt-2">{invoice.client}</p>
        </div>

        {/* Line items table */}
        <div className="border-ec rounded-5 overflow-x-auto">
          <table className="w-full" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "var(--forth)", borderBottom: "1px solid #ececec" }}>
                <th className="px-14 py-10 text-left mini-text font-500 text-gray">Description</th>
                <th className="px-14 py-10 text-right mini-text font-500 text-gray">Qty</th>
                <th className="px-14 py-10 text-right mini-text font-500 text-gray">Rate</th>
                <th className="px-14 py-10 text-right mini-text font-500 text-gray">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => {
                const lineAmount = (Number(item.qty) || 0) * (Number(item.rate) || 0);
                return (
                  <tr key={idx} style={{ borderBottom: idx < items.length - 1 ? "1px solid #ececec" : "none" }}>
                    <td className="px-14 py-12 small-text text-dark">{item.description}</td>
                    <td className="px-14 py-12 small-text text-dark text-right">{item.qty}</td>
                    <td className="px-14 py-12 small-text text-dark text-right">{formatRs(item.rate)}</td>
                    <td className="px-14 py-12 small-text text-dark text-right">{formatRs(lineAmount)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end">
          <div style={{ minWidth: 230 }} className="flex flex-column gap-6">
            <div className="flex items-center justify-between small-text text-dark">
              <span>Subtotal</span>
              <span>{formatRs(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between small-text text-dark pb-6 bordb">
              <span>Tax ({taxRate}%)</span>
              <span>{formatRs(taxAmount)}</span>
            </div>
            <div className="flex items-center justify-between para-text font-700 text-dark">
              <span>Total</span>
              <span>{formatRs(total)}</span>
            </div>
          </div>
        </div>

        {/* Status badge */}
        <div>
          <Badge
            size="sm"
            text={invoice.status || "Unpaid"}
            theme={isPaid ? "success" : "warning"}
          />
        </div>

        {/* Footer */}
        <div className="flex justify-end pt-12 bordh">
          <Button
            text="Close"
            version="v2"
            variant="outline"
            border="#cbd5e1"
            color="dark"
            onClick={onClose}
          />
        </div>
      </div>
    </Modal>
  );
});
InvoiceViewModal.displayName = "InvoiceViewModal";
