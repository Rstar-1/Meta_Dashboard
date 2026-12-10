import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import MainLayout from "../../components/layout/sections/MainLayout";
import Fields from "../../components/forms/Fields";
import Button from "../../components/common/Button";
import Icon from "../../components/common/Icon";
import {
  getBlogCategoryFormFields,
  getBlogFormFields,
  getLeadFormFields,
  getProductCategoryFormFields,
  getProductFormFields,
  getSeoFormFields,
  sanitizeCrudFormData,
} from "../../components/forms/sections/CrudForm";
import { getSchedulesApi } from "../../api/endpoints/schedulerApi";
import { getProductCategoriesApi } from "../../api/endpoints/productCategoryApi";
import { getBlogCategoriesApi } from "../../api/endpoints/blogCategoryApi";
import { getProductsApi } from "../../api/endpoints/productApi";
import { getUsersApi } from "../../api/endpoints/userApi";
import { useSchedules } from "../../feature/schedulerSlice";
import { extractRows, isOwnerOrAssignedVendor } from "../../feature/useCatalogSection";
import { DEFAULT_PAGE } from "../../utils/apiData";
import { fileToBase64, isAdminOrDevAdmin, useCurrentUser } from "../../utils";

const ROLE_OPTIONS = ["Vendor", "Manager", "HR", "Accountant"];
const ROLE_CATEGORY_MAP = {
  Vendor: ["Products", "Products Category", "Blog", "Blog Category", "Seo", "Leads"],
  Manager: ["Facebook", "Instagram", "Youtube", "Whatsapp", "Gmail", "SMS"],
  HR: ["Location", "Company", "Employees"],
  Accountant: ["Accounts", "Invoice", "Profit & Loss"],
};
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MODULE_SECTION_KEY = { Products: "Products", "Products Category": "Product Category", Blog: "Blogs", "Blog Category": "Blog Category", Seo: "Seo", Leads: "Leads" };

const pad2 = (n) => String(n).padStart(2, "0");
const toDateKey = (v) => {
  if (!v) return "";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v).slice(0, 10) : `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
const toTime24 = (v) => {
  if (!v) return "";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v).slice(11, 16) : `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};
const formatTime12 = (v) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "10:00 AM" : d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
};
const buildModuleFields = (category, { editingMod, prodCats, blogCats, products, vendorOptions, userRole, leadCat, onLeadCatChange }) => {
  const list =
    category === "Products"
      ? getProductFormFields({ editingProduct: editingMod, categoryOptions: prodCats, vendorOptions, userRole })
      : category === "Products Category"
        ? getProductCategoryFormFields({ editingCategory: editingMod, vendorOptions, userRole })
        : category === "Blog"
          ? getBlogFormFields({ editingBlog: editingMod, categoryOptions: blogCats, vendorOptions, userRole })
          : category === "Blog Category"
            ? getBlogCategoryFormFields({ editingCategory: editingMod, vendorOptions, userRole })
            : category === "Seo"
              ? getSeoFormFields({ editingSeo: editingMod, vendorOptions, userRole })
              : category === "Leads"
                ? getLeadFormFields({ editingLead: editingMod, userRole, productOptions: products, vendorOptions, selectedCategory: leadCat || editingMod?.category || "enquiry", onCategoryChange: onLeadCatChange })
                : [];
  return list.map((f) => ({ ...f, name: `mod__${f.name}` }));
};

