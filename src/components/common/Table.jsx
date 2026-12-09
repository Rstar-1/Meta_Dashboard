import React from "react";
import { useSelector } from "react-redux";
import Image from "./Image";
import Skeleton from "./Skeleton";
import Button from "./Button";
import Fields from "../forms/Fields";
import Pagination from "./Pagination";
import Badge, { BadgeList } from "./Badge";
import Modal from "./Modal";
import {
    resolveImagePath,
    formatDate,
    getFirstValue,
    getNestedValue,
    canPerformAction,
    getCurrentRole,
    getCurrentUser,
    hasPermission,
    useCurrentUser,
    isAdminOrDevAdmin,
    isFullAccess,
} from "../../utils";
import { AVATAR_PALETTE } from "../../utils/apiData";

const PILL_CONFIG = {
    category: {
        product: { label: "Product", bg: "#f5f3ff", color: "#7c3aed", border: "#ddd6fe" },
        enquiry: { label: "Enquiry", bg: "#eff6ff", color: "#2563eb", border: "#bfdbfe" },
        manual: { label: "Manual", bg: "#fffbeb", color: "#d97706", border: "#fde68a" },
    },
    severity: {
        high: { label: "High", bg: "#fef2f2", color: "#ef4444", border: "#fecaca" },
        medium: { label: "Medium", bg: "#fffbeb", color: "#f59e0b", border: "#fde68a" },
        low: { label: "Low", bg: "#ecfdf5", color: "#10b981", border: "#a7f3d0" },
    },
};

const getDeterministicColor = (str) => {
    if (!str || typeof str !== "string") return AVATAR_PALETTE[0];
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
    return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
};

const extractImage = (raw) => {
    const first = Array.isArray(raw) ? raw[0] : raw;
    return resolveImagePath(first);
};

const ActionButtons = React.memo(({
    row, rowIdx, col, onEdit, onDelete, onView, onViewClick, actions,
    editTitle, deleteTitle, viewTitle, entity, currentRole, allowAllRoleActions, showActionsForAllRoles,
}) => {
    const activeRole = currentRole || getCurrentUser?.() || getCurrentRole?.() || "guest";
    const activeEntity = col.entity || entity || (typeof window !== "undefined" ? window.location?.pathname : "");

    const allowedActions = React.useMemo(() => {
        const isBypass = Boolean(
            allowAllRoleActions || showActionsForAllRoles || col?.allowAllRoleActions || col?.showActionsForAllRoles ||
            (activeRole && (isAdminOrDevAdmin(activeRole) || isFullAccess(activeRole?.permissions || activeRole?.pages || activeRole)))
        );
        const rowActions = col.actions || actions;
        if (Array.isArray(rowActions) && rowActions.length > 0) {
            return rowActions.filter((act) =>
                act && (isBypass || (act.permission ? hasPermission(activeRole, act.permission) : act.action ? canPerformAction(activeRole, act.action, activeEntity) : true))
            );
        }

        const editFn = col.onEdit || onEdit;
        const deleteFn = col.onDelete || onDelete;
        const viewFn = col.onView || onView;
        const hasView = Boolean(viewFn || onViewClick);
        const check = (flag, perm, fn) => (flag !== undefined ? Boolean(flag) : Boolean(fn) && (isBypass || canPerformAction(activeRole, perm, activeEntity)));

        const list = [];
        if (check(col.canView, "view", hasView)) {
            list.push({
                icon: "Eye", bg: "light-info", color: "info", title: col.viewTitle || viewTitle || "View Info",
                onClick: (r, idx) => { onViewClick?.(r || row, idx ?? rowIdx); viewFn?.(r || row, idx ?? rowIdx); },
            });
        }
        if (editFn && check(col.canEdit, "edit", editFn)) {
            list.push({ icon: "Edit", bg: "light-primary", color: "primary", title: col.editTitle || editTitle || "Edit", onClick: (r, idx) => editFn(r || row, idx ?? rowIdx) });
        }
        if (deleteFn && check(col.canDelete, "delete", deleteFn)) {
            list.push({ icon: "Trash", bg: "light-danger", color: "danger", title: col.deleteTitle || deleteTitle || "Delete", onClick: (r, idx) => deleteFn(r || row, idx ?? rowIdx) });
        }
        return list;
    }, [col, actions, onEdit, onDelete, onView, onViewClick, activeRole, activeEntity, row, rowIdx, viewTitle, editTitle, deleteTitle, allowAllRoleActions, showActionsForAllRoles]);

    if (!allowedActions.length) {
        return <span className="mini-text text-gray" style={{ display: "inline-block", minWidth: 20, textAlign: "center" }}>-</span>;
    }

    return (
        <div className="flex items-center gap-8">
            {allowedActions.map((act, i) => (
                <Button key={i} type="button" version="icon" icon={act.icon} bg={act.bg} color={act.color} onClick={() => act.onClick?.(row, rowIdx)} title={act.title} />
            ))}
        </div>
    );
});
ActionButtons.displayName = "ActionButtons";

