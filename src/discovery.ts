import type { Memory, Preferences } from "./types";
import { normalizeMemory, mapsSearch, searchable } from "./lib";
export type Activity = "coffee" | "food" | "shopping" | "culture" | "outdoors";
export const ACTIVITIES: { id: Activity; label: string; terms: string[] }[] = [
  {
    id: "coffee",
    label: "Coffee & a pause",
    terms: ["coffee", "cafe", "tea", "bakery", "espresso", "cappuccino"],
  },
  {
    id: "food",
    label: "Something good to eat",
    terms: [
      "food",
      "restaurant",
      "dinner",
      "lunch",
      "vegetarian",
      "japanese",
      "sushi",
      "ramen",
    ],
  },
  {
    id: "shopping",
    label: "A little shopping",
    terms: [
      "shopping",
      "shop",
      "mall",
      "clothes",
      "fashion",
      "books",
      "bookshop",
      "design",
    ],
  },
  {
    id: "culture",
    label: "Art & culture",
    terms: [
      "culture",
      "museum",
      "gallery",
      "cinema",
      "art",
      "library",
      "history",
    ],
  },
  {
    id: "outdoors",
    label: "Fresh air",
    terms: ["outdoors", "park", "garden", "walk", "nature", "picnic"],
  },
];
export const TRAITS = [
  "Quiet spaces",
  "Vegetarian options",
  "Books & design",
  "Coffee & tea",
  "Outdoor time",
  "Wheelchair access",
  "Independent places",
];
export interface Destination {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  kind: string;
}
export interface Place {
  id: string;
  name: string;
  category: Activity;
  categoryLabel: string;
  latitude: number;
  longitude: number;
  address: string;
  tags: Record<string, string>;
  source:
    | "OpenStreetMap"
    | "Your memory"
    | "Shared finding"
    | "Illustrative sample";
  sourceUrl: string;
  fetchedAt: string;
  dataAsOf?: string;
  notes?: string;
  memoryId?: string;
  locationKnown?: boolean;
}
export const AIMS = [
  { id: "recharge", label: "A moment to recharge" },
  { id: "discover", label: "Something new" },
  { id: "treat", label: "A small treat" },
  { id: "easy", label: "An easy, nearby outing" },
] as const;
export interface OutingIntent {
  activities: Activity[];
  minutes: number;
  radius: number;
  budget: "any" | "low" | "mid" | "flexible";
  aim?: (typeof AIMS)[number]["id"];
}
export interface Fit {
  place: Place;
  score: number;
  label: string;
  distance: number;
  walkMinutes: number;
  matches: string[];
  unknowns: string[];
  cautions: string[];
  memoryEvidence: Memory[];
}
export const DEFAULT_INTENT: OutingIntent = {
  activities: ["coffee", "shopping"],
  minutes: 120,
  radius: 600,
  budget: "any",
  aim: "easy",
};
export function distanceMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
) {
  const r = Math.PI / 180,
    dLat = (b.latitude - a.latitude) * r,
    dLon = (b.longitude - a.longitude) * r;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * r) *
      Math.cos(b.latitude * r) *
      Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
