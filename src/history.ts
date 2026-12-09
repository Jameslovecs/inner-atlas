import Papa from "papaparse";
import PostalMime from "postal-mime";
import { normalizeMemory } from "./lib";
import type { Memory } from "./types";

export const HISTORY_FORMAT = "digital-u-history";
export const HISTORY_VERSION = 1;
export const IMPORT_BYTES = 20 * 1024 * 1024;
export const IMPORT_RECORDS = 5000;
export const VAULT_RECORDS = 50000;
export const VAULT_CHARS = 40_000_000;
export type Platform = "email" | "wechat" | "qq" | "custom";
export type AuthorRole = "self" | "other" | "unknown";
export interface HistorySource {
  id: string;
  platform: Platform;
  label: string;
  selfAliases: string[];
  createdAt: string;
}
export interface HistoryRecord {
  id: string;
  sourceId: string;
  kind: "message" | "document";
  title: string;
  text: string;
  author: { name: string; address: string; role: AuthorRole };
  conversation: string;
  timestampOriginal: string;
  occurredAt: string;
  externalId: string;
  sourceFile: string;
  importedAt: string;
  original: Record<string, unknown>;
}
export interface HistoryBundle {
  format: typeof HISTORY_FORMAT;
  version: 1;
  exportedAt: string;
  sources: HistorySource[];
  records: HistoryRecord[];
}
export interface ColumnMap {
  text: string;
  author: string;
  timestamp: string;
  conversation: string;
  title: string;
  externalId: string;
}
export type HistoryInput =
  | {
      kind: "table";
      columns: string[];
      rows: Record<string, unknown>[];
      warnings: string[];
    }
  | { kind: "bundle"; bundle: HistoryBundle; warnings: string[] };
export const PLATFORMS: Record<Platform, string> = {
  email: "Email",
  wechat: "WeChat",
  qq: "QQ",
  custom: "Custom source",
};
export function decodeHistoryBytes(bytes: Uint8Array, encoding = "auto") {
  const codec =
    encoding === "auto"
      ? bytes[0] === 0xff && bytes[1] === 0xfe
        ? "utf-16le"
        : bytes[0] === 0xfe && bytes[1] === 0xff
          ? "utf-16be"
          : "utf-8"
      : encoding;
  try {
    return new TextDecoder(codec, { fatal: true }).decode(bytes);
  } catch {
    throw new Error(
      "Could not decode this file as readable text. For older Chinese exports, choose Chinese (GB18030) and select the file again. Encrypted backups and archives need a readable export first.",
    );
  }
}
const string = (x: unknown) =>
  typeof x === "string" ? x : typeof x === "number" ? String(x) : "";
