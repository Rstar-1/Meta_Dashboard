import React from "react";

import Icon from "./../common/Icon";
import Button from "./../common/Button";
import Tab from "./../common/Tab";
import { Image } from "./../common/Image";
import { resolveImagePath } from "../../utils/imageResolver";
import {
  MONTH_NAMES,
  DAY_NAMES_MON,
  DAY_NAMES_SUN,
  YEARS,
  MONGO_ID_RE,
  SLIDER_STYLES,
  pad,
  getOptLabel,
  getOptValue,
  unwrapValue,
  getOptionMeta,
  findMatchingOption,
  resolveOptionDisplay,
  cleanItemList,
  parseDateVal,
  validateFieldValue,
  normalizeVersion,
  getFieldInputClass,
  getInputStyle,
  getBoxStyle,
  getDragDropStyle,
  getOtpBoxStyle,
  getQuantityStyle,
} from "./fieldsStyles";

const TEXT_INPUT_TYPES = new Set(["text", "input", "number", "email", "tel", "date", "datetime-local"]);

const useOutsideDismiss = (ref, isOpen, onClose, broadcastId) => {
  React.useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose?.();
    };
    const handleOtherOpen = (e) => {
      if (broadcastId && e.detail !== broadcastId) onClose?.();
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    if (broadcastId) window.addEventListener("field-dropdown-open", handleOtherOpen);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      if (broadcastId) window.removeEventListener("field-dropdown-open", handleOtherOpen);
    };
  }, [ref, isOpen, onClose, broadcastId]);
};

const useBroadcastToggle = (setOpen, broadcastId) =>
  React.useCallback(() => {
    setOpen((prev) => {
      const next = !prev;
      if (next && broadcastId && typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("field-dropdown-open", { detail: broadcastId }));
      }
      return next;
    });
  }, [setOpen, broadcastId]);

