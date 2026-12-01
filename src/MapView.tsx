import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, Map, ExternalLink } from "lucide-react";
import type { Memory } from "./types";
import { mapsUrl } from "./lib";
export function MapView({
  memories,
  onOpen,
  demo,
}: {
  memories: Memory[];
  onOpen: (m: Memory) => void;
  demo: boolean;
}) {
  const [enabled, setEnabled] = useState(false),
    [city, setCity] = useState("All cities"),
    [mapError, setMapError] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const places = memories.filter((m) => m.kind === "place");
  const filtered = places.filter(
    (m) => city === "All cities" || m.city === city,
  );
  const geo = filtered.filter(
    (m) => m.latitude !== undefined && m.longitude !== undefined,
  );
  const cities = [...new Set(places.map((m) => m.city).filter(Boolean))].sort();
  useEffect(() => {
    if (!enabled || !ref.current) return;
    setMapError(false);
    const map = L.map(ref.current, { scrollWheelZoom: false }).setView(
      [39, -98],
      4,
    );
    const layer = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
        referrerPolicy: "strict-origin-when-cross-origin",
      },
    ).addTo(map);
    layer.on("tileerror", () => setMapError(true));
    const points: L.LatLngExpression[] = [];
    geo.forEach((m) => {
      const point: L.LatLngExpression = [m.latitude!, m.longitude!];
      points.push(point);
      const marker = L.marker(point, {
        icon: L.divIcon({
          className: "atlas-marker",
          html: "<span></span>",
          iconSize: [25, 31],
          iconAnchor: [12, 30],
        }),
        title: m.title,
      }).addTo(map);
      const button = document.createElement("button");
      button.className = "map-popup";
      button.textContent = m.title;
      button.addEventListener("click", () => onOpen(m));
      marker.bindPopup(button);
    });
    if (points.length)
      map.fitBounds(L.latLngBounds(points), { padding: [45, 45], maxZoom: 13 });
    return () => {
      map.remove();
    };
  }, [enabled, city, memories]);
  return (
    <>
      <div className="section-heading">
        <div>
          <h2>Your world, remembered.</h2>
          <p>
            {places.length} places
            {demo ? " in the fictional sample atlas" : " in your atlas"} ·{" "}
            {geo.length} with coordinates in this view
          </p>
        </div>
        <label className="sr-only" htmlFor="map-city">
          Filter map by city
        </label>
        <select
          id="map-city"
          className="filter-select"
          value={city}
          onChange={(e) => setCity(e.target.value)}
        >
          <option>All cities</option>
          {cities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="map-panel">
        {enabled ? (
          <div
            ref={ref}
            className="real-map"
            aria-label="Map of memories with coordinates"
          />
        ) : (
          <div className="map-consent">
            <div className="map-grid-art">
              <Map size={56} strokeWidth={1} />
            </div>
            <h3>A map of your own.</h3>
            <p>
              Load an interactive map to see memories with coordinates. Map
              tiles come from OpenStreetMap, which receives your IP address and
              the area you view. Your notes are never sent.
            </p>
            <button className="btn primary" onClick={() => setEnabled(true)}>
              <MapPin size={17} />
              Load map
            </button>
            <small>No account or API key needed</small>
          </div>
        )}
      </div>
      <p className="fine-print">
        {mapError
          ? "Some map tiles could not load. Your memories are safe; use the Google Maps links below. "
          : ""}
        <a
          href="https://www.openstreetmap.org/fixthemap"
          target="_blank"
          rel="noopener noreferrer"
        >
          Report a map issue
        </a>
      </p>
      <div className="place-list">
        {filtered.map((m) => (
          <div key={m.id} className="place-row">
            <button className="place-open" onClick={() => onOpen(m)}>
              <span className="evidence-icon">
                <MapPin size={18} />
              </span>
              <span>
                <strong>{m.title}</strong>
                <small>
                  {m.city || "No city recorded"} ·{" "}
                  {m.status === "saved" ? "Want to go" : m.status}
                  {m.latitude === undefined ? " · No coordinates" : ""}
                </small>
              </span>
            </button>
            <a
              className="icon-btn"
              href={mapsUrl(m)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${m.title} on Google Maps`}
            >
              <ExternalLink size={17} />
            </a>
          </div>
        ))}
      </div>
      {!filtered.length && (
        <p className="empty">Add your first place to start your map.</p>
      )}
    </>
  );
}
