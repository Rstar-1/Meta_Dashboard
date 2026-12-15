import React from "react";
import MainLayout from "../../../components/layout/sections/MainLayout";
import Badge from "../../../components/common/Badge";
import Button from "../../../components/common/Button";
import Modal from "../../../components/common/Modal";
import Fields from "../../../components/forms/Fields";
import { DEFAULT_PAGE } from "../../../utils/sidebar";
import { RECRUITMENT_STAGES, formatDate, getCandidateFormFields, getCompanyFormFields, showToast } from "../../../utils";
import { getCompaniesApi, getEmployeesApi, sendCandidateOfferApi } from "../../../api/endpoints/hrApi";
import { useCompanies, useEmployees } from "../../../feature/hrSlice";

const getId = (r) => r?._id || r?.id || "";
const lower = (v) => String(v || "").trim().toLowerCase();
const OFFER_ELIGIBLE = new Set(["Selected", "Offer Sent", "Hired"]);

const SUMMARY_KEYS = [
  { key: "total", label: "Total" },
  { key: "Applied", label: "Applied" },
  { key: "Interview", label: "Interview" },
  { key: "Selected", label: "Selected" },
  { key: "Offer Sent", label: "Offer Sent" },
  { key: "Hired", label: "Hired" },
];

const COMPANY_TRASH_COLS = [
  { header: "ID", accessor: "id", ui: "code", width: 90 },
  { header: "Company", accessor: "companyName", style: { fontWeight: 600 }, width: 200 },
  { header: "Industry", accessor: "industry", width: 130 },
  { header: "Email", accessor: "email", width: 180 },
  { header: "Phone", accessor: "phone", width: 130 },
  { header: "Actions", accessor: "actions", ui: "actions", width: 120 },
];

