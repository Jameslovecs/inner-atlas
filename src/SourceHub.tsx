import { useEffect, useRef, useState } from "react";
import {
  Database,
  Download,
  FileText,
  FileUp,
  Mail,
  MessageCircle,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
  BookOpen,
  Check,
  LoaderCircle,
} from "lucide-react";
import {
  PLATFORMS,
  HISTORY_THEMES,
  IMPORT_BYTES,
  decodeHistoryBytes,
  parseHistory,
  makeSource,
  standardize,
  guessColumns,
  historyMemory,
  draftFromHistory,
  type Platform,
  type HistoryInput,
  type HistoryRecord,
  type HistorySource,
  type ColumnMap,
} from "./history";
import {
  listSources,
  importHistory,
  searchHistory,
  exportHistory,
  deleteHistorySource,
  type StoredSource,
} from "./historyStorage";
import { downloadFile } from "./storage";
import type { Memory } from "./types";
import { Modal } from "./ui";

const SAMPLE =
  'sent_at,speaker,room,message\n2026-01-10 18:30,Jamie,Weekend plans,"I prefer quiet cafes and short walks near the water."\n2026-01-10 18:31,Alex,Weekend plans,"I love crowded concerts. What about you?"\n2026-01-12 09:00,Jamie,My plans,"I want to make time for one creative project every week."';
const sourceIcons = {
  email: Mail,
  wechat: MessageCircle,
  qq: MessageCircle,
  custom: FileText,
};
const errorText = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";

function SourceGuide({ platform }: { platform: Platform }) {
  return (
    <div className="source-guide">
      <strong>
        {platform === "email"
          ? "Bring your email history"
          : platform === "custom"
            ? "Give any readable export a common shape"
            : `Bring readable ${PLATFORMS[platform]} conversations`}
      </strong>
      {platform === "email" ? (
        <>
          <p>
            For Gmail, use Google Takeout, select Mail, and download an export.
            Unzip it on your device, then choose the MBOX file here. For a
            smaller start, use an EML file saved by your mail app.
          </p>
          <a
            href="https://takeout.google.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open Google Takeout
          </a>
          <span> · </span>
          <a
            href="https://support.google.com/accounts/answer/3024190"
            target="_blank"
            rel="noopener noreferrer"
          >
            Google’s export guide
          </a>
          <p className="source-fine">
            File import is available now. Live Gmail sync is not connected. Text
            bodies and headers are kept; attachments are excluded.
          </p>
        </>
      ) : platform === "custom" ? (
        <>
          <p>
            Upload CSV or a JSON array and map your column names. Extra fields
            stay with the original row. You can also paste plain text, or
            restore a Digital U history export.
          </p>
          <p className="source-fine">
            CSV / TSV · JSON · TXT / Markdown · Digital U history JSON
          </p>
        </>
      ) : (
        <>
          <p>
            Copy a conversation you can read into a text file, or use a readable
            CSV / JSON export you already have. Map sender, time, and message
            columns on the next step.
          </p>
          <p className="source-fine">
            This app cannot read native encrypted backups or log in to{" "}
            {PLATFORMS[platform]}. Backup / migration files are not a supported
            import format. Export options vary by app version.
          </p>
          <details>
            <summary>Supported chat text layout</summary>
            <pre>
              {platform === "qq"
                ? "2026-01-10 18:30:00 Jamie\nI prefer quiet cafes.\n2026-01-10 18:31:00 Alex\nLet's meet on Saturday."
                : "[2026-01-10 18:30] Jamie: I prefer quiet cafes.\n[2026-01-10 18:31] Alex: Let's meet on Saturday."}
            </pre>
            <p>
              Other text stays together as a document with unknown authorship.
              Use a mapped table for precise message boundaries. Paste your text
              as-is, then review the result.
            </p>
          </details>
        </>
      )}
    </div>
  );
}

