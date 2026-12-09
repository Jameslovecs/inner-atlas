import { describe, it, expect } from "vitest";
import {
  DEFAULT_INTENT,
  rankPlaces,
  sharedFinding,
  placeToMemory,
  routeUrl,
  researchBrief,
  rememberedPlaces,
  safeSourceUrl,
  type Place,
  type Destination,
} from "./discovery";
import { parseDestinations, parsePlaces, placesQuery } from "./places";
import { normalizeMemory } from "./lib";
const destination: Destination = {
  id: "center",
  name: "Test mall",
  address: "Test city",
  latitude: 37.32,
  longitude: -121.94,
  kind: "mall",
};
const cafe: Place = {
  id: "cafe",
  name: "Source cafe",
  category: "coffee",
  categoryLabel: "Cafe",
  latitude: 37.321,
  longitude: -121.94,
  address: "Test city",
  tags: { amenity: "cafe" },
  source: "OpenStreetMap",
  sourceUrl: "https://www.openstreetmap.org/node/1",
  fetchedAt: "2026-12-09T00:00:00Z",
};
const prefs = { likes: [], avoids: [], goal: "" };
const rank = (
  p: Place[],
  likes: string[] = [],
  memories: ReturnType<typeof normalizeMemory>[] = [],
) =>
  rankPlaces(
    p,
    destination,
    DEFAULT_INTENT,
    { ...prefs, likes },
    memories.filter((m) => m !== null),
  );
