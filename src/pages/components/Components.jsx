import React from "react";
import Container from "../../components/common/Container";
import Button from "../../components/common/Button";
import Tab from "../../components/common/Tab";
import Icon from "../../components/common/Icon";
import Modal, { CrudModal, DeleteModal } from "../../components/common/Modal";
import Pagination from "../../components/common/Pagination";
import Steps from "../../components/common/Steps";
import Image, { ImageDiv } from "../../components/common/Image";
import Dropdown from "../../components/common/Dropdown";
import Badge, { BadgeList } from "../../components/common/Badge";
import Skeleton from "../../components/common/Skeleton";
import Table from "../../components/common/Table";
import Fields from "../../components/forms/Fields";
import { ICON_NAMES, copyToClipboard, showToast } from "../../utils";

const TOAST_PRESETS = ["add", "edit", "trash", "view", "info"];

const IconsSection = React.memo(() => {
    const handleIconClick = React.useCallback(async (iconName) => {
        await copyToClipboard(iconName);
        showToast({ title: "Copied", message: `${iconName} copied to clipboard.`, type: "info" });
    }, []);

    return (
        <div className="grid-cols-10 mt-10 gap-12">
            {ICON_NAMES.map((iconName) => (
                <div
                    key={iconName}
                    title={iconName}
                    onClick={() => handleIconClick(iconName)}
                    className="py-20 center-div flex-column gap-8 w-full bg-tertiary rounded-5 cursor-pointer"
                >
                    <Icon name={iconName} width="24" height="24" strokeWidth="2" color="gray" />
                    <p className="mini-text text-gray text-center mt-4 line-clamp1 px-4">{iconName}</p>
                </div>
            ))}
        </div>
    );
});
IconsSection.displayName = "IconsSection";

const ToastSection = React.memo(() => {
    const handleTrigger = React.useCallback((action) => {
        showToast({ action });
    }, []);

    const handleHelpClick = React.useCallback(() => {
        showToast({
            title: "Help",
            message: "Click any toast preset to trigger a notification.",
            type: "info",
        });
    }, []);

    return (
        <div className="flex flex-wrap items-center gap-8">
            {TOAST_PRESETS.map((action) => (
                <Button
                    key={action}
                    text={action}
                    version="v2"
                    bg="primary"
                    className="capitalize"
                    onClick={() => handleTrigger(action)}
                />
            ))}
            <Button
                version="icon"
                icon="Help"
                iconWidth="14"
                iconHeight="14"
                iconStrokeWidth="2"
                bg="white"
                color="gray"
                border="tertiary"
                onClick={handleHelpClick}
                aria-label="Help"
            />
        </div>
    );
});
ToastSection.displayName = "ToastSection";

const BUTTON_VERSIONS = [
    { label: "v0 (Compact)", version: "v0", bg: "primary" },
    { label: "v1 (Default)", version: "v1", bg: "primary" },
    { label: "v2 (Mini)", version: "v2", bg: "primary" },
    { label: "v3 (Full Width)", version: "v3", bg: "primary" },
];

const BUTTON_COLORS = [
    { label: "Primary", bg: "primary", color: "white" },
    { label: "Secondary", bg: "secondary", color: "white" },
    { label: "Success", bg: "success", color: "white" },
    { label: "Warning", bg: "warning", color: "white" },
    { label: "Danger", bg: "danger", color: "white" },
    { label: "Info", bg: "info", color: "white" },
    { label: "Custom Hex", bg: "#6366f1", color: "white" },
];

const BUTTON_ICONS = [
    { label: "Icon Left", icon: "Plus", iconPosition: "left", bg: "primary" },
    { label: "Icon Right", icon: "ArrowRight", iconPosition: "right", bg: "secondary" },
    { label: "Outline Icon", icon: "Upload", variant: "outline", bg: "primary" },
    { label: "Loading", icon: "Loading", bg: "primary", disabled: true },
    { label: "Disabled", bg: "primary", disabled: true },
    { label: "Icon Only", version: "icon", icon: "Settings", bg: "forth", color: "dark", border: "tertiary" },
    { label: "Trash Icon", version: "icon", icon: "Trash", bg: "white", color: "danger", border: "danger" },
    { label: "Help Icon", version: "icon", icon: "Help", bg: "white", color: "gray", border: "tertiary" },
];