const ScheduleCalendar = React.memo(({ items, selectedRole, categoryFilter, categoryOptions, onCategoryFilterChange, onDayAdd, onItemEdit }) => {
  const today = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const todayKey = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;

  const eventsByDay = useMemo(() => {
    const map = {};
    items.forEach((it) => {
      const k = toDateKey(it.scheduledAt);
      if (k) (map[k] = map[k] || []).push(it);
    });
    Object.values(map).forEach((l) => l.sort((a, b) => new Date(a.scheduledAt || 0) - new Date(b.scheduledAt || 0)));
    return map;
  }, [items]);

  const cells = useMemo(() => {
    const first = new Date(year, month, 1).getDay();
    const days = new Date(year, month + 1, 0).getDate();
    const total = Math.ceil((first + days) / 7) * 7;
    return Array.from({ length: total }, (_, i) => {
      const d = i - first + 1;
      return d < 1 || d > days ? null : { dayNum: d, dateKey: `${year}-${pad2(month + 1)}-${pad2(d)}` };
    });
  }, [year, month]);

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h3 className="mid-text font-500 text-dark">Publishing Calendar &amp; Scheduler</h3>
          <p className="mini-text text-gray mt-2">Schedule {selectedRole} tasks with date &amp; time for automatic publishing</p>
        </div>
        <div className="flex items-center gap-8 flex-wrap">
          <div style={{ minWidth: "170px" }}>
            <Fields
              type="select"
              value={categoryFilter}
              options={[{ label: "All Categories", value: "all" }, ...categoryOptions]}
              onChange={(v) => onCategoryFilterChange(typeof v === "string" ? v : v?.value || "all")}
              placeholder="All Categories"
            />
          </div>
          <Button type="button" icon="ChevronLeft" version="icon" bg="transparent" color="gray" border="gray" onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))} aria-label="Previous month" />
          <span className="px-14 py-6 rounded-5 border-ec mini-text font-600 text-dark bg-white">{MONTH_NAMES[month]} {year}</span>
          <Button type="button" icon="ChevronRight" version="icon" bg="transparent" color="gray" border="gray" onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))} aria-label="Next month" />
        </div>
      </div>

      <div className="border-ec rounded-5 overflow-hidden mt-10">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
          {WEEKDAYS.map((day) => <div key={day} className="p-10 text-center mini-text font-500 text-gray">{day}</div>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
          {cells.map((cell, idx) => {
            const list = cell ? eventsByDay[cell.dateKey] || [] : [];
            const isToday = cell?.dateKey === todayKey;
            return (
              <div
                key={cell ? cell.dateKey : `empty-${idx}`}
                onClick={() => cell && onDayAdd(cell.dateKey)}
                style={{
                  minHeight: "116px",
                  padding: "8px",
                  borderRight: (idx + 1) % 7 === 0 ? "none" : "1px solid #e2e8f0",
                  borderBottom: idx >= cells.length - 7 ? "none" : "1px solid #e2e8f0",
                  backgroundColor: cell ? "#ffffff" : "#f8fafc",
                  cursor: cell ? "pointer" : "default",
                }}
              >
                {cell && (
                  <>
                    <div className="flex items-center justify-between mb-6">
                      <span className="mini-text font-600 flex items-center justify-center rounded-full" style={isToday ? { width: 22, height: 22, backgroundColor: "#4f46e5", color: "#ffffff" } : { color: "#475569" }}>
                        {cell.dayNum}
                      </span>
                    </div>
                    <div className="flex flex-column gap-6">
                      {list.map((ev) => {
                        const isPub = ev.publishStatus === "Published";
                        const isFail = ev.publishStatus === "Failed";
                        return (
                          <div
                            key={ev.id}
                            onClick={(e) => { e.stopPropagation(); onItemEdit(ev); }}
                            style={{ padding: "6px 8px", borderRadius: "6px", border: "1px solid #e2e8f0", backgroundColor: "#ffffff", boxShadow: "0 1px 3px rgba(15, 23, 42, 0.06)" }}
                          >
                            <div className="flex items-center justify-between gap-4" style={{ marginBottom: "3px" }}>
                              <span style={{ fontSize: "10px", color: "#64748b" }}>{formatTime12(ev.scheduledAt)}</span>
                              <span style={{ fontSize: "9.5px", fontWeight: 700, textTransform: "uppercase", color: isPub ? "#16a34a" : isFail ? "#dc2626" : "#4f46e5" }}>
                                {isPub ? "PUBLISHED" : isFail ? "FAILED" : String(ev.category || "TASK").toUpperCase()}
                              </span>
                            </div>
                            <div className="flex items-center gap-6">
                              <span className="rounded-5 flex items-center justify-center" style={{ width: 18, height: 18, flexShrink: 0, backgroundColor: isPub ? "#dcfce7" : isFail ? "#fee2e2" : "#e0e7ff", color: isPub ? "#15803d" : isFail ? "#dc2626" : "#4338ca" }}>
                                <Icon name={isPub ? "Check" : isFail ? "Alert" : "Calendar"} width="10" height="10" />
                              </span>
                              <span className="mini-text font-600 text-dark line-clamp1">{ev.title}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});
ScheduleCalendar.displayName = "ScheduleCalendar";

const Scheduler = () => {
  const layoutRef = useRef(null);
  const { user: currentUser, role: currentRole } = useCurrentUser();
  const userRole = currentUser || currentRole;
  const isPrivilegedAdmin = useMemo(() => isAdminOrDevAdmin(userRole), [userRole]);
  const loggedRoleLabel = useMemo(() => {
    const raw = String(currentUser?.rolename || currentUser?.role || currentRole || "Vendor").trim();
    return ROLE_OPTIONS.find((r) => r.toLowerCase() === raw.toLowerCase()) || "Vendor";
  }, [currentUser, currentRole]);

  const { schedules, total, loading, getSchedules, addSchedule, editSchedule, removeSchedule, bulkRemoveSchedules } = useSchedules();
  const pageConfig = useMemo(() => DEFAULT_PAGE.find((p) => p.path === "/scheduler") || {}, []);
  const [selectedRole, setSelectedRole] = useState("Vendor");
  const activeRole = isPrivilegedAdmin ? selectedRole : loggedRoleLabel;
  const [activeTab, setActiveTab] = useState("scheduler");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [tabCounts, setTabCounts] = useState({ scheduler: 0, documents: 0, trash: 0 });
  const [roleCounts, setRoleCounts] = useState({});
  const [draftRole, setDraftRole] = useState(null);
  const [draftCategory, setDraftCategory] = useState(null);
  const [leadCat, setLeadCat] = useState(null);
  const [lookups, setLookups] = useState({ prodCats: [], blogCats: [], products: [], vendors: [] });

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      getProductCategoriesApi({ limit: 100, isDeleted: false }),
      getBlogCategoriesApi({ limit: 100, isDeleted: false }),
      getProductsApi({ limit: 100, isDeleted: false }),
      getUsersApi({ limit: 300, isDeleted: false }),
    ]).then(([pcRes, bcRes, pRes, uRes]) => {
      if (!active) return;
      const scope = (r) => {
        const list = r.status === "fulfilled" ? extractRows(r.value).rows : [];
        return isPrivilegedAdmin ? list : list.filter((it) => isOwnerOrAssignedVendor(it, currentUser));
      };
      const toOpt = (it, key) => ({ label: it[key] || it.title || it.name || it.id, value: String(it._id || it.id), id: it._id || it.id, _id: it._id || it.id });
      const vendors = (uRes.status === "fulfilled" ? extractRows(uRes.value).rows : [])
        .filter((u) => String(u?.roleId?.rolename || u?.rolename || u?.role || "").toLowerCase().includes("vendor"))
        .map((u) => ({ label: `${u.fullname || u.name || "Vendor"}${u.mobile ? ` (${u.mobile})` : ""}`, value: String(u._id || u.id) }));
      setLookups({
        prodCats: scope(pcRes).map((c) => toOpt(c, "categoryName")),
        blogCats: scope(bcRes).map((c) => toOpt(c, "categoryName")),
        products: scope(pRes).map((p) => toOpt(p, "productName")),
        vendors,
      });
    });
    return () => { active = false; };
  }, [isPrivilegedAdmin, currentUser]);

  const refreshCounts = useCallback(() => {
    Promise.allSettled([
      getSchedulesApi({ limit: 200, isDeleted: false }),
      getSchedulesApi({ limit: 200, isDeleted: true }),
    ]).then(([actRes, trashRes]) => {
      const actRows = actRes.status === "fulfilled" ? extractRows(actRes.value).rows : [];
      const trashRows = trashRes.status === "fulfilled" ? extractRows(trashRes.value).rows : [];
      const rCounts = {};
      ROLE_OPTIONS.forEach((r) => { rCounts[r] = actRows.filter((s) => String(s.role || "").toLowerCase() === r.toLowerCase()).length; });
      setRoleCounts(rCounts);
      const activeForRole = actRows.filter((s) => String(s.role || "").toLowerCase() === activeRole.toLowerCase()).length;
      setTabCounts({ scheduler: activeForRole, documents: activeForRole, trash: trashRows.length });
    });
  }, [activeRole]);

  useEffect(() => { refreshCounts(); }, [refreshCounts]);

  const handleFetch = useCallback(
    async (params = {}) => {
      const isTable = activeTab === "documents" || activeTab === "trash";
      await getSchedules({
        ...params,
        page: isTable ? params.page || 1 : 1,
        limit: isTable ? params.limit || 20 : 200,
        ...(activeTab !== "trash" ? { role: activeRole } : {}),
      });
      refreshCounts();
    },
    [activeTab, activeRole, getSchedules, refreshCounts],
  );

  useEffect(() => {
    const t = setInterval(() => { handleFetch({ page: 1 }); }, 15000);
    return () => clearInterval(t);
  }, [handleFetch]);

  const filteredData = useMemo(() => {
    const list = Array.isArray(schedules) ? schedules : [];
    return activeTab === "scheduler" && categoryFilter !== "all"
      ? list.filter((s) => String(s.category || "").toLowerCase() === categoryFilter.toLowerCase())
      : list;
  }, [schedules, activeTab, categoryFilter]);

  const handleFormChange = useCallback((name, value) => {
    if (name === "__reset__") {
      setDraftRole(null);
      setDraftCategory(null);
      setLeadCat(null);
      return;
    }
    const clean = typeof value === "object" ? value?.value ?? value?.target?.value ?? "" : value;
    if (name === "role") {
      setDraftRole(clean);
      const allowed = ROLE_CATEGORY_MAP[clean] || [];
      setDraftCategory((prev) => (prev && allowed.includes(prev) ? prev : allowed[0] || ""));
    } else if (name === "category") {
      setDraftCategory(clean);
    } else if (name === "mod__category") {
      setLeadCat(clean);
    }
  }, []);

  const formFields = useCallback(
    ({ editingItem, prefill }) => {
      const curRole = draftRole ?? editingItem?.role ?? prefill?.role ?? activeRole;
      const catChoices = ROLE_CATEGORY_MAP[curRole] || ROLE_CATEGORY_MAP.Vendor;
      const rawCat = draftCategory ?? editingItem?.category ?? prefill?.category ?? catChoices[0];
      const curCat = catChoices.includes(rawCat) ? rawCat : catChoices[0];
      const baseFields = [
        { name: "title", label: "Task Title", type: "text", defaultValue: editingItem?.title || "", placeholder: "Enter schedule title", validation: { required: true } },
        {
          name: "role",
          label: "Role",
          type: "select",
          value: curRole,
          options: (isPrivilegedAdmin ? ROLE_OPTIONS : [activeRole]).map((r) => ({ label: r, value: r })),
          validation: { required: true },
        },
        {
          name: "category",
          label: "Category",
          type: "select",
          value: curCat,
          options: catChoices.map((c) => ({ label: c, value: c })),
          validation: { required: true },
        },
        {
          name: "priority",
          label: "Priority",
          type: "select",
          defaultValue: editingItem?.priority || "medium",
          options: [{ label: "Low", value: "low" }, { label: "Medium", value: "medium" }, { label: "High", value: "high" }],
        },
        {
          name: "scheduledDate",
          label: "Scheduled Date",
          type: "datepicker",
          defaultValue: toDateKey(editingItem?.scheduledAt || prefill?.scheduledDate || prefill?.scheduledAt),
          validation: { required: true },
        },
        {
          name: "scheduledTime",
          label: "Scheduled Time",
          type: "time",
          defaultValue: toTime24(editingItem?.scheduledAt) || prefill?.scheduledTime || "10:00",
          validation: { required: true },
        },
      ];
      const modFields = buildModuleFields(curCat, {
        editingMod: editingItem?.payload || null,
        prodCats: lookups.prodCats,
        blogCats: lookups.blogCats,
        products: lookups.products,
        vendorOptions: lookups.vendors,
        userRole,
        leadCat,
        onLeadCatChange: setLeadCat,
      });
      return [...baseFields, ...modFields];
    },
    [draftRole, draftCategory, activeRole, isPrivilegedAdmin, lookups, userRole, leadCat],
  );

  const transformPayload = useCallback(
    async (_formData, { editingItem, basePayload }) => {
      const scheduleCat = basePayload.category || draftCategory || "Products";
      const activeModNames = new Set(
        buildModuleFields(scheduleCat, {
          editingMod: editingItem?.payload || null,
          prodCats: lookups.prodCats,
          blogCats: lookups.blogCats,
          products: lookups.products,
          vendorOptions: lookups.vendors,
          userRole,
          leadCat,
          onLeadCatChange: setLeadCat,
        }).map((f) => f.name),
      );
      const modRaw = {};
      Object.entries(basePayload || {}).forEach(([k, v]) => {
        if (k.startsWith("mod__") && activeModNames.has(k)) modRaw[k.slice(5)] = v;
      });
      const resolveFile = async (raw) => {
        const item = Array.isArray(raw) ? raw[0] : raw;
        if (item instanceof File || item instanceof Blob) return fileToBase64(item);
        return typeof item === "string" ? item.trim() : item?.url || item?.src || "";
      };
      if (modRaw.image !== undefined) modRaw.image = await resolveFile(modRaw.image);
      if (Array.isArray(modRaw.images)) modRaw.images = (await Promise.all(modRaw.images.map(resolveFile))).filter(Boolean);
      ["price", "totalStock", "rating"].forEach((k) => { if (modRaw[k] !== undefined && modRaw[k] !== "") modRaw[k] = Number(modRaw[k]); });
      if (modRaw.noindex !== undefined) modRaw.noindex = modRaw.noindex === true || modRaw.noindex === "true";

      const creatorId = currentUser?._id?.$oid || currentUser?._id || currentUser?.id || "";
      if (!modRaw.createdBy && creatorId) modRaw.createdBy = creatorId;
      const sanitizedMod = sanitizeCrudFormData(modRaw, { userRole, isEditing: Boolean(editingItem), entity: MODULE_SECTION_KEY[scheduleCat] || scheduleCat });
      const scheduledAt = basePayload.scheduledDate
        ? `${basePayload.scheduledDate}T${basePayload.scheduledTime || "10:00"}`
        : basePayload.scheduledAt;

      return {
        title: basePayload.title,
        role: isPrivilegedAdmin ? basePayload.role || activeRole : activeRole,
        category: scheduleCat,
        priority: basePayload.priority || "medium",
        scheduledAt,
        isActive: basePayload.isActive !== undefined ? Boolean(basePayload.isActive) : true,
        payload: sanitizedMod,
      };
    },
    [currentUser, draftCategory, lookups, userRole, leadCat, isPrivilegedAdmin, activeRole],
  );

  const sidebarItems = useMemo(
    () => (pageConfig.LayoutSidebar || []).map((s) => ({ ...s, count: roleCounts[s.name] ?? 0 })),
    [pageConfig.LayoutSidebar, roleCounts],
  );
  const tabs = useMemo(
    () => (pageConfig.LayoutTabs || []).map((t) => {
      const val = String(t.value || t.name || "").toLowerCase();
      return { ...t, value: val, count: tabCounts[val] ?? 0 };
    }),
    [pageConfig.LayoutTabs, tabCounts],
  );
  const roleCategoryOptions = useMemo(() => (ROLE_CATEGORY_MAP[activeRole] || []).map((c) => ({ label: c, value: c })), [activeRole]);

  const handleAdd = useCallback(async (p) => { const r = await addSchedule(p); refreshCounts(); return r; }, [addSchedule, refreshCounts]);
  const handleEdit = useCallback(async (id, p) => { const r = await editSchedule(id, p); refreshCounts(); return r; }, [editSchedule, refreshCounts]);
  const handleDelete = useCallback(async (id, perm) => { const r = await removeSchedule(id, perm); refreshCounts(); return r; }, [removeSchedule, refreshCounts]);
  const handleBulkDelete = useCallback(async (d) => { const r = await bulkRemoveSchedules(d); refreshCounts(); return r; }, [bulkRemoveSchedules, refreshCounts]);

  return (
    <MainLayout
      ref={layoutRef}
      entityName="Scheduler"
      itemName="scheduler"
      pageConfig={pageConfig}
      showSidebar={isPrivilegedAdmin}
      sidebarItems={sidebarItems}
      selectedSidebarItem={activeRole}
      onSidebarItemClick={(item) => { setSelectedRole(item.name); setCategoryFilter("all"); }}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      data={filteredData}
      total={total}
      loading={loading}
      formFields={formFields}
      onFormChange={handleFormChange}
      transformPayload={transformPayload}
      showAddButton={false}
      onFetch={handleFetch}
      onAdd={handleAdd}
      onEdit={handleEdit}
      onDelete={handleDelete}
      onBulkDelete={handleBulkDelete}
      maxVisibleColumns={7}
    >
      {activeTab === "scheduler" && (
        <ScheduleCalendar
          items={filteredData}
          selectedRole={activeRole}
          categoryFilter={categoryFilter}
          categoryOptions={roleCategoryOptions}
          onCategoryFilterChange={setCategoryFilter}
          onDayAdd={(dateKey) => layoutRef.current?.openAdd({ role: activeRole, scheduledDate: dateKey, scheduledTime: "10:00" })}
          onItemEdit={(item) => layoutRef.current?.openEdit(item)}
        />
      )}
    </MainLayout>
  );
};

export default React.memo(Scheduler);
