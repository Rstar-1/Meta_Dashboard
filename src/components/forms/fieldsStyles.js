export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const DAY_NAMES_MON = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
export const DAY_NAMES_SUN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const YEARS = Array.from(
  { length: 30 },
  (_, i) => new Date().getFullYear() - 15 + i,
);

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MOBILE_REGEX = /^[6-9]\d{9}$/;
export const MONGO_ID_RE = /^[0-9a-fA-F]{24}$/;

export const pad = (n) => String(n).padStart(2, "0");
export const getOptLabel = (opt) =>
  opt && typeof opt === "object" ? opt.label : opt;
export const getOptValue = (opt) =>
  opt && typeof opt === "object" ? opt.value : opt;

export const unwrapValue = (val) =>
  val && typeof val === "object"
    ? (val.value ?? val.id ?? val.productId ?? val._id ?? val.product ?? "")
    : val;

export const getOptionMeta = (opt) => {
  if (opt && typeof opt === "object") {
    const val =
      opt.value !== undefined
        ? opt.value
        : (opt._id ?? opt.id ?? opt.productId);
    return {
      value: val,
      label:
        opt.label || opt.name || opt.productName || getOptLabel(opt) || val,
    };
  }
  return { value: opt, label: opt };
};

export const findMatchingOption = (options = [], target) => {
  if (target === undefined || target === null || target === "")
    return undefined;
  const unwrapped = unwrapValue(target);
  const targetStr = String(unwrapped ?? "")
    .trim()
    .toLowerCase();

  return options.find((opt) => {
    const { value: optVal, label: optLbl } = getOptionMeta(opt);
    if (optVal === unwrapped || optVal === target) return true;
    if (
      targetStr &&
      optVal !== undefined &&
      String(optVal).trim().toLowerCase() === targetStr
    )
      return true;
    if (opt && typeof opt === "object") {
      if (
        [opt.id, opt._id, opt.mongoId, opt.productId].some(
          (id) =>
            id && targetStr && String(id).trim().toLowerCase() === targetStr,
        )
      )
        return true;
      if (
        optLbl &&
        targetStr &&
        String(optLbl).trim().toLowerCase() === targetStr
      )
        return true;
    }
    return false;
  });
};

export const resolveOptionDisplay = (options, val, fallback = "Select") => {
  const match = findMatchingOption(options, val);
  if (match !== undefined) return getOptionMeta(match).label;
  if (
    val !== undefined &&
    val !== null &&
    val !== "" &&
    !MONGO_ID_RE.test(String(val))
  )
    return val;
  return fallback;
};

export const cleanItemList = (value) =>
  (Array.isArray(value) ? value : value ? [value] : []).filter((item) => {
    if (!item) return false;
    if (typeof item !== "string") return true;
    const trimmed = item.trim();
    return Boolean(
      trimmed &&
      trimmed !== "null" &&
      trimmed !== "undefined" &&
      trimmed !== "[object Object]",
    );
  });

export const parseDateVal = (val) => {
  const d = typeof val === "string" ? val : val?.fromDate || val?.toDate;
  const parsed = d ? new Date(d) : new Date();
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

export const isEmptyFieldValue = (val, type) =>
  val === null ||
  val === undefined ||
  val === "" ||
  (typeof val === "string" && !val.trim()) ||
  (Array.isArray(val) && !val.length) ||
  (type === "range-datepicker" &&
    typeof val === "object" &&
    (!val?.fromDate || !val?.toDate));

export const validateFieldValue = (
  fieldOrValidation,
  val,
  checkFieldType = false,
) => {
  const cfg = fieldOrValidation?.validation || fieldOrValidation || {};
  const { required, minLength, email, mobile } = cfg;
  const type = fieldOrValidation?.type;
  const name = fieldOrValidation?.name;

  if (required && isEmptyFieldValue(val, type)) return "This field is required";
  if (minLength && typeof val === "string" && val.length < minLength)
    return `Minimum ${minLength} characters`;
  if (
    (email || (checkFieldType && (type === "email" || name === "email"))) &&
    val &&
    !EMAIL_REGEX.test(val)
  ) {
    return checkFieldType ? "Invalid Email Address" : "Invalid Email";
  }
  if (
    (mobile || (checkFieldType && (type === "tel" || name === "mobile"))) &&
    val &&
    !MOBILE_REGEX.test(val)
  ) {
    return "Enter a valid 10-digit mobile number";
  }
  return "";
};

export const isEquivalent = (a, b) => {
  if (a === b) return true;
  if (a == null || b == null || typeof a !== typeof b) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((v, i) => isEquivalent(v, b[i]))
    );
  }
  if (typeof a === "object") {
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every((k) => isEquivalent(a[k], b[k]))
    );
  }
  return false;
};

