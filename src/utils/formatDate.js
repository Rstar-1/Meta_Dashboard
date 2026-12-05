const pad = (n) => String(n).padStart(2, "0");
const RTF = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const RELATIVE_UNITS = [
  [60, "second", 1],
  [3600, "minute", 60],
  [86400, "hour", 3600],
  [604800, "day", 86400],
  [2592000, "week", 604800],
  [31536000, "month", 2592000],
  [Infinity, "year", 31536000],
];

const SHORT_DATE = { year: "numeric", month: "short", day: "numeric" };
const LONG_DATE = { year: "numeric", month: "long", day: "numeric" };
const TIME_12 = { hour: "2-digit", minute: "2-digit", hour12: true };

const FORMAT_PRESETS = {
  short: SHORT_DATE,
  human: LONG_DATE,
  long: LONG_DATE,
  monthyear: { year: "numeric", month: "long" },
  "month-year": { year: "numeric", month: "long" },
  monthyearshort: { year: "numeric", month: "short" },
  daymonth: { day: "numeric", month: "short" },
  time: TIME_12,
  time12: TIME_12,
  time24: { hour: "2-digit", minute: "2-digit", hour12: false },
  datetime: { ...SHORT_DATE, ...TIME_12 },
  full: { ...SHORT_DATE, ...TIME_12 },
  "datetime-long": { ...LONG_DATE, ...TIME_12 },
};

const DATE_FORMATTERS = {
  dash: (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
  numeric: (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`,
  "slash-us": (d) => `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}`,
};
Object.assign(DATE_FORMATTERS, {
  input: DATE_FORMATTERS.dash,
  "iso-date": DATE_FORMATTERS.dash,
  "yyyy-mm-dd": DATE_FORMATTERS.dash,
  slash: DATE_FORMATTERS.numeric,
  "dd/mm/yyyy": DATE_FORMATTERS.numeric,
  "mm/dd/yyyy": DATE_FORMATTERS["slash-us"],
});

export const parseDate = (input) => {
  if (!input) return null;
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input;
  if (typeof input === "object") {
    if (input.$date !== undefined) return parseDate(input.$date);
    const s = input.seconds ?? input._seconds;
    if (typeof s === "number") {
      return new Date(s * 1000 + Math.floor((input.nanoseconds ?? input._nanoseconds ?? 0) / 1e6));
    }
    return null;
  }
  if (typeof input === "number") return new Date(input < 1e10 ? input * 1000 : input);
  if (typeof input !== "string") return null;

  const str = input.trim();
  if (!str) return null;
  const dmy = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  const d = dmy ? new Date(dmy[3], dmy[2] - 1, dmy[1]) : new Date(str);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const isValidDate = (input) => parseDate(input) !== null;

export const formatRelativeTime = (date, baseDate = new Date()) => {
  const d = parseDate(date);
  const base = parseDate(baseDate) || new Date();
  if (!d) return "";

  const diffSec = Math.round((d.getTime() - base.getTime()) / 1000);
  const absSec = Math.abs(diffSec);
  if (absSec < 45) return diffSec <= 0 ? "just now" : "in a few seconds";

  for (const [max, unit, divisor] of RELATIVE_UNITS) {
    if (absSec < max) return RTF.format(Math.round(diffSec / divisor), unit);
  }
  return formatDate(d, "short");
};

export const timeAgo = formatRelativeTime;

export const formatDate = (date, format = "human", options = {}) => {
  const { fallback = "", locale = "en-US" } = options || {};
  const d = parseDate(date);
  if (!d) return typeof date === "string" && date.trim() ? date.trim() : fallback;

  if (typeof format === "object" && format !== null) {
    try {
      return d.toLocaleString(locale, format);
    } catch {
      return fallback;
    }
  }

  const fmt = String(format).toLowerCase();
  if (fmt === "relative" || fmt === "ago") return formatRelativeTime(d);
  if (fmt === "iso") return d.toISOString();
  if (DATE_FORMATTERS[fmt]) return DATE_FORMATTERS[fmt](d);
  return d.toLocaleString(locale, FORMAT_PRESETS[fmt] || LONG_DATE);
};

export const formatDateTime = (date, format = "datetime", options = {}) => formatDate(date, format, options);
export const formatTime = (date, is24Hour = false, options = {}) =>
  formatDate(date, is24Hour ? "time24" : "time12", options);
export const toDateInputString = (date) => formatDate(date, "input");

export const getDateRangeString = (startDate, endDate, format = "short") =>
  [parseDate(startDate), parseDate(endDate)]
    .filter(Boolean)
    .map((d) => formatDate(d, format))
    .join(" – ");

export const isToday = (date) => {
  const d = parseDate(date);
  return Boolean(d && d.toDateString() === new Date().toDateString());
};
export const isPast = (date) => Boolean(parseDate(date)?.getTime() < Date.now());
export const isFuture = (date) => Boolean(parseDate(date)?.getTime() > Date.now());
export const daysBetween = (d1, d2) => {
  const a = parseDate(d1);
  const b = parseDate(d2);
  return a && b ? Math.round(Math.abs(a.getTime() - b.getTime()) / 86400000) : 0;
};

export default formatDate;
