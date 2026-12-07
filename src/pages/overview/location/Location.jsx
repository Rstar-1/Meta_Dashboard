import { memo, useCallback, useMemo, useState } from "react";
import MainLayout from "../../../components/layout/sections/MainLayout";
import Button from "../../../components/common/Button";
import Badge from "../../../components/common/Badge";
import Icon from "../../../components/common/Icon";
import { showToast } from "../../../utils";

const CATEGORY_PILLS = [
  { label: "All", value: "all", icon: null },
  { label: "Water activities", value: "water", icon: "Globe" },
  { label: "Entry tickets", value: "tickets", icon: "Receipt" },
  { label: "Guided tours", value: "tours", icon: "MapPin" },
  { label: "Landmarks", value: "landmarks", icon: "Building" },
];

const INITIAL_LOCATIONS = [
  {
    id: "loc-1",
    city: "Paris",
    title: "Paris: Seine River Sightseeing Evening Cruise with Champagne",
    duration: "1 hour • Audio guide",
    rating: 4.5,
    reviews: 341,
    price: 43,
    oldPrice: null,
    category: "water",
    image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=240&q=80",
    pinLabel: "4.5",
    mapType: "pill",
    x: 42,
    y: 44,
    address: "Port de la Bourdonnais, Paris",
  },
  {
    id: "loc-2",
    city: "Paris",
    title: "Seine River Sightseeing Guided Cruise Vedettes du Pont Neuf",
    duration: "1 hour • Live guide",
    rating: 4.2,
    reviews: 55,
    price: 19,
    oldPrice: null,
    category: "water",
    image: "https://images.unsplash.com/photo-1499856871958-5b9627545d1a?auto=format&fit=crop&w=240&q=80",
    pinLabel: "Pont Neuf",
    mapType: "landmark",
    x: 62,
    y: 74,
    address: "Square du Vert-Galant, Pont Neuf",
  },
  {
    id: "loc-3",
    city: "Paris",
    title: "Sainte-Chapelle Small Group Guided Tour",
    duration: "1.5 hours • Skip the line • Small group",
    rating: 4.7,
    reviews: 174,
    price: 102,
    oldPrice: null,
    category: "tours",
    image: "https://images.unsplash.com/photo-1549144511-f099e773c147?auto=format&fit=crop&w=240&q=80",
    pinLabel: "4.7",
    mapType: "pill",
    x: 22,
    y: 52,
    address: "10 Bd du Palais, Île de la Cité",
  },
  {
    id: "loc-4",
    city: "Paris",
    title: "Louvre Museum Tour Mona Lisa & Iconic Masterpieces",
    duration: "2 - 3 hours • Skip the line",
    rating: 4.7,
    reviews: 5873,
    price: 95,
    oldPrice: 112,
    category: "tickets",
    image: "https://images.unsplash.com/photo-1565099824688-e93eb20fe622?auto=format&fit=crop&w=240&q=80",
    pinLabel: "Louvre Museum",
    mapType: "landmark",
    x: 38,
    y: 48,
    address: "Rue de Rivoli, 75001 Paris",
  },
  {
    id: "loc-5",
    city: "Paris",
    title: "Paris: Louvre Museum Entry & Seine River Cruise with Photos",
    duration: "2 hours • Combo pass",
    rating: 3.9,
    reviews: 37,
    price: 72,
    oldPrice: 80,
    category: "tickets",
    image: "https://images.unsplash.com/photo-1511739001486-6bfe10ce785f?auto=format&fit=crop&w=240&q=80",
    pinLabel: "Conciergerie",
    mapType: "landmark",
    x: 78,
    y: 82,
    address: "2 Bd du Palais, Paris",
  },
  {
    id: "loc-6",
    city: "Paris",
    title: "Palais-Royal Gardens & Cour d'Honneur Architecture Walk",
    duration: "1.5 hours • Local historian",
    rating: 4.8,
    reviews: 218,
    price: 38,
    oldPrice: null,
    category: "landmarks",
    image: "https://images.unsplash.com/photo-1550340499-a6c60fc8287c?auto=format&fit=crop&w=240&q=80",
    pinLabel: "Palais-Royal",
    mapType: "landmark",
    x: 49,
    y: 23,
    address: "8 Rue de Montpensier, Paris",
  },
];

