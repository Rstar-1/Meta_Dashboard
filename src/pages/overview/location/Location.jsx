import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import MainLayout from "../../../components/layout/sections/MainLayout";
import Button from "../../../components/common/Button";
import Badge from "../../../components/common/Badge";
import { Image } from "../../../components/common/Image";
import { getLocationFormFields, isAdminOrDevAdmin, isVendorRole, sanitizeCrudFormData } from "../../../components/forms/sections/CrudForm";
import { getLocationsApi } from "../../../api/endpoints/locationApi";
import { getUsersApi } from "../../../api/endpoints/userApi";
import { useLocations } from "../../../feature/locationSlice";
import { useUsers } from "../../../feature/userSlice";
import { extractRows, isOwnerOrAssignedVendor } from "../../../feature/useCatalogSection";
import { DEFAULT_PAGE, LOCATION_COLUMNS, getSidebarPages } from "../../../utils/apiData";
import { fileToBase64, useCurrentUser } from "../../../utils";

const TILE_LAYERS = [
  ["OpenStreetMap", "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap", subdomains: ["a", "b", "c"], maxZoom: 19 }],
  ["Esri Street", "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", { attribution: "&copy; Esri", maxZoom: 19 }],
  ["Esri Topo", "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}", { attribution: "&copy; Esri", maxZoom: 19 }],
  ["Esri Light", "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", { attribution: "&copy; Esri", maxZoom: 16 }],
];

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
const normId = (v) => String(v?._id?.$oid || v?._id || v?.id || v?.userId || v?.value || v || "").trim().toLowerCase();

const resolveUser = (val, map) => {
  const mapped = map[normId(val)];
  if (val && typeof val === "object" && (val.fullname || val.name || val.email || val.mobile)) {
    return { ...(mapped || {}), ...val, fullname: val.fullname || val.name || mapped?.fullname || "User", avatar: val.avatar || val.image || mapped?.avatar || "", mobile: val.mobile || val.phone || val.email || mapped?.mobile || "" };
  }
  return mapped || null;
};

const createPinIcon = (item, selected) => {
  const avatar =
    item.mapType === "landmark" && item.image
      ? `<img src="${esc(item.image)}" style="width:20px;height:20px;border-radius:50%;object-fit:cover;flex-shrink:0;" />`
      : `<span style="width:8px;height:8px;border-radius:50%;background:${selected ? "#fff" : "#2563eb"};display:inline-block;"></span>`;

  return L.divIcon({
    className: "location-pill-pin",
    html: `<div style="display:inline-flex;align-items:center;gap:6px;padding:${item.mapType === "landmark" ? "3px 10px 3px 4px" : "4px 10px"};border-radius:20px;background:${selected ? "#1e293b" : "#fff"};color:${selected ? "#fff" : "#0f172a"};border:${selected ? "2px solid #fff" : "1px solid #cbd5e1"};box-shadow:0 3px 10px rgba(15,23,42,.22);font:600 11px/1.2 sans-serif;white-space:nowrap;transform:scale(${selected ? 1.08 : 1});">${avatar}<span>${esc(item.pinLabel || item.rating || "Pin")}</span></div>`,
    iconSize: [140, 32],
    iconAnchor: [70, 16],
  });
};

const LocationCard = memo(({ item, isSelected, onSelect }) => (
  <div
    onClick={() => onSelect(item)}
    className={`flex gap-8 p-8 rounded-8 cursor-pointer ${isSelected ? "bg-forth" : "bg-white"}`}
    style={{ borderLeft: `3px solid ${isSelected ? "var(--primary)" : "transparent"}`, transition: "background-color 0.15s ease" }}
  >
    <div className="relative rounded-5 overflow-hidden w-30 h-100px flex-shrink-0">
      <Image src={item.image} alt={item.title} className="w-full h-full" style={{ objectFit: "cover", display: "block" }} />
    </div>
    <div className="w-70 min-w-0">
      <p className="mini-text text-danger font-500">{item.city}</p>
      <h4 className="headmini-text font-500 text-primary line-clamp1 mt-2">{item.title}</h4>
      <p className="mini-text text-gray line-clamp2">{item.address}</p>
      <div className="grid-cols-2 gap-4 mt-4">
        <p className="mini-text text-gray font-400">Longitude: <span className="font-600">{item.lng}</span></p>
        <p className="mini-text text-gray font-400">Latitude: <span className="font-600">{item.lat}</span></p>
      </div>
    </div>
  </div>
));
LocationCard.displayName = "LocationCard";

