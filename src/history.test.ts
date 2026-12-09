import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import {
  classifyAuthor,
  decodeHistoryBytes,
  draftFromHistory,
  guessColumns,
  historyMemory,
  makeSource,
  matchesTheme,
  normalizeTimestamp,
  parseHistory,
  standardize,
  validateBundle,
} from "./history";
import portableExample from "../public/examples/history-v1.json";
import {
  deleteHistorySource,
  exportHistory,
  importHistory,
  listSources,
  searchHistory,
} from "./historyStorage";
import { compilePrompt } from "./context";
import { restoreWorkspace } from "./lib";

async function fixture(
  label = "Test chats",
  platform: "custom" | "wechat" | "qq" | "email" = "custom",
) {
  const source = await makeSource(platform, label, "Jamie, jamie@example.com");
  const rows = [
    {
      text: "I prefer quiet cafes.",
      author: "Jamie",
      timestamp: "2026-01-10 18:30",
      conversation: "Weekend",
      extra: { origin: "kept" },
    },
    {
      text: "I love loud concerts.",
      author: "Alex",
      timestamp: "2026-01-10 18:31",
      conversation: "Weekend",
    },
    { text: "An anonymous note", timestamp: "", conversation: "" },
  ];
  const { records } = await standardize(
    rows,
    guessColumns(Object.keys(rows[0])),
    source,
    "test.csv",
  );
  return { source, records, rows };
}
beforeEach(async () => {
  for (const s of await listSources()) await deleteHistorySource(s.id);
});

