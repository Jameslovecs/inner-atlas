import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  BookOpen,
  Check,
  CheckCheck,
  ChevronDown,
  Clipboard,
  Copy,
  Download,
  FileUp,
  FolderOpen,
  Layers3,
  LockKeyhole,
  Pencil,
  Pin,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  X,
  History,
} from "lucide-react";
import type {
  ContextCategory,
  ContextMeta,
  Memory,
  Preferences,
} from "./types";
import { Modal } from "./ui";
import { downloadFile } from "./storage";
import {
  CONTEXT_CATEGORIES,
  PROMPT_FORMATS,
  compilePrompt,
  contextFreshness,
  contextMeta,
  contextPack,
  exampleContexts,
  makeContext,
  suggestContext,
  updateContext,
  type PromptFormat,
  type PromptInput,
  type PromptResult,
} from "./context";
const FORMAT_LABELS: Record<PromptFormat, string> = {
  practical: "Short & practical",
  compare: "Compare options",
  plan: "A concrete plan",
  draft: "A ready-to-edit draft",
};
const dateLabel = (v: string) => {
  const d = new Date(v);
  return Number.isFinite(d.getTime())
    ? d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Unknown";
};
const categoryLabel = (id: ContextCategory) =>
  CONTEXT_CATEGORIES.find((c) => c.id === id)?.label || "Notes & imports";
const sharingLabel = (sharing: ContextMeta["sharing"]) =>
  ({
    reusable: "Ready to reuse",
    review: "Review before sharing",
    private: "Private by default",
  })[sharing];

