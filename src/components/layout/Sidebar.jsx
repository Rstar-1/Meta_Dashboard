import React from "react";
import { NavLink } from "react-router-dom";

import Icon from "../common/Icon";
import Fields from "../forms/Fields";
import Container from "../common/Container";
import { getPagesForRole } from "../../utils/sidebar";
import { useCurrentUser } from "../../utils";

/* ---------- shared constants & style helpers ---------- */

const EASE = "cubic-bezier(0.4, 0, 0.2, 1)";
const SYNC_EVENT = "sidebar-toggle-sync";
const PADDING_TRANSITION = `padding 0.3s ${EASE}`;
const FADE_TRANSITION = `opacity 0.2s ${EASE}, transform 0.25s ease`;

const emitOpened = (who) => window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { opened: who } }));

const includesText = (text, q) => String(text || "").toLowerCase().includes(q);

/** Padding used by the search box and the menu list. */
const sectionPadding = (collapsed) => ({
    padding: collapsed ? "0 8px 12px" : "0 10px 12px",
    transition: PADDING_TRANSITION,
});

/** Text that fades and slides out when the sidebar collapses. */
const fadeText = (collapsed, maxWidth, { marginLeft, shift = "-8px" } = {}) => ({
    opacity: collapsed ? 0 : 1,
    maxWidth: collapsed ? 0 : maxWidth,
    ...(marginLeft && { marginLeft: collapsed ? 0 : marginLeft }),
    transform: collapsed ? `translateX(${shift})` : "translateX(0)",
    transition: [
        `opacity 0.2s ${EASE}`,
        `max-width 0.3s ${EASE}`,
        marginLeft && `margin-left 0.3s ${EASE}`,
        "transform 0.25s ease",
    ]
        .filter(Boolean)
        .join(", "),
    overflow: "hidden",
    whiteSpace: "nowrap",
});

/* ---------- menu builder ---------- */

const buildMenuFromPages = (pages = []) => {
    const menu = [];
    const groups = new Map();

    pages.filter(Boolean).forEach((page) => {
        const item = {
            name: page.title || page.name || "",
            route: page.path || page.route || "/dashboard",
            icon: page.icon,
            status: page.status !== false,
        };
        if (!page.category) return menu.push(item);

        if (!groups.has(page.category)) {
            const group = { name: page.category, status: true, category: [] };
            groups.set(page.category, group);
            menu.push(group);
        }
        groups.get(page.category).category.push(item);
    });

    return menu;
};

const filterMenu = (items = [], query = "") => {
    const q = query.trim().toLowerCase();

    return items.reduce((acc, item) => {
        if (!item?.status) return acc;

        if (!item.category?.length) {
            if (!q || includesText(item.name, q)) acc.push(item);
            return acc;
        }

        const activeSubs = item.category.filter((sub) => sub.status);
        if (!activeSubs.length) return acc;
        if (!q) return acc.concat({ ...item, category: activeSubs });

        const matchedSubs = activeSubs.filter((sub) => includesText(sub.name, q));
        if (includesText(item.name, q)) acc.push({ ...item, category: matchedSubs.length ? matchedSubs : activeSubs });
        else if (matchedSubs.length) acc.push({ ...item, category: matchedSubs });
        return acc;
    }, []);
};

/* ---------- link ---------- */

const SidebarLink = React.memo(({ to, label, iconName, shortcut, isCollapsed }) => {
    const [hovered, setHovered] = React.useState(false);

    return (
        <NavLink
            to={to}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            title={isCollapsed ? label : undefined}
            className={({ isActive }) =>
                `flex items-center small-text font-500 ${isCollapsed ? "my-4" : "mb-2"} ${isActive || hovered ? "bg-forth text-primary" : "text-gray"}`
            }
            style={{
                height: "40px",
                padding: "2px 12px",
                justifyContent: isCollapsed ? "center" : "space-between",
                transition: `background-color 0.15s ease, ${PADDING_TRANSITION}`,
                overflow: "hidden",
            }}
        >
            <div className="flex items-center" style={{ minWidth: 0, overflow: "hidden" }}>
                {iconName && <Icon name={iconName} width="16" height="16" />}
                <span style={fadeText(isCollapsed, "140px", { marginLeft: "10px" })}>{label}</span>
            </div>

            <div
                style={{
                    opacity: isCollapsed ? 0 : 1,
                    maxWidth: isCollapsed ? 0 : "32px",
                    transform: isCollapsed ? "scale(0.8)" : "scale(1)",
                    transition: `opacity 0.2s ${EASE}, max-width 0.3s ${EASE}, transform 0.2s ease`,
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                }}
            >
                {shortcut && (
                    <p
                        className="py-2 px-6 rounded-5 bg-white border-tertiary text-gray small-text font-600"
                        style={{ margin: 0, lineHeight: 1.2 }}
                    >
                        {shortcut}
                    </p>
                )}
            </div>
        </NavLink>
    );
});
SidebarLink.displayName = "SidebarLink";

