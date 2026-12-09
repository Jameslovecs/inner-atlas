import { describe, expect, it } from "vitest";
import {
  applyCheckIn,
  applySemanticCategory,
  draftCheckIn,
  guessCategory,
  nextQuestion,
  profileSections,
  readyMemories,
  relatedMemories,
  undoCheckIn,
} from "./learning";
import { contextMeta, makeContext, updateContext } from "./context";
import { restoreWorkspace } from "./lib";

describe("learning from a check-in", () => {
  it("splits a natural check-in into reviewable quotes, retaining attribution", () => {
    const drafts = draftCheckIn(
      "I live in Seattle. My friend likes crowds.\nI prefer quiet cafes.",
    );
    expect(drafts.map((d) => d.text)).toEqual([
      "I live in Seattle.",
      "My friend likes crowds.",
      "I prefer quiet cafes.",
    ]);
    expect(
      drafts.every((d) => d.text === d.excerpt && d.sharing === "review"),
    ).toBe(true);
    expect(drafts[1].text).not.toBe("I like crowds.");
  });
  it("preserves overflow text while keeping review to eight cards", () => {
    const drafts = draftCheckIn(
      Array.from({ length: 20 }, (_, i) => `Fact number ${i}.`).join("\n"),
    );
    expect(drafts).toHaveLength(8);
    expect(drafts[7].text).toContain("Fact number 19.");
  });
  it("does not split decimal budgets or abbreviations into invented facts", () => {
    const drafts = draftCheckIn("My budget is $12.50. I prefer tea.");
    expect(drafts[0].text).toBe("My budget is $12.50.");
  });
  it("rejects empty and oversized input", () => {
    expect(() => draftCheckIn("  ")).toThrow("Tell");
    expect(() => draftCheckIn("x".repeat(10001))).toThrow("10,000");
  });
  it("uses conservative editable category suggestions", () => {
    expect(guessCategory("My budget is $50.")).toBe("constraints");
    expect(guessCategory("My goal is to launch an app.")).toBe("goals");
    expect(guessCategory("I prefer a short answer.")).toBe("preferences");
    expect(guessCategory("Unclassified information.")).toBe("other");
  });
  it("uses semantic categories only with a clear enough match", () => {
    const draft = draftCheckIn("A note about my life.")[0];
    expect(
      applySemanticCategory(draft, {
        "category-work": 0.5,
        "category-goals": 0.3,
      }),
    ).toMatchObject({ category: "work", method: "semantic", text: draft.text });
    expect(
      applySemanticCategory(draft, {
        "category-work": 0.5,
        "category-goals": 0.49,
      }),
    ).toEqual(draft);
    expect(applySemanticCategory(draft, {})).toEqual(draft);
  });
  it("saves only selected entries and preserves their original excerpt", () => {
    const drafts = draftCheckIn("I live in Seattle. I prefer tea.");
    drafts[0].text = "I now live in Portland.";
    drafts[1].selected = false;
    const result = applyCheckIn([], drafts, "My edited check-in");
    expect(result.memories).toHaveLength(1);
    expect(result.memories[0]).toMatchObject({
      notes: "I now live in Portland.",
      sourceText: "I live in Seattle.",
      source: "My edited check-in",
    });
    expect(result.memories[0].context?.reviewedAt).toBeTruthy();
  });
  it("skips exact duplicates and does not learn twice from a double submission", () => {
    const drafts = draftCheckIn("I prefer quiet cafes.");
    const first = applyCheckIn([], drafts);
    const second = applyCheckIn(first.memories, drafts);
    expect(second.memories).toHaveLength(1);
    expect(second.duplicates).toBe(1);
    expect(second.receipt.added).toHaveLength(0);
  });
  it("suggests related active memories without silently replacing them", () => {
    const first = applyCheckIn(
      [],
      draftCheckIn("My project budget is fifty dollars."),
    ).memories;
    const next = draftCheckIn("My project budget is now twenty dollars.");
    expect(relatedMemories(next[0], first)[0].memory.id).toBe(first[0].id);
    const saved = applyCheckIn(first, next);
    expect(
      saved.memories.filter((m) => contextMeta(m).state === "active"),
    ).toHaveLength(2);
  });
  it("an explicit update archives the old version and preserves the history link", () => {
    const first = applyCheckIn(
      [],
      draftCheckIn("My project budget is fifty dollars."),
    ).memories;
    const drafts = draftCheckIn("My project budget is now twenty dollars.");
    drafts[0].replacesId = first[0].id;
    const result = applyCheckIn(first, drafts);
    expect(result.memories[0].context?.state).toBe("archived");
    expect(result.memories[0].notes).toBe(first[0].notes);
    expect(result.memories[1].context?.replacesId).toBe(first[0].id);
    const restored = restoreWorkspace({
      version: 1,
      mode: "personal",
      memories: result.memories,
      preferences: {},
    })!;
    expect(restored.memories[1].context?.replacesId).toBe(first[0].id);
  });
  it("undo restores the old version and keeps unrelated later additions", () => {
    const before = applyCheckIn(
      [],
      draftCheckIn("My goal is to launch a project."),
    ).memories;
    const drafts = draftCheckIn("My goal is to improve that project.");
    drafts[0].replacesId = before[0].id;
    const update = applyCheckIn(before, drafts);
    const later = applyCheckIn(update.memories, draftCheckIn("I prefer tea."));
    const undone = undoCheckIn(later.memories, update.receipt);
    expect(undone).toHaveLength(2);
    expect(undone[0]).toEqual(before[0]);
    expect(undone[1].notes).toBe("I prefer tea.");
  });
  it("updating private information never weakens its sharing default", () => {
    const before = applyCheckIn(
      [],
      draftCheckIn("My private project budget is fifty dollars."),
    ).memories;
    before[0] = updateContext(before[0], { sharing: "private" });
    const drafts = draftCheckIn("My private project budget is twenty dollars.");
    drafts[0].replacesId = before[0].id;
    drafts[0].sharing = "reusable";
    const result = applyCheckIn(before, drafts);
    expect(result.receipt.added[0].context?.sharing).toBe("private");
    expect(readyMemories(result.memories)).toEqual([]);
  });
  it("undo refuses to overwrite a later edit", () => {
    const result = applyCheckIn([], draftCheckIn("I prefer tea."));
    const changed = result.memories.map((m) => ({
      ...m,
      notes: "I prefer coffee.",
    }));
    expect(() => undoCheckIn(changed, result.receipt)).toThrow("changed after");
  });
  it("failed or stale updates never mutate the original memory array", () => {
    const records = applyCheckIn(
      [],
      draftCheckIn("My project budget is fifty dollars."),
    ).memories;
    const snapshot = JSON.stringify(records);
    const drafts = draftCheckIn("A revised budget.");
    drafts[0].replacesId = "missing";
    expect(() => applyCheckIn(records, drafts)).toThrow("changed");
    expect(JSON.stringify(records)).toBe(snapshot);
  });
  it("a full vault fails atomically without losing old information", () => {
    const records = applyCheckIn(
      [],
      draftCheckIn("A reference fact."),
    ).memories;
    const full = Array.from({ length: 1000 }, (_, i) => ({
      ...records[0],
      id: String(i),
    }));
    expect(() => applyCheckIn(full, draftCheckIn("A new fact."))).toThrow(
      "1,000",
    );
    expect(full).toHaveLength(1000);
  });
  it("private and old memories are not used for automatic prompt selection", () => {
    const records = applyCheckIn(
      [],
      draftCheckIn(
        "I prefer tea. My budget is fifty dollars. I live in Seattle.",
      ),
    ).memories;
    records[0] = updateContext(records[0], { sharing: "private" });
    records[1] = updateContext(records[1], { reviewedAt: "2020-01-01" });
    expect(readyMemories(records).map((m) => m.id)).toEqual([records[2].id]);
  });
  it("profile summaries and next questions follow active records only", () => {
    const records = applyCheckIn(
      [],
      draftCheckIn("I live in Seattle."),
    ).memories;
    expect(profileSections(records)[0].category).toBe("background");
    expect(nextQuestion(records)[0]).toBe("goals");
    expect(nextQuestion([])[0]).toBe("background");
    const workOnly = applyCheckIn(
      [],
      draftCheckIn("I am a product designer in Seattle."),
    ).memories;
    expect(nextQuestion(workOnly)[0]).toBe("goals");
    expect(
      profileSections(
        records.map((m) => updateContext(m, { state: "archived" })),
      ),
    ).toEqual([]);
  });
  it("later context edits preserve an existing version relationship", () => {
    const original = applyCheckIn([], draftCheckIn("I live in Seattle."))
      .memories[0];
    const linked = updateContext(original, { replacesId: "earlier-version" });
    const edited = makeContext(
      {
        title: linked.title,
        body: "I live in Portland.",
        category: "background",
        sharing: "review",
        pinned: false,
        current: true,
        source: linked.source,
      },
      linked,
    );
    expect(edited.context?.replacesId).toBe("earlier-version");
  });
});