const object = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === "object" && !Array.isArray(x);
const bounded = (x: unknown, max: number, field: string) => {
  const s = string(x);
  if (s.length > max)
    throw new Error(
      `${field} is too long (${max.toLocaleString()} characters maximum). Nothing was imported.`,
    );
  return s;
};
export async function hash(value: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return [...new Uint8Array(bytes)]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
export async function makeSource(
  platform: Platform,
  label: string,
  aliases: string,
): Promise<HistorySource> {
  const name = bounded(label.trim(), 200, "Source name");
  if (!name) throw new Error("Name this source so you can find it again.");
  const selfAliases = aliases
    .split(/[,;\n]/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (selfAliases.length > 50 || selfAliases.some((a) => a.length > 500))
    throw new Error("Use up to 50 aliases, each under 500 characters.");
  return {
    id: "s_" + (await hash(`${platform}\u0000${name.toLowerCase()}`)),
    platform,
    label: name,
    selfAliases,
    createdAt: new Date().toISOString(),
  };
}
// A local wall-clock time is deliberately not converted to the device's timezone.
export function normalizeTimestamp(input: string) {
  if (!/(?:Z|[+-]\d{2}:?\d{2}|GMT|UTC)\s*$/i.test(input.trim())) return "";
  const date = new Date(input);
  return Number.isFinite(date.getTime()) ? date.toISOString() : "";
}
export function classifyAuthor(
  name: string,
  address: string,
  aliases: string[],
): AuthorRole {
  if (!name.trim() && !address.trim()) return "unknown";
  if (!aliases.length) return "unknown";
  return aliases.some((x) =>
    [name.trim().toLowerCase(), address.trim().toLowerCase()].includes(
      x.trim().toLowerCase(),
    ),
  )
    ? "self"
    : "other";
}
export function guessColumns(columns: string[]): ColumnMap {
  const choose = (names: string[]) =>
    columns.find((c) => names.includes(c.toLowerCase().trim())) || "";
  return {
    text: choose([
      "text",
      "content",
      "message",
      "body",
      "notes",
      "消息内容",
      "内容",
    ]),
    author: choose([
      "author",
      "sender",
      "speaker",
      "from",
      "name",
      "发送者",
      "昵称",
    ]),
    timestamp: choose([
      "timestamp",
      "time",
      "date",
      "created_at",
      "sent_at",
      "时间",
      "发送时间",
    ]),
    conversation: choose([
      "conversation",
      "chat",
      "group",
      "thread",
      "room",
      "会话",
      "群名",
    ]),
    title: choose(["title", "subject", "标题"]),
    externalId: choose(["id", "message_id", "messageid", "消息id"]),
  };
}
function table(
  rows: Record<string, unknown>[],
  warnings: string[] = [],
): HistoryInput {
  if (!rows.length) throw new Error("No readable records were found.");
  if (rows.length > IMPORT_RECORDS)
    throw new Error(
      `Import up to ${IMPORT_RECORDS.toLocaleString()} records at a time. Split this export first; nothing was imported.`,
    );
  const columns = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  if (columns.length > 100)
    throw new Error(
      "This export has over 100 columns. Choose a smaller set of fields first.",
    );
  return { kind: "table", rows, columns, warnings };
}
function readableHtml(html: string) {
  // Inert text extraction: no nodes are mounted and no remote images are requested.
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?\s*>|<\/(?:p|div|tr|li)>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .trim();
}
export async function parseHistory(
  input: string,
  filename: string,
): Promise<HistoryInput> {
  const bytes = new TextEncoder().encode(input).byteLength;
  if (bytes > 150 * 1024 * 1024)
    throw new Error(
      "This backup exceeds 150 MB. Restore a smaller source export.",
    );
  if (!input.trim())
    throw new Error("Choose a file or paste some history first.");
  const ext = filename.toLowerCase().split(".").pop();
  if (
    ["db", "db-wal", "bak", "zip", "dat", "dbs"].includes(ext || "") ||
    input.includes("\u0000")
  )
    throw new Error(
      "This looks like a database, archive, or encrypted backup. Use readable TXT, CSV, JSON, EML, or MBOX instead.",
    );
  if (ext === "json") {
    const raw: unknown = JSON.parse(input);
    if (object(raw) && raw.format === HISTORY_FORMAT)
      return {
        kind: "bundle",
        bundle: await validateBundle(raw),
        warnings: [],
      };
    if (bytes > IMPORT_BYTES)
      throw new Error(
        "Import up to 20 MB of raw data at a time. Split larger exports first.",
      );
    const rows = Array.isArray(raw)
      ? raw
      : object(raw)
        ? (raw.messages ?? raw.records ?? raw.items)
        : null;
    if (!Array.isArray(rows) || rows.some((r) => !object(r)))
      throw new Error(
        "Use a JSON array of objects, or an object with a messages, records, or items array.",
      );
    return table(rows as Record<string, unknown>[]);
  }
  if (bytes > IMPORT_BYTES)
    throw new Error(
      "Import up to 20 MB at a time. Split larger exports first.",
    );
  if (ext === "csv" || ext === "tsv") {
    const result = Papa.parse<Record<string, unknown>>(input, {
      header: true,
      skipEmptyLines: "greedy",
      delimiter: ext === "tsv" ? "\t" : "",
    });
    if (result.errors.length)
      throw new Error(
        `Could not read the table: ${result.errors[0].message}. Fix the file before importing.`,
      );
    if (
      result.meta.renamedHeaders &&
      Object.keys(result.meta.renamedHeaders).length
    )
      throw new Error(
        "Column names must be unique. Rename duplicate headers before importing.",
      );
    return table(result.data);
  }
  if (ext === "eml" || ext === "mbox") {
    const emails =
      ext === "eml"
        ? [input]
        : input
            .replace(/^From [^\n]*\r?\n/, "")
            .split(/\r?\nFrom \S+ [^\n]*\r?\n(?=[A-Za-z][\w-]*:)/);
    if (emails.length > IMPORT_RECORDS)
      throw new Error(
        "This mailbox contains more than 5,000 messages. Export smaller batches first.",
      );
    const rows: Record<string, unknown>[] = [];
    let attachments = 0;
    for (const raw of emails) {
      const mail = await PostalMime.parse(
        ext === "mbox" ? raw.replace(/^>(>*From )/gm, "$1") : raw,
      );
      const text = mail.text?.trim() || readableHtml(mail.html || "");
      attachments += mail.attachments?.length || 0;
      rows.push({
        text: text || "[No text body in this message]",
        author: mail.from?.name || mail.from?.address || "",
        address: mail.from?.address || "",
        timestamp: mail.date || "",
        title: mail.subject || "Email without a subject",
        conversation: mail.subject || "",
        id: mail.messageId || "",
        headers: mail.headers,
        recipients: mail.to || [],
        cc: mail.cc || [],
        inReplyTo: mail.inReplyTo || "",
      });
    }
    return table(rows, [
      `Email bodies and headers are imported. ${attachments} attachment(s) excluded; keep your original mailbox backup. HTML-only bodies are converted to text.`,
    ]);
  }
  if (!["txt", "md"].includes(ext || ""))
    throw new Error(
      "Use TXT, CSV, TSV, JSON, EML, or MBOX. Convert other formats first.",
    );
  // Explicit supported chat shapes. Unrecognized lines stay together as a document.
  const lines = input.replace(/\r\n?/g, "\n").split("\n"),
    rows: Record<string, unknown>[] = [];
  let current: Record<string, unknown> | null = null;
  let unmatched = "";
  for (const line of lines) {
    const bracket = line.match(
      /^\[(\d{4}[-/]\d{1,2}[-/]\d{1,2}[^\]]*)\]\s*([^:：]+)[:：]\s?(.*)$/,
    );
    const qq = line.match(
      /^(\d{4}[-/]\d{1,2}[-/]\d{1,2}\s+\d{1,2}:\d{2}(?::\d{2})?)\s+(.+)$/,
    );
    if (bracket || qq) {
      if (current) rows.push(current);
      const m = bracket || qq!;
      current = { timestamp: m[1], author: m[2], text: bracket ? m[3] : "" };
    } else if (current)
      current.text = `${current.text}${current.text ? "\n" : ""}${line}`;
    else unmatched += `${unmatched ? "\n" : ""}${line}`;
  }
  if (current) rows.push(current);
  if (unmatched.trim())
    rows.unshift({
      text: unmatched,
      title: rows.length
        ? "Unattributed text before the first message"
        : filename,
      kind: "document",
    });
  return table(
    rows,
    rows.some((r) => r.kind === "document")
      ? [
          "Text without a recognized timestamp and sender is preserved as an unattributed document. Review the boundaries; map a CSV for more control.",
        ]
      : [],
  );
}
export async function standardize(
  rows: Record<string, unknown>[],
  map: ColumnMap,
  source: HistorySource,
  filename: string,
): Promise<{ records: HistoryRecord[]; skipped: number }> {
  if (!map.text) throw new Error("Choose the column containing message text.");
  const result: HistoryRecord[] = [];
  let skipped = 0;
  for (const row of rows) {
    const text = bounded(row[map.text], 100000, "A message");
    if (!text.trim()) {
      skipped++;
      continue;
    }
    const author = bounded(row[map.author], 500, "Author"),
      address =
        source.platform === "email"
          ? bounded(row.address, 500, "Email address")
          : "";
    const timestampOriginal = bounded(row[map.timestamp], 200, "Timestamp");
    const record: HistoryRecord = {
      id: "",
      sourceId: source.id,
      kind: row.kind === "document" ? "document" : "message",
      title: bounded(row[map.title], 500, "Title"),
      text,
      author: {
        name: author,
        address,
        role: classifyAuthor(author, address, source.selfAliases),
      },
      timestampOriginal,
      occurredAt: normalizeTimestamp(timestampOriginal),
      conversation: bounded(row[map.conversation], 500, "Conversation"),
      externalId: bounded(row[map.externalId], 1000, "External ID"),
      sourceFile: bounded(filename, 300, "Filename"),
      importedAt: new Date().toISOString(),
      original: row,
    };
    if (JSON.stringify(row).length > 200000)
      throw new Error(
        "A source row exceeds 200,000 characters. Split that record before importing.",
      );
    record.id = await recordId(record);
    result.push(record);
  }
  if (!result.length)
    throw new Error(
      "The selected text column has no readable messages. Choose another column.",
    );
  return { records: result, skipped };
}
export function recordId(r: HistoryRecord) {
  // Content is part of identity: edited source messages become distinct evidence.
  return hash(
    JSON.stringify([
      r.sourceId,
      r.kind,
      r.externalId,
      r.text,
      r.author.name,
      r.author.address,
      r.timestampOriginal,
      r.conversation,
      r.title,
    ]),
  ).then((x) => "r_" + x);
}
export function recordChars(r: HistoryRecord) {
  return JSON.stringify(r).length;
}
export async function validateBundle(raw: unknown): Promise<HistoryBundle> {
  if (
    !object(raw) ||
    raw.format !== HISTORY_FORMAT ||
    raw.version !== 1 ||
    !Array.isArray(raw.sources) ||
    !Array.isArray(raw.records)
  )
    throw new Error(
      "This is not a supported Digital U history export (version 1).",
    );
  if (raw.records.length > VAULT_RECORDS || raw.sources.length > 500)
    throw new Error("This export exceeds the history library capacity.");
  const sources: HistorySource[] = [],
    ids = new Set<string>();
  for (const s of raw.sources) {
    if (
      !object(s) ||
      !Object.keys(PLATFORMS).includes(String(s.platform)) ||
      !Array.isArray(s.selfAliases) ||
      s.selfAliases.some((a) => typeof a !== "string" || a.length > 500)
    )
      throw new Error("An exported source is invalid.");
    const source = await makeSource(
      s.platform as Platform,
      string(s.label),
      s.selfAliases.join("\n"),
    );
    if (
      source.id !== s.id ||
      ids.has(source.id) ||
      !normalizeTimestamp(string(s.createdAt))
    )
      throw new Error("An exported source ID or date is invalid.");
    ids.add(source.id);
    sources.push({ ...source, createdAt: string(s.createdAt) });
  }
  const records: HistoryRecord[] = [],
    recordIds = new Set<string>();
  let chars = 0;
  for (const r of raw.records) {
    if (
      !object(r) ||
      !ids.has(string(r.sourceId)) ||
      !["message", "document"].includes(string(r.kind)) ||
      !object(r.author) ||
      !["self", "other", "unknown"].includes(string(r.author.role)) ||
      !object(r.original)
    )
      throw new Error(
        "An exported record is invalid or its source is missing.",
      );
    for (const [field, max] of Object.entries({
      text: 100000,
      title: 500,
      conversation: 500,
      timestampOriginal: 200,
      externalId: 1000,
      sourceFile: 300,
    })) {
      if (typeof r[field] !== "string")
        throw new Error(`Missing record field: ${field}.`);
      bounded(r[field], max, field);
    }
    if (
      typeof r.author.name !== "string" ||
      typeof r.author.address !== "string"
    )
      throw new Error("Exported author fields must be strings.");
    bounded(r.author.name, 500, "Author");
    bounded(r.author.address, 500, "Email address");
    if (
      !string(r.text).trim() ||
      !normalizeTimestamp(string(r.importedAt)) ||
      r.occurredAt !== normalizeTimestamp(string(r.timestampOriginal))
    )
      throw new Error("An exported record has invalid text or timestamps.");
    const record = r as unknown as HistoryRecord;
    if ((await recordId(record)) !== record.id || recordIds.has(record.id))
      throw new Error(
        "A record ID does not match its content, or is repeated. The export was not imported.",
      );
    if (JSON.stringify(record.original).length > 200000)
      throw new Error("An original source row is too large.");
    recordIds.add(record.id);
    chars += recordChars(record);
    records.push(record);
  }
  if (chars > VAULT_CHARS)
    throw new Error("This export exceeds the history library text capacity.");
  return {
    format: HISTORY_FORMAT,
    version: 1,
    exportedAt: string(raw.exportedAt),
    sources,
    records,
  };
}
export function historyMemory(
  record: HistoryRecord,
  source: HistorySource,
  body: string,
  title: string,
): Memory {
  if (!body.trim() || !title.trim())
    throw new Error("Add a title and the memory you want to keep.");
  if (body.length > 10000)
    throw new Error(
      "Keep this memory under 10,000 characters. The complete source stays in History.",
    );
  const m = normalizeMemory({
    kind: "note",
    status: "note",
    title,
    notes: body,
    source: `${PLATFORMS[source.platform]} · ${source.label}`,
    sourceText: record.text.slice(0, 10000),
  })!;
  return {
    ...m,
    context: {
      category: "other",
      sharing: "private",
      state: "active",
      pinned: false,
      updatedAt: m.createdAt,
    },
    provenance: {
      recordId: record.id,
      sourceId: source.id,
      platform: source.platform,
      author: record.author.name || record.author.address || "Unknown",
      authorRole: record.author.role,
      timestampOriginal: record.timestampOriginal,
      excerpted: record.text.length > 10000,
    },
  };
}
export function draftFromHistory(record: HistoryRecord) {
  const who = record.author.name || record.author.address || "Unknown author";
  return `Historical ${record.kind} from ${who} (${record.author.role === "self" ? "my own words" : record.author.role === "other" ? "someone else's words" : "authorship unverified"})${record.timestampOriginal ? `, ${record.timestampOriginal}` : ""}:\n${record.text.slice(0, 9000)}`;
}
export const HISTORY_THEMES = {
  preferences: {
    label: "Preferences",
    pattern:
      /\b(?:prefer|enjoy|love|like|dislike|hate|favorite|favourite)\b|喜欢|偏好|讨厌|最爱/i,
  },
  goals: {
    label: "Goals & plans",
    pattern:
      /\b(?:my goal|want to|hope to|planning to|trying to|working toward|my plan)\b|目标|我想|计划|希望/i,
  },
  constraints: {
    label: "Boundaries",
    pattern:
      /\b(?:my budget|cannot|can't|avoid|allergic|must not|no spending)\b|预算|不能|过敏|避免/i,
  },
  work: {
    label: "Work & projects",
    pattern:
      /\b(?:my work|my job|my project|i work|i am building|my business|my team)\b|我的工作|我的项目|我在做|创业/i,
  },
} as const;
export type HistoryTheme = keyof typeof HISTORY_THEMES;
export function matchesTheme(record: HistoryRecord, theme: string) {
  return (
    !theme ||
    (record.author.role === "self" &&
      theme in HISTORY_THEMES &&
      HISTORY_THEMES[theme as HistoryTheme].pattern.test(record.text))
  );
}
