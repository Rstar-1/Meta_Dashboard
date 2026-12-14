import React from "react";
import MainLayout from "../../components/layout/sections/MainLayout";
import Fields from "../../components/forms/Fields";
import { useSchedulerCrud } from "../../components/forms/sections/CrudForm";

const Scheduler = () => {
  const layoutRef = React.useRef(null);
  const scheduler = useSchedulerCrud();
  const onDayAdd = React.useCallback((date) => {
    const selectedCategory = scheduler.categoryFilter !== "all"
      ? scheduler.categoryFilter
      : scheduler.categoriesForRole?.[0];
    layoutRef.current?.openAdd({ role: scheduler.activeRole, category: selectedCategory, scheduledDate: date, scheduledTime: "10:00" });
  }, [scheduler.activeRole, scheduler.categoryFilter, scheduler.categoriesForRole]);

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
          categories={scheduler.categoriesForRole}
          onCategoryChange={scheduler.setCategoryFilter}
          onDayAdd={onDayAdd}
          onItemEdit={(item) => layoutRef.current?.openEdit(item)}
        />
      )}
    </MainLayout>
  );
};

export default React.memo(Scheduler);