const ButtonSection = React.memo(() => {
    const handleBtnClick = React.useCallback((label) => {
        showToast({ title: "Button", message: `Clicked "${label}" button.`, type: "info" });
    }, []);

    return (
        <div className="flex flex-column gap-14 mt-10">
            <div>
                <p className="small-text font-600 text-dark mb-8">Filled &amp; Outline Colors</p>
                <div className="flex flex-wrap items-center gap-8">
                    {BUTTON_COLORS.map((btn) => (
                        <Button
                            key={`filled-${btn.label}`}
                            text={btn.label}
                            version="v2"
                            bg={btn.bg}
                            color={btn.color}
                            onClick={() => handleBtnClick(btn.label)}
                        />
                    ))}
                    {BUTTON_COLORS.map((btn) => (
                        <Button
                            key={`outline-${btn.label}`}
                            text={`${btn.label} Outline`}
                            version="v2"
                            variant="outline"
                            bg={btn.bg}
                            onClick={() => handleBtnClick(`${btn.label} Outline`)}
                        />
                    ))}
                </div>
            </div>

            <div>
                <p className="small-text font-600 text-dark mb-8">Icon &amp; State Variants</p>
                <div className="flex flex-wrap items-center gap-8">
                    {BUTTON_ICONS.map((btn) => (
                        <Button
                            key={btn.label}
                            text={btn.version === "icon" ? "" : btn.label}
                            version={btn.version || "v2"}
                            variant={btn.variant || "filled"}
                            icon={btn.icon}
                            iconPosition={btn.iconPosition}
                            bg={btn.bg}
                            color={btn.color}
                            border={btn.border}
                            disabled={btn.disabled}
                            aria-label={btn.label}
                            onClick={() => handleBtnClick(btn.label)}
                        />
                    ))}
                </div>
            </div>

            <div>
                <p className="small-text font-600 text-dark mb-8">Size Versions (v0 – v3)</p>
                <div className="flex flex-wrap items-center gap-8">
                    {BUTTON_VERSIONS.map((btn) => (
                        <Button
                            key={btn.version}
                            text={btn.label}
                            version={btn.version}
                            bg={btn.bg}
                            onClick={() => handleBtnClick(btn.label)}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
});
ButtonSection.displayName = "ButtonSection";


const MODAL_VARIANTS = [
    { label: "Small (sm)", title: "Small Modal", size: "sm" },
    { label: "Medium (md)", title: "Medium Modal", size: "md" },
    { label: "Large (lg)", title: "Large Modal", size: "lg" },
    { label: "Extra Large (xl)", title: "Extra Large Modal", size: "xl" },
    { label: "Full (80%)", title: "Full Width Modal", size: "full" },
    { label: "Fullscreen", title: "Fullscreen Modal", size: "fullscreen" },
    { label: "Left Sidebar", title: "Left Drawer", type: "sidebar", placement: "left", size: "sm", bg: "secondary" },
    { label: "Right Sidebar", title: "Right Drawer", type: "sidebar", placement: "right", size: "md", bg: "secondary" },
    { label: "No Footer", title: "Header Only Modal", size: "sm", footer: null, bg: "info" },
    {
        label: "Custom Footer",
        title: "Custom Footer Modal",
        size: "sm",
        bg: "success",
        footer: <Button text="Save Changes" version="v2" bg="success" />,
    },
];

const CRUD_FIELDS = [
    { name: "name", label: "Name", type: "input", placeholder: "Enter item name", validation: { required: true } },
    { name: "role", label: "Role", type: "select", options: ["Admin", "Editor", "Viewer"], value: "Admin" },
];

const ModalSection = React.memo(() => {
    const [crudOpen, setCrudOpen] = React.useState(false);
    const [deleteOpen, setDeleteOpen] = React.useState(false);

    const openCrud = React.useCallback(() => setCrudOpen(true), []);
    const closeCrud = React.useCallback(() => setCrudOpen(false), []);
    const openDelete = React.useCallback(() => setDeleteOpen(true), []);
    const closeDelete = React.useCallback(() => setDeleteOpen(false), []);

    const handleCrudSubmit = React.useCallback((data) => {
        showToast({ title: "Saved", message: `${data.name} (${data.role}) saved.`, type: "success" });
        setCrudOpen(false);
    }, []);

    const handleConfirmDelete = React.useCallback(() => {
        showToast({ action: "trash" });
    }, []);

    return (
        <div className="flex flex-column gap-14 mt-10">
            <div className="flex flex-wrap items-center gap-8">
                {MODAL_VARIANTS.map((cfg) => (
                    <Modal
                        key={cfg.label}
                        title={cfg.title}
                        size={cfg.size}
                        type={cfg.type}
                        placement={cfg.placement}
                        footer={cfg.footer}
                        trigger={<Button text={cfg.label} version="v2" bg={cfg.bg || "primary"} />}
                    >
                        <p className="small-text text-gray">
                            Previewing <strong>{cfg.label}</strong> ({cfg.type || "modal"} / size: {cfg.size}).
                        </p>
                    </Modal>
                ))}

                <Button text="CrudModal" version="v2" bg="warning" onClick={openCrud} />
                <Button text="DeleteModal" version="v2" bg="danger" onClick={openDelete} />
            </div>

            <CrudModal
                isOpen={crudOpen}
                onClose={closeCrud}
                title="Create Item"
                fields={CRUD_FIELDS}
                onSubmit={handleCrudSubmit}
                col="1"
            />

            <DeleteModal
                isOpen={deleteOpen}
                onClose={closeDelete}
                onDelete={handleConfirmDelete}
            />
        </div>
    );
});
ModalSection.displayName = "ModalSection";

const DEMO_STEPS = ["Details", "Configure", "Review", "Publish"];
const BADGE_STATUSES = ["Approved", "Pending", "Rejected", "Processing", "Default"];
const BADGE_TAGS = ["React", "Vite", "SCSS", "Redux", "Router", "ESLint"];
const SAMPLE_IMAGE = "https://images.unsplash.com/photo-1518770660439-4636190af475?w=400";

const PaginationSection = React.memo(() => {
    const [page, setPage] = React.useState(1);
    const handlePageChange = React.useCallback((next) => setPage(next), []);

    return (
        <div className="flex flex-column gap-10 mt-10">
            <Pagination page={page} totalItems={120} itemsPerPage={10} onPageChange={handlePageChange} />
        </div>
    );
});
PaginationSection.displayName = "PaginationSection";

const StepsSection = React.memo(() => {
    const [step, setStep] = React.useState(2);
    const handleStepChange = React.useCallback((next) => setStep(next), []);
    const handlePrev = React.useCallback(() => setStep((s) => Math.max(1, s - 1)), []);
    const handleNext = React.useCallback(() => setStep((s) => Math.min(DEMO_STEPS.length, s + 1)), []);

    return (
        <div className="grid-cols-1 gap-12 mt-10">
            <div className="py-30">
                <Steps steps={DEMO_STEPS} currentStep={step} onChange={handleStepChange} showPercent />
            </div>
            <div className="py-30">
                <Steps version="v2" steps={DEMO_STEPS} currentStep={step} />
            </div>
            <div className="flex items-center gap-8">
                <Button text="Previous" version="v2" variant="outline" bg="primary" disabled={step <= 1} onClick={handlePrev} />
                <Button text="Next" version="v2" bg="primary" disabled={step >= DEMO_STEPS.length} onClick={handleNext} />
            </div>
        </div>
    );
});
StepsSection.displayName = "StepsSection";

const ImageSection = React.memo(() => (
    <div className="flex flex-wrap items-start gap-12 mt-10">
        <Image src={SAMPLE_IMAGE} alt="Sample preview" width={260} height={160} className="rounded-5" />
        <Image src="broken-image-path.png" alt="Fallback preview" width={260} height={160} className="rounded-5 border-tertiary" />
        <ImageDiv image={SAMPLE_IMAGE} overlay className="rounded-5" style={{ width: 260, height: 160 }}>
            <div className="center-div h-full">
                <p className="text-white font-600 para-text">ImageDiv Overlay</p>
            </div>
        </ImageDiv>
    </div>
));
ImageSection.displayName = "ImageSection";

const DropdownSection = React.memo(() => {
    const [open, setOpen] = React.useState(false);
    const [align, setAlign] = React.useState("left");

    const toggleOpen = React.useCallback(() => setOpen((prev) => !prev), []);
    const closeMenu = React.useCallback(() => setOpen(false), []);
    const toggleAlign = React.useCallback(() => setAlign((prev) => (prev === "left" ? "right" : "left")), []);

    const items = React.useMemo(() => [
        { label: "View Details", icon: "👁", badge: "⌘V", onClick: () => showToast({ action: "view" }) },
        { label: "Edit Item", icon: "✎", onClick: () => showToast({ action: "edit" }) },
        { label: "Disabled Item", disabled: true },
        { divider: true },
        { label: "Move to Trash", danger: true, onClick: () => showToast({ action: "trash" }) },
    ], []);

    return (
        <div className="flex items-center gap-12 mt-10" style={{ minHeight: 200, alignItems: "flex-start" }}>
            <div className="relative w-max">
                <Button
                    text={`Dropdown (${align})`}
                    version="v2"
                    bg="primary"
                    icon="ChevronDown"
                    iconPosition="right"
                    onClick={toggleOpen}
                />
                <Dropdown isOpen={open} onClose={closeMenu} align={align} items={items} />
            </div>
            <Button text="Toggle Align" version="v2" variant="outline" bg="secondary" onClick={toggleAlign} />
        </div>
    );
});
DropdownSection.displayName = "DropdownSection";

const BadgeSection = React.memo(() => (
    <div className="flex flex-column gap-14 mt-10">
        <div>
            <p className="small-text font-600 text-dark mb-8">Filled, Outline &amp; Status</p>
            <div className="flex flex-wrap items-center gap-8">
                {BADGE_STATUSES.map((status) => (
                    <Badge key={`filled-${status}`} text={status} />
                ))}
                {BADGE_STATUSES.map((status) => (
                    <Badge key={`outline-${status}`} text={status} variant="outline" />
                ))}
                {BADGE_STATUSES.map((status) => (
                    <Badge key={`status-${status}`} text={status} variant="status" />
                ))}
            </div>
        </div>

        <div>
            <p className="small-text font-600 text-dark mb-8">Sizes, Shapes &amp; Icons</p>
            <div className="flex flex-wrap items-center gap-8">
                <Badge text="Small" size="sm" color="info" icon="Info" />
                <Badge text="Medium" size="md" color="approved" shape="rounded" icon="Check" />
                <Badge text="Large" size="lg" color="pending" shape="pill" icon="Star" iconPosition="right" />
            </div>
        </div>

        <div>
            <p className="small-text font-600 text-dark mb-8">Expandable BadgeList</p>
            <BadgeList items={BADGE_TAGS} limit={3} expandable />
        </div>
    </div>
));
BadgeSection.displayName = "BadgeSection";

const SKELETON_VARIANT_OPTS = [
    { label: "Text", value: "text" },
    { label: "Array Text", value: "array-text" },
    { label: "Image", value: "image" },
    { label: "Circle", value: "circle" },
    { label: "Card", value: "card" },
    { label: "Array Card", value: "array-card" },
];
const SKELETON_THEME_OPTS = ["light", "dark", "adaptive", "translucent"];
const SKELETON_ANIM_OPTS = ["shimmer", "pulse", "none"];

const SkeletonSection = React.memo(() => {
    const [variant, setVariant] = React.useState("card");
    const [theme, setTheme] = React.useState("light");
    const [animation, setAnimation] = React.useState("shimmer");

    return (
        <div className="flex flex-column gap-14 mt-10">
            <div className="grid-cols-3 gap-10" style={{ maxWidth: 560 }}>
                <Fields type="select" options={SKELETON_VARIANT_OPTS} value={variant} onChange={setVariant} />
                <Fields type="select" options={SKELETON_THEME_OPTS} value={theme} onChange={setTheme} />
                <Fields type="select" options={SKELETON_ANIM_OPTS} value={animation} onChange={setAnimation} />
            </div>

            <div className={`p-14 rounded-5 border-ec ${theme === "dark" ? "bg-dark" : "bg-forth"}`}>
                <Skeleton variant={variant} theme={theme} animation={animation} count={4} imageHeight="140px" />
            </div>
        </div>
    );
});
SkeletonSection.displayName = "SkeletonSection";

const INITIAL_TABLE_ROWS = [
    { id: "USR-101", name: "Aarav Patel", email: "aarav@meta.io", role: "Admin", status: "Active", severity: "low", score: 92, tags: ["React", "Vite", "SCSS", "Redux"], active: true, createdAt: "2026-11-12" },
    { id: "USR-102", name: "Maya Verma", email: "maya@meta.io", role: "Editor", status: "Pending", severity: "medium", score: 68, tags: ["API", "Docs", "UI"], active: false, createdAt: "2026-11-18" },
    { id: "USR-103", name: "Rohan Shah", email: "rohan@meta.io", role: "Viewer", status: "Inactive", severity: "high", score: 41, tags: ["Audit", "QA"], active: false, createdAt: "2026-11-24" },
    { id: "USR-104", name: "Neha Joshi", email: "neha@meta.io", role: "Manager", status: "Active", severity: "low", score: 85, tags: ["Design", "Tokens", "Figma", "CSS"], active: true, createdAt: "2026-12-01" },
];

const TableSection = React.memo(() => {
    const [rows, setRows] = React.useState(INITIAL_TABLE_ROWS);
    const [search, setSearch] = React.useState("");
    const [page, setPage] = React.useState(1);
    const [loading, setLoading] = React.useState(false);

    const handleToggleActive = React.useCallback((row, nextVal) => {
        setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, active: nextVal, status: nextVal ? "Active" : "Inactive" } : r)));
        showToast({ action: "edit", message: `${row.name} set to ${nextVal ? "Active" : "Inactive"}.` });
    }, []);

    const handleEdit = React.useCallback((row) => {
        showToast({ action: "edit", message: `Editing ${row.name}.` });
    }, []);

    const handleDelete = React.useCallback((row) => {
        setRows((prev) => prev.filter((r) => r.id !== row.id));
        showToast({ action: "trash", message: `${row.name} moved to trash.` });
    }, []);

    const toggleLoading = React.useCallback(() => setLoading((prev) => !prev), []);

    const filteredRows = React.useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return rows;
        return rows.filter((r) => r.name.toLowerCase().includes(q) || r.id.toLowerCase().includes(q) || r.role.toLowerCase().includes(q));
    }, [rows, search]);

    const columns = React.useMemo(() => [
        { accessor: "checkbox", ui: "checkbox", style: { width: 44 } },
        { header: "Code", accessor: "id", ui: "code" },
        { header: "Member", accessor: "name", ui: "profile", subKey: "email" },
        { header: "Role", accessor: "role", ui: "badge" },
        { header: "Status", accessor: "status", ui: "status" },
        { header: "Score", accessor: "score", ui: "score-pill" },
        { header: "Severity", accessor: "severity", ui: "severity", collapsed: true },
        { header: "Skills", accessor: "tags", ui: "badge-list", collapsed: true },
        { header: "Enabled", accessor: "active", ui: "switch", onChange: handleToggleActive },
        { header: "Created", accessor: "createdAt", ui: "date", collapsed: true },
        { header: "Actions", accessor: "actions", ui: "actions" },
    ], [handleToggleActive]);

    return (
        <div className="flex flex-column gap-10 mt-10">
            <div className="flex justify-end">
                <Button text={loading ? "Stop Loading" : "Preview Loading"} version="v2" variant="outline" bg="primary" onClick={toggleLoading} />
            </div>
            <Table
                title="Team Directory"
                subtitle="Searchable, collapsible table with built-in detail drawer"
                data={filteredRows}
                columns={columns}
                totalItems={filteredRows.length}
                itemsPerPage={5}
                page={page}
                onPageChange={setPage}
                searchQuery={search}
                onSearchChange={setSearch}
                loading={loading}
                allowAllRoleActions
                onEdit={handleEdit}
                onDelete={handleDelete}
                minWidth="760px"
            />
        </div>
    );
});
TableSection.displayName = "TableSection";

