import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../../components/common/Button";
import Container from "../../../components/common/Container";
import Icon from "../../../components/common/Icon";
import Tab from "../../../components/common/Tab";
import Table from "../../../components/common/Table";
import { getUserByIdApi, getUserProfileApi } from "../../../api";
import { useGetBlogCategoriesQuery } from "../../../api/endpoints/blogCategoryApi";
import { useGetBlogsQuery } from "../../../api/endpoints/blogApi";
import { useGetLeadsQuery } from "../../../api/endpoints/leadApi";
import { useGetProductsQuery } from "../../../api/endpoints/productApi";
import { useGetProductCategoriesQuery } from "../../../api/endpoints/productCategoryApi";
import { useGetSchedulesQuery } from "../../../api/endpoints/schedulerApi";
import { extractRows, isOwnerOrAssignedVendor, resolveUserRef, useUserLookup } from "../../../feature/useCatalogSection";
import { SOCIAL_HANDLES_CONFIG, parseSocialArray, setCurrentUser, useCurrentUser } from "../../../utils";
import { enquiryLeadsColumns, manualLeadsColumns, ordersLeadsColumns } from "../../../utils/tableColumns";

const low = (val) => String(val || "").trim().toLowerCase();
const EMPTY_BOX_CLASS = "small-text text-gray text-center bg-forth rounded-5 py-55 mt-8 capitalize";
const stripCols = (cols = []) =>
    cols.filter((c) => !["checkbox", "actions", "vendorBy"].includes(c.accessor) && c.ui !== "checkbox" && c.ui !== "actions");

const LEAD_CONFIG = [
    { key: "enquiry", name: "Enquiry", match: (c) => (c || "enquiry") === "enquiry", columns: stripCols(enquiryLeadsColumns) },
    { key: "orders", name: "Orders", match: (c) => ["product", "orders", "order"].includes(c), columns: stripCols(ordersLeadsColumns) },
    { key: "manual", name: "Manual", match: (c) => c === "manual", columns: stripCols(manualLeadsColumns) },
];
const LEAD_COLUMNS_MAP = Object.fromEntries(LEAD_CONFIG.map(({ key, columns }) => [key, columns]));

const KPI_CONFIG = [
    { key: "products", label: "Products", icon: "Cart", path: "/overview/product" },
    { key: "productCategories", label: "Product Category", icon: "Box", path: "/overview/product-category" },
    { key: "blogs", label: "Blogs", icon: "Reports", path: "/overview/blog" },
    { key: "blogCategories", label: "Blog Category", icon: "Clipboard", path: "/overview/blog-category" },
];

const SOCIAL_TITLES = {
    instagram: "Instagram Profile",
    facebook: "Facebook Page",
    youtube: "YouTube Channel",
    whatsapp: "WhatsApp Business",
    linkedin: "LinkedIn Profile",
    twitter: "Twitter / X Profile",
};
const NON_HANDLE_PATHS = new Set(["permalink.php", "profile.php", "share.php", "p", "reel", "reels", "stories", "watch", "shorts", "channel", "share"]);

const formatLinkTitle = (val, key, fallbackLabel) => {
    const raw = String(val || "").trim();
    if (!raw) return fallbackLabel;
    if (!/^(https?:\/\/|www\.)/i.test(raw)) return raw;
    try {
        const parsed = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
        if (key === "website") return parsed.hostname.replace(/^www\./i, "");
        const segs = parsed.pathname.split("/").filter(Boolean);
        const first = low(segs[0]);
        if (!first || NON_HANDLE_PATHS.has(first) || /\.(php|html?|aspx?)$/i.test(segs[0])) {
            return SOCIAL_TITLES[key] || fallbackLabel;
        }
        const handle = ["in", "company", "c", "user"].includes(first) ? segs[1] : segs[0];
        if (!handle || /^\d+$/.test(handle)) return SOCIAL_TITLES[key] || fallbackLabel;
        return handle.startsWith("@") ? handle : `@${handle}`;
    } catch {
        return SOCIAL_TITLES[key] || fallbackLabel;
    }
};