export function SourceHub({
  memories,
  onSaveMemory,
  onMemory,
}: {
  memories: Memory[];
  onSaveMemory: (memory: Memory) => Promise<boolean>;
  onMemory: () => void;
}) {
  const [sources, setSources] = useState<StoredSource[]>([]),
    [refresh, setRefresh] = useState(0);
  const [filter, setFilter] = useState(""),
    [query, setQuery] = useState(""),
    [role, setRole] = useState("");
  const [theme, setTheme] = useState("");
  const [records, setRecords] = useState<HistoryRecord[]>([]),
    [more, setMore] = useState(false),
    [offset, setOffset] = useState(0),
    [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState<Platform | null>(null),
    [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [detail, setDetail] = useState<HistoryRecord | null>(null),
    [promoting, setPromoting] = useState(false),
    [body, setBody] = useState(""),
    [title, setTitle] = useState("");
  const generation = useRef(0);
  useEffect(() => {
    let active = true;
    listSources()
      .then((s) => {
        if (active) setSources(s);
      })
      .catch((e) => {
        if (active) setError(errorText(e));
      });
    return () => {
      active = false;
    };
  }, [refresh]);
  useEffect(() => {
    const id = ++generation.current;
    setLoading(true);
    const timeout = setTimeout(() => {
      searchHistory({ sourceId: filter, query, role, theme, offset })
        .then((result) => {
          if (generation.current === id) {
            setRecords(result.records);
            setMore(result.more);
            setLoading(false);
          }
        })
        .catch((e) => {
          if (generation.current === id) {
            setError(errorText(e));
            setLoading(false);
          }
        });
    }, 150);
    return () => {
      clearTimeout(timeout);
      generation.current++;
    };
  }, [filter, query, role, theme, offset, refresh]);
  const total = sources.reduce((n, s) => n + s.count, 0),
    source = sources.find((s) => s.id === filter),
    detailSource = sources.find((s) => s.id === detail?.sourceId);
  const alreadyRemembered =
    !!detail && memories.some((m) => m.provenance?.recordId === detail.id);
  function show(r: HistoryRecord) {
    setDetail(r);
    setPromoting(false);
    setTitle(
      r.title || (r.author.name ? `From ${r.author.name}` : "From my history"),
    );
    setBody(draftFromHistory(r));
    setError("");
  }
  async function download(sourceId?: string) {
    setBusy(true);
    setError("");
    try {
      const bundle = await exportHistory(sourceId);
      downloadFile(
        `digital-u-history-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(bundle),
      );
      setNotice(
        `History export started: ${bundle.records.length} records. It contains private source text. Memory cards are exported separately in Data & privacy.`,
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="sources-page">
      <section className="source-overview">
        <div>
          <span className="eyebrow">YOUR HISTORY BECOMES YOUR ASSET</span>
          <h1>
            Bring your past.
            <br />
            <em>Keep the useful parts close.</em>
          </h1>
          <p>
            Email, conversations, and documents in one searchable library. Turn
            the moments that matter into context for any AI.
          </p>
        </div>
        <div className="source-totals">
          <Database size={25} />
          <strong>{total.toLocaleString()}</strong>
          <span>
            history records · {sources.length}{" "}
            {sources.length === 1 ? "source" : "sources"}
          </span>
          <small>Stored in this browser. Export to keep a backup.</small>
        </div>
      </section>
      <div className="source-path" aria-label="How your data flows">
        <span>
          <FileUp size={17} /> Import your history
        </span>
        <span>
          <ShieldCheck size={17} /> Review what becomes memory
        </span>
        <span>
          <BookOpen size={17} /> Use with any AI
        </span>
      </div>
      {notice && (
        <div className="source-notice" role="status">
          <Check size={18} />
          <p>{notice}</p>
          <button
            className="icon-btn"
            aria-label="Dismiss history notice"
            onClick={() => setNotice("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {error && (
        <p className="source-error" role="alert">
          {error}
        </p>
      )}
      <div className="source-cards">
        {(Object.keys(PLATFORMS) as Platform[]).map((p) => {
          const Icon = sourceIcons[p];
          return (
            <button
              key={p}
              className="source-card"
              onClick={() => setAdding(p)}
            >
              <Icon size={24} />
              <strong>{PLATFORMS[p]}</strong>
              <span>
                {p === "email"
                  ? "MBOX & EML files"
                  : p === "custom"
                    ? "Map CSV, JSON & notes"
                    : "Readable chat text & tables"}
              </span>
              <small>
                <Plus size={14} /> Add history
              </small>
            </button>
          );
        })}
      </div>
      <section className="panel history-library">
        <div className="section-heading">
          <div>
            <h2>Your history library</h2>
            <p>
              Source records stay private. Only memories you choose can enter an
              AI prompt.
            </p>
          </div>
          <button
            className="btn secondary"
            disabled={!total || busy}
            onClick={() => download()}
          >
            <Download size={16} /> Export all history
          </button>
        </div>
        <div className="history-toolbar">
          <label className="search-box">
            <Search size={17} />
            <input
              aria-label="Search history"
              placeholder="Search words, people, dates…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOffset(0);
              }}
            />
          </label>
          <label className="field">
            <span>Source</span>
            <select
              aria-label="Filter history source"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setOffset(0);
              }}
            >
              {<option value="">All sources</option>}
              {sources.map((s) => (
                <option value={s.id} key={s.id}>
                  {s.label} ({s.count})
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Authorship</span>
            <select
              aria-label="Filter history author"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                if (e.target.value !== "self") setTheme("");
                setOffset(0);
              }}
            >
              <option value="">Everyone</option>
              <option value="self">My own words</option>
              <option value="other">Other people</option>
              <option value="unknown">Unknown</option>
            </select>
          </label>
        </div>
        <div className="history-themes" aria-label="Find possible context">
          <span>Find ideas to remember</span>
          <button
            className={!theme ? "active" : ""}
            aria-pressed={!theme}
            onClick={() => {
              setTheme("");
              setRole("");
              setOffset(0);
            }}
          >
            All history
          </button>
          {Object.entries(HISTORY_THEMES).map(([key, value]) => (
            <button
              key={key}
              className={theme === key ? "active" : ""}
              aria-pressed={theme === key}
              onClick={() => {
                setTheme(key);
                setRole("self");
                setOffset(0);
              }}
            >
              {value.label}
            </button>
          ))}
        </div>
        {theme && (
          <p className="source-fine">
            Possible{" "}
            {HISTORY_THEMES[
              theme as keyof typeof HISTORY_THEMES
            ].label.toLowerCase()}{" "}
            in your own messages, found by English and Chinese keywords. Quotes,
            jokes, and old plans can match too; review the source before making
            a memory.
          </p>
        )}
        {source && (
          <div className="source-actions">
            <span>
              {PLATFORMS[source.platform]} · {source.count.toLocaleString()}{" "}
              records
            </span>
            <button
              className="text-btn"
              disabled={busy}
              onClick={() => download(source.id)}
            >
              Export this source
            </button>
            <button
              className="text-btn danger-text"
              disabled={busy}
              onClick={async () => {
                if (
                  !window.confirm(
                    `Remove “${source.label}” and all ${source.count} source records from this browser? Memory cards already created from them will remain. Export first to keep a copy.`,
                  )
                )
                  return;
                setBusy(true);
                setError("");
                try {
                  await deleteHistorySource(source.id);
                  setFilter("");
                  setOffset(0);
                  setRefresh((x) => x + 1);
                  setNotice(
                    "Source history removed. Existing memory cards and downloaded exports remain.",
                  );
                } catch (e) {
                  setError(errorText(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Trash2 size={14} /> Remove source
            </button>
          </div>
        )}
        {loading ? (
          <div className="empty">
            <LoaderCircle className="spin" />
            <p>Opening history…</p>
          </div>
        ) : records.length ? (
          <>
            <div className="history-list">
              {records.map((r) => (
                <button
                  className="history-row"
                  key={r.id}
                  onClick={() => show(r)}
                >
                  <div>
                    <span className={`author-badge ${r.author.role}`}>
                      {r.author.role === "self"
                        ? "Me"
                        : r.author.role === "other"
                          ? "Other person"
                          : "Unknown author"}
                    </span>
                    <strong>
                      {r.title ||
                        r.author.name ||
                        r.author.address ||
                        "Imported document"}
                    </strong>
                    <span className="history-row-meta">
                      {r.timestampOriginal || "No source date"} ·{" "}
                      {sources.find((s) => s.id === r.sourceId)?.label}
                      {r.conversation ? ` · ${r.conversation}` : ""}
                    </span>
                  </div>
                  <p>
                    {r.text.slice(0, 210)}
                    {r.text.length > 210 ? "…" : ""}
                  </p>
                  {memories.some((m) => m.provenance?.recordId === r.id) && (
                    <small>
                      <Check size={13} /> Has a memory card
                    </small>
                  )}
                </button>
              ))}
            </div>
            <div className="history-pagination">
              <button
                className="btn secondary"
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - 30))}
              >
                Previous
              </button>
              <span>
                Records {offset + 1}–{offset + records.length} · Latest imports
                first
              </span>
              <button
                className="btn secondary"
                disabled={!more}
                onClick={() => setOffset(offset + 30)}
              >
                Next
              </button>
            </div>
          </>
        ) : (
          <div className="empty history-empty">
            <Database size={34} strokeWidth={1.3} />
            <h3>
              {total ? "No matching records" : "Your past has a place here."}
            </h3>
            <p>
              {total
                ? "Try another search or change the filters."
                : "Start with a small export. Review it, save it, and build your Digital U over time."}
            </p>
            {!total && (
              <button
                className="btn primary"
                onClick={() => setAdding("custom")}
              >
                Try a sample import
              </button>
            )}
          </div>
        )}
      </section>
      <details className="source-details">
        <summary>Your data format & storage limits</summary>
        <p>
          Digital U History v1 keeps source identity, authorship, original
          dates, text, and original fields in portable JSON. It is an open app
          format, independent of any AI provider. Unknown timezones stay
          unknown. Authorship comes from the aliases you confirm during import.
        </p>
        <p>
          Up to 5,000 records / 20 MB per raw import, and 50,000 records / 40
          million stored characters / 500 sources in this browser. History
          backups can be restored in larger batches. Browser storage is not
          encrypted or synced. Clearing site data may erase it.
        </p>
        <a
          href="https://github.com/Jameslovecs/inner-atlas/blob/main/docs/DATA_FORMAT.md"
          target="_blank"
          rel="noopener noreferrer"
        >
          Read the format & adapter guide
        </a>
        <span> · </span>
        <a
          href="/schemas/digital-u-history-v1.schema.json"
          target="_blank"
          rel="noopener noreferrer"
        >
          JSON Schema
        </a>
      </details>
      {adding && (
        <HistoryImport
          platform={adding}
          onClose={() => setAdding(null)}
          onSaved={(n, d) => {
            setAdding(null);
            setRefresh((x) => x + 1);
            setOffset(0);
            setQuery("");
            setRole("");
            setTheme("");
            setFilter("");
            setNotice(
              `${n} history records saved. ${d} duplicates skipped. Open a record to make a private memory card.`,
            );
          }}
        />
      )}
      {detail && detailSource && (
        <Modal
          title="A record from your history"
          wide
          onClose={busy ? () => {} : () => setDetail(null)}
        >
          <div className="source-record-info">
            <span className={`author-badge ${detail.author.role}`}>
              {detail.author.role === "self"
                ? "My own words"
                : detail.author.role === "other"
                  ? "Someone else’s words"
                  : "Authorship unverified"}
            </span>
            <strong>
              {detail.author.name || detail.author.address || "Unknown author"}
            </strong>
            <span>
              {detail.timestampOriginal || "No source timestamp"}
              {detail.timestampOriginal && !detail.occurredAt
                ? " · Timezone not normalized"
                : ""}
            </span>
            <span>
              {detailSource.label} · {detail.sourceFile}
            </span>
            {detail.conversation && (
              <span>Conversation: {detail.conversation}</span>
            )}
          </div>
          <pre className="source-text">{detail.text}</pre>
          <details className="source-details">
            <summary>Original fields & provenance</summary>
            <pre className="source-text">
              {JSON.stringify(
                {
                  id: detail.id,
                  sourceId: detail.sourceId,
                  occurredAt: detail.occurredAt || null,
                  importedAt: detail.importedAt,
                  original: detail.original,
                },
                null,
                2,
              )}
            </pre>
          </details>
          {promoting ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                try {
                  if (
                    await onSaveMemory(
                      historyMemory(detail, detailSource, body, title),
                    )
                  ) {
                    setNotice(
                      "Private memory saved with its source reference. Review it in My memory before reusing it with AI.",
                    );
                    setDetail(null);
                  }
                } catch (e) {
                  setError(errorText(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              <h3>What should your Digital U remember?</h3>
              <p className="source-fine">
                Keep the speaker and historical context clear. Other people’s
                messages are not facts about you. This card starts private and
                unreviewed.
              </p>
              <label className="field">
                <span>Memory title</span>
                <input
                  required
                  maxLength={200}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Memory text</span>
                <textarea
                  required
                  maxLength={10000}
                  rows={6}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
              </label>
              {detail.text.length > 9000 && (
                <p className="source-fine">
                  The draft is an excerpt. The full text remains in your history
                  library.
                </p>
              )}
              {error && (
                <p role="alert" className="source-error">
                  {error}
                </p>
              )}
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn secondary"
                  disabled={busy}
                  onClick={() => setPromoting(false)}
                >
                  Cancel
                </button>
                <button className="btn primary" disabled={busy}>
                  Save private memory
                </button>
              </div>
            </form>
          ) : (
            <div className="modal-actions">
              {alreadyRemembered ? (
                <>
                  <span>A memory card already references this record.</span>
                  <button
                    className="btn primary"
                    onClick={() => {
                      setDetail(null);
                      onMemory();
                    }}
                  >
                    Open My memory
                  </button>
                </>
              ) : (
                <button
                  className="btn primary"
                  onClick={() => setPromoting(true)}
                >
                  <BookOpen size={17} /> Make a memory
                </button>
              )}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

function HistoryImport({
  platform,
  onClose,
  onSaved,
}: {
  platform: Platform;
  onClose: () => void;
  onSaved: (added: number, duplicates: number) => void;
}) {
  const [encoding, setEncoding] = useState("auto");
  const [name, setName] = useState(""),
    [aliases, setAliases] = useState(""),
    [text, setText] = useState(""),
    [format, setFormat] = useState("txt"),
    [filename, setFilename] = useState("");
  const [input, setInput] = useState<HistoryInput | null>(null),
    [map, setMap] = useState<ColumnMap>(guessColumns([]));
  const [preview, setPreview] = useState<{
      records: HistoryRecord[];
      sources: HistorySource[];
      warnings: string[];
    } | null>(null),
    [selected, setSelected] = useState<Set<string>>(new Set()),
    [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const upload = useRef<HTMLInputElement>(null);
  function resetPreview() {
    setPreview(null);
    setSelected(new Set());
    setError("");
    setPage(0);
  }
  async function read(value: string, file: string) {
    setBusy(true);
    setError("");
    try {
      const parsed = await parseHistory(value, file);
      setInput(parsed);
      setFilename(file);
      if (parsed.kind === "table") setMap(guessColumns(parsed.columns));
      resetPreview();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  async function review() {
    if (!input) return;
    setBusy(true);
    setError("");
    try {
      let next;
      if (input.kind === "bundle")
        next = {
          records: input.bundle.records,
          sources: input.bundle.sources,
          warnings: [
            "This restores source history only. Memory cards have a separate backup in Data & privacy.",
          ],
        };
      else {
        const source = await makeSource(platform, name, aliases),
          result = await standardize(input.rows, map, source, filename);
        next = {
          records: result.records,
          sources: [source],
          warnings: [
            ...input.warnings,
            ...(result.skipped
              ? [
                  `${result.skipped} rows with empty text are excluded. Original data in those rows will not be saved.`,
                ]
              : []),
          ],
        };
      }
      setPreview(next);
      setSelected(new Set(next.records.map((r) => r.id)));
      setPage(0);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  const reviewed = preview?.records.filter((r) => selected.has(r.id)) || [];
  return (
    <Modal
      title={`Add ${PLATFORMS[platform]} history`}
      wide
      onClose={busy ? () => {} : onClose}
    >
      <SourceGuide platform={platform} />
      {!input ? (
        <>
          <label className="field">
            <span>File text encoding</span>
            <select
              value={encoding}
              onChange={(e) => setEncoding(e.target.value)}
            >
              <option value="auto">Automatic (UTF-8 / UTF-16 with BOM)</option>
              <option value="gb18030">Chinese (GB18030 / GBK)</option>
              <option value="utf-16le">UTF-16 little endian</option>
              <option value="utf-16be">UTF-16 big endian</option>
            </select>
          </label>
          <div className="source-input-actions">
            <button
              className="btn primary"
              disabled={busy}
              onClick={() => upload.current?.click()}
            >
              <FileUp size={17} /> Choose a file
            </button>
            <button
              className="btn secondary"
              disabled={busy}
              onClick={() => {
                setName("Fictional weekend chats");
                setAliases("Jamie");
                setFormat("csv");
                setText(SAMPLE);
              }}
            >
              Fill fictional sample
            </button>
          </div>
          <input
            className="sr-only"
            ref={upload}
            type="file"
            accept=".txt,.md,.csv,.tsv,.json,.eml,.mbox"
            aria-label="Choose history file"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBusy(true);
              try {
                if (
                  file.size >
                  (file.name.toLowerCase().endsWith(".json")
                    ? 150 * 1024 * 1024
                    : IMPORT_BYTES)
                )
                  throw new Error(
                    "Raw imports support 20 MB; Digital U JSON backups support up to 150 MB.",
                  );
                await read(
                  decodeHistoryBytes(
                    new Uint8Array(await file.arrayBuffer()),
                    encoding,
                  ),
                  file.name,
                );
              } catch (err) {
                setError(errorText(err));
              } finally {
                e.target.value = "";
                setBusy(false);
              }
            }}
          />
          <label className="field">
            <span>Or paste readable history</span>
            <textarea
              rows={7}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                "[2026-01-10 18:30] Jamie: I prefer quiet cafes.\n[2026-01-10 18:31] Alex: Let’s meet Saturday."
              }
            />
          </label>
          <div className="source-input-actions">
            <label className="field">
              <span>Pasted format</span>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
              >
                <option value="txt">Chat text / notes</option>
                <option value="csv">CSV table</option>
                <option value="tsv">TSV table</option>
                <option value="json">JSON data / history backup</option>
                <option value="eml">Email (EML)</option>
                <option value="mbox">Mailbox (MBOX)</option>
              </select>
            </label>
            <button
              className="btn secondary"
              disabled={busy || !text.trim()}
              onClick={() => read(text, `Pasted history.${format}`)}
            >
              Read pasted history
            </button>
          </div>
          <p className="source-fine">
            Nothing is saved until you review and confirm. Raw imports: up to 20
            MB / 5,000 records per batch.
          </p>
        </>
      ) : !preview ? (
        <>
          <div className="source-step-heading">
            <h3>
              {input.kind === "bundle"
                ? "Restore a portable history export"
                : "Give this source a place in your Digital U"}
            </h3>
            <button
              className="text-btn"
              disabled={busy}
              onClick={() => {
                setInput(null);
                resetPreview();
              }}
            >
              Choose different data
            </button>
          </div>
          {input.kind === "table" ? (
            <>
              <label className="field">
                <span>Source name</span>
                <input
                  placeholder="My personal email, family chats…"
                  maxLength={200}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <small>
                  Reuse the same source name on your next import to detect
                  duplicates.
                </small>
              </label>
              <label className="field">
                <span>My names or email addresses in this export</span>
                <input
                  value={aliases}
                  onChange={(e) => setAliases(e.target.value)}
                  maxLength={2000}
                  placeholder="Jamie, jamie@example.com"
                />
                <small>
                  Comma separated. Exact matches become “my own words”; other
                  named senders become “other people”. Leave blank to keep
                  authorship unknown. This does not verify identity.
                </small>
              </label>
              <div className="source-mapping">
                {(
                  Object.entries({
                    text: "Message text (required)",
                    author: "Sender",
                    timestamp: "Timestamp",
                    conversation: "Conversation",
                    title: "Title / subject",
                    externalId: "Original message ID",
                  }) as [keyof ColumnMap, string][]
                ).map(([key, label]) => (
                  <label className="field" key={key}>
                    <span>{label}</span>
                    <select
                      value={map[key]}
                      onChange={(e) =>
                        setMap((m) => ({ ...m, [key]: e.target.value }))
                      }
                    >
                      <option value="">
                        {key === "text" ? "Choose a column" : "Not available"}
                      </option>
                      {input.columns.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    {map[key] && (
                      <small className="column-example">
                        Example:{" "}
                        {String(input.rows[0]?.[map[key]] ?? "").slice(0, 95) ||
                          "(empty)"}
                      </small>
                    )}
                  </label>
                ))}
              </div>
              <p className="source-fine">
                {input.rows.length.toLocaleString()} source rows · {filename}.
                Unmapped fields are preserved. Dates without a timezone are not
                guessed.
              </p>
            </>
          ) : (
            <p>
              {input.bundle.records.length.toLocaleString()} records from{" "}
              {input.bundle.sources.length} sources. Their original source
              labels and authorship will be preserved. Existing records are not
              replaced.
            </p>
          )}
          <button
            className="btn primary"
            disabled={
              busy || (input.kind === "table" && (!name.trim() || !map.text))
            }
            onClick={review}
          >
            {busy ? "Preparing…" : "Review import"}
          </button>
        </>
      ) : (
        <>
          <div className="source-step-heading">
            <h3>Review before saving</h3>
            <button className="text-btn" disabled={busy} onClick={resetPreview}>
              Change mapping
            </button>
          </div>
          <div className="import-counts">
            <span>
              <strong>{preview.records.length.toLocaleString()}</strong> records
            </span>
            <span>
              <strong>
                {preview.records.filter((r) => r.author.role === "self").length}
              </strong>{" "}
              my own words
            </span>
            <span>
              <strong>
                {
                  preview.records.filter((r) => r.author.role === "other")
                    .length
                }
              </strong>{" "}
              other people
            </span>
            <span>
              <strong>
                {
                  preview.records.filter((r) => r.author.role === "unknown")
                    .length
                }
              </strong>{" "}
              unknown
            </span>
          </div>
          {preview.warnings.map((w, i) => (
            <p className="source-warning" key={i}>
              {w}
            </p>
          ))}
          <p className="source-fine">
            Review the text and authorship. Saving puts these records in your
            private history library. It does not create facts about you or send
            anything to an AI.
          </p>
          <label className="history-select-all">
            <input
              type="checkbox"
              checked={
                selected.size > 0 &&
                preview.records.every((r) => selected.has(r.id))
              }
              onChange={(e) =>
                setSelected(
                  e.target.checked
                    ? new Set(preview.records.map((r) => r.id))
                    : new Set(),
                )
              }
            />{" "}
            Select all records in this batch
          </label>
          <div className="history-preview">
            {preview.records.slice(page * 20, page * 20 + 20).map((r, i) => (
              <label className="history-preview-row" key={`${r.id}:${i}`}>
                <input
                  type="checkbox"
                  checked={selected.has(r.id)}
                  onChange={(e) =>
                    setSelected((s) => {
                      const next = new Set(s);
                      if (e.target.checked) next.add(r.id);
                      else next.delete(r.id);
                      return next;
                    })
                  }
                />
                <div>
                  <strong>
                    {r.author.name || r.author.address || "Unknown author"}
                  </strong>
                  <span className={`author-badge ${r.author.role}`}>
                    {r.author.role === "self"
                      ? "My own words"
                      : r.author.role === "other"
                        ? "Other person"
                        : "Unverified"}
                  </span>
                  <small>
                    {r.timestampOriginal || "No timestamp"}
                    {r.title ? ` · ${r.title}` : ""}
                  </small>
                  <pre>
                    {r.text.length > 700 ? `${r.text.slice(0, 700)}…` : r.text}
                  </pre>
                  {r.text.length > 700 && (
                    <details>
                      <summary>Read full text</summary>
                      <pre>{r.text}</pre>
                    </details>
                  )}
                </div>
              </label>
            ))}
          </div>
          {preview.records.length > 20 && (
            <div className="history-pagination">
              <button
                className="btn secondary"
                disabled={page === 0}
                onClick={() => setPage((x) => x - 1)}
              >
                Previous records
              </button>
              <span>
                Page {page + 1} / {Math.ceil(preview.records.length / 20)}
              </span>
              <button
                className="btn secondary"
                disabled={(page + 1) * 20 >= preview.records.length}
                onClick={() => setPage((x) => x + 1)}
              >
                Next records
              </button>
            </div>
          )}
          <div className="modal-actions">
            <span>
              {reviewed.length.toLocaleString()} selected · Repeats are skipped
            </span>
            <button
              className="btn primary"
              disabled={busy || !reviewed.length}
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  const result = await importHistory(preview.sources, reviewed);
                  onSaved(result.added, result.duplicates);
                } catch (e) {
                  setError(errorText(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Saving…" : "Save selected history"}
            </button>
          </div>
        </>
      )}
      {error && (
        <p className="source-error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
}
