import type { Memory, Workspace } from "./types";
const entries: Partial<Memory>[] = [
  {
    title: "Sunday at Juniper",
    city: "San Francisco",
    date: "2026-11-22",
    notes:
      "A slow Sunday morning. Great oat cappuccino, sunny window seats, and enough quiet to finally finish my book. I would come back here on my own.",
    tags: ["coffee", "quiet", "solo", "sunny"],
    feeling: "loved",
    latitude: 37.7599,
    longitude: -122.4217,
  },
  {
    title: "Dinner at Kumo",
    city: "New York",
    date: "2026-11-14",
    notes:
      "Small Japanese restaurant with a peaceful counter. The mushroom donburi was my favorite. Dinner for two, about $65. Booked a week ahead.",
    tags: ["Japanese", "quiet", "date night", "vegetarian"],
    feeling: "loved",
    latitude: 40.7282,
    longitude: -73.9874,
  },
  {
    title: "A table at Marigold",
    city: "San Francisco",
    date: "2026-11-08",
    notes:
      "Dinner with friends. Seasonal vegetables, thoughtful sharing plates, warm light. Loved the food, but the music was too loud for a long conversation.",
    tags: ["seasonal", "vegetarian", "friends", "loud"],
    feeling: "liked",
    latitude: 37.7645,
    longitude: -122.4312,
  },
  {
    title: "A quieter kind of weekend",
    city: "",
    date: "2026-11-05",
    kind: "note",
    status: "note",
    notes:
      "I want more unplanned mornings: a long walk, somewhere to read, a coffee without checking my phone. Trying one new neighborhood each month feels like enough adventure.",
    tags: ["reflection", "weekend", "reading"],
    feeling: "unrated",
  },
  {
    title: "Botanical garden walk",
    city: "San Francisco",
    date: "2026-10-31",
    notes:
      "Spent two hours wandering the garden after the rain. The most relaxed I have felt all week. Next time bring a book and a picnic.",
    tags: ["outdoors", "quiet", "walking", "weekend"],
    feeling: "loved",
    latitude: 37.7677,
    longitude: -122.4697,
  },
  {
    title: "Little Ember Bakery",
    city: "Portland",
    date: "2026-10-18",
    notes:
      "Cardamom bun and a filter coffee before the train. Cozy neighborhood spot. A little crowded, but worth the stop.",
    tags: ["bakery", "coffee", "travel"],
    feeling: "liked",
    latitude: 45.5234,
    longitude: -122.6544,
  },
  {
    title: "Dinner ideas for Seattle",
    city: "Seattle",
    date: "2026-10-12",
    kind: "note",
    status: "note",
    notes:
      "For the next trip: a small Japanese place with vegetarian options, a long waterfront walk, and a cafe with a reading corner. Keep dinners around $35 per person.",
    tags: ["travel", "Japanese", "vegetarian", "budget"],
    feeling: "unrated",
  },
  {
    title: "Neon Room",
    city: "New York",
    date: "2026-10-02",
    notes:
      "Good cocktails but very loud and expensive. Not the right place to catch up. Would choose somewhere quieter next time.",
    tags: ["cocktails", "loud", "expensive"],
    feeling: "avoid",
    latitude: 40.7222,
    longitude: -73.9997,
  },
  {
    title: "North Shore Tea House",
    city: "Seattle",
    date: "",
    notes:
      "Saved after a friend mentioned the quiet upstairs seating. Have not visited yet.",
    tags: ["tea", "quiet", "reading"],
    status: "saved",
    feeling: "unrated",
    latitude: 47.613,
    longitude: -122.342,
  },
];
export function demoWorkspace(): Workspace {
  return {
    version: 1,
    mode: "demo",
    preferences: {
      likes: ["Quiet spaces", "Vegetarian options", "Independent cafes"],
      avoids: ["Loud music"],
      goal: "Make more time for slow weekends and discovering a new neighborhood.",
    },
    memories: entries.map((entry, i) => ({
      id: `demo-${i}`,
      kind: "place",
      title: "",
      city: "",
      date: "",
      notes: "",
      tags: [],
      feeling: "unrated",
      status: "visited",
      source:
        i === 1
          ? "Sample reservation + personal note"
          : i === 3 || i === 6
            ? "Sample journal"
            : "Sample personal note",
      sourceText: entry.notes || "",
      createdAt: "2026-11-22T12:00:00.000Z",
      ...entry,
    })),
  };
}