/* ---------- header ---------- */

const SidebarHeader = React.memo(({ isCollapsed, title, subtitle, onToggle }) => {
    const hiddenPointer = { pointerEvents: isCollapsed ? "none" : "auto" };
    const noWrap = { margin: 0, whiteSpace: "nowrap" };

    return (
        <div
            className="flex items-center flex-shrink-0"
            style={{
                padding: isCollapsed ? "16px 8px 12px" : "16px 10px 12px",
                justifyContent: isCollapsed ? "center" : "space-between",
                transition: PADDING_TRANSITION,
            }}
        >
            <div className="flex items-center" style={{ minWidth: 0, overflow: "hidden" }}>
                <div
                    className="bg-secondary rounded-5 cursor-pointer flex items-center justify-center"
                    style={{ height: "46px", width: "55px" }}
                    onClick={onToggle}
                    title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                    <Icon name="Bot" width="24" height="24" stroke="white" />
                </div>

                <div style={{ ...fadeText(isCollapsed, "135px", { marginLeft: "10px" }), ...hiddenPointer }}>
                    <h3 className="headmini-text text-secondary font-600 uppercase" style={noWrap}>
                        {title}
                    </h3>
                    {subtitle && (
                        <p className="mini-text text-gray capitalize" style={noWrap}>
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>

            <div
                className="text-gray cursor-pointer flex items-center justify-center"
                style={{
                    opacity: isCollapsed ? 0 : 1,
                    maxWidth: isCollapsed ? 0 : "28px",
                    transition: `opacity 0.2s ${EASE}, max-width 0.3s ${EASE}`,
                    overflow: "hidden",
                    flexShrink: 0,
                    ...hiddenPointer,
                }}
                onClick={onToggle}
                title="Collapse sidebar"
            >
                <Icon name="Screen" width="20" height="20" strokeWidth="2" />
            </div>
        </div>
    );
});
SidebarHeader.displayName = "SidebarHeader";

/* ---------- search ---------- */

const SidebarSearch = React.memo(({ isCollapsed, searchQuery, onSearchChange, onExpand }) => (
    <div style={sectionPadding(isCollapsed)}>
        <div className="relative w-full" style={{ height: "42px" }}>
            {/* Expanded search input */}
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    opacity: isCollapsed ? 0 : 1,
                    pointerEvents: isCollapsed ? "none" : "auto",
                    transform: isCollapsed ? "scaleX(0.9)" : "scaleX(1)",
                    transformOrigin: "left center",
                    transition: FADE_TRANSITION,
                    overflow: "hidden",
                }}
            >
                <Fields
                    type="input"
                    placeholder="Search"
                    value={searchQuery}
                    onChange={onSearchChange}
                    icon="Search"
                    iconPosition="right"
                    outline={false}
                    style={{ backgroundColor: "var(--forth)", border: "none", height: "40px" }}
                />
            </div>

            {/* Collapsed compact search button */}
            <div
                className="flex items-center justify-center rounded-5 cursor-pointer"
                onClick={onExpand}
                title="Search"
                style={{
                    position: "absolute",
                    top: 0,
                    left: "50%",
                    transform: `translateX(-50%) scale(${isCollapsed ? 1 : 0.8})`,
                    opacity: isCollapsed ? 1 : 0,
                    pointerEvents: isCollapsed ? "auto" : "none",
                    background: isCollapsed ? "var(--forth)" : "none",
                    transition: FADE_TRANSITION,
                    width: "55px",
                    height: "40px",
                }}
            >
                <div className="border-0 flex items-center justify-center">
                    <Icon name="Search" width="16" height="16" stroke="var(--primary)" strokeWidth="2" />
                </div>
            </div>
        </div>
    </div>
));
SidebarSearch.displayName = "SidebarSearch";

