import React, { useCallback, useMemo, useState } from "react";
import MainLayout from "../../components/layout/sections/MainLayout";
import { DEFAULT_PAGE, INITIAL_SCHEDULES } from "../../utils/apiData";

const Scheduler = () => {
  const pageConfig = useMemo(() => DEFAULT_PAGE.find((p) => p.path === "/scheduler") || {}, []);
  const [schedules, setSchedules] = useState(INITIAL_SCHEDULES);
  const [selectedRole, setSelectedRole] = useState("Vendor");
  const [activeTab, setActiveTab] = useState("overview");

  const data = useMemo(
    () =>
      schedules.filter((s) =>
        activeTab === "trash"
          ? s.isDeleted
          : !s.isDeleted && String(s.role || "").toLowerCase() === selectedRole.toLowerCase(),
      ),
    [schedules, activeTab, selectedRole],
  );

  const handleAdd = useCallback(async (payload) => {
    setSchedules((prev) => [
      { ...payload, id: `SCH-${String(prev.length + 1).padStart(3, "0")}`, role: payload.role || selectedRole, isDeleted: false },
      ...prev,
    ]);
  }, [selectedRole]);

  const handleEdit = useCallback(async (id, payload) => {
    setSchedules((prev) => prev.map((it) => (it.id === id ? { ...it, ...payload } : it)));
  }, []);

  const handleDelete = useCallback(async (id, permanent) => {
    setSchedules((prev) =>
      permanent ? prev.filter((it) => it.id !== id) : prev.map((it) => (it.id === id ? { ...it, isDeleted: true } : it)),
    );
  }, []);

  const handleBulkDelete = useCallback(async ({ ids = [], permanent } = {}) => {
    const setIds = new Set(ids.map(String));
    setSchedules((prev) =>
      permanent
        ? prev.filter((it) => !setIds.has(String(it.id)))
        : prev.map((it) => (setIds.has(String(it.id)) ? { ...it, isDeleted: true } : it)),
    );
  }, []);

  return (
    <MainLayout
      entityName="Scheduler"
      itemName="scheduler"
      pageConfig={pageConfig}
      allItems={schedules}
      selectedSidebarItem={selectedRole}
      onSidebarItemClick={(item) => setSelectedRole(item.name)}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      data={data}
      total={data.length}
      onAdd={handleAdd}
      onEdit={handleEdit}
      onDelete={handleDelete}
      onBulkDelete={handleBulkDelete}
      maxVisibleColumns={6}
    />
  );
};

export default React.memo(Scheduler);