const CLUSTER_MARKERS = [
  { id: "c1", label: "2", x: 26, y: 27 },
  { id: "c2", label: "4", x: 39, y: 31 },
  { id: "c3", label: "7", x: 27, y: 42 },
  { id: "c4", label: "2", x: 54, y: 39 },
  { id: "c5", label: "4.5", icon: "Customers", x: 60, y: 50 },
  { id: "c6", label: "4.0", icon: "Building", x: 70, y: 33 },
  { id: "c7", label: "4.8", icon: "Customers", x: 92, y: 47 },
];

const ADD_FORM_FIELDS = [
  { name: "city", label: "City / Area", type: "text", defaultValue: "Paris", validation: { required: true } },
  { name: "title", label: "Location / Activity Title", type: "text", placeholder: "e.g. Eiffel Tower Summit Pass", validation: { required: true } },
  { name: "address", label: "Street Address", type: "text", placeholder: "e.g. Champ de Mars, Paris" },
  {
    name: "category",
    label: "Category",
    type: "select",
    options: CATEGORY_PILLS.filter((c) => c.value !== "all").map(({ label, value }) => ({ label, value })),
    defaultValue: "landmarks",
  },
  { name: "duration", label: "Duration / Info", type: "text", defaultValue: "1.5 hours • Guided" },
  { name: "price", label: "Price ($)", type: "number", defaultValue: 45, validation: { required: true } },
  { name: "rating", label: "Rating (1-5)", type: "number", defaultValue: 4.6 },
  { name: "image", label: "Thumbnail Image URL", type: "text", placeholder: "https://..." },
];