export const toFormData = (data) => {
  const formData = new FormData();
  Object.entries(data).forEach(([key, val]) => {
    if (val === null || val === undefined) return;
    if (val instanceof FileList || Array.isArray(val)) {
      Array.from(val).forEach((item) => formData.append(key, item));
    } else if (typeof val === "object" && !(val instanceof File)) {
      formData.append(key, JSON.stringify(val));
    } else {
      formData.append(key, val);
    }
  });
  return formData;
};

const VERSION_ALIASES = {
  2: "v2",
  v2: "v2",
  3: "v3",
  v3: "v3",
  4: "v4",
  v4: "v4",
  5: "v5",
  v5: "v5",
};

export const normalizeVersion = (version) =>
  VERSION_ALIASES[
    String(version ?? "")
      .toLowerCase()
      .trim()
  ] || "v1";

export const getFieldInputClass = (version) =>
  normalizeVersion(version) === "v4"
    ? "fields-styled-input fields-v4-input"
    : "fields-styled-input";

const resolveBorder = (val, def) => (typeof val === "string" ? val : def);
const borderRule = (underline, borderColor) =>
  underline
    ? { border: "none", borderBottom: `2px solid ${borderColor}` }
    : { border: `1px solid ${borderColor}` };

const FIELD_VERSIONS = {
  v1: {
    borderRadius: "8px",
    color: "var(--gray)",
    activeBg: "var(--white)",
    idleBg: "var(--white)",
    activeBorder: "var(--secondary)",
    transition: "border-color 0.2s ease, box-shadow 0.2s ease",
    idleBorder: ({ outline, isBox }) =>
      isBox ? "var(--tertiary)" : outline ? "#ececec" : "var(--forth)",
  },
  v2: {
    borderRadius: "30px",
    color: "var(--dark)",
    activeBg: "var(--white)",
    idleBg: "var(--forth)",
    activeBorder: "var(--primary)",
    idleBorder: ({ border, outline }) =>
      border
        ? resolveBorder(border, "var(--forth)")
        : outline
          ? "var(--forth)"
          : "transparent",
  },
  v3: {
    borderRadius: "5px",
    color: "var(--gray)",
    activeBg: "var(--white)",
    idleBg: "var(--forth)",
    activeBorder: "var(--primary)",
    idleBorder: () => "transparent",
  },
  v4: {
    borderRadius: "0px",
    color: "var(--dark)",
    activeBg: "transparent",
    idleBg: "transparent",
    activeBorder: "var(--primary)",
    textIndent: "4px",
    underline: true,
    transition:
      "border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease",
    idleBorder: ({ border, outline }) =>
      border
        ? resolveBorder(border, "var(--primary)")
        : outline
          ? "#94a3b8"
          : "#cbd5e1",
  },
  v5: {
    height: "56px",
    borderRadius: "8px",
    color: "var(--dark)",
    activeBg: "var(--white)",
    idleBg: "var(--white)",
    activeBorder: "var(--primary)",
    textIndent: "0px",
    transition: "border-color 0.2s ease, box-shadow 0.2s ease",
    idleBorder: ({ border, outline }) =>
      border
        ? resolveBorder(border, "var(--tertiary)")
        : outline
          ? "var(--tertiary)"
          : "var(--forth)",
  },
};