const FIELD_VERSIONS = ["v1", "v2", "v3", "v4", "v5"];

const INITIAL_FIELD_VALUES = {
    searchText: "Meta Dashboard",
    email: "team@meta.io",
    password: "password123",
    amount: 42,
    phone: "9876543210",
    website: "https://react.dev",
    accent: "#6366f1",
    errorDemo: "",
    notes: "Supports v1-v4 variants, validation, and responsive grid spans.",
    framework: "React",
    roles: ["Admin", "Editor"],
    dueDate: "2026-12-10",
    dueTime: "10:30",
    dateRange: { fromDate: "2026-12-01", toDate: "2026-12-10" },
    channels: ["Email"],
    cadence: "Weekly",
    active: true,
    qty: 2,
    rating: 4,
    budget: 18000,
    otp: "1234",
    singleFile: null,
    tags: ["UI", "Forms", "React"],
    dragFiles: [],
    specs: [{ name: "Theme", value: "Light" }],
    gallery: [SAMPLE_IMAGE],
};

const FIELD_GROUPS = [
    {
        title: "Text & Specialized Inputs",
        cols: 4,
        fields: [
            { name: "searchText", type: "text", label: "Text (Left Icon)", icon: "Search", iconPosition: "left", placeholder: "Search..." },
            { name: "email", type: "email", label: "Email (Right Icon)", icon: "Mail", iconPosition: "right", placeholder: "you@domain.com" },
            { name: "password", type: "password", label: "Password", icon: "Lock", iconPosition: "left", placeholder: "Enter password" },
            { name: "amount", type: "number", label: "Number", min: 0, max: 100 },
            { name: "phone", type: "tel", label: "Phone", icon: "Phone", iconPosition: "left", placeholder: "10-digit number" },
            { name: "website", type: "url", label: "URL", placeholder: "https://example.com" },
            { name: "accent", type: "color", label: "Color Picker" },
            { name: "errorDemo", type: "input", label: "Error State", placeholder: "Invalid input", error: "This field is required" },
            { name: "notes", type: "textarea", label: "Textarea", colSpan: "full", placeholder: "Write a short description..." },
        ],
    },
    {
        title: "Selection, Dates & Toggles",
        cols: 3,
        fields: [
            { name: "framework", type: "select", label: "Select", options: ["React", "Vite", "SCSS", "Router"] },
            { name: "roles", type: "multiselect", label: "Multiselect", options: ["Admin", "Editor", "Viewer", "QA"] },
            { name: "dueDate", type: "datepicker", label: "Datepicker" },
            { name: "dueTime", type: "timepicker", label: "Timepicker" },
            { name: "dateRange", type: "range-datepicker", label: "Date Range" },
            { name: "channels", type: "checkbox", label: "Checkbox Group", options: ["Email", "SMS", "Push"] },
            { name: "cadence", type: "radio", label: "Radio Group", options: ["Daily", "Weekly", "Monthly"] },
            { name: "active", type: "switch", label: "Switch Toggle" },
        ],
    },
    {
        title: "Interactive Controls",
        cols: 3,
        fields: [
            { name: "qty", type: "quantity", label: "Quantity", min: 1, max: 10 },
            { name: "rating", type: "rating", label: "Rating" },
            { name: "budget", type: "slider", label: "Range Slider", min: 0, max: 50000, step: 500 },
            { name: "otp", type: "otp", label: "OTP Verification", otpCount: 6, colSpan: "full" },
        ],
    },
    {
        title: "Files & Bulk Editors",
        cols: 2,
        fields: [
            { name: "singleFile", type: "file", label: "File Upload" },
            { name: "tags", type: "bulk-badge", label: "Bulk Badges" },
            { name: "dragFiles", type: "dragfile", label: "Drag & Drop Upload", colSpan: "full" },
            { name: "specs", type: "bulk-inputs", label: "Bulk Inputs", firstInputLabel: "Attribute", secondInputLabel: "Value" },
            { name: "gallery", type: "bulk-image", label: "Bulk Images", cols: 4, max: 6 },
        ],
    },
];

