import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import MainLayout from "../../components/layout/sections/MainLayout";
import Image from "../../components/common/Image";
import Button from "../../components/common/Button";
import { getGitHubMediaProxyUrl, resolveImagePath } from "../../utils/imageResolver";
import { useLocationCrud } from "../../components/forms/sections/CrudForm";

const FALLBACK_THUMB =
  "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='100%25' height='100%25' fill='%23f1f5f9'/%3E%3Cpath d='M40 20c-8.8 0-16 7.2-16 16 0 11 16 26 16 26s16-15 16-26c0-8.8-7.2-16-16-16zm0 21.5a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11z' fill='%2394a3b8'/%3E%3C/svg%3E";

const getMapMedia = (rawImage) => {
  const src = resolveImagePath(rawImage);
  return { src, proxy: getGitHubMediaProxyUrl(src) };
};

const MapThumb = ({ image, alt = "", size = 24, radius = 4 }) => {
  const { src, proxy } = getMapMedia(image);
  if (!src) {
    return <span className="bg-primary rounded-20" style={{ width: size, height: size, flexShrink: 0, display: "inline-block" }} />;
  }
  return (
    <img
      src={src}
      data-proxy-src={proxy || undefined}
      alt={alt}
      referrerPolicy="no-referrer"
      style={{ width: size, height: size, objectFit: "cover", borderRadius: radius, flexShrink: 0, display: "block" }}
    />
  );
};

const MapOverlayCard = React.memo(({ location }) => (
  <div className="bg-white rounded-5 p-8 flex items-center gap-10 d-shadow border-ec" style={{ position: "absolute", left: 14, bottom: 14, maxWidth: 310, zIndex: 500 }}>
    {location.image && (
      <Image src={location.image} alt={location.title || ""} fallback={FALLBACK_THUMB} loading="eager" className="rounded-5 object-cover" style={{ width: 60, height: 60, flexShrink: 0 }} />
    )}
    <div className="w-75" style={{ minWidth: 0 }}>
      <div className="flex items-center gap-6">
        <p className="mini-text font-400 text-danger">{location.city}</p>
        <p className="mini-text font-400 text-dark">★ {Number(location.rating || 4.5).toFixed(1)}</p>
      </div>
      <h4 className="headmini-text font-500 text-dark line-clamp1 mt-2">{location.title}</h4>
      <p className="mini-text text-gray line-clamp1">{location.address}</p>
    </div>
  </div>
));
MapOverlayCard.displayName = "MapOverlayCard";

const renderPinHtml = (location) => {
  const isPill = location.mapType === "pill";
  return renderToStaticMarkup(
    <div className="bg-white rounded-5 p-6 flex items-center gap-6" style={{ minWidth: 90, maxWidth: 145, borderRadius: isPill ? 999 : 6 }}>
      <MapThumb image={location.image} alt={location.title || ""} size={24} radius={isPill ? 999 : 4} />
      <p className="mini-text text-gray font-500 line-clamp1">{location.title || location.pinLabel || "Pin"}</p>
    </div>
  );
};

const renderPopupHtml = (location) => renderToStaticMarkup(
  <div className="location-map-popup flex items-center gap-8" style={{ maxWidth: 260 }}>
    {location.image && <MapThumb image={location.image} alt={location.title || ""} size={42} radius={6} />}
    <div>
      <h3 className="headmini-text text-dark font-500 line-clamp1">{location.title || location.city || "Location"}</h3>
      <p className="mini-text text-gray mt-1">{location.address || ""}</p>
    </div>
  </div>
);

const fitMapMarkers = (map, markerList, padding = [55, 55]) => {
  if (!map || !markerList.length) return;
  if (markerList.length === 1) map.setView(markerList[0].getLatLng(), 13);
  else map.fitBounds(L.featureGroup(markerList).getBounds(), { padding, maxZoom: 13 });
};

