import React from "react";
import MainLayout from "../../components/layout/sections/MainLayout";
import Fields from "../../components/forms/Fields";
import { useSchedulerCrud } from "../../components/forms/sections/CrudForm";

const Scheduler = () => {
  const layoutRef = React.useRef(null);
  const scheduler = useSchedulerCrud();
  const categories = React.useMemo(() => {
    const list = scheduler.categoriesForRole || [];
    return !scheduler.isAdmin && scheduler.activeRole === "Vendor"
      ? list.filter((category) => String(category).toLowerCase() !== "leads")
      : list;
  }, [scheduler.categoriesForRole, scheduler.activeRole, scheduler.isAdmin]);

  const onDayAdd = React.useCallback((date) => {
    const selectedCategory = scheduler.categoryFilter !== "all"
      ? scheduler.categoryFilter
      : categories?.[0];
    layoutRef.current?.openAdd({ role: scheduler.activeRole, category: selectedCategory, scheduledDate: date, scheduledTime: "10:00" });
  }, [scheduler.activeRole, scheduler.categoryFilter, categories]);

  return (
    <MainLayout
      ref={layoutRef}
      {...scheduler}
      pagePath="/scheduler"
      maxVisibleColumns={5}
      searchPlaceholder="Search scheduled tasks..."
    >
      {scheduler.activeTab === "scheduler" && (
        <Fields
          type="schedule-calendar"
          items={scheduler.data}
          categoryFilter={scheduler.categoryFilter}
          categories={categories}
          onCategoryChange={scheduler.setCategoryFilter}
          onDayAdd={onDayAdd}
          onItemEdit={(item) => layoutRef.current?.openEdit(item)}
          maxVisible={2}
        />
      )}
    </MainLayout>
  );
};

export default React.memo(Scheduler);