describe("personal history import and attribution", () => {
  it("decodes UTF-16 and GBK exports and rejects corrupt text instead of replacing it", () => {
    expect(decodeHistoryBytes(new Uint8Array([255, 254, 72, 0, 105, 0]))).toBe(
      "Hi",
    );
    expect(
      decodeHistoryBytes(new Uint8Array([196, 227, 186, 195]), "gb18030"),
    ).toBe("你好");
    expect(() => decodeHistoryBytes(new Uint8Array([255, 255, 255]))).toThrow(
      "Could not decode",
    );
  });
  it("maps custom columns and preserves extra fields without inventing facts", async () => {
    const parsed = await parseHistory(
      'who,said,when,unused\nJamie,"I like tea, and walks.",2026-01-01,keep me',
      "chats.csv",
    );
    if (parsed.kind !== "table") throw new Error("Expected table");
    const source = await makeSource("wechat", "Family", "Jamie");
    const { records } = await standardize(
      parsed.rows,
      { ...guessColumns([]), text: "said", author: "who", timestamp: "when" },
      source,
      "chats.csv",
    );
    expect(records[0]).toMatchObject({
      text: "I like tea, and walks.",
      author: { name: "Jamie", role: "self" },
      occurredAt: "",
      original: { unused: "keep me" },
    });
  });
  it("requires exact user-confirmed aliases and leaves missing authors unknown", () => {
    expect(classifyAuthor("Jamie", "", [])).toBe("unknown");
    expect(classifyAuthor("JAMIE", "", ["Jamie"])).toBe("self");
    expect(classifyAuthor("Jamie Smith", "", ["Jamie"])).toBe("other");
    expect(classifyAuthor("", "Jamie@example.com", ["jamie@example.com"])).toBe(
      "self",
    );
    expect(classifyAuthor("", "", ["Jamie"])).toBe("unknown");
  });
  it("preserves unknown timezone and normalizes explicit offsets", () => {
    expect(normalizeTimestamp("2026-01-10 18:30")).toBe("");
    expect(normalizeTimestamp("2026-01-10T18:30:00+08:00")).toBe(
      "2026-01-10T10:30:00.000Z",
    );
    expect(normalizeTimestamp("bad date Z")).toBe("");
  });
  it("parses supported chat boundaries and preserves multiline content and preamble", async () => {
    const parsed = await parseHistory(
      "Chat export\n[2026-01-10 18:30] Jamie: I prefer tea.\nAnd walks.\n[2026-01-10 18:31] Alex: I prefer coffee.",
      "wechat.txt",
    );
    if (parsed.kind !== "table") throw new Error("Expected table");
    expect(parsed.rows).toHaveLength(3);
    expect(parsed.rows[0]).toMatchObject({
      kind: "document",
      text: "Chat export",
    });
    expect(parsed.rows[1]).toMatchObject({
      author: "Jamie",
      text: "I prefer tea.\nAnd walks.",
    });
    expect(parsed.rows[2].author).toBe("Alex");
  });
  it("reads QQ-style timestamp headers", async () => {
    const p = await parseHistory(
      "2026-01-10 18:30:00 Jamie\nFirst line\nSecond line\n2026-01-10 18:31:00 Alex\nHi",
      "qq.txt",
    );
    if (p.kind !== "table") throw new Error("Expected table");
    expect(p.rows).toHaveLength(2);
    expect(p.rows[0]).toMatchObject({
      author: "Jamie",
      text: "First line\nSecond line",
    });
  });
  it("keeps unrecognized text as a document with unknown authorship", async () => {
    const p = await parseHistory(
      "Jamie\nI prefer tea\nAlex\nMe too",
      "copy.txt",
    );
    if (p.kind !== "table") throw new Error("Expected table");
    expect(p.rows).toHaveLength(1);
    expect(p.rows[0].kind).toBe("document");
    expect(p.warnings.length).toBeGreaterThan(0);
  });
  it("rejects binary backups, broken CSV, and unsupported JSON", async () => {
    await expect(parseHistory("SQLite\u0000abc", "chat.db")).rejects.toThrow(
      "encrypted backup",
    );
    await expect(parseHistory("a,b\n1,2,3", "bad.csv")).rejects.toThrow(
      "Could not read",
    );
    await expect(
      parseHistory('{"chat":"unknown format"}', "bad.json"),
    ).rejects.toThrow("JSON array");
  });
  it("rejects oversized row batches without silently dropping data", async () => {
    await expect(
      parseHistory(
        JSON.stringify(
          Array.from({ length: 5001 }, () => ({ text: "A message" })),
        ),
        "many.json",
      ),
    ).rejects.toThrow("5,000");
  });
  it("filters possible themes only from self-labelled messages", async () => {
    const { records } = await fixture();
    expect(matchesTheme(records[0], "preferences")).toBe(true);
    expect(matchesTheme(records[1], "preferences")).toBe(false);
    expect(
      matchesTheme(
        { ...records[0], text: "我喜欢安静的咖啡馆" },
        "preferences",
      ),
    ).toBe(true);
    expect(
      matchesTheme(
        { ...records[0], text: "My goal is to build a product." },
        "goals",
      ),
    ).toBe(true);
  });
  it("reports blank mapped rows instead of inventing text", async () => {
    const source = await makeSource("custom", "Blank rows", "");
    const result = await standardize(
      [{ text: "" }, { text: "Keep me" }],
      guessColumns(["text"]),
      source,
      "x.csv",
    );
    expect(result.skipped).toBe(1);
    expect(result.records).toHaveLength(1);
    await expect(
      standardize(
        [{ text: "x".repeat(100001) }],
        guessColumns(["text"]),
        source,
        "x.csv",
      ),
    ).rejects.toThrow("too long");
  });
  it("reads actual MIME sender, body, message ID and headers", async () => {
    const p = await parseHistory(
      "From: Jamie <jamie@example.com>\r\nTo: Alex <alex@example.com>\r\nDate: Sat, 10 Jan 2026 18:30:00 +0800\r\nSubject: Weekend plans\r\nMessage-ID: <m1@example.com>\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nI prefer quiet cafes.",
      "mail.eml",
    );
    if (p.kind !== "table") throw new Error("Expected table");
    const source = await makeSource(
      "email",
      "Personal mail",
      "jamie@example.com",
    );
    const { records } = await standardize(
      p.rows,
      guessColumns(p.columns),
      source,
      "mail.eml",
    );
    expect(records[0]).toMatchObject({
      text: "I prefer quiet cafes.",
      author: { address: "jamie@example.com", role: "self" },
      occurredAt: "2026-01-10T10:30:00.000Z",
      title: "Weekend plans",
    });
    expect(records[0].externalId).toContain("m1@example.com");
    expect(records[0].original.headers).toBeInstanceOf(Array);
  });
  it("splits an MBOX and unescapes body From lines", async () => {
    const mbox =
      "From jamie@example.com Sat Jan 10 18:30:00 2026\nFrom: Jamie <jamie@example.com>\nSubject: One\n\nFirst message\n>From a friend\n\nFrom alex@example.com Sat Jan 10 18:31:00 2026\nFrom: Alex <alex@example.com>\nSubject: Two\n\nSecond message";
    const p = await parseHistory(mbox, "mail.mbox");
    if (p.kind !== "table") throw new Error("Expected table");
    expect(p.rows).toHaveLength(2);
    expect(p.rows[0].text).toContain("From a friend");
    expect(p.rows[1].title).toBe("Two");
  });
});

