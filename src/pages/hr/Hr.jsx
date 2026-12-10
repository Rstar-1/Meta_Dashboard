import React, { useCallback, useEffect, useMemo, useState } from "react";
import MainLayout from "../../components/layout/sections/MainLayout";
import { getCrudFormFields, sanitizeCrudFormData } from "../../components/forms/sections/CrudForm";
import { getCompaniesApi, getEmployeesApi } from "../../api/endpoints/hrApi";
import { useCompanies, useEmployees } from "../../feature/hrSlice";
import {
  applyAuditFields,
  extractRows,
  isOwnerOrAssignedVendor,
  resolveUserRef,
  useUserLookup,
} from "../../feature/useCatalogSection";
import { DEFAULT_PAGE, HR_PAGE, HR_SECTIONS, STATUS_OPTIONS } from "../../utils/apiData";
import { fileToBase64, isAdminOrDevAdmin, useCurrentUser } from "../../utils";

const resolveSingleImage = async (raw) => {
  const item = Array.isArray(raw) ? raw[0] : raw;
  if (item instanceof File || item instanceof Blob) return fileToBase64(item);
  return typeof item === "string" ? item.trim() : item?.url || item?.src || "";
};

const HrSectionView = ({ fixedSection }) => {
  const { user: currentUser, role: currentRole } = useCurrentUser();
  const userRole = currentUser || currentRole;
  const isPrivilegedAdmin = useMemo(() => isAdminOrDevAdmin(userRole), [userRole]);
  const { usersMap, hrOptions } = useUserLookup(currentUser);

  const companySlice = useCompanies();
  const employeeSlice = useEmployees();

  const [selectedSection, setSelectedSection] = useState(fixedSection || "Company");
  const activeSection = fixedSection || selectedSection;
  const isCompany = activeSection === "Company";

  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("all");
  const [counts, setCounts] = useState({ Company: 0, Employees: 0, all: 0, trash: 0 });
  const [companyOptions, setCompanyOptions] = useState([]);

  const pageConfig = useMemo(() => {
    if (!fixedSection) return DEFAULT_PAGE.find((p) => p.path === "/hr-management") || {};
    const targetPath = fixedSection === "Company" ? "/company" : "/employes";
    return HR_PAGE.find((p) => p.path === targetPath) || {};
  }, [fixedSection]);

  const activeSectionCfg = useMemo(
    () => HR_SECTIONS.find((s) => (s.key || s.name) === activeSection) || HR_SECTIONS[0],
    [activeSection],
  );

  const activeTabCfg = useMemo(
    () =>
      (activeSectionCfg.LayoutTabs || []).find((t) => String(t.value || t.name || "").toLowerCase() === activeTab) ||
      activeSectionCfg.LayoutTabs?.[0] ||
      {},
    [activeSectionCfg, activeTab],
  );

  const refreshCounts = useCallback(() => {
    const scopeLimit = isPrivilegedAdmin ? 100 : 500;
    Promise.allSettled([
      getCompaniesApi({ limit: scopeLimit, isDeleted: false }),
      getCompaniesApi({ limit: 50, isDeleted: true }),
      getEmployeesApi({ limit: scopeLimit, isDeleted: false }),
      getEmployeesApi({ limit: 50, isDeleted: true }),
    ]).then(([cAct, cDel, eAct, eDel]) => {
      const countOf = (res) => {
        if (res.status !== "fulfilled") return 0;
        const { rows, total } = extractRows(res.value);
        return isPrivilegedAdmin ? total : rows.filter((r) => isOwnerOrAssignedVendor(r, currentUser)).length;
      };
      const companyCount = countOf(cAct);
      const employeeCount = countOf(eAct);
      setCounts({
        Company: companyCount,
        Employees: employeeCount,
        all: isCompany ? companyCount : employeeCount,
        trash: isCompany ? countOf(cDel) : countOf(eDel),
      });
      if (cAct.status === "fulfilled") {
        const companyRows = extractRows(cAct.value).rows;
        const scopedCompanies = isPrivilegedAdmin ? companyRows : companyRows.filter((r) => isOwnerOrAssignedVendor(r, currentUser));
        setCompanyOptions(
          scopedCompanies.map((c) => ({
            label: c.companyName || c.name || c.id,
            value: String(c._id || c.id),
          })),
        );
      }
    });
  }, [isPrivilegedAdmin, isCompany, currentUser]);

  useEffect(() => {
    refreshCounts();
  }, [refreshCounts]);

  const activeSlice = isCompany ? companySlice : employeeSlice;
  const rawItems = isCompany ? companySlice.companies : employeeSlice.employees;
  const fetchFn = isCompany ? companySlice.getCompanies : employeeSlice.getEmployees;

  const handleFetch = useCallback(
    async (params = {}) => {
      const q = {
        ...params,
        page,
        limit: isPrivilegedAdmin ? params.limit || 10 : 500,
        isDeleted: activeTab === "trash",
      };
      if (search.trim()) q.search = search.trim();
      if (statusFilter !== "all") q.isActive = statusFilter === "Active";
      await fetchFn(q);
    },
    [fetchFn, page, isPrivilegedAdmin, activeTab, search, statusFilter],
  );

  const companyNameMap = useMemo(() => {
    const map = {};
    companyOptions.forEach((o) => { map[o.value] = o.label; });
    return map;
  }, [companyOptions]);

  const rows = useMemo(() => {
    const mapped = (Array.isArray(rawItems) ? rawItems : []).map((row) => {
      const cid = row.companyId?._id || row.companyId?.id || row.companyId;
      return {
        ...row,
        createdby: resolveUserRef(row.createdby || row.createdBy, usersMap) || row.createdby || row.createdBy || null,
        hrBy: resolveUserRef(row.hrBy || row.HrBy, usersMap) || row.hrBy || row.HrBy || null,
        ...(!isCompany ? { company: row.companyId?.companyName || row.company || companyNameMap[String(cid || "")] || "-" } : {}),
      };
    });
    return isPrivilegedAdmin ? mapped : mapped.filter((r) => isOwnerOrAssignedVendor(r, currentUser));
  }, [rawItems, usersMap, isCompany, companyNameMap, isPrivilegedAdmin, currentUser]);

  const visibleColumns = useMemo(() => {
    const base = activeTabCfg.columns || [];
    return isPrivilegedAdmin ? base : base.filter((c) => c?.accessor !== "hrBy" && String(c?.header || "").trim().toLowerCase() !== "hr");
  }, [activeTabCfg.columns, isPrivilegedAdmin]);

  const sidebarItems = useMemo(
    () => HR_SECTIONS.map((s) => ({ ...s, count: counts[s.key] ?? 0 })),
    [counts],
  );

  const tabs = useMemo(
    () =>
      (activeSectionCfg.LayoutTabs || []).map((t) => {
        const val = String(t.value || t.name || "all").toLowerCase();
        return { ...t, value: val, count: counts[val] ?? 0 };
      }),
    [activeSectionCfg.LayoutTabs, counts],
  );

  const handleSidebarClick = useCallback((item) => {
    setSelectedSection(item?.key || "Company");
    setActiveTab("all");
    setSearch("");
    setStatusFilter("all");
    setPage(1);
  }, []);

  const handleTabChange = useCallback((tabVal) => {
    setActiveTab(tabVal || "all");
    setPage(1);
  }, []);

  const filterFields = useMemo(
    () => [{ type: "select", label: "Status", options: STATUS_OPTIONS, value: statusFilter, onChange: (v) => { setStatusFilter(typeof v === "string" ? v : v?.value || "all"); setPage(1); } }],
    [statusFilter],
  );

  const formFields = useCallback(
    ({ editingItem }) =>
      getCrudFormFields(isCompany ? "company" : "employee", {
        editingCompany: editingItem,
        editingEmployee: editingItem,
        companyOptions,
        hrOptions,
        userRole,
      }),
    [isCompany, companyOptions, hrOptions, userRole],
  );

  const transformPayload = useCallback(
    async (_formData, { editingItem, basePayload }) => {
      const entity = isCompany ? "company" : "employee";
      const cleaned = sanitizeCrudFormData(basePayload, { userRole, isEditing: Boolean(editingItem), entity });
      if (cleaned.image !== undefined) cleaned.image = await resolveSingleImage(cleaned.image);
      if (!isCompany && cleaned.salary !== undefined && cleaned.salary !== "") cleaned.salary = Number(cleaned.salary);
      if (!isCompany && !cleaned.companyId) {
        if (editingItem) cleaned.companyId = null;
        else delete cleaned.companyId;
      }
      return applyAuditFields(cleaned, currentUser, Boolean(editingItem), "hrBy", "HrBy");
    },
    [isCompany, userRole, currentUser],
  );

  const handleAdd = useCallback(async (p) => { const r = await (isCompany ? companySlice.addCompany(p) : employeeSlice.addEmployee(p)); refreshCounts(); return r; }, [isCompany, companySlice, employeeSlice, refreshCounts]);
  const handleEdit = useCallback(async (id, p) => { const r = await (isCompany ? companySlice.editCompany(id, p) : employeeSlice.editEmployee(id, p)); refreshCounts(); return r; }, [isCompany, companySlice, employeeSlice, refreshCounts]);
  const handleDelete = useCallback(async (id, perm = false) => { const r = await (isCompany ? companySlice.removeCompany(id, perm) : employeeSlice.removeEmployee(id, perm)); refreshCounts(); return r; }, [isCompany, companySlice, employeeSlice, refreshCounts]);
  const handleBulkDelete = useCallback(async (d) => { const r = await (isCompany ? companySlice.bulkRemoveCompanies(d) : employeeSlice.bulkRemoveEmployees(d)); refreshCounts(); return r; }, [isCompany, companySlice, employeeSlice, refreshCounts]);

  return (
    <MainLayout
      entityName={isCompany ? "Company" : "Employee"}
      itemName={isCompany ? "company" : "employee"}
      pageConfig={pageConfig}
      showSidebar={!fixedSection}
      sidebarItems={!fixedSection ? sidebarItems : undefined}
      selectedSidebarItem={!fixedSection ? activeSection : undefined}
      onSidebarItemClick={!fixedSection ? handleSidebarClick : undefined}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      filterFields={filterFields}
      hasActiveFilters={statusFilter !== "all"}
      onClearAllFilters={() => { setStatusFilter("all"); setPage(1); }}
      searchQuery={search}
      onSearchChange={(v) => { setSearch(typeof v === "string" ? v : v?.target?.value ?? ""); setPage(1); }}
      currentPage={page}
      onPageChange={setPage}
      columns={visibleColumns}
      data={rows}
      total={isPrivilegedAdmin ? activeSlice.total : rows.length}
      loading={activeSlice.loading}
      maxVisibleColumns={6}
      formFields={formFields}
      transformPayload={transformPayload}
      onFetch={handleFetch}
      onAdd={handleAdd}
      onEdit={handleEdit}
      onDelete={handleDelete}
      onBulkDelete={handleBulkDelete}
    />
  );
};

export default React.memo(HrSectionView);
