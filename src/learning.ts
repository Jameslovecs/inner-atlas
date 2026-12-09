import type { ContextCategory, ContextMeta, Memory } from "./types";
import { MAX_MEMORIES } from "./lib";
import {
  contextMeta,
  contextFreshness,
  makeContext,
  updateContext,
} from "./context";

export interface LearningDraft {
  id: string;
  title: string;
  text: string;
  excerpt: string;
  category: ContextCategory;
  sharing: ContextMeta["sharing"];
  selected: boolean;
  replacesId?: string;
  method: "text" | "semantic";
}
export interface LearningReceipt {
  added: Memory[];
  before: Memory[];
  after: Memory[];
}
const normalized = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const terms = (s: string) =>
  new Set(
    normalized(s)
      .split(" ")
      .filter(
        (w) =>
          w.length > 3 &&
          ![
            "that",
            "this",
            "with",
            "have",
            "from",
            "about",
            "really",
            "would",
          ].includes(w),
      ),
  );

export function guessCategory(s: string): ContextCategory {
  if (
    /\b(budget|allerg\w*|cannot|can't|must not|no spending|limit|constraint|avoid)\b/i.test(
      s,
    )
  )
    return "constraints";
  if (/\b(goal|aim|hoping|hope to|trying to|want to|working toward)\b/i.test(s))
    return "goals";
  if (/\b(prefer|love|like|enjoy|hate|dislike|favorite|favourite)\b/i.test(s))
    return "preferences";
  if (
    /\b(partner|wife|husband|friend|daughter|son|family|parent|children)\b/i.test(
      s,
    )
  )
    return "relationships";
  if (
    /\b(work|job|career|designer|engineer|founder|project|building|business|student|study)\b/i.test(
      s,
    )
  )
    return "work";
  if (
    /\b(schedule|morning|evening|hours?|routine|commute|every|weekdays)\b/i.test(
      s,
    )
  )
    return "logistics";
  if (
    /\b(visited|went|tried|restaurant|cafe|trip|experience|learned)\b/i.test(s)
  )
    return "experiences";
  if (/\b(name|live|based|grew up|born|speak|am a|i'm a)\b/i.test(s))
    return "background";
  return "other";
}

export function draftCheckIn(input: string): LearningDraft[] {
  const text = input.trim();
  if (!text)
    throw new Error("Tell your Digital U something you want it to remember.");
  if (text.length > 10000)
    throw new Error(
      "Keep a check-in within 10,000 characters, or import a file.",
    );
  // Keep the visitor's words verbatim. Suggestions never turn quoted or third-person text into personal facts.
  const paragraphs = text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const segments = paragraphs.flatMap((p) => {
    const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
    return [...segmenter.segment(p)]
      .map((s) => s.segment.trim())
      .filter(Boolean);
  });
  const chunks =
    segments.length > 8
      ? [...segments.slice(0, 7), segments.slice(7).join("\n")]
      : segments;
  return chunks.map((chunk) => ({
    id: crypto.randomUUID(),
    title: chunk.replace(/^[-*•]\s*/, "").slice(0, 90),
    text: chunk,
    excerpt: chunk,
    category: guessCategory(chunk),
    sharing: "review",
    selected: true,
    method: "text",
  }));
}

export function relatedMemories(draft: LearningDraft, memories: Memory[]) {
  const ownTerms = terms(draft.text);
  return memories
    .filter((m) => contextMeta(m).state === "active")
    .map((memory) => {
      const text = memory.notes || memory.sourceText || memory.title;
      const other = terms(text);
      const overlap = [...ownTerms].filter((t) => other.has(t)).length;
      const score = overlap / Math.max(1, Math.min(ownTerms.size, other.size));
      const duplicate = normalized(text) === normalized(draft.text);
      return { memory, score: duplicate ? 1 : score, duplicate };
    })
    .filter((x) => x.duplicate || x.score >= 0.45)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

export const CATEGORY_ANCHORS: { category: ContextCategory; text: string }[] = [
  {
    category: "background",
    text: "My personal background, identity, where I live, languages and education.",
  },
  {
    category: "work",
    text: "My work, career, professional role, current projects, studies and business.",
  },
  {
    category: "goals",
    text: "My goals, ambitions, desired outcomes and what I want to achieve.",
  },
  {
    category: "preferences",
    text: "What I enjoy and dislike, personal taste, food, style and communication preferences.",
  },
  {
    category: "constraints",
    text: "My restrictions, budget limits, non-negotiables, things to avoid and accessibility needs.",
  },
  {
    category: "relationships",
    text: "My family, friends, partner, colleagues and people in my life.",
  },
  {
    category: "logistics",
    text: "My daily routine, available time, schedule, commute and practical arrangements.",
  },
  {
    category: "experiences",
    text: "Experiences I had, places I visited, decisions I made and what I learned.",
  },
];
export const anchorMemories: Memory[] = CATEGORY_ANCHORS.map((a) => ({
  id: `category-${a.category}`,
  title: a.text,
  notes: a.text,
  sourceText: a.text,
  kind: "note",
  status: "note",
  source: "Category description",
  city: "",
  date: "",
  tags: [],
  feeling: "unrated",
  createdAt: "2026-01-01T00:00:00.000Z",
}));
export function applySemanticCategory(
  draft: LearningDraft,
  scores: Record<string, number>,
): LearningDraft {
  const sorted = CATEGORY_ANCHORS.map((a) => ({
    ...a,
    score: scores[`category-${a.category}`] ?? -1,
  })).sort((a, b) => b.score - a.score);
  if (sorted[0].score < 0.28 || sorted[0].score - sorted[1].score < 0.035)
    return draft;
  return { ...draft, category: sorted[0].category, method: "semantic" };
}

export function applyCheckIn(
  memories: Memory[],
  drafts: LearningDraft[],
  source = "My check-in",
): { memories: Memory[]; receipt: LearningReceipt; duplicates: number } {
  const selected = drafts.filter((d) => d.selected);
  if (!selected.length) throw new Error("Select at least one memory to keep.");
  const result = [...memories],
    added: Memory[] = [],
    before: Memory[] = [],
    after: Memory[] = [];
  const replaced = new Set<string>();
  let duplicates = 0;
  for (const draft of selected) {
    if (!draft.text.trim() || !draft.title.trim())
      throw new Error("Every selected memory needs a title and text.");
    if (draft.text.length > 10000 || draft.title.length > 200)
      throw new Error(
        "A memory exceeds the text limit. Shorten it before saving.",
      );
    const duplicate = result.some(
      (m) =>
        contextMeta(m).state === "active" &&
        normalized(m.notes || m.sourceText || m.title) ===
          normalized(draft.text),
    );
    if (duplicate && !draft.replacesId) {
      duplicates++;
      continue;
    }
    let old: Memory | undefined;
    if (draft.replacesId) {
      old = result.find((m) => m.id === draft.replacesId);
      if (!old || contextMeta(old).state !== "active" || replaced.has(old.id))
        throw new Error(
          "The memory you want to update changed. Review the check-in again.",
        );
      replaced.add(old.id);
      before.push(old);
      const archived = updateContext(old, { state: "archived" });
      after.push(archived);
      result[result.findIndex((m) => m.id === old!.id)] = archived;
    }
    if (result.length >= MAX_MEMORIES)
      throw new Error(
        "Your vault has reached 1,000 records. Export a backup and free space before adding more.",
      );
    let m = makeContext({
      title: draft.title,
      body: draft.text,
      category: draft.category,
      sharing:
        old && contextMeta(old).sharing === "private"
          ? "private"
          : draft.sharing,
      pinned: old ? contextMeta(old).pinned : false,
      current: true,
      source,
    });
    m = {
      ...m,
      sourceText: draft.excerpt,
      context: { ...contextMeta(m), ...(old ? { replacesId: old.id } : {}) },
    };
    result.push(m);
    added.push(m);
  }
  return { memories: result, receipt: { added, before, after }, duplicates };
}

export function undoCheckIn(
  memories: Memory[],
  receipt: LearningReceipt,
): Memory[] {
  const expected = [...receipt.added, ...receipt.after];
  for (const m of expected) {
    const current = memories.find((x) => x.id === m.id);
    if (!current || JSON.stringify(current) !== JSON.stringify(m))
      throw new Error(
        "These memories changed after saving. Review them in My memory instead of undoing.",
      );
  }
  const addedIds = new Set(receipt.added.map((m) => m.id));
  return memories
    .filter((m) => !addedIds.has(m.id))
    .map((m) => receipt.before.find((old) => old.id === m.id) || m);
}

export function profileSections(memories: Memory[]) {
  const active = memories.filter((m) => contextMeta(m).state === "active");
  return [
    "background",
    "work",
    "goals",
    "preferences",
    "constraints",
    "relationships",
    "logistics",
    "experiences",
    "other",
  ]
    .map((category) => ({
      category: category as ContextCategory,
      memories: active
        .filter((m) => contextMeta(m).category === category)
        .sort(
          (a, b) =>
            Number(contextMeta(b).pinned) - Number(contextMeta(a).pinned) ||
            contextMeta(b).updatedAt.localeCompare(contextMeta(a).updatedAt),
        ),
    }))
    .filter((s) => s.memories.length);
}

export function nextQuestion(memories: Memory[]) {
  const active = memories.filter((m) => contextMeta(m).state === "active");
  const categories = new Set(active.map((m) => contextMeta(m).category));
  const questions: [ContextCategory, string, string][] = [
    [
      "background",
      "What should I know about you?",
      "Your background, where you are, or a little about your life.",
    ],
    [
      "goals",
      "What matters to you right now?",
      "A goal you care about, or a change you want to make.",
    ],
    [
      "preferences",
      "What makes advice feel like you?",
      "The way you like to work, make decisions, or spend your time.",
    ],
    [
      "constraints",
      "What should I always take into account?",
      "A practical boundary, time limit, or something to avoid.",
    ],
  ];
  return (
    questions.find(
      ([category]) =>
        !(active.length > 0 && category === "background") &&
        !categories.has(category),
    ) ||
    ([
      "other",
      "What has changed since we last talked?",
      "A new preference, a small win, or something that no longer fits.",
    ] as const)
  );
}

export function readyMemories(memories: Memory[]) {
  return memories.filter(
    (m) =>
      contextMeta(m).state === "active" &&
      contextMeta(m).sharing !== "private" &&
      contextFreshness(m) !== "review_due",
  );
}
