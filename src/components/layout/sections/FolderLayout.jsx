import React, { useState, useMemo, useCallback } from "react";
import Container from "../../common/Container";
import Icon from "../../common/Icon";
import Fields from "../../forms/Fields";
import Button from "../../common/Button";

export const FolderCardIcon = React.memo(({ size = 80 }) => {
    const height = Math.round((size * 64) / 80);

    return (
        <div style={{ width: `${size}px`, height: `${height}px` }}>
            <svg width={size} height={height} viewBox="0 0 80 64" fill="none">
                <path
                    d="M6 14C6 9.58172 9.58172 6 14 6H29.5C32.3 6 34.9 7.4 36.3 9.8L38.2 13H68C72.4183 13 76 16.5817 76 21V52C76 56.4183 72.4183 60 68 60H14C9.58172 60 6 56.4183 6 52V14Z"
                    fill="#ffedd5"
                />
                <path
                    d="M4 22C4 17.5817 7.58172 14 12 14H68C72.4183 14 76 17.5817 76 22V52C76 56.4183 72.4183 60 68 60H12C7.58172 60 4 56.4183 4 52V22Z"
                    fill="#fed7aa"
                />
            </svg>
        </div>
    );
});
FolderCardIcon.displayName = "FolderCardIcon";

const SidebarFolderIcon = React.memo(() => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path
            d="M3 7C3 5.34315 4.34315 4 6 4H9.58579C10.3814 4 11.1444 4.31607 11.7071 4.87868L12.7071 5.87868C13.2698 6.44129 14.0328 6.75736 14.8284 6.75736H18C19.6569 6.75736 21 8.10021 21 9.75736V17C21 18.6569 19.6569 20 18 20H6C4.34315 20 3 18.6569 3 17V7Z"
            fill="#fed7aa"
        />
        <path
            d="M2 9.5C2 8.11929 3.11929 7 4.5 7H19.5C20.8807 7 22 8.11929 22 9.5V17C22 18.6569 20.6569 20 19 20H5C3.34315 20 2 18.6569 2 17V9.5Z"
            fill="#fb923c"
        />
    </svg>
));
SidebarFolderIcon.displayName = "SidebarFolderIcon";

const DEFAULT_INFO = [
    { label: "Type", value: "Folder" },
    { label: "Created By", value: "Admin" },
    { label: "Modified", value: "Sep 17, 2020 4:25" },
    { label: "Created", value: "Sep 10, 2020 2:25" },
];

const findItemById = (items = [], targetId) => {
    for (const item of items) {
        if (item.id === targetId) return item;
        if (item.children?.length) {
            const found = findItemById(item.children, targetId);
            if (found) return found;
        }
    }
    return null;
};

const getOpenFoldersMap = (list = []) =>
    list.reduce((acc, item) => {
        if (item.isOpen) acc[item.id] = true;
        return acc;
    }, {});

const getInitialSidebarSelection = (list = [], preferredId) => {
    if (preferredId && findItemById(list, preferredId)) return preferredId;
    const firstOpen = list.find((item) => item.isOpen) || list[0];
    return firstOpen?.children?.[0]?.id || firstOpen?.id || "";
};

const SidebarFolderItem = React.memo(
    ({ item, selectedId, isOpen, onSelect, onToggle }) => {
        const hasChildren = Boolean(item.children?.length);

        return (
            <div>
                <div
                    onClick={() => {
                        onSelect(item);
                        if (hasChildren) onToggle(item.id);
                    }}
                    className={`flex items-center justify-between p-8 rounded-5 cursor-pointer ${selectedId === item.id
                        ? "bg-forth text-primary font-600"
                        : "text-gray font-500"
                        }`}
                    style={{ transition: "background-color 0.15s ease" }}
                >
                    <div className="flex items-center gap-8">
                        <SidebarFolderIcon />
                        <span className="small-text">{item.name}</span>
                    </div>

                    <span className={`text-gray flex items-center ${hasChildren ? "" : "opacity-40"}`}>
                        <Icon
                            name={hasChildren && isOpen ? "ChevronDown" : "ChevronRight"}
                            width="12"
                            height="12"
                            stroke="currentColor"
                        />
                    </span>
                </div>

                {hasChildren && isOpen && (
                    <div
                        className="flex flex-column gap-4 my-4"
                        style={{
                            marginLeft: "18px",
                            paddingLeft: "14px",
                            borderLeft: "1px dashed var(--tertiary)",
                        }}
                    >
                        {item.children.map((sub) => (
                            <div
                                key={sub.id}
                                onClick={() => onSelect(sub)}
                                className={`flex items-center gap-6 p-6 rounded-5 cursor-pointer ${selectedId === sub.id
                                    ? "bg-forth text-primary font-600"
                                    : "text-gray"
                                    }`}
                            >
                                <SidebarFolderIcon />
                                <span className="mini-text">{sub.name}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    }
);
SidebarFolderItem.displayName = "SidebarFolderItem";

const FolderCard = React.memo(({ folder, isSelected, onClick }) => (
    <div
        onClick={() => onClick(folder)}
        className={`flex flex-column items-center justify-center p-10 rounded-5 cursor-pointer ${isSelected ? "bg-forth" : "bg-transparent"
            }`}
    >
        <FolderCardIcon size={76} />
        <p className="small-text font-500 text-dark mt-5 text-center line-clamp1">
            {folder.name}
        </p>
    </div>
));
FolderCard.displayName = "FolderCard";

const FolderLayout = ({
    sidebarTitle = "Configuration",
    sidebarItems = [],
    items = [],
    defaultSelectedSidebarId,
    defaultSelectedItemId,
    selectedItemId,
    onItemClick,
    onSidebarSelect,
    onDetailClick,
    onAddClick,
    addTitle = "Add File or Folder",
    searchPlaceholder = "Search...",
    columns = 5,
    defaultInfo = DEFAULT_INFO,
    settingsList = [],
    settings: controlledSettings,
    onSettingChange,
}) => {
    const [internalItemId, setInternalItemId] = useState(
        () => defaultSelectedItemId || items[0]?.id || ""
    );
    const initialProject = useMemo(
        () => items.find((item) => item.id === (selectedItemId ?? internalItemId)) || items[0] || null,
        [items, selectedItemId, internalItemId]
    );
    const initialSidebarList = initialProject?.sidebarItems?.length ? initialProject.sidebarItems : sidebarItems;

    const [selectedSidebarId, setSelectedSidebarId] = useState(
        () => getInitialSidebarSelection(initialSidebarList, defaultSelectedSidebarId)
    );
    const [searchQuery, setSearchQuery] = useState("");
    const [openFolders, setOpenFolders] = useState(() => getOpenFoldersMap(initialSidebarList));
    const [internalSettings, setInternalSettings] = useState(() =>
        settingsList.reduce((acc, item, idx) => {
            acc[item.key] = item.defaultValue ?? idx === 0;
            return acc;
        }, {})
    );

    const activeItemId = selectedItemId ?? internalItemId;
    const activeProject = useMemo(
        () => items.find((item) => item.id === activeItemId) || items[0] || null,
        [items, activeItemId]
    );
    const effectiveSidebarItems = useMemo(
        () => (activeProject?.sidebarItems?.length ? activeProject.sidebarItems : sidebarItems),
        [activeProject, sidebarItems]
    );
    const settingsValues = controlledSettings ?? internalSettings;

    const activeSidebarItem = useMemo(
        () =>
            findItemById(effectiveSidebarItems, selectedSidebarId) ||
            effectiveSidebarItems[0] || { id: "default", name: activeProject?.name || "Folder" },
        [effectiveSidebarItems, selectedSidebarId, activeProject]
    );

    const isChildItem = !activeSidebarItem?.children?.length;
    const canOpenDetail = Boolean(onDetailClick);
    const activeInfo = activeSidebarItem?.info || defaultInfo;

    const filteredItems = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return items;
        return items.filter(
            (item) =>
                item.name?.toLowerCase().includes(q) ||
                item.category?.toLowerCase().includes(q)
        );
    }, [items, searchQuery]);

    const handleSidebarSelect = useCallback(
        (item) => {
            setSelectedSidebarId(item.id);
            onSidebarSelect?.(item);
        },
        [onSidebarSelect]
    );

    const handleToggleFolder = useCallback((folderId) => {
        setOpenFolders((prev) => ({ ...prev, [folderId]: !prev[folderId] }));
    }, []);

    const handleCardClick = useCallback(
        (item) => {
            setInternalItemId(item.id);
            const nextSidebar = item.sidebarItems?.length ? item.sidebarItems : sidebarItems;
            setSelectedSidebarId(getInitialSidebarSelection(nextSidebar));
            setOpenFolders(getOpenFoldersMap(nextSidebar));
            onItemClick?.(item);
        },
        [sidebarItems, onItemClick]
    );

    const handleSearchChange = useCallback((val) => {
        setSearchQuery(typeof val === "string" ? val : val?.target?.value || "");
    }, []);

    const handleToggleSetting = useCallback(
        (key, val) => {
            if (onSettingChange) {
                onSettingChange(key, val);
            } else {
                setInternalSettings((prev) => ({ ...prev, [key]: val }));
            }
        },
        [onSettingChange]
    );

    return (
        <Container
            version="v0"
            className="w-full bg-white flex overflow-hidden h-full"
            style={{ height: "calc(100vh - 60px)" }}
        >
            <aside className="w-20 overflow-auto bg-forth h-full">
                <div className="sticky top-0 left-0 p-9 flex items-center justify-between bg-white">
                    <h5 className="headmini-text font-500 text-dark line-clamp1">
                        {activeProject?.name || sidebarTitle}
                    </h5>
                    <Button
                        version="icon"
                        bg="white"
                        color="gray"
                        icon="Display"
                        iconWidth="13"
                        iconHeight="13"
                        title={addTitle}
                        onClick={onAddClick}
                    />
                </div>
                <div className="grid-cols-1 gap-2 px-10 mt-5">
                    {effectiveSidebarItems.map((item) => (
                        <SidebarFolderItem
                            key={item.id}
                            item={item}
                            selectedId={activeSidebarItem.id}
                            isOpen={Boolean(openFolders[item.id])}
                            onSelect={handleSidebarSelect}
                            onToggle={handleToggleFolder}
                        />
                    ))}
                </div>
            </aside>

            <div className="w-60 overflow-auto h-full p-14">
                <Fields
                    type="input"
                    icon="Search"
                    iconPosition="left"
                    placeholder={searchPlaceholder}
                    value={searchQuery}
                    onChange={handleSearchChange}
                />

                <div className={`grid-cols-${columns} gap-12 mt-10`}>
                    {filteredItems.map((item) => (
                        <FolderCard
                            key={item.id}
                            folder={item}
                            isSelected={item.id === activeItemId}
                            onClick={handleCardClick}
                        />
                    ))}
                </div>
            </div>

            <aside className="w-20 overflow-auto h-full bordl">
                <div className="p-12">
                    <div
                        className={`flex flex-column items-center py-12 ${canOpenDetail ? "cursor-pointer" : ""
                            }`}
                        onClick={() => canOpenDetail && onDetailClick(activeSidebarItem)}
                        title={
                            canOpenDetail
                                ? `Open ${activeSidebarItem.name} in Structure`
                                : activeSidebarItem.name
                        }
                    >
                        <FolderCardIcon size={162} />
                        <h4 className="mid-text font-500 text-dark mt-6 uppercase">
                            {activeSidebarItem.name}
                        </h4>
                    </div>

                    <div className="py-12">
                        <p className="para-text font-600 text-dark uppercase bg-forth p-10">
                            Info
                        </p>
                        <div className="grid-cols-1 gap-12 mt-8 p-8">
                            {activeInfo.map((infoItem, index) => (
                                <div key={index} className="flex justify-between">
                                    <p className="text-gray mini-text">{infoItem.label}</p>
                                    <p className="font-500 text-dark mini-text">{infoItem.value}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {isChildItem && settingsList.length > 0 && (
                        <div className="py-12">
                            <p className="para-text font-600 text-dark uppercase bg-forth p-10">
                                Settings
                            </p>
                            <div className="grid-cols-1 gap-12 mt-8 p-8">
                                {settingsList.map((setting) => (
                                    <div
                                        key={setting.key}
                                        className="flex items-center justify-between w-full"
                                    >
                                        <p className="text-dark small-text font-500 w-80">
                                            {setting.label}
                                        </p>
                                        <div className="w-20">
                                            <Fields
                                                type="switch"
                                                value={Boolean(settingsValues[setting.key])}
                                                onChange={(val) =>
                                                    handleToggleSetting(setting.key, val)
                                                }
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </aside>
        </Container>
    );
};

export default React.memo(FolderLayout);
