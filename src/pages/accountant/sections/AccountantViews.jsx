import React from "react";
import Badge from "../../../components/common/Badge";
import Button from "../../../components/common/Button";
import {
  computeCompanyMetrics,
  computeExpenseCategories,
  computeMonthlySeries,
  formatRs,
  formatShortDate,
  getInitials,
  getInvoiceTotals,
} from "./accountantData";

const INCOME_BAR_COLOR = "#131b2e";
const EXPENSE_BAR_COLOR = "#b83c08";

const formatCompactTick = (val) => {
  if (!val) return "0";
  if (val >= 1000000) return `${(val / 1000000).toFixed(1).replace(/\.0$/, "")}M`;
  if (val >= 1000) return `${Math.round(val / 1000)}k`;
  return String(val);
};

const KpiCard = React.memo(({ label, value, color, subText }) => (
  <div className="bg-white border-ec rounded-10 px-16 py-14">
    <p className="mini-text text-gray font-400">{label}</p>
    <h3
      className="mid-text font-700 mt-4"
      style={{ color: color || "var(--dark)", fontSize: "19px" }}
    >
      {value}
    </h3>
    {subText && <p className="mini-text text-gray mt-4">{subText}</p>}
  </div>
));
KpiCard.displayName = "KpiCard";

export const CompanyListView = React.memo(({
  companies = [],
  transactions = [],
  invoices = [],
  isTrash = false,
  onOpenBooks,
  onEditCompany,
  onTrashCompany,
  onRestoreCompany,
  onPermanentDeleteCompany,
}) => {
  if (!companies.length) {
    return (
      <div className="bg-white border-ec rounded-10 p-30 text-center">
        <p className="small-text text-gray">
          {isTrash ? "No companies in trash." : "No companies found."}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border-ec rounded-10 overflow-x-auto">
      <table className="w-full" style={{ borderCollapse: "collapse", minWidth: 820 }}>
        <thead>
          <tr style={{ borderBottom: "1px solid #ececec" }}>
            <th className="px-16 py-12 text-left mini-text font-500 text-gray">Company</th>
            <th className="px-16 py-12 text-left mini-text font-500 text-gray">PAN / VAT</th>
            <th className="px-16 py-12 text-left mini-text font-500 text-gray">Address</th>
            <th className="px-16 py-12 text-left mini-text font-500 text-gray">Net balance</th>
            <th className="px-16 py-12 text-left mini-text font-500 text-gray">Status</th>
            <th className="px-16 py-12 text-right mini-text font-500 text-gray" />
          </tr>
        </thead>
        <tbody>
          {companies.map((company, idx) => {
            const metrics = computeCompanyMetrics(company.id, transactions, invoices);
            const contactLine = [company.email, company.phone].filter(Boolean).join(" · ");
            const active = company.isActive !== false;

            return (
              <tr
                key={company.id}
                style={{ borderBottom: idx < companies.length - 1 ? "1px solid #ececec" : "none" }}
              >
                <td className="px-16 py-12">
                  <div className="flex items-center gap-10">
                    <div
                      className="flex items-center justify-center rounded-5 text-white font-600 mini-text"
                      style={{
                        width: 34,
                        height: 34,
                        flexShrink: 0,
                        backgroundColor: INCOME_BAR_COLOR,
                        borderRadius: 8,
                      }}
                    >
                      {getInitials(company.companyName)}
                    </div>
                    <div>
                      <p className="small-text font-500 text-dark" style={{ lineHeight: "18px" }}>
                        {company.companyName}
                      </p>
                      {contactLine && (
                        <p className="mini-text text-gray" style={{ lineHeight: "16px" }}>
                          {contactLine}
                        </p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-16 py-12 small-text text-dark">{company.panVat || "—"}</td>
                <td className="px-16 py-12 small-text text-dark">{company.address || "—"}</td>
                <td className="px-16 py-12 small-text font-500 text-dark">
                  {formatRs(metrics.netProfit)}
                </td>
                <td className="px-16 py-12">
                  <Badge
                    size="sm"
                    text={isTrash ? "Deleted" : active ? "Active" : "Inactive"}
                    theme={isTrash ? "danger" : active ? "success" : "danger"}
                  />
                </td>
                <td className="px-16 py-12">
                  <div className="flex items-center justify-end gap-6">
                    {!isTrash ? (
                      <>
                        <Button
                          text="Open books"
                          version="v0"
                          bg="primary"
                          color="white"
                          style={{ padding: "6px 12px", borderRadius: 6 }}
                          onClick={() => onOpenBooks(company)}
                        />
                        <Button
                          text="Edit"
                          version="v0"
                          variant="outline"
                          border="#cbd5e1"
                          color="dark"
                          style={{ padding: "6px 12px", borderRadius: 6 }}
                          onClick={() => onEditCompany(company)}
                        />
                        <Button
                          text="Trash"
                          version="v0"
                          variant="outline"
                          border="#fecaca"
                          color="danger"
                          style={{ padding: "6px 12px", borderRadius: 6 }}
                          onClick={() => onTrashCompany(company)}
                        />
                      </>
                    ) : (
                      <>
                        <Button
                          text="Restore"
                          version="v0"
                          variant="outline"
                          border="#cbd5e1"
                          color="dark"
                          style={{ padding: "6px 12px", borderRadius: 6 }}
                          onClick={() => onRestoreCompany(company)}
                        />
                        <Button
                          text="Delete"
                          version="v0"
                          variant="outline"
                          border="#fecaca"
                          color="danger"
                          style={{ padding: "6px 12px", borderRadius: 6 }}
                          onClick={() => onPermanentDeleteCompany(company)}
                        />
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
});
CompanyListView.displayName = "CompanyListView";

export const CompanyBooksView = React.memo(({
  company,
  activeTab,
  transactions = [],
  invoices = [],
  onDeleteTransaction,
  onViewInvoice,
  onMarkInvoicePaid,
  onDeleteInvoice,
}) => {
  const companyTransactions = React.useMemo(
    () =>
      transactions
        .filter((t) => t.companyId === company?.id)
        .sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))),
    [transactions, company?.id],
  );

  const companyInvoices = React.useMemo(
    () =>
      invoices
        .filter((inv) => inv.companyId === company?.id)
        .sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))),
    [invoices, company?.id],
  );

  const metrics = React.useMemo(
    () => computeCompanyMetrics(company?.id, transactions, invoices),
    [company?.id, transactions, invoices],
  );

  const isInvoices = activeTab === "invoices";

  return (
    <div className="flex flex-column gap-12">
      <div className="grid-cols-4 md-grid-cols-2 sm-grid-cols-1 gap-12">
        <KpiCard label="Total income" value={formatRs(metrics.totalIncome)} color="var(--successtext)" />
        <KpiCard label="Total expense" value={formatRs(metrics.totalExpense)} color="var(--danger)" />
        <KpiCard label="Net profit" value={formatRs(metrics.netProfit)} />
        <KpiCard label="Receivable (unpaid)" value={formatRs(metrics.receivable)} />
      </div>

      {!isInvoices ? (
        <div className="bg-white border-ec rounded-10 overflow-x-auto">
          {!companyTransactions.length ? (
            <div className="p-30 text-center">
              <p className="small-text text-gray">No transactions recorded yet.</p>
            </div>
          ) : (
            <table className="w-full" style={{ borderCollapse: "collapse", minWidth: 760 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #ececec" }}>
                  <th className="px-16 py-12 text-left mini-text font-500 text-gray">Date</th>
                  <th className="px-16 py-12 text-left mini-text font-500 text-gray">Type</th>
                  <th className="px-16 py-12 text-left mini-text font-500 text-gray">Category</th>
                  <th className="px-16 py-12 text-left mini-text font-500 text-gray">Party / note</th>
                  <th className="px-16 py-12 text-right mini-text font-500 text-gray">Amount</th>
                  <th className="px-16 py-12 text-right mini-text font-500 text-gray" />
                </tr>
              </thead>
              <tbody>
                {companyTransactions.map((txn, idx) => {
                  const isIncome = txn.type === "Income";
                  return (
                    <tr
                      key={txn.id}
                      style={{
                        borderBottom: idx < companyTransactions.length - 1 ? "1px solid #ececec" : "none",
                      }}
                    >
                      <td className="px-16 py-12 small-text text-dark">{formatShortDate(txn.date)}</td>
                      <td className="px-16 py-12">
                        <Badge
                          size="sm"
                          text={txn.type}
                          theme={isIncome ? "success" : "danger"}
                        />
                      </td>
                      <td className="px-16 py-12 small-text text-dark">{txn.category}</td>
                      <td className="px-16 py-12 small-text text-dark">{txn.party || "—"}</td>
                      <td
                        className="px-16 py-12 small-text font-500 text-right"
                        style={{ color: isIncome ? "var(--successtext)" : "var(--danger)" }}
                      >
                        {formatRs(isIncome ? txn.amount : -Math.abs(txn.amount), { showSign: true })}
                      </td>
                      <td className="px-16 py-12 text-right">
                        <Button
                          text="Delete"
                          version="v0"
                          variant="outline"
                          border="#fecaca"
                          color="danger"
                          style={{ padding: "5px 12px", borderRadius: 6 }}
                          onClick={() => onDeleteTransaction(txn.id)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="bg-white border-ec rounded-10 overflow-x-auto">
          {!companyInvoices.length ? (
            <div className="p-30 text-center">
              <p className="small-text text-gray">No invoices created yet.</p>
            </div>
          ) : (
            <table className="w-full" style={{ borderCollapse: "collapse", minWidth: 780 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #ececec" }}>
                  <th className="px-16 py-12 text-left mini-text font-500 text-gray">No.</th>
                  <th className="px-16 py-12 text-left mini-text font-500 text-gray">Client</th>
                  <th className="px-16 py-12 text-left mini-text font-500 text-gray">Date</th>
                  <th className="px-16 py-12 text-left mini-text font-500 text-gray">Due</th>
                  <th className="px-16 py-12 text-right mini-text font-500 text-gray">Total</th>
                  <th className="px-16 py-12 text-left mini-text font-500 text-gray">Status</th>
                  <th className="px-16 py-12 text-right mini-text font-500 text-gray" />
                </tr>
              </thead>
              <tbody>
                {companyInvoices.map((inv, idx) => {
                  const { total } = getInvoiceTotals(inv);
                  const isPaid = inv.status === "Paid";
                  return (
                    <tr
                      key={inv.id}
                      style={{
                        borderBottom: idx < companyInvoices.length - 1 ? "1px solid #ececec" : "none",
                      }}
                    >
                      <td className="px-16 py-12 small-text font-500 text-dark">{inv.invoiceNo}</td>
                      <td className="px-16 py-12 small-text text-dark">{inv.client}</td>
                      <td className="px-16 py-12 small-text text-dark">{formatShortDate(inv.date)}</td>
                      <td className="px-16 py-12 small-text text-dark">{formatShortDate(inv.dueDate)}</td>
                      <td className="px-16 py-12 small-text font-500 text-dark text-right">
                        {formatRs(total)}
                      </td>
                      <td className="px-16 py-12">
                        <Badge
                          size="sm"
                          text={inv.status || "Unpaid"}
                          theme={isPaid ? "success" : "warning"}
                        />
                      </td>
                      <td className="px-16 py-12">
                        <div className="flex items-center justify-end gap-6">
                          <Button
                            text="View"
                            version="v0"
                            variant="outline"
                            border="#cbd5e1"
                            color="dark"
                            style={{ padding: "5px 12px", borderRadius: 6 }}
                            onClick={() => onViewInvoice(inv)}
                          />
                          {!isPaid && (
                            <Button
                              text="Mark paid"
                              version="v0"
                              bg="primary"
                              color="white"
                              style={{ padding: "5px 12px", borderRadius: 6 }}
                              onClick={() => onMarkInvoicePaid(inv.id)}
                            />
                          )}
                          <Button
                            text="Delete"
                            version="v0"
                            variant="outline"
                            border="#fecaca"
                            color="danger"
                            style={{ padding: "5px 12px", borderRadius: 6 }}
                            onClick={() => onDeleteInvoice(inv.id)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
});
CompanyBooksView.displayName = "CompanyBooksView";

const IncomeExpenseChart = React.memo(({ series = [] }) => {
  const [hoveredIdx, setHoveredIdx] = React.useState(null);

  const rawMax = Math.max(
    1000,
    ...series.flatMap((d) => [d.income || 0, d.expense || 0]),
  );
  const niceMax = Math.ceil(rawMax / 10000) * 10000;
  const ticks = [0, Math.round(niceMax / 2), niceMax];

  const width = 560;
  const height = 220;
  const padLeft = 48;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const groupW = plotW / Math.max(1, series.length);
  const barW = Math.min(24, groupW * 0.28);
  const barGap = 6;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height: 225, display: "block" }}>
        {ticks.map((tick) => {
          const y = padTop + plotH - (tick / niceMax) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#ececec"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--gray)"
              >
                {formatCompactTick(tick)}
              </text>
            </g>
          );
        })}

        {series.map((bucket, idx) => {
          const centerX = padLeft + groupW * idx + groupW / 2;
          const incH = Math.max(0, (bucket.income / niceMax) * plotH);
          const expH = Math.max(0, (bucket.expense / niceMax) * plotH);
          const incX = centerX - barW - barGap / 2;
          const expX = centerX + barGap / 2;
          const incY = padTop + plotH - incH;
          const expY = padTop + plotH - expH;

          return (
            <g
              key={bucket.key}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{ cursor: "pointer" }}
            >
              <rect
                x={padLeft + groupW * idx}
                y={padTop}
                width={groupW}
                height={plotH}
                fill={hoveredIdx === idx ? "rgba(15, 23, 42, 0.03)" : "transparent"}
                rx="4"
              />
              {incH > 0 && (
                <rect
                  x={incX}
                  y={incY}
                  width={barW}
                  height={incH}
                  rx="4"
                  fill={INCOME_BAR_COLOR}
                />
              )}
              {expH > 0 && (
                <rect
                  x={expX}
                  y={expY}
                  width={barW}
                  height={expH}
                  rx="4"
                  fill={EXPENSE_BAR_COLOR}
                />
              )}
              <text
                x={centerX}
                y={height - 8}
                textAnchor="middle"
                fontSize="11.5"
                fill="var(--gray)"
              >
                {bucket.label}
              </text>
            </g>
          );
        })}
      </svg>

      {hoveredIdx !== null && series[hoveredIdx] && (
        <div
          className="bg-white border-ec rounded-5 shadow-md px-12 py-8"
          style={{
            position: "absolute",
            top: 8,
            right: 12,
            pointerEvents: "none",
            minWidth: 165,
          }}
        >
          <p className="mini-text font-600 text-dark mb-4">{series[hoveredIdx].label}</p>
          <div className="flex items-center justify-between mini-text">
            <span className="text-gray">Income</span>
            <span className="font-600 text-dark">{formatRs(series[hoveredIdx].income)}</span>
          </div>
          <div className="flex items-center justify-between mini-text mt-2">
            <span className="text-gray">Expense</span>
            <span className="font-600" style={{ color: EXPENSE_BAR_COLOR }}>
              {formatRs(series[hoveredIdx].expense)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
});
IncomeExpenseChart.displayName = "IncomeExpenseChart";

export const AccountantAnalyticsView = React.memo(({
  companies = [],
  transactions = [],
  invoices = [],
  selectedCompanyId = "all",
  onSelectCompany,
}) => {
  const activeCompanies = React.useMemo(
    () => companies.filter((c) => !c.isDeleted),
    [companies],
  );

  const scopedTransactions = React.useMemo(
    () =>
      selectedCompanyId === "all"
        ? transactions.filter((t) => activeCompanies.some((c) => c.id === t.companyId))
        : transactions.filter((t) => t.companyId === selectedCompanyId),
    [transactions, activeCompanies, selectedCompanyId],
  );

  const scopedInvoices = React.useMemo(
    () =>
      selectedCompanyId === "all"
        ? invoices.filter((inv) => activeCompanies.some((c) => c.id === inv.companyId))
        : invoices.filter((inv) => inv.companyId === selectedCompanyId),
    [invoices, activeCompanies, selectedCompanyId],
  );

  const metrics = React.useMemo(
    () => computeCompanyMetrics(selectedCompanyId, scopedTransactions, scopedInvoices),
    [selectedCompanyId, scopedTransactions, scopedInvoices],
  );

  const monthlySeries = React.useMemo(
    () => computeMonthlySeries(scopedTransactions, 6),
    [scopedTransactions],
  );

  const expenseCategories = React.useMemo(
    () => computeExpenseCategories(scopedTransactions),
    [scopedTransactions],
  );

  const maxCategoryTotal = expenseCategories[0]?.total || 1;

  return (
    <div className="flex flex-column gap-12">
      {/* Top 4 KPI Cards */}
      <div className="grid-cols-4 md-grid-cols-2 sm-grid-cols-1 gap-12">
        <KpiCard label="Total income" value={formatRs(metrics.totalIncome)} color="var(--successtext)" />
        <KpiCard label="Total expense" value={formatRs(metrics.totalExpense)} color="var(--danger)" />
        <KpiCard label="Net profit" value={formatRs(metrics.netProfit)} />
        <KpiCard
          label="Receivable"
          value={formatRs(metrics.receivable)}
          subText={`${metrics.overdueCount} overdue`}
        />
      </div>

      {/* Charts Row */}
      <div className="grid-cols-3 md-grid-cols-1 sm-grid-cols-1 gap-12">
        <div className="col-span-2 md-col-span-full sm-col-span-full bg-white border-ec rounded-10 p-16">
          <div className="mb-10">
            <h3 className="small-text font-600 text-dark">Income vs expense · last 6 months</h3>
            <div className="flex items-center gap-12 mt-8">
              <div className="flex items-center gap-6">
                <span
                  className="rounded-5"
                  style={{ width: 10, height: 10, backgroundColor: INCOME_BAR_COLOR, display: "inline-block", borderRadius: 2 }}
                />
                <span className="mini-text text-gray">Income</span>
              </div>
              <div className="flex items-center gap-6">
                <span
                  className="rounded-5"
                  style={{ width: 10, height: 10, backgroundColor: EXPENSE_BAR_COLOR, display: "inline-block", borderRadius: 2 }}
                />
                <span className="mini-text text-gray">Expense</span>
              </div>
            </div>
          </div>
          <IncomeExpenseChart series={monthlySeries} />
        </div>

        <div className="col-span-1 md-col-span-full sm-col-span-full bg-white border-ec rounded-10 p-16">
          <h3 className="small-text font-600 text-dark mb-14">Expense by category</h3>
          {!expenseCategories.length ? (
            <p className="mini-text text-gray">No expenses recorded.</p>
          ) : (
            <div className="flex flex-column gap-12">
              {expenseCategories.map((item) => {
                const pct = Math.max(4, Math.round((item.total / maxCategoryTotal) * 100));
                return (
                  <div key={item.category} className="flex items-center gap-10">
                    <span
                      className="mini-text text-gray line-clamp1"
                      style={{ width: 78, flexShrink: 0 }}
                    >
                      {item.category}
                    </span>
                    <div
                      className="rounded-20 overflow-hidden"
                      style={{ flex: 1, height: 8, backgroundColor: "#f1f5f9" }}
                    >
                      <div
                        className="rounded-20 h-full"
                        style={{ width: `${pct}%`, backgroundColor: EXPENSE_BAR_COLOR }}
                      />
                    </div>
                    <span
                      className="mini-text font-500 text-dark text-right"
                      style={{ minWidth: 82, flexShrink: 0 }}
                    >
                      {formatRs(item.total)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Company Breakdown Table */}
      <div className="bg-white border-ec rounded-10 overflow-x-auto">
        <table className="w-full" style={{ borderCollapse: "collapse", minWidth: 680 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #ececec" }}>
              <th className="px-16 py-12 text-left mini-text font-500 text-gray">Company</th>
              <th className="px-16 py-12 text-right mini-text font-500 text-gray">Income</th>
              <th className="px-16 py-12 text-right mini-text font-500 text-gray">Expense</th>
              <th className="px-16 py-12 text-right mini-text font-500 text-gray">Profit</th>
              <th className="px-16 py-12 text-right mini-text font-500 text-gray">Margin</th>
            </tr>
          </thead>
          <tbody>
            {activeCompanies.map((cmp, idx) => {
              const m = computeCompanyMetrics(cmp.id, transactions, invoices);
              const margin = m.totalIncome > 0 ? ((m.netProfit / m.totalIncome) * 100).toFixed(1) : "0.0";
              const isSelected = selectedCompanyId === cmp.id;

              return (
                <tr
                  key={cmp.id}
                  onClick={() => onSelectCompany?.(cmp.id)}
                  className="cursor-pointer"
                  style={{
                    borderBottom: idx < activeCompanies.length - 1 ? "1px solid #ececec" : "none",
                    backgroundColor: isSelected ? "#f8fafc" : undefined,
                  }}
                >
                  <td className="px-16 py-12 small-text font-500 text-dark">{cmp.companyName}</td>
                  <td className="px-16 py-12 small-text text-right" style={{ color: "var(--successtext)" }}>
                    {formatRs(m.totalIncome)}
                  </td>
                  <td className="px-16 py-12 small-text text-right" style={{ color: "var(--danger)" }}>
                    {formatRs(m.totalExpense)}
                  </td>
                  <td className="px-16 py-12 small-text font-600 text-dark text-right">
                    {formatRs(m.netProfit)}
                  </td>
                  <td className="px-16 py-12 small-text text-gray text-right">{margin}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
});
AccountantAnalyticsView.displayName = "AccountantAnalyticsView";
