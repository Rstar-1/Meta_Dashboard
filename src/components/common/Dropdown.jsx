import React from "react";

const ALIGN_STYLES = {
  left: { left: 0 },
  right: { right: 0 },
  center: { left: "50%", transform: "translateX(-50%)" },
  full: { left: 0, right: 0, width: "100%" },
};

const Dropdown = React.memo(
  ({
    isOpen,
    onClose,
    triggerRef,
    children,
    className = "",
    style = {},
    align = "left",
    minWidth = "200px",
    padding = "4px",
    items,
    ...props
  }) => {
    const dropdownRef = React.useRef(null);

    React.useEffect(() => {
      if (!isOpen || !onClose) return undefined;

      const onOutside = (e) => {
        const node = e.target?.nodeType === 3 ? e.target.parentElement : e.target;
        const menu = dropdownRef.current;
        if (!menu || !node) return;
        if (menu.contains(node) || triggerRef?.current?.contains(node) || menu.previousElementSibling?.contains(node)) return;
        onClose();
      };
      const onEsc = (e) => e.key === "Escape" && onClose();

      document.addEventListener("pointerdown", onOutside, true);
      document.addEventListener("keydown", onEsc);
      return () => {
        document.removeEventListener("pointerdown", onOutside, true);
        document.removeEventListener("keydown", onEsc);
      };
    }, [isOpen, onClose, triggerRef]);

    const menuStyle = React.useMemo(
      () => ({
        position: "absolute",
        top: "calc(100% + 6px)",
        zIndex: 1000,
        minWidth: align === "full" ? "100%" : minWidth,
        padding,
        borderRadius: "8px",
        border: "1px solid #e2e8f0",
        boxSizing: "border-box",
        overflow: "hidden",
        boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.12), 0 4px 10px -6px rgba(15, 23, 42, 0.08)",
        ...(ALIGN_STYLES[align] || ALIGN_STYLES.left),
        ...style,
      }),
      [align, minWidth, padding, style],
    );

    if (!isOpen) return null;

    return (
      <div ref={dropdownRef} className={`bg-white ${className}`.trim()} style={menuStyle} {...props}>
        {items ? (
          <div className="grid-cols-1" style={{ boxSizing: "border-box" }}>
            {items.map((item, idx) =>
              item.divider ? (
                <div key={idx} style={{ height: 1, backgroundColor: "#e2e8f0", margin: "4px 6px" }} />
              ) : (
                <div
                  key={idx}
                  onClick={(e) => {
                    if (item.disabled) return;
                    item.onClick?.(e);
                    onClose?.();
                  }}
                  className={`flex items-center justify-between gap-12 px-10 py-8 rounded-5 ${
                    item.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
                  }`}
                  style={{ boxSizing: "border-box", transition: "background-color 0.15s ease", whiteSpace: "nowrap" }}
                  onMouseEnter={(e) => {
                    if (!item.disabled) e.currentTarget.style.backgroundColor = item.danger ? "#fef2f2" : "#f8fafc";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "transparent";
                  }}
                >
                  <div className="flex items-center gap-8">
                    {item.icon && <span className={`mini-text ${item.danger ? "text-danger" : "text-gray"}`}>{item.icon}</span>}
                    <p className={`mini-text font-500 ${item.danger ? "text-danger" : "text-dark"}`}>{item.label}</p>
                  </div>
                  {item.badge && <span className="text-gray mini-text font-500">{item.badge}</span>}
                </div>
              ),
            )}
          </div>
        ) : (
          children
        )}
      </div>
    );
  },
);

Dropdown.displayName = "Dropdown";

export default Dropdown;