describe("portable history storage", () => {
  it("accepts the public schema example as a restorable export", async () => {
    const parsed = await validateBundle(portableExample);
    expect(await importHistory(parsed.sources, parsed.records)).toEqual({
      added: 1,
      duplicates: 0,
    });
  });
  it("persists independently of memory cards and deduplicates across file names", async () => {
    const { source, records, rows } = await fixture();
    expect(await importHistory([source], records)).toEqual({
      added: 3,
      duplicates: 0,
    });
    const repeated = await standardize(
      rows,
      guessColumns(Object.keys(rows[0])),
      source,
      "renamed.csv",
    );
    expect(await importHistory([source], repeated.records)).toEqual({
      added: 0,
      duplicates: 3,
    });
    expect((await listSources())[0].count).toBe(3);
  });
  it("handles simultaneous imports atomically", async () => {
    const { source, records } = await fixture();
    const results = await Promise.all([
      importHistory([source], records),
      importHistory([source], records),
    ]);
    expect(results.reduce((n, r) => n + r.added, 0)).toBe(3);
    expect((await listSources())[0].count).toBe(3);
  });
  it("aborts the entire batch when source capacity is exceeded", async () => {
    const { source, records } = await fixture();
    const sources = Array.from({ length: 501 }, (_, i) => ({
      ...source,
      id: `source-${i}`,
      label: `Source ${i}`,
    }));
    await expect(
      importHistory(sources, [{ ...records[0], sourceId: sources[0].id }]),
    ).rejects.toThrow("capacity reached");
    expect((await listSources()).length).toBe(0);
    expect((await searchHistory()).records.length).toBe(0);
  });
  it("keeps different sources and edited messages distinct", async () => {
    const a = await fixture("First"),
      b = await fixture("Second");
    await importHistory([a.source, b.source], [...a.records, ...b.records]);
    const changed = await standardize(
      [{ ...a.rows[0], text: "I prefer busy cafes now." }],
      guessColumns(Object.keys(a.rows[0])),
      a.source,
      "test.csv",
    );
    expect(await importHistory([a.source], changed.records)).toEqual({
      added: 1,
      duplicates: 0,
    });
    expect((await exportHistory()).records).toHaveLength(7);
  });
  it("searches by sender, text, source and role and pages without dropping matches", async () => {
    const { source, records } = await fixture();
    await importHistory([source], records);
    expect(
      (await searchHistory({ query: "quiet", role: "self" })).records,
    ).toHaveLength(1);
    expect(
      (await searchHistory({ query: "concerts", role: "self" })).records,
    ).toHaveLength(0);
    expect(
      (await searchHistory({ query: "Alex" })).records[0].author.role,
    ).toBe("other");
    const first = await searchHistory({ limit: 2 }),
      second = await searchHistory({ limit: 2, offset: 2 });
    expect(first.more).toBe(true);
    expect(second.records).toHaveLength(1);
    expect(second.more).toBe(false);
    expect(
      new Set([...first.records, ...second.records].map((r) => r.id)).size,
    ).toBe(3);
  });
  it("exports, validates, removes and restores original fields and identities", async () => {
    const { source, records } = await fixture();
    await importHistory([source], records);
    const backup = await exportHistory();
    const validated = await validateBundle(JSON.parse(JSON.stringify(backup)));
    await deleteHistorySource(source.id);
    expect((await listSources()).length).toBe(0);
    expect((await searchHistory()).records).toHaveLength(0);
    await importHistory(validated.sources, validated.records);
    expect((await exportHistory()).records).toEqual(backup.records);
  });
  it("rejects tampered or orphaned backup records and leaves existing history untouched", async () => {
    const { source, records } = await fixture();
    await importHistory([source], records);
    const backup = await exportHistory();
    backup.records[0].text = "Tampered";
    await expect(validateBundle(backup)).rejects.toThrow("ID does not match");
    await expect(
      importHistory(
        [],
        [{ ...records[0], id: "new-id", sourceId: "missing-source" }],
      ),
    ).rejects.toThrow("missing its source");
    expect((await exportHistory()).records).toHaveLength(3);
  });
  it("rejects incompatible versions", async () => {
    await expect(
      validateBundle({
        format: "digital-u-history",
        version: 2,
        records: [],
        sources: [],
      }),
    ).rejects.toThrow("version 1");
  });
  it("does not delete a second source when removing one", async () => {
    const a = await fixture("One"),
      b = await fixture("Two");
    await importHistory([a.source, b.source], [...a.records, ...b.records]);
    await deleteHistorySource(a.source.id);
    expect((await exportHistory()).records.map((r) => r.sourceId)).toEqual([
      b.source.id,
      b.source.id,
      b.source.id,
    ]);
  });
});