/* ---------- category group ---------- */

const SidebarGroup = React.memo(({ item, isCollapsed }) => (
    <>
        <div className="relative flex items-center overflow-hidden" style={{ height: isCollapsed ? "0px" : "30px" }}>
            <p
                className="mini-text text-gray font-500 uppercase"
                style={{ ...fadeText(isCollapsed, "180px", { shift: "-6px" }), position: "absolute", left: 0 }}
            >
                {item.name}
            </p>
        </div>
        <div
            style={{
                opacity: isCollapsed ? 1 : 0,
                width: isCollapsed ? "50px" : 0,
                margin: "0 auto",
                height: "1px",
                backgroundColor: "#e2e8f0",
                transition: "opacity 0.2s ease, width 0.3s ease",
            }}
        />
        {item.category.map((sub) => (
            <SidebarLink key={sub.route || sub.name} to={sub.route} label={sub.name} iconName={sub.icon} isCollapsed={isCollapsed} />
        ))}
    </>
));
SidebarGroup.displayName = "SidebarGroup";

/* ---------- sidebar ---------- */

const Sidebar = ({ isCollapsed, setIsCollapsed, menuItems, title = "BARASINGHA", subtitle = "AI Automate" }) => {
    const [searchQuery, setSearchQuery] = React.useState("");
    const { role } = useCurrentUser();

    const resolvedMenuItems = React.useMemo(
        () => (menuItems?.length ? menuItems : buildMenuFromPages(getPagesForRole(role))),
        [menuItems, role],
    );

    /* collapse when the page-level sidebar opens */
    React.useEffect(() => {
        const onSync = (e) => {
            if (e.detail?.opened !== "mainlayout") return;
            setIsCollapsed(true);
            setSearchQuery("");
        };
        window.addEventListener(SYNC_EVENT, onSync);
        return () => window.removeEventListener(SYNC_EVENT, onSync);
    }, [setIsCollapsed]);

    const handleExpand = React.useCallback(() => {
        setIsCollapsed(false);
        emitOpened("app");
    }, [setIsCollapsed]);

    const handleToggle = React.useCallback(() => {
        if (!isCollapsed) {
            setSearchQuery("");
            return setIsCollapsed(true);
        }
        handleExpand();
    }, [isCollapsed, setIsCollapsed, handleExpand]);

    const effectiveQuery = isCollapsed ? "" : searchQuery;
    const filteredMenu = React.useMemo(() => filterMenu(resolvedMenuItems, effectiveQuery), [resolvedMenuItems, effectiveQuery]);

    return (
        <Container version="v0" className="relative h-full overflow-hidden" style={{ height: "100%" }}>
            <div className="flex flex-column h-full">
                <SidebarHeader isCollapsed={isCollapsed} title={title} subtitle={subtitle} onToggle={handleToggle} />

                <SidebarSearch
                    isCollapsed={isCollapsed}
                    searchQuery={effectiveQuery}
                    onSearchChange={setSearchQuery}
                    onExpand={handleExpand}
                />

                <div
                    className="overflow-y-auto overflow-x-hidden"
                    style={{ ...sectionPadding(isCollapsed), flex: 1, scrollbarWidth: "none", minHeight: 0 }}
                >
                    {filteredMenu.map((item, idx) =>
                        !item.route && item.category?.length > 0 ? (
                            <SidebarGroup key={item.name || idx} item={item} isCollapsed={isCollapsed} />
                        ) : (
                            <SidebarLink
                                key={item.route || idx}
                                to={item.route}
                                label={item.name}
                                iconName={item.icon}
                                shortcut={item.name === "Dashboard" ? "⌘" : null}
                                isCollapsed={isCollapsed}
                            />
                        ),
                    )}
                </div>
            </div>
        </Container>
    );
};

export default React.memo(Sidebar);