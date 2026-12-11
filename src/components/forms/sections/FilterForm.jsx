import React from "react";
import Fields from "../Fields";
import Button from "../../common/Button";
import Icon from "../../common/Icon";
import { STATUS_OPTIONS } from "../../../utils/apiData";

export const COMMON_STATUS_OPTIONS = STATUS_OPTIONS;

const lower = (v) => String(v || "").toLowerCase();
const cap = (v) => String(v || "").replace(/^./, (c) => c.toUpperCase());
const readVal = (v, fb = "") => (typeof v === "string" ? v : v?.target?.value ?? v?.value ?? v?.name ?? fb);

const STATUS_MATCHERS = {
  Active: (it) => it?.isActive !== false,
  Inactive: (it) => it?.isActive === false,
};

export const matchesFilters = (item, { statusFilter = "all", filterValues = {}, searchQuery = "" } = {}) => {
  const q = searchQuery.trim().toLowerCase();
  const matchStatus = STATUS_MATCHERS[statusFilter];
  const texts = Object.entries(filterValues).filter(([, val]) => String(val || "").trim());
  return (
    (!matchStatus || matchStatus(item)) &&
    texts.every(([k, val]) => lower(item?.[k]).includes(lower(val).trim())) &&
    (!q || Object.values(item || {}).some((v) => typeof v !== "object" && lower(v).includes(q)))
  );
};

const FilterForm = React.memo(({ fields = [], children, cols = 4, gap = "gap-12", className = "", ...props }) => (
  <div className={`grid-cols-${cols} ${gap} ${className}`.trim()} {...props}>
    {Array.isArray(fields) &&
      fields.map((field, idx) =>
        field ? (
          <Fields
            key={field.name || field.id || idx}
            type={field.type || "select"}
            {...field}
            options={field.options || []}
          />
        ) : null,
      )}
    {children}
  </div>
));
FilterForm.displayName = "FilterForm";

export const FilterBar = React.memo(({
  entityName = "Item",
  filterDescription,
  filterFields = [],
  filterKeys,
  showFilterBar = true,
  showStatusFilter = true,
  statusFilter = "all",
  onStatusChange,
  filterValues = {},
  onFilterValueChange,
  hasActiveFilters = false,
  onClearAllFilters,
}) => {
  const [open, setOpen] = React.useState(false);
  const hiddenByEmpty = Array.isArray(filterKeys) && filterKeys.length === 0;

  const inputs = React.useMemo(() => {
    if (!showFilterBar || hiddenByEmpty) return null;
    if (filterFields.length) return <FilterForm fields={filterFields} className="sm-grid-cols-1" />;
    const keys = Array.isArray(filterKeys) && filterKeys.length ? filterKeys : showStatusFilter ? ["status"] : [];
    if (!keys.length) return null;

    return (
      <FilterForm
        className="sm-grid-cols-1"
        fields={keys.map((spec) =>
          spec && typeof spec === "object"
            ? spec
            : lower(spec) === "status"
              ? { name: "status", type: "select", label: keys.length === 1 ? `${entityName} Status` : "Status", options: STATUS_OPTIONS, value: statusFilter, onChange: (v) => onStatusChange?.(readVal(v, "all")) }
              : { name: spec, type: "text", label: lower(spec) === "id" ? "ID" : cap(spec), placeholder: `Filter by ${spec}...`, value: filterValues[spec] || "", onChange: (v) => onFilterValueChange?.(spec, readVal(v)) },
        )}
      />
    );
  }, [showFilterBar, hiddenByEmpty, filterFields, filterKeys, showStatusFilter, entityName, statusFilter, onStatusChange, filterValues, onFilterValueChange]);

  if (!inputs) return null;

  return (
    <div>
      <div className="flex items-center justify-between py-12 px-12 bg-white">
        <p className="small-text text-gray">{filterDescription || `Filter ${entityName.toLowerCase()}s by status or search keywords`}</p>
        <div className="flex items-center gap-8">
          <Button
            version="v2"
            bg={open ? "secondary" : "white"}
            color={open ? "white" : "secondary"}
            border="secondary"
            onClick={() => setOpen((p) => !p)}
            className="flex items-center gap-4"
          >
            <Icon name="Filter" width="12" height="12" strokeWidth="2.5" className="mr-4" />
            {open ? "Hide Filters" : "Filters"}
          </Button>
          {hasActiveFilters && (
            <Button version="v2" bg="forth" color="gray" onClick={onClearAllFilters} className="flex items-center gap-4">
              <Icon name="Close" width="12" height="12" strokeWidth="2.5" className="mr-4" />
              Clear Filters
            </Button>
          )}
        </div>
      </div>
      {open && <div className="p-12 bordh bg-forth">{inputs}</div>}
    </div>
  );
});
FilterBar.displayName = "FilterBar";

export default FilterForm;