const AdminHr = () => {
  const hrPage = React.useMemo(() => DEFAULT_PAGE.find((p) => p.path === "/management/hr") || {}, []);
  const sections = React.useMemo(() => hrPage.layout || [], [hrPage]);
  const [selectedKey, setSelectedKey] = React.useState("company");
  const [activeTab, setActiveTab] = React.useState("overview");
  const [companyFilter, setCompanyFilter] = React.useState("all");
  const [stageFilter, setStageFilter] = React.useState("all");
  const [offerModal, setOfferModal] = React.useState(null);
  const [offerNote, setOfferNote] = React.useState("");
  const [offerBusy, setOfferBusy] = React.useState(false);
  const [counts, setCounts] = React.useState({ companies: 0, candidates: 0, offerLetters: 0, cmpTrash: 0, empTrash: 0 });

  const { companies, loading: cmpLoading, getCompanies, addCompany, editCompany, removeCompany, bulkRemoveCompanies } = useCompanies();
  const { employees, loading: empLoading, getEmployees, addEmployee, editEmployee, removeEmployee, bulkRemoveEmployees } = useEmployees();

  const isCompany = selectedKey === "company";
  const isTrash = lower(activeTab) === "trash";
  const isOffers = lower(activeTab) === "offer-letters";
  const activeSection = React.useMemo(() => sections.find((s) => s.name === selectedKey) || sections[0] || {}, [sections, selectedKey]);

  const refreshAll = React.useCallback(async () => {
    await Promise.allSettled([
      getCompanies({ page: 1, limit: 500, isDeleted: isCompany && isTrash ? true : false }),
      getEmployees({ page: 1, limit: 500, isDeleted: !isCompany && isTrash ? true : false }),
      getCompaniesApi({ page: 1, limit: 1, isDeleted: false }),
      getCompaniesApi({ page: 1, limit: 1, isDeleted: true }),
      getEmployeesApi({ page: 1, limit: 500, isDeleted: false }),
      getEmployeesApi({ page: 1, limit: 1, isDeleted: true }),
    ]).then((res) => {
      const totalOf = (r) => (r.status === "fulfilled" ? Number(r.value?.data?.total ?? r.value?.total ?? (Array.isArray(r.value?.data) ? r.value.data.length : 0)) : 0);
      const empActiveList = res[4].status === "fulfilled"
        ? (res[4].value?.data?.employees || res[4].value?.employees || res[4].value?.data || [])
        : [];
      const arr = Array.isArray(empActiveList) ? empActiveList : [];
      setCounts({
        companies: totalOf(res[2]),
        cmpTrash: totalOf(res[3]),
        candidates: arr.length || totalOf(res[4]),
        offerLetters: arr.filter((e) => e.stage === "Offer Sent" || e.stage === "Hired").length,
        empTrash: totalOf(res[5]),
      });
    });
  }, [getCompanies, getEmployees, isCompany, isTrash]);

  React.useEffect(() => { refreshAll(); }, [refreshAll]);

  React.useEffect(() => {
    const onRealtime = (e) => {
      if (["Company", "Employee"].includes(e?.detail?.entityType)) refreshAll();
    };
    window.addEventListener("realtime-entity-updated", onRealtime);
    return () => window.removeEventListener("realtime-entity-updated", onRealtime);
  }, [refreshAll]);

  const activeCompanies = React.useMemo(() => companies.filter((c) => !c.isDeleted), [companies]);
  const companyOptions = React.useMemo(
    () => activeCompanies.map((c) => ({ label: c.companyName || c.name || "Company", value: String(getId(c)) })).filter((o) => o.value),
    [activeCompanies],
  );

  const openRecruitment = React.useCallback((cmp) => {
    setCompanyFilter(String(getId(cmp) || "all"));
    setStageFilter("all");
    setSelectedKey("recruitment");
    setActiveTab("overview");
  }, []);

  const handleStageChange = React.useCallback(async (row, stage) => {
    const id = getId(row);
    if (!id || !stage) return;
    try {
      await editEmployee(id, { stage });
      refreshAll();
      showToast(`Stage updated to ${stage}`, "success");
    } catch (err) {
      showToast(err?.message || "Failed to update stage", "error");
    }
  }, [editEmployee, refreshAll]);

  const openOfferPreview = React.useCallback((row) => {
    setOfferNote(row.offerNote || "");
    setOfferModal(row);
  }, []);

  const handleSendOffer = React.useCallback(async (markHired = false) => {
    const id = getId(offerModal);
    if (!id) return;
    setOfferBusy(true);
    try {
      if (markHired) await editEmployee(id, { stage: "Hired", offerNote });
      else await sendCandidateOfferApi(id, { offerNote });
      setOfferModal(null);
      refreshAll();
      showToast(markHired ? "Candidate marked as Hired" : "Offer letter sent", "success");
    } catch (err) {
      showToast(err?.response?.data?.message || err?.message || "Offer action failed", "error");
    } finally {
      setOfferBusy(false);
    }
  }, [offerModal, offerNote, editEmployee, refreshAll]);

  const companyScopedCandidates = React.useMemo(() => {
    return employees.filter((e) => {
      if (Boolean(e.isDeleted) !== isTrash) return false;
      if (companyFilter !== "all" && String(e.companyId) !== String(companyFilter)) return false;
      return true;
    });
  }, [employees, isTrash, companyFilter]);

  const stageCounts = React.useMemo(() => {
    const map = { total: companyScopedCandidates.length };
    RECRUITMENT_STAGES.forEach((s) => { map[s] = 0; });
    companyScopedCandidates.forEach((c) => { map[c.stage || "Applied"] = (map[c.stage || "Applied"] || 0) + 1; });
    return map;
  }, [companyScopedCandidates]);

  const tableRows = React.useMemo(() => {
    if (isCompany) return companies.filter((c) => Boolean(c.isDeleted) === isTrash);
    return companyScopedCandidates.filter((e) => {
      if (isOffers) return ["Offer Sent", "Hired"].includes(e.stage);
      if (stageFilter !== "all" && e.stage !== stageFilter) return false;
      return true;
    });
  }, [isCompany, companies, isTrash, companyScopedCandidates, isOffers, stageFilter]);

  const recruitmentColumns = React.useMemo(() => {
    if (isTrash) {
      return [
        { header: "Candidate", accessor: "employeeName", ui: "profile", subKey: "contactLine", width: 230 },
        { header: "Company", accessor: "companyName", width: 170 },
        { header: "Position", accessor: "position", width: 160 },
        { header: "Stage", accessor: "stage", ui: "badge", width: 120 },
        { header: "Actions", accessor: "actions", ui: "actions", width: 120 },
      ];
    }
    if (isOffers) {
      return [
        { header: "Candidate", accessor: "employeeName", ui: "profile", subKey: "contactLine", width: 230 },
        { header: "Company", accessor: "companyName", width: 170 },
        { header: "Position", accessor: "position", width: 150 },
        { header: "Salary", accessor: "salaryLabel", ui: "code", width: 130 },
        { header: "Status", accessor: "stage", ui: "badge", width: 120 },
        {
          header: "Offer Letter",
          accessor: "offerAction",
          width: 150,
          render: (row) => (
            <Button text="View Offer" version="v2" bg="primary" variant="outline" border="primary" onClick={() => openOfferPreview(row)} />
          ),
        },
        { header: "Actions", accessor: "actions", ui: "actions", width: 110 },
      ];
    }
    return [
      { header: "Candidate", accessor: "employeeName", ui: "profile", subKey: "contactLine", width: 230 },
      { header: "Company", accessor: "companyName", width: 170 },
      { header: "Position", accessor: "position", width: 150 },
      { header: "Salary", accessor: "salaryLabel", ui: "code", width: 125 },
      {
        header: "Stage",
        accessor: "stage",
        width: 175,
        render: (row) => (
          <div onClick={(e) => e.stopPropagation()} style={{ minWidth: 145 }}>
            <Fields
              type="select"
              value={row.stage || "Applied"}
              options={RECRUITMENT_STAGES.map((s) => ({ label: s, value: s }))}
              onChange={(val) => handleStageChange(row, typeof val === "object" ? val?.value ?? val?.target?.value : val)}
            />
          </div>
        ),
      },
      {
        header: "Offer",
        accessor: "offer",
        width: 135,
        render: (row) =>
          OFFER_ELIGIBLE.has(row.stage) ? (
            <Button
              text={row.stage === "Selected" ? "Send Offer" : "View Offer"}
              version="v2"
              bg="primary"
              variant="outline"
              border="primary"
              onClick={() => openOfferPreview(row)}
            />
          ) : (
            <span className="mini-text text-gray">Select first</span>
          ),
      },
      { header: "Actions", accessor: "actions", ui: "actions", width: 110 },
    ];
  }, [isTrash, isOffers, handleStageChange, openOfferPreview]);

  const filterFields = React.useMemo(() => {
    if (isCompany || isTrash) return [];
    return [
      {
        name: "companyId",
        type: "select",
        label: "Company",
        options: [{ label: "All companies", value: "all" }, ...companyOptions],
        value: companyFilter,
        onChange: (v) => setCompanyFilter(typeof v === "object" ? v?.value ?? v?.target?.value ?? "all" : v || "all"),
      },
      ...(!isOffers
        ? [{
            name: "stage",
            type: "select",
            label: "Stage",
            options: [{ label: "All stages", value: "all" }, ...RECRUITMENT_STAGES.map((s) => ({ label: s, value: s }))],
            value: stageFilter,
            onChange: (v) => setStageFilter(typeof v === "object" ? v?.value ?? v?.target?.value ?? "all" : v || "all"),
          }]
        : []),
    ];
  }, [isCompany, isTrash, isOffers, companyOptions, companyFilter, stageFilter]);

  const formFields = React.useCallback(
    ({ editingItem }) =>
      isCompany
        ? getCompanyFormFields({ editingCompany: editingItem })
        : getCandidateFormFields({
            editingCandidate: editingItem,
            companyOptions,
            defaultCompanyId: companyFilter !== "all" ? companyFilter : "",
          }),
    [isCompany, companyOptions, companyFilter],
  );

  const handleSubmit = React.useCallback(async (fd, editingItem) => {
    const id = getId(editingItem);
    try {
      if (isCompany) {
        await (id ? editCompany(id, fd) : addCompany(fd));
        showToast(`Company ${id ? "updated" : "created"}`, "success");
      } else {
        await (id ? editEmployee(id, fd) : addEmployee(fd));
        showToast(`Candidate ${id ? "updated" : "added"}`, "success");
      }
      refreshAll();
    } catch (err) {
      showToast(err?.message || "Save failed", "error");
    }
  }, [isCompany, editCompany, addCompany, editEmployee, addEmployee, refreshAll]);

  const handleDelete = React.useCallback(async (row) => {
    const id = getId(row);
    if (!id) return;
    try {
      if (isCompany) await removeCompany(id, Boolean(row?.isDeleted));
      else await removeEmployee(id, Boolean(row?.isDeleted));
      refreshAll();
      showToast(row?.isDeleted ? "Permanently deleted" : "Moved to trash", "success");
    } catch (err) {
      showToast(err?.message || "Delete failed", "error");
    }
  }, [isCompany, removeCompany, removeEmployee, refreshAll]);

  const handleBulkDelete = React.useCallback(async (ids, permanent) => {
    try {
      if (isCompany) await bulkRemoveCompanies({ ids, permanent: Boolean(permanent) });
      else await bulkRemoveEmployees({ ids, permanent: Boolean(permanent) });
      refreshAll();
      showToast(`${ids.length} item(s) deleted`, "success");
    } catch (err) {
      showToast(err?.message || "Bulk delete failed", "error");
    }
  }, [isCompany, bulkRemoveCompanies, bulkRemoveEmployees, refreshAll]);

  const sidebarItems = React.useMemo(
    () =>
      sections.map((s) => ({
        key: s.name,
        name: s.layoutSidebar || s.title || s.name,
        icon: s.icon || "Box",
        count: s.name === "company" ? counts.companies : counts.candidates,
      })),
    [sections, counts.companies, counts.candidates],
  );

  const tabs = React.useMemo(
    () =>
      (activeSection.tabs || []).map((t) => {
        const key = lower(t.name);
        const count = key === "trash"
          ? (isCompany ? counts.cmpTrash : counts.empTrash)
          : key === "offer-letters"
            ? counts.offerLetters
            : undefined;
        return { name: t.title || t.name, value: key, icon: t.icon, ...(count !== undefined ? { count } : {}) };
      }),
    [activeSection, isCompany, counts],
  );

  const renderCompanyCardBody = React.useCallback((item) => {
    const contact = [item.email, item.phone].filter(Boolean).join(" · ");
    const sig = [item.signatoryName, item.signatoryTitle].filter(Boolean).join(", ");
    return (
      <div className="mt-8 flex flex-column gap-8">
        {contact && <p className="mini-text text-gray line-clamp1">{contact}</p>}
        {sig && <p className="mini-text text-dark line-clamp1">Signatory: {sig}</p>}
        <div className="flex items-center gap-6">
          <Badge size="sm" theme="info" text={`${item.candidateCount || 0} candidates`} />
          <Badge size="sm" theme="success" text={`${item.hiredCount || 0} hired`} />
        </div>
        <div onClick={(e) => e.stopPropagation()} className="mt-4">
          <Button text="Open recruitment" version="v2" bg="primary" color="white" onClick={() => openRecruitment(item)} />
        </div>
      </div>
    );
  }, [openRecruitment]);

  const offerCompany = offerModal?.companyObj || activeCompanies.find((c) => String(getId(c)) === String(offerModal?.companyId)) || {};

  return (
    <>
      <MainLayout
        showSidebar
        sidebarTitle={hrPage.title || "HR"}
        sidebarItems={sidebarItems}
        selectedSidebarItem={selectedKey}
        onSidebarItemClick={(item) => { setSelectedKey(item?.key || "company"); setActiveTab("overview"); }}
        headerIcon={activeSection.icon || hrPage.icon}
        headerTitle={activeSection.title || hrPage.title}
        headerSub={activeSection.description || hrPage.description}
        entityName={isCompany ? "Company" : "Candidate"}
        addBtnText={isCompany ? "Add Company" : "Add Candidate"}
        itemName={isCompany ? "companies" : "candidates"}
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        filterFields={filterFields}
        showFilterBar={filterFields.length > 0}
        hasActiveFilters={companyFilter !== "all" || stageFilter !== "all"}
        onClearAllFilters={() => { setCompanyFilter("all"); setStageFilter("all"); }}
        data={tableRows}
        columns={isCompany ? (isTrash ? COMPANY_TRASH_COLS : []) : recruitmentColumns}
        loading={isCompany ? cmpLoading : empLoading}
        showCards={isCompany && !isTrash}
        renderCardBody={renderCompanyCardBody}
        showTable={!isCompany || isTrash}
        maxVisibleColumns={7}
        formFields={formFields}
        onSubmitForm={handleSubmit}
        onDelete={handleDelete}
        onBulkDelete={handleBulkDelete}
        tableTitle={isTrash ? `Deleted ${isCompany ? "Companies" : "Candidates"}` : isOffers ? "Offer Letters" : "Recruitment Pipeline"}
      >
        {!isCompany && !isTrash && !isOffers && (
          <div className="grid-cols-6 md-grid-cols-3 sm-grid-cols-2 gap-8 mb-12">
            {SUMMARY_KEYS.map(({ key, label }) => (
              <div key={key} className="bg-white rounded-5 border-ec p-12">
                <p className="mini-text text-gray font-500">{label}</p>
                <h3 className="title-text font-600 text-dark mt-4">{stageCounts[key] || 0}</h3>
              </div>
            ))}
          </div>
        )}
      </MainLayout>

      {offerModal && (
        <Modal isOpen={Boolean(offerModal)} onClose={() => setOfferModal(null)} title={`Offer Letter — ${offerModal.fullName}`} size="md" footer={null}>
          <div className="p-16 flex flex-column gap-12">
            <div className="bg-forth rounded-5 border-ec p-16 flex flex-column gap-8">
              <div className="flex items-center justify-between bordb pb-8">
                <div>
                  <h4 className="mid-text font-600 text-dark">{offerCompany.companyName || offerModal.companyName}</h4>
                  <p className="mini-text text-gray">{[offerCompany.industry, offerCompany.address].filter(Boolean).join(" · ")}</p>
                </div>
                <Badge size="sm" theme={offerModal.stage === "Hired" ? "success" : "info"} text={offerModal.stage} />
              </div>
              <p className="small-text text-dark">Dear <strong>{offerModal.fullName}</strong>,</p>
              <p className="small-text text-gray">
                We are pleased to offer you the position of <strong className="text-dark">{offerModal.position}</strong> at{" "}
                <strong className="text-dark">{offerCompany.companyName || offerModal.companyName}</strong> with a monthly compensation of{" "}
                <strong className="text-dark">{offerModal.salaryLabel}</strong>.
              </p>
              {offerModal.offerSentAt && <p className="mini-text text-gray">Issued: {formatDate(offerModal.offerSentAt)}</p>}
              {offerCompany.signatoryName && (
                <p className="mini-text text-dark mt-4">
                  Authorized Signatory: <strong>{offerCompany.signatoryName}</strong>
                  {offerCompany.signatoryTitle ? ` (${offerCompany.signatoryTitle})` : ""}
                </p>
              )}
            </div>
            <Fields type="textarea" label="Offer Notes / Terms (Optional)" value={offerNote} onChange={(v) => setOfferNote(typeof v === "string" ? v : v?.target?.value ?? "")} placeholder="Joining instructions, probation period, benefits..." />
            <div className="flex items-center justify-end gap-8">
              <Button text="Print" version="v2" bg="forth" color="dark" onClick={() => window.print()} />
              {offerModal.stage !== "Hired" && (
                <Button text={offerBusy ? "Saving..." : "Send Offer"} version="v2" bg="primary" color="white" disabled={offerBusy} onClick={() => handleSendOffer(false)} />
              )}
              {offerModal.stage === "Offer Sent" && (
                <Button text={offerBusy ? "Updating..." : "Mark Hired"} version="v2" bg="success" color="white" disabled={offerBusy} onClick={() => handleSendOffer(true)} />
              )}
            </div>
          </div>
        </Modal>
      )}
    </>
  );
};

export default React.memo(AdminHr);