describe("decisions stay grounded in personal and source evidence", () => {
  it("does not call a frozen-yogurt shop a match for a coffee preference", () => {
    const dessert = {
      ...cafe,
      name: "Frozen yogurt stop",
      tags: { amenity: "ice_cream", cuisine: "frozen_yogurt" },
    };
    expect(
      rank([dessert], ["Coffee & tea"])[0].matches.join(" "),
    ).not.toContain("coffee & tea preference");
    expect(rank([cafe], ["Coffee & tea"])[0].score).toBeGreaterThan(
      rank([dessert], ["Coffee & tea"])[0].score,
    );
  });
  it("explicit coffee preferences change the order, with reasons", () => {
    const shop = {
      ...cafe,
      id: "shop",
      category: "shopping" as const,
      tags: { shop: "clothes" },
    };
    expect(rank([shop, cafe], ["Coffee & tea"])[0].place.id).toBe("cafe");
    expect(rank([cafe], ["Coffee & tea"])[0].matches.join(" ")).toContain(
      "preference",
    );
  });
  it("quietness, prices, and hours stay unknown", () => {
    const r = rankPlaces(
      [cafe],
      destination,
      { ...DEFAULT_INTENT, budget: "low" },
      { ...prefs, likes: ["Quiet spaces"] },
      [],
    )[0];
    expect(r.unknowns.join(" ")).toMatch(/Noise and crowds/);
    expect(r.unknowns.join(" ")).toMatch(/prices/);
    expect(r.unknowns.join(" ")).toMatch(/hours/);
    expect(r.matches.join(" ")).not.toMatch(/quiet|affordable/i);
  });
  it("saved records are not evidence of enjoying a visit", () => {
    const saved = normalizeMemory({
      title: "Coffee I saved",
      status: "saved",
      feeling: "loved",
      kind: "place",
    })!;
    expect(rank([cafe], [], [saved])[0].memoryEvidence).toHaveLength(0);
    const visited = { ...saved, status: "visited" as const };
    expect(rank([cafe], [], [visited])[0].memoryEvidence).toHaveLength(1);
    expect(rank([cafe], [], [visited])[0].score).toBeGreaterThan(
      rank([cafe], [], [saved])[0].score,
    );
  });
  it("does not treat vegetarian food as verified vegan food", () => {
    const p = { ...cafe, tags: { "diet:vegetarian": "yes" } };
    expect(rank([p], ["Vegan"])[0].unknowns).toContain(
      "Vegan options need checking",
    );
    expect(rank([p], ["Vegetarian"])[0].matches).toContain(
      "Vegetarian options tagged in the source",
    );
  });
  it("limited dietary availability is a caution, not full assurance", () => {
    const r = rank(
      [{ ...cafe, tags: { "diet:vegan": "limited" } }],
      ["Vegan"],
    )[0];
    expect(r.cautions.join(" ")).toContain("limited vegan");
    expect(r.matches.join(" ")).not.toContain("Vegan options tagged");
  });
  it("known accessibility conflicts lower fit", () => {
    expect(
      rank([{ ...cafe, tags: { wheelchair: "no" } }], ["Wheelchair access"])[0]
        .score,
    ).toBeLessThan(rank([cafe], ["Wheelchair access"])[0].score);
  });
  it("a change in the desired day can change the recommendation", () => {
    const park = {
      ...cafe,
      id: "park",
      category: "outdoors" as const,
      tags: { leisure: "park" },
    };
    const r = rankPlaces(
      [cafe, park],
      destination,
      {
        ...DEFAULT_INTENT,
        activities: ["coffee", "outdoors"],
        aim: "recharge",
      },
      prefs,
      [],
    );
    expect(r[0].place.id).toBe("park");
    expect(r[0].matches.join(" ")).toContain("recharge");
  });
  it("never uses advertising fields to boost personal fit", () => {
    const sponsored = { ...cafe, sponsorBid: 500000, sponsored: true };
    expect(rank([sponsored])[0].score).toBe(rank([cafe])[0].score);
  });
  it("filters unwanted activities and ignores avoided memories", () => {
    expect(
      rankPlaces(
        [cafe],
        destination,
        { ...DEFAULT_INTENT, activities: ["outdoors"] },
        prefs,
        [],
      ),
    ).toEqual([]);
    const m = normalizeMemory({ ...cafe, title: cafe.name, feeling: "avoid" })!;
    expect(rememberedPlaces([m], destination, 1200)).toEqual([]);
  });
});
describe("research handoff and unverified findings", () => {
  const finding = () =>
    sharedFinding(
      {
        name: "A shared cafe",
        url: "https://example.com/post",
        notes: "A post says it is quiet.",
        category: "coffee",
      },
      destination,
    );
  it("keeps missing locations unknown instead of inventing a walk", () => {
    const p = finding(),
      r = rank([p])[0];
    expect(p.locationKnown).toBe(false);
    expect(r.distance).toBe(Infinity);
    expect(r.matches.join(" ")).not.toContain("Close");
    expect(r.unknowns.join(" ")).toContain("Exact location");
    expect(placeToMemory(p, destination).latitude).toBeUndefined();
  });
  it("preserves source and saves as unrated, not an inferred visit", () => {
    const m = placeToMemory(finding(), destination);
    expect(m.status).toBe("saved");
    expect(m.feeling).toBe("unrated");
    expect(m.sourceText).toContain("https://example.com/post");
  });
  it("does not convert a shared claim into verified quietness", () => {
    const r = rank([finding()], ["Quiet spaces"])[0];
    expect(r.unknowns.join(" ")).toContain("not been independently checked");
    expect(r.matches.join(" ")).not.toMatch(/quiet/i);
  });
  it("rejects unsafe URLs and malformed coordinates", () => {
    expect(safeSourceUrl("javascript:alert(1)")).toBe("");
    expect(safeSourceUrl("https://user:pass@example.com")).toBe("");
    expect(() =>
      sharedFinding(
        {
          name: "x",
          url: "https://example.com",
          notes: "x",
          category: "coffee",
          latitude: "12",
        },
        destination,
      ),
    ).toThrow("both");
    expect(() =>
      sharedFinding(
        {
          name: "x",
          url: "https://example.com",
          notes: "x",
          category: "coffee",
          latitude: "91",
          longitude: "3",
        },
        destination,
      ),
    ).toThrow("range");
  });
  it("routes only real coordinates in the requested order and at most 3 stops", () => {
    const places = [
      cafe,
      { ...cafe, id: "two", latitude: 37.322 },
      { ...cafe, id: "three", latitude: 37.323 },
      { ...cafe, id: "four", latitude: 37.324 },
    ];
    const u = new URL(routeUrl([...places, finding()], destination));
    expect(u.searchParams.get("destination")).toBe("37.323,-121.94");
    expect(u.searchParams.get("waypoints")).toBe(
      "37.321,-121.94|37.322,-121.94",
    );
    expect(u.searchParams.get("travelmode")).toBe("walking");
  });
  it("shares explicit preferences and limits delegation to research", () => {
    const brief = researchBrief(destination, DEFAULT_INTENT, {
      likes: ["Books"],
      avoids: ["Crowds"],
      goal: "",
    });
    expect(brief).toContain("Books");
    expect(brief).toContain("read and compare only");
    expect(brief).toContain("Do not claim you browsed");
    expect(brief).toContain("What would make today better");
  });
});
describe("external map input validation", () => {
  it("validates geocoder coordinates and retains the correct order", () => {
    const r = parseDestinations({
      features: [
        {
          properties: { name: "Mall", osm_id: 2, city: "Town" },
          geometry: { coordinates: [-121.94, 37.32] },
        },
        {
          properties: { name: "Invalid" },
          geometry: { coordinates: [999, 37] },
        },
      ],
    });
    expect(r).toHaveLength(1);
    expect(r[0].latitude).toBe(37.32);
  });
  it("rejects partial queries, preserves source age, and deduplicates records", () => {
    const element = {
      type: "node",
      id: 1,
      lat: 37.32,
      lon: -121.94,
      tags: { name: "Cafe", amenity: "cafe" },
    };
    const r = parsePlaces({
      osm3s: { timestamp_osm_base: "2026-07-28T00:00:00Z" },
      elements: [element, element, { ...element, id: "injected" }],
    });
    expect(r).toHaveLength(1);
    expect(r[0].dataAsOf).toBe("2026-07-28T00:00:00Z");
    expect(r[0].sourceUrl).toBe("https://www.openstreetmap.org/node/1");
    expect(() =>
      parsePlaces({ elements: [element], remark: "timeout" }),
    ).toThrow("complete");
  });
  it("bounds query radius and never inserts personal text into map requests", () => {
    const q = placesQuery(
      { ...destination, name: "Private memory text" },
      999999,
    );
    expect(q).toContain("around:2500");
    expect(q).not.toContain("Private memory");
    expect(() => placesQuery({ ...destination, latitude: NaN }, 1200)).toThrow(
      "coordinates",
    );
  });
});
