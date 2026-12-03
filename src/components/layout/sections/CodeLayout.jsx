import React, { useState, useMemo, useCallback } from "react";
import Container from "../../common/Container";
import Icon from "../../common/Icon";
import Button from "../../common/Button";
import Modal from "../../common/Modal";
import Tab from "../../common/Tab";
import FormBuilder from "../../forms/FormBuilder";
import { showToast } from "../../common/Toast";

const LANG_MAP = {
    jsx: "jsx",
    tsx: "jsx",
    js: "js",
    ts: "js",
    json: "json",
    css: "css",
    scss: "css",
    html: "html",
    md: "markdown",
};

const getFileLanguage = (fileName = "") =>
    LANG_MAP[fileName.split(".").pop().toLowerCase()] || "jsx";

const removeNodeFromTree = (items, target) =>
    items
        .filter((item) => item.id !== target && item.name !== target)
        .map((item) =>
            item.children ? { ...item, children: removeNodeFromTree(item.children, target) } : item
        );

const insertNodeAt = (list, newItem) => {
    if (newItem.type !== "folder") return [...list, newItem];
    const lastFolderIdx = list.reduce((last, cur, idx) => (cur.type === "folder" ? idx : last), -1);
    const next = [...list];
    next.splice(lastFolderIdx + 1, 0, newItem);
    return next;
};

const insertNodeInTree = (items, folderId, newItem) => {
    if (folderId === "root") return insertNodeAt(items, newItem);
    return items.map((item) => {
        if (item.id === folderId && item.type === "folder") {
            return { ...item, children: insertNodeAt(item.children || [], newItem) };
        }
        return item.children
            ? { ...item, children: insertNodeInTree(item.children, folderId, newItem) }
            : item;
    });
};

const updateFileCodeInTree = (items, fileName, code) =>
    items.map((item) => {
        if (item.name === fileName || item.id === fileName) return { ...item, code };
        return item.children
            ? { ...item, children: updateFileCodeInTree(item.children, fileName, code) }
            : item;
    });

const FolderIcon = React.memo(({ isOpen }) => (
    <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke={isOpen ? "#2563eb" : "#3b82f6"}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
));
FolderIcon.displayName = "FolderIcon";

const CodeEditor = React.memo(({
    value = "",
    onChange,
    placeholder = "",
    padding = 14,
    style = {},
    "data-color-mode": colorMode = "light",
}) => {
    const isDark = colorMode === "dark";
    return (
        <textarea
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            spellCheck={false}
            className="w-full border-0"
            style={{
                padding: `${padding}px`,
                fontFamily:
                    'ui-monospace, SFMono-Regular, "SF Mono", Consolas, "Liberation Mono", Menlo, monospace',
                fontSize: "13px",
                lineHeight: "1.6",
                color: isDark ? "#e6edf3" : "var(--dark)",
                backgroundColor: isDark ? "#0d1117" : "var(--white)",
                outline: "none",
                resize: "none",
                boxSizing: "border-box",
                ...style,
            }}
        />
    );
});
CodeEditor.displayName = "CodeEditor";

const TabItem = React.memo(({ tab, isActive, onSelect, onClose }) => {
    const [hovered, setHovered] = useState(false);

    return (
        <div
            onClick={() => onSelect(tab)}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            className="flex items-center gap-8 bordr p-10 cursor-pointer"
            style={{
                backgroundColor: isActive ? "var(--white)" : hovered ? "var(--tertiary)" : "transparent",
                color: isActive ? "var(--primary)" : "var(--gray)",
                borderTop: isActive ? "1px solid var(--primary)" : "1px solid transparent",
            }}
        >
            <Icon name="File" width="14" height="14" stroke={isActive ? "var(--primary)" : "var(--gray)"} />
            <p className="mini-text font-500">{tab}</p>
            <Icon
                onClick={(e) => {
                    e.stopPropagation();
                    onClose(tab);
                }}
                name="Close"
                width="14"
                height="14"
                stroke="currentColor"
            />
        </div>
    );
});
TabItem.displayName = "TabItem";

