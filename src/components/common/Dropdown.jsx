import React from "react";
import Icon from "./Icon";
import Image from "./Image";

const ALIGN_STYLES = {
  left: { left: 0 },
  right: { right: 0 },
  center: { left: "50%", transform: "translateX(-50%)" },
  full: { left: 0, right: 0, width: "100%" },
};

const getInitials = (name = "U") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  return parts.length > 1
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : String(name).slice(0, 2).toUpperCase() || "U";
};

const renderMenuIcon = (icon, danger) => {
  if (!icon) return null;
  const colorClass = danger ? "text-danger" : "text-gray";
  if (typeof icon === "string" && /^[A-Za-z]+$/.test(icon)) {
    return (
      <span className={`inline-flex items-center ${colorClass}`} style={{ flexShrink: 0 }}>
        <Icon name={icon} width="16" height="16" />
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center mini-text ${colorClass}`} style={{ flexShrink: 0 }}>
      {icon}
    </span>
  );
};

const AccountAvatar = React.memo(({ image, name, initials, verified }) => {
  const [failedSrc, setFailedSrc] = React.useState(null);
  const showImg = Boolean(image) && failedSrc !== image;
  const label = initials || getInitials(name);

  return (
    <div className="relative" style={{ width: 38, height: 38, flexShrink: 0 }}>
      <div
        className="w-full h-full rounded-full flex items-center justify-center overflow-hidden font-600"
        style={{ backgroundColor: "#f1f5f9", color: "#475569", fontSize: 13 }}
      >
        {showImg ? (
          <Image
            src={image}
            alt={name || "User"}
            className="w-full h-full object-cover"
            onError={() => setFailedSrc(image)}
          />
        ) : (
          label
        )}
      </div>
      {verified && (
        <span
          className="flex items-center justify-center rounded-full"
          style={{
            position: "absolute",
            right: -1,
            bottom: -1,
            width: 15,
            height: 15,
            backgroundColor: "#1d9bf0",
            border: "1.5px solid #ffffff",
          }}
        >
          <Icon name="Check" width="8" height="8" stroke="#ffffff" strokeWidth="3" />
        </span>
      )}
    </div>
  );
});
AccountAvatar.displayName = "AccountAvatar";

const MenuRow = React.memo(({ item, onClose }) => {
  const handleClick = React.useCallback(
    (e) => {
      if (item.disabled) return;
      item.onClick?.(e);
      onClose?.();
    },
    [item, onClose],
  );

  return (
    <div
      onClick={handleClick}
      className={`flex items-center justify-between gap-12 px-10 py-9 ${item.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
        }`}
      style={{
        boxSizing: "border-box",
        borderRadius: 5,
        backgroundColor: item.active ? "#f4f4f5" : "transparent",
        transition: "background-color 0.15s ease",
        whiteSpace: "nowrap",
      }}
      onMouseEnter={(e) => {
        if (!item.disabled) e.currentTarget.style.backgroundColor = item.danger ? "#fef2f2" : "#f4f4f5";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = item.active ? "#f4f4f5" : "transparent";
      }}
    >
      <div className="flex items-center gap-10" style={{ minWidth: 0 }}>
        {renderMenuIcon(item.icon, item.danger)}
        <p className={`small-text font-500 ${item.danger ? "text-danger" : "text-dark"}`}>
          {item.label}
          {item.subtext && (
            <span className="text-gray font-400" style={{ marginLeft: 5 }}>
              {item.subtext}
            </span>
          )}
        </p>
      </div>
      {item.badge && <span className="text-gray mini-text font-500">{item.badge}</span>}
    </div>
  );
});
MenuRow.displayName = "MenuRow";

const AccountRow = React.memo(({ account, onSelectAccount, onClose }) => {
  const handleClick = React.useCallback(
    (e) => {
      account.onClick?.(account, e);
      onSelectAccount?.(account, e);
      onClose?.();
    },
    [account, onSelectAccount, onClose],
  );

  return (
    <div
      onClick={handleClick}
      className="flex items-center justify-between gap-10 px-10 py-8 cursor-pointer"
      style={{
        boxSizing: "border-box",
        borderRadius: 5,
        backgroundColor: account.active ? "#f4f4f5" : "transparent",
        transition: "background-color 0.15s ease",
      }}
      onMouseEnter={(e) => {
        if (!account.active) e.currentTarget.style.backgroundColor = "#f8fafc";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = account.active ? "#f4f4f5" : "transparent";
      }}
    >
      <div className="flex items-center gap-10" style={{ minWidth: 0, flex: 1 }}>
        <AccountAvatar
          image={account.image}
          name={account.name}
          initials={account.initials}
          verified={account.verified}
        />
        <div style={{ minWidth: 0, flex: 1 }}>
          <p className="small-text font-600 text-dark line-clamp1">{account.name}</p>
          {account.subtext && (
            <p className="mini-text text-gray font-400 line-clamp1">{account.subtext}</p>
          )}
        </div>
      </div>

      <span
        className="flex items-center justify-center rounded-full"
        style={{
          width: 18,
          height: 18,
          flexShrink: 0,
          backgroundColor: account.active ? "#0f172a" : "#ffffff",
          border: account.active ? "none" : "1.5px solid #cbd5e1",
        }}
      >
        {account.active && (
          <span
            className="rounded-full"
            style={{ width: 6, height: 6, backgroundColor: "#ffffff" }}
          />
        )}
      </span>
    </div>
  );
});
AccountRow.displayName = "AccountRow";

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
    padding,
    items,
    accounts,
    switchLabel = "Switch Account",
    onSelectAccount,
    addAccount,
    onAddAccount,
    footerAction,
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

    const hasStructuredContent = Boolean(items?.length || accounts?.length || footerAction);
    const resolvedPadding = padding ?? (accounts?.length || footerAction ? "10px" : "6px");

    const menuStyle = React.useMemo(
      () => ({
        position: "absolute",
        top: "calc(100% + 6px)",
        zIndex: 1000,
        minWidth: align === "full" ? "100%" : minWidth,
        padding: resolvedPadding,
        borderRadius: "5px",
        boxSizing: "border-box",
        overflow: "hidden",
        ...(ALIGN_STYLES[align] || ALIGN_STYLES.left),
        ...style,
      }),
      [align, minWidth, resolvedPadding, style],
    );

    if (!isOpen) return null;

    return (
      <div ref={dropdownRef} className={`bg-white b-shadow ${className}`.trim()} style={menuStyle} {...props}>
        {hasStructuredContent ? (
          <div className="grid-cols-1" style={{ boxSizing: "border-box" }}>
            {items?.map((item, idx) =>
              item.divider ? (
                <div key={idx} style={{ height: 1, backgroundColor: "#e2e8f0", margin: "6px 0" }} />
              ) : (
                <MenuRow key={item.id || item.label || idx} item={item} onClose={onClose} />
              ),
            )}

            {accounts?.length > 0 && (
              <>
                {items?.length > 0 && (
                  <div style={{ height: 1, backgroundColor: "#e2e8f0", margin: "8px 0" }} />
                )}
                {switchLabel && (
                  <p
                    className="text-gray font-500 mini-text uppercase"
                  >
                    {switchLabel}
                  </p>
                )}
                <div className="grid-cols-1 mt-4 gap-4">
                  {accounts.map((acc, idx) => (
                    <AccountRow
                      key={acc.id || acc.subtext || idx}
                      account={acc}
                      onSelectAccount={onSelectAccount}
                      onClose={onClose}
                    />
                  ))}
                  {(addAccount || onAddAccount) && (
                    <div
                      onClick={(e) => {
                        addAccount?.onClick?.(e);
                        onAddAccount?.(e);
                        onClose?.();
                      }}
                      className="flex items-center gap-10 px-10 py-8 cursor-pointer"
                      style={{
                        boxSizing: "border-box",
                        borderRadius: 5,
                        transition: "background-color 0.15s ease",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = "#f8fafc";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "transparent";
                      }}
                    >
                      {renderMenuIcon(addAccount?.icon || "Plus", false)}
                      <span className="small-text font-500 text-dark">
                        {addAccount?.label || "Add account"}
                      </span>
                    </div>
                  )}
                </div>
              </>
            )}

            {footerAction && (
              <div
                onClick={(e) => {
                  footerAction.onClick?.(e);
                  onClose?.();
                }}
                className="flex items-center justify-center gap-8 px-12 py-10 cursor-pointer"
                style={{
                  marginTop: 8,
                  borderRadius: 5,
                  backgroundColor: "#f4f4f5",
                  transition: "background-color 0.15s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = footerAction.danger ? "#fef2f2" : "#e4e4e7";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "#f4f4f5";
                }}
              >
                {renderMenuIcon(footerAction.icon, footerAction.danger)}
                <span className={`small-text font-600 ${footerAction.danger ? "text-danger" : "text-dark"}`}>
                  {footerAction.label}
                </span>
              </div>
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