const RADAR_RINGS = [
    { r: 236, stroke: "#334155", opacity: 0.65, y: 14, label: "TIER 3" },
    { r: 165, stroke: "#334155", opacity: 0.75, y: 80, label: "TIER 2" },
    { r: 105, stroke: "#475569", opacity: 0.85, y: 140, label: "TIER 1" },
];
const RADAR_ORBITS = [
    {
        anim: "orbitCW 48s linear infinite",
        dots: [[250, 14, 4.5, "#ef4444"], [431, 98, 4, "#ef4444"], [486, 250, 6, "ring"], [454, 368, 4.5, "#f59e0b"], [311, 478, 4.5, "#ef4444"], [75, 412, 6, "ring"], [22, 311, 4.5, "#f97316"], [57, 115, 4.5, "#f97316"]],
    },
    {
        anim: "orbitCCW 38s linear infinite",
        dots: [[264, 86, 4, "#f97316"], [367, 133, 6, "ring"], [413, 221, 4.5, "#ef4444"], [405, 306, 4.5, "#f97316"], [356, 376, 4, "#f59e0b"], [168, 393, 4.5, "#ef4444"], [91, 293, 4.5, "#f97316"], [100, 180, 4, "#f59e0b"]],
    },
    {
        anim: "orbitCW 28s linear infinite",
        dots: [[324, 176, 4.5, "#ef4444"], [351, 277, 4.5, "#f97316"], [176, 324, 4, "#ef4444"], [147, 232, 4.5, "#f97316"], [183, 170, 4, "#f59e0b"]],
    },
];
const RADAR_BADGES = [
    { name: "CloudMind", score: 81, color: "text-danger", top: "26%", left: "0%" },
    { name: "Acme AI", score: 64, color: "text-warning", top: "58%", left: "-2%" },
];