const resolveFieldStyle = (
  version,
  { error, active, outline = true, border = false, isBox = false },
) => {
  const norm = normalizeVersion(version);
  const cfg = FIELD_VERSIONS[norm];
  const borderColor = error
    ? "var(--danger)"
    : active
      ? cfg.activeBorder
      : cfg.idleBorder({ border, outline, isBox });

  return {
    height: cfg.height || "45px",
    borderRadius: cfg.borderRadius,
    backgroundColor: active ? cfg.activeBg : cfg.idleBg,
    transition: cfg.transition || "all 0.2s ease",
    ...borderRule(cfg.underline, borderColor),
    ...(norm === "v1" && isBox ? {} : { color: cfg.color }),
    ...(!isBox && cfg.textIndent ? { textIndent: cfg.textIndent } : {}),
  };
};

export const getInputStyle = (
  version = "v1",
  { error, isFocused, outline = true, border = false } = {},
) => ({
  boxSizing: "border-box",
  padding: "0px",
  fontSize: "13px",
  outline: "none",
  width: "100%",
  textIndent: "14px",
  ...resolveFieldStyle(version, {
    error,
    active: Boolean(isFocused),
    outline,
    border,
    isBox: false,
  }),
});

export const getBoxStyle = (
  version = "v1",
  { error, isFocused, isOpen, outline = true, border = false } = {},
) => ({
  position: "relative",
  width: "100%",
  outline: "none",
  ...resolveFieldStyle(version, {
    error,
    active: Boolean(isFocused || isOpen),
    outline,
    border,
    isBox: true,
  }),
});

export const getDragDropStyle = (isDragging) => ({
  border: isDragging
    ? "1px solid var(--primary)"
    : "1px dashed var(--secondary)",
  backgroundColor: isDragging ? "#eef2ff" : "#f5f7ff",
  borderRadius: "12px",
  padding: "30px 20px",
  color: "var(--primary)",
  fontWeight: "500",
  textAlign: "center",
  cursor: "pointer",
  userSelect: "none",
  transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
  transform: isDragging ? "scale(1.01)" : "scale(1)",
  boxShadow: isDragging ? "0 4px 14px rgba(79, 70, 229, 0.18)" : "none",
});

const OTP_OVERRIDES = {
  v1: {
    radius: "8px",
    bg: "var(--white, #ffffff)",
    idleBorder: "#cbd5e1",
    color: "var(--dark, #0f172a)",
  },
  v2: {
    radius: "50%",
    idleBg: "#f8fafc",
    idleBorder: "#cbd5e1",
    color: "var(--dark)",
  },
  v3: {
    radius: "8px",
    idleBg: "#f8fafc",
    idleBorder: "#cbd5e1",
    color: "var(--dark)",
  },
  v4: {
    radius: "0px",
    idleBg: "transparent",
    idleBorder: "#94a3b8",
    color: "var(--dark)",
    underline: true,
  },
  v5: {
    radius: "8px",
    idleBg: "var(--white)",
    idleBorder: "var(--tertiary)",
    color: "var(--dark)",
  },
};

export const getOtpBoxStyle = (
  versionOrFocused = "v1",
  isFocused = false,
  error = false,
) => {
  const focused =
    typeof versionOrFocused === "boolean" ? versionOrFocused : isFocused;
  const norm = normalizeVersion(
    typeof versionOrFocused === "string" ? versionOrFocused : "v1",
  );
  const cfg = OTP_OVERRIDES[norm];
  const borderColor = error
    ? "var(--danger, #ef4444)"
    : focused
      ? "var(--primary, #2563eb)"
      : cfg.idleBorder;

  return {
    width: "48px",
    height: "48px",
    fontSize: "18px",
    borderRadius: cfg.radius,
    outline: "none",
    textAlign: "center",
    fontWeight: "700",
    transition: "all 0.15s ease",
    boxShadow:
      norm === "v4"
        ? "none"
        : focused && !error
          ? "0 0 0 3px rgba(37, 99, 235, 0.15)"
          : "0 1px 2px rgba(15, 23, 42, 0.04)",
    transform: focused && norm !== "v4" ? "translateY(-1px)" : "none",
    backgroundColor:
      norm === "v4"
        ? "transparent"
        : cfg.bg || (focused ? "var(--white)" : cfg.idleBg),
    color: cfg.color,
    ...(cfg.underline
      ? { border: "none", borderBottom: `2px solid ${borderColor}` }
      : { border: `1.5px solid ${borderColor}` }),
  };
};