const AvatarThumb = React.memo(({ src, alt, letter, bg, style = { width: 40, height: 40, flexShrink: 0 }, className = "rounded-5" }) => {
    const [failedUrl, setFailedUrl] = React.useState(null);
    const showImage = Boolean(src) && failedUrl !== src;

    return showImage ? (
        <Image src={src} alt={alt} className={`${className} object-cover bg-forth`} style={style} onError={() => setFailedUrl(src)} />
    ) : (
        <div style={{ background: bg, ...style }} className={`flex items-center justify-center ${className}`}>
            <p className="headmini-text text-white font-600 line-clamp1">{letter}</p>
        </div>
    );
});
AvatarThumb.displayName = "AvatarThumb";

const ProfileCell = React.memo(({ col, row }) => {
    const isCreator = ["createdby", "createdBy", "creator", "author"].includes(col.accessor) || ["Created By", "Author"].includes(col.header);
    const isVendor = ["vendorBy", "VendorBy"].includes(col.accessor) || col.header === "Vendor";
    const rawVal =
        getNestedValue(row, col.accessor) ??
        (isCreator ? row?.createdBy || row?.createdby || row?.creator || row?.author : undefined) ??
        (isVendor ? row?.vendorBy || row?.VendorBy || row?.vendor : undefined);
    const obj = rawVal && typeof rawVal === "object" ? rawVal : {};

    if (isVendor && (!rawVal || (!obj._id && !obj.id && !obj.fullname && !obj.name && !obj.email && !obj.mobile))) {
        return <span className="text-gray mini-text font-400">—</span>;
    }

    const isOnlyImage = col.onlyImage === true || col.imageOnly === true || col.ui === "image" || col.ui === "img" ||
        (!isCreator && !isVendor && (col.accessor === "image" || String(col.header || "").toLowerCase().includes("image")));
    const scope = isCreator ? [obj] : isOnlyImage || (rawVal && typeof rawVal === "object") ? [rawVal, obj, row] : [obj, row];
    const name = getFirstValue([rawVal, obj, !isCreator && !isVendor ? row : null], ["fullname", "name", "username", col.nameKey, "createdByName", "pageName", "sectionName", "title"]);
    const subText = getFirstValue([obj, !isCreator && !isVendor ? row : null], [col.subKey, col.emailKey, "mobile", "phone", "email", "sub", "path", "sku", "author"]);

    const imgUrl = extractImage(
        isCreator || isVendor
            ? getFirstValue(obj, [col.imageKey, "avatar", "image", "profileImage", "photo", "avatarUrl", "profileImg", "url", "src"]) ||
              (isCreator ? getFirstValue(row, ["creatorImage", "authorImage", "creatorAvatar", "authorAvatar"]) : "")
            : getFirstValue(scope, [col.imageKey, "image", "avatar", "thumbnail", "profileImage", "url", "src"]) || row?.images?.[0]
    );

    if (!name && !subText && !imgUrl) return <span className="text-gray mini-text font-400">—</span>;

    const favColor = getFirstValue(row, [col.colorKey, "favoriteColor"]) || getDeterministicColor(String(name || row?._id || row?.id || col.header || ""));
    const imgStyle = { width: 40, height: 40, flexShrink: 0, ...col.imgStyle, ...col.imageStyle };
    const letter = (String(name || col.header || "?").trim().charAt(0) || "?").toUpperCase();

    if (isOnlyImage) {
        const centered = col.className?.includes("justify-center") || col.className?.includes("text-center");
        return (
            <div className={`flex items-center ${centered ? "justify-center" : ""}`}>
                <AvatarThumb src={imgUrl} alt={name || col.header || "Image"} letter={letter} bg={favColor} style={imgStyle} />
            </div>
        );
    }

    return (
        <div className="flex items-center gap-12">
            <AvatarThumb src={imgUrl} alt={name} letter={letter} bg={favColor} style={imgStyle} />
            <div>
                <h5 className="text-dark headmini-text font-500 capitalize line-clamp1">{name}</h5>
                {subText && subText !== "—" && subText !== "-" && <p className="text-gray mini-text font-500 line-clamp1">{subText}</p>}
            </div>
        </div>
    );
});
ProfileCell.displayName = "ProfileCell";