const FIELDS_TOTAL = FIELD_GROUPS.reduce((sum, group) => sum + group.fields.length, 0);

const FieldsSection = React.memo(() => {
    const [values, setValues] = React.useState(INITIAL_FIELD_VALUES);
    const [fieldVersion, setFieldVersion] = React.useState("v1");

    const handleFieldChange = React.useCallback((name, nextVal) => {
        setValues((prev) => ({ ...prev, [name]: nextVal }));
    }, []);

    return (
        <div className="grid-cols-1 gap-12 mt-10">
            <div className="flex flex-wrap items-center gap-6">
                {FIELD_VERSIONS.map((ver) => (
                    <Button
                        key={ver}
                        text={ver}
                        version="v2"
                        variant={fieldVersion === ver ? "filled" : "outline"}
                        bg="primary"
                        className="uppercase"
                        onClick={() => setFieldVersion(ver)}
                    />
                ))}
            </div>

            {FIELD_GROUPS.map((group) => (
                <div key={group.title} className="p-14">
                    <p className="small-text font-600 text-dark mb-10">{group.title}</p>
                    <div className={`grid-cols-${group.cols} gap-12 items-start`}>
                        {group.fields.map(({ name, ...fieldProps }) => (
                            <Fields
                                key={name}
                                version={fieldVersion}
                                {...fieldProps}
                                value={values[name]}
                                onChange={(val) => handleFieldChange(name, val)}
                            />
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
});
FieldsSection.displayName = "FieldsSection";

const COMPONENT_TABS = [
    { name: "Icons", value: "icons", icon: "Builder", count: ICON_NAMES.length, content: <IconsSection /> },
    { name: "Toast", value: "toast", icon: "Settings", count: TOAST_PRESETS.length, content: <ToastSection /> },
    {
        name: "Button",
        value: "button",
        icon: "Edit",
        count: BUTTON_COLORS.length * 2 + BUTTON_ICONS.length + BUTTON_VERSIONS.length,
        content: <ButtonSection />,
    },
    {
        name: "Modal",
        value: "modal",
        icon: "Display",
        count: MODAL_VARIANTS.length + 2,
        content: <ModalSection />,
    },
    { name: "Pagination", value: "pagination", icon: "List", content: <PaginationSection /> },
    { name: "Steps", value: "steps", icon: "CheckCircle", count: DEMO_STEPS.length, content: <StepsSection /> },
    { name: "Image", value: "image", icon: "Image", count: 3, content: <ImageSection /> },
    { name: "Dropdown", value: "dropdown", icon: "ChevronDown", count: 4, content: <DropdownSection /> },
    { name: "Badge", value: "badge", icon: "Award", count: BADGE_STATUSES.length * 3 + 3, content: <BadgeSection /> },
    { name: "Skeleton", value: "skeleton", icon: "Layers", count: SKELETON_VARIANT_OPTS.length, content: <SkeletonSection /> },
    { name: "Table", value: "table", icon: "Grid", count: INITIAL_TABLE_ROWS.length, content: <TableSection /> },
    { name: "Fields", value: "fields", icon: "Task Manager", count: FIELDS_TOTAL, content: <FieldsSection /> },
];

const Components = () => {
    const [activeTab, setActiveTab] = React.useState(COMPONENT_TABS[0].value);
    const tabs = React.useMemo(() => COMPONENT_TABS, []);
    const handleTabChange = React.useCallback((val) => setActiveTab(val), []);

    return (
        <Container className="p-14 flex flex-column gap-14">
            <Tab tabs={tabs} activeTab={activeTab} onChange={handleTabChange} version="v1" />
        </Container>
    );
};

export default React.memo(Components);