const LeafletMapCanvas = memo(({ items, selectedItem, focusItem, onSelectMarker }) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;
    const map = L.map(el, { center: [48.858, 2.332], zoom: 13, zoomControl: false });
    const bases = Object.fromEntries(TILE_LAYERS.map(([name, url, opts]) => [name, L.tileLayer(url, opts)]));
    bases.OpenStreetMap.addTo(map);
    L.control.layers(bases, null, { position: "topleft" }).addTo(map);
    mapRef.current = map;

    const refresh = () => map.invalidateSize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(refresh) : null;
    ro?.observe(el);
    window.addEventListener("resize", refresh);
    const timer = setTimeout(refresh, 120);
    return () => {
      clearTimeout(timer);
      ro?.disconnect();
      window.removeEventListener("resize", refresh);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m) => map.removeLayer(m));
    markersRef.current = items
      .filter((it) => Number.isFinite(it.lat) && Number.isFinite(it.lng))
      .map((item) => {
        const marker = L.marker([item.lat, item.lng], { icon: createPinIcon(item, selectedItem?.id === item.id) }).addTo(map);
        marker.on("click", (e) => { L.DomEvent.stopPropagation(e); onSelectMarker(item); });
        return marker;
      });
  }, [items, selectedItem?.id, onSelectMarker]);

  useEffect(() => {
    const map = mapRef.current;
    if (map && focusItem && Number.isFinite(focusItem.lat) && Number.isFinite(focusItem.lng)) {
      map.flyTo([focusItem.lat, focusItem.lng], Math.max(map.getZoom(), 14), { duration: 0.7 });
    }
  }, [focusItem]);

  const handleFitView = useCallback(() => {
    const map = mapRef.current;
    const valid = items.filter((it) => Number.isFinite(it.lat) && Number.isFinite(it.lng));
    if (map && valid.length) map.fitBounds(L.latLngBounds(valid.map((it) => [it.lat, it.lng])), { padding: [48, 48], maxZoom: 15 });
  }, [items]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div ref={containerRef} style={{ position: "absolute", inset: 0, zIndex: 1 }} />
      {selectedItem && (
        <div className="bg-white rounded-10 p-10 d-shadow border-ec flex items-center gap-10" style={{ position: "absolute", left: 14, bottom: 14, maxWidth: 320, zIndex: 500 }}>
          <Image src={selectedItem.image} alt={selectedItem.title} style={{ width: 52, height: 52, borderRadius: 8, objectFit: "cover", flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <div className="flex items-center gap-6">
              <Badge size="sm" theme="info" text={selectedItem.city} />
              <span className="mini-text font-600 text-dark">★ {Number(selectedItem.rating || 4.5).toFixed(1)}</span>
            </div>
            <p className="mini-text font-600 text-dark line-clamp1 mt-4">{selectedItem.title}</p>
            <p className="mini-text text-gray line-clamp1">{selectedItem.address}</p>
          </div>
        </div>
      )}
      <div className="flex flex-column gap-6" style={{ position: "absolute", right: 12, bottom: 14, zIndex: 500 }}>
        <Button version="icon" bg="white" color="dark" icon="Send" title="Fit pins" onClick={handleFitView} className="d-shadow border-ec" />
        <div className="bg-white rounded-10 d-shadow border-ec flex flex-column overflow-hidden">
          <Button version="icon" bg="white" color="dark" icon="Plus" title="Zoom in" onClick={() => mapRef.current?.zoomIn()} />
          <div className="bordt" />
          <Button version="icon" bg="white" color="dark" icon="Minus" title="Zoom out" onClick={() => mapRef.current?.zoomOut()} />
        </div>
      </div>
    </div>
  );
});
LeafletMapCanvas.displayName = "LeafletMapCanvas";

