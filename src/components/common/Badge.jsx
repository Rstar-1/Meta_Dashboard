import React from "react";
import Icon from "./Icon";
import { getFirstValue, isColorCode } from "../../utils";

const BADGE_THEMES = {
    success: { bg: "rgba(75, 181, 67, 0.12)", color: "var(--successtext)", border: "var(--success)", dot: "var(--success)" },
    danger: { bg: "rgba(194, 27, 27, 0.12)", color: "var(--danger)", border: "var(--danger)", dot: "var(--danger)" },
    warning: { bg: "rgba(251, 87, 17, 0.12)", color: "var(--warningtext)", border: "var(--warning)", dot: "var(--warning)" },
    info: { bg: "rgba(30, 116, 219, 0.12)", color: "var(--primary, #1e74db)", border: "var(--primary, #1e74db)", dot: "var(--primary, #1e74db)" },
    default: { bg: "var(--forth)", color: "var(--primary)", border: "var(--tertiary)", dot: "var(--primary)" },
};

const THEME_ALIASES = {
    approved: "success",
    published: "success",
    active: "success",
    success: "success",
    rejected: "danger",
    failed: "danger",
    inactive: "danger",
    deleted: "danger",
    danger: "danger",
    pending: "warning",
    paused: "warning",
    warning: "warning",
    scheduled: "info",
    processing: "info",
    info: "info",
};

const SHAPE_CLASSES = { rounded: "rounded-5", circle: "rounded-full", pill: "rounded-20" };
const SIZE_CLASSES = { sm: "px-10 py-4 mini-text", md: "px-16 py-7 mini-text", lg: "px-17 py-6 small-text" };
const LABEL_KEYS = ["label", "name", "title", "text", "tag", "permission", "slug", "id"];

const getBadgeTheme = (val) => BADGE_THEMES[THEME_ALIASES[String(val || "").trim().toLowerCase()]] || BADGE_THEMES.default;
const getItemLabel = (item) =>
    typeof item === "object" && item !== null ? getFirstValue(item, LABEL_KEYS) : String(item ?? "");

export const Badge = React.memo(({
    text = "",
    children,
    color,
    theme,
    bg,
    textColor,
    borderColor,
    shape = "pill",
    variant = "filled",
    size = "md",
    icon,
    iconPosition = "left",
    iconSize = 12,
    iconColor,
    iconClassName = "",
    dot,
    capitalize = true,
    className = "",
    style = {},
    onClick,
    ...props
}) => {
    const label = text !== undefined && text !== null && text !== "" ? text : children ?? "";
    const resolvedTheme = React.useMemo(() => getBadgeTheme(getFirstValue([color, theme, label])), [color, theme, label]);
    const isStatus = Boolean(dot) || variant === "status" || variant === "dot";
    const capCls = capitalize ? "capitalize" : "";
    const clickCls = onClick ? "cursor-pointer" : "";

    if (isStatus) {
        const dotColor = typeof dot === "string" ? dot : resolvedTheme.dot || textColor || resolvedTheme.color;
        return (
            <div onClick={onClick} className={`flex items-center gap-6 ${clickCls} ${className}`} style={style} {...props}>
                <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: dotColor, boxShadow: `0 0 6px ${dotColor}`, flexShrink: 0 }} />
                <p className={`${capCls} mini-text font-500`} style={{ color: textColor || resolvedTheme.color }}>
                    {label}
                </p>
            </div>
        );
    }

    const isOutline = variant === "outline";
    const finalBg = bg || (isOutline ? "transparent" : resolvedTheme.bg);
    const finalColor = textColor || resolvedTheme.color;
    const finalBorder = borderColor || (isOutline ? getFirstValue([resolvedTheme.border, finalColor]) : "transparent");
    const bgClass = !isColorCode(finalBg) && String(finalBg).startsWith("bg-") ? finalBg : "";
    const textClass = !isColorCode(finalColor) && String(finalColor).startsWith("text-") ? finalColor : "";
    const iconEl = icon ? (
        <Icon name={icon} width={iconSize} height={iconSize} strokeWidth="2.5" stroke={iconColor || "currentColor"} className={iconClassName} />
    ) : null;

    return (
        <p
            onClick={onClick}
            className={`${SHAPE_CLASSES[shape] || SHAPE_CLASSES.pill} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${bgClass} ${textClass} ${capCls} font-500 ${clickCls} ${className}`}
            style={{
                display: "inline-flex",
                alignItems: "center",
                gap: icon ? 6 : 4,
                backgroundColor: bgClass ? undefined : finalBg,
                color: textClass ? undefined : finalColor,
                border: finalBorder !== "transparent" ? `1px solid ${finalBorder}` : undefined,
                lineHeight: 1,
                ...style,
            }}
            {...props}
        >
            {iconPosition === "left" && iconEl}
            <span>{label}</span>
            {iconPosition === "right" && iconEl}
        </p>
    );
});
Badge.displayName = "Badge";

export const BadgeList = React.memo(({
    items = [],
    color = "primary",
    shape = "rounded",
    size = "md",
    gap = 4,
    limit = 3,
    max,
    expandable = true,
    className = "",
    renderItem,
    onItemClick,
    ...props
}) => {
    const [isExpanded, setIsExpanded] = React.useState(false);

    const list = React.useMemo(() => {
        if (Array.isArray(items)) return items;
        if (typeof items === "string" && items.includes(",")) return items.split(",").map((s) => s.trim()).filter(Boolean);
        return items !== undefined && items !== null && items !== "" ? [items] : [];
    }, [items]);

    const effectiveLimit = typeof max === "number" ? max : limit;
    const hasLimit = typeof effectiveLimit === "number" && effectiveLimit > 0 && list.length > effectiveLimit;
    const visibleList = hasLimit && !isExpanded ? list.slice(0, effectiveLimit) : list;
    const remainingCount = list.length - effectiveLimit;

    const remainingLabels = React.useMemo(
        () => (hasLimit ? list.slice(effectiveLimit).map(getItemLabel).filter(Boolean).join(", ") : ""),
        [hasLimit, list, effectiveLimit]
    );

    const handleToggle = React.useCallback((e) => {
        e?.stopPropagation?.();
        setIsExpanded((prev) => !prev);
    }, []);

    if (!list.length) return null;

    return (
        <div className={`flex items-center gap-${gap} flex-wrap ${className}`} {...props}>
            {visibleList.map((item, idx) => {
                if (renderItem) return renderItem(item, idx);
                const isObj = typeof item === "object" && item !== null;
                return (
                    <Badge
                        key={idx}
                        text={getItemLabel(item)}
                        color={isObj ? item.color || item.badgeColor || color : color}
                        shape={isObj ? item.shape || shape : shape}
                        size={size}
                        icon={isObj ? item.icon : undefined}
                        onClick={onItemClick ? () => onItemClick(item, idx) : undefined}
                    />
                );
            })}

            {hasLimit &&
                (expandable ? (
                    <p
                        role="button"
                        tabIndex={0}
                        onClick={handleToggle}
                        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && handleToggle(e)}
                        title={!isExpanded ? remainingLabels : "Click to collapse"}
                        className="cursor-pointer text-gray mini-text font-500"
                    >
                        {isExpanded ? "Show less" : `+${remainingCount} More`}
                    </p>
                ) : (
                    <Badge text={`+${remainingCount} More`} color="light-primary" shape={shape} size={size} title={remainingLabels} />
                ))}
        </div>
    );
});
BadgeList.displayName = "BadgeList";

export default Badge;
