import type { Answer, Memory, Preferences } from "./types";
import { mapsSearch, searchable } from "./lib";
const STOP = new Set(
  "a an the i me my we our you your what where when which that this was were is are am to for of at in on it have had has do did can could would should find tell show remember recall about from some something with and or like liked love loved place places restaurant restaurants cafe cafes go went last again please want".split(
    " ",
  ),
);
const synonyms: Record<string, string[]> = {
  peaceful: ["quiet", "calm"],
  calm: ["quiet", "peaceful"],
  quiet: ["peaceful", "calm", "reading"],
  cafe: ["coffee", "cappuccino", "espresso"],
  coffee: ["cafe", "cappuccino", "espresso"],
  japanese: ["sushi", "donburi", "ramen"],
  outdoors: ["garden", "park", "walking"],
  cheap: ["budget", "affordable"],
  veggie: ["vegetarian", "vegetables"],
  alone: ["solo"],
  noisy: ["loud"],
  dinner: ["restaurant", "dining"],
  book: ["reading"],
  brunch: ["breakfast", "bakery"],
};
export function tokens(input: string): string[] {
  return input.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
}
function requestedCity(query: string, memories: Memory[]): string {
  const known = [...new Set(memories.map((m) => m.city).filter(Boolean))]
    .sort((a, b) => b.length - a.length)
    .find((city) => query.toLowerCase().includes(city.toLowerCase()));
  if (known) return known;
  const candidate =
    query
      .match(/\bin\s+([\p{L}][\p{L}\s,.-]{1,50}?)(?:[?!.]|$)/iu)?.[1]
      ?.trim() || "";
  return /^(my|the|a|this|that|our|your)\b/i.test(candidate) ? "" : candidate;
}
export function rankMemories(
  query: string,
  memories: Memory[],
  semantic: Record<string, number> = {},
) {
  const terms = tokens(query).filter((t) => !STOP.has(t));
  const expanded = new Set(terms.flatMap((t) => [t, ...(synonyms[t] || [])]));
  const city = requestedCity(query, memories);
  const ranked = memories
    .map((m) => {
      const words = tokens(searchable(m));
      let score = [...expanded].reduce(
        (sum, term) =>
          sum +
          (words.includes(term)
            ? tokens(m.title).includes(term)
              ? 3
              : 1.5
            : 0),
        0,
      );
      if (city && !m.city.toLowerCase().includes(city.toLowerCase()))
        return { memory: m, score: -1 };
      if (query.toLowerCase().includes(m.title.toLowerCase())) score += 6;
      // Semantic hits need a minimum similarity, otherwise abstain instead of inventing relevance.
      if ((semantic[m.id] || 0) >= 0.32) score += (semantic[m.id] || 0) * 7;
      return { memory: m, score };
    })
    .filter((x) => x.score > 0)
    .sort(
      (a, b) => b.score - a.score || b.memory.date.localeCompare(a.memory.date),
    );
  return ranked;
}
export function preferenceInsights(memories: Memory[]) {
  const positives = memories.filter((m) =>
    ["loved", "liked"].includes(m.feeling),
  );
  const groups = new Map<string, Memory[]>();
  positives.forEach((m) =>
    m.tags.forEach((t) => {
      const key = t.toLowerCase();
      groups.set(key, [...(groups.get(key) || []), m]);
    }),
  );
  return [...groups.entries()]
    .filter(([, items]) => items.length >= 2)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 6)
    .map(([tag, evidence]) => ({ tag, evidence }));
}
export function answerQuestion(
  question: string,
  memories: Memory[],
  preferences: Preferences,
  semantic: Record<string, number> = {},
): Answer {
  if (!memories.length)
    return {
      text: "Your atlas is waiting for its first memory. Add a place, paste a note, or import a file. Then I can find things in your own records and show you the source.",
      evidence: [],
    };
  const q = question.toLowerCase();
  if (
    /\b(preferences?|patterns?|learned|about me|my taste|understand me)\b/.test(
      q,
    )
  ) {
    const insights = preferenceInsights(memories);
    const confirmed = preferences.likes.length
      ? `You have told me you like ${preferences.likes.join(", ")}.`
      : "You have not confirmed any preferences yet.";
    const patterns = insights.length
      ? ` Your positively rated memories often mention ${insights.map((x) => x.tag).join(", ")}. These are possible patterns, not facts about you.`
      : " I need at least two positively rated memories with a shared tag before suggesting a pattern.";
    return {
      text: `${confirmed}${patterns}${preferences.avoids.length ? ` You prefer to avoid ${preferences.avoids.join(", ")}.` : ""}${preferences.goal ? ` Your current intention: “${preferences.goal}”` : ""}`,
      evidence: [
        ...new Map(
          insights.flatMap((x) => x.evidence).map((m) => [m.id, m]),
        ).values(),
      ].slice(0, 4),
    };
  }
  if (
    /\b(recommend|suggest|next|similar|weekend|should i|where to)\b/.test(q)
  ) {
    const ranked = rankMemories(question, memories, semantic);
    const requested = requestedCity(question, memories);
    const eligible = memories.filter(
      (m) =>
        m.kind === "place" &&
        (!requested ||
          m.city.toLowerCase().includes(requested.toLowerCase())) &&
        ["loved", "liked"].includes(m.feeling) &&
        m.status === "visited" &&
        !preferences.avoids.some((a) => {
          const s = a.toLowerCase();
          return m.tags.some(
            (t) => s.includes(t.toLowerCase()) || t.toLowerCase().includes(s),
          );
        }),
    );
    const matching = ranked
      .filter((x) => eligible.some((m) => m.id === x.memory.id))
      .map((x) => x.memory);
    const picks = (matching.length ? matching : eligible).slice(0, 3);
    const city = requested || picks[0]?.city || "";
    const searchTerms = [
      preferences.likes.slice(0, 2).join(" "),
      /coffee|cafe/.test(q) ? "cafes" : "restaurants",
      city,
    ]
      .filter(Boolean)
      .join(" ");
    const reference = picks.length
      ? `From the places you marked positively, ${picks.map((m) => m.title).join(" and ")} ${picks.length > 1 ? "are" : "is"} worth revisiting.`
      : "I do not have a positively rated visit matching this request yet. Rate a place you have visited to make these suggestions more personal.";
    return {
      text: `${reference}${preferences.likes.length ? ` Your stated preferences: ${preferences.likes.join(", ")}.` : ""}${preferences.goal ? ` Keep your current intention in mind: “${preferences.goal}”` : ""} For something new, open the Maps search below. It is a search based on your preferences, not a verified recommendation; check current hours and availability there.`,
      evidence: picks,
      search: {
        label: `Explore ${city || "new places"} on Google Maps`,
        url: mapsSearch(searchTerms),
      },
    };
  }
  const avoid = /\b(dislike|avoid|hated|hate|didn.t like)\b/.test(q);
  const positive =
    !avoid && /\b(favorite|favourite|loved|liked|love)\b/.test(q);
  const ratedPool = avoid
    ? memories.filter((m) => m.feeling === "avoid")
    : positive
      ? memories.filter((m) => ["loved", "liked"].includes(m.feeling))
      : memories;
  const requested = requestedCity(question, memories);
  const pool = requested
    ? ratedPool.filter((m) =>
        m.city.toLowerCase().includes(requested.toLowerCase()),
      )
    : ratedPool;
  const ranked = rankMemories(question, pool, semantic);
  const general = /\b(recent|latest|last memories|all memories)\b/.test(q);
  const picks = ranked.length
    ? ranked.slice(0, 4).map((x) => x.memory)
    : general || avoid || positive
      ? [...pool].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)
      : [];
  if (!picks.length)
    return {
      text: "I could not find enough evidence in your saved records to answer that. Try a place name, city, tag, or phrase from a note. On-device AI search can also help with related meanings. I will not fill in a missing memory.",
      evidence: [],
    };
  const lead = picks[0];
  const status =
    lead.status === "reservation"
      ? "This is a reservation, not a confirmed visit."
      : lead.status === "saved"
        ? "This place is saved, but you have not marked it visited."
        : lead.kind === "note"
          ? "This comes from one of your notes."
          : `You recorded this as a visit${lead.feeling !== "unrated" ? ` and rated it “${lead.feeling}”` : ""}.`;
  return {
    text: `The closest match is “${lead.title}”${lead.city ? ` in ${lead.city}` : ""}. ${status}${lead.notes ? ` Your record says: “${lead.notes.slice(0, 320)}${lead.notes.length > 320 ? "…" : ""}”` : ""}${picks.length > 1 ? ` I found ${picks.length - 1} other possible ${picks.length === 2 ? "match" : "matches"} below.` : ""}`,
    evidence: picks,
  };
}
