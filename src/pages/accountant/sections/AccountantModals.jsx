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
} from "../../../feature/accountSlice";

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

const TransactionFormInner = ({ companyName, companies = [], defaultCompanyId = "", onSave, onClose }) => {
  const firstCompanyId = defaultCompanyId || String(companies[0]?._id || companies[0]?.id || "");
  const [form, setForm] = React.useState({
    companyId: firstCompanyId,
    type: "Expense",
    date: getTodayIso(),
    category: TRANSACTION_CATEGORIES.Expense[0],
    party: "",
    amount: "",
    notes: "",
  });
  const [error, setError] = React.useState("");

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
    if (!form.companyId) return setError("Please select a company");
    if (!form.date) return setError("Please select a transaction date");
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return setError("Please enter a valid amount greater than 0");
    onSave({
      companyId: form.companyId,
      type: form.type,
      date: form.date,
      category: form.category || "Other",
      party: form.party.trim() || "—",
      amount: Math.round(numericAmount),
      notes: form.notes.trim(),
    });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="py-8 flex flex-column gap-12">
      {!companyName && companies.length > 0 && (
        <Fields
          type="select"
          label="Company *"
          value={form.companyId}
          options={companies.map((c) => ({ label: c.companyName, value: String(c._id || c.id) }))}
          onChange={(val) => setForm((p) => ({ ...p, companyId: readVal(val) }))}
        />
      )}
      <div className="grid-cols-2 sm-grid-cols-1 gap-12">
        <Fields
          type="select"
          label="Type"
          value={form.type}
          options={[{ label: "Income", value: "Income" }, { label: "Expense", value: "Expense" }]}
          onChange={handleTypeChange}
        />
        <Fields type="date" label="Date *" value={form.date} onChange={(val) => setForm((p) => ({ ...p, date: readVal(val) }))} />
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
          onChange={(val) => { setForm((p) => ({ ...p, amount: readVal(val) })); if (error) setError(""); }}
        />
      </div>
      <Fields
        type="text"
        label="Party / Note *"
        placeholder="e.g. Stationery House, Fonepay, Landlord"
        value={form.party}
        onChange={(val) => setForm((p) => ({ ...p, party: readVal(val) }))}
      />
      {error && <p className="mini-text text-danger">{error}</p>}
      <div className="flex items-center justify-end gap-8 mt-8 pt-10 bordh">
        <Button text="Cancel" version="v2" variant="outline" border="#cbd5e1" color="dark" onClick={onClose} />
        <Button type="submit" text="Save Transaction" version="v2" bg="primary" color="white" />
      </div>
    </form>
  );
};

export const TransactionFormModal = React.memo(({ isOpen, onClose, companyName, companies = [], defaultCompanyId = "", onSave }) => (
  <Modal isOpen={isOpen} onClose={onClose} title={companyName ? `Add Transaction — ${companyName}` : "Add Transaction"} size="md" footer={null}>
    {isOpen && (
      <TransactionFormInner
        key={`${defaultCompanyId || "any"}`}
        companyName={companyName}
        companies={companies}
        defaultCompanyId={defaultCompanyId}
        onSave={onSave}
        onClose={onClose}
      />
    )}
  </Modal>
));
TransactionFormModal.displayName = "TransactionFormModal";

