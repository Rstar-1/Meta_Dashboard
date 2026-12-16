import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import MainLayout from "../../components/layout/sections/MainLayout";
import Image from "../../components/common/Image";
import Button from "../../components/common/Button";
import { resolveImagePath } from "../../utils";
import { useLocationCrud } from "../../components/forms/sections/CrudForm";

const MapToggle = React.memo(({ location, mode = "pin" }) => {
  const imgSrc = resolveImagePath(location?.image);

  if (mode === "popup") {
    return (
      <div className="location-map-popup flex items-center gap-8" style={{ minWidth: 160 }}>
        {imgSrc && (
          <img
            src={imgSrc}
            alt={location.title || ""}
            style={{ width: 42, height: 42, objectFit: "cover", borderRadius: 6, flexShrink: 0, display: "block" }}
          />
        )}
        <div>
          <h3 className="headmini-text text-dark font-500">
            {location.title || location.city || "Location"}
          </h3>
          <p className="mini-text text-gray mt-2">{location.address || ""}</p>
        </div>
      </div>
    );
  }

  if (mode === "card") {
    return (
      <div className="bg-white rounded-5 p-8 flex items-center gap-10" style={{ position: "absolute", left: 14, bottom: 14, maxWidth: 300, zIndex: 500 }}>
        {imgSrc && <Image src={imgSrc} alt="" loading="eager" className="rounded-5 object-cover" style={{ width: 60, height: 60, flexShrink: 0 }} />}
        <div className="w-75">
          <div className="flex items-center gap-6">
            <p className="mini-text font-400 text-danger">{location.city}</p>
            <p className="mini-text font-400 text-dark">★ {Number(location.rating || 4.5).toFixed(1)}</p>
          </div>
          <h4 className="headmini-text font-500 text-dark line-clamp1 mt-2">{location.title}</h4>
          <p className="mini-text text-gray line-clamp1">{location.address}</p>
        </div>
      </div>
    );
  }

  const isPill = location.mapType === "pill";
  return (
    <div
      className="bg-white rounded-5 p-6 flex items-center gap-6"
      style={{
        minWidth: 90,
        maxWidth: 145,
        borderRadius: isPill ? 999 : 6,
        boxShadow: "0 2px 8px rgba(15, 23, 42, 0.16)",
      }}
    >
      {imgSrc ? (
        <Image
          src={imgSrc}
          alt={location.title || ""}
          style={{
            width: 24,
            height: 24,
            objectFit: "cover",
            borderRadius: isPill ? 999 : 4,
            flexShrink: 0,
            display: "block",
          }}
        />
      ) : (
        <span className="bg-primary rounded-20" style={{ width: 20, height: 20, flexShrink: 0, display: "inline-block" }} />
      )}
      <p className="mini-text text-gray font-500 line-clamp1">{location.title || location.pinLabel || "Pin"}</p>
    </div>
  );
});
MapToggle.displayName = "MapToggle";

