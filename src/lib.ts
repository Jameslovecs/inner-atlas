import type { ContextMeta, Memory, Preferences, Workspace } from "./types";
export const MAX_MEMORIES = 1000;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export function text(value: unknown, max = 10000): string {
  return typeof value === "string"
    ? value.slice(0, max).trim()
    : typeof value === "number"
      ? String(value)
      : "";
}
export function validDate(value: unknown): string {
  const s = text(value, 100);
  if (!s || !/^\d{4}-\d\d-\d\d/.test(s)) return "";
  const day = s.slice(0, 10),
    date = new Date(`${day}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(day)
    ? day
    : "";
}
export function coordinates(
  lat: unknown,
  lng: unknown,
): { latitude: number; longitude: number } | {} {
  if (
    lat === undefined ||
    lng === undefined ||
    lat === null ||
    lng === null ||
    lat === "" ||
    lng === ""
  )
    return {};
  const latitude = Number(lat),
    longitude = Number(lng);
  return Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
    ? { latitude, longitude }
    : {};
}
export function safeMapsUrl(input: unknown): string | undefined {
  try {
    const u = new URL(text(input, 2000));
    return u.protocol === "https:" &&
      [
        "google.com",
        "www.google.com",
        "maps.google.com",
        "maps.app.goo.gl",
        "goo.gl",
      ].includes(u.hostname) &&
      (u.pathname.startsWith("/maps") ||
        ["maps.app.goo.gl", "goo.gl", "maps.google.com"].includes(u.hostname))
      ? u.href
      : undefined;
  } catch {
    return undefined;
  }
}
export function normalizeMemory(
  raw: unknown,
  source = "Imported file",
): Memory | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const title = text(r.title || r.name || r.Title || r.Name, 200);
  if (!title) return null;
  const notes = text(
    r.notes ||
      r.note ||
      r.description ||
      r.Note ||
      r.Comment ||
      r.comment ||
      r.content,
  );
  const kind = r.kind === "note" ? "note" : "place";
  const status = ["visited", "saved", "reservation", "note"].includes(
    String(r.status),
  )
    ? (r.status as Memory["status"])
    : kind === "note"
      ? "note"
      : "saved";
  const tags = (
    Array.isArray(r.tags) ? r.tags : text(r.tags || r.Tags).split(/[,;|]/)
  )
    .map((v) => text(v, 50))
    .filter(Boolean)
    .slice(0, 20);
  return {
    id: crypto.randomUUID(),
    title,
    kind,
    status,
    city: text(r.city || r.City || r.address, 300),
    date: validDate(r.date || r.Date),
    notes,
    tags,
    feeling: ["loved", "liked", "neutral", "avoid", "unrated"].includes(
      String(r.feeling),
    )
      ? (r.feeling as Memory["feeling"])
      : "unrated",
    source: text(r.source, 200) || source,
    sourceText: text(r.sourceText) || notes,
    mapsUrl: safeMapsUrl(r.mapsUrl || r.url || r.URL),
    ...coordinates(r.latitude ?? r.lat, r.longitude ?? r.lng),
    createdAt: validDate(r.createdAt)
      ? text(r.createdAt, 100)
      : new Date().toISOString(),
    ...(cleanContextMeta(r.context)
      ? { context: cleanContextMeta(r.context) }
      : {}),
    ...(cleanProvenance(r.provenance)
      ? { provenance: cleanProvenance(r.provenance) }
      : {}),
  };
}
function cleanProvenance(raw: unknown): Memory["provenance"] | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  if (
    !/^r_[a-f0-9]{64}$/.test(text(r.recordId, 100)) ||
    !/^s_[a-f0-9]{64}$/.test(text(r.sourceId, 100)) ||
    !["email", "wechat", "qq", "custom"].includes(String(r.platform))
  )
    return undefined;
  return {
    recordId: text(r.recordId, 100),
    sourceId: text(r.sourceId, 100),
    platform: r.platform as NonNullable<Memory["provenance"]>["platform"],
    author: text(r.author, 500),
    authorRole:
      r.authorRole === "self" || r.authorRole === "other"
        ? r.authorRole
        : "unknown",
    timestampOriginal: text(r.timestampOriginal, 200),
    excerpted: r.excerpted === true,
  };
}
export function cleanContextMeta(raw: unknown): ContextMeta | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const categories = [
    "background",
    "work",
    "goals",
    "preferences",
    "constraints",
    "relationships",
    "logistics",
    "experiences",
    "other",
  ];
  return {
    category: categories.includes(String(r.category))
      ? (r.category as ContextMeta["category"])
      : "other",
    sharing: ["reusable", "review", "private"].includes(String(r.sharing))
      ? (r.sharing as ContextMeta["sharing"])
      : "review",
    state: r.state === "archived" ? "archived" : "active",
    pinned: r.pinned === true,
    updatedAt: validDate(r.updatedAt)
      ? text(r.updatedAt, 100)
      : new Date().toISOString(),
    ...(validDate(r.reviewedAt) ? { reviewedAt: text(r.reviewedAt, 100) } : {}),
    ...(text(r.replacesId, 100) ? { replacesId: text(r.replacesId, 100) } : {}),
  };
}
export function fingerprint(m: Memory): string {
  return [m.title, m.city, m.date, m.kind, m.status, m.notes]
    .map((x) => x.trim().toLowerCase())
    .join("\u0000");
}
export function mergeMemories(existing: Memory[], incoming: Memory[]) {
  const keys = new Set(existing.map(fingerprint));
  const added: Memory[] = [];
  let duplicates = 0,
    overflow = 0;
  for (const m of incoming) {
    const key = fingerprint(m);
    if (keys.has(key)) {
      duplicates++;
      continue;
    }
    if (existing.length + added.length >= MAX_MEMORIES) {
      overflow++;
      continue;
    }
    keys.add(key);
    added.push(m);
  }
  return {
    memories: [...existing, ...added],
    added: added.length,
    duplicates,
    overflow,
  };
}
export function mapsUrl(m: Memory): string {
  return (
    safeMapsUrl(m.mapsUrl) ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.title.startsWith("Timeline visit") && m.latitude !== undefined ? `${m.latitude},${m.longitude}` : `${m.title} ${m.city}`.trim())}`
  );
}
export function mapsSearch(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
export function formatDate(date: string): string {
  return date
    ? new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Date not recorded";
}
export function searchable(m: Memory): string {
  return `${m.title} ${m.city} ${m.tags.join(" ")} ${m.notes}`;
}
export function cleanPreferences(p: unknown): Preferences {
  const r = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
  const list = (v: unknown) =>
    Array.isArray(v)
      ? v
          .slice(0, 20)
          .map((x) => text(x, 80))
          .filter(Boolean)
      : [];
  return {
    likes: list(r.likes),
    avoids: list(r.avoids),
    goal: text(r.goal, 1000),
  };
}
export function restoreWorkspace(value: unknown): Workspace | null {
  if (!value || typeof value !== "object") return null;
  const r = value as Record<string, unknown>;
  if (
    r.version !== 1 ||
    !Array.isArray(r.memories) ||
    !["demo", "personal"].includes(String(r.mode))
  )
    return null;
  const seen = new Set<string>();
  return {
    version: 1,
    mode: r.mode as Workspace["mode"],
    memories: r.memories
      .slice(0, MAX_MEMORIES)
      .map((x) => {
        const m = normalizeMemory(x);
        if (!m) return null;
        const id =
          typeof x.id === "string" && x.id.length < 100 && !seen.has(x.id)
            ? x.id
            : m.id;
        seen.add(id);
        return { ...m, id };
      })
      .filter((x): x is Memory => !!x),
    preferences: cleanPreferences(r.preferences),
  };
}
