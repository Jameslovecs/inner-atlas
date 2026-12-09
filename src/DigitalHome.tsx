import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  FileUp,
  History,
  LockKeyhole,
  Plus,
  RotateCcw,
  Sparkles,
  X,
  LoaderCircle,
  Pencil,
  Heart,
} from "lucide-react";
import type { ContextCategory, ContextMeta, Memory } from "./types";
import { CONTEXT_CATEGORIES, contextMeta, contextFreshness } from "./context";
import {
  draftCheckIn,
  relatedMemories,
  nextQuestion,
  profileSections,
  applySemanticCategory,
  anchorMemories,
  applyCheckIn,
  type LearningDraft,
  type LearningReceipt,
} from "./learning";
import { semanticScores } from "./semantic";
import { usePrivateAI, PrivateAIControl } from "./PrivateAI";

export const FICTIONAL_CHECK_IN =
  "I am a product designer based in Seattle. My goal is to test an independent app with five people this month. I prefer clear options and one practical next step. I have five hours a week for this project. My budget is zero until I validate the idea.";
const label = (category: ContextCategory) =>
  CONTEXT_CATEGORIES.find((c) => c.id === category)?.label || "Notes";
export function DigitalHome({
  memories,
  onLearn,
  onUndo,
  onMemory,
  onImport,
  onUse,
  onData,
}: {
  memories: Memory[];
  onLearn: (
    drafts: LearningDraft[],
    source: string,
  ) => Promise<{ receipt: LearningReceipt; duplicates: number } | null>;
  onUndo: (receipt: LearningReceipt) => Promise<boolean>;
  onMemory: (reviewDue?: boolean) => void;
  onImport: () => void;
  onUse: (task?: string, example?: boolean, samples?: Memory[]) => void;
  onData: () => void;
}) {
  const [input, setInput] = useState(""),
    [drafts, setDrafts] = useState<LearningDraft[]>([]),
    [source, setSource] = useState("My check-in");
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [receipt, setReceipt] = useState<LearningReceipt | null>(null);
  const [example, setExample] = useState(false),
    [sampleRecords, setSampleRecords] = useState<Memory[]>([]);
  const ai = usePrivateAI(),
    generation = useRef(0),
    inputRef = useRef<HTMLTextAreaElement>(null),
    reviewRef = useRef<HTMLDivElement>(null);
  useEffect(
    () => () => {
      generation.current++;
    },
    [],
  );
  const records = example ? sampleRecords : memories;
  const active = records.filter((m) => contextMeta(m).state === "active");
  const sections = profileSections(records),
    question = nextQuestion(records);
  const due = active.filter((m) => contextFreshness(m) !== "current").length;
  const recent = [...active]
    .sort((a, b) =>
      contextMeta(b).updatedAt.localeCompare(contextMeta(a).updatedAt),
    )
    .slice(0, 3);
  function own() {
    generation.current++;
    setBusy(false);
    setExample(false);
    setSampleRecords([]);
    setDrafts([]);
    setInput("");
    setNotice("");
    setReceipt(null);
  }
  async function review() {
    const id = ++generation.current;
    setBusy(true);
    setNotice("");
    setReceipt(null);
    try {
      let next = draftCheckIn(input);
      let fallback = false;
      if (ai.state === "ready") {
        for (let i = 0; i < next.length; i++) {
          try {
            next[i] = applySemanticCategory(
              next[i],
              await semanticScores(next[i].text, anchorMemories),
            );
          } catch {
            fallback = true;
            break;
          }
          if (id !== generation.current) return;
        }
      }
      if (id !== generation.current) return;
      next = next.map((d) => ({
        ...d,
        selected: !relatedMemories(d, records).some((r) => r.duplicate),
      }));
      setDrafts(next);
      if (fallback)
        setNotice(
          "AI sorting was unavailable. Your words are preserved; check the suggested categories.",
        );
    } catch (e) {
      if (id === generation.current)
        setNotice(
          e instanceof Error ? e.message : "Could not prepare your check-in.",
        );
    } finally {
      if (id === generation.current) setBusy(false);
    }
  }
  useEffect(() => {
    if (drafts.length)
      reviewRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [drafts.length]);
  function patch(id: string, change: Partial<LearningDraft>) {
    setDrafts((current) =>
      current.map((d) => (d.id === id ? { ...d, ...change } : d)),
    );
  }
  async function save() {
    setBusy(true);
    try {
      if (example) {
        const result = applyCheckIn(sampleRecords, drafts, "Fictional example");
        setSampleRecords(result.memories);
        setDrafts([]);
        setInput("");
        setNotice(
          "Example complete. This profile is temporary and has not been added to your memory.",
        );
      } else {
        const result = await onLearn(drafts, source);
        if (result) {
          setReceipt(result.receipt);
          setDrafts([]);
          setInput("");
          setNotice(
            `${result.receipt.added.length} ${result.receipt.added.length === 1 ? "memory" : "memories"} saved${result.duplicates ? ` · ${result.duplicates} already remembered` : ""}. Your next prompt can use what you just shared.`,
          );
        }
      }
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="digital-home">
      <div className="du-welcome">
        <div>
          <span className="eyebrow">A LITTLE MORE YOU, EVERY DAY</span>
          <h1>
            {active.length ? (
              <>
                Good to see <em>you.</em>
              </>
            ) : (
              <>
                An AI that starts <em>with you.</em>
              </>
            )}
          </h1>
          <p>
            {active.length
              ? "Your life changes. Your Digital U should keep up."
              : "Tell your story once. Keep what matters. Bring yourself to any AI."}
          </p>
        </div>
        <div className="du-avatar" aria-hidden="true">
          <span>u</span>
          <i />
          <i />
          <i />
        </div>
      </div>
      {example && (
        <div className="du-example">
          <Sparkles size={18} />
          <span>
            <strong>Fictional example.</strong> Nothing here is saved as your
            information.
          </span>
          <button onClick={own}>Use my own story</button>
        </div>
      )}
      <div className="du-home-grid">
        <div className="du-main-column">
          <section className="du-composer panel">
            <div className="du-section-title">
              <span className="du-icon">
                <Plus size={20} />
              </span>
              <div>
                <span className="eyebrow">YOUR DAILY CHECK-IN</span>
                <h2>{question[1]}</h2>
              </div>
            </div>
            <p className="du-help">
              {question[2]} Write naturally. You’ll review what gets remembered.
            </p>
            <label className="sr-only" htmlFor="check-in">
              Your check-in
            </label>
            <textarea
              id="check-in"
              ref={inputRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (drafts.length) setDrafts([]);
              }}
              maxLength={10000}
              rows={5}
              placeholder="I’m working on… I’d like to… I’ve realized I prefer…"
              disabled={busy}
            />
            <div className="du-composer-actions">
              <div className="du-small-actions">
                <button onClick={onImport} disabled={busy}>
                  <FileUp size={16} />
                  Bring my history
                </button>
                <span>{input.length.toLocaleString()} / 10,000</span>
              </div>
              <button
                className="btn primary"
                disabled={!input.trim() || busy}
                onClick={() => void review()}
              >
                {busy ? (
                  <LoaderCircle size={17} className="spin" />
                ) : (
                  <Sparkles size={17} />
                )}
                {busy ? "Preparing…" : "Review memories"}
              </button>
            </div>
            <div className="du-composer-bottom">
              <PrivateAIControl ai={ai} />
              {!example && !active.length && (
                <button
                  className="text-btn"
                  onClick={() => {
                    setExample(true);
                    setInput(FICTIONAL_CHECK_IN);
                    setDrafts([]);
                    setReceipt(null);
                    setNotice("");
                  }}
                >
                  Try an example
                </button>
              )}
            </div>
          </section>
          {drafts.length > 0 && (
            <section
              className="panel du-review"
              ref={reviewRef}
              aria-label="Review new memories"
            >
              <div className="du-review-heading">
                <div>
                  <span className="eyebrow">YOU HAVE THE FINAL SAY</span>
                  <h2>Keep what feels right.</h2>
                </div>
                <button
                  className="icon-btn"
                  aria-label="Cancel memory review"
                  disabled={busy}
                  onClick={() => setDrafts([])}
                >
                  <X size={18} />
                </button>
              </div>
              <p>
                Your words, organized into memories. Correct the text or
                category, and choose what to keep. Saving confirms these entries
                are current.
              </p>
              <label className="field">
                <span>Where this came from</span>
                <input
                  value={source}
                  maxLength={200}
                  onChange={(e) => setSource(e.target.value)}
                  disabled={busy}
                />
              </label>
              <div className="du-draft-list">
                {drafts.map((d, i) => {
                  const related = relatedMemories(d, records),
                    duplicate = related.some((r) => r.duplicate);
                  const inheritedPrivate =
                    !!d.replacesId &&
                    records.some(
                      (m) =>
                        m.id === d.replacesId &&
                        contextMeta(m).sharing === "private",
                    );
                  return (
                    <article
                      className={`du-draft ${d.selected ? "selected" : ""}`}
                      key={d.id}
                    >
                      <label className="du-draft-select">
                        <input
                          type="checkbox"
                          checked={d.selected}
                          disabled={busy}
                          onChange={(e) =>
                            patch(d.id, { selected: e.target.checked })
                          }
                        />
                        <strong>Keep this memory</strong>
                        <span>
                          {d.method === "semantic"
                            ? "AI suggested category"
                            : "Suggested category"}
                        </span>
                      </label>
                      <p className="du-draft-copy">{d.text}</p>
                      <div className="du-draft-meta">
                        <span>{label(d.category)}</span>
                        <label>
                          <input
                            type="checkbox"
                            checked={d.sharing === "private"}
                            disabled={busy || inheritedPrivate}
                            onChange={(e) =>
                              patch(d.id, {
                                sharing: e.target.checked
                                  ? "private"
                                  : "review",
                              })
                            }
                          />
                          <LockKeyhole size={13} />
                          Keep private
                        </label>
                      </div>
                      <details className="du-edit-memory">
                        <summary>
                          <Pencil size={13} />
                          Edit details
                        </summary>
                        <label className="sr-only" htmlFor={`draft-title-${i}`}>
                          Memory {i + 1} title
                        </label>
                        <input
                          id={`draft-title-${i}`}
                          className="du-draft-title"
                          maxLength={200}
                          value={d.title}
                          onChange={(e) =>
                            patch(d.id, { title: e.target.value })
                          }
                          disabled={busy}
                        />
                        <label className="sr-only" htmlFor={`draft-text-${i}`}>
                          Memory {i + 1} text
                        </label>
                        <textarea
                          id={`draft-text-${i}`}
                          rows={2}
                          maxLength={10000}
                          value={d.text}
                          onChange={(e) =>
                            patch(d.id, { text: e.target.value })
                          }
                          disabled={busy}
                        />
                        <div className="du-draft-controls">
                          <label>
                            Category
                            <select
                              value={d.category}
                              onChange={(e) =>
                                patch(d.id, {
                                  category: e.target.value as ContextCategory,
                                })
                              }
                              disabled={busy}
                            >
                              {CONTEXT_CATEGORIES.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.label}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label>
                            Sharing
                            <select
                              value={d.sharing}
                              onChange={(e) =>
                                patch(d.id, {
                                  sharing: e.target
                                    .value as ContextMeta["sharing"],
                                })
                              }
                              disabled={busy || inheritedPrivate}
                            >
                              <option value="review">
                                Review before sharing
                              </option>
                              <option value="reusable">Ready to reuse</option>
                              <option value="private">Keep private</option>
                            </select>
                          </label>
                        </div>
                      </details>
                      {related.length > 0 && (
                        <div className="du-related">
                          <History size={16} />
                          <div>
                            <strong>
                              {duplicate
                                ? "You already told me this."
                                : "This may relate to an earlier memory."}
                            </strong>
                            <p>{related[0].memory.notes.slice(0, 220)}</p>
                            <label>
                              How should I remember it?
                              <select
                                value={d.replacesId || ""}
                                onChange={(e) => {
                                  const old = records.find(
                                    (m) => m.id === e.target.value,
                                  );
                                  patch(d.id, {
                                    replacesId: e.target.value || undefined,
                                    ...(old
                                      ? { sharing: contextMeta(old).sharing }
                                      : {}),
                                  });
                                }}
                                disabled={busy}
                              >
                                <option value="">
                                  Keep both (exact duplicates are skipped)
                                </option>
                                {related.map((r) => (
                                  <option key={r.memory.id} value={r.memory.id}>
                                    Update: {r.memory.title.slice(0, 65)}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <small>
                              Updating archives the earlier version. Private
                              updates stay private; change sharing in My memory.
                            </small>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
              <div className="du-review-footer">
                <span>
                  {drafts.filter((d) => d.selected).length} selected · Text
                  stays on this device
                </span>
                <button
                  className="btn primary"
                  disabled={busy || !drafts.some((d) => d.selected)}
                  onClick={() => void save()}
                >
                  <Check size={17} />
                  {example ? "Preview this profile" : "Remember this"}
                </button>
              </div>
            </section>
          )}
          {notice && (
            <div className="du-save-notice" role="status">
              <Check size={19} />
              <span>{notice}</span>
              {receipt && receipt.added.length > 0 && (
                <button
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      if (await onUndo(receipt)) {
                        setReceipt(null);
                        setNotice(
                          "Save undone. Your earlier memories are restored.",
                        );
                      }
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <RotateCcw size={15} />
                  Undo
                </button>
              )}
            </div>
          )}
          <section className="du-use-card">
            <div>
              <span className="eyebrow">PUT YOUR MEMORY TO WORK</span>
              <h2>Less explaining. More living.</h2>
              <p>
                Bring the right background to your next decision, plan, or
                conversation.
              </p>
            </div>
            <div className="du-use-shortcuts">
              <button
                onClick={() =>
                  onUse(
                    "Help me choose what to prioritize this week, based on my goals and available time.",
                    example,
                    example ? sampleRecords : undefined,
                  )
                }
              >
                <BookOpen size={18} />
                Plan my week
              </button>
              <button
                onClick={() =>
                  onUse(
                    "Help me make a decision that fits my goals, preferences, and constraints. Ask for the options if I have not provided them.",
                    example,
                    example ? sampleRecords : undefined,
                  )
                }
              >
                <Heart size={18} />
                Make a decision
              </button>
              <button
                onClick={() =>
                  onUse(
                    "Draft a short introduction in a style that fits me. Use my background and communication preferences.",
                    example,
                    example ? sampleRecords : undefined,
                  )
                }
              >
                <Pencil size={18} />
                Write like me
              </button>
            </div>
          </section>
        </div>
        <aside className="du-profile-column">
          <section className="panel du-portrait">
            <div className="du-portrait-heading">
              <span className="du-icon">
                <BookOpen size={19} />
              </span>
              <span className="eyebrow">YOUR DIGITAL U</span>
            </div>
            <h2>
              {active.length
                ? "A picture of you."
                : "A portrait, built by you."}
            </h2>
            <p>
              {active.length
                ? `${active.length} ${example ? "sample" : "saved"} ${active.length === 1 ? "memory" : "memories"}. Always open to correction.`
                : "Your preferences, priorities, and little details. One place to keep them together."}
            </p>
            {sections.length ? (
              <div className="du-profile-facts">
                {sections.slice(0, 5).map((s) => (
                  <div key={s.category}>
                    <span>{label(s.category)}</span>
                    <p>
                      {s.memories[0].notes.slice(0, 160)}
                      {s.memories[0].notes.length > 160 ? "…" : ""}
                    </p>
                    {contextMeta(s.memories[0]).sharing === "private" && (
                      <small>
                        <LockKeyhole size={12} />
                        Private
                      </small>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="du-empty-portrait">
                {[
                  "What matters to you",
                  "How you like things",
                  "What you’re working on",
                ].map((s) => (
                  <div key={s}>
                    <span />
                    <p>{s}</p>
                  </div>
                ))}
              </div>
            )}
            {active.length > 0 && (
              <button
                className="btn secondary"
                onClick={example ? own : () => onMemory()}
              >
                {example ? "Start my own Digital U" : "Review my memory"}
              </button>
            )}
            {due > 0 && !example && (
              <button className="du-review-due" onClick={() => onMemory(true)}>
                {due} {due === 1 ? "memory needs" : "memories need"} a freshness
                check
              </button>
            )}
          </section>
          {recent.length > 0 && (
            <section className="du-recent">
              <span className="eyebrow">RECENTLY REMEMBERED</span>
              {recent.map((m) => (
                <div key={m.id}>
                  <span className="du-timeline-mark" />
                  <div>
                    <p>{m.title}</p>
                    <small>
                      {contextMeta(m).replacesId
                        ? "Updated an earlier memory"
                        : m.source}
                    </small>
                  </div>
                </div>
              ))}
            </section>
          )}
          <p className="du-local-note">
            <LockKeyhole size={15} />
            Stored in this browser. No account needed.{" "}
            <button onClick={onData}>Back up your memory</button>
          </p>
        </aside>
      </div>
    </div>
  );
}