export function ContextStudio({
  memories,
  preferences,
  onSave,
  onUpdate,
  onImport,
  onData,
  manageOnly = false,
  initialCategory = "all",
}: {
  memories: Memory[];
  preferences: Preferences;
  onSave: (m: Memory) => Promise<boolean>;
  onUpdate: (m: Memory) => Promise<boolean>;
  onImport: () => void;
  onData: () => void;
  manageOnly?: boolean;
  initialCategory?: string;
}) {
  const [view, setView] = useState<"build" | "manage">(
      manageOnly ? "manage" : "build",
    ),
    [example, setExample] = useState(false),
    [samples] = useState(exampleContexts);
  const [task, setTask] = useState(""),
    [format, setFormat] = useState<PromptFormat>("practical"),
    [budget, setBudget] = useState(12000),
    [selected, setSelected] = useState<string[]>([]),
    [includePrivate, setIncludePrivate] = useState(false),
    [includePreferences, setIncludePreferences] = useState(false);
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState(initialCategory),
    [showArchived, setShowArchived] = useState(false),
    [editing, setEditing] = useState<Memory | "new" | null>(null),
    [notice, setNotice] = useState("");
  const [result, setResult] = useState<PromptResult | null>(null),
    [prompt, setPrompt] = useState(""),
    [signature, setSignature] = useState(""),
    [busy, setBusy] = useState(false),
    [expanded, setExpanded] = useState<string[]>([]);
  const records = example ? samples : memories,
    active = records.filter((m) => contextMeta(m).state === "active");
  const suggestions = useMemo(
    () => suggestContext(task, records),
    [task, records],
  );
  const currentInput: PromptInput = {
    task,
    format,
    budget,
    selectedIds: selected,
    includePrivate,
    includePreferences,
    preferences: example ? { likes: [], avoids: [], goal: "" } : preferences,
    memories: records,
    sample: example,
  };
  const currentSignature = JSON.stringify({
    task,
    format,
    budget,
    selected,
    includePrivate,
    includePreferences,
    example,
    preferences: includePreferences ? preferences : null,
    records: records.filter((m) => selected.includes(m.id)),
  });
  const stale = Boolean(result && signature !== currentSignature);
  const visible = records
    .filter(
      (m) =>
        (showArchived
          ? contextMeta(m).state === "archived"
          : contextMeta(m).state === "active") &&
        (category === "all" ||
          (category === "needs-review"
            ? contextFreshness(m) !== "current"
            : contextMeta(m).category === category)) &&
        (!query ||
          `${m.title} ${m.notes} ${m.source}`
            .toLowerCase()
            .includes(query.toLowerCase())),
    )
    .sort((a, b) =>
      contextMeta(b).updatedAt.localeCompare(contextMeta(a).updatedAt),
    );
  const due = active.filter((m) => contextFreshness(m) !== "current").length;
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 6500);
    return () => clearTimeout(timer);
  }, [notice]);
  function build() {
    try {
      const r = compilePrompt(currentInput);
      setResult(r);
      setPrompt(r.text);
      setSignature(currentSignature);
      setNotice("Prompt prepared locally. Review it before sharing.");
    } catch (e) {
      setNotice(
        e instanceof Error ? e.message : "Could not prepare the prompt.",
      );
    }
  }
  function select(id: string) {
    setSelected((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : [...s, id],
    );
  }
  function useExample() {
    setExample(true);
    setTask(
      "Help me choose what to build and test this week for my independent app. I want the smallest useful step toward my goal.",
    );
    setFormat("plan");
    setSelected(samples.map((m) => m.id));
    setIncludePreferences(false);
    setIncludePrivate(false);
    setResult(null);
    setView("build");
  }
  function useMine() {
    setExample(false);
    setSelected([]);
    setResult(null);
    setTask("");
    setQuery("");
    setCategory("all");
  }
  async function copy() {
    if (stale) return;
    try {
      await navigator.clipboard.writeText(prompt);
      setNotice(
        "Copied. Paste into the AI you choose. Digital U did not send it anywhere.",
      );
    } catch {
      setNotice(
        "Clipboard is unavailable. Select and copy the prompt text below.",
      );
    }
  }
  async function change(m: Memory, meta: Partial<ContextMeta>) {
    setBusy(true);
    try {
      if (await onUpdate(updateContext(m, meta)))
        setNotice(
          meta.state === "archived"
            ? "Archived. This record is excluded from new prompts."
            : meta.state === "active"
              ? "Context restored."
              : "Context updated.",
        );
    } finally {
      setBusy(false);
    }
  }
  const selectedCount = selected.filter((id) =>
    active.some(
      (m) =>
        m.id === id && (includePrivate || contextMeta(m).sharing !== "private"),
    ),
  ).length;
  return (
    <div className="context-studio">
      <div className="context-toolbar">
        {!manageOnly && (
          <div className="studio-tabs" aria-label="Context workspace">
            <button
              className={view === "build" ? "active" : ""}
              aria-pressed={view === "build"}
              onClick={() => setView("build")}
            >
              <Sparkles size={17} />
              Build a prompt
            </button>
            <button
              className={view === "manage" ? "active" : ""}
              aria-pressed={view === "manage"}
              onClick={() => setView("manage")}
            >
              <Layers3 size={17} />
              Manage context <span>{active.length}</span>
            </button>
          </div>
        )}
        <div className="context-toolbar-actions">
          <button className="btn secondary" onClick={onImport}>
            <FileUp size={16} />
            Import
          </button>
          <button
            className="btn primary"
            onClick={() => {
              if (example) useMine();
              setEditing("new");
            }}
          >
            <Plus size={16} />
            Add context
          </button>
        </div>
      </div>
      {example && (
        <div className="context-example">
          <BookOpen size={19} />
          <span>
            <strong>Fictional example.</strong> These records demonstrate the
            workflow and are not saved as your information.
          </span>
          <button className="text-btn" onClick={useMine}>
            Use my own context
          </button>
        </div>
      )}
      <div className="context-stats">
        <div>
          <Layers3 size={19} />
          <span>
            <strong>{active.length}</strong> context records
          </span>
        </div>
        <div>
          <Pin size={18} />
          <span>
            <strong>
              {active.filter((m) => contextMeta(m).pinned).length}
            </strong>{" "}
            pinned essentials
          </span>
        </div>
        <div>
          <LockKeyhole size={18} />
          <span>
            <strong>
              {
                active.filter((m) => contextMeta(m).sharing === "private")
                  .length
              }
            </strong>{" "}
            private by default
          </span>
        </div>
        <button
          onClick={() => {
            setView("manage");
            setShowArchived(false);
            setCategory("needs-review");
            setQuery("");
          }}
        >
          <CheckCheck size={18} />
          <span>
            <strong>{due}</strong> need a freshness review
          </span>
        </button>
      </div>
      {view === "build" ? (
        <>
          <div className="prompt-layout">
            <section className="prompt-task-panel">
              <div className="studio-section-heading">
                <span className="studio-symbol">
                  <Sparkles size={22} />
                </span>
                <div>
                  <h2>What are we helping with?</h2>
                  <p>Write the task. Your context does the explaining.</p>
                </div>
              </div>
              <label className="field">
                <span>Your task for the AI</span>
                <textarea
                  className="task-textarea"
                  rows={5}
                  value={task}
                  maxLength={4000}
                  onChange={(e) => setTask(e.target.value)}
                  placeholder="Help me decide what to focus on this week, based on my goals, current project, and constraints."
                />
              </label>
              <div className="prompt-options">
                <label className="field">
                  <span>Useful output</span>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as PromptFormat)}
                  >
                    {Object.keys(PROMPT_FORMATS).map((k) => (
                      <option key={k} value={k}>
                        {FORMAT_LABELS[k as PromptFormat]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Prompt size</span>
                  <select
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                  >
                    <option value={4000}>Compact · 4,000 characters</option>
                    <option value={12000}>Balanced · 12,000 characters</option>
                    <option value={24000}>Detailed · 24,000 characters</option>
                  </select>
                </label>
              </div>
              <div className="context-selection-heading">
                <h3>Choose what travels with you.</h3>
                <button
                  className="text-btn"
                  disabled={!task.trim() || !active.length}
                  onClick={() => {
                    const picks = suggestions
                      .filter((s) => s.eligible && s.score > 0)
                      .slice(0, 8)
                      .map((s) => s.memory.id);
                    setSelected(picks);
                    setNotice(
                      picks.length
                        ? `${picks.length} relevant records selected for your review. Private and old records were excluded.`
                        : "No clear matches yet. Select context yourself, or add details about this task.",
                    );
                  }}
                >
                  <Sparkles size={15} />
                  Suggest relevant context
                </button>
              </div>
              {active.length ? (
                <div className="prompt-context-picker">
                  {suggestions.map(({ memory: m, reasons }) => {
                    const meta = contextMeta(m),
                      locked = meta.sharing === "private" && !includePrivate;
                    return (
                      <label
                        className={`context-pick ${selected.includes(m.id) && !locked ? "chosen" : ""} ${locked ? "locked" : ""}`}
                        key={m.id}
                      >
                        <input
                          type="checkbox"
                          checked={selected.includes(m.id) && !locked}
                          disabled={locked}
                          onChange={() => select(m.id)}
                        />
                        <span>
                          <strong>{m.title}</strong>
                          <small>
                            {categoryLabel(meta.category)} ·{" "}
                            {locked
                              ? "Private — excluded"
                              : reasons[0] || sharingLabel(meta.sharing)}
                          </small>
                          {selected.includes(m.id) && !locked && (
                            <span className="pick-excerpt">
                              {m.notes.slice(0, 160)}
                              {m.notes.length > 160 ? "…" : ""}
                            </span>
                          )}
                        </span>
                        {meta.pinned && <Pin size={13} />}
                        {locked && <LockKeyhole size={14} />}
                      </label>
                    );
                  })}
                </div>
              ) : (
                <div className="context-empty-inline">
                  <FolderOpen size={27} />
                  <h3>Give your Digital U a starting point.</h3>
                  <p>
                    Add your background, a current project, or something you
                    keep re-explaining.
                  </p>
                  <div>
                    <button
                      className="btn secondary"
                      onClick={() => setEditing("new")}
                    >
                      <Plus size={16} />
                      Add my first context
                    </button>
                    <button className="text-btn" onClick={useExample}>
                      Try a fictional example
                    </button>
                  </div>
                </div>
              )}
              {(preferences.likes.length > 0 ||
                preferences.avoids.length > 0 ||
                preferences.goal) &&
                !example && (
                  <label className="preference-share">
                    <input
                      type="checkbox"
                      checked={includePreferences}
                      onChange={(e) => setIncludePreferences(e.target.checked)}
                    />
                    <span>
                      <strong>Include my saved preferences & intention</strong>
                      <small>
                        {[
                          ...preferences.likes,
                          ...preferences.avoids.map((a) => `Avoid ${a}`),
                          preferences.goal,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </span>
                  </label>
                )}
              {active.some((m) => contextMeta(m).sharing === "private") && (
                <label className="private-toggle">
                  <input
                    type="checkbox"
                    checked={includePrivate}
                    onChange={(e) => {
                      setIncludePrivate(e.target.checked);
                      if (!e.target.checked)
                        setSelected((s) =>
                          s.filter(
                            (id) =>
                              contextMeta(records.find((m) => m.id === id)!)
                                .sharing !== "private",
                          ),
                        );
                    }}
                  />
                  <span>
                    Let me select private records for this prompt only
                  </span>
                </label>
              )}
              <div className="build-prompt-row">
                <span>
                  {selectedCount} {selectedCount === 1 ? "record" : "records"}{" "}
                  selected
                  {includePreferences ? " + preferences" : ""}
                </span>
                <button
                  className="btn primary"
                  onClick={build}
                  disabled={!task.trim()}
                >
                  <Sparkles size={17} />
                  {result ? "Rebuild prompt" : "Build my prompt"}
                </button>
              </div>
              <p className="studio-footnote">
                Nothing is sent to an AI. Selection and prompt assembly happen
                in this browser.
              </p>
            </section>
            <aside className="context-side-panel">
              <div className="context-identity-art" aria-hidden="true">
                <span>U</span>
                <div className="context-orbit-one">
                  <BookOpen size={18} />
                </div>
                <div className="context-orbit-two">
                  <Layers3 size={18} />
                </div>
                <div className="context-orbit-three">
                  <Pin size={16} />
                </div>
              </div>
              <span className="eyebrow">A MEMORY THAT BELONGS TO YOU</span>
              <h2>
                Explain yourself once.
                <br />
                Bring yourself anywhere.
              </h2>
              <p>
                Your background. Your projects. The small preferences that make
                advice useful.
              </p>
              <ol className="context-loop">
                <li>
                  <span>Keep</span>
                  <p>Add information as your life changes.</p>
                </li>
                <li>
                  <span>Curate</span>
                  <p>Update, pin, archive, and choose what stays private.</p>
                </li>
                <li>
                  <span>Carry</span>
                  <p>Build a focused prompt for the AI you want to use.</p>
                </li>
              </ol>
              <div className="studio-local-note">
                <ShieldCheck size={18} />
                <span>
                  Stored on this device.
                  <br />
                  No account or API key.
                </span>
              </div>
              <button className="text-btn" onClick={onData}>
                <Download size={15} />
                Export or restore my full vault
              </button>
              {active.length > 0 && !example && (
                <button className="text-btn" onClick={useExample}>
                  See a fictional prompt example
                </button>
              )}
            </aside>
          </div>
          {result && (
            <section className="prompt-preview" aria-label="Generated prompt">
              <div className="prompt-preview-heading">
                <div>
                  <span className="eyebrow">YOUR PORTABLE CONTEXT</span>
                  <h2>Ready for your next AI conversation.</h2>
                  <p>
                    {result.included.length}{" "}
                    {result.included.length === 1 ? "record" : "records"}{" "}
                    included · about{" "}
                    {Math.ceil(prompt.length / 4).toLocaleString()} tokens ·
                    editable before sharing
                  </p>
                </div>
                <div className="prompt-export-actions">
                  <button
                    className="btn secondary"
                    disabled={stale}
                    onClick={() =>
                      downloadFile("digital-u-prompt.txt", prompt, "text/plain")
                    }
                  >
                    <Download size={16} />
                    Save .txt
                  </button>
                  <button
                    className="btn primary"
                    disabled={stale}
                    onClick={copy}
                  >
                    <Copy size={16} />
                    Copy for any AI
                  </button>
                </div>
              </div>
              {stale && (
                <div className="context-warning" role="status">
                  Your task or context changed. Rebuild the prompt to use the
                  current version.
                </div>
              )}
              {(result.trimmed.length > 0 ||
                result.omitted.length > 0 ||
                result.excludedPrivate > 0) && (
                <div className="context-warning">
                  <strong>The prompt budget changed what is included.</strong>
                  {result.trimmed.length > 0 && (
                    <p>Shortened: {result.trimmed.join(", ")}.</p>
                  )}
                  {result.omitted.length > 0 && (
                    <p>Left out: {result.omitted.join(", ")}.</p>
                  )}
                  {result.excludedPrivate > 0 && (
                    <p>{result.excludedPrivate} private records excluded.</p>
                  )}
                </div>
              )}
              {result.warnings.length > 0 && (
                <details className="prompt-review-notes">
                  <summary>
                    {result.warnings.length} source freshness notes
                  </summary>
                  <ul>
                    {result.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </details>
              )}
              <label className="field">
                <span>Exact text you will share</span>
                <textarea
                  className="compiled-prompt"
                  rows={18}
                  maxLength={50000}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  spellCheck={false}
                />
              </label>
              <div className="prompt-preview-bottom">
                <p className="studio-footnote">
                  Token count is an estimate; tokenizers vary. Copying does not
                  send or submit a message. Check private details before
                  pasting.
                </p>
                <button
                  className="text-btn"
                  disabled={stale}
                  onClick={() =>
                    downloadFile(
                      "digital-u-context-pack.json",
                      JSON.stringify(
                        { ...contextPack(currentInput, result), prompt },
                        null,
                        2,
                      ),
                    )
                  }
                >
                  <Download size={15} />
                  Export this context pack
                </button>
              </div>
            </section>
          )}
        </>
      ) : (
        <section className="context-manager">
          <div className="context-library-heading">
            <div>
              <h2>A little less re-explaining.</h2>
              <p>One place to keep the context that makes advice yours.</p>
            </div>
            <button
              className="text-btn"
              onClick={() => setShowArchived(!showArchived)}
            >
              <Archive size={16} />
              {showArchived
                ? "Show active context"
                : `Archived (${records.length - active.length})`}
            </button>
          </div>
          <div className="context-library-controls">
            <label className="context-search">
              <Search size={17} />
              <input
                aria-label="Search my context"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search a fact, project, source…"
              />
            </label>
            <label className="field">
              <span className="sr-only">Context category filter</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="all">All categories</option>
                <option value="needs-review">Needs freshness review</option>
                {CONTEXT_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {!visible.length ? (
            <div className="context-empty-inline">
              <FolderOpen size={30} />
              <h3>
                {showArchived
                  ? "No archived context."
                  : query || category !== "all"
                    ? "No matching context."
                    : "Your story starts with a little context."}
              </h3>
              <p>
                {showArchived
                  ? "Archived records stay in your backup and can be restored here."
                  : "A resume, a current goal, project notes, or your preferred way of working."}
              </p>
              {!showArchived && (
                <button
                  className="btn primary"
                  onClick={() => {
                    if (example) useMine();
                    setEditing("new");
                  }}
                >
                  Add context
                </button>
              )}
            </div>
          ) : (
            <div className="context-card-grid">
              {visible.slice(0, 100).map((m) => {
                const meta = contextMeta(m),
                  fresh = contextFreshness(m);
                const previous = meta.replacesId
                  ? records.find((r) => r.id === meta.replacesId)
                  : undefined;
                return (
                  <article className="context-record" key={m.id}>
                    <div className="context-record-top">
                      <span className={`context-kind cat-${meta.category}`}>
                        <BookOpen size={15} />
                        {categoryLabel(meta.category)}
                      </span>
                      <span className={`sharing-badge ${meta.sharing}`}>
                        {meta.sharing === "private" && (
                          <LockKeyhole size={12} />
                        )}
                        {sharingLabel(meta.sharing)}
                      </span>
                    </div>
                    <h3>{m.title}</h3>
                    <p
                      className={
                        expanded.includes(m.id)
                          ? "context-record-text expanded"
                          : "context-record-text"
                      }
                    >
                      {expanded.includes(m.id)
                        ? m.notes
                        : m.notes.slice(0, 210)}
                      {m.notes.length > 210 && !expanded.includes(m.id)
                        ? "…"
                        : ""}
                    </p>
                    {m.notes.length > 210 && (
                      <button
                        className="text-btn"
                        onClick={() =>
                          setExpanded(
                            expanded.includes(m.id)
                              ? expanded.filter((id) => id !== m.id)
                              : [...expanded, m.id],
                          )
                        }
                      >
                        {expanded.includes(m.id)
                          ? "Show less"
                          : "Read full context"}
                      </button>
                    )}
                    <div className="context-source-line">
                      <span>{m.source}</span>
                      <small>Updated {dateLabel(meta.updatedAt)}</small>
                    </div>
                    {m.provenance && (
                      <details className="du-previous-version">
                        <summary>
                          <History size={14} /> History source
                        </summary>
                        <p>
                          {m.provenance.author} ·{" "}
                          {m.provenance.authorRole === "self"
                            ? "My own words"
                            : m.provenance.authorRole === "other"
                              ? "Someone else’s words"
                              : "Authorship unverified"}{" "}
                          · {m.provenance.timestampOriginal || "No source date"}
                        </p>
                        <p>{m.sourceText}</p>
                        <small>
                          {m.provenance.excerpted
                            ? "Source excerpt. Full record is in My sources."
                            : "Source excerpt retained with this memory."}
                        </small>
                      </details>
                    )}
                    <div className={`context-review-state ${fresh}`}>
                      <CheckCheck size={14} />
                      {fresh === "current"
                        ? `Reviewed ${dateLabel(meta.reviewedAt!)}`
                        : fresh === "review_due"
                          ? "Review due · over 90 days old"
                          : "Not marked reviewed"}
                    </div>
                    {previous && (
                      <details className="du-previous-version">
                        <summary>
                          <History size={14} />
                          Previous version
                        </summary>
                        <p>{previous.notes}</p>
                        <small>
                          {previous.source} ·{" "}
                          {dateLabel(contextMeta(previous).updatedAt)} ·{" "}
                          {contextMeta(previous).state === "archived"
                            ? "Archived"
                            : "Active"}
                        </small>
                      </details>
                    )}
                    <div className="context-record-actions">
                      {example ? (
                        <span className="studio-footnote">
                          Fictional example · not saved
                        </span>
                      ) : (
                        <>
                          <button
                            className="text-btn"
                            onClick={() => setEditing(m)}
                          >
                            <Pencil size={14} />
                            Edit
                          </button>
                          <button
                            className={`text-btn ${meta.pinned ? "is-pinned" : ""}`}
                            disabled={busy}
                            onClick={() => change(m, { pinned: !meta.pinned })}
                          >
                            <Pin size={14} />
                            {meta.pinned ? "Pinned" : "Pin"}
                          </button>
                          <button
                            className="text-btn"
                            disabled={busy}
                            onClick={() =>
                              change(m, {
                                state:
                                  meta.state === "active"
                                    ? "archived"
                                    : "active",
                              })
                            }
                          >
                            <Archive size={14} />
                            {meta.state === "active" ? "Archive" : "Restore"}
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          {visible.length > 100 && (
            <p className="studio-footnote">
              Showing 100 of {visible.length}. Use search or a category to
              narrow the list.
            </p>
          )}
        </section>
      )}
      <div className="context-trust-footer">
        <ShieldCheck size={17} />
        <p>
          You own the context. Export the full vault any time. Browser storage
          is local and not an encrypted cloud backup. Connected Gmail/Drive sync
          is not enabled; imports and pasted text work now.
        </p>
      </div>
      {notice && (
        <div className="discovery-notice" role="status">
          <Check size={17} />
          {notice}
        </div>
      )}
      {editing && (
        <ContextEditor
          memory={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSave={async (m) => {
            const ok = await (editing === "new" ? onSave(m) : onUpdate(m));
            if (ok) {
              setExample(false);
              setSelected((ids) => [
                ...new Set([
                  ...ids.filter((id) => !id.startsWith("context-example-")),
                  m.id,
                ]),
              ]);
              setNotice("Context saved. You can reuse it in future prompts.");
              setEditing(null);
            }
            return ok;
          }}
        />
      )}
    </div>
  );
}

function ContextEditor({
  memory,
  onSave,
  onClose,
}: {
  memory?: Memory;
  onSave: (m: Memory) => Promise<boolean>;
  onClose: () => void;
}) {
  const meta = memory ? contextMeta(memory) : null;
  const [title, setTitle] = useState(memory?.title || ""),
    [body, setBody] = useState(memory?.notes || ""),
    [category, setCategory] = useState<ContextCategory>(
      meta?.category || "background",
    ),
    [sharing, setSharing] = useState<ContextMeta["sharing"]>(
      meta?.sharing || "review",
    ),
    [pinned, setPinned] = useState(meta?.pinned || false),
    [current, setCurrent] = useState(false),
    [source, setSource] = useState(memory?.source || "Written by me"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <Modal
      title={
        memory ? "Keep your context current" : "Something your AI should know"
      }
      onClose={busy ? () => {} : onClose}
      wide
    >
      <p className="modal-intro">
        Save a useful fact, a project brief, or a preference once. Choose how it
        can be reused.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await onSave(
              makeContext(
                { title, body, category, sharing, pinned, current, source },
                memory,
              ),
            );
          } catch (e) {
            setError(
              e instanceof Error ? e.message : "Context could not be saved.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="field">
          <span>Title</span>
          <input
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="My current role and what I am working on"
          />
        </label>
        <label className="field">
          <span>Context to remember</span>
          <textarea
            required
            maxLength={10000}
            rows={7}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write or paste the information you keep explaining. Include specifics that help an AI understand your situation."
          />
        </label>
        <div className="prompt-options">
          <label className="field">
            <span>Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ContextCategory)}
            >
              {CONTEXT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Sharing default</span>
            <select
              value={sharing}
              onChange={(e) =>
                setSharing(e.target.value as ContextMeta["sharing"])
              }
            >
              <option value="review">Review before sharing</option>
              <option value="reusable">Ready to reuse</option>
              <option value="private">Private by default</option>
            </select>
          </label>
        </div>
        <label className="field">
          <span>Source label</span>
          <input
            maxLength={200}
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="Written by me, resume, meeting notes…"
          />
        </label>
        <label className="context-check">
          <input
            type="checkbox"
            checked={pinned}
            onChange={(e) => setPinned(e.target.checked)}
          />
          <span>Pin as an essential piece of context</span>
        </label>
        <label className="context-check">
          <input
            type="checkbox"
            checked={current}
            onChange={(e) => setCurrent(e.target.checked)}
          />
          <span>I have reviewed this information and it is current today</span>
        </label>
        <p className="studio-footnote">
          Private records stay out of automatic selections and prompts unless
          you explicitly allow them for a prompt. Keep passwords and API keys
          outside this context vault.
        </p>
        {error && (
          <p className="context-warning" role="alert">
            {error}
          </p>
        )}
        <button className="btn primary" disabled={busy}>
          <Check size={16} />
          {busy ? "Saving…" : "Save context"}
        </button>
      </form>
    </Modal>
  );
}