const InvoiceFormInner = ({ companyName, companies = [], defaultCompanyId = "", editingInvoice = null, nextInvoiceNo, onSave, onClose }) => {
  const firstCompanyId = editingInvoice?.companyId || defaultCompanyId || String(companies[0]?._id || companies[0]?.id || "");
  const today = getTodayIso();
  const [form, setForm] = React.useState({
    companyId: firstCompanyId,
    invoiceNo: editingInvoice?.invoiceNo || nextInvoiceNo || "",
    client: editingInvoice?.client || "",
    date: editingInvoice?.date || today,
    dueDate: editingInvoice?.dueDate || addDaysIso(today, 30),
    taxRate: String(editingInvoice?.taxRate ?? 13),
    status: editingInvoice?.status || "Unpaid",
    items: editingInvoice?.items?.length ? editingInvoice.items : [{ description: "", qty: 1, rate: "" }],
  });
  const [error, setError] = React.useState("");

  const updateItem = (idx, key, val) => {
    const nextVal = readVal(val);
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, [key]: nextVal } : it)),
    }));
    if (error) setError("");
  };

  const totals = React.useMemo(() => getInvoiceTotals(form), [form]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.companyId) return setError("Please select a company");
    if (!form.client.trim()) return setError("Client name is required");
    const validItems = form.items
      .map((it) => ({
        description: String(it.description || "").trim(),
        qty: Math.max(1, Number(it.qty) || 1),
        rate: Number(it.rate) || 0,
      }))
      .filter((it) => it.description && it.rate > 0);
    if (!validItems.length) return setError("Add at least one line item with description and rate");

    onSave(
      {
        companyId: form.companyId,
        ...(form.invoiceNo.trim() ? { invoiceNo: form.invoiceNo.trim() } : {}),
        client: form.client.trim(),
        date: form.date || today,
        dueDate: form.dueDate || addDaysIso(form.date || today, 30),
        taxRate: Math.max(0, Number(form.taxRate) || 0),
        status: form.status || "Unpaid",
        items: validItems,
      },
      editingInvoice,
    );
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="py-8 flex flex-column gap-12">
      {!companyName && companies.length > 0 && (
        <Fields
          type="select"
          label="Company *"
          value={form.companyId}
          options={companies.map((c) => ({ label: c.companyName, value: String(c._id || c.id) }))}
          onChange={(val) => setForm((p) => ({ ...p, companyId: readVal(val) }))}
        />
      )}
      <div className="grid-cols-2 sm-grid-cols-1 gap-12">
        <Fields
          type="text"
          label="Invoice No. (Optional)"
          placeholder="Auto-generated if empty"
          value={form.invoiceNo}
          onChange={(val) => setForm((p) => ({ ...p, invoiceNo: readVal(val) }))}
        />
        <Fields
          type="text"
          label="Client *"
          placeholder="e.g. Nabil Bank"
          value={form.client}
          onChange={(val) => { setForm((p) => ({ ...p, client: readVal(val) })); if (error) setError(""); }}
        />
      </div>
      <div className="grid-cols-3 sm-grid-cols-1 gap-12">
        <Fields type="date" label="Date *" value={form.date} onChange={(val) => setForm((p) => ({ ...p, date: readVal(val) }))} />
        <Fields type="date" label="Due Date *" value={form.dueDate} onChange={(val) => setForm((p) => ({ ...p, dueDate: readVal(val) }))} />
        <Fields type="number" label="Tax (%)" value={form.taxRate} onChange={(val) => setForm((p) => ({ ...p, taxRate: readVal(val) }))} />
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
            onClick={() => setForm((p) => ({ ...p, items: [...p.items, { description: "", qty: 1, rate: "" }] }))}
          />
        </div>
        <div className="flex flex-column gap-8">
          {form.items.map((item, idx) => (
            <div key={idx} className="grid-cols-12 sm-grid-cols-1 gap-8 items-end">
              <div style={{ gridColumn: "span 6 / span 6" }}>
                <Fields
                  type="text"
                  label={idx === 0 ? "Description *" : ""}
                  placeholder="e.g. Website maintenance"
                  value={item.description}
                  onChange={(val) => updateItem(idx, "description", val)}
                />
              </div>
              <div style={{ gridColumn: "span 2 / span 2" }}>
                <Fields type="number" label={idx === 0 ? "Qty" : ""} value={item.qty} onChange={(val) => updateItem(idx, "qty", val)} />
              </div>
              <div style={{ gridColumn: "span 3 / span 3" }}>
                <Fields type="number" label={idx === 0 ? "Rate (Rs.)" : ""} placeholder="50000" value={item.rate} onChange={(val) => updateItem(idx, "rate", val)} />
              </div>
              <div className="flex items-center justify-end pb-4">
                <Button
                  icon="Trash"
                  version="icon"
                  bg="light-danger"
                  color="danger"
                  disabled={form.items.length === 1}
                  onClick={() => setForm((p) => ({ ...p, items: p.items.length > 1 ? p.items.filter((_, i) => i !== idx) : p.items }))}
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
        <Button text="Cancel" version="v2" variant="outline" border="#cbd5e1" color="dark" onClick={onClose} />
        <Button type="submit" text={editingInvoice ? "Update Invoice" : "Save Invoice"} version="v2" bg="primary" color="white" />
      </div>
    </form>
  );
};

export const InvoiceFormModal = React.memo(({ isOpen, onClose, companyName, companies = [], defaultCompanyId = "", editingInvoice = null, nextInvoiceNo, onSave }) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    title={editingInvoice ? `Edit Invoice — ${editingInvoice.invoiceNo}` : companyName ? `Create Invoice — ${companyName}` : "Create Invoice"}
    size="lg"
    footer={null}
  >
    {isOpen && (
      <InvoiceFormInner
        key={String(editingInvoice?._id || editingInvoice?.id || defaultCompanyId || "new")}
        companyName={companyName}
        companies={companies}
        defaultCompanyId={defaultCompanyId}
        editingInvoice={editingInvoice}
        nextInvoiceNo={nextInvoiceNo}
        onSave={onSave}
        onClose={onClose}
      />
    )}
  </Modal>
));
InvoiceFormModal.displayName = "InvoiceFormModal";