const Location = () => {
  const { user: currentUser, role: currentRole } = useCurrentUser();
  const userRole = currentUser || currentRole;
  const isPrivilegedAdmin = useMemo(() => isAdminOrDevAdmin(userRole), [userRole]);
  const isVendor = useMemo(() => !isPrivilegedAdmin && isVendorRole(userRole), [isPrivilegedAdmin, userRole]);

  const { locations, total, loading, getLocations, addLocation, editLocation, removeLocation, bulkRemoveLocations } = useLocations();
  const { users: usersList, getUsers } = useUsers();

  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [focusItem, setFocusItem] = useState(null);
  const [selectedRole, setSelectedRole] = useState("Vendor");
  const [allUsers, setAllUsers] = useState([]);
  const [tabCounts, setTabCounts] = useState({});

  const pageConfig = useMemo(() => {
    const pages = isPrivilegedAdmin ? DEFAULT_PAGE : getSidebarPages(userRole);
    return pages.find((p) => p.path === "/location") || DEFAULT_PAGE.find((p) => p.path === "/location") || {};
  }, [isPrivilegedAdmin, userRole]);

  useEffect(() => {
    let active = true;
    getUsers({ isDeleted: false, limit: 500 }).catch(() => { });
    getUsersApi({ isDeleted: false, limit: 500 })
      .then((res) => { if (active) setAllUsers(extractRows(res).rows); })
      .catch(() => { });
    return () => { active = false; };
  }, [getUsers]);

  const combinedUsers = useMemo(() => {
    const map = new Map();
    [...allUsers, ...usersList, ...(currentUser ? [currentUser] : [])].forEach((u) => {
      const k = normId(u);
      if (k && !map.has(k)) map.set(k, u);
    });
    return Array.from(map.values());
  }, [allUsers, usersList, currentUser]);

  const usersMap = useMemo(() => {
    const map = {};
    combinedUsers.forEach((u) => {
      const entry = { ...u, fullname: u.fullname || u.name || "User", avatar: u.avatar || u.image || "", mobile: u.mobile || u.phone || u.email || "" };
      [u?._id?.$oid, u?._id, u?.id, u?.userId, u?.email].filter(Boolean).forEach((k) => { map[String(k).trim().toLowerCase()] = entry; });
    });
    return map;
  }, [combinedUsers]);

  const vendorOptions = useMemo(
    () => combinedUsers
      .filter((u) => String(u?.roleId?.rolename || u?.rolename || u?.role || "").toLowerCase().includes("vendor"))
      .map((u) => ({ label: `${u.fullname || u.name || "Vendor"}${u.mobile ? ` (${u.mobile})` : ""}`, value: String(u?._id?.$oid || u?._id || u?.id || "").trim() }))
      .filter((o) => Boolean(o.value)),
    [combinedUsers],
  );

  const refreshCounts = useCallback(() => {
    Promise.allSettled([
      getLocationsApi({ limit: isPrivilegedAdmin ? 100 : 500, isDeleted: false }),
      getLocationsApi({ limit: isPrivilegedAdmin ? 100 : 500, isDeleted: true }),
    ]).then(([activeRes, trashRes]) => {
      const countOf = (r) => {
        if (r.status !== "fulfilled") return 0;
        const { rows: list, total: t } = extractRows(r.value);
        return isPrivilegedAdmin ? t : list.filter((it) => isOwnerOrAssignedVendor(it, currentUser)).length;
      };
      const activeCount = countOf(activeRes);
      setTabCounts({ all: activeCount, document: activeCount, trash: countOf(trashRes) });
    });
  }, [isPrivilegedAdmin, currentUser]);

  useEffect(() => { refreshCounts(); }, [refreshCounts]);

  const handleFetch = useCallback(
    async (params = {}) => {
      const isTableTab = activeTab === "document" || activeTab === "trash";
      const q = { ...params, page: isTableTab && isPrivilegedAdmin ? params.page || 1 : 1, limit: isTableTab && isPrivilegedAdmin ? params.limit || 10 : 500 };
      const res = await getLocations(q);
      if (!searchQuery.trim() && q.isActive === undefined) {
        const cnt = isPrivilegedAdmin ? Number(res?.total ?? 0) : (Array.isArray(res?.items) ? res.items.filter((r) => isOwnerOrAssignedVendor(r, currentUser)).length : 0);
        setTabCounts((prev) => ({ ...prev, ...(activeTab === "trash" ? { trash: cnt } : { all: cnt, document: cnt }) }));
      }
    },
    [activeTab, isPrivilegedAdmin, getLocations, searchQuery, currentUser],
  );

  const rows = useMemo(() => {
    const mapped = (Array.isArray(locations) ? locations : []).map((loc) => ({
      ...loc,
      createdby: resolveUser(loc.createdby || loc.createdBy, usersMap) || loc.createdby || loc.createdBy || null,
      vendorBy: resolveUser(loc.vendorBy || loc.VendorBy, usersMap) || loc.vendorBy || loc.VendorBy || null,
    }));
    return isPrivilegedAdmin ? mapped : mapped.filter((r) => isOwnerOrAssignedVendor(r, currentUser));
  }, [locations, usersMap, isPrivilegedAdmin, currentUser]);

  const mapRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return q ? rows.filter((it) => [it.title, it.city, it.address, it.pinLabel].some((v) => String(v || "").toLowerCase().includes(q))) : rows;
  }, [rows, searchQuery]);

  const selectedItem = useMemo(() => mapRows.find((it) => it.id === selectedId) || mapRows[0] || null, [mapRows, selectedId]);

  const sidebarItems = useMemo(
    () => (pageConfig.LayoutSidebar || []).map((s) => ({
      ...s,
      count: s.name === "Vendor"
        ? rows.filter((r) => Boolean(r.vendorBy || r.VendorBy)).length
        : (tabCounts.all ?? rows.length),
    })),
    [pageConfig.LayoutSidebar, rows, tabCounts.all],
  );

  const tabs = useMemo(() => {
    const sidebarCfg = (pageConfig.LayoutSidebar || []).find((s) => String(s.name).toLowerCase() === selectedRole.toLowerCase()) || pageConfig.LayoutSidebar?.[0];
    return (sidebarCfg?.LayoutTabs || pageConfig.LayoutTabs || []).map((t) => {
      const val = String(t.value || t.name || "all").toLowerCase();
      return { ...t, value: val, count: tabCounts[val] ?? 0 };
    });
  }, [pageConfig, selectedRole, tabCounts]);

  const handleSidebarClick = useCallback(
    (item) => {
      const nextName = item?.name || "Vendor";
      setSelectedRole(nextName);
      const nextTabs = item?.LayoutTabs || [];
      if (nextTabs.length && !nextTabs.some((t) => String(t.value || t.name).toLowerCase() === activeTab)) {
        setActiveTab(String(nextTabs[0].value || nextTabs[0].name || "all").toLowerCase());
      }
    },
    [activeTab],
  );

  const visibleColumns = useMemo(
    () => (isPrivilegedAdmin ? LOCATION_COLUMNS : LOCATION_COLUMNS.filter((c) => c?.accessor !== "vendorBy" && String(c?.header || "").trim().toLowerCase() !== "vendor")),
    [isPrivilegedAdmin],
  );

  const handleSelectItem = useCallback((item) => { setSelectedId(item.id); setFocusItem(item); }, []);
  const handleSearch = useCallback((v) => setSearchQuery(typeof v === "string" ? v : v?.target?.value ?? ""), []);

  const transformPayload = useCallback(
    async (_formData, { editingItem, basePayload }) => {
      const cleaned = sanitizeCrudFormData(basePayload, { userRole, isEditing: Boolean(editingItem) });
      const rawImg = Array.isArray(cleaned.image) ? cleaned.image[0] : cleaned.image;
      cleaned.image = rawImg instanceof File || rawImg instanceof Blob
        ? await fileToBase64(rawImg)
        : typeof rawImg === "string" ? rawImg.trim() : rawImg?.url || rawImg?.src || "";
      cleaned.lat = Number(cleaned.lat ?? 48.8584);
      cleaned.lng = Number(cleaned.lng ?? 2.2945);
      const creatorId = currentUser?._id?.$oid || currentUser?._id || currentUser?.id || currentUser?.userId || "";
      if (!editingItem && !cleaned.createdBy && creatorId) cleaned.createdBy = creatorId;
      const v = cleaned.vendorBy ?? cleaned.VendorBy;
      const vId = v && typeof v === "object" ? String(v._id?.$oid || v._id || v.id || v.value || "").trim() : String(v || "").trim();
      if (vId && vId !== "[object Object]") cleaned.vendorBy = vId;
      else if (editingItem) { cleaned.vendorBy = null; delete cleaned.VendorBy; }
      else { delete cleaned.vendorBy; delete cleaned.VendorBy; }
      return cleaned;
    },
    [userRole, currentUser],
  );

  const handleAdd = useCallback(async (payload) => { const r = await addLocation(payload); refreshCounts(); if (r?.id) handleSelectItem(r); return r; }, [addLocation, refreshCounts, handleSelectItem]);
  const handleEdit = useCallback(async (id, payload) => { const r = await editLocation(id, payload); refreshCounts(); return r; }, [editLocation, refreshCounts]);
  const handleDelete = useCallback(async (id, permanent = false) => { const r = await removeLocation(id, permanent); refreshCounts(); return r; }, [removeLocation, refreshCounts]);
  const handleBulkDelete = useCallback(async (d) => { const r = await bulkRemoveLocations(d); refreshCounts(); return r; }, [bulkRemoveLocations, refreshCounts]);
  const formFields = useCallback(({ editingItem }) => getLocationFormFields({ editingLocation: editingItem, vendorOptions, userRole }), [vendorOptions, userRole]);

  return (
    <MainLayout
      entityName="Location"
      itemName="locations"
      pageConfig={pageConfig}
      sidebarItems={sidebarItems}
      selectedSidebarItem={selectedRole}
      onSidebarItemClick={handleSidebarClick}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      filterDescription="Search locations by city, landmark, or address"
      filterFields={[{ type: "input", label: "Search Locations", placeholder: "City, landmark, or address...", value: searchQuery, onChange: handleSearch }]}
      hasActiveFilters={Boolean(searchQuery)}
      onClearAllFilters={() => setSearchQuery("")}
      columns={visibleColumns}
      data={mapRows}
      total={isPrivilegedAdmin ? total : mapRows.length}
      loading={loading}
      searchQuery={searchQuery}
      onSearchChange={handleSearch}
      maxVisibleColumns={7}
      formFields={formFields}
      transformPayload={transformPayload}
      showAddButton={!isVendor}
      onFetch={handleFetch}
      onAdd={handleAdd}
      onEdit={handleEdit}
      onDelete={handleDelete}
      onBulkDelete={handleBulkDelete}
    >
      {activeTab === "all" && (
        <div className="w-full flex items-start gap-12 overflow-hidden" style={{ height: "calc(100vh - 196px)", minHeight: 420 }}>
          <div className="w-30 md-w-full bordr h-full overflow-y-auto">
            <div className="grid-cols-1 gap-6">
              {mapRows.map((item) => (
                <LocationCard key={item.id} item={item} isSelected={selectedItem?.id === item.id} onSelect={handleSelectItem} />
              ))}
            </div>
            {mapRows.length === 0 && <div className="p-20 text-center"><p className="small-text text-gray">No locations found.</p></div>}
          </div>
          <div className="w-70 md-w-full h-full">
            <LeafletMapCanvas items={mapRows} selectedItem={selectedItem} focusItem={focusItem} onSelectMarker={handleSelectItem} />
          </div>
        </div>
      )}
    </MainLayout>
  );
};

export default memo(Location);