const LeadProductItem = React.memo(({ item, idx, allProducts, row }) => {
    const isObj = item && typeof item === "object";
    const prod = isObj && item.product && typeof item.product === "object" ? item.product : isObj ? item : null;
    const targetId = String(prod ? prod.id || prod._id || prod.productId || "" : isObj ? item.product || item.productId || item.id || "" : item || "").trim();
    const targetName = String(prod ? prod.productName || prod.name || prod.title || "" : isObj ? item.productName || item.name || item.title || "" : item || "").trim();
    const targetLower = targetName.toLowerCase();

    const matched = allProducts.find((lp) => {
        if (!lp) return false;
        const ids = [lp.id, lp._id, lp.productId].map((v) => String(v || "").trim());
        const lpName = String(lp.productName || lp.name || lp.title || "").trim().toLowerCase();
        return (targetId && ids.includes(targetId)) || (targetLower && lpName && (lpName.includes(targetLower) || targetLower.includes(lpName)));
    });

    const pName = prod?.productName || prod?.name || prod?.title || (isObj ? item.productName || item.name || item.title : "") || matched?.productName || matched?.name || targetId || "Product";
    const imgUrl = extractImage(prod?.image || prod?.images?.[0] || (isObj ? item.image || item.images?.[0] : "") || matched?.image || matched?.images?.[0]);
    const qty = isObj && item.quantity !== undefined && item.quantity !== null && item.quantity !== "" ? item.quantity : row.quantity || 1;

    return (
        <div className="flex items-center gap-8 py-2">
            <AvatarThumb src={imgUrl} alt={pName} letter={String(pName || "P").trim().charAt(0).toUpperCase()} bg={getDeterministicColor(String(pName || targetId || idx))} className="rounded-5" />
            <div>
                <h5 className="headmini-text text-dark font-500 line-clamp1" title={pName}>{pName}</h5>
                <p className="mini-text text-gray flex items-center gap-4">Qty: <strong className="text-dark font-400">{qty}</strong></p>
            </div>
        </div>
    );
});
LeadProductItem.displayName = "LeadProductItem";

const LeadProductsCell = React.memo(({ col, row }) => {
    const [isModalOpen, setIsModalOpen] = React.useState(false);
    const allProducts = useSelector((state) => state.products?.products || []);
    const rawProducts = row.products || (col?.accessor ? getNestedValue(row, col.accessor) : undefined);

    const list = React.useMemo(() => {
        const base = Array.isArray(rawProducts) ? rawProducts : rawProducts ? [rawProducts] : [];
        if (base.length || !row.productNames || typeof row.productNames !== "string" || ["-", "—"].includes(row.productNames)) return base;
        return row.productNames.split(",").map((s) => s.trim()).filter(Boolean).map((part) => {
            const match = part.match(/^(.*?)(?:\s*\(x(\d+)\))?$/);
            return { name: match?.[1]?.trim() || part, quantity: match?.[2] ? Number(match[2]) : row.quantity || 1 };
        });
    }, [rawProducts, row.productNames, row.quantity]);

    if (!list.length) return <span className="text-gray mini-text font-400">{row.productNames || row.product || row.name || "—"}</span>;

    return (
        <>
            <div
                className="flex items-center gap-6 py-2 cursor-pointer"
                style={{ minWidth: 160 }}
                onClick={(e) => { e.stopPropagation(); setIsModalOpen(true); }}
                title="Click to view all products"
            >
                <div style={{ flex: 1, minWidth: 0 }}>
                    <LeadProductItem item={list[0]} idx={0} allProducts={allProducts} row={row} />
                </div>
                {list.length > 1 && (
                    <span className="mini-text font-600 px-6 py-2 rounded-20 border-ec bg-forth text-primary" style={{ fontSize: 11 }}>
                        +{list.length - 1}
                    </span>
                )}
            </div>
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={`Products (${list.length})${row.id ? ` - ${row.id}` : ""}`} size="sm">
                <div className="grid-cols-1 gap-6 py-6">
                    {list.map((item, idx) => <LeadProductItem key={idx} item={item} idx={idx} allProducts={allProducts} row={row} />)}
                </div>
            </Modal>
        </>
    );
});
LeadProductsCell.displayName = "LeadProductsCell";