export const InvoiceViewModal = React.memo(({ invoice, company, onClose, onMarkPaid }) => {
  if (!invoice) return null;
  const totals = getInvoiceTotals(invoice);
  const resolvedCompany = company || invoice.companyObj || {};

  return (
    <Modal isOpen={Boolean(invoice)} onClose={onClose} title={`Invoice ${invoice.invoiceNo}`} size="lg" footer={null}>
      <div className="py-8 flex flex-column gap-14">
        <div className="border-ec rounded-5 p-16 bg-white flex flex-column gap-14">
          <div className="flex items-start justify-between gap-12 bordb pb-12">
            <div>
              <h3 className="headmini-text font-700 text-dark">{resolvedCompany.companyName || invoice.companyName || "Company"}</h3>
              {resolvedCompany.panVat && <p className="mini-text text-gray mt-2">PAN / VAT: {resolvedCompany.panVat}</p>}
              {resolvedCompany.address && <p className="mini-text text-gray">{resolvedCompany.address}</p>}
              {(resolvedCompany.email || resolvedCompany.phone) && (
                <p className="mini-text text-gray">{[resolvedCompany.email, resolvedCompany.phone].filter(Boolean).join(" · ")}</p>
              )}
            </div>
            <div className="text-right">
              <p className="mid-text font-700 text-dark">INVOICE</p>
              <p className="small-text font-600 text-dark mt-2">{invoice.invoiceNo}</p>
              <div className="mt-6 flex justify-end">
                <Badge size="sm" theme={invoice.status === "Paid" ? "success" : "danger"} text={invoice.status} />
              </div>
            </div>
          </div>

          <div className="grid-cols-3 sm-grid-cols-1 gap-12">
            <div>
              <p className="mini-text text-gray">Billed to</p>
              <p className="small-text font-600 text-dark mt-2">{invoice.client}</p>
            </div>
            <div>
              <p className="mini-text text-gray">Invoice date</p>
              <p className="small-text font-500 text-dark mt-2">{formatShortDate(invoice.date)}</p>
            </div>
            <div>
              <p className="mini-text text-gray">Due date</p>
              <p className="small-text font-500 text-dark mt-2">{formatShortDate(invoice.dueDate)}</p>
            </div>
          </div>

          <div className="border-ec rounded-5 overflow-hidden">
            <table className="w-full" style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr className="bg-forth bordb">
                  <th className="p-10 text-left mini-text font-600 text-gray">Description</th>
                  <th className="p-10 text-right mini-text font-600 text-gray">Qty</th>
                  <th className="p-10 text-right mini-text font-600 text-gray">Rate</th>
                  <th className="p-10 text-right mini-text font-600 text-gray">Amount</th>
                </tr>
              </thead>
              <tbody>
                {(invoice.items || []).map((item, idx) => (
                  <tr key={idx} className="bordb">
                    <td className="p-10 small-text text-dark">{item.description}</td>
                    <td className="p-10 text-right small-text text-dark">{item.qty}</td>
                    <td className="p-10 text-right small-text text-dark">{formatRs(item.rate)}</td>
                    <td className="p-10 text-right small-text font-600 text-dark">{formatRs((Number(item.qty) || 0) * (Number(item.rate) || 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end">
            <div style={{ minWidth: 230 }} className="flex flex-column gap-4">
              <div className="flex items-center justify-between mini-text text-gray">
                <span>Subtotal</span>
                <span className="text-dark font-500">{formatRs(totals.subtotal)}</span>
              </div>
              <div className="flex items-center justify-between mini-text text-gray">
                <span>Tax ({totals.taxRate}%)</span>
                <span className="text-dark font-500">{formatRs(totals.taxAmount)}</span>
              </div>
              <div className="flex items-center justify-between mid-text font-700 text-dark pt-6 bordh">
                <span>Total</span>
                <span>{formatRs(totals.total)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-8">
          <Button text="Print" version="v2" variant="outline" border="#cbd5e1" color="dark" onClick={() => window.print()} />
          {invoice.status === "Unpaid" && onMarkPaid && (
            <Button
              text="Mark paid"
              version="v2"
              bg="success"
              color="white"
              onClick={() => { onMarkPaid(invoice); onClose(); }}
            />
          )}
          <Button text="Close" version="v2" bg="primary" color="white" onClick={onClose} />
        </div>
      </div>
    </Modal>
  );
});
InvoiceViewModal.displayName = "InvoiceViewModal";