const LocationMap = React.memo(({ locations, selectedLocation, onSelect }) => {
  const mapEl = React.useRef(null);
  const mapRef = React.useRef(null);
  const markersRef = React.useRef([]);

  React.useEffect(() => {
    const el = mapEl.current;
    if (!el || mapRef.current) return undefined;

    const map = L.map(el, { zoomControl: false }).setView([48.8584, 2.2945], 5);
    const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap contributors", maxZoom: 19 }).addTo(map);
    L.control.layers({ OpenStreetMap: osm }, null, { position: "topleft" }).addTo(map);
    mapRef.current = map;

    const onImgError = (event) => {
      const img = event.target;
      if (!img || img.tagName !== "IMG" || !img.closest(".location-map-pin, .leaflet-popup-content")) return;
      const proxy = img.getAttribute("data-proxy-src");
      if (proxy && !img.dataset.proxied) {
        img.dataset.proxied = "1";
        img.src = proxy;
      } else if (img.src !== FALLBACK_THUMB) {
        img.src = FALLBACK_THUMB;
      }
    };
    el.addEventListener("error", onImgError, true);

    const invalidate = () => map.invalidateSize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(invalidate) : null;
    ro?.observe(el);
    window.addEventListener("resize", invalidate);
    const timer = window.setTimeout(invalidate, 100);

    return () => {
      window.clearTimeout(timer);
      ro?.disconnect();
      window.removeEventListener("resize", invalidate);
      el.removeEventListener("error", onImgError, true);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = locations
      .filter((loc) => Number.isFinite(loc.lat) && Number.isFinite(loc.lng))
      .map((loc) => {
        const icon = L.divIcon({
          className: "location-map-pin",
          html: renderPinHtml(loc),
          iconSize: [120, 34],
          iconAnchor: [60, 17],
        });
        const marker = L.marker([loc.lat, loc.lng], { icon, locationId: loc.id }).addTo(map);
        marker.bindPopup(renderPopupHtml(loc));
        marker.on("click", () => onSelect(loc));
        return marker;
      });
    fitMapMarkers(map, markersRef.current);
  }, [locations, onSelect]);

  React.useEffect(() => {
    markersRef.current.forEach((m) => {
      const isActive = m.options.locationId === selectedLocation?.id;
      m.setZIndexOffset(isActive ? 1000 : 0);
      if (isActive) {
        m.openPopup();
        mapRef.current?.panTo(m.getLatLng());
      }
    });
  }, [selectedLocation?.id]);

  return (
    <div className="relative w-full h-full overflow-hidden rounded-5 border-ec bg-white">
      <div ref={mapEl} style={{ position: "absolute", inset: 0, zIndex: 1 }} />
      {selectedLocation && <MapOverlayCard location={selectedLocation} />}
      <div className="grid-cols-1 gap-6" style={{ position: "absolute", right: 12, bottom: 14, zIndex: 500 }}>
        <Button version="icon" bg="white" color="dark" icon="Send" title="Fit locations" onClick={() => fitMapMarkers(mapRef.current, markersRef.current, [40, 40])} className="d-shadow border-ec" />
        <div className="bg-white rounded-5 grid-cols-1 overflow-hidden d-shadow border-ec">
          <Button version="icon" bg="white" color="dark" icon="Plus" title="Zoom in" onClick={() => mapRef.current?.zoomIn()} />
          <Button version="icon" bg="white" color="dark" icon="Minus" title="Zoom out" onClick={() => mapRef.current?.zoomOut()} />
        </div>
      </div>
    </div>
  );
});
LocationMap.displayName = "LocationMap";

const Location = () => {
  const locationCrud = useLocationCrud();
  const [selectedId, setSelectedId] = React.useState("");
  const activeLocation = locationCrud.data.find((item) => item.id === selectedId) || locationCrud.data[0] || null;
  const selectLocation = React.useCallback((item) => setSelectedId(item.id), []);

  return (
    <MainLayout
      {...locationCrud}
      pagePath="/location"
      modalsize="sm"
      maxVisibleColumns={7}
      tableTitle={locationCrud.activeTab === "trash" ? "Deleted Locations" : "Location Documents"}
      tableSubtitle="Manage saved location details"
      searchPlaceholder="Search locations..."
    >
      {locationCrud.activeTab === "all" && (
        <div className="flex md-grid-cols-1 sm-grid-cols-1 w-full gap-10" style={{ height: "calc(100vh - 196px)", minHeight: 500 }}>
          <div className="w-30 md-w-full sm-w-full h-full overflow-y-auto">
            {locationCrud.data.map((item) => (
              <div
                key={item.id}
                onClick={() => selectLocation(item)}
                className={`w-full mb-8 rounded-5 cursor-pointer ${activeLocation?.id === item.id ? "bg-forth" : "bg-white"}`}
              >
                <div className="flex items-center gap-10 p-10">
                  <Image src={item.image} alt={item.title || ""} fallback={FALLBACK_THUMB} style={{ width: 76, height: 76, objectFit: "cover", borderRadius: 6, flexShrink: 0 }} />
                  <div className="w-75">
                    <p className="mini-text text-danger font-500 block">{item.city}</p>
                    <h4 className="headmini-text text-dark font-500 line-clamp1 mt-2">{item.title || "Location"}</h4>
                    <p className="mini-text text-gray line-clamp1">{item.address}</p>
                    <p className="mini-text text-gray font-500 mt-4">
                      Longitude: <span className="text-primary">{item.lng}</span> &nbsp; Latitude: <span className="text-primary">{item.lat}</span>
                    </p>
                  </div>
                </div>
              </div>
            ))}
            {!locationCrud.loading && locationCrud.data.length === 0 && (
              <div className="bg-white rounded-5 px-16 py-80 text-center">
                <p className="small-text text-gray">No locations found.</p>
              </div>
            )}
          </div>
          <div className="w-70 md-w-full sm-w-full h-full" style={{ flex: 1, minWidth: 0 }}>
            <LocationMap locations={locationCrud.data} selectedLocation={activeLocation} onSelect={selectLocation} />
          </div>
        </div>
      )}
    </MainLayout>
  );
};

export default React.memo(Location);
