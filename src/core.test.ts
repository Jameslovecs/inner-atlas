import { describe, it, expect } from "vitest";
import {
  parseCSV,
  parseJSON,
  parseText,
  parseEmail,
  parseFile,
} from "./importers";
import {
  normalizeMemory,
  mergeMemories,
  safeMapsUrl,
  validDate,
  coordinates,
  restoreWorkspace,
  mapsUrl,
} from "./lib";
import { answerQuestion, preferenceInsights, rankMemories } from "./assistant";
import { demoWorkspace } from "./data";
const workspace = demoWorkspace();
describe("imports are useful without assuming personal preferences", () => {
  it("reads quoted multiline CSV and does not assume a saved place was visited", () => {
    const r = parseCSV(
      'Title,Note,URL,Tags\n"Quiet, Cafe","A lovely\nwindow seat",https://www.google.com/maps/place/test,coffee',
    );
    expect(r.memories).toHaveLength(1);
    expect(r.memories[0].title).toBe("Quiet, Cafe");
    expect(r.memories[0].notes).toContain("\n");
    expect(r.memories[0].status).toBe("saved");
    expect(r.memories[0].feeling).toBe("unrated");
  });
  it("rejects CSV with no title column", () =>
    expect(() => parseCSV("hello,world\na,b")).toThrow("title"));
  it("reads personal records and preserves ratings", () =>
    expect(
      parseJSON(
        JSON.stringify([
          {
            title: "Tea",
            feeling: "loved",
            status: "visited",
            latitude: 0,
            longitude: 0,
          },
        ]),
      ).memories[0],
    ).toMatchObject({
      title: "Tea",
      feeling: "loved",
      status: "visited",
      latitude: 0,
      longitude: 0,
    }));
  it("reads Google saved-place GeoJSON", () => {
    const r = parseJSON(
      JSON.stringify({
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            properties: {
              Location: { "Business Name": "Quiet Cafe", Address: "Portland" },
              "Google Maps URL": "https://www.google.com/maps/place/test",
            },
            geometry: { type: "Point", coordinates: [-122.6, 45.5] },
          },
        ],
      }),
    );
    expect(r.memories[0]).toMatchObject({
      title: "Quiet Cafe",
      latitude: 45.5,
      longitude: -122.6,
      status: "saved",
    });
  });
  it("reads legacy Timeline and skips activity-only segments", () => {
    const r = parseJSON(
      JSON.stringify({
        timelineObjects: [
          {
            placeVisit: {
              location: {
                name: "Cafe",
                latitudeE7: 455000000,
                longitudeE7: -1226000000,
              },
              duration: { startTimestamp: "2026-01-02T00:00:00Z" },
            },
          },
          { activitySegment: {} },
        ],
      }),
    );
    expect(r.memories[0]).toMatchObject({
      title: "Cafe",
      date: "2026-01-02",
      latitude: 45.5,
      longitude: -122.6,
    });
    expect(r.warnings.length).toBeGreaterThan(0);
  });
  it("reads device Timeline semantic segments without inventing a venue name", () => {
    const r = parseJSON(
      JSON.stringify({
        semanticSegments: [
          {
            startTime: "2026-03-01T09:00:00Z",
            visit: {
              topCandidate: { placeLocation: { latLng: "45.5°, -122.6°" } },
            },
          },
        ],
      }),
    );
    expect(r.memories[0].title).toContain("Timeline visit");
    expect(r.memories[0]).toMatchObject({
      latitude: 45.5,
      longitude: -122.6,
      feeling: "unrated",
    });
  });
  it("handles the older array Timeline geo string", () => {
    const r = parseJSON(
      JSON.stringify([
        {
          startTime: "2026-03-01T09:00:00Z",
          visit: { topCandidate: { placeLocation: "geo:45.5,-122.6" } },
        },
      ]),
    );
    expect(r.memories[0]).toMatchObject({ latitude: 45.5, longitude: -122.6 });
  });
  it("imports notes without inferring visits", () =>
    expect(parseText("My trip\nI booked a dinner.").memories[0]).toMatchObject({
      title: "My trip",
      kind: "note",
      status: "note",
      feeling: "unrated",
    }));
  it("rejects empty notes", () => expect(() => parseText("  ")).toThrow());
  it("parses an email subject/body and keeps it a note", async () => {
    const r = await parseEmail(
      "From: Test <test@example.com>\r\nSubject: Reservation at Test Cafe\r\nDate: Wed, 11 Nov 2026 10:00:00 +0000\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nYour table is booked for Friday.",
    );
    expect(r.memories[0]).toMatchObject({
      title: "Reservation at Test Cafe",
      status: "note",
      kind: "note",
      feeling: "unrated",
      date: "2026-11-11",
    });
    expect(r.memories[0].notes).toContain("Friday");
  });
  it("parses multiple MBOX messages", async () => {
    const input =
      "From test@example.com Wed Nov 11 10:00:00 2026\nSubject: One\n\nFirst note\nFrom test@example.com Wed Nov 11 11:00:00 2026\nSubject: Two\n\nSecond note";
    expect((await parseEmail(input)).memories.map((m) => m.title)).toEqual([
      "One",
      "Two",
    ]);
  });
  it("rejects oversized files before reading them", async () => {
    let read = false;
    await expect(
      parseFile({
        name: "big.json",
        size: 11 * 1024 * 1024,
        text: async () => {
          read = true;
          return "{}";
        },
      }),
    ).rejects.toThrow("10 MB");
    expect(read).toBe(false);
  });
  it("rejects unsupported files and JSON shapes", async () => {
    await expect(
      parseFile({ name: "x.pdf", size: 1, text: async () => "x" }),
    ).rejects.toThrow("Choose");
    expect(() => parseJSON("{}")).toThrow("not supported");
  });
  it("limits an archive to 1000 memories", () =>
    expect(
      parseJSON(
        JSON.stringify(
          Array.from({ length: 1005 }, (_, i) => ({ title: `Place ${i}` })),
        ),
      ).memories,
    ).toHaveLength(1000));
});
describe("data integrity and safe rendering inputs", () => {
  it("deduplicates repeat imports but keeps distinct visits", () => {
    const m = normalizeMemory({
      title: "Tea",
      date: "2026-01-02",
      notes: "Nice",
    })!;
    expect(
      mergeMemories(
        [m],
        [
          { ...m, id: "other" },
          { ...m, id: "another", date: "2026-01-03" },
        ],
      ),
    ).toMatchObject({ added: 1, duplicates: 1 });
  });
  it("rejects executable and deceptive links", () => {
    [
      "javascript:alert(1)",
      "https://google.com.evil.example/maps",
      "http://www.google.com/maps",
      "https://example.com",
    ].forEach((s) => expect(safeMapsUrl(s)).toBeUndefined());
    expect(safeMapsUrl("https://maps.app.goo.gl/example")).toBeTruthy();
  });
  it("encodes map queries instead of interpolating markup", () =>
    expect(mapsUrl(normalizeMemory({ title: "<script>&a=b" })!)).toContain(
      "%3Cscript%3E%26a%3Db",
    ));
  it("rejects invalid dates and coordinates", () => {
    expect(validDate("2026-02-30")).toBe("");
    expect(validDate("2026-02-28T00:00:00Z")).toBe("2026-02-28");
    expect(coordinates(999, 20)).toEqual({});
    expect(coordinates("", "")).toEqual({});
    expect(coordinates(0, 0)).toEqual({ latitude: 0, longitude: 0 });
  });
  it("normalizes hostile and malformed fields instead of trusting JSON", () => {
    expect(normalizeMemory(null)).toBeNull();
    expect(normalizeMemory({ title: { foo: "x" } })).toBeNull();
    expect(
      normalizeMemory({
        title: "A",
        tags: [{ bad: true }, "quiet"],
        feeling: "definitely",
      })!,
    ).toMatchObject({ tags: ["quiet"], feeling: "unrated" });
  });
  it("round-trips workspace data and preferences", () => {
    const r = restoreWorkspace(JSON.parse(JSON.stringify(workspace)))!;
    expect(r.memories.map((m) => m.id)).toEqual(
      workspace.memories.map((m) => m.id),
    );
    expect(r.preferences).toEqual(workspace.preferences);
    expect(r.mode).toBe("demo");
  });
  it("does not restore unknown backup formats", () => {
    expect(restoreWorkspace({ memories: [] })).toBeNull();
    expect(
      restoreWorkspace({ version: 1, memories: [], mode: "unknown" }),
    ).toBeNull();
  });
});
describe("assistant stays grounded in evidence", () => {
  it("does not substitute another city when the requested city has no records", () => {
    const a = answerQuestion(
      "Recommend a cafe in Paris",
      workspace.memories,
      workspace.preferences,
    );
    expect(a.evidence).toHaveLength(0);
    expect(a.search?.url).toContain("Paris");
    expect(
      answerQuestion(
        "What was my favorite cafe in Paris?",
        workspace.memories,
        workspace.preferences,
      ).evidence,
    ).toHaveLength(0);
  });
  it("finds the Japanese place from a natural question", () =>
    expect(
      answerQuestion(
        "What was that quiet Japanese place?",
        workspace.memories,
        workspace.preferences,
      ).evidence[0].title,
    ).toBe("Dinner at Kumo"));
  it("respects an explicit city for retrieval", () =>
    expect(
      rankMemories("coffee in Portland", workspace.memories).every(
        (x) => x.memory.city === "Portland",
      ),
    ).toBe(true));
  it("abstains when there is no evidence", () => {
    const answer = answerQuestion(
      "What is my passport number?",
      workspace.memories,
      workspace.preferences,
    );
    expect(answer.evidence).toHaveLength(0);
    expect(answer.text).toContain("could not find");
  });
  it("labels saved places as unvisited", () =>
    expect(
      answerQuestion(
        "North Shore Tea House",
        workspace.memories,
        workspace.preferences,
      ).text,
    ).toContain("not marked it visited"));
  it("does not recommend disliked or unvisited places", () => {
    const answer = answerQuestion(
      "Where should I go this weekend?",
      workspace.memories,
      workspace.preferences,
    );
    expect(
      answer.evidence.every(
        (m) => m.status === "visited" && ["loved", "liked"].includes(m.feeling),
      ),
    ).toBe(true);
    expect(answer.evidence.some((m) => m.tags.includes("loud"))).toBe(false);
    expect(answer.search?.url).toContain("https://www.google.com/maps/search/");
  });
  it("does not claim a positive visit exists in a new city", () => {
    const a = answerQuestion(
      "Recommend a place in Seattle",
      workspace.memories,
      workspace.preferences,
    );
    expect(a.evidence).toHaveLength(0);
    expect(a.search?.url).toContain("Seattle");
  });
  it("requires multiple positive memories for a pattern", () => {
    const insights = preferenceInsights(workspace.memories);
    expect(insights.every((i) => i.evidence.length >= 2)).toBe(true);
    expect(preferenceInsights([workspace.memories[0]])).toEqual([]);
  });
  it("labels patterns as uncertain and includes intentions", () => {
    const a = answerQuestion(
      "What have you learned about me?",
      workspace.memories,
      workspace.preferences,
    );
    expect(a.text).toContain("not facts");
    expect(a.text).toContain(workspace.preferences.goal);
  });
  it("shows helpful onboarding when empty", () =>
    expect(
      answerQuestion("coffee", [], { likes: [], avoids: [], goal: "" }).text,
    ).toContain("first memory"));
  it("accepts real semantic scores without requiring keyword overlap", () => {
    const m = normalizeMemory({ title: "A", notes: "Lakeside stroll" })!;
    expect(
      rankMemories("peaceful waterside exercise", [m], { [m.id]: 0.75 })[0]
        .memory.id,
    ).toBe(m.id);
  });
});