const TreeItem = React.memo(({
    item,
    level = 0,
    activeFile,
    onSelectFile,
    openFolders,
    onToggleFolder,
    onDeleteFile,
}) => {
    const [isHovered, setIsHovered] = useState(false);
    const isFolder = item.type === "folder";
    const isOpen = Boolean(openFolders[item.id]);
    const isActive = activeFile === item.name;

    if (isFolder) {
        return (
            <div>
                <div
                    onClick={() => onToggleFolder(item.id)}
                    onMouseEnter={() => setIsHovered(true)}
                    onMouseLeave={() => setIsHovered(false)}
                    className="flex items-center justify-between gap-6 py-6 pr-10 cursor-pointer"
                    style={{
                        paddingLeft: `${8 + level * 8}px`,
                        backgroundColor: isHovered ? "var(--tertiary)" : "transparent",
                    }}
                >
                    <div className="flex items-center gap-6">
                        <Icon
                            name={isOpen ? "ChevronDown" : "ChevronRight"}
                            width="12"
                            height="12"
                            stroke="var(--gray)"
                        />
                        <FolderIcon isOpen={isOpen} />
                        <p className="mini-text text-dark font-400">{item.name}</p>
                    </div>
                    {isHovered && item.id !== "src" && (
                        <Icon
                            onClick={(e) => {
                                e.stopPropagation();
                                onDeleteFile(item.id || item.name);
                            }}
                            name="Close"
                            width="12"
                            height="12"
                            stroke="var(--gray)"
                        />
                    )}
                </div>
                {isOpen &&
                    item.children?.map((child) => (
                        <TreeItem
                            key={child.id}
                            item={child}
                            level={level + 1}
                            activeFile={activeFile}
                            onSelectFile={onSelectFile}
                            openFolders={openFolders}
                            onToggleFolder={onToggleFolder}
                            onDeleteFile={onDeleteFile}
                        />
                    ))}
            </div>
        );
    }

    return (
        <div
            onClick={() => onSelectFile(item.name)}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className="flex items-center justify-between cursor-pointer"
            style={{
                padding: "6px 14px",
                paddingLeft: `${18 + level * 14}px`,
                fontSize: "13px",
                backgroundColor: isActive ? "#eff6ff" : isHovered ? "#f1f5f9" : "transparent",
                color: isActive ? "#2563eb" : "#334155",
                borderLeft: isActive ? "2px solid #2563eb" : "2px solid transparent",
                fontWeight: isActive ? 600 : 400,
                userSelect: "none",
                transition: "all 0.15s ease",
            }}
        >
            <div className="flex items-center gap-8">
                <Icon name="File" width="14" height="14" stroke={isActive ? "#2563eb" : "#64748b"} />
                <span>{item.name}</span>
            </div>
            {isHovered && (
                <span
                    onClick={(e) => {
                        e.stopPropagation();
                        onDeleteFile(item.id || item.name);
                    }}
                    title={`Delete ${item.name}`}
                    className="flex items-center justify-center"
                    style={{ width: "16px", height: "16px", color: "#94a3b8" }}
                >
                    <Icon name="Close" width="10" height="10" stroke="currentColor" />
                </span>
            )}
        </div>
    );
});
TreeItem.displayName = "TreeItem";

const BUTTON_STATES = [
    { label: "DEFAULT", text: "Button.jsx", style: { backgroundColor: "#2563eb", color: "#fff", border: "none" } },
    { label: "FOCUSED", text: "Button.jsx", style: { backgroundColor: "#2563eb", color: "#fff", border: "2px solid #38bdf8", boxShadow: "0 0 0 3px rgba(56,189,248,0.35)" } },
    { label: "SECONDARY", text: "Cancel", style: { backgroundColor: "transparent", color: "#2563eb", border: "1.5px solid #2563eb" } },
    { label: "DISABLED", text: "Locked button", disabled: true, style: { backgroundColor: "#f1f5f9", color: "#94a3b8", border: "1px solid #e2e8f0", cursor: "not-allowed" } },
];

const INPUT_STATES = [
    { label: "DEFAULT", placeholder: "you@example.com", border: "1px solid #cbd5e1" },
    { label: "FOCUSED", defaultValue: "ada@lovelace.dev", border: "2px solid #3b82f6", boxShadow: "0 0 0 3px rgba(59,130,246,0.2)" },
    { label: "ERROR", defaultValue: "ada@", border: "1.5px solid #ef4444", hint: "Enter a valid email address." },
    { label: "DISABLED", defaultValue: "Locked field", border: "1px solid #e2e8f0", disabled: true, bg: "#f1f5f9", color: "#94a3b8" },
];

const PreviewLabel = ({ children }) => (
    <div style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.06em", color: "#64748b", textTransform: "uppercase", marginBottom: "8px" }}>
        {children}
    </div>
);

const ComponentPreview = React.memo(({ activeFile }) => {
    if (activeFile === "Button.jsx") {
        return (
            <div className="flex flex-column gap-12">
                {BUTTON_STATES.map((btn) => (
                    <div key={btn.label}>
                        <PreviewLabel>{btn.label}</PreviewLabel>
                        <button
                            disabled={btn.disabled}
                            style={{ padding: "10px 22px", borderRadius: "8px", fontWeight: 600, fontSize: "14px", cursor: "pointer", ...btn.style }}
                        >
                            {btn.text}
                        </button>
                    </div>
                ))}
            </div>
        );
    }

    if (activeFile === "Card.jsx") {
        return (
            <div className="flex flex-column gap-12">
                <PreviewLabel>CARD COMPONENT PREVIEW</PreviewLabel>
                <div className="bg-white p-20 rounded-10" style={{ border: "1px solid #e2e8f0", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.04)" }}>
                    <h4 className="mid-text font-600 text-dark mb-6">Feature Overview</h4>
                    <p className="small-text text-gray mb-12">
                        This modular card component dynamically adapts to slot headers, interactive controls, and nested badges.
                    </p>
                    <div className="flex justify-end">
                        <Button version="v0" bg="secondary" color="white" text="Explore More" />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-column gap-12">
            {INPUT_STATES.map((field) => (
                <div key={field.label}>
                    <PreviewLabel>{field.label}</PreviewLabel>
                    <label className="block small-text font-600 text-dark mb-6">Email address</label>
                    <input
                        type="text"
                        placeholder={field.placeholder}
                        defaultValue={field.defaultValue}
                        disabled={field.disabled}
                        className="w-full px-14"
                        style={{
                            height: "42px",
                            borderRadius: "8px",
                            border: field.border,
                            boxShadow: field.boxShadow,
                            backgroundColor: field.bg || "#ffffff",
                            color: field.color || "#334155",
                            cursor: field.disabled ? "not-allowed" : "text",
                            boxSizing: "border-box",
                            outline: "none",
                        }}
                    />
                    {field.hint && (
                        <span className="block mt-6 mini-text text-danger font-500">{field.hint}</span>
                    )}
                </div>
            ))}
        </div>
    );
});
ComponentPreview.displayName = "ComponentPreview";

const CodeLayout = ({ initialFiles = [], project, title, onBack, renderPreview }) => {
    const [filesData, setFilesData] = useState(initialFiles);
    const [activeFile, setActiveFile] = useState("");
    const [openTabs, setOpenTabs] = useState([]);
    const [showCodeEditor, setShowCodeEditor] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [itemType, setItemType] = useState("file");
    const [locationMode, setLocationMode] = useState("target");
    const [parentFolderId, setParentFolderId] = useState("components");
    const [newFileName, setNewFileName] = useState("");
    const [fileInitialCode, setFileInitialCode] = useState("");

    const [openFolders, setOpenFolders] = useState(() => {
        const state = {};
        const init = (items) =>
            items.forEach((item) => {
                if (item.type === "folder") {
                    state[item.id] = Boolean(item.defaultOpen);
                    if (item.children) init(item.children);
                }
            });
        init(initialFiles);
        return state;
    });

    const { fileMap, folderOptions } = useMemo(() => {
        const files = {};
        const folders = [];
        const walk = (items, prefix = "") => {
            items.forEach((item) => {
                if (item.type === "file") {
                    files[item.name] = item;
                    files[item.id] = item;
                } else if (item.type === "folder") {
                    const path = prefix ? `${prefix} / ${item.name}` : item.name;
                    folders.push({ label: path, value: item.id });
                    if (item.children) walk(item.children, path);
                }
            });
        };
        walk(filesData);
        return { fileMap: files, folderOptions: folders };
    }, [filesData]);

    const activeParentFolder = useMemo(
        () =>
            folderOptions.some((opt) => opt.value === parentFolderId)
                ? parentFolderId
                : folderOptions[0]?.value || "components",
        [folderOptions, parentFolderId]
    );

    const currentFile = useMemo(
        () => fileMap[activeFile] || (openTabs.length > 0 ? fileMap[openTabs[0]] : null) || {},
        [fileMap, activeFile, openTabs]
    );

    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setNewFileName("");
        setFileInitialCode("");
    }, []);

    const handleToggleFolder = useCallback((folderId) => {
        setOpenFolders((prev) => ({ ...prev, [folderId]: !prev[folderId] }));
    }, []);

    const handleSelectFile = useCallback((fileName) => {
        setActiveFile(fileName);
        setOpenTabs((prev) => (prev.includes(fileName) ? prev : [...prev, fileName]));
    }, []);

    const handleCloseTab = useCallback(
        (fileName) => {
            const nextTabs = openTabs.filter((t) => t !== fileName);
            setOpenTabs(nextTabs);
            if (activeFile === fileName) {
                setActiveFile(nextTabs[0] || "");
            }
        },
        [activeFile, openTabs]
    );

    const handleDeleteFile = useCallback(
        (target) => {
            setFilesData((prev) => removeNodeFromTree(prev, target));
            handleCloseTab(target);
            showToast(`Removed "${target}"`, "info");
        },
        [handleCloseTab]
    );

    const handleCodeChange = useCallback((fileName, newCode) => {
        if (fileName) {
            setFilesData((prev) => updateFileCodeInTree(prev, fileName, newCode));
        }
    }, []);

    const modalFields = useMemo(() => {
        const fields = [];
        if (locationMode === "target") {
            fields.push({
                name: "targetFolder",
                label: "Target Folder",
                type: "select",
                options: folderOptions,
                value: activeParentFolder,
                onChange: (val) => val && setParentFolderId(val),
                validation: { required: true },
            });
        }

        fields.push({
            name: "name",
            label: itemType === "file" ? "File Name" : "Folder Name",
            type: "input",
            placeholder:
                itemType === "file"
                    ? locationMode === "root"
                        ? "e.g. README.md, tsconfig.json, .env"
                        : "e.g. Dropdown.jsx, styles.css, api.js"
                    : locationMode === "root"
                        ? "e.g. newfolder, public, assets"
                        : "e.g. services, context, helpers",
            onChange: (val) => setNewFileName(typeof val === "string" ? val : val?.target?.value || ""),
            validation: { required: true },
        });
        return fields;
    }, [itemType, locationMode, folderOptions, activeParentFolder]);

    const handleFormSubmit = useCallback(
        (formData) => {
            const trimmedName = (formData.name || newFileName || "").trim();
            if (!trimmedName) {
                showToast("Please enter a name", "warning");
                return;
            }

            const isRoot = locationMode === "root";
            const folderId = isRoot ? "root" : formData.targetFolder || activeParentFolder || "components";
            const folderPathLabel = folderOptions.find((o) => o.value === folderId)?.label || folderId;

            const newItem =
                itemType === "folder"
                    ? {
                        id: trimmedName.toLowerCase().replace(/[^a-z0-9]/g, "-"),
                        name: trimmedName,
                        type: "folder",
                        defaultOpen: true,
                        children: [],
                    }
                    : {
                        id: trimmedName,
                        name: trimmedName,
                        type: "file",
                        path: isRoot ? trimmedName : `${folderPathLabel} / ${trimmedName}`,
                        code:
                            fileInitialCode ||
                            `// ${trimmedName}\nexport default function ${trimmedName.replace(/\.[^/.]+$/, "")}() {\n  return <div>${trimmedName}</div>;\n}`,
                    };

            setFilesData((prev) => insertNodeInTree(prev, folderId, newItem));
            setOpenFolders((prev) => ({
                ...prev,
                ...(folderId !== "root" ? { [folderId]: true } : {}),
                ...(newItem.type === "folder" ? { [newItem.id]: true } : {}),
            }));

            if (itemType === "file") {
                setOpenTabs((prev) => (prev.includes(trimmedName) ? prev : [...prev, trimmedName]));
                setActiveFile(trimmedName);
            }

            showToast(
                `Created ${itemType} "${trimmedName}" ${isRoot ? "at root level" : `in "${folderPathLabel}"`}!`,
                "success"
            );
            handleCloseModal();
        },
        [itemType, locationMode, activeParentFolder, folderOptions, newFileName, fileInitialCode, handleCloseModal]
    );

    const headerTitle = title ?? project?.name;

    return (
        <>
            <Container
                version="v0"
                className="w-full bg-white flex overflow-hidden h-full"
                style={{ height: "calc(100vh - 60px)" }}
            >
                <aside className="w-20 bg-forth overflow-auto bordr h-full">
                    <div className="sticky top-0 left-0 bg-white flex items-center justify-between p-8">
                        <div className="flex items-center gap-6">
                            {onBack && (
                                <Button
                                    version="none"
                                    bg="transparent"
                                    color="gray"
                                    icon="ChevronLeft"
                                    iconWidth="18"
                                    iconHeight="18"
                                    onClick={onBack}
                                    title="Back to Folders"
                                    className="w-max p-1"
                                />
                            )}
                            <p className="para-text text-dark font-500 capitalize">
                                {headerTitle}
                            </p>
                        </div>
                        <div className="flex items-center gap-5">
                            <Button
                                version="icon"
                                bg="forth"
                                color="gray"
                                icon="Plus"
                                iconWidth="11"
                                iconHeight="11"
                                onClick={() => setIsModalOpen(true)}
                                title="Add File or Folder"
                            />
                            <Button
                                version="icon"
                                bg={showCodeEditor ? "secondary" : "gray"}
                                color="white"
                                icon={showCodeEditor ? "Code" : "Layers"}
                                iconWidth="11"
                                iconHeight="11"
                                onClick={() => setShowCodeEditor((prev) => !prev)}
                            />
                        </div>
                    </div>

                    {filesData.map((item) => (
                        <TreeItem
                            key={item.id}
                            item={item}
                            activeFile={activeFile}
                            onSelectFile={handleSelectFile}
                            openFolders={openFolders}
                            onToggleFolder={handleToggleFolder}
                            onDeleteFile={handleDeleteFile}
                        />
                    ))}
                </aside>

                <div className="w-80">
                    {showCodeEditor ? (
                        <div className="h-full overflow-hidden">
                            <div className="bg-forth flex items-center overflow-auto bordb" style={{ flexShrink: 0 }}>
                                {openTabs.map((tab) => (
                                    <TabItem
                                        key={tab}
                                        tab={tab}
                                        isActive={activeFile === tab}
                                        onSelect={setActiveFile}
                                        onClose={handleCloseTab}
                                    />
                                ))}
                            </div>

                            {currentFile.path && (
                                <div className="flex items-center gap-6 py-7 px-15 bordb" style={{ flexShrink: 0 }}>
                                    <p className="mini-text text-gray font-500">{currentFile.path}</p>
                                </div>
                            )}

                            <div
                                className="overflow-auto bg-white"
                                style={{ height: currentFile.path ? "calc(100% - 76px)" : "calc(100% - 41px)" }}
                            >
                                {openTabs.length > 0 && currentFile.name ? (
                                    <CodeEditor
                                        value={currentFile.code || ""}
                                        placeholder="Please enter code..."
                                        onChange={(ev) => handleCodeChange(currentFile.name, ev.target.value)}
                                        padding={14}
                                        data-color-mode="light"
                                        style={{ minHeight: "100%", width: "100%", background: "#fff" }}
                                    />
                                ) : (
                                    <div className="flex items-center justify-center text-center h-full">
                                        <div className="p-20">
                                            <h5 className="text-gray font-500 uppercase title-text">No active file open.</h5>
                                            <p className="small-text text-gray font-400 mt-4">
                                                Select a file from the Explorer or click &quot;+ New File / Folder&quot; to create one.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="overflow-auto h-full p-10">
                            {renderPreview ? renderPreview(activeFile) : <ComponentPreview activeFile={activeFile} />}
                        </div>
                    )}
                </div>
            </Container>

            <Modal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                title={`Add ${locationMode === "root" ? "Root " : ""}${
                    itemType === "file" ? "File" : locationMode === "root" ? "Folder" : "Subfolder"
                }${locationMode === "target" ? " in Target Folder" : ""}`}
                size="md"
                placement="right"
                type="sidebar"
                footer={null}
            >
                <Tab
                    tabs={[
                        { name: "File", value: "file", icon: "File" },
                        { name: "Folder", value: "folder", icon: "Layers" },
                    ]}
                    activeTab={itemType}
                    onChange={setItemType}
                    version="v1"
                />

                <div className="p-12 bg-forth mt-10">
                    <Tab
                        tabs={[
                            { name: "Folder", value: "target", icon: "File" },
                            { name: "Root", value: "root", icon: "File" },
                        ]}
                        activeTab={locationMode}
                        onChange={setLocationMode}
                        version="v3"
                    />

                    <div className="mt-10">
                        <FormBuilder
                            key={`${itemType}-${locationMode}`}
                            fields={modalFields}
                            onSubmit={handleFormSubmit}
                            submitText={`Create ${locationMode === "root" ? "Root " : ""}${
                                itemType === "file" ? "File" : "Folder"
                            }`}
                            buttonVersion="v2"
                            buttonBg="primary"
                            col="1"
                        >
                            {itemType === "file" && (
                                <div className="mt-12">
                                    <div className="flex items-center justify-between mb-8">
                                        <label className="small-text font-600 text-dark">Initial Code</label>
                                        <span
                                            className="mini-text text-gray font-500 uppercase px-8 py-2 rounded-5"
                                            style={{ backgroundColor: "var(--tertiary, #f1f5f9)" }}
                                        >
                                            {getFileLanguage(newFileName || "Component.jsx")}
                                        </span>
                                    </div>
                                    <div
                                        className="rounded-5 overflow-hidden"
                                        style={{ border: "1px solid #30363d", backgroundColor: "#0d1117" }}
                                    >
                                        <CodeEditor
                                            value={fileInitialCode}
                                            placeholder="// Enter initial code or component definition..."
                                            onChange={(ev) => setFileInitialCode(ev.target.value)}
                                            padding={14}
                                            data-color-mode="dark"
                                            style={{ minHeight: "180px", maxHeight: "260px", overflow: "auto" }}
                                        />
                                    </div>
                                </div>
                            )}
                        </FormBuilder>
                    </div>
                </div>
            </Modal>
        </>
    );
};

export default React.memo(CodeLayout);
