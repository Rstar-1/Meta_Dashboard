import React from "react";
import MainLayout from "../../components/layout/sections/MainLayout";
import Fields from "../../components/forms/Fields";
import Button from "../../components/common/Button";
import Icon from "../../components/common/Icon";
import { useSchedulerCrud } from "../../components/forms/sections/CrudForm";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad2 = (value) => String(value).padStart(2, "0");
const getDateKey = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
};
const formatTime = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "10:00 AM"
    : date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
};

const ScheduleCalendar = React.memo(({
  items,
  categoryFilter,
  categories,
  onCategoryChange,
  onDayAdd,
  onItemEdit,
}) => {
  const today = React.useMemo(() => new Date(), []);
  const [month, setMonth] = React.useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const monthIndex = month.getMonth();
  const year = month.getFullYear();
  const todayKey = getDateKey(today);

  const eventsByDay = React.useMemo(() => {
    const grouped = {};
    items.forEach((item) => {
      const key = getDateKey(item.scheduledAt);
      if (key) (grouped[key] ||= []).push(item);
    });
    Object.values(grouped).forEach((events) => {
      events.sort((left, right) => new Date(left.scheduledAt) - new Date(right.scheduledAt));
    });
    return grouped;
  }, [items]);

  const cells = React.useMemo(() => {
    const offset = new Date(year, monthIndex, 1).getDay();
    const days = new Date(year, monthIndex + 1, 0).getDate();
    const total = Math.ceil((offset + days) / 7) * 7;
    return Array.from({ length: total }, (_, index) => {
      const day = index - offset + 1;
      return day < 1 || day > days
        ? null
        : { day, key: `${year}-${pad2(monthIndex + 1)}-${pad2(day)}` };
    });
  }, [year, monthIndex]);

  const shiftMonth = (amount) => setMonth((date) => new Date(date.getFullYear(), date.getMonth() + amount, 1));

  return (
    <div>
      <div className="flex items-center justify-between gap-12">
        <div className="w-20">
          <Fields
            type="select"
            value={categoryFilter}
            options={[{ label: "All Categories", value: "all" }, ...categories.map((category) => ({ label: category, value: category }))]}
            onChange={(value) => onCategoryChange(typeof value === "string" ? value : value?.value || "all")}
            placeholder="All Categories"
          />
        </div>
        <div className="flex items-center gap-8">
          <Button type="button" icon="ChevronLeft" version="icon" bg="transparent" color="gray" border="gray" onClick={() => shiftMonth(-1)} aria-label="Previous month" />
          <p className="px-18 py-8 rounded-5 small-text bg-white border-ec">{MONTHS[monthIndex]} {year}</p>
          <Button type="button" icon="ChevronRight" version="icon" bg="transparent" color="gray" border="gray" onClick={() => shiftMonth(1)} aria-label="Next month" />
        </div>
      </div>

      <div className="border-ec rounded-5 overflow-hidden mt-10">
        <div className="grid-cols-7 bordb bg-primary">
          {WEEKDAYS.map((day) => <div key={day} className="p-10 small-text font-500 text-white uppercase">{day}</div>)}
        </div>
        <div className="grid-cols-7 bordb">
          {cells.map((cell, index) => {
            const dayEvents = cell ? eventsByDay[cell.key] || [] : [];
            const isToday = cell?.key === todayKey;
            return (
              <div
                key={cell?.key || `empty-${index}`}
                onClick={() => cell && onDayAdd(cell.key)}
                style={{
                  minHeight: 120,
                  padding: 8,
                  borderRight: (index + 1) % 7 === 0 ? "none" : "1px solid var(--tertiary)",
                  borderBottom: index >= cells.length - 7 ? "none" : "1px solid var(--tertiary)",
                  backgroundColor: cell ? "var(--white)" : "var(--forth)",
                  cursor: cell ? "pointer" : "default",
                }}
              >
                {cell && (
                  <>
                    <p className="small-text font-500 icon rounded-5" style={isToday ? { backgroundColor: "var(--primary)", color: "var(--white)" } : { color: "var(--gray)" }}>
                      {cell.day}
                    </p>
                    <div className="grid-cols-1 gap-6 mt-6">
                      {dayEvents.map((event) => {
                        const published = event.publishStatus === "Published";
                        const failed = event.publishStatus === "Failed";
                        return (
                          <div
                            key={event.id}
                            onClick={(clickEvent) => { clickEvent.stopPropagation(); onItemEdit(event); }}
                            className="p-10 rounded-5 border cursor-pointer bg-forth"
                          >
                            <div className="grid-cols-2 items-center gap-4 mb-4">
                              <p className="mini-text font-500 text-gray">
                                {formatTime(event.scheduledAt)}
                              </p>
                              <p className="mini-text font-400 uppercase line-clamp1" style={{ color: published ? "var(--success)" : failed ? "var(--danger)" : "var(--primary)" }}>
                                {published ? "Published" : failed ? "Failed" : event.category}
                              </p>
                            </div>
                            <div className="flex items-center gap-6">
                              <span className="rounded-5 flex items-center justify-center icon" style={{ backgroundColor: published ? "var(--success)" : failed ? "var(--danger)" : "var(--primary)", color: published ? "var(--white)" : failed ? "var(--white)" : "var(--white)" }}>
                                <Icon name={published ? "Check" : failed ? "Alert" : "Calendar"} width="10" height="10" />
                              </span>
                              <p className="small-text font-500 text-dark line-clamp1">{event.title}</p>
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
      <p className="mini-text text-gray mt-8">Select a date to create a schedule. Select an event to edit it.</p>
    </div>
  );
});
ScheduleCalendar.displayName = "ScheduleCalendar";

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
        <ScheduleCalendar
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