const TableCell = React.memo(({ col, row, rowIdx, isSelected, onToggleSelect, currentRole, userRole, ...actionProps }) => {
    const rowId = row._id || row.id || rowIdx;
    const cellValue = col.accessor ? getNestedValue(row, col.accessor) : undefined;

    if (col.render) return col.render(row, rowIdx);
    if (col.accessor === "checkbox" || col.ui === "checkbox") {
        return (
            <div className="flex items-center justify-center">
                <input type="checkbox" checked={Boolean(isSelected)} onChange={() => onToggleSelect?.(rowId, row)} className="cursor-pointer" aria-label={`Select row ${rowId}`} />
            </div>
        );
    }
    if (col.ui === "switch") return <Fields type="switch" value={Boolean(cellValue)} onChange={(val) => col.onChange?.(row, val, rowIdx)} />;
    if (col.ui === "select") return <Fields type="select" value={cellValue} options={col.options || []} onChange={(val) => col.onChange?.(row, val, rowIdx)} />;
    if (col.ui === "input" || col.ui === "editable") return <Fields type={col.inputType || "input"} value={cellValue || ""} placeholder={col.placeholder} onChange={(val) => col.onChange?.(row, val, rowIdx)} />;

    const isDateCol = (col.ui === "date" && col.accessor !== "isDeleted" && col.header !== "Deleted") ||
        ["Created", "Updated", "Created Date", "Updated Date"].includes(col.header) ||
        ["createdAt", "updatedAt", "createdDate", "updatedDate"].includes(col.accessor);
    if (isDateCol) {
        const fallbackDate = getFirstValue(row, ["createdAt", "createdDate", "date", "updatedAt", "updatedDate", "lastActive"]);
        const rawDate = cellValue !== undefined && cellValue !== null && cellValue !== "" ? cellValue : fallbackDate;
        const isTimestamp = ["createdAt", "updatedAt", "createdDate", "updatedDate"].includes(col.accessor) || /created|updated/i.test(col.header || "");
        return <p className="text-gray mini-text font-500">{formatDate(rawDate, col.dateFormat || col.format || (isTimestamp ? "datetime-long" : "human")) || "-"}</p>;
    }

    if ((col.accessor === "actions" || col.ui === "actions" || col.header === "Actions") && !React.isValidElement(cellValue)) {
        return <ActionButtons row={row} rowIdx={rowIdx} col={col} currentRole={currentRole || userRole} entity={col.entity || actionProps.entity || actionProps.itemName} {...actionProps} />;
    }

    if (col.ui && !React.isValidElement(cellValue)) {
        switch (col.ui) {
            case "code":
                return <span className="font-mono text-primary mini-text px-8 py-2 rounded-5 font-500" style={{ background: "#eff6ff" }}>{cellValue ?? "-"}</span>;
            case "lead-category": {
                const cat = String(cellValue || "enquiry").toLowerCase().trim();
                const cfg = PILL_CONFIG.category[cat] || { label: cat ? cat.charAt(0).toUpperCase() + cat.slice(1) : "Enquiry", bg: "#eff6ff", color: "#2563eb", border: "#bfdbfe" };
                return <span className="px-8 py-2 rounded-20 mini-text font-600 inline-flex" style={{ backgroundColor: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}` }}>{cfg.label}</span>;
            }
            case "score-pill": {
                const score = Number(cellValue) || 0;
                const [color, bg] = score >= 80 ? ["#10b981", "#ecfdf5"] : score >= 50 ? ["#f59e0b", "#fffbeb"] : ["#ef4444", "#fef2f2"];
                return <span className="mini-text font-600 px-8 py-4 rounded-20 inline-flex" style={{ background: bg, color }}>{score ? `${score}%` : "-"}</span>;
            }
            case "severity": {
                if (!cellValue || cellValue === "-" || cellValue === "none") return <span className="text-gray mini-text">-</span>;
                const cfg = PILL_CONFIG.severity[String(cellValue).toLowerCase().trim()] || PILL_CONFIG.severity.low;
                return (
                    <span className="px-8 py-2 rounded-20 mini-text font-600 inline-flex items-center gap-4" style={{ backgroundColor: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}` }}>
                        <span className="rounded-full" style={{ width: 6, height: 6, backgroundColor: cfg.color }} />
                        {cfg.label}
                    </span>
                );
            }
            case "image":
            case "img":
            case "profile":
                return <ProfileCell col={col} row={row} />;
            case "lead-products":
            case "products":
                return <LeadProductsCell col={col} row={row} />;
            case "badge-list":
            case "arr-badge":
                return <BadgeList items={cellValue} color={col.badgeColor || "primary"} shape={col.badgeShape || "rounded"} size="sm" limit={col.limit ?? col.max ?? 3} expandable={col.expandable ?? true} />;
            case "status": {
                const lower = String(cellValue || "").toLowerCase();
                const displayLabel = col.accessor === "isDeleted" || col.header === "Deleted"
                    ? (cellValue === true || lower === "true" || lower === "deleted" ? "Deleted" : "Active")
                    : (cellValue && typeof cellValue === "string" ? cellValue : ["active", "approved", "published", "true"].includes(lower) ? "Active" : ["pending", "review", "processing"].includes(lower) ? "Pending" : "Inactive");
                return <Badge variant="status" text={displayLabel} className="small-text font-500" />;
            }
            case "badge":
                return <Badge text={cellValue} bg={col.badgeBg} textColor={col.badgeColor} shape={col.badgeShape || "pill"} size="sm" />;
            case "icon-badge": {
                const isPrivate = ["private", "protected", "closed"].includes(String(cellValue || "").toLowerCase());
                const isRating = col.accessor === "rating" || col.icon === "Star" || col.iconName === "Star";
                return <Badge text={cellValue} icon={col.icon || col.iconName || (isRating ? "Star" : isPrivate ? "Lock" : "Unlock")} theme={isRating ? "warning" : isPrivate ? "danger" : "primary"} bg={col.badgeBg} textColor={col.badgeColor} shape={col.badgeShape || "pill"} />;
            }
            case "text":
            case "desc":
                return <p className={`text-gray mini-text ${col.ui === "desc" ? "line-clamp1" : ""}`} title={col.ui === "desc" ? cellValue || "" : undefined}>{cellValue || "-"}</p>;
            default:
                break;
        }
    }

    if (Array.isArray(cellValue)) {
        return <BadgeList items={cellValue} color={col.badgeColor || "primary"} shape={col.badgeShape || "rounded"} size="sm" limit={col.limit ?? col.max ?? 3} expandable={col.expandable ?? true} />;
    }

    return <p className="text-gray mini-text">{cellValue !== undefined && cellValue !== null && cellValue !== "" ? String(cellValue) : "-"}</p>;
});
TableCell.displayName = "TableCell";

