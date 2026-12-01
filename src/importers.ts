import Papa from "papaparse";
import PostalMime from "postal-mime";
import type { Memory } from "./types";
import {
  normalizeMemory,
  text,
  coordinates,
  validDate,
  MAX_FILE_BYTES,
  MAX_MEMORIES,
} from "./lib";
export interface ImportResult {
  memories: Memory[];
  warnings: string[];
}
function geoCoordinates(
  value: unknown,
): {} | { latitude: number; longitude: number } {
  const m = text(value).match(
    /(?:geo:)?\s*(-?\d+(?:\.\d+)?)°?\s*,\s*(-?\d+(?:\.\d+)?)°?/,
  );
  return m ? coordinates(m[1], m[2]) : {};
}
function timelineMemory(v: any, source: string): Memory | null {
  const visit = v.placeVisit || v.visit;
  if (!visit) return null;
  const l = visit.location || visit.topCandidate?.placeLocation || {};
  const coords =
    typeof l.latLng === "string"
      ? geoCoordinates(l.latLng)
      : typeof l === "string"
        ? geoCoordinates(l)
        : coordinates(
            l.latitudeE7 !== undefined ? l.latitudeE7 / 1e7 : l.latitude,
            l.longitudeE7 !== undefined ? l.longitudeE7 / 1e7 : l.longitude,
          );
  const date = validDate(v.startTime || visit.duration?.startTimestamp);
  return normalizeMemory(
    {
      title:
        l.name ||
        visit.topCandidate?.placeName ||
        `Timeline visit${date ? ` · ${date}` : ""}`,
      city: l.address || "",
      date,
      notes:
        "Imported location estimate from Google Timeline. Confirm the place and visit before relying on it.",
      status: "visited",
      source,
      ...coords,
    },
    source,
  );
}
export function parseJSON(
  input: string,
  filename = "JSON import",
): ImportResult {
  const raw = JSON.parse(input);
  let rows: any[];
  let mode = "records";
  if (Array.isArray(raw)) {
    rows = raw;
    if (raw.some((x) => x?.visit)) mode = "timeline";
  } else if (raw?.type === "FeatureCollection" && Array.isArray(raw.features)) {
    rows = raw.features;
    mode = "geojson";
  } else if (Array.isArray(raw?.timelineObjects)) {
    rows = raw.timelineObjects;
    mode = "timeline";
  } else if (Array.isArray(raw?.semanticSegments)) {
    rows = raw.semanticSegments;
    mode = "timeline";
  } else if (Array.isArray(raw?.memories)) rows = raw.memories;
  else if (Array.isArray(raw?.places)) rows = raw.places;
  else
    throw new Error(
      "This JSON format is not supported. Use an Inner Atlas backup, a records array, Maps GeoJSON, or a Timeline export.",
    );
  const memories: Memory[] = [];
  let skipped = 0;
  for (const r of rows.slice(0, 10000)) {
    let m: Memory | null;
    if (mode === "timeline") m = timelineMemory(r || {}, filename);
    else if (mode === "geojson") {
      const p = r?.properties || {},
        location = p.Location || {};
      m = normalizeMemory(
        {
          title: location["Business Name"] || p.name || p.title || p.Title,
          city: location.Address || p.address || "",
          notes: p.Comment || p.description || "",
          mapsUrl: p["Google Maps URL"] || p.url,
          date: p["Published"] || "",
          status: "saved",
          ...coordinates(
            r?.geometry?.coordinates?.[1],
            r?.geometry?.coordinates?.[0],
          ),
        },
        filename,
      );
    } else m = normalizeMemory(r, filename);
    if (m && memories.length < MAX_MEMORIES) memories.push(m);
    else skipped++;
  }
  return {
    memories,
    warnings: [
      ...(skipped
        ? [
            `${skipped} unsupported, non-place, or over-limit entries were skipped.`,
          ]
        : []),
      ...(rows.length > 10000
        ? ["Only the first 10,000 source entries were inspected."]
        : []),
    ],
  };
}
export function parseCSV(input: string, filename = "CSV import"): ImportResult {
  const result = Papa.parse<Record<string, unknown>>(input, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.replace(/^\uFEFF/, "").trim(),
  });
  if (
    !result.meta.fields?.some((h) =>
      ["title", "name"].includes(h.toLowerCase()),
    )
  )
    throw new Error(
      "CSV needs a title or name column. Download the example template below.",
    );
  const memories = result.data
    .slice(0, MAX_MEMORIES)
    .map((r) =>
      normalizeMemory(
        Object.fromEntries(
          Object.entries(r).map(([k, v]) => [k.toLowerCase(), v]),
        ),
        filename,
      ),
    )
    .filter((m): m is Memory => !!m);
  return {
    memories,
    warnings: [
      ...(result.errors.length
        ? [
            "Some CSV rows have inconsistent columns. Check the preview before importing.",
          ]
        : []),
      ...(result.data.length > MAX_MEMORIES
        ? [`Only the first ${MAX_MEMORIES} rows were read.`]
        : []),
    ],
  };
}
export function parseText(
  input: string,
  filename = "Pasted note",
): ImportResult {
  const clean = input.trim();
  if (!clean) throw new Error("Add some text first.");
  // Plain text is preserved as a note: inferred visits and preferences would be unreliable.
  const sections = clean
    .split(/\n(?=#{1,2} )/)
    .filter(Boolean)
    .slice(0, 100);
  return {
    memories: sections.map(
      (part, i) =>
        normalizeMemory({
          kind: "note",
          title:
            part
              .split("\n")[0]
              .replace(/^#+\s*/, "")
              .slice(0, 150) || `${filename} ${i + 1}`,
          notes: part,
          sourceText: part,
          source: filename,
          status: "note",
        })!,
    ),
    warnings:
      clean.length > 10000
        ? [
            "Long sections are limited to 10,000 characters per note. Keep your original file.",
          ]
        : [],
  };
}
export async function parseEmail(
  input: string,
  filename = "Email import",
): Promise<ImportResult> {
  const chunks = input.startsWith("From ")
    ? input.split(/^From [^\r\n]+\r?\n/gm).filter((x) => x.trim())
    : [input];
  const memories: Memory[] = [];
  for (const chunk of chunks.slice(0, 200)) {
    const email = await PostalMime.parse(chunk);
    const body =
      email.text?.trim() ||
      email.html
        ?.replace(
          /<style[^>]*>[\s\S]*?<\/style>|<script[^>]*>[\s\S]*?<\/script>/gi,
          "",
        )
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim() ||
      "";
    if (!body && !email.subject) continue;
    const stamp = email.date ? new Date(email.date) : undefined;
    const m = normalizeMemory({
      kind: "note",
      title: email.subject || "Email without subject",
      notes: body,
      sourceText: body,
      date:
        stamp && Number.isFinite(stamp.getTime()) ? stamp.toISOString() : "",
      source: `${filename}${email.from?.name ? ` · ${email.from.name}` : ""}`,
      status: "note",
      tags: ["email"],
    });
    if (m) memories.push(m);
  }
  return {
    memories,
    warnings: [
      "Email attachments are ignored. Emails are saved as notes, not confirmed visits.",
      ...(chunks.length > 200
        ? ["Only the first 200 messages in this mailbox were read."]
        : []),
    ],
  };
}
export async function parseFile(file: {
  name: string;
  size: number;
  text(): Promise<string>;
}): Promise<ImportResult> {
  if (file.size > MAX_FILE_BYTES)
    throw new Error(
      `${file.name} is larger than 10 MB. Export a smaller selection.`,
    );
  const input = await file.text();
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (["json", "geojson"].includes(extension || ""))
    return parseJSON(input, file.name);
  if (extension === "csv") return parseCSV(input, file.name);
  if (["eml", "mbox"].includes(extension || ""))
    return parseEmail(input, file.name);
  if (["txt", "md"].includes(extension || ""))
    return parseText(input, file.name);
  throw new Error(
    "Choose a .json, .geojson, .csv, .eml, .mbox, .txt, or .md file. Export Google Docs as plain text first.",
  );
}
