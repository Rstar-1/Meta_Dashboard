import React from "react";
import { NavLink } from "react-router-dom";

import Icon from "../common/Icon";
import Fields from "../forms/Fields";
import { getSidebarPages } from "../../utils/apiData";
import { useCurrentUser } from "../../utils";
import { useAuth } from "../../feature/authSlice";
import Container from "../common/Container";

const buildMenuFromPages = (pages = []) => {
    const menu = [];
    const categoryGroups = new Map();

    pages.forEach((page) => {
        if (!page) return;
        const item = {
            name: page.title || page.name || "",
            route: page.path || page.route || "/dashboard",
            icon: page.icon,
            status: page.status !== false,
        };

        if (page.category) {
            if (!categoryGroups.has(page.category)) {
                const group = { name: page.category, status: true, category: [] };
                categoryGroups.set(page.category, group);
                menu.push(group);
            }
            categoryGroups.get(page.category).category.push(item);
        } else {
            menu.push(item);
        }
    });

    return menu;
};

const SidebarLink = React.memo(({ to, label, iconName, shortcut, isCollapsed }) => {
    const [hovered, setHovered] = React.useState(false);

    return (
        <NavLink
            to={to}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            title={isCollapsed ? label : undefined}
            className={({ isActive }) =>
                `flex items-center small-text font-500 ${isCollapsed ? "my-4" : "mb-2"} ${isActive || hovered ? "bg-forth text-primary" : "text-gray"
                }`
            }
            style={{
                height: "40px",
                padding: isCollapsed ? "2px 12px" : "2px 12px",
                justifyContent: isCollapsed ? "center" : "space-between",
                transition: "background-color 0.15s ease, padding 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                overflow: "hidden",
            }}
        >
            <div className="flex items-center" style={{ minWidth: 0, overflow: "hidden" }}>
                {iconName && (
                    <Icon name={iconName} width="16" height="16" />
                )}
                <span
                    style={{
                        opacity: isCollapsed ? 0 : 1,
                        maxWidth: isCollapsed ? 0 : "140px",
                        marginLeft: isCollapsed ? 0 : "10px",
                        transform: isCollapsed ? "translateX(-8px)" : "translateX(0)",
                        transition:
                            "opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1), max-width 0.3s cubic-bezier(0.4, 0, 0.2, 1), margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1), transform 0.25s ease",
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                    }}
                >
                    {label}
                </span>
            </div>

            <div
                style={{
                    opacity: isCollapsed ? 0 : 1,
                    maxWidth: isCollapsed ? 0 : "32px",
                    transform: isCollapsed ? "scale(0.8)" : "scale(1)",
                    transition:
                        "opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1), max-width 0.3s cubic-bezier(0.4, 0, 0.2, 1), transform 0.2s ease",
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

const SidebarHeader = React.memo(({ isCollapsed, logoText, title, subtitle, onToggle }) => (
    <div
        className="flex items-center flex-shrink-0"
        style={{
            padding: isCollapsed ? "16px 8px 12px" : "16px 10px 12px",
            justifyContent: isCollapsed ? "center" : "space-between",
            transition: "padding 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
        }}
    >
        <div className="flex items-center" style={{ minWidth: 0, overflow: "hidden" }}>
            <div
                className="bg-secondary rounded-5 cursor-pointer flex items-center justify-center"
                style={{
                    height: "46px",
                    width: "55px",
                }}
                onClick={onToggle}
                title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
                <p className="text-white font-400 headpara-text">{logoText}</p>
            </div>

            <div
                style={{
                    opacity: isCollapsed ? 0 : 1,
                    maxWidth: isCollapsed ? 0 : "135px",
                    marginLeft: isCollapsed ? 0 : "10px",
                    transform: isCollapsed ? "translateX(-8px)" : "translateX(0)",
                    transition:
                        "opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1), max-width 0.3s cubic-bezier(0.4, 0, 0.2, 1), margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1), transform 0.25s ease",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    pointerEvents: isCollapsed ? "none" : "auto",
                }}
            >
                <h3
                    className="headmini-text text-secondary font-600 uppercase"
                    style={{ margin: 0, whiteSpace: "nowrap" }}
                >
                    {title}
                </h3>
                {subtitle && (
                    <p className="mini-text text-gray capitalize" style={{ margin: 0, whiteSpace: "nowrap" }}>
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
                transition:
                    "opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1), max-width 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                overflow: "hidden",
                flexShrink: 0,
                pointerEvents: isCollapsed ? "none" : "auto",
            }}
            onClick={onToggle}
            title="Collapse sidebar"
        >
            <Icon name="Screen" width="20" height="20" strokeWidth="2" />
        </div>
    </div>
));

SidebarHeader.displayName = "SidebarHeader";

const SidebarSearch = React.memo(({ isCollapsed, searchQuery, onSearchChange, onExpand }) => (
    <div
        style={{
            padding: isCollapsed ? "0 8px 12px" : "0 10px 12px",
            transition: "padding 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
        }}
    >
        <div className="relative w-full" style={{ height: "42px" }}>
            {/* Expanded search input */}
            <div
                style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    opacity: isCollapsed ? 0 : 1,
                    pointerEvents: isCollapsed ? "none" : "auto",
                    transform: isCollapsed ? "scaleX(0.9)" : "scaleX(1)",
                    transformOrigin: "left center",
                    transition: "opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1), transform 0.25s ease",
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
                    transform: `translateX(-50%) ${isCollapsed ? "scale(1)" : "scale(0.8)"}`,
                    opacity: isCollapsed ? 1 : 0,
                    pointerEvents: isCollapsed ? "auto" : "none",
                    background: isCollapsed ? "var(--forth)" : "none",
                    transition: "opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1), transform 0.25s ease",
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

const Sidebar = ({
    isCollapsed,
    setIsCollapsed,
    menuItems,
    logoText = "B",
    title = "BARASINGHA",
    subtitle = "AI Automate",
}) => {
    const [searchQuery, setSearchQuery] = React.useState("");
    const { user: authUser } = useAuth();
    const { user: syncedUser, role: currentRole } = useCurrentUser();

    const activeRole = React.useMemo(
        () =>
            syncedUser?.role ||
            syncedUser?.rolename ||
            syncedUser?.roleId?.rolename ||
            syncedUser?.roleId?.name ||
            authUser?.role ||
            authUser?.rolename ||
            authUser?.roleId?.rolename ||
            authUser?.roleId?.name ||
            currentRole ||
            "vendor",
        [syncedUser, authUser, currentRole],
    );

    const resolvedMenuItems = React.useMemo(
        () => (menuItems && menuItems.length > 0 ? menuItems : buildMenuFromPages(getSidebarPages(activeRole))),
        [menuItems, activeRole],
    );

    React.useEffect(() => {
        const handleSync = (e) => {
            if (e.detail?.opened === "mainlayout") {
                setIsCollapsed(true);
                setSearchQuery("");
            }
        };
        window.addEventListener("sidebar-toggle-sync", handleSync);
        return () => window.removeEventListener("sidebar-toggle-sync", handleSync);
    }, [setIsCollapsed]);

    const handleToggle = React.useCallback(() => {
        const next = !isCollapsed;
        if (next) setSearchQuery("");
        setIsCollapsed(next);
        if (!next && typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("sidebar-toggle-sync", { detail: { opened: "app" } }));
        }
    }, [isCollapsed, setIsCollapsed]);

    const handleExpand = React.useCallback(() => {
        setIsCollapsed(false);
        if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("sidebar-toggle-sync", { detail: { opened: "app" } }));
        }
    }, [setIsCollapsed]);
    const handleSearchChange = React.useCallback((val) => setSearchQuery(val), []);

    const effectiveSearchQuery = isCollapsed ? "" : searchQuery;

    const filteredMenu = React.useMemo(() => {
        const q = effectiveSearchQuery.trim().toLowerCase();

        return (resolvedMenuItems || []).reduce((acc, item) => {
            if (!item?.status) return acc;

            if (item.category?.length) {
                const activeSubs = item.category.filter((sub) => sub.status);
                if (!activeSubs.length) return acc;

                const matchedSubs = q
                    ? activeSubs.filter((sub) => sub.name.toLowerCase().includes(q))
                    : activeSubs;
                const parentMatches = q && item.name.toLowerCase().includes(q);

                if (!q || parentMatches || matchedSubs.length) {
                    acc.push({
                        ...item,
                        category: parentMatches && !matchedSubs.length ? activeSubs : matchedSubs,
                    });
                }
            } else if (!q || item.name.toLowerCase().includes(q)) {
                acc.push(item);
            }

            return acc;
        }, []);
    }, [effectiveSearchQuery, resolvedMenuItems]);

    return (
        <Container version="v0" className="relative h-full overflow-hidden" style={{ height: "100%" }}>
            <div className="flex flex-column h-full">
                <SidebarHeader
                    isCollapsed={isCollapsed}
                    logoText={logoText}
                    title={title}
                    subtitle={subtitle}
                    onToggle={handleToggle}
                />

                <SidebarSearch
                    isCollapsed={isCollapsed}
                    searchQuery={effectiveSearchQuery}
                    onSearchChange={handleSearchChange}
                    onExpand={handleExpand}
                />

                <div
                    className="overflow-y-auto overflow-x-hidden"
                    style={{
                        flex: 1,
                        padding: isCollapsed ? "0 8px 12px" : "0 10px 12px",
                        transition: "padding 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                        scrollbarWidth: "none",
                        minHeight: 0,
                    }}
                >
                    {filteredMenu.map((item, idx) => {
                        if (!item.route && item.category?.length > 0) {
                            return (
                                <React.Fragment key={idx}>
                                    <div
                                        className="relative flex items-center overflow-hidden"
                                        style={{
                                            height: isCollapsed ? "0px" : "30px",
                                        }}
                                    >
                                        <p
                                            className="mini-text text-gray font-500 uppercase"
                                            style={{
                                                opacity: isCollapsed ? 0 : 1,
                                                maxWidth: isCollapsed ? 0 : "180px",
                                                transform: isCollapsed ? "translateX(-6px)" : "translateX(0)",
                                                transition:
                                                    "opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1), max-width 0.3s cubic-bezier(0.4, 0, 0.2, 1), transform 0.25s ease",
                                                overflow: "hidden",
                                                whiteSpace: "nowrap",
                                                position: "absolute",
                                                left: 0,
                                            }}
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
                                    {item.category.map((subItem, subIdx) => (
                                        <SidebarLink
                                            key={subIdx}
                                            to={subItem.route}
                                            label={subItem.name}
                                            iconName={subItem.icon}
                                            isCollapsed={isCollapsed}
                                        />
                                    ))}
                                </React.Fragment>
                            );
                        }

                        return (
                            <SidebarLink
                                key={idx}
                                to={item.route}
                                label={item.name}
                                iconName={item.icon}
                                shortcut={item.name === "Dashboard" ? "⌘" : null}
                                isCollapsed={isCollapsed}
                            />
                        );
                    })}
                </div>
            </div>
        </Container>
    );
};

export default React.memo(Sidebar);