const OrbitalRadar = memo(() => (
    <div className="relative flex items-center justify-center" style={{ width: "100%", maxWidth: 460, height: 420 }}>
        <style>{`
            @keyframes orbitCW { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            @keyframes orbitCCW { from { transform: rotate(0deg); } to { transform: rotate(-360deg); } }
            @keyframes radarSweep { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            @keyframes radarPulse { 0%, 100% { box-shadow: 0 0 16px rgba(99,102,241,0.3); } 50% { box-shadow: 0 0 32px rgba(99,102,241,0.7); } }
        `}</style>
        <svg width="100%" height="100%" viewBox="0 0 500 500" fill="none" className="overflow-visible">
            <defs>
                <radialGradient id="radarSweepGlow" cx="250" cy="250" r="236" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity="0.35" />
                    <stop offset="65%" stopColor="#38bdf8" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#0d111a" stopOpacity="0" />
                </radialGradient>
            </defs>
            <line x1="250" y1="10" x2="250" y2="490" stroke="#1e293b" strokeDasharray="3 4" strokeWidth="1.2" opacity="0.75" />
            <line x1="10" y1="250" x2="490" y2="250" stroke="#1e293b" strokeDasharray="3 4" strokeWidth="1.2" opacity="0.75" />
            {RADAR_RINGS.map(({ r, stroke, opacity, y, label }) => (
                <g key={label}>
                    <circle cx="250" cy="250" r={r} stroke={stroke} strokeDasharray="3 4" strokeWidth="1.4" opacity={opacity} />
                    <text x="250" y={y} fill="#94a3b8" fontSize="11" fontWeight="700" textAnchor="middle" letterSpacing="1">{label}</text>
                </g>
            ))}
            <g style={{ transformOrigin: "250px 250px", animation: "radarSweep 12s linear infinite" }}>
                <path d="M 250 250 L 486 250 A 236 236 0 0 0 417 83 Z" fill="url(#radarSweepGlow)" opacity="0.65" />
                <line x1="250" y1="250" x2="486" y2="250" stroke="#818cf8" strokeWidth="2" opacity="0.85" />
            </g>
            <line x1="250" y1="250" x2="75" y2="412" stroke="#818cf8" strokeWidth="2" opacity="0.85" />
            {RADAR_ORBITS.map(({ anim, dots }, idx) => (
                <g key={idx} style={{ transformOrigin: "250px 250px", animation: anim }}>
                    {dots.map(([cx, cy, r, tone], i) => (
                        <circle
                            key={i}
                            cx={cx}
                            cy={cy}
                            r={r}
                            fill={tone === "ring" ? "none" : tone}
                            stroke={tone === "ring" ? "#94a3b8" : undefined}
                            strokeWidth={tone === "ring" ? 1.8 : undefined}
                        />
                    ))}
                </g>
            ))}
            <line x1="70" y1="160" x2="160" y2="160" stroke="#cbd5e1" strokeWidth="1.3" strokeDasharray="3 3" opacity="0.85" />
            <line x1="65" y1="315" x2="155" y2="315" stroke="#cbd5e1" strokeWidth="1.3" strokeDasharray="3 3" opacity="0.85" />
        </svg>
        {RADAR_BADGES.map((b) => (
            <div key={b.name} className="absolute bg-white rounded-20 px-12 py-6 flex items-center gap-9 d-shadow cursor-pointer" style={{ top: b.top, left: b.left, zIndex: 12 }}>
                <span className="font-600 text-dark small-text">{b.name}</span>
                <span className={`font-700 ${b.color} small-text`}>{b.score}</span>
            </div>
        ))}
        <div
            className="absolute rounded-full flex flex-column items-center justify-center bg-dark cursor-pointer"
            style={{ width: 96, height: 96, top: "50%", left: "50%", transform: "translate(-50%, -50%)", zIndex: 14, animation: "radarPulse 3s ease-in-out infinite", boxShadow: "0 0 28px rgba(99,102,241,0.5)" }}
            title="Total 412 active vendors"
        >
            <span className="font-700 text-white" style={{ fontSize: "22px" }}>412</span>
            <span className="text-white mini-text text-muted font-400 mt-2">vendors</span>
        </div>
    </div>
));
OrbitalRadar.displayName = "OrbitalRadar";

const SideListCard = memo(({ title, items, emptyText, onCardClick }) => (
    <div className="rounded-5 p-12 bg-white">
        <div className={`pb-6 pt-2 flex items-center gap-6 ${onCardClick ? "cursor-pointer" : ""}`} onClick={onCardClick}>
            <div className="bg-light-primary text-primary rounded-5 icon-md">
                <Icon name='Builder' width="15" height="15" />
            </div>
            <h4 className="font-500 text-dark mid-text capitalize">{title}</h4>
        </div>
        {items.length > 0 ? (
            <div className="grid-cols-1 mt-4">
                {items.map((item) => {
                    const row = (
                        <div className="flex items-center gap-10">
                            {item.day !== undefined ? (
                                <div className="bg-forth rounded-5 px-10 py-8 text-center" style={{ minWidth: 46 }}>
                                    <h6 className="mid-text font-600 text-primary">{item.day}</h6>
                                    <p className="mini-text text-gray text-muted">{item.month}</p>
                                </div>
                            ) : (
                                <div className={`icon-lg text-white ${item.bgClass || "bg-primary"} rounded-5`} style={{ flexShrink: 0 }}>
                                    <Icon name={item.icon} width="18" height="18" {...(item.useFill ? { fill: "var(--white)" } : { stroke: "var(--white)" })} />
                                </div>
                            )}
                            <div className="w-80">
                                <h4 className="font-500 headmini-text text-secondary line-clamp1">{item.title}</h4>
                                <p className="text-gray mini-text font-400 line-clamp1 mt-2">{item.subtitle}</p>
                            </div>
                        </div>
                    );
                    return item.url ? (
                        <a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer" className="py-10 px-6 bordh cursor-pointer">{row}</a>
                    ) : (
                        <div key={item.id} onClick={onCardClick} className={`py-10 px-6 bordh ${onCardClick ? "cursor-pointer" : ""}`}>{row}</div>
                    );
                })}
            </div>
        ) : (
            <p onClick={onCardClick} className={`${EMPTY_BOX_CLASS} ${onCardClick ? "cursor-pointer" : ""}`}>{emptyText}</p>
        )}
    </div>
));
SideListCard.displayName = "SideListCard";