const LocationCard = memo(({ item, isSelected, isFavorite, onSelect, onToggleFavorite }) => {
  const handleSelect = useCallback(() => onSelect(item.id), [onSelect, item.id]);
  const handleFav = useCallback(
    (e) => {
      e.stopPropagation();
      onToggleFavorite(item.id);
    },
    [onToggleFavorite, item.id],
  );

  return (
    <div
      onClick={handleSelect}
      className={`flex gap-12 p-12 bordb cursor-pointer ${isSelected ? "bg-forth" : "bg-white"}`}
      style={{
        transition: "background-color 0.15s ease",
        borderLeft: isSelected ? "3px solid var(--primary)" : "3px solid transparent",
      }}
    >
      <div className="relative rounded-10 overflow-hidden bg-tertiary" style={{ width: 92, height: 92, flexShrink: 0 }}>
        <img
          src={item.image}
          alt={item.title}
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
        <button
          type="button"
          onClick={handleFav}
          title={isFavorite ? "Remove from favorites" : "Save location"}
          className="bg-white rounded-full d-shadow flex items-center justify-center cursor-pointer"
          style={{
            position: "absolute",
            top: 6,
            right: 6,
            width: 24,
            height: 24,
            border: "none",
            padding: 0,
            color: isFavorite ? "var(--danger)" : "var(--gray)",
          }}
        >
          <Icon name="Heart" width="12" height="12" fill={isFavorite ? "var(--danger)" : "none"} />
        </button>
      </div>

      <div className="flex flex-column justify-between" style={{ flex: 1, minWidth: 0 }}>
        <div>
          <p className="mini-text text-gray font-500">{item.city}</p>
          <h4 className="small-text font-600 text-dark line-clamp2 mt-2" style={{ lineHeight: 1.3 }}>
            {item.title}
          </h4>
          <p className="mini-text text-gray mt-4 line-clamp1">{item.duration}</p>
        </div>

        <div className="flex items-center justify-between gap-8 mt-6">
          <div className="flex items-center gap-4 mini-text">
            <span className="font-600 text-dark">{Number(item.rating || 4.5).toFixed(1)}</span>
            <Icon name="Star" width="11" height="11" color="#f59e0b" />
            <span className="text-gray">({Number(item.reviews || 0).toLocaleString()})</span>
          </div>
          <div className="flex items-center gap-6 mini-text">
            <span className="text-gray">From</span>
            {item.oldPrice && (
              <span className="text-gray" style={{ textDecoration: "line-through" }}>
                ${item.oldPrice}
              </span>
            )}
            <strong className="small-text font-700" style={{ color: item.oldPrice ? "var(--danger)" : "var(--dark)" }}>
              ${item.price}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
});
LocationCard.displayName = "LocationCard";

const StreetMapCanvas = memo(({ items, selectedItem, zoom, onZoomIn, onZoomOut, onResetView, onSelectMarker, onCloseMap }) => {
  return (
    <div
      className="relative overflow-hidden h-full"
      style={{
        minHeight: 540,
        backgroundColor: "#f3efe6",
        userSelect: "none",
      }}
    >
      {/* Zoomable vector street & river backdrop */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${zoom})`,
          transformOrigin: "center center",
          transition: "transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      >
        <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" style={{ width: "100%", height: "100%", display: "block" }}>
          <rect width="800" height="600" fill="#f5f1e6" />
          {/* Parks & gardens */}
          <polygon points="335,120 390,115 395,180 340,185" fill="#d7ebc2" />
          <polygon points="60,260 220,285 205,365 45,335" fill="#d7ebc2" />
          <polygon points="480,195 540,190 545,245 485,250" fill="#e4edd5" />
          {/* Major blocks */}
          <g fill="#ebe6d8">
            <rect x="80" y="60" width="120" height="80" rx="4" />
            <rect x="230" y="55" width="95" height="90" rx="4" />
            <rect x="430" y="75" width="135" height="95" rx="4" />
            <rect x="600" y="65" width="140" height="105" rx="4" />
            <rect x="315" y="210" width="150" height="90" rx="4" />
            <rect x="520" y="265" width="160" height="85" rx="4" />
            <rect x="110" y="425" width="150" height="110" rx="4" />
            <rect x="310" y="445" width="160" height="105" rx="4" />
          </g>
          {/* River Seine */}
          <path
            d="M -20 305 Q 180 355 360 395 T 720 485 L 820 520 L 820 565 L 700 530 Q 480 465 340 432 Q 160 392 -20 350 Z"
            fill="#9fd5f2"
          />
          <path d="M 480 442 Q 565 440 625 478 Q 570 495 495 472 Z" fill="#f5f1e6" stroke="#9fd5f2" strokeWidth="3" />
          {/* Street grid */}
          <g stroke="#ffffff" strokeWidth="5" fill="none">
            <line x1="0" y1="90" x2="800" y2="170" />
            <line x1="0" y1="205" x2="800" y2="295" />
            <line x1="180" y1="0" x2="110" y2="600" />
            <line x1="340" y1="0" x2="290" y2="600" />
            <line x1="510" y1="0" x2="455" y2="600" />
            <line x1="680" y1="0" x2="635" y2="600" />
          </g>
          <g stroke="#f8d288" strokeWidth="7" fill="none" opacity="0.85">
            <line x1="120" y1="0" x2="620" y2="600" />
            <line x1="0" y1="275" x2="800" y2="385" />
          </g>
          {/* District street labels */}
          <g fill="#948e80" fontSize="11" fontFamily="sans-serif" fontWeight="600">
            <text x="150" y="135">Rue Saint-Honoré</text>
            <text x="415" y="165">Rue de Richelieu</text>
            <text x="585" y="235">Les Halles</text>
            <text x="455" y="340">Rue de Rivoli</text>
            <text x="375" y="458">Seine</text>
          </g>
        </svg>

        {/* Cluster bubbles */}
        {CLUSTER_MARKERS.map((cl) => (
          <div
            key={cl.id}
            className="bg-white rounded-20 d-shadow px-8 py-4 mini-text font-600 text-dark flex items-center gap-4"
            style={{
              position: "absolute",
              left: `${cl.x}%`,
              top: `${cl.y}%`,
              transform: "translate(-50%, -50%)",
              border: "1px solid #e2e8f0",
            }}
          >
            {cl.icon && <Icon name={cl.icon} width="11" height="11" color="var(--dark)" />}
            <span>{cl.label}</span>
          </div>
        ))}

        {/* Interactive Location Pins */}
        {items.map((item) => {
          const isSelected = selectedItem?.id === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectMarker(item.id)}
              className="d-shadow cursor-pointer flex items-center gap-6"
              style={{
                position: "absolute",
                left: `${item.x}%`,
                top: `${item.y}%`,
                transform: `translate(-50%, -50%) scale(${isSelected ? 1.08 : 1})`,
                zIndex: isSelected ? 15 : 5,
                backgroundColor: isSelected ? "var(--secondary)" : "#ffffff",
                color: isSelected ? "#ffffff" : "var(--dark)",
                border: isSelected ? "2px solid #ffffff" : "1px solid #e2e8f0",
                borderRadius: 20,
                padding: item.mapType === "landmark" ? "4px 10px 4px 4px" : "4px 10px",
                transition: "transform 0.15s ease, background-color 0.15s ease",
              }}
            >
              {item.mapType === "landmark" ? (
                <img
                  src={item.image}
                  alt={item.pinLabel}
                  style={{ width: 22, height: 22, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
                />
              ) : (
                <Icon name="Customers" width="11" height="11" color={isSelected ? "#ffffff" : "var(--dark)"} />
              )}
              <span className="mini-text font-600" style={{ whiteSpace: "nowrap" }}>
                {item.pinLabel || `${item.rating}`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Top-right Close map button */}
      <div style={{ position: "absolute", top: 12, right: 12, zIndex: 20 }}>
        <Button
          version="v2"
          bg="white"
          color="dark"
          icon="Close"
          iconPosition="right"
          text="Close map"
          onClick={onCloseMap}
          className="d-shadow border-ec"
        />
      </div>

      {/* Selected Pin Preview Card */}
      {selectedItem && (
        <div
          className="bg-white rounded-10 p-10 d-shadow border-ec flex items-center gap-10"
          style={{
            position: "absolute",
            left: 14,
            bottom: 14,
            maxWidth: 320,
            zIndex: 20,
          }}
        >
          <img
            src={selectedItem.image}
            alt={selectedItem.title}
            style={{ width: 54, height: 54, borderRadius: 8, objectFit: "cover", flexShrink: 0 }}
          />
          <div style={{ minWidth: 0 }}>
            <div className="flex items-center gap-6">
              <Badge size="sm" theme="info" text={selectedItem.city} />
              <span className="mini-text font-600 text-dark">★ {Number(selectedItem.rating).toFixed(1)}</span>
            </div>
            <p className="mini-text font-600 text-dark line-clamp1 mt-4">{selectedItem.title}</p>
            <p className="mini-text text-gray line-clamp1">{selectedItem.address}</p>
          </div>
        </div>
      )}

      {/* Bottom-right Zoom & Center controls */}
      <div
        className="flex flex-column gap-6"
        style={{ position: "absolute", right: 12, bottom: 14, zIndex: 20 }}
      >
        <Button version="icon" bg="white" color="dark" icon="Send" title="Reset center" onClick={onResetView} className="d-shadow border-ec" />
        <div className="bg-white rounded-10 d-shadow border-ec flex flex-column overflow-hidden">
          <Button version="icon" bg="white" color="dark" icon="Plus" title="Zoom in" onClick={onZoomIn} />
          <div className="bordt" />
          <Button version="icon" bg="white" color="dark" icon="Minus" title="Zoom out" onClick={onZoomOut} />
        </div>
      </div>
    </div>
  );
});
StreetMapCanvas.displayName = "StreetMapCanvas";

const Location = () => {
  const [locations, setLocations] = useState(INITIAL_LOCATIONS);
  const [activeTab, setActiveTab] = useState("all");
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState(INITIAL_LOCATIONS[0].id);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [showMap, setShowMap] = useState(true);
  const [zoom, setZoom] = useState(1);

  const tabs = useMemo(
    () => [
      { name: "All Locations", value: "all", count: locations.length },
      { name: "Saved Favorites", value: "favorites", count: favoriteIds.length },
    ],
    [locations.length, favoriteIds.length],
  );

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return locations.filter((item) => {
      if (activeTab === "favorites" && !favoriteIds.includes(item.id)) return false;
      if (activeCategory !== "all" && item.category !== activeCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        (item.address || "").toLowerCase().includes(q)
      );
    });
  }, [locations, activeTab, favoriteIds, activeCategory, searchQuery]);

  const selectedItem = useMemo(
    () => filteredLocations.find((it) => it.id === selectedId) || filteredLocations[0] || null,
    [filteredLocations, selectedId],
  );

  const toggleFavorite = useCallback((id) => {
    setFavoriteIds((prev) => (prev.includes(id) ? prev.filter((fid) => fid !== id) : [...prev, id]));
  }, []);

  const handleClearFilters = useCallback(() => {
    setActiveCategory("all");
    setSearchQuery("");
  }, []);

  const handleAddLocation = useCallback(async (payload) => {
    const id = `loc-${Date.now()}`;
    const nextItem = {
      id,
      city: payload.city || "Paris",
      title: payload.title,
      address: payload.address || payload.city || "City Center",
      duration: payload.duration || "1.5 hours",
      category: payload.category || "landmarks",
      price: Number(payload.price) || 45,
      rating: Number(payload.rating) || 4.5,
      reviews: 1,
      image:
        typeof payload.image === "string" && payload.image.trim()
          ? payload.image.trim()
          : "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=240&q=80",
      pinLabel: String(payload.price ? `$${payload.price}` : payload.rating || "4.5"),
      mapType: "pill",
      x: 30 + (Math.floor(Math.random() * 45)),
      y: 25 + (Math.floor(Math.random() * 50)),
    };
    setLocations((prev) => [nextItem, ...prev]);
    setSelectedId(id);
    showToast(`Added "${nextItem.title}" to map`, "success");
  }, []);

  const filterFields = useMemo(
    () => [
      {
        type: "input",
        label: "Search Locations",
        placeholder: "City, landmark, or activity...",
        value: searchQuery,
        onChange: (val) => setSearchQuery(typeof val === "string" ? val : val?.target?.value ?? ""),
      },
      {
        type: "select",
        label: "Category",
        options: CATEGORY_PILLS.map(({ label, value }) => ({ label, value })),
        value: activeCategory,
        onChange: (val) => setActiveCategory(typeof val === "string" ? val : val?.value || "all"),
      },
    ],
    [searchQuery, activeCategory],
  );

  const quickAction = useMemo(
    () => (
      <div className="flex items-center gap-8">
        <Button
          version="v2"
          variant="outline"
          border="primary"
          color="primary"
          icon="Map"
          text={showMap ? "Hide Map" : "Show Map"}
          onClick={() => setShowMap((s) => !s)}
        />
      </div>
    ),
    [showMap],
  );

  const handleZoomIn = useCallback(() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2)))), []);
  const handleZoomOut = useCallback(() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2)))), []);
  const handleResetView = useCallback(() => setZoom(1), []);

  return (
    <MainLayout
      entityName="Location"
      itemName="locations"
      showSidebar={false}
      headerIcon="MapPin"
      headerTitle="Location & Map Explorer"
      headerSub="Browse curated destinations, water activities, guided tours, and live map pins"
      quickAction={quickAction}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      filterDescription="Filter locations by category, saved status, or search keywords"
      filterFields={filterFields}
      showStatusFilter={false}
      hasActiveFilters={Boolean(searchQuery || activeCategory !== "all")}
      onClearAllFilters={handleClearFilters}
      showTable={false}
      showCards={false}
      onAdd={handleAddLocation}
      formFields={ADD_FORM_FIELDS}
    >
      <div className="bg-white border-ec rounded-10 d-shadow overflow-hidden">
        <div
          className={showMap ? "grid-cols-12 md-grid-cols-1 sm-grid-cols-1" : "grid-cols-1"}
          style={{ minHeight: 540 }}
        >
          {/* Left Cards List + Filter Pills */}
          <div
            className="flex flex-column h-full bordr"
            style={{
              gridColumn: showMap ? "span 5 / span 5" : undefined,
              maxHeight: showMap ? 600 : undefined,
            }}
          >
            <div className="flex items-center gap-8 px-12 py-10 bordb overflow-x-auto" style={{ whiteSpace: "nowrap" }}>
              {CATEGORY_PILLS.map((pill) => {
                const active = activeCategory === pill.value;
                return (
                  <button
                    key={pill.value}
                    type="button"
                    onClick={() => setActiveCategory(pill.value)}
                    className={`px-12 py-6 rounded-20 mini-text font-500 cursor-pointer flex items-center gap-6 ${
                      active ? "bg-secondary text-white" : "bg-white text-dark border-ec"
                    }`}
                  >
                    {pill.icon && <Icon name={pill.icon} width="12" height="12" />}
                    <span>{pill.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="overflow-y-auto" style={{ flex: 1 }}>
              <div className={showMap ? "grid-cols-1" : "grid-cols-3 md-grid-cols-2 sm-grid-cols-1"}>
                {filteredLocations.map((item) => (
                  <LocationCard
                    key={item.id}
                    item={item}
                    isSelected={selectedItem?.id === item.id}
                    isFavorite={favoriteIds.includes(item.id)}
                    onSelect={setSelectedId}
                    onToggleFavorite={toggleFavorite}
                  />
                ))}
              </div>
              {filteredLocations.length === 0 && (
                <div className="p-20 text-center">
                  <p className="small-text text-gray">No locations match the current filter.</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Map Canvas */}
          {showMap && (
            <div style={{ gridColumn: "span 7 / span 7" }}>
              <StreetMapCanvas
                items={filteredLocations}
                selectedItem={selectedItem}
                zoom={zoom}
                onZoomIn={handleZoomIn}
                onZoomOut={handleZoomOut}
                onResetView={handleResetView}
                onSelectMarker={setSelectedId}
                onCloseMap={() => setShowMap(false)}
              />
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

export default memo(Location);