const LocationMap = React.memo(({ locations, selectedLocation, onSelect }) => {
  const mapElement = React.useRef(null);
  const mapInstance = React.useRef(null);
  const markers = React.useRef([]);

  React.useEffect(() => {
    if (!mapElement.current || mapInstance.current) return undefined;
    const map = L.map(mapElement.current, { zoomControl: false }).setView([48.8584, 2.2945], 5);
    const streetLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);
    L.control.layers({ OpenStreetMap: streetLayer }, null, { position: "topleft" }).addTo(map);
    mapInstance.current = map;

    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => map.invalidateSize()) : null;
    resizeObserver?.observe(mapElement.current);
    const resize = () => map.invalidateSize();
    window.addEventListener("resize", resize);
    const timer = window.setTimeout(resize, 100);

    return () => {
      window.clearTimeout(timer);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", resize);
      map.remove();
      mapInstance.current = null;
    };
  }, []);

  React.useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    markers.current.forEach((marker) => marker.remove());
    markers.current = locations
      .filter((location) => Number.isFinite(location.lat) && Number.isFinite(location.lng))
      .map((location) => {
        const icon = L.divIcon({
          className: "location-map-pin",
          html: renderToStaticMarkup(<MapToggle location={location} mode="pin" />),
          iconSize: [120, 34],
          iconAnchor: [60, 17],
        });
        const marker = L.marker([location.lat, location.lng], { icon, locationId: location.id }).addTo(map);
        marker.bindPopup(renderToStaticMarkup(<MapToggle location={location} mode="popup" />));
        marker.on("click", () => onSelect(location));
        return marker;
      });

    if (markers.current.length === 1) {
      map.setView(markers.current[0].getLatLng(), 13);
    } else if (markers.current.length > 1) {
      map.fitBounds(L.featureGroup(markers.current).getBounds(), { padding: [40, 40], maxZoom: 13 });
    }
  }, [locations, onSelect]);

  React.useEffect(() => {
    markers.current.forEach((entry) => {
      const isActive = entry.options.locationId === selectedLocation?.id;
      entry.setZIndexOffset(isActive ? 1000 : 0);
      if (isActive) {
        entry.openPopup();
        mapInstance.current?.panTo(entry.getLatLng());
      }
    });
  }, [selectedLocation?.id]);

  const fitPins = React.useCallback(() => {
    const map = mapInstance.current;
    if (!map || !markers.current.length) return;
    if (markers.current.length === 1) map.setView(markers.current[0].getLatLng(), 13);
    else map.fitBounds(L.featureGroup(markers.current).getBounds(), { padding: [40, 40], maxZoom: 13 });
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div ref={mapElement} style={{ position: "absolute", inset: 0, zIndex: 1 }} />
      {selectedLocation && <MapToggle location={selectedLocation} mode="card" />}
      <div className="grid-cols-1 gap-6" style={{ position: "absolute", right: 12, bottom: 14, zIndex: 500 }}>
        <Button version="icon" bg="white" color="dark" icon="Send" title="Fit locations" onClick={fitPins} className="d-shadow border-ec" />
        <div className="bg-white rounded-5 grid-cols-1 overflow-hidden">
          <Button version="icon" bg="white" color="dark" icon="Plus" title="Zoom in" onClick={() => mapInstance.current?.zoomIn()} />
          <Button version="icon" bg="white" color="dark" icon="Minus" title="Zoom out" onClick={() => mapInstance.current?.zoomOut()} />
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
  const isMapTab = locationCrud.activeTab === "all";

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
      {isMapTab && (
        <div className="flex items-start w-full gap-12" style={{ height: "min(72vh, 760px)", minHeight: 440 }}>
          <div className="w-30 h-full">
            {locationCrud.data.map((item) => (
              <div
                key={item.id}
                onClick={() => selectLocation(item)}
                className={`w-full flex items-center gap-8 p-8 text-left mb-6 ${activeLocation?.id === item.id ? "bg-forth" : "bg-white"}`}
                style={{ border: 0, borderLeft: activeLocation?.id === item.id ? "3px solid var(--primary)" : "3px solid transparent", cursor: "pointer" }}
              >
                <Image src={item.image} alt="" style={{ width: 100, height: 100, objectFit: "cover", borderRadius: 6, flexShrink: 0 }} />
                <span className="min-w-0">
                  <p className="mini-text text-danger font-500 block">{item.city}</p>
                  <h4 className="headmini-text text-dark font-500 line-clamp1 mt-2">{item.title || "Location"}</h4>
                  <p className="mini-text text-gray line-clamp1">{item.address}</p>
                  <p className="mini-text text-gray font-500 mt-4">Longitude: <span className="text-primary">{item.lng}</span> &nbsp; Latitude: <span className="text-primary">{item.lat}</span></p>
                </span>
              </div>
            ))}
            {!locationCrud.loading && locationCrud.data.length === 0 && (
              <p className="small-text text-gray p-8">No locations found.</p>
            )}
          </div>
          <div className="w-70 h-full">
            <LocationMap locations={locationCrud.data} selectedLocation={activeLocation} onSelect={selectLocation} />
          </div>
        </div>
      )}
    </MainLayout>
  );
};

export default React.memo(Location);