describe("history to reviewed personal context", () => {
  it("keeps third-party attribution and starts private and unreviewed", async () => {
    const { source, records } = await fixture();
    const memory = historyMemory(
      records[1],
      source,
      draftFromHistory(records[1]),
      "A friend's suggestion",
    );
    expect(memory.context).toMatchObject({
      sharing: "private",
      category: "other",
    });
    expect(memory.context?.reviewedAt).toBeUndefined();
    expect(memory.notes).toContain("someone else's words");
    expect(memory.provenance).toMatchObject({
      author: "Alex",
      authorRole: "other",
      recordId: records[1].id,
    });
    const restored = restoreWorkspace({
      version: 1,
      mode: "personal",
      memories: [memory],
      preferences: { likes: [], avoids: [], goal: "" },
    });
    expect(restored?.memories[0].provenance).toEqual(memory.provenance);
  });
  it("excludes imported evidence from prompts until private inclusion is explicit", async () => {
    const { source, records } = await fixture();
    const memory = historyMemory(
      records[1],
      source,
      draftFromHistory(records[1]),
      "A friend's suggestion",
    );
    const input = {
      task: "Plan my weekend",
      format: "plan" as const,
      budget: 12000,
      selectedIds: [memory.id],
      includePrivate: false,
      includePreferences: false,
      preferences: { likes: [], avoids: [], goal: "" },
      memories: [memory],
    };
    expect(compilePrompt(input).text).not.toContain("loud concerts");
    const prompt = compilePrompt({ ...input, includePrivate: true });
    expect(prompt.text).toContain('"authorRole": "other"');
    expect(prompt.text).toContain(records[1].id);
    expect(prompt.text).not.toContain('"extra"');
    expect(prompt.text.length).toBeLessThanOrEqual(12000);
  });
});
