import { classify, type Destination, type Place } from "./discovery";
import { coordinates, text } from "./lib";
const cache = new Map<string, { time: number; value: any }>();
let lastRequest = 0;
let configured:
  | Promise<{
      geocoder: string;
      places: string;
      geocoderEnabled: boolean;
      placesEnabled: boolean;
    }>
  | undefined;
const defaults = {
  geocoder: "https://photon.komoot.io/api/",
  places: "https://maps.vk.com/osm/tools/overpass/api/interpreter",
  geocoderEnabled: true,
  placesEnabled: true,
};
async function config() {
  return (configured ||= fetch(
    new URL("discovery-config.json", document.baseURI),
  )
    .then(async (r) => {
      // Vite copies public configuration at the app base, so production and subdirectory hosts work.
      if (!r.ok)
        throw new Error(
          "Discovery configuration could not load. Refresh to try again.",
        );
      const raw = await r.json();
      for (const key of ["geocoder", "places"])
        if (typeof raw[key] !== "string" || !raw[key].startsWith("https://"))
          throw new Error("Invalid discovery provider configuration.");
      return { ...defaults, ...raw };
    })
    .catch(() => ({
      ...defaults,
      geocoderEnabled: false,
      placesEnabled: false,
    })));
}
function throttle() {
  const now = Date.now();
  if (now - lastRequest < 2500)
    throw new Error("Please wait a moment before another destination search.");
  lastRequest = now;
}
async function request(
  url: string,
  init: RequestInit,
  signal?: AbortSignal,
  timeout = 25000,
) {
  const local = new AbortController();
  const timer = setTimeout(() => local.abort(), timeout);
  const abort = () => local.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) local.abort();
  try {
    const response = await fetch(url, {
      ...init,
      signal: local.signal,
      referrerPolicy: "strict-origin-when-cross-origin",
    });
    if (!response.ok)
      throw new Error(
        response.status === 429
          ? "The free place service is busy. Please try again later."
          : `Place service returned ${response.status}. Try again, or use the external searches.`,
      );
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("json"))
      throw new Error(
        "The free place service is temporarily unavailable. Try again later, or use the research links.",
      );
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
export function parseDestinations(raw: any): Destination[] {
  if (!Array.isArray(raw?.features))
    throw new Error("The location service returned an unexpected response.");
  return raw.features.slice(0, 6).flatMap((f: any) => {
    const p = f?.properties || {},
      geo = coordinates(
        f?.geometry?.coordinates?.[1],
        f?.geometry?.coordinates?.[0],
      );
    if (!("latitude" in geo) || !p.name) return [];
    return [
      {
        id: `${p.osm_type || ""}${p.osm_id || ""}`,
        name: text(p.name, 200),
        address: [p.city, p.state, p.country]
          .filter((v, i, a) => typeof v === "string" && a.indexOf(v) === i)
          .join(", "),
        latitude: geo.latitude,
        longitude: geo.longitude,
        kind: text(p.osm_value, 80),
      },
    ];
  });
}
export async function searchDestinations(
  query: string,
  signal?: AbortSignal,
): Promise<Destination[]> {
  const q = query.trim().slice(0, 150);
  if (q.length < 3)
    throw new Error(
      "Enter a mall, neighborhood, or city with at least 3 characters.",
    );
  const key = `destination:${q.toLowerCase()}`;
  const old = cache.get(key);
  if (old && Date.now() - old.time < 86400000) return old.value;
  const c = await config();
  if (!c.geocoderEnabled)
    throw new Error(
      "Destination lookup is temporarily disabled. Choose the example to try the flow.",
    );
  throttle();
  const u = new URL(c.geocoder);
  u.searchParams.set("q", q);
  u.searchParams.set("limit", "6");
  u.searchParams.set("lang", "en");
  const values = parseDestinations(await request(u.href, {}, signal, 15000));
  cache.set(key, { time: Date.now(), value: values });
  return values;
}
export function placesQuery(d: Destination, radius: number) {
  if (
    !Number.isFinite(d.latitude) ||
    !Number.isFinite(d.longitude) ||
    Math.abs(d.latitude) > 90 ||
    Math.abs(d.longitude) > 180
  )
    throw new Error("Invalid destination coordinates.");
  const r = Math.max(300, Math.min(2500, Math.round(radius)));
  const around = `(around:${r},${d.latitude.toFixed(5)},${d.longitude.toFixed(5)})`;
  return `[out:json][timeout:20];(nwr${around}["name"]["amenity"~"^(cafe|restaurant|fast_food|food_court|ice_cream|cinema|theatre|library|arts_centre)$"];nwr${around}["name"]["shop"~"^(mall|department_store|books|clothes|shoes|gift|tea|coffee|bakery|interior_decoration|cosmetics|sports|art|craft|jewelry|toys)$"];nwr${around}["name"]["tourism"~"^(museum|gallery|viewpoint)$"];nwr${around}["name"]["leisure"~"^(park|garden|nature_reserve)$"];);out center tags 160;`;
}
export function parsePlaces(raw: any, now = new Date().toISOString()): Place[] {
  if (!Array.isArray(raw?.elements))
    throw new Error("The place service returned an unexpected response.");
  if (raw.remark)
    throw new Error(
      "The place service could not complete this search. Try a smaller radius.",
    );
  const seen = new Set<string>();
  return raw.elements.slice(0, 160).flatMap((e: any) => {
    const tags: Record<string, string> = Object.fromEntries(
      Object.entries(e?.tags || {})
        .filter(([, v]) => typeof v === "string")
        .map(([k, v]) => [k, text(v, 300)]),
    );
    const category = classify(tags);
    const geo = coordinates(e?.lat ?? e?.center?.lat, e?.lon ?? e?.center?.lon);
    if (
      !category ||
      !tags.name ||
      !("latitude" in geo) ||
      !["node", "way", "relation"].includes(e.type) ||
      !Number.isSafeInteger(e.id)
    )
      return [];
    const key = `${tags.name.toLowerCase()}:${geo.latitude.toFixed(4)}:${geo.longitude.toFixed(4)}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [
      {
        id: `osm-${e.type}-${e.id}`,
        name: tags["name:en"] || tags.name,
        ...category,
        ...geo,
        address: [
          tags["addr:housenumber"],
          tags["addr:street"],
          tags["addr:city"],
        ]
          .filter(Boolean)
          .join(" "),
        tags,
        source: "OpenStreetMap" as const,
        sourceUrl: `https://www.openstreetmap.org/${e.type}/${e.id}`,
        fetchedAt: now,
        dataAsOf:
          typeof raw.osm3s?.timestamp_osm_base === "string"
            ? raw.osm3s.timestamp_osm_base
            : undefined,
      },
    ];
  });
}
export async function discoverPlaces(
  d: Destination,
  radius: number,
  signal?: AbortSignal,
): Promise<{
  places: Place[];
  cached: boolean;
  fetchedAt: string;
  dataAsOf?: string;
}> {
  const q = placesQuery(d, radius),
    old = cache.get(q);
  if (old && Date.now() - old.time < 3600000)
    return { ...old.value, cached: true };
  const c = await config();
  if (!c.placesEnabled)
    throw new Error(
      "Live discovery is temporarily unavailable. Your memories and external searches still work.",
    );
  const url = new URL(c.places);
  url.searchParams.set("data", q);
  const raw = await request(url.href, {}, signal, 27000);
  const result = {
    places: parsePlaces(raw),
    cached: false,
    fetchedAt: new Date().toISOString(),
    dataAsOf:
      typeof raw.osm3s?.timestamp_osm_base === "string"
        ? raw.osm3s.timestamp_osm_base
        : undefined,
  };
  cache.set(q, { time: Date.now(), value: result });
  return result;
}