const KpiCard = memo(({ label, total, active, inactive, icon, onClick }) => (
    <div onClick={onClick} className="bg-forth rounded-5 p-12 cursor-pointer">
        <div className="flex items-center justify-between">
            <h5 className="headmini-text text-dark font-500 uppercase">{label}</h5>
            <div className="bg-white text-primary rounded-5 icon-md">
                <Icon name={icon} width="15" height="15" />
            </div>
        </div>
        <h3 className="title-text font-500 text-dark">{total}</h3>
        <p className="mini-text text-gray font-500 mt-2">
            Active: <span className="font-600 text-dark">{active}</span> &bull; Inactive:{" "}
            <span className="font-600 text-dark">{inactive}</span>
        </p>
    </div>
));
KpiCard.displayName = "KpiCard";

const VendorDash = () => {
    const navigate = useNavigate();
    const { user } = useCurrentUser();
    const vendorId = user?._id || user?.id || user?.userId || "";
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const isLoggedIn = Boolean(token && token !== "null" && token !== "undefined");

    const { usersMap } = useUserLookup(user, { fetchAll: false });
    const [fetchedSocial, setFetchedSocial] = useState(null);
    const [leadTab, setLeadTab] = useState("enquiry");
    const userRef = useRef(user);

    useEffect(() => {
        userRef.current = user;
    }, [user]);

    useEffect(() => {
        if (!isLoggedIn) return;
        let cancelled = false;
        (async () => {
            let remoteUser = null;
            try {
                const res = await getUserProfileApi();
                remoteUser = res?.data ?? res;
            } catch {
                if (vendorId) {
                    try {
                        const res = await getUserByIdApi(vendorId);
                        remoteUser = res?.data ?? res;
                    } catch {
                        /* ignore fallback error */
                    }
                }
            }
            const cur = userRef.current;
            if (!cancelled && remoteUser?.social !== undefined) {
                setFetchedSocial(remoteUser.social);
                if (cur && JSON.stringify(cur.social) !== JSON.stringify(remoteUser.social)) {
                    setCurrentUser({ ...cur, social: remoteUser.social });
                }
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [isLoggedIn, vendorId]);

    const parsedSocial = useMemo(
        () => parseSocialArray(isLoggedIn ? fetchedSocial ?? user?.social : null),
        [isLoggedIn, fetchedSocial, user?.social],
    );

    const vendorQueryParams = useMemo(
        () => ({ page: 1, limit: 200, isDeleted: false, lite: 1, ...(vendorId ? { vendorBy: vendorId } : {}) }),
        [vendorId],
    );
    const scheduleQueryParams = useMemo(() => ({ page: 1, limit: 200, isDeleted: false, role: "Vendor", lite: 1 }), []);

    const { data: prodRes } = useGetProductsQuery(vendorQueryParams);
    const { data: prodCatRes } = useGetProductCategoriesQuery(vendorQueryParams);
    const { data: blogRes } = useGetBlogsQuery(vendorQueryParams);
    const { data: blogCatRes } = useGetBlogCategoriesQuery(vendorQueryParams);
    const { data: leadRes, isLoading: leadsLoading } = useGetLeadsQuery(vendorQueryParams);
    const { data: schedRes } = useGetSchedulesQuery(scheduleQueryParams);

    const scopeVendorRows = useCallback(
        (res) => {
            const list = extractRows(res).rows.filter((it) => !it?.isDeleted);
            return user ? list.filter((it) => isOwnerOrAssignedVendor(it, user)) : list;
        },
        [user],
    );

    const kpiItems = useMemo(() => {
        const datasets = {
            products: scopeVendorRows(prodRes),
            productCategories: scopeVendorRows(prodCatRes),
            blogs: scopeVendorRows(blogRes),
            blogCategories: scopeVendorRows(blogCatRes),
        };
        return KPI_CONFIG.map(({ key, label, icon, path }) => {
            const items = datasets[key];
            const active = items.filter((it) => it?.isActive !== false).length;
            return { label, icon, path, total: items.length, active, inactive: items.length - active };
        });
    }, [prodRes, prodCatRes, blogRes, blogCatRes, scopeVendorRows]);

    const leads = useMemo(
        () =>
            scopeVendorRows(leadRes)
                .map((row) => {
                    const createdby = resolveUserRef(row.createdby || row.createdBy || row.creator || row.userId, usersMap, row.createdByName || "") || row.createdby || row.createdBy || null;
                    const rowProducts = Array.isArray(row.products) ? row.products : [];
                    return {
                        ...row,
                        createdby,
                        createdBy: createdby,
                        products: rowProducts,
                        quantity: row.quantity ?? rowProducts.reduce((s, p) => s + (Number(p?.quantity) || 1), 0),
                        severity: row.severity || "low",
                    };
                })
                .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)),
        [leadRes, scopeVendorRows, usersMap],
    );

    const leadsByType = useMemo(
        () => Object.fromEntries(LEAD_CONFIG.map(({ key, match }) => [key, leads.filter((l) => match(low(l.category)))])),
        [leads],
    );
    const leadTabs = useMemo(
        () => LEAD_CONFIG.map(({ key, name }) => ({ name, value: key, icon: "Box", count: leadsByType[key]?.length || 0 })),
        [leadsByType],
    );
    const recentLeads = useMemo(() => (leadsByType[leadTab] || []).slice(0, 5), [leadsByType, leadTab]);

    const sideCards = useMemo(() => {
        const website = isLoggedIn ? String(parsedSocial?.website || "").trim() : "";
        const gst = isLoggedIn ? String(parsedSocial?.gst || "").trim() : "";
        const businessItems = [
            website && {
                id: "website",
                title: formatLinkTitle(website, "website", "Website"),
                subtitle: "Website",
                url: /^https?:\/\//i.test(website) ? website : `https://${website}`,
                icon: "Globe",
            },
            gst && { id: "gst", title: gst, subtitle: "GST Registration", icon: "File" },
        ].filter(Boolean);

        const socialItems = isLoggedIn
            ? SOCIAL_HANDLES_CONFIG.reduce((acc, { key, label, icon, bgClass, getHref }) => {
                const val = String(parsedSocial?.[key] || "").trim();
                if (val) acc.push({ id: key, icon, title: formatLinkTitle(val, key, label), bgClass, subtitle: label, url: getHref(val), useFill: true });
                return acc;
            }, [])
            : [];

        const upcomingSchedule = extractRows(schedRes)
            .rows.filter((item) => {
                if (item?.isDeleted || low(item.role) !== "vendor") return false;
                if (low(item.publishStatus) === "published" || item.publishedAt) return false;
                if (!user) return true;
                const effective = item.vendorBy || item.VendorBy ? item : { ...item, vendorBy: item.payload?.vendorBy || item.payload?.VendorBy || null };
                return isOwnerOrAssignedVendor(effective, user);
            })
            .sort((a, b) => new Date(a.scheduledAt || a.date || 0) - new Date(b.scheduledAt || b.date || 0))
            .slice(0, 4)
            .map((item, idx) => {
                const dt = new Date(item.scheduledAt || item.date);
                return {
                    id: item._id || item.id || `sch-${idx}`,
                    day: Number.isNaN(dt.getTime()) ? "--" : String(dt.getDate()),
                    month: Number.isNaN(dt.getTime()) ? "" : dt.toLocaleDateString("en-US", { month: "short" }),
                    title: item.title || "Scheduled Task",
                    subtitle: `${item.category || "Task"} • ${Number.isNaN(dt.getTime()) ? "-" : dt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`,
                };
            });

        const profilePath = isLoggedIn ? "/settings/profile" : null;
        return [
            { title: "Your Business", items: businessItems, emptyText: "No business details added", path: profilePath },
            { title: "Social Handles", items: socialItems, emptyText: "No social handles added", path: profilePath },
            { title: "Upcoming in Scheduler", items: upcomingSchedule, emptyText: "No upcoming scheduler", path: "/scheduler" },
        ];
    }, [isLoggedIn, parsedSocial, schedRes, user]);

    const go = useCallback((path) => path && navigate(path), [navigate]);

    return (
        <Container style={{ height: "calc(100vh - 70px)" }}>
            <div className="flex md-grid-cols-1 sm-grid-cols-1 items-start gap-12 pb-10">
                <div className="w-70 md-w-full sm-w-full grid-cols-1 gap-12">
                    <div
                        className="rounded-10 relative overflow-hidden"
                        style={{
                            height: "400px",
                            background: "radial-gradient(circle at 85% 30%, rgba(99, 102, 241, 0.15) 0%, transparent 60%), #090e18",
                        }}
                    >
                        <div className="flex items-center justify-between px-30 h-full">
                            <div className="w-45 sm-w-full">
                                <h2 className="head-text font-500 text-white uppercase">
                                    Hello , <br /> Good morning
                                </h2>
                                <p className="text-white text-muted font-300 para-text mt-10">
                                    CloudMind has had no valid SOC 2 since 30 Sep addendum.
                                </p>
                                <Button
                                    version="v1"
                                    text="Explore Now"
                                    icon="ChevronRight"
                                    iconPosition="right"
                                    variant="outline"
                                    bg="white"
                                    color="white"
                                    className="mt-28"
                                    onClick={() => go("/location")}
                                />
                            </div>
                            <div className="w-55 sm-hidden relative" style={{ top: 12, left: 30 }}>
                                <OrbitalRadar />
                            </div>
                        </div>
                    </div>
                    <div className="p-10 rounded-5 bg-white grid-cols-1 gap-10">
                        <div className="grid-cols-4 md-grid-cols-2 sm-grid-cols-1 gap-8">
                            {kpiItems.map((item) => (
                                <KpiCard key={item.label} {...item} onClick={() => go(item.path)} />
                            ))}
                        </div>

                        <div>
                            <Tab version="v1" tabs={leadTabs} activeTab={leadTab} onChange={setLeadTab} className="mb-10" />
                            <Table
                                columns={LEAD_COLUMNS_MAP[leadTab] || LEAD_COLUMNS_MAP.enquiry}
                                data={recentLeads}
                                loading={leadsLoading}
                                totalItems={recentLeads.length}
                                itemsPerPage={5}
                                page={1}
                                showControls={false}
                                collapsible={true}
                                maxVisibleColumns={5}
                                minWidth="100%"
                                itemName="leads"
                            />
                        </div>
                    </div>
                </div>

                <div className="w-30 md-w-full sm-w-full grid-cols-1 gap-8">
                    {sideCards.map((card) => (
                        <SideListCard key={card.title} {...card} onCardClick={card.path ? () => go(card.path) : undefined} />
                    ))}
                </div>
            </div>
        </Container>
    );
};

export default memo(VendorDash);
