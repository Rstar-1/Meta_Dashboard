
import React from "react";

import Icon from "./Icon";
import { getFirstValue } from "../../utils";

const VARIANTS = {
    v1: {
        container: "bordb gap-10 w-full",
        item: "px-16 py-10 gap-6",
        active: "text-primary font-600 bg-light-primary",
        count: "text-primary font-600",
    },
    v2: {
        container: "gap-6 p-4 rounded-30 bg-tertiary w-max",
        item: "px-18 py-9 rounded-20 gap-7 font-500",
        active: "bg-primary text-white",
        count: "text-white",
    },
    v3: {
        container: "gap-10 w-full",
        item: "px-16 py-10 rounded-5 gap-8 font-500",
        active: "bg-primary text-white",
        count: "text-white",
    },
};

const TabItem = React.memo(({ name, count, icon, active, variant, isV1, value, onSelect }) => {
    const handleClick = React.useCallback(() => onSelect?.(value), [onSelect, value]);

    return (
        <div
            onClick={handleClick}
            className={`cursor-pointer flex items-center ${variant.item} ${active ? variant.active : "text-gray font-500"}`}
            style={isV1 ? { borderBottom: active ? "3px solid var(--primary)" : "", marginBottom: "-1px" } : undefined}
        >
            {icon && (typeof icon === "string" ? <Icon name={icon} width="14" height="14" /> : <span className="center-div">{icon}</span>)}
            <p className="small-text">{name}</p>
            {count != null && <p className={`mini-text font-500 ${active ? variant.count : "text-gray"}`}>{count}</p>}
        </div>
    );
});
TabItem.displayName = "TabItem";

const Tab = React.memo(({
    tabs = [],
    activeTab,
    onChange,
    version = "v1",
    className = "",
    contentClassName = "mt-12",
    style = {},
    contentStyle = {},
}) => {
    const key = String(version).includes("2") ? "v2" : String(version).includes("3") ? "v3" : "v1";
    const variant = VARIANTS[key];

    const normalizedTabs = React.useMemo(
        () =>
            tabs.map((tab) => {
                const isObj = tab && typeof tab === "object";
                return {
                    name: isObj ? getFirstValue(tab, ["title", "label", "name"]) : tab,
                    count: isObj ? tab.count : null,
                    icon: isObj ? tab.icon : null,
                    value: isObj ? getFirstValue(tab, ["value", "name", "label"]) : tab,
                    content: isObj ? tab.content : null,
                };
            }),
        [tabs]
    );

    const [internalTab, setInternalTab] = React.useState(() => normalizedTabs[0]?.value);
    const currentTab = activeTab ?? internalTab;

    const handleSelect = React.useCallback(
        (val) => {
            if (activeTab === undefined) setInternalTab(val);
            onChange?.(val);
        },
        [activeTab, onChange]
    );

    const activeContent = React.useMemo(() => {
        const found = normalizedTabs.find((t) => t.value === currentTab);
        return typeof found?.content === "function" ? found.content() : found?.content;
    }, [normalizedTabs, currentTab]);

    const tabBar = (
        <div
            className={`flex items-center ${variant.container} ${className}`}
            style={{ overflowX: "auto", whiteSpace: "nowrap", scrollbarWidth: "none", msOverflowStyle: "none", ...style }}
        >
            {normalizedTabs.map((tab) => (
                <TabItem
                    key={tab.value}
                    name={tab.name}
                    count={tab.count}
                    icon={tab.icon}
                    value={tab.value}
                    variant={variant}
                    isV1={key === "v1"}
                    active={currentTab === tab.value}
                    onSelect={handleSelect}
                />
            ))}
        </div>
    );

    if (activeContent == null) return tabBar;

    return (
        <div className="w-full">
            {tabBar}
            <div className={contentClassName} style={contentStyle}>
                {activeContent}
            </div>
        </div>
    );
});
Tab.displayName = "Tab";

export default Tab;
