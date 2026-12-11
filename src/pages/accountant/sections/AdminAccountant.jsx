import React from "react";
import MainLayout from "../../../components/layout/sections/MainLayout";
import { DEFAULT_PAGE } from "../../../utils/sidebar";

const AdminAccountant = () => {
    const accountantPage = React.useMemo(
        () => DEFAULT_PAGE.find((p) => p.path === "/management/accountant") || {},
        [],
    );

    const sections = React.useMemo(() => accountantPage.layout || [], [accountantPage]);
    const [selectedKey, setSelectedKey] = React.useState(() => sections[0]?.name || "");

    const activeSection = React.useMemo(
        () => sections.find((s) => s.name === selectedKey) || sections[0] || {},
        [sections, selectedKey],
    );

    const [activeTab, setActiveTab] = React.useState(
        () => activeSection.tabs?.[0]?.name || "all",
    );

    const sidebarItems = React.useMemo(
        () =>
            sections.map((s) => ({
                key: s.name,
                name: s.layoutSidebar || s.title || s.name,
                icon: s.icon || "Box",
            })),
        [sections],
    );

    const tabs = React.useMemo(
        () =>
            (activeSection.tabs || []).map((t) => ({
                name: t.title || t.name,
                value: t.name,
                icon: t.icon,
            })),
        [activeSection],
    );

    const handleSidebarClick = React.useCallback(
        (item) => {
            const next = sections.find((s) => s.name === (item?.key || item?.name));
            setSelectedKey(next?.name || "");
            setActiveTab(next?.tabs?.[0]?.name || "all");
        },
        [sections],
    );

    const handleTabChange = React.useCallback((val) => setActiveTab(val), []);

    return (
        <MainLayout
            showSidebar
            sidebarTitle={accountantPage.title}
            sidebarItems={sidebarItems}
            selectedSidebarItem={activeSection.name}
            onSidebarItemClick={handleSidebarClick}
            headerIcon={activeSection.icon || accountantPage.icon}
            headerTitle={activeSection.title || accountantPage.title}
            headerSub={activeSection.description || accountantPage.description}
            entityName={activeSection.layoutSidebar || activeSection.title}
            tabs={tabs}
            activeTab={activeTab}
            onTabChange={handleTabChange}
        />
    );
};

export default React.memo(AdminAccountant);