const QTY_OVERRIDES = {
  v1: {
    padding: "0 5px",
    btnSize: "28px",
    btnRadius: "5px",
    bg: "var(--white)",
    idleBorder: "var(--tertiary, #ececec)",
    activeBorder: "var(--secondary, #10b981)",
  },
  v2: {
    padding: "0 5px",
    btnSize: "30px",
    btnRadius: "50%",
    idleBorder: "var(--forth)",
    activeBorder: "var(--primary)",
  },
  v3: {
    padding: "0 5px",
    btnSize: "28px",
    btnRadius: "5px",
    idleBorder: "transparent",
    activeBorder: "var(--primary)",
  },
  v4: {
    padding: "0 4px",
    btnSize: "28px",
    btnRadius: "0px",
    idleBorder: "#94a3b8",
    activeBorder: "var(--primary)",
  },
};

export const getQuantityStyle = (version = "v1", { error, isFocused } = {}) => {
  const norm = normalizeVersion(version);
  const base = FIELD_VERSIONS[norm];
  const qty = QTY_OVERRIDES[norm];
  const borderColor = error
    ? "var(--danger)"
    : isFocused
      ? qty.activeBorder
      : qty.idleBorder;

  return {
    container: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      width: "130px",
      height: "40px",
      borderRadius: base.borderRadius,
      padding: qty.padding,
      backgroundColor: qty.bg || (isFocused ? base.activeBg : base.idleBg),
      transition: "all 0.2s ease",
      ...borderRule(base.underline, borderColor),
    },
    btn: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      width: qty.btnSize,
      height: qty.btnSize,
      borderRadius: qty.btnRadius,
      border: "none",
      cursor: "pointer",
      flexShrink: 0,
      backgroundColor: "var(--primary)",
      color: "#ffffff",
      transition:
        "background-color 0.15s ease, opacity 0.15s ease, transform 0.1s ease",
    },
    input: {
      outline: "none",
      background: "transparent",
      width: "100%",
      minWidth: "0",
      textAlign: "center",
      fontWeight: "600",
      border: "none",
      fontSize: "13px",
      color: "var(--dark)",
    },
    iconSize: 14,
  };
};

export const SLIDER_STYLES = `
  .custom-slider-input {
    -webkit-appearance: none;
    appearance: none;
    width: 100%;
    height: 6px;
    border-radius: 9999px;
    outline: none;
    transition: background 0.1s ease;
  }
  .custom-slider-input::-webkit-slider-runnable-track,
  .custom-slider-input::-moz-range-track {
    width: 100%;
    height: 6px;
    cursor: pointer;
    border-radius: 9999px;
    background: transparent;
  }
  .custom-slider-input::-webkit-slider-thumb,
  .custom-slider-input::-moz-range-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: var(--primary, #1e40af);
    border: 2.5px solid #ffffff;
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
    cursor: pointer;
    transition: transform 0.15s ease, background-color 0.15s ease;
  }
  .custom-slider-input::-webkit-slider-thumb { margin-top: -6px; }
  .custom-slider-input::-webkit-slider-thumb:hover,
  .custom-slider-input::-moz-range-thumb:hover { transform: scale(1.15); }
  .custom-slider-input::-webkit-slider-thumb:active { transform: scale(0.95); }
`;