export function classify(
  tags: Record<string, string>,
): { category: Activity; categoryLabel: string } | null {
  const a = tags.amenity,
    shop = tags.shop,
    tourism = tags.tourism,
    leisure = tags.leisure;
  if (
    ["cafe", "ice_cream"].includes(a) ||
    shop === "bakery" ||
    shop === "tea" ||
    shop === "coffee"
  )
    return {
      category: "coffee",
      categoryLabel:
        a === "cafe"
          ? "Cafe"
          : a === "ice_cream"
            ? "Ice cream"
            : shop === "bakery"
              ? "Bakery"
              : "Coffee & treats",
    };
  if (["restaurant", "fast_food", "food_court"].includes(a))
    return {
      category: "food",
      categoryLabel:
        a === "food_court"
          ? "Food court"
          : a === "fast_food"
            ? "Quick bite"
            : "Restaurant",
    };
  if (
    ["museum", "gallery", "artwork"].includes(tourism) ||
    ["cinema", "theatre", "library", "arts_centre"].includes(a)
  )
    return {
      category: "culture",
      categoryLabel:
        tourism === "museum"
          ? "Museum"
          : tourism === "gallery"
            ? "Gallery"
            : a === "library"
              ? "Library"
              : a === "cinema"
                ? "Cinema"
                : "Arts & culture",
    };
  if (
    ["park", "garden", "nature_reserve"].includes(leisure) ||
    tourism === "viewpoint"
  )
    return {
      category: "outdoors",
      categoryLabel:
        leisure === "garden"
          ? "Garden"
          : tourism === "viewpoint"
            ? "Viewpoint"
            : "Park",
    };
  if (
    shop &&
    ![
      "vacant",
      "no",
      "car_repair",
      "car",
      "fuel",
      "funeral_directors",
    ].includes(shop)
  )
    return {
      category: "shopping",
      categoryLabel:
        shop === "books"
          ? "Bookshop"
          : shop === "mall"
            ? "Shopping mall"
            : shop === "department_store"
              ? "Department store"
              : shop.replaceAll("_", " "),
    };
  return null;
}
function positiveMemories(place: Place, memories: Memory[]): Memory[] {
  return memories
    .filter(
      (m) =>
        m.status === "visited" &&
        ["loved", "liked"].includes(m.feeling) &&
        (m.id === place.memoryId ||
          ACTIVITIES.find((a) => a.id === place.category)!.terms.some((t) =>
            searchable(m).toLowerCase().includes(t),
          )),
    )
    .slice(0, 2);
}
export function rankPlaces(
  places: Place[],
  destination: Destination,
  intent: OutingIntent,
  preferences: Preferences,
  memories: Memory[],
): Fit[] {
  const liked = preferences.likes.join(" ").toLowerCase();
  const avoided = preferences.avoids.join(" ").toLowerCase();
  return places
    .filter((p) => intent.activities.includes(p.category))
    .map((place) => {
      const distance =
          place.locationKnown === false
            ? Infinity
            : distanceMeters(destination, place),
        walkMinutes = Math.max(1, Math.ceil(distance / 75));
      const matches: string[] = [],
        unknowns: string[] = ["Current hours and availability"],
        cautions: string[] = [];
      let score = 30;
      matches.push(
        `Matches your ${ACTIVITIES.find((a) => a.id === place.category)!.label.toLowerCase()} plan`,
      );
      const proximity = Math.max(0, 1 - distance / Math.max(intent.radius, 1));
      score += Math.round(proximity * 20);
      if (distance <= 400) matches.push("Close to your starting point");
      if (intent.aim === "recharge" && place.category === "outdoors") {
        score += 8;
        matches.push("An outdoor option for your recharge break");
      }
      if (
        intent.aim === "treat" &&
        ["coffee", "food"].includes(place.category)
      ) {
        score += 8;
        matches.push("A food or coffee stop for your small-treat plan");
      }
      if (intent.aim === "easy" && distance <= 400) {
        score += 8;
        matches.push("A nearby option for an easy outing");
      }
      if (
        intent.aim === "discover" &&
        !memories.some(
          (m) =>
            m.status === "visited" &&
            m.title.toLowerCase() === place.name.toLowerCase(),
        )
      ) {
        score += 8;
        matches.push("Not recorded among your past visits");
      }
      const evidence = positiveMemories(place, memories);
      if (evidence.length) {
        score += Math.min(15, evidence.length * 8);
        matches.push(
          place.memoryId
            ? "A place you personally rated positively"
            : `Similar activity to ${evidence[0].title}`,
        );
      }
      const tags = place.tags,
        description =
          `${place.name} ${place.notes || ""} ${Object.values(tags).join(" ")}`.toLowerCase();
      const sourceKnown = place.source === "OpenStreetMap";
      const coffeeOrTeaEvidence =
        tags.amenity === "cafe" ||
        ["coffee", "tea"].includes(tags.shop) ||
        /coffee|tea|cafe|espresso/.test(
          `${place.name} ${tags.cuisine || ""}`.toLowerCase(),
        );
      if (
        /coffee|tea|cafe/.test(liked) &&
        place.category === "coffee" &&
        coffeeOrTeaEvidence
      ) {
        score += 12;
        matches.push("Fits your coffee & tea preference");
      }
      if (
        /book|design/.test(liked) &&
        (tags.shop === "books" ||
          tags.amenity === "library" ||
          tags.shop === "interior_decoration")
      ) {
        score += 14;
        matches.push("A match for books & design");
      }
      if (
        /outdoor|nature|walk|garden/.test(liked) &&
        place.category === "outdoors"
      ) {
        score += 14;
        matches.push("Fits your preference for outdoor time");
      }
      if (/art|culture|museum/.test(liked) && place.category === "culture") {
        score += 12;
        matches.push("Fits your interest in art & culture");
      }
      if (
        /vegetarian|vegan/.test(liked) &&
        ["food", "coffee"].includes(place.category)
      ) {
        const vegan = /vegan/.test(liked),
          diet = vegan ? "Vegan" : "Vegetarian";
        const tagged = vegan
          ? tags["diet:vegan"]
          : tags["diet:vegetarian"] || tags["diet:vegan"];
        if (sourceKnown && ["yes", "only"].includes(tagged)) {
          score += 14;
          matches.push(`${diet} options tagged in the source`);
        } else if (sourceKnown && tagged === "limited") {
          score += 4;
          cautions.push(
            `Source lists limited ${diet.toLowerCase()} options; check the menu`,
          );
        } else if (sourceKnown && tagged === "no") {
          score -= 30;
          cautions.push(`Source marks no ${diet.toLowerCase()} options`);
        } else unknowns.push(`${diet} options need checking`);
      }
      if (/wheelchair|step.free/.test(liked)) {
        if (tags.wheelchair === "yes") {
          score += 14;
          matches.push("Wheelchair access tagged in the source");
        } else if (tags.wheelchair === "no") {
          score -= 40;
          cautions.push("Source marks no wheelchair access");
        } else unknowns.push("Step-free access is unverified");
      }
      if (/quiet|calm|peaceful/.test(liked) || /loud|nois/.test(avoided))
        unknowns.push("Noise and crowds are unverified");
      if (/independent|local business/.test(liked)) {
        if (tags.brand) {
          score -= 8;
          cautions.push(
            "A named brand; may not fit your independent-place preference",
          );
        } else unknowns.push("Independent ownership is unverified");
      }
      if (intent.budget !== "any")
        unknowns.push("Current prices are unverified");
      // Avoid unknown prices/noise being treated as positive evidence. Sparse records remain sparse.
      const blocked = preferences.avoids.filter(
        (a) => a.length > 3 && description.includes(a.toLowerCase()),
      );
      if (blocked.length) {
        score -= 25;
        cautions.push(
          `Source mentions something you avoid: ${blocked.join(", ")}`,
        );
      }
      if (
        place.locationKnown !== false &&
        walkMinutes * 2 + (place.category === "culture" ? 45 : 20) >
          intent.minutes
      ) {
        score -= 25;
        cautions.push("May be a stretch for your available time");
      }
      if (place.locationKnown !== false && distance > intent.radius) {
        score -= 20;
        cautions.push("Outside your chosen search radius");
      }
      if (place.locationKnown === false)
        unknowns.push("Exact location and travel time are unverified");
      if (place.source === "Shared finding")
        unknowns.push("Shared description has not been independently checked");
      score = Math.max(0, Math.min(99, Math.round(score)));
      return {
        place,
        score,
        label:
          score >= 65
            ? "Strong signals"
            : score >= 45
              ? "Worth a look"
              : "Limited evidence",
        distance,
        walkMinutes,
        matches: matches.sort((a, b) => {
          const priority = (s: string) =>
            /personally rated|Similar activity/.test(s)
              ? 0
              : /preference|Fits your|match for|options tagged|access tagged/.test(
                    s,
                  )
                ? 1
                : /recharge|small-treat|easy outing|past visits/.test(s)
                  ? 2
                  : /Matches your/.test(s)
                    ? 3
                    : 4;
          return priority(a) - priority(b);
        }),
        unknowns: [...new Set(unknowns)],
        cautions,
        memoryEvidence: evidence,
      };
    })
    .sort((a, b) => b.score - a.score || a.distance - b.distance);
}
export function rememberedPlaces(
  memories: Memory[],
  destination: Destination,
  radius: number,
): Place[] {
  return memories
    .filter(
      (m) =>
        m.kind === "place" &&
        m.latitude !== undefined &&
        m.longitude !== undefined &&
        m.feeling !== "avoid" &&
        distanceMeters(destination, {
          latitude: m.latitude,
          longitude: m.longitude,
        }) <= radius,
    )
    .map((m) => {
      const description = searchable(m).toLowerCase();
      const category =
        ACTIVITIES.find((a) => a.terms.some((t) => description.includes(t)))
          ?.id || "shopping";
      return {
        id: `memory-${m.id}`,
        name: m.title,
        category,
        categoryLabel: "From your memory",
        latitude: m.latitude!,
        longitude: m.longitude!,
        address: m.city,
        tags: {},
        source: "Your memory",
        sourceUrl: m.mapsUrl || "",
        fetchedAt: m.createdAt,
        notes: m.notes,
        memoryId: m.id,
      };
    });
}
export function placeToMemory(place: Place, destination: Destination): Memory {
  return normalizeMemory({
    title: place.name,
    city: destination.address,
    date: "",
    notes: `Saved for an outing near ${destination.name}.${place.notes ? `\n${place.notes}` : ""}`,
    tags: [place.category, place.categoryLabel.toLowerCase()],
    status: "saved",
    feeling: "unrated",
    kind: "place",
    source: place.source,
    sourceText: `${place.source}\n${place.sourceUrl}\nRetrieved: ${place.fetchedAt}\n${place.dataAsOf ? `Map data as of: ${place.dataAsOf}\n` : ""}${
      place.notes ||
      Object.entries(place.tags)
        .map(([k, v]) => `${k}: ${v}`)
        .join("\n")
    }`,
    ...(place.locationKnown === false
      ? {}
      : { latitude: place.latitude, longitude: place.longitude }),
    mapsUrl: mapsSearch(`${place.name} ${place.address || destination.name}`),
  })!;
}
export function routeUrl(places: Place[], destination: Destination): string {
  places = places.filter((p) => p.locationKnown !== false).slice(0, 3);
  if (!places.length) return mapsSearch(destination.name);
  const coords = (p: Place) => `${p.latitude},${p.longitude}`;
  const u = new URL("https://www.google.com/maps/dir/");
  u.searchParams.set("api", "1");
  u.searchParams.set(
    "origin",
    `${destination.latitude},${destination.longitude}`,
  );
  u.searchParams.set("destination", coords(places.at(-1)!));
  u.searchParams.set("travelmode", "walking");
  if (places.length > 1)
    u.searchParams.set("waypoints", places.slice(0, -1).map(coords).join("|"));
  return u.href;
}
export function safeSourceUrl(value: string): string {
  try {
    const u = new URL(value.trim());
    return u.protocol === "https:" && !u.username && !u.password ? u.href : "";
  } catch {
    return "";
  }
}
export function sharedFinding(
  input: {
    name: string;
    url: string;
    notes: string;
    category: Activity;
    latitude?: string;
    longitude?: string;
  },
  destination: Destination,
): Place {
  if (!input.name.trim() || !input.notes.trim())
    throw new Error("Add a place name and what you learned about it.");
  const url = safeSourceUrl(input.url);
  if (!url) throw new Error("Add a complete HTTPS source link.");
  const hasCoordinates = Boolean(
    input.latitude?.trim() && input.longitude?.trim(),
  );
  if (Boolean(input.latitude?.trim()) !== Boolean(input.longitude?.trim()))
    throw new Error("Enter both coordinates, or leave both blank.");
  const latitude = hasCoordinates
      ? Number(input.latitude)
      : destination.latitude,
    longitude = hasCoordinates
      ? Number(input.longitude)
      : destination.longitude;
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  )
    throw new Error("Coordinates are outside the valid range.");
  if (!ACTIVITIES.some((a) => a.id === input.category))
    throw new Error("Choose a supported activity.");
  return {
    id: `shared-${crypto.randomUUID()}`,
    name: input.name.trim().slice(0, 200),
    category: input.category,
    categoryLabel: "Shared finding",
    latitude,
    longitude,
    locationKnown: hasCoordinates,
    address: "",
    tags: {},
    source: "Shared finding",
    sourceUrl: url,
    fetchedAt: new Date().toISOString(),
    notes: input.notes.trim().slice(0, 4000),
  };
}
export function searchLinks(
  destination: Destination,
  intent: OutingIntent,
  preferences: Preferences,
) {
  const interests = intent.activities
    .map(
      (a) =>
        ({
          coffee: "coffee",
          food: "restaurants",
          shopping: "shops",
          culture: "museums galleries",
          outdoors: "parks",
        })[a],
    )
    .join(" ");
  const query =
    `${destination.name} ${interests} ${preferences.likes.slice(0, 2).join(" ")}`.trim();
  return {
    query,
    maps: mapsSearch(query),
    xhs: `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(query)}&source=web_search_result_notes`,
    web: `https://www.google.com/search?q=${encodeURIComponent(query + " site:xiaohongshu.com")}`,
  };
}
export function researchBrief(
  destination: Destination,
  intent: OutingIntent,
  preferences: Preferences,
): string {
  return `Help me choose up to three places near ${destination.name}, ${destination.address}.\nWhat would make today better: ${AIMS.find((a) => a.id === intent.aim)?.label || "a good outing"}.\nActivities: ${intent.activities.join(", ")}. Time available: ${intent.minutes} minutes. Search radius: ${intent.radius} meters. Budget preference: ${intent.budget}.\nMy explicitly shared preferences: ${preferences.likes.join(", ") || "not set"}. Avoid: ${preferences.avoids.join(", ") || "not set"}.\nSearch Google Maps and Xiaohongshu if you can access them. Cite the actual pages you read and their dates. Distinguish verified facts, user reviews, and unknowns. Do not infer noise, prices, or opening hours from a place name. Explain each fit and one trade-off. Do not claim you browsed a source you could not access.\nPermission: read and compare only. Do not log in to new accounts, post, message, save into other accounts, book, or buy. Stop for my approval before an external write or purchase. Do not bypass login, CAPTCHA, or access restrictions.\nReturn a short recommendation and source links. I will decide what to save.`;
}