const TableExpandedDetails = React.memo(({ row, rowIdx, collapsedColumns, displayHeadersCount, actionProps }) => (
    <tr>
        <td colSpan={displayHeadersCount}>
            <div className="bg-white p-12" style={{ borderLeft: "4px solid var(--primary)" }}>
                <div className="grid-cols-4 gap-12">
                    {collapsedColumns.map((col, cIdx) => (
                        <div key={col.accessor || cIdx} className="p-12 rounded-5 border-ec">
                            <span className="mini-text text-gray font-600 uppercase block mb-6">{col.header}</span>
                            <div className="mini-text text-dark font-500">
                                <TableCell col={col} row={row} rowIdx={rowIdx} {...actionProps} />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </td>
    </tr>
));
TableExpandedDetails.displayName = "TableExpandedDetails";

const TableRow = React.memo(({ row, rowIdx, displayHeaders, collapsedColumns, isExpanded, onToggleExpand, isSelected, onToggleSelect, actionProps }) => {
    const rowId = row._id || row.id || rowIdx;

    return (
        <>
            <tr className={isExpanded ? "bg-light-primary-subtle" : ""}>
                {displayHeaders.map((col, colIdx) =>
                    col.accessor === "_expand" ? (
                        <td key={colIdx} className="p-10 text-center bordb" style={{ verticalAlign: "middle" }}>
                            <Button
                                icon="ChevronDown"
                                version="icon"
                                bg="tertiary"
                                color="gray"
                                onClick={() => onToggleExpand(rowId)}
                                className="rounded-5"
                                style={{ transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)" }}
                                title={isExpanded ? "Collapse Details" : "Expand Details"}
                            />
                        </td>
                    ) : (
                        <td key={colIdx} style={{ verticalAlign: "middle", ...col.style }} className={`p-10 text-dark bordb ${col.className || ""}`}>
                            <TableCell col={col} row={row} rowIdx={rowIdx} isSelected={isSelected} onToggleSelect={onToggleSelect} {...actionProps} />
                        </td>
                    )
                )}
            </tr>
            {collapsedColumns.length > 0 && isExpanded && (
                <TableExpandedDetails row={row} rowIdx={rowIdx} collapsedColumns={collapsedColumns} displayHeadersCount={displayHeaders.length} actionProps={actionProps} />
            )}
        </>
    );
});
TableRow.displayName = "TableRow";

const TableHeader = React.memo(({ displayHeaders, isAllSelected, onToggleSelectAll }) => (
    <thead>
        <tr>
            {displayHeaders.map((col, idx) => (
                <th key={idx} style={col.style} className={`bg-primary p-10 capitalize ${col.className || ""}`}>
                    {col.accessor === "checkbox" || col.ui === "checkbox" ? (
                        <div className="flex items-center justify-center">
                            <input type="checkbox" checked={Boolean(isAllSelected)} onChange={(e) => onToggleSelectAll?.(e.target.checked)} className="cursor-pointer" aria-label="Select all rows" />
                        </div>
                    ) : (
                        <p className={`mini-text text-white font-500 ${col.className?.includes("text-center") ? "text-center" : col.className?.includes("text-right") ? "text-right" : "text-left"}`}>
                            {col.header}
                        </p>
                    )}
                </th>
            ))}
        </tr>
    </thead>
));
TableHeader.displayName = "TableHeader";

const TableInfoModal = React.memo(({ isOpen, onClose, row, columns = [], title = "Record Details" }) => {
    if (!row) return null;

    const heroImg = resolveImagePath(row.image || row.images?.[0] || row.avatar || row.profileImage || row.thumbnail || "");
    const mainTitle = row.productName || row.name || row.title || row.fullname || row.rolename || row.categoryName || row.blogName || row.pageName || row.id || title;
    const itemCode = row.id || row._id || "";
    const categoryName = row.category || row.categoryName || row.categoryId?.categoryName || "";
    const isActive = row.isActive !== undefined ? Boolean(row.isActive) : row.status !== "Inactive";
    const statusLabel = row.isDeleted ? "Trash / Deleted" : isActive ? "Active" : "Inactive";
    const creator = row.createdby || row.createdBy;
    const creatorName = (typeof creator === "object" ? creator.fullname || creator.name || creator.email : creator) || "System Admin";
    const creatorAvatar = typeof creator === "object" ? resolveImagePath(creator.avatar || creator.image || "") : "";
    const fields = columns.filter((c) => c?.accessor && !["checkbox", "actions", "_expand", "image", "avatar", "images"].includes(c.accessor));

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="INFORMATION" size="md" type="sidebar" placement="right" footer={null}>
            <div className="gap-12 grid-cols-1">
                <div className="p-14 rounded-5 flex items-start justify-between gap-12 bg-forth border-ec">
                    <div className="flex items-center gap-12">
                        <AvatarThumb src={heroImg} alt={mainTitle} letter={String(mainTitle || "?").charAt(0).toUpperCase()} bg="var(--primary)" style={{ width: 64, height: 64, flexShrink: 0 }} />
                        <div>
                            <div className="flex items-center gap-8 flex-wrap">
                                <h3 className="font-600 mid-text text-dark">{mainTitle}</h3>
                                {itemCode && <Badge text={itemCode} color="processing" size="sm" shape="rounded" />}
                            </div>
                            <div className="flex items-center gap-6 mt-6 flex-wrap">
                                <Badge text={statusLabel} variant="status" />
                                {categoryName && <Badge text={categoryName} size="sm" />}
                                {(row.role || row.rolename) && <Badge text={`Role: ${row.role || row.rolename}`} color="processing" size="sm" />}
                            </div>
                        </div>
                    </div>
                    {row.price != null && row.price !== "" && (
                        <div className="text-right" style={{ flexShrink: 0 }}>
                            <h3 className="font-500 mid-text text-primary">₹{Number(row.price).toLocaleString("en-IN")}</h3>
                            <p className="mini-text text-gray mt-2">{row.totalStock !== undefined || row.stock !== undefined ? `Stock: ${row.totalStock ?? row.stock} ${row.unit || "Pcs"}` : row.currency || "INR"}</p>
                        </div>
                    )}
                </div>

                <div className="p-12 rounded-5 flex items-center justify-between gap-12 flex-wrap border-ec">
                    <div className="flex items-center gap-10">
                        <AvatarThumb src={creatorAvatar} alt={creatorName} letter={String(creatorName).charAt(0).toUpperCase()} bg={getDeterministicColor(creatorName)} style={{ width: 36, height: 36 }} className="rounded-full" />
                        <div>
                            <p className="mini-text text-gray">Created By</p>
                            <p className="small-text font-600 text-dark">{creatorName}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-12">
                        {row.createdAt && <div><p className="mini-text text-gray">Created</p><p className="mini-text font-600 text-dark">{formatDate(row.createdAt, "datetime-long")}</p></div>}
                        {row.updatedAt && <div><p className="mini-text text-gray">Updated</p><p className="mini-text font-600 text-dark">{formatDate(row.updatedAt, "datetime-long")}</p></div>}
                    </div>
                </div>

                {(row.shortDesc || row.description) && (
                    <div className="p-12 rounded-5 border-ec grid-cols-1 gap-8">
                        <h4 className="font-600 text-dark mid-text">Description</h4>
                        {row.shortDesc && <p className="small-text text-dark">{row.shortDesc}</p>}
                        {row.description && <p className="small-text text-gray">{row.description}</p>}
                    </div>
                )}

                <div className="p-12 rounded-5 border-ec grid-cols-1 gap-6">
                    {fields.map((c, idx) => {
                        const val = getNestedValue(row, c.accessor);
                        if (val === undefined || val === null || val === "") return null;
                        const text = typeof val === "boolean" ? (val ? "Yes" : "No") : Array.isArray(val) ? val.join(", ") : typeof val === "object" ? (val.name || val.title || JSON.stringify(val)) : c.ui === "date" ? formatDate(val, c.dateFormat || "human") : String(val);
                        return (
                            <div key={idx} className="grid-cols-2 items-center bg-forth p-10 rounded-5">
                                <p className="mini-text text-gray">{c.header}:</p>
                                <p className="font-500 mini-text text-dark line-clamp1 text-right" title={text}>{text}</p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </Modal>
    );
});
TableInfoModal.displayName = "TableInfoModal";

const Table = ({
    title, subtitle, headerSub, data = [], columns = [], totalItems = 0, itemsPerPage = 10, page = 1,
    onPageChange, searchQuery = "", onSearchChange, searchPlaceholder = "Search...", searchDebounceMs = 500,
    showControls = true, itemName = "items", loading = false, emptyAction = null, collapsible = false,
    maxVisibleColumns = 5, minWidth = "1100px", showInactive = true, allowInactive = true,
    allowAllRoleActions = false, showActionsForAllRoles = false, entity, currentRole, userRole: propUserRole,
    onEdit, onDelete, onView, actions, editTitle, deleteTitle, viewTitle, selectedRows, onSelectRow, onSelectAll,
}) => {
    const [expandedRowId, setExpandedRowId] = React.useState(null);
    const [internalSelectedRowIds, setInternalSelectedRowIds] = React.useState(() => new Set());
    const [infoModalRow, setInfoModalRow] = React.useState(null);
    const [prevSearchQuery, setPrevSearchQuery] = React.useState(searchQuery);
    const [searchTerm, setSearchTerm] = React.useState(searchQuery || "");
    const debounceTimerRef = React.useRef(null);
    const abortControllerRef = React.useRef(null);
    const lastQueryRef = React.useRef(searchQuery || "");

    if (searchQuery !== prevSearchQuery) {
        setPrevSearchQuery(searchQuery);
        setSearchTerm(searchQuery || "");
    }

    React.useEffect(() => {
        lastQueryRef.current = searchQuery || "";
    }, [searchQuery]);

    React.useEffect(() => () => {
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        abortControllerRef.current?.abort();
    }, []);

    const toggleRow = React.useCallback((id) => setExpandedRowId((prev) => (prev === id ? null : id)), []);
    const subText = subtitle || headerSub;

    const hasExplicitCollapsed = React.useMemo(() => columns.some((col) => col.collapsed !== undefined), [columns]);
    const shouldCollapse = collapsible || hasExplicitCollapsed || (columns.filter((c) => c.accessor !== "checkbox" && c.accessor !== "actions").length > maxVisibleColumns && collapsible !== false);

    const [displayHeaders, collapsedColumns] = React.useMemo(() => {
        let main = columns;
        let collapsed = [];
        if (shouldCollapse) {
            if (hasExplicitCollapsed) {
                main = columns.filter((c) => !c.collapsed);
                collapsed = columns.filter((c) => c.collapsed);
            } else {
                const chk = columns.find((c) => c.accessor === "checkbox" || c.ui === "checkbox");
                const acts = columns.find((c) => c.accessor === "actions" || c.ui === "actions");
                const dataCols = columns.filter((c) => c !== chk && c !== acts);
                main = [...(chk ? [chk] : []), ...dataCols.slice(0, maxVisibleColumns), ...(acts ? [acts] : [])];
                collapsed = dataCols.slice(maxVisibleColumns);
            }
        }
        if (collapsed.length > 0) {
            const actionsIdx = main.findIndex((c) => c.accessor === "actions" || c.ui === "actions");
            const expandCol = { header: "Details", accessor: "_expand", style: { width: "70px" }, className: "text-center" };
            main = [...main];
            if (actionsIdx !== -1) main.splice(actionsIdx, 0, expandCol);
            else main.push(expandCol);
        }
        return [main, collapsed];
    }, [columns, shouldCollapse, hasExplicitCollapsed, maxVisibleColumns]);

    const isRowSelected = React.useCallback((rowId, row) => {
        const ids = [rowId, row?.id, row?._id].filter(Boolean);
        if (selectedRows !== undefined) {
            if (Array.isArray(selectedRows)) return ids.some((id) => selectedRows.includes(id));
            if (selectedRows instanceof Set) return ids.some((id) => selectedRows.has(id));
            return Boolean(selectedRows);
        }
        return ids.some((id) => internalSelectedRowIds.has(id)) || Boolean(row?.checked || row?.isSelected);
    }, [selectedRows, internalSelectedRowIds]);

    const handleSelectRow = React.useCallback((rowId, row) => {
        if (onSelectRow) onSelectRow(rowId, row);
        else {
            setInternalSelectedRowIds((prev) => {
                const next = new Set(prev);
                if (next.has(rowId)) next.delete(rowId);
                else next.add(rowId);
                return next;
            });
        }
    }, [onSelectRow]);

    const { user: hookUser, role: hookRole } = useCurrentUser();
    const effectiveRole = currentRole || propUserRole || hookUser || hookRole;
    const isAdmin = React.useMemo(() => isAdminOrDevAdmin(effectiveRole), [effectiveRole]);

    const displayData = React.useMemo(() => {
        if (!Array.isArray(data)) return [];
        if ((showInactive && allowInactive) || isAdmin) return data;
        return data.filter((row) => {
            if (!row || typeof row !== "object") return false;
            if (row.isActive !== undefined) return row.isActive === true || row.isActive === "true";
            if (row.status !== undefined) return !["inactive", "draft", "disabled"].includes(String(row.status).toLowerCase());
            return true;
        });
    }, [data, isAdmin, showInactive, allowInactive]);

    const isAllSelected = React.useMemo(() => displayData.length > 0 && displayData.every((row, idx) => isRowSelected(row._id || row.id || idx, row)), [displayData, isRowSelected]);

    const handleSelectAll = React.useCallback((checked) => {
        const nextChecked = typeof checked === "boolean" ? checked : !isAllSelected;
        const allIds = displayData.map((r, i) => r.id || r._id || i);
        if (onSelectAll) onSelectAll(nextChecked, allIds, displayData);
        else if (onSelectRow && selectedRows !== undefined) {
            allIds.forEach((id) => {
                const selected = isRowSelected(id);
                if (nextChecked !== selected) onSelectRow(id);
            });
        } else {
            setInternalSelectedRowIds(nextChecked ? new Set(allIds) : new Set());
        }
    }, [displayData, onSelectAll, isAllSelected, onSelectRow, selectedRows, isRowSelected]);

    const triggerSearch = React.useCallback((query) => {
        if (!onSearchChange) return;
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        const val = typeof query === "string" ? query : "";
        if (val === lastQueryRef.current) return;
        lastQueryRef.current = val;
        abortControllerRef.current?.abort();
        const controller = new AbortController();
        abortControllerRef.current = controller;
        onSearchChange(val, controller.signal);
    }, [onSearchChange]);

    const handleSearch = React.useCallback((val) => {
        const next = typeof val === "string" ? val : val?.target?.value ?? "";
        setSearchTerm(next);
        if (!onSearchChange) return;
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        if (!next.trim()) {
            triggerSearch("");
            return;
        }
        debounceTimerRef.current = setTimeout(() => triggerSearch(next), searchDebounceMs);
    }, [onSearchChange, triggerSearch, searchDebounceMs]);

    const handleSearchKeyDown = React.useCallback((e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            triggerSearch(searchTerm);
        }
    }, [triggerSearch, searchTerm]);

    const actionProps = React.useMemo(() => ({
        onEdit, onDelete, onView, onViewClick: (r) => setInfoModalRow(r),
        actions, editTitle, deleteTitle, viewTitle, itemName, entity: entity || itemName,
        currentRole: effectiveRole, allowAllRoleActions, showActionsForAllRoles,
    }), [onEdit, onDelete, onView, actions, editTitle, deleteTitle, viewTitle, itemName, entity, effectiveRole, allowAllRoleActions, showActionsForAllRoles]);

    return (
        <>
            <style>{`@media (max-width:768px){.responsive-table-el{min-width:max-content!important}.responsive-table-el th,.responsive-table-el td{white-space:nowrap!important}}@keyframes tableLoadingProgress{0%{background-position:-200% 0}100%{background-position:200% 0}}`}</style>
            {(title || (showControls && onSearchChange)) && (
                <div className="flex items-center justify-between mb-8">
                    {title ? (
                        <div className="w-70">
                            <h2 className="headmini-text text-dark font-500">{title}</h2>
                            {subText && <p className="text-gray font-400 mini-text">{subText}</p>}
                        </div>
                    ) : <div />}
                    {showControls && onSearchChange && (
                        <div className="w-30">
                            <Fields type="input" icon="Search" iconPosition="right" placeholder={searchPlaceholder} value={searchTerm} onChange={handleSearch} onKeyDown={handleSearchKeyDown} />
                        </div>
                    )}
                </div>
            )}

            {loading && !displayData.length ? (
                <Skeleton variant="array-text" count={5} style={{ marginTop: 12 }} />
            ) : (
                <div className="table-w rounded-5 mt-12 bordl bordr relative" style={{ overflowX: "auto" }}>
                    {loading && (
                        <div className="absolute top-0 left-0 right-0 z-20" style={{ height: 3, background: "linear-gradient(90deg, transparent, #2563eb, transparent)", backgroundSize: "200% 100%", animation: "tableLoadingProgress 1.4s infinite ease-in-out" }} />
                    )}
                    <table className="w-full responsive-table-el" style={{ borderCollapse: "collapse", minWidth, opacity: loading ? 0.75 : 1, transition: "opacity 0.2s ease" }}>
                        <TableHeader displayHeaders={displayHeaders} isAllSelected={isAllSelected} onToggleSelectAll={handleSelectAll} />
                        <tbody>
                            {!displayData.length ? (
                                <tr>
                                    <td colSpan={displayHeaders.length}>
                                        <div className="py-40 text-center bordb">
                                            <p className="head-text text-gray">🔍</p>
                                            <p className="text-gray small-text mt-7">No data found .</p>
                                            {emptyAction && <div className="mt-14 flex justify-center">{emptyAction}</div>}
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                displayData.map((row, rowIdx) => {
                                    const rowId = row._id || row.id || rowIdx;
                                    return (
                                        <TableRow
                                            key={rowId}
                                            row={row}
                                            rowIdx={rowIdx}
                                            displayHeaders={displayHeaders}
                                            collapsedColumns={collapsedColumns}
                                            isExpanded={expandedRowId === rowId}
                                            onToggleExpand={toggleRow}
                                            isSelected={isRowSelected(rowId, row)}
                                            onToggleSelect={handleSelectRow}
                                            actionProps={actionProps}
                                        />
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {onPageChange && (totalItems || displayData.length) > itemsPerPage && (
                <Pagination page={page} totalItems={totalItems || displayData.length} itemsPerPage={itemsPerPage} onPageChange={onPageChange} itemName={itemName} />
            )}

            {infoModalRow && <TableInfoModal isOpen={Boolean(infoModalRow)} onClose={() => setInfoModalRow(null)} row={infoModalRow} columns={columns} title={title || itemName} />}
        </>
    );
};

export default React.memo(Table);