const SelectMenu = React.memo(
  ({
    value,
    options = [],
    onChange,
    multiple = false,
    isOpen: controlledOpen,
    onToggle,
    onClose,
    placeholder = "Select",
    className = "",
    style = {},
    maxHeight = 180,
    variant = "box",
    boxConfig,
    onClearError,
  }) => {
    const [internalOpen, setInternalOpen] = React.useState(false);
    const isControlled = controlledOpen !== undefined;
    const isOpen = isControlled ? controlledOpen : internalOpen;

    const uid = React.useId();
    const ref = React.useRef(null);
    const activeItemRef = React.useRef(null);
    const broadcastId = variant === "box" ? uid : undefined;

    const close = React.useCallback(() => {
      if (isControlled) onClose?.();
      else setInternalOpen(false);
    }, [isControlled, onClose]);

    const toggleUncontrolled = useBroadcastToggle(setInternalOpen, broadcastId);
    const toggle = isControlled ? onToggle : toggleUncontrolled;

    useOutsideDismiss(ref, isOpen, close, broadcastId);

    React.useEffect(() => {
      if (isOpen && activeItemRef.current) activeItemRef.current.scrollIntoView({ block: "nearest" });
    }, [isOpen]);

    const selectedOption = React.useMemo(
      () => (!multiple ? findMatchingOption(options, value) : null),
      [multiple, options, value],
    );

    const displayValue = React.useMemo(() => {
      if (!multiple) return resolveOptionDisplay(options, value, placeholder);
      if (!value || !value.length) return placeholder;
      const list = Array.isArray(value) ? value : [value];
      if (options.length > 0 && list.length >= options.length) return `All Selected (${list.length})`;
      return list.slice(0, 2).map((v) => resolveOptionDisplay(options, v, placeholder)).join(", ") + (list.length > 2 ? ` +${list.length - 2}` : "");
    }, [multiple, options, value, placeholder]);

    const allOptionValues = React.useMemo(
      () => (multiple ? options.map(getOptValue) : []),
      [multiple, options],
    );
    const isAllSelected =
      multiple && allOptionValues.length > 0 && allOptionValues.every((v) => Array.isArray(value) && value.includes(v));

    const containerStyle =
      variant === "box"
        ? { ...getBoxStyle(boxConfig?.version, { error: boxConfig?.error, isFocused: boxConfig?.isFocused, isOpen, outline: boxConfig?.outline, border: boxConfig?.border }), zIndex: isOpen ? 50 : 1, ...style }
        : variant === "bulk"
          ? { width: "50%", minHeight: "40px", height: "40px", borderRadius: "6px", border: "1px solid #e5e7eb", backgroundColor: "#fff", boxSizing: "border-box", ...style, zIndex: isOpen ? 60 : 1 }
          : { height: "36px", borderRadius: "5px", border: "1px solid #ececec", backgroundColor: "#fff", zIndex: isOpen ? 50 : 1, ...style };

    const isBulk = variant === "bulk";
    const isBox = variant === "box";
    const isV5 = isBox && normalizeVersion(boxConfig?.version) === "v5";
    const hasSelection = multiple
      ? Array.isArray(value) && value.length > 0
      : Boolean(selectedOption) || (value !== undefined && value !== null && String(value) !== "");
    const isFloating = isV5 && (isOpen || hasSelection);
    const v5Label = boxConfig?.label || placeholder;
    const isDarkValue = isBulk && Boolean(value && !MONGO_ID_RE.test(String(value)));

    return (
      <div ref={ref} className={`dropdown-box ${isBox ? "" : "relative"} ${className}`.trim()} style={containerStyle}>
        {isV5 && v5Label && (
          <label
            style={{
              position: "absolute",
              left: "16px",
              top: isFloating ? "8px" : "50%",
              transform: isFloating ? "translateY(0)" : "translateY(-50%)",
              fontSize: isFloating ? "11.5px" : "14px",
              lineHeight: 1.2,
              fontWeight: 500,
              color: boxConfig?.error ? "var(--danger)" : isOpen ? "var(--primary)" : "#64748b",
              pointerEvents: "none",
              transition: "all 0.16s ease",
              zIndex: 2,
            }}
          >
            {v5Label}
          </label>
        )}
        <div
          className={`flex items-center justify-between h-full cursor-pointer text-left ${isV5 ? "" : variant === "calendar" ? "px-10" : "px-14"}`}
          style={{
            ...(isBulk ? { userSelect: "none" } : {}),
            ...(isV5 ? { padding: isFloating ? "21px 16px 6px" : "14px 16px", boxSizing: "border-box" } : {}),
          }}
          onClick={toggle}
        >
          <p
            className={`${isV5 ? "text-dark font-500" : isDarkValue ? "mini-text text-dark font-500" : "mini-text text-gray"} line-clamp1 flex items-center gap-8 ${variant === "calendar" ? "font-500" : ""}`}
            style={{
              ...(isBulk ? { margin: 0 } : {}),
              ...(isV5 ? { fontSize: "14px", lineHeight: 1.3 } : {}),
            }}
          >
            {selectedOption?.icon && <Icon name={selectedOption.icon} width="15" height="15" style={{ flexShrink: 0 }} />}
            <span className="truncate">{isV5 ? (hasSelection ? displayValue : "\u00A0") : displayValue}</span>
          </p>
          {multiple && value?.length ? (
            <Icon
              name="Close"
              width="16"
              height="16"
              stroke="gray"
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onChange?.([]);
              }}
            />
          ) : (
            <Icon
              name="ChevronDown"
              width={variant === "calendar" ? "14" : "16"}
              height={variant === "calendar" ? "14" : "16"}
              stroke="gray"
              style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "0.2s", flexShrink: 0, marginLeft: isBulk ? "6px" : undefined }}
            />
          )}
        </div>

        {isOpen && (
          <div
            className={`absolute mt-4 w-full bg-white rounded-5 overflow-auto border-ec text-left ${isBox ? "z-10" : variant === "calendar" ? "z-20 b-shadow" : ""}`}
            style={{
              maxHeight,
              top: "100%",
              left: 0,
              ...(isBulk ? { boxShadow: "0 4px 14px rgba(0, 0, 0, 0.1)", border: "1px solid #e5e7eb", borderRadius: "6px", zIndex: 99 } : {}),
            }}
          >
            {multiple && options.length > 0 && (
              <div
                className="flex items-center gap-8 p-12 cursor-pointer mini-text text-dark bordb sticky top-0 bg-white z-10"
                style={{ userSelect: "none", borderBottom: "1px solid #e5e7eb", backgroundColor: "#f8fafc", transition: "background-color 0.15s ease" }}
                onClick={(e) => {
                  e?.stopPropagation?.();
                  onClearError?.();
                  onChange?.(isAllSelected ? [] : [...allOptionValues]);
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "#edf2f7";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "#f8fafc";
                }}
              >
                <input type="checkbox" checked={isAllSelected} readOnly style={{ pointerEvents: "none" }} className="cursor-pointer" />
                <span className="flex-1 cursor-pointer font-600 text-dark">{isAllSelected ? "Deselect All" : "Select All"}</span>
                <span className="mini-text text-gray">({Array.isArray(value) ? value.length : 0}/{options.length})</span>
              </div>
            )}

            {options.length === 0 ? (
              <div className="p-12 mini-text text-gray text-center">No options available</div>
            ) : (
              options.map((opt, idx) => {
                const { value: optVal, label: optLabel } = isBox
                  ? { value: getOptValue(opt), label: getOptLabel(opt) }
                  : getOptionMeta(opt);
                const isChecked = multiple
                  ? Array.isArray(value) && value.includes(optVal)
                  : isBulk
                    ? String(value) === String(optVal)
                    : value === optVal;

                const handleSelect = (e) => {
                  e?.stopPropagation?.();
                  onClearError?.();
                  if (multiple) {
                    const curr = Array.isArray(value) ? value : value ? [value] : [];
                    onChange?.(curr.includes(optVal) ? curr.filter((v) => v !== optVal) : [...curr, optVal]);
                  } else {
                    onChange?.(optVal);
                    close();
                  }
                };

                const activeBg = isBulk ? "#f0f9ff" : isBox ? "transparent" : "rgba(99, 102, 241, 0.08)";
                const idleBg = "transparent";

                return (
                  <div
                    key={String(optVal) || idx}
                    ref={!isBox && isChecked ? activeItemRef : null}
                    className={`flex items-center gap-8 cursor-pointer mini-text text-gray bordb ${variant === "calendar" ? "p-10" : "p-12"}`}
                    style={{
                      userSelect: "none",
                      backgroundColor: isChecked ? activeBg : idleBg,
                      color: isChecked && !isBox ? (isBulk ? "#0284c7" : "var(--primary, #1e74db)") : isBulk ? "#4b5563" : undefined,
                      fontWeight: isChecked && variant === "calendar" ? "600" : undefined,
                      borderBottom: isBulk && idx === options.length - 1 ? "none" : undefined,
                      transition: "background-color 0.15s ease",
                    }}
                    onClick={handleSelect}
                    onMouseEnter={(e) => {
                      if (isBulk) e.currentTarget.style.backgroundColor = isChecked ? "#e0f2fe" : "#f9fafb";
                      else if (!isChecked || isBox) e.currentTarget.style.backgroundColor = "#f9fafb";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = isChecked ? activeBg : idleBg;
                    }}
                  >
                    <input type="checkbox" checked={isChecked} readOnly style={{ pointerEvents: "none" }} className="cursor-pointer" />
                    {opt?.icon && <Icon name={opt.icon} width="15" height="15" style={{ flexShrink: 0 }} />}
                    <span className={`flex-1 cursor-pointer ${!isBox ? "truncate" : ""} ${isBulk && isChecked ? "font-600 text-dark" : ""}`}>
                      {optLabel}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    );
  },
);
SelectMenu.displayName = "SelectMenu";

const CalendarDropdown = React.memo(
  ({ isRange = false, value, month, year, setMonth, setYear, onChange, onClose }) => {
    const [openSelect, setOpenSelect] = React.useState(null);
    const monthOptions = React.useMemo(() => MONTH_NAMES.map((m, i) => ({ label: m, value: i })), []);
    const yearOptions = React.useMemo(() => YEARS.map((y) => ({ label: String(y), value: y })), []);

    const fromDate = isRange ? value?.fromDate || "" : "";
    const toDate = isRange ? value?.toDate || "" : "";
    const firstDayIndex = new Date(year, month, 1).getDay();
    const adjustedIndex = isRange ? (firstDayIndex === 0 ? 6 : firstDayIndex - 1) : firstDayIndex;
    const totalDays = new Date(year, month + 1, 0).getDate();

    const days = React.useMemo(
      () => [...Array(adjustedIndex).fill(""), ...Array.from({ length: totalDays }, (_, i) => i + 1)],
      [adjustedIndex, totalDays],
    );

    const changeMonth = (offset) => {
      const d = new Date(year, month + offset, 1);
      setMonth(d.getMonth());
      setYear(d.getFullYear());
    };

    const handleDayClick = (day) => {
      if (!day) return;
      const cellDate = `${year}-${pad(month + 1)}-${pad(day)}`;
      if (!isRange) {
        onChange?.(cellDate);
        onClose();
        return;
      }
      if (!fromDate || (fromDate && toDate) || new Date(cellDate) < new Date(fromDate)) {
        onChange?.({ fromDate: cellDate, toDate: "" });
      } else {
        onChange?.({ fromDate, toDate: cellDate });
        onClose();
      }
    };

    return (
      <div className="absolute z-10 mt-5 bg-white w-full text-center b-shadow" style={{ top: "100%", left: 0 }}>
        <div className="p-12">
          <div className="grid-cols-2 gap-8 mb-8 text-left">
            <SelectMenu
              variant="calendar"
              value={month}
              options={monthOptions}
              maxHeight={138}
              isOpen={openSelect === "month"}
              onToggle={() => setOpenSelect((p) => (p === "month" ? null : "month"))}
              onClose={() => setOpenSelect((p) => (p === "month" ? null : p))}
              onChange={(val) => setMonth(Number(val))}
            />
            <SelectMenu
              variant="calendar"
              value={year}
              options={yearOptions}
              maxHeight={138}
              isOpen={openSelect === "year"}
              onToggle={() => setOpenSelect((p) => (p === "year" ? null : "year"))}
              onClose={() => setOpenSelect((p) => (p === "year" ? null : p))}
              onChange={(val) => setYear(Number(val))}
            />
          </div>

          <div className="flex items-center justify-between mb-8">
            <div className="small-text text-gray font-500 cursor-pointer" onClick={() => changeMonth(-1)}>◀</div>
            <p className="mini-text text-dark font-500">{MONTH_NAMES[month]} {year}</p>
            <div className="small-text text-gray font-500 cursor-pointer" onClick={() => changeMonth(1)}>▶</div>
          </div>

          <div className="grid-cols-7 gap-4">
            {(isRange ? DAY_NAMES_MON : DAY_NAMES_SUN).map((d) => (
              <p className="mini-text text-dark font-500" key={d}>{d}</p>
            ))}
            {days.map((d, i) => {
              const cellDate = d ? `${year}-${pad(month + 1)}-${pad(d)}` : "";
              const isEndpoint = isRange
                ? (fromDate && cellDate === fromDate) || (toDate && cellDate === toDate)
                : Boolean(d && value === cellDate);
              const isInRange =
                isRange && d && fromDate && toDate && new Date(cellDate) > new Date(fromDate) && new Date(cellDate) < new Date(toDate);

              return (
                <p
                  key={i}
                  className={`mini-text font-500 flex items-center justify-center ${d ? "cursor-pointer" : ""}`}
                  onClick={() => handleDayClick(d)}
                  style={{
                    width: "100%",
                    height: "36px",
                    background: isEndpoint ? "var(--secondary, #3b82f6)" : isInRange ? "rgba(99, 102, 241, 0.15)" : "transparent",
                    color: isEndpoint ? "var(--white, #fff)" : d ? "var(--gray, #4b5563)" : "transparent",
                    borderRadius: 2,
                  }}
                >
                  {d}
                </p>
              );
            })}
          </div>
        </div>
      </div>
    );
  },
);
CalendarDropdown.displayName = "CalendarDropdown";

const DatePickerField = React.memo(({ isRange, value, onChange, version, error, isFocused, outline, border, className, style }) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [month, setMonth] = React.useState(() => parseDateVal(value).getMonth());
  const [year, setYear] = React.useState(() => parseDateVal(value).getFullYear());
  const ref = React.useRef(null);
  const uid = React.useId();

  const close = React.useCallback(() => setIsOpen(false), []);
  const toggleOpen = useBroadcastToggle(setIsOpen, uid);
  useOutsideDismiss(ref, isOpen, close, uid);

  const dateStr = isRange
    ? ""
    : typeof value === "string"
      ? value
      : value?.fromDate
        ? `${value.fromDate}${value?.toDate ? ` - ${value.toDate}` : ""}`
        : "";

  const handleTriggerClick = () => {
    if (!isRange && !isOpen && dateStr) {
      const parsed = new Date(dateStr);
      if (!Number.isNaN(parsed.getTime())) {
        setMonth(parsed.getMonth());
        setYear(parsed.getFullYear());
      }
    }
    toggleOpen();
  };

  return (
    <div
      ref={ref}
      className={`dropdown-box ${className}`}
      style={{ ...getBoxStyle(version, { error: Boolean(error), isFocused, isOpen, outline, border }), zIndex: isOpen ? 50 : 1, ...style }}
    >
      <div className="flex items-center justify-between h-full px-14 cursor-pointer" onClick={handleTriggerClick}>
        {isRange ? (
          <>
            <div className="center-div">
              <Icon name="Calendar" width="16" height="16" stroke="gray" className="cursor-pointer" />
            </div>
            <div className="mini-text text-gray font-500 w-40">{value?.fromDate ? value.fromDate.split("-").reverse().join(" / ") : "Start Date"}</div>
            <span className="mini-text text-gray w-10">➔</span>
            <div className="mini-text text-gray font-500 w-40">{value?.toDate ? value.toDate.split("-").reverse().join(" / ") : "End Date"}</div>
          </>
        ) : (
          <>
            <p className="mini-text text-gray line-clamp1">{dateStr || "mm/dd/yyyy"}</p>
            <Icon name="Calendar" width="16" height="16" stroke="gray" className="cursor-pointer" />
          </>
        )}
      </div>
      {isOpen && (
        <CalendarDropdown
          isRange={isRange}
          value={isRange ? value : dateStr}
          month={month}
          year={year}
          setMonth={setMonth}
          setYear={setYear}
          onChange={onChange}
          onClose={close}
        />
      )}
    </div>
  );
});
DatePickerField.displayName = "DatePickerField";

const HOURS_12 = Array.from({ length: 12 }, (_, i) => pad(i + 1));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => pad(i));

const parseTimeVal = (val) => {
  const s = String(val || "").trim();
  const ampm = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (ampm) {
    let h = Number(ampm[1]) % 12;
    if (ampm[3].toUpperCase() === "PM") h += 12;
    return { hour24: h, minute: Math.min(59, Math.max(0, Number(ampm[2]))), hasValue: true };
  }
  const m = s.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return { hour24: 10, minute: 0, hasValue: false };
  return { hour24: Math.min(23, Math.max(0, Number(m[1]))), minute: Math.min(59, Math.max(0, Number(m[2]))), hasValue: true };
};

const toTime24Str = (h12, min, period) => `${pad(period === "PM" ? (h12 % 12) + 12 : h12 % 12)}:${pad(min)}`;

const formatTime12Str = (val) => {
  const { hour24, minute, hasValue } = parseTimeVal(val);
  return hasValue ? `${pad(hour24 % 12 || 12)}:${pad(minute)} ${hour24 >= 12 ? "PM" : "AM"}` : "";
};

const TimePickerField = React.memo(({ value, onChange, placeholder, version, error, isFocused, outline, border, className, style }) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const ref = React.useRef(null);
  const uid = React.useId();

  const close = React.useCallback(() => setIsOpen(false), []);
  const toggleOpen = useBroadcastToggle(setIsOpen, uid);
  useOutsideDismiss(ref, isOpen, close, uid);

  const parsed = React.useMemo(() => parseTimeVal(value), [value]);
  const selHour12 = pad(parsed.hour24 % 12 || 12);
  const selMin = pad(parsed.minute);
  const selPeriod = parsed.hour24 >= 12 ? "PM" : "AM";
  const display = formatTime12Str(value);

  const emit = (nextH = selHour12, nextM = selMin, nextP = selPeriod) => onChange?.(toTime24Str(Number(nextH), Number(nextM), nextP));

  const renderCol = (items, activeVal, onPick) => (
    <div style={{ maxHeight: "160px", overflowY: "auto" }} className="flex flex-column gap-2">
      {items.map((item) => {
        const active = item === activeVal;
        return (
          <p
            key={item}
            className="mini-text font-500 flex items-center justify-center cursor-pointer"
            onClick={() => onPick(item)}
            style={{
              height: "30px",
              flexShrink: 0,
              background: active ? "var(--secondary, #3b82f6)" : "transparent",
              color: active ? "var(--white, #fff)" : "var(--gray, #4b5563)",
              borderRadius: 2,
            }}
          >
            {item}
          </p>
        );
      })}
    </div>
  );

  return (
    <div
      ref={ref}
      className={`dropdown-box ${className}`}
      style={{ ...getBoxStyle(version, { error: Boolean(error), isFocused, isOpen, outline, border }), zIndex: isOpen ? 50 : 1, ...style }}
    >
      <div className="flex items-center justify-between h-full px-14 cursor-pointer" onClick={toggleOpen}>
        <p className="mini-text text-gray line-clamp1">{display || placeholder || "--:-- --"}</p>
        <Icon name="Clock" width="16" height="16" stroke="gray" className="cursor-pointer" />
      </div>
      {isOpen && (
        <div className="absolute z-10 mt-5 bg-white w-full text-center b-shadow" style={{ top: "100%", left: 0, minWidth: "220px" }}>
          <div className="p-12">
            <div className="flex items-center justify-between mb-8">
              <p className="mini-text text-dark font-500">Select Time</p>
              <div className="flex items-center gap-8">
                <span
                  className="mini-text font-500 cursor-pointer"
                  style={{ color: "var(--primary, #3b82f6)" }}
                  onClick={() => {
                    const now = new Date();
                    onChange?.(`${pad(now.getHours())}:${pad(now.getMinutes())}`);
                  }}
                >
                  Now
                </span>
                <span className="mini-text text-dark font-600 cursor-pointer" onClick={close}>Done</span>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px" }}>
              {renderCol(HOURS_12, selHour12, (h) => emit(h, selMin, selPeriod))}
              {renderCol(MINUTES_60, selMin, (m) => emit(selHour12, m, selPeriod))}
              {renderCol(["AM", "PM"], selPeriod, (p) => { emit(selHour12, selMin, p); close(); })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
TimePickerField.displayName = "TimePickerField";

const OtpGroup = React.memo(({ count = 6, value = "", onChange, version = "v1", error = false, align = "center" }) => {
  const [focusedIdx, setFocusedIdx] = React.useState(-1);
  const otpRefs = React.useRef([]);
  const otpArray = React.useMemo(
    () => (typeof value === "string" ? value.split("").slice(0, count) : []),
    [value, count],
  );

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").trim().slice(0, count);
    if (/^\d+$/.test(pasted)) {
      onChange?.(pasted);
      otpRefs.current[Math.min(pasted.length, count - 1)]?.focus();
    }
  };

  const handleChange = (e, index) => {
    const char = e.target.value.slice(-1);
    if (char && !/^\d+$/.test(char)) return;
    const next = [...otpArray];
    next[index] = char;
    onChange?.(next.join(""));
    if (char && index < count - 1) otpRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (e, index) => {
    if (e.key !== "Backspace") return;
    const next = [...otpArray];
    if (e.target.value) {
      next[index] = "";
      onChange?.(next.join(""));
    } else if (index > 0) {
      next[index - 1] = "";
      onChange?.(next.join(""));
      otpRefs.current[index - 1]?.focus();
    }
  };

  return (
    <div className={`flex items-center ${align === "left" ? "justify-start" : "justify-center"} gap-12 w-full`} style={{ padding: "8px 0" }}>
      {Array.from({ length: count }).map((_, index) => (
        <input
          key={index}
          ref={(el) => {
            otpRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={1}
          value={otpArray[index] || ""}
          onPaste={handlePaste}
          onChange={(e) => handleChange(e, index)}
          onKeyDown={(e) => handleKeyDown(e, index)}
          onFocus={() => setFocusedIdx(index)}
          onBlur={() => setFocusedIdx(-1)}
          className={`text-center font-600 ${getFieldInputClass(version)}`}
          style={getOtpBoxStyle(version, focusedIdx === index, error)}
        />
      ))}
    </div>
  );
});
OtpGroup.displayName = "OtpGroup";

const QuantityField = React.memo(({ value, defaultValue, onChange, version, error, min = 1, max = Infinity, step = 1, disabled = false, className = "", style }) => {
  const [isFocused, setIsFocused] = React.useState(false);
  const [qtyDraft, setQtyDraft] = React.useState(null);
  const initNum = Number(value !== undefined && value !== null && value !== "" ? value : defaultValue ?? 1);
  const [uncontrolledQty, setUncontrolledQty] = React.useState(Number.isNaN(initNum) ? 1 : initNum);

  const minQty = Number(min);
  const maxQty = Number(max);
  const stepQty = Math.max(1, Number(step));
  const controlledNum = value !== undefined && value !== null && value !== "" ? Number(value) : NaN;
  const currentQty = qtyDraft !== null ? qtyDraft : value !== undefined ? (value === "" ? "" : Number.isNaN(controlledNum) ? 1 : controlledNum) : uncontrolledQty;

  const commit = (nextVal) => {
    const clamped = Math.min(maxQty, Math.max(minQty, nextVal));
    setQtyDraft(null);
    setUncontrolledQty(clamped);
    onChange?.(clamped);
  };

  const stepBy = (delta) => (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    if (disabled) return;
    const numeric = Number(currentQty) || minQty;
    if ((delta < 0 && numeric <= minQty) || (delta > 0 && numeric >= maxQty)) return;
    commit(numeric + delta);
  };

  const qtyStyles = getQuantityStyle(version, { error: Boolean(error), isFocused });
  const numericQty = Number(currentQty);
  const atMin = disabled || numericQty <= minQty;
  const atMax = disabled || numericQty >= maxQty;

  return (
    <div className={className} style={{ ...qtyStyles.container, ...style }}>
      <button type="button" onClick={stepBy(-stepQty)} disabled={atMin} style={{ ...qtyStyles.btn, opacity: atMin ? 0.5 : 1, cursor: atMin ? "not-allowed" : "pointer" }} aria-label="Decrease quantity">
        <Icon name="Minus" width={qtyStyles.iconSize} height={qtyStyles.iconSize} stroke="currentColor" strokeWidth="3" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={currentQty}
        disabled={disabled}
        onFocus={() => setIsFocused(true)}
        onBlur={() => {
          setIsFocused(false);
          const num = Number(currentQty);
          setQtyDraft(null);
          if (currentQty === "" || Number.isNaN(num) || num < minQty) commit(minQty);
          else if (num > maxQty) commit(maxQty);
        }}
        onChange={(e) => {
          const raw = e.target.value.replace(/[^0-9]/g, "");
          if (raw === "") {
            setQtyDraft("");
            setUncontrolledQty("");
            onChange?.("");
            return;
          }
          const num = parseInt(raw, 10);
          if (!Number.isNaN(num)) commit(num);
        }}
        className="fields-inner-input"
        style={qtyStyles.input}
        aria-label="Quantity"
      />
      <button type="button" onClick={stepBy(stepQty)} disabled={atMax} style={{ ...qtyStyles.btn, opacity: atMax ? 0.5 : 1, cursor: atMax ? "not-allowed" : "pointer" }} aria-label="Increase quantity">
        <Icon name="Plus" width={qtyStyles.iconSize} height={qtyStyles.iconSize} stroke="currentColor" strokeWidth="3" />
      </button>
    </div>
  );
});
QuantityField.displayName = "QuantityField";

const FILE_BLOB_CACHE = typeof WeakMap !== "undefined" ? new WeakMap() : null;
const isBlobLike = (item) =>
  (typeof File !== "undefined" && item instanceof File) ||
  (typeof Blob !== "undefined" && item instanceof Blob);

const getPreviewSrc = (item) => {
  if (!item) return "";
  if (typeof item === "string") return resolveImagePath(item);
  if (isBlobLike(item)) {
    const cached = FILE_BLOB_CACHE?.get(item);
    if (cached) return cached;
    try {
      const url = URL.createObjectURL(item);
      FILE_BLOB_CACHE?.set(item, url);
      return url;
    } catch {
      return "";
    }
  }
  return resolveImagePath(item?.url || item?.path || item?.preview || item?.src || "");
};

const BulkImageField = React.memo(({ value, onChange, cols = 3, max = 5, helperText, accept = "image/*", className = "" }) => {
  const [failedImages, setFailedImages] = React.useState({});
  const rawImages = React.useMemo(() => cleanItemList(value), [value]);

  const handleImageAdd = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    Promise.all(
      files.map((file) =>
        file instanceof File
          ? new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (ev) => resolve(ev.target.result);
            reader.onerror = () => resolve("");
            reader.readAsDataURL(file);
          })
          : Promise.resolve(file),
      ),
    ).then((items) => onChange?.([...rawImages, ...items.filter(Boolean)].slice(0, max)));
    e.target.value = "";
  };

  return (
    <div className={`border-tertiary rounded-5 bg-white p-14 ${className}`.trim()}>
      <div className={`grid-cols-${cols} gap-12 items-center`}>
        {rawImages.map((item, idx) => {
          const src = getPreviewSrc(item);
          if (!src) return null;
          return (
            <div
              key={`${idx}-${typeof item === "string" ? item : item?.name || "file"}`}
              className="relative rounded-5 overflow-hidden border-tertiary h-100px w-full bg-forth flex items-center justify-center"
              style={{ height: "100px" }}
            >
              {failedImages[src] ? (
                <div className="flex flex-column items-center justify-center text-gray mini-text gap-4 p-6 text-center">
                  <Icon name="Image" width="18" height="18" stroke="currentColor" />
                  <span style={{ fontSize: "10px" }}>Preview unavailable</span>
                </div>
              ) : (
                <img
                  src={src}
                  alt={`Preview ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedImages((prev) => ({ ...prev, [src]: true }))}
                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange?.(rawImages.filter((_, i) => i !== idx));
                }}
                className="bg-danger text-white rounded-full flex items-center justify-center border-0 cursor-pointer shadow-md"
                style={{ position: "absolute", top: "4px", right: "4px", width: "18px", height: "18px", padding: 0, zIndex: 10 }}
                title="Remove Image"
              >
                <Icon name="Close" width="10" height="10" stroke="white" strokeWidth="2.5" />
              </button>
            </div>
          );
        })}
        {rawImages.length < max && (
          <label className="border-dashed border-tertiary rounded-5 flex flex-column items-center justify-center cursor-pointer h-100px w-full">
            <input type="file" accept={accept} multiple onChange={handleImageAdd} className="hidden" />
            <Icon name="Plus" width="20" height="20" stroke="gray" className="mb-4" />
            <p className="mini-text text-gray font-500">Add Image</p>
          </label>
        )}
      </div>
      <p className="mini-text text-gray mt-8">{helperText || `Max ${max} images. JPG, PNG, WEBP up to 5MB`}</p>
    </div>
  );
});
BulkImageField.displayName = "BulkImageField";

const isSwitchTrue = (v) => v === true || v === "true" || v === 1 || v === "1";

const SwitchToggle = ({ checked, onToggle }) => {
  const isChecked = Boolean(checked);
  return (
    <div
      onClick={() => onToggle?.(!isChecked)}
      className={`relative cursor-pointer rounded-20 ${isChecked ? "bg-success" : "bg-gray"}`}
      style={{ display: "inline-block", width: "45px", height: "23px", transition: "background-color 0.2s ease-in-out", marginTop: "4px" }}
    >
      <span
        className="absolute bg-white rounded-full"
        style={{
          top: "3px",
          left: isChecked ? "25px" : "3px",
          width: "17px",
          height: "17px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
          transition: "left 0.2s ease-in-out",
        }}
      />
    </div>
  );
};

const BulkInputsField = React.memo(
  ({
    value,
    onChange,
    firstInputName = "name",
    firstInputLabel = "Name",
    firstInputType = "text",
    firstInputOptions = [],
    firstInputPlaceholder = "",
    secondInputName = "value",
    secondInputLabel = "Value",
    secondInputType = "text",
    secondInputOptions = [],
    secondInputMin,
    secondInputPlaceholder = "",
    addText = "Add Item",
    cols = 1,
    showAdd = true,
    showRemove = true,
    tabs = [],
    className = "",
    clsInput = "text-gray w-full mini-text",
    style = {},
  }) => {
    const defaultSecond = secondInputType === "number" ? 1 : secondInputType === "switch" ? false : "";

    const items = React.useMemo(() => {
      if (!Array.isArray(value) || !value.length) {
        return showAdd ? [{ [firstInputName]: "", [secondInputName]: defaultSecond }] : [];
      }
      return value.map((it) => {
        if (typeof it === "string") {
          const idx = it.indexOf(":");
          const second = idx !== -1 ? it.slice(idx + 1).trim() : "";
          return {
            [firstInputName]: (idx !== -1 ? it.slice(0, idx) : it).trim(),
            [secondInputName]:
              idx !== -1
                ? secondInputType === "switch"
                  ? isSwitchTrue(second)
                  : secondInputType === "number"
                    ? Number(second) || 1
                    : second
                : defaultSecond,
          };
        }
        if (it && typeof it === "object") {
          const rawFirst = it[firstInputName] ?? it.id ?? it.productId ?? it._id;
          const firstVal = rawFirst && typeof rawFirst === "object" ? unwrapValue(rawFirst) : rawFirst;
          const secondVal = it[secondInputName] ?? defaultSecond;
          return {
            [firstInputName]: firstVal != null ? String(firstVal) : "",
            [secondInputName]:
              secondInputType === "switch"
                ? isSwitchTrue(secondVal)
                : secondInputType === "number"
                  ? Number(secondVal) || 1
                  : String(secondVal || ""),
          };
        }
        return { [firstInputName]: "", [secondInputName]: defaultSecond };
      });
    }, [value, firstInputName, secondInputName, secondInputType, defaultSecond, showAdd]);

    const [activeGroup, setActiveGroup] = React.useState("");

    const hasTabs = Array.isArray(tabs) && tabs.length > 0;
    const getTabVal = React.useCallback((t) => (t && typeof t === "object" ? t.value ?? t.key ?? t.name ?? t.label : t), []);

    const currentGroup = React.useMemo(() => {
      if (!hasTabs) return "";
      return tabs.some((t) => getTabVal(t) === activeGroup) ? activeGroup : getTabVal(tabs[0]) || "";
    }, [hasTabs, tabs, activeGroup, getTabVal]);

    const currentTabCfg = React.useMemo(
      () => (hasTabs ? tabs.find((t) => getTabVal(t) === currentGroup) || tabs[0] : null),
      [hasTabs, tabs, currentGroup, getTabVal],
    );

    const handleSpecChange = (idx, keyName, newVal) => {
      const updated = [...items];
      updated[idx] = { ...(updated[idx] || { [firstInputName]: "", [secondInputName]: defaultSecond }), [keyName]: newVal };
      onChange?.(updated);
    };

    const handleSpecAdd = () => {
      const firstOpt = firstInputOptions?.[0];
      const defaultFirst = firstInputType === "select" && firstOpt ? getOptionMeta(firstOpt).value ?? "" : currentTabCfg?.prefix || "";
      onChange?.([...items, { [firstInputName]: defaultFirst, [secondInputName]: defaultSecond }]);
    };

    const visibleEntries = React.useMemo(() => {
      const allEntries = items.map((item, origIdx) => ({ item, origIdx }));
      if (!hasTabs || !currentTabCfg) return allEntries;
      return allEntries.filter(({ item }) => {
        const keyVal = item?.[firstInputName];
        if (typeof currentTabCfg.match === "function" && currentTabCfg.match(keyVal)) return true;
        const matchedAny = tabs.some((t) => typeof t.match === "function" && t.match(keyVal));
        return !matchedAny && getTabVal(currentTabCfg) === getTabVal(tabs[0]);
      });
    }, [items, hasTabs, currentTabCfg, tabs, firstInputName, getTabVal]);

    const renderCell = (cfg, itemVal, idx, width) => {
      if (cfg.type === "label") {
        return (
          <span className="small-text font-500 text-dark flex-1" style={{ width }}>
            {itemVal || "—"}
          </span>
        );
      }
      if (cfg.type === "switch") {
        return (
          <div className="flex items-center" style={{ width }}>
            <SwitchToggle checked={Boolean(itemVal)} onToggle={(next) => handleSpecChange(idx, cfg.name, next)} />
          </div>
        );
      }
      if (cfg.type === "select") {
        return (
          <SelectMenu
            variant="bulk"
            value={itemVal || ""}
            onChange={(val) => handleSpecChange(idx, cfg.name, val)}
            options={cfg.options || []}
            placeholder={cfg.placeholder || `Select ${cfg.label}...`}
            style={{ ...style, width }}
          />
        );
      }
      if (cfg.type === "number") {
        return (
          <input
            type="number"
            min={cfg.min ?? 1}
            placeholder={cfg.placeholder || cfg.label}
            value={itemVal ?? 1}
            onChange={(e) => handleSpecChange(idx, cfg.name, e.target.value === "" ? "" : Number(e.target.value))}
            className={clsInput}
            style={{ ...style, width }}
          />
        );
      }
      return (
        <input
          type={cfg.type || "text"}
          placeholder={cfg.placeholder || cfg.label}
          value={itemVal || ""}
          onChange={(e) => handleSpecChange(idx, cfg.name, e.target.value)}
          className={clsInput}
          style={{ ...style, width }}
        />
      );
    };

    const isGrid = cols > 1;
    const isLabelList = firstInputType === "label" && !isGrid;
    const gridClass = isGrid
      ? `grid-cols-${cols} md-grid-cols-2 sm-grid-cols-1 gap-10`
      : isLabelList
        ? "grid-cols-1"
        : "grid-cols-1 gap-8";

    return (
      <div className={`${isLabelList ? "bg-white rounded-5 border-ec px-15" : ""} ${className}`.trim()}>
        {hasTabs && (
          <Tab version="v1" tabs={tabs} activeTab={currentGroup} onChange={setActiveGroup} className="mb-12" />
        )}
        <div className={`${gridClass}${showAdd ? " mb-12" : ""}`}>
          {visibleEntries.length === 0 ? (
            <p className="mini-text text-gray py-10">No config entries found.</p>
          ) : (
            visibleEntries.map(({ item, origIdx }, viewIdx) => (
              <div
                key={origIdx}
                className={
                  isLabelList
                    ? `flex items-center justify-between gap-8 relative py-12${viewIdx < visibleEntries.length - 1 ? " bordb" : ""}`
                    : "flex items-center gap-8 relative bg-forth p-8 rounded-5 border-ec"
                }
                style={{ zIndex: visibleEntries.length + 10 - viewIdx }}
              >
                {renderCell(
                  { name: firstInputName, label: firstInputLabel, type: firstInputType, options: firstInputOptions, placeholder: firstInputPlaceholder },
                  item[firstInputName],
                  origIdx,
                  firstInputType === "select" || isGrid ? "100%" : isLabelList ? "auto" : "50%",
                )}
                {renderCell(
                  { name: secondInputName, label: secondInputLabel, type: secondInputType, options: secondInputOptions, min: secondInputMin, placeholder: secondInputPlaceholder },
                  item[secondInputName],
                  origIdx,
                  secondInputType === "switch" && (isGrid || isLabelList) ? "auto" : "100%",
                )}
                {showRemove && (
                  <Button
                    type="button"
                    version="icon"
                    icon="Trash"
                    bg="white"
                    onClick={() => onChange?.(items.filter((_, i) => i !== origIdx))}
                    style={{ color: "var(--danger)", flexShrink: 0 }}
                    title="Remove Item"
                  />
                )}
              </div>
            ))
          )}
        </div>
        {showAdd && (
          <Button text={addText} type="button" variant="outline" bg="primary" version="v2" icon="Plus" onClick={handleSpecAdd} />
        )}
      </div>
    );
  },
);
BulkInputsField.displayName = "BulkInputsField";

const BulkBadgeField = React.memo(({ value, onChange, label, placeholder, addText = "Add", padding, className = "", clsInput = "text-gray w-full mini-text", style = {} }) => {
  const [tagInput, setTagInput] = React.useState("");
  const tags = React.useMemo(() => {
    if (Array.isArray(value)) return value;
    return typeof value === "string" && value.trim() ? value.split(",").map((s) => s.trim()).filter(Boolean) : [];
  }, [value]);

  const handleTagAdd = () => {
    const val = tagInput.trim();
    if (!val) return;
    onChange?.([...tags, ...val.split(",").map((s) => s.trim()).filter(Boolean)]);
    setTagInput("");
  };

  return (
    <div className={`rounded-5 bg-white border-tertiary ${padding === 0 || padding === "0" ? "p-0" : "p-14"} ${className}`.trim()}>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-6 mb-12">
          {tags.map((tag, idx) => (
            <div key={idx} className="bg-forth rounded-5 px-10 py-6 flex items-center gap-6 border border-tertiary">
              <p className="mini-text font-500 text-gray">{tag}</p>
              <Icon
                name="Close"
                width="12"
                height="12"
                onClick={() => onChange?.(tags.filter((_, i) => i !== idx))}
                className="cursor-pointer text-gray hover-text-dark ml-4"
              />
            </div>
          ))}
        </div>
      )}
      <div className="grid-cols-1 gap-7">
        <input
          type="text"
          placeholder={placeholder || `Add new ${label?.toLowerCase() || "item"}...`}
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleTagAdd();
            }
          }}
          style={style}
          className={clsInput}
        />
        <Button type="button" variant="outline" bg="primary" version="v2" icon="Plus" onClick={handleTagAdd} className="w-max">
          {addText}
        </Button>
      </div>
    </div>
  );
});
BulkBadgeField.displayName = "BulkBadgeField";

const getFileLabel = (file) => {
  if (isBlobLike(file)) return file.name || "Uploaded file";
  if (typeof file === "string") {
    return file.startsWith("data:") ? "Cover Image" : file.split("/").pop()?.split("?")[0] || "Cover Image";
  }
  return "Selected File";
};

const getListSignature = (list) =>
  list.map((f) => (isBlobLike(f) ? `${f.name}:${f.size}:${f.lastModified}` : String(f))).join("|");

const DragFileField = React.memo(({ value, onChange, multiple = true, accept, label, style }) => {
  const [isDragging, setIsDragging] = React.useState(false);
  const [pending, setPending] = React.useState(null);
  const fileInputRef = React.useRef(null);

  const externalFiles = React.useMemo(() => cleanItemList(value), [value]);
  const propSig = React.useMemo(() => getListSignature(externalFiles), [externalFiles]);
  const isOptimistic = Boolean(pending && pending.fromSig === propSig);
  const filesList = isOptimistic ? pending.files : externalFiles;

  const emitFiles = React.useCallback((list) => {
    if (!list?.length) return;
    const arr = Array.from(list);
    const picked = multiple ? arr : arr.slice(0, 1);
    setPending({ fromSig: propSig, files: picked });
    onChange?.(picked);
  }, [multiple, onChange, propSig]);

  const handleDrag = React.useCallback((e, state) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(state);
  }, []);

  const handleRemove = React.useCallback((index) => {
    const next = filesList.filter((_, i) => i !== index);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setPending({ fromSig: propSig, files: next });
    onChange?.(multiple ? next : next.length ? next : "");
  }, [filesList, multiple, onChange, propSig]);

  return (
    <div
      onDragEnter={(e) => handleDrag(e, true)}
      onDragOver={(e) => handleDrag(e, true)}
      onDragLeave={(e) => handleDrag(e, false)}
      onDrop={(e) => {
        handleDrag(e, false);
        emitFiles(e.dataTransfer.files);
      }}
      onClick={() => fileInputRef.current?.click()}
      style={{ ...getDragDropStyle(isDragging), ...style }}
    >
      <div className="flex flex-column items-center" style={{ pointerEvents: "none" }}>
        <Icon name="Upload" width="36" height="36" stroke="currentColor" style={{ marginBottom: "10px", color: "#6366f1" }} />
        <p className="small-text font-600" style={{ margin: "0 0 6px 0" }}>Drag & Drop Files here</p>
        <p className="mini-text" style={{ margin: 0, color: "#6b7280" }}>
          or <span style={{ textDecoration: "underline", color: "#6366f1" }}>click to browse</span> from file manager
        </p>
      </div>
      <input
        type="file"
        ref={fileInputRef}
        multiple={multiple}
        accept={accept}
        onChange={(e) => {
          emitFiles(e.target.files);
          e.target.value = "";
        }}
        style={{ display: "none" }}
        aria-label={label || "Drag and drop file upload"}
      />
      {filesList.length > 0 && (
        <div onClick={(e) => e.stopPropagation()} className="flex flex-column gap-8" style={{ marginTop: "16px", textAlign: "left", pointerEvents: "auto" }}>
          <div className="font-600" style={{ fontSize: "12px", color: "#4b5563" }}>
            {multiple ? `Selected Files (${filesList.length})` : "Cover Image"}
          </div>
          {filesList.map((file, index) => {
            const isFileObj = isBlobLike(file);
            const previewUrl = getPreviewSrc(file);
            return (
              <div
                key={index}
                className="flex items-center justify-between bg-white mini-text"
                style={{ border: "1px solid #e5e7eb", borderRadius: "8px", padding: "8px 12px", color: "#1f2937" }}
              >
                <div className="flex items-center gap-8" style={{ overflow: "hidden" }}>
                  {previewUrl && (!isFileObj || file.type?.startsWith("image/")) ? (
                    <Image
                      src={previewUrl}
                      alt="Cover preview"
                      loading="eager"
                      style={{ width: "36px", height: "36px", borderRadius: "5px", objectFit: "cover", flexShrink: 0 }}
                    />
                  ) : (
                    <Icon name="File" width="16" height="16" stroke="currentColor" style={{ color: "#6b7280", flexShrink: 0 }} />
                  )}
                  <span style={{ textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>{getFileLabel(file)}</span>
                  {isFileObj && file.size ? (
                    <span style={{ color: "#9ca3af", fontSize: "11px", flexShrink: 0 }}>({(file.size / 1024).toFixed(1)} KB)</span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  className="flex items-center justify-center cursor-pointer border-0"
                  style={{ background: "none", color: "#9ca3af", padding: "4px", borderRadius: "4px" }}
                  title="Remove file"
                >
                  <Icon name="Close" width="14" height="14" stroke="currentColor" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});
DragFileField.displayName = "DragFileField";

const SelectionGroup = React.memo(({ type, options = [], value, onChange, position = "x" }) => {
  const isRadio = type === "radio";
  const radioStyle = isRadio ? { width: "14px", height: "14px", accentColor: "var(--primary)" } : undefined;

  if (!options.length) {
    return (
      <div className="flex items-center gap-3 py-4">
        <input type={type} checked={Boolean(value)} onChange={(e) => onChange?.(e.target.checked)} className="cursor-pointer" style={radioStyle} />
      </div>
    );
  }

  const selectedValues = Array.isArray(value) ? value : value ? [value] : [];
  const containerClass = position === "y" ? `${isRadio ? "" : "grid "}grid-cols-1 gap-12 py-4`.trim() : "flex items-center gap-12 py-4";

  return (
    <div className={containerClass}>
      {options.map((opt) => {
        const optLabel = getOptLabel(opt);
        const optVal = getOptValue(opt);
        const isChecked = isRadio ? value === optVal : selectedValues.includes(optVal);
        return (
          <label key={optVal} className="flex items-center gap-3 cursor-pointer" style={{ userSelect: "none" }}>
            <input
              type={type}
              checked={isChecked}
              onChange={() =>
                onChange?.(isRadio ? optVal : isChecked ? selectedValues.filter((v) => v !== optVal) : [...selectedValues, optVal])
              }
              className={isRadio ? "cursor-pointer" : undefined}
              style={radioStyle}
            />
            <p className={`mini-text text-gray ${isRadio ? "mt-2" : "font-400"}`}>{optLabel}</p>
          </label>
        );
      })}
    </div>
  );
});
SelectionGroup.displayName = "SelectionGroup";

const formatScheduleDateKey = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const formatScheduleTime = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "10:00 AM"
    : date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
};

export const ScheduleCalendar = React.memo(({
  items = [],
  categoryFilter = "all",
  categories = [],
  onCategoryChange,
  onDayAdd,
  onItemEdit,
  maxVisible = 4,
  loading = false,
  className = "",
  style = {},
}) => {
  const today = React.useMemo(() => new Date(), []);
  const [month, setMonth] = React.useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [expandedDays, setExpandedDays] = React.useState({});
  const monthIndex = month.getMonth();
  const year = month.getFullYear();
  const todayKey = formatScheduleDateKey(today);

  const eventsByDay = React.useMemo(() => {
    const grouped = {};
    items.forEach((item) => {
      const key = formatScheduleDateKey(item.scheduledAt);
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
        : { day, key: `${year}-${pad(monthIndex + 1)}-${pad(day)}` };
    });
  }, [year, monthIndex]);

  const shiftMonth = (amount) => setMonth((date) => new Date(date.getFullYear(), date.getMonth() + amount, 1));
  const categoryOptions = React.useMemo(
    () => [{ label: "All Categories", value: "all" }, ...categories.map((category) => ({ label: category, value: category }))],
    [categories],
  );

  return (
    <div className={className} style={style}>
      <div className="flex items-center justify-between gap-12">
        <div className="w-20">
          <SelectMenu
            variant="box"
            value={categoryFilter}
            options={categoryOptions}
            onChange={(value) => onCategoryChange?.(typeof value === "string" ? value : value?.value || "all")}
            placeholder="All Categories"
            boxConfig={{ version: "v1" }}
          />
        </div>
        <div className="flex items-center gap-8">
          {loading && items.length === 0 && (
            <span className="mini-text text-gray font-500">Loading schedules...</span>
          )}
          <Button type="button" icon="ChevronLeft" version="icon" bg="transparent" color="gray" border="gray" onClick={() => shiftMonth(-1)} aria-label="Previous month" />
          <p className="px-18 py-8 rounded-5 small-text bg-white border-ec">{MONTH_NAMES[monthIndex]} {year}</p>
          <Button type="button" icon="ChevronRight" version="icon" bg="transparent" color="gray" border="gray" onClick={() => shiftMonth(1)} aria-label="Next month" />
        </div>
      </div>

      <div className="border-ec rounded-5 overflow-hidden mt-10">
        <div className="grid-cols-7 bordb bg-primary">
          {DAY_NAMES_SUN.map((day) => <div key={day} className="p-10 small-text font-500 text-white uppercase">{day}</div>)}
        </div>
        <div className="grid-cols-7 bordb">
          {cells.map((cell, index) => {
            const dayEvents = cell ? eventsByDay[cell.key] || [] : [];
            const isExpanded = Boolean(cell && expandedDays[cell.key]);
            const visibleEvents = isExpanded ? dayEvents : dayEvents.slice(0, maxVisible);
            const remainingCount = Math.max(0, dayEvents.length - maxVisible);
            const isToday = cell?.key === todayKey;
            return (
              <div
                key={cell?.key || `empty-${index}`}
                onClick={() => cell && onDayAdd?.(cell.key)}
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
                      {visibleEvents.map((event) => {
                        const published = event.publishStatus === "Published";
                        const failed = event.publishStatus === "Failed";
                        return (
                          <div
                            key={event.id}
                            onClick={(clickEvent) => { clickEvent.stopPropagation(); onItemEdit?.(event); }}
                            className="p-10 rounded-5 border cursor-pointer bg-forth"
                          >
                            <div className="grid-cols-2 items-center gap-4 mb-4">
                              <p className="mini-text font-500 text-gray">
                                {formatScheduleTime(event.scheduledAt)}
                              </p>
                              <p className="mini-text font-400 uppercase line-clamp1 text-right" style={{ color: published ? "var(--success)" : failed ? "var(--danger)" : "var(--primary)" }}>
                                {published ? "Published" : failed ? "Failed" : event.category}
                              </p>
                            </div>
                            <div className="flex items-center gap-6">
                              <span className="rounded-5 flex items-center justify-center icon" style={{ backgroundColor: published ? "var(--success)" : failed ? "var(--danger)" : "var(--primary)", color: "var(--white)" }}>
                                <Icon name={published ? "Check" : failed ? "Alert" : "Calendar"} width="10" height="10" />
                              </span>
                              <p className="small-text font-500 text-dark line-clamp1">{event.title}</p>
                            </div>
                          </div>
                        );
                      })}
                      {remainingCount > 0 && (
                        <p
                          className="text-gray font-500 mini-text"
                          onClick={(clickEvent) => {
                            clickEvent.stopPropagation();
                            setExpandedDays((prev) => ({ ...prev, [cell.key]: !prev[cell.key] }));
                          }}>
                          {isExpanded ? "Show Less" : `View More +${remainingCount}`}
                        </p>
                      )}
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

const Fields = React.memo(
  ({
    type = "input",
    label,
    value,
    onChange,
    options = [],
    validation = {},
    length = 6,
    otpCount,
    border,
    position = "x",
    outline = true,
    align = "center",
    style,
    className = "",
    wrapperClassName = "",
    fieldClassName = "",
    wrapperStyle,
    colSpan,
    fullWidth,
    icon,
    iconPosition = "right",
    error: propError,
    version = "v1",
    defaultValue,
    ...props
  }) => {
    const [localError, setLocalError] = React.useState("");
    const error = propError !== undefined ? propError : localError;
    const [isFocused, setIsFocused] = React.useState(false);
    const [showPassword, setShowPassword] = React.useState(false);

    const handleChange = React.useCallback(
      (e) => {
        const val = e?.target?.type === "checkbox" ? e.target.checked : e?.target?.value;
        setLocalError(validateFieldValue(validation, val));
        onChange?.(val);
      },
      [validation, onChange],
    );

    const handleFocus = React.useCallback(() => setIsFocused(true), []);
    const handleBlur = React.useCallback(() => setIsFocused(false), []);
    const clearError = React.useCallback(() => setLocalError(""), []);

    const computedInputStyle = React.useMemo(
      () => getInputStyle(version, { error: Boolean(error), isFocused, outline, border }),
      [version, error, isFocused, outline, border],
    );

    const computedBoxStyle = React.useMemo(
      () => getBoxStyle(version, { error: Boolean(error), isFocused, outline, border }),
      [version, error, isFocused, outline, border],
    );

    const computedWrapperStyle = React.useMemo(() => {
      const s = { ...(wrapperStyle || {}) };
      if (colSpan === "full" || colSpan === 3 || fullWidth) s.gridColumn = "1 / -1";
      else if (colSpan) s.gridColumn = `span ${colSpan} / span ${colSpan}`;
      return s;
    }, [wrapperStyle, colSpan, fullWidth]);

    const computedWrapperClass = React.useMemo(() => {
      const classes = ["w-full", "grid-cols-1"];
      if (colSpan === "full" || colSpan === 3 || fullWidth) classes.push("col-span-full");
      else if (colSpan) classes.push(`col-span-${colSpan}`);
      if (wrapperClassName) classes.push(wrapperClassName);
      if (fieldClassName) classes.push(fieldClassName);
      return classes.join(" ").trim();
    }, [colSpan, fullWidth, wrapperClassName, fieldClassName]);

    const normVersion = normalizeVersion(version);
    const isV5 = normVersion === "v5";
    const hasFieldValue = value !== undefined && value !== null && String(value).length > 0;
    const isFloating = isFocused || hasFieldValue || type === "date" || type === "datetime-local";

    const commonProps = React.useMemo(() => {
      const next = {
        value: value ?? "",
        onChange: handleChange,
        onFocus: handleFocus,
        onBlur: handleBlur,
        style: { ...computedInputStyle, ...style },
        "aria-label": props["aria-label"] || label || undefined,
        ...props,
      };
      if (isV5 && label) delete next.placeholder;
      return next;
    }, [value, handleChange, handleFocus, handleBlur, computedInputStyle, style, props, label, isV5]);

    const clsInput = `${isV5 ? "text-dark font-500" : "text-gray mini-text"} w-full ${getFieldInputClass(version)} ${className}`.trim();

    const v5LabelNode =
      isV5 && label ? (
        <label
          style={{
            position: "absolute",
            left: icon && iconPosition === "left" ? "38px" : "16px",
            top: isFloating ? "8px" : type === "textarea" ? "18px" : "50%",
            transform: isFloating || type === "textarea" ? "translateY(0)" : "translateY(-50%)",
            fontSize: isFloating ? "11.5px" : "14px",
            lineHeight: 1.2,
            fontWeight: 500,
            color: error ? "var(--danger)" : isFocused ? "var(--primary)" : "#64748b",
            pointerEvents: "none",
            transition: "all 0.16s ease",
            zIndex: 2,
          }}
        >
          {label}
        </label>
      ) : null;

    const renderAdornedInput = (inputType, extraStyle, rightAdornment) => {
      const hasLeft = Boolean(icon && iconPosition === "left");
      const hasRight = Boolean((icon && iconPosition !== "left") || rightAdornment);
      const v5InputStyle = isV5
        ? {
            fontSize: "14px",
            fontWeight: 500,
            color: "var(--dark)",
            textIndent: "0px",
            paddingTop: isFloating ? "21px" : "14px",
            paddingBottom: isFloating ? "6px" : "14px",
            paddingLeft: hasLeft ? "38px" : "16px",
            paddingRight: hasRight ? "42px" : "16px",
          }
        : {};
      return (
        <div className="relative w-full flex items-center overflow-hidden">
          {v5LabelNode}
          {hasLeft && (
            <div className="absolute left-0 text-gray flex items-center pointer-events-none p-10 mx-2 rounded-5">
              <Icon name={icon} width="16" height="16" stroke="var(--gray)" />
            </div>
          )}
          <input
            type={inputType}
            {...commonProps}
            style={{
              ...commonProps.style,
              ...(hasLeft ? { paddingLeft: "38px", textIndent: "0" } : {}),
              ...(hasRight ? { paddingRight: "38px" } : {}),
              ...v5InputStyle,
              ...extraStyle,
            }}
            className={clsInput}
          />
          {!hasLeft && icon && !rightAdornment && (
            <div className="absolute right-0 text-gray flex items-center pointer-events-none p-10 mx-2 rounded-5">
              <Icon name={icon} width="16" height="16" stroke="var(--gray)" />
            </div>
          )}
          {rightAdornment}
        </div>
      );
    };

    const renderField = () => {
      if (TEXT_INPUT_TYPES.has(type)) {
        const inputType = type === "input" ? "text" : type;
        return icon || isV5 ? renderAdornedInput(inputType) : <input type={inputType} {...commonProps} className={clsInput} />;
      }

      switch (type) {
        case "password":
          return renderAdornedInput(
            showPassword ? "text" : "password",
            isV5 ? style : { paddingRight: "38px", ...style },
            <div
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-0 top-0 h-full flex items-center cursor-pointer"
              style={{
                background: "transparent",
                paddingRight: isV5 ? "16px" : "14px",
                color: isV5 ? "var(--dark)" : "var(--gray)",
              }}
            >
              <Icon name={showPassword ? "Eye" : "EyeOff"} width={isV5 ? "18" : "15"} height={isV5 ? "18" : "15"} />
            </div>,
          );

        case "url":
          return renderAdornedInput(
            "url",
            value ? { paddingRight: "40px", ...style } : style,
            value ? (
              <button
                type="button"
                onClick={() => window.open(/^https?:\/\//i.test(value) ? value : `https://${value}`, "_blank")}
                className="absolute flex items-center justify-center cursor-pointer border-0 rounded-5"
                style={{ right: "10px", background: "none", color: "#6366f1", padding: "6px", transition: "all 0.15s ease-in-out" }}
                title="Open link in new tab"
              >
                <Icon name="ExternalLink" width="18" height="18" stroke="currentColor" />
              </button>
            ) : null,
          );

        case "datepicker":
        case "range-datepicker":
          return (
            <DatePickerField
              isRange={type === "range-datepicker"}
              value={value}
              onChange={onChange}
              version={version}
              error={error}
              isFocused={isFocused}
              outline={outline}
              border={border}
              className={className}
              style={style}
            />
          );

        case "time":
        case "timepicker":
          return (
            <TimePickerField
              value={value}
              onChange={onChange}
              placeholder={props.placeholder}
              version={version}
              error={error}
              isFocused={isFocused}
              outline={outline}
              border={border}
              className={className}
              style={style}
            />
          );

        case "select":
        case "multiselect":
          return (
            <SelectMenu
              variant="box"
              multiple={type === "multiselect"}
              value={value}
              options={options}
              onChange={onChange}
              onClearError={clearError}
              placeholder={props.placeholder}
              className={className}
              style={style}
              boxConfig={{ version, error: Boolean(error), isFocused, outline, border, label }}
            />
          );

        case "color": {
          const hexValue = value || "#339af0";
          return (
            <div className={`flex items-center gap-6 cursor-pointer h-input ${className}`} style={{ ...computedBoxStyle, ...style }}>
              <span className="rounded-full ml-10" style={{ width: "20px", height: "20px", backgroundColor: hexValue }} />
              <p className="mini-text text-gray uppercase font-500">{hexValue}</p>
              <input
                type="color"
                value={hexValue}
                onChange={handleChange}
                className="absolute top-0 left-0 w-full h-full cursor-pointer"
                style={{ opacity: 0 }}
                aria-label={label || "Color picker"}
              />
            </div>
          );
        }

        case "textarea": {
          const areaEl = (
            <textarea
              {...commonProps}
              className={clsInput}
              style={{
                ...computedInputStyle,
                ...style,
                resize: "vertical",
                minHeight: isV5 ? "104px" : "90px",
                padding: isV5 ? "26px 16px 10px" : "10px 10px",
                fontSize: isV5 ? "14px" : undefined,
                fontWeight: isV5 ? 500 : undefined,
                color: isV5 ? "var(--dark)" : undefined,
                textIndent: "0px",
                borderRadius: normVersion === "v4" ? "0px" : isV5 ? computedInputStyle.borderRadius : style?.borderRadius || "6px",
              }}
            />
          );
          return isV5 ? (
            <div className="relative w-full">
              {v5LabelNode}
              {areaEl}
            </div>
          ) : (
            areaEl
          );
        }

        case "checkbox":
        case "radio":
          return <SelectionGroup type={type} options={options} value={value} onChange={onChange} position={position} />;

        case "switch":
          return <SwitchToggle checked={Boolean(value)} onToggle={onChange} />;

        case "file": {
          const hasFile = Boolean(value?.length);
          return (
            <div className={`cursor-pointer relative overflow-hidden ${className}`} style={{ ...computedBoxStyle, ...style }}>
              <div className="flex items-center justify-between px-12 h-full">
                <span className="mini-text text-gray">{hasFile ? value[0].name : "No file chosen"}</span>
                <div className="flex items-center gap-4 relative z-10">
                  {hasFile ? (
                    <p
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onChange?.(null);
                      }}
                      className="mini-text text-gray"
                    >
                      <Icon name="Close" width="16" height="16" stroke="var(--gray)" />
                    </p>
                  ) : (
                    <Icon name="Upload" width="16" height="16" stroke="var(--gray)" />
                  )}
                </div>
                <input
                  type="file"
                  onChange={(e) => onChange?.(e.target.files)}
                  className="absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer z-0"
                  aria-label={label || "File upload"}
                />
              </div>
            </div>
          );
        }

        case "dragfile":
          return (
            <DragFileField
              value={value}
              onChange={onChange}
              multiple={props.multiple !== undefined ? props.multiple : true}
              accept={props.accept}
              label={label}
              style={style}
            />
          );

        case "quantity":
          return (
            <QuantityField
              value={value}
              defaultValue={defaultValue}
              onChange={onChange}
              version={version}
              error={error}
              min={props.min}
              max={props.max}
              step={props.step}
              disabled={props.disabled}
              className={className}
              style={style}
            />
          );

        case "rating": {
          const starSize = props.size || props.starSize || props.iconSize || 22;
          const activeCol = props.activeColor || "var(--warning)";
          const inactiveCol = props.inactiveColor || "var(--tertiary)";
          return (
            <div className={`flex items-center gap-${props.gap ?? 4} ${className}`.trim()} style={style}>
              {[1, 2, 3, 4, 5].map((star) => (
                <div
                  key={star}
                  className={props.disabled ? "flex items-center" : "cursor-pointer flex items-center"}
                  onClick={(e) => {
                    if (props.disabled) return;
                    e?.stopPropagation?.();
                    onChange?.(star);
                  }}
                >
                  <Icon name="Star" width={starSize} height={starSize} stroke={star <= value ? activeCol : inactiveCol} fill={star <= value ? activeCol : inactiveCol} />
                </div>
              ))}
            </div>
          );
        }

        case "otp":
          return <OtpGroup count={otpCount || length || 6} value={value} onChange={onChange} version={version} error={Boolean(error)} align={align} />;

        case "slider":
        case "range": {
          const min = props.min ?? 0;
          const max = props.max ?? 100000;
          const val = typeof value === "number" ? value : Number(value) || max;
          const pct = ((val - min) / (max - min)) * 100;
          return (
            <div className="py-4 w-full">
              <style>{SLIDER_STYLES}</style>
              <div className="flex justify-between items-center mb-4">
                <p className="mini-text text-gray font-400">₹{min}</p>
                <p className="mini-text text-primary font-600">Up to ₹{val.toLocaleString()}</p>
                <p className="mini-text text-gray font-400">₹{max.toLocaleString()}</p>
              </div>
              <input
                type="range"
                min={min}
                max={max}
                step={props.step ?? 100}
                value={val}
                onChange={(e) => onChange?.(Number(e.target.value))}
                className="custom-slider-input"
                style={{ background: `linear-gradient(to right, var(--primary, #1e40af) 0%, var(--primary, #1e40af) ${pct}%, #f1f5f9 ${pct}%, #f1f5f9 100%)` }}
                aria-label={label || "Price range filter"}
              />
            </div>
          );
        }

        case "bulk-image":
        case "bulk-images":
          return (
            <BulkImageField
              value={value}
              onChange={onChange}
              cols={props.cols || props.columns || 3}
              max={props.max || props.maxCount || 5}
              helperText={props.helperText}
              accept={props.accept}
              className={className}
            />
          );

        case "bulk-inputs":
        case "bulk-input":
          return (
            <BulkInputsField
              value={value}
              onChange={onChange}
              firstInputName={props.firstInputName}
              firstInputLabel={props.firstInputLabel}
              firstInputType={props.firstInputType}
              firstInputOptions={props.firstInputOptions || props.options}
              firstInputPlaceholder={props.firstInputPlaceholder}
              secondInputName={props.secondInputName}
              secondInputLabel={props.secondInputLabel}
              secondInputType={props.secondInputType}
              secondInputOptions={props.secondInputOptions}
              secondInputMin={props.secondInputMin}
              secondInputPlaceholder={props.secondInputPlaceholder}
              addText={props.addText}
              cols={props.cols}
              showAdd={props.showAdd}
              showHeaders={props.showHeaders}
              showRemove={props.showRemove}
              tabs={props.tabs}
              clsInput={clsInput}
              className={className}
              style={commonProps.style}
            />
          );

        case "bulk-badge":
        case "bulk-badges":
          return (
            <BulkBadgeField
              value={value}
              onChange={onChange}
              label={label}
              placeholder={props.placeholder}
              addText={props.addText}
              padding={props.padding}
              clsInput={clsInput}
              className={className}
              style={commonProps.style}
            />
          );

        case "schedule-calendar":
          return (
            <ScheduleCalendar
              items={props.items}
              categoryFilter={props.categoryFilter}
              categories={props.categories}
              onCategoryChange={props.onCategoryChange}
              onDayAdd={props.onDayAdd}
              onItemEdit={props.onItemEdit}
              maxVisible={props.maxVisible}
              loading={props.loading}
              className={className}
              style={style}
            />
          );

        default:
          return null;
      }
    };

    if ((type === "quantity" || type === "rating" || type === "schedule-calendar") && !label && !error) {
      return renderField();
    }

    const isV5Floating =
      isV5 &&
      (TEXT_INPUT_TYPES.has(type) ||
        type === "password" ||
        type === "url" ||
        type === "select" ||
        type === "multiselect" ||
        type === "textarea");

    return (
      <div className={computedWrapperClass} style={computedWrapperStyle}>
        {!isV5Floating && label && (
          <label className={`mini-text font-500 text-gray mb-4 block ${type === "otp" && align !== "left" ? "text-center" : ""}`}>
            {label}
          </label>
        )}
        {renderField()}
        {error && (
          <small className={`text-danger mt-4 mini-text ${type === "otp" && align !== "left" ? "text-center block w-full" : ""}`}>
            {error}
          </small>
        )}
      </div>
    );
  },
);

Fields.displayName = "Fields";

export default Fields;
