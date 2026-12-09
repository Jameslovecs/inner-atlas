import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  LockKeyhole,
  Sparkles,
  LoaderCircle,
  SlidersHorizontal,
  MessageCircle,
} from "lucide-react";
import type { Memory, Preferences } from "./types";
import {
  compilePrompt,
  contextMeta,
  contextFreshness,
  suggestContext,
  type PromptFormat,
  type PromptResult,
  type PromptInput,
} from "./context";
import { readyMemories, draftCheckIn, applyCheckIn } from "./learning";
import { FICTIONAL_CHECK_IN } from "./DigitalHome";
import { downloadFile } from "./storage";
import { semanticScores } from "./semantic";
import { usePrivateAI, PrivateAIControl } from "./PrivateAI";

export function UseAI({
  memories,
  preferences,
  initialTask = "",
  example = false,
  sampleRecords,
  onHome,
  onAdvanced,
}: {
  memories: Memory[];
  preferences: Preferences;
  initialTask?: string;
  example?: boolean;
  sampleRecords?: Memory[];
  onHome: () => void;
  onAdvanced: () => void;
}) {
  const [samples] = useState(
    () =>
      applyCheckIn([], draftCheckIn(FICTIONAL_CHECK_IN), "Fictional example")
        .memories,
  );
  const [task, setTask] = useState(initialTask),
    [format, setFormat] = useState<PromptFormat>("practical");
  const [selected, setSelected] = useState<string[]>([]),
    [includePrivate, setIncludePrivate] = useState(false);
  const [result, setResult] = useState<PromptResult | null>(null),
    [prompt, setPrompt] = useState(""),
    [signature, setSignature] = useState("");
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  const ai = usePrivateAI(),
    generation = useRef(0),
    output = useRef<HTMLDivElement>(null);
  useEffect(
    () => () => {
      generation.current++;
    },
    [],
  );
  const records = example
    ? sampleRecords?.length
      ? sampleRecords
      : samples
    : memories;
  const active = records.filter((m) => contextMeta(m).state === "active");
  const prefs = example ? { likes: [], avoids: [], goal: "" } : preferences;
  function input(ids = selected, privacy = includePrivate): PromptInput {
    return {
      task,
      format,
      budget: 12000,
      selectedIds: ids,
      includePrivate: privacy,
      includePreferences: false,
      preferences: prefs,
      memories: records,
      sample: example,
    };
  }
  function fingerprint(ids = selected, privacy = includePrivate) {
    return JSON.stringify({
      task,
      format,
      ids,
      privacy,
      records: records.filter((m) => ids.includes(m.id)),
      example,
    });
  }
  const stale = !!result && signature !== fingerprint();
  function compile(ids: string[], privacy = includePrivate) {
    try {
      const compiled = compilePrompt(input(ids, privacy));
      setSelected(ids);
      setResult(compiled);
      setPrompt(compiled.text);
      setSignature(fingerprint(ids, privacy));
      return true;
    } catch (e) {
      setNotice(
        e instanceof Error ? e.message : "Could not prepare the prompt.",
      );
      return false;
    }
  }
  async function prepare() {
    const id = ++generation.current;
    setBusy(true);
    setNotice("");
    try {
      const allowed = readyMemories(records);
      const ranked = suggestContext(task, allowed);
      let scores: Record<string, number> = {};
      if (ai.state === "ready") {
        try {
          scores = await semanticScores(task, allowed);
        } catch {
          if (id === generation.current)
            setNotice(
              "AI matching was unavailable. This selection uses task words and your pinned memories.",
            );
        }
      }
      if (id !== generation.current) return;
      const picks = ranked
        .map((r) => ({ ...r, semantic: scores[r.memory.id] || 0 }))
        .filter((r) => r.score > 0 || r.semantic >= 0.3)
        .sort((a, b) => b.score + b.semantic * 15 - (a.score + a.semantic * 15))
        .slice(0, 12)
        .map((r) => r.memory.id);
      setIncludePrivate(false);
      if (compile(picks, false))
        output.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } finally {
      if (id === generation.current) setBusy(false);
    }
  }
  useEffect(() => {
    if (result)
      output.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [!!result]);
  async function copy() {
    if (stale || !prompt.trim()) return;
    try {
      await navigator.clipboard.writeText(prompt);
      setNotice(
        "Copied. Open your preferred AI and paste. Nothing was sent automatically.",
      );
    } catch {
      setNotice(
        "Select the prompt text and copy it manually. This browser could not access the clipboard.",
      );
    }
  }
  return (
    <div className="use-ai-page">
      <div className="du-welcome">
        <div>
          <span className="eyebrow">YOUR CONTEXT, ALREADY INCLUDED</span>
          <h1>
            Get help that <em>fits you.</em>
          </h1>
          <p>
            One task. The right memories. A prompt for whichever AI you choose.
          </p>
        </div>
      </div>
      {example && (
        <div className="du-example">
          <Sparkles size={18} />
          <span>
            <strong>Fictional profile.</strong> This demonstrates the flow
            without using your personal data.
          </span>
          <button onClick={onHome}>Use my own story</button>
        </div>
      )}
      <section className="panel du-task-card">
        <label htmlFor="simple-task">
          <h2>What would you like help with?</h2>
        </label>
        <textarea
          id="simple-task"
          rows={4}
          maxLength={4000}
          placeholder="Plan a weekend that fits my interests, or help me decide what to focus on next…"
          value={task}
          disabled={busy}
          onChange={(e) => setTask(e.target.value)}
        />
        <div className="du-task-controls">
          <label>
            Make it
            <select
              value={format}
              disabled={busy}
              onChange={(e) => setFormat(e.target.value as PromptFormat)}
            >
              <option value="practical">Short & practical</option>
              <option value="plan">An actionable plan</option>
              <option value="compare">A clear comparison</option>
              <option value="draft">A ready-to-edit draft</option>
            </select>
          </label>
          <button
            className="btn primary"
            disabled={!task.trim() || busy}
            onClick={() => void prepare()}
          >
            {busy ? (
              <LoaderCircle className="spin" size={17} />
            ) : (
              <Sparkles size={17} />
            )}
            {busy ? "Finding your context…" : "Prepare my prompt"}
          </button>
        </div>
        <div className="du-task-foot">
          <span>
            <LockKeyhole size={14} />
            Private and outdated memories stay out of automatic selections.
          </span>
          <PrivateAIControl ai={ai} />
        </div>
        {!active.length && (
          <div className="du-empty-task">
            <p>
              Your Digital U is still getting to know you. Add a little
              background to make this useful.
            </p>
            <button className="text-btn" onClick={onHome}>
              Tell it about me
            </button>
          </div>
        )}
      </section>
      {notice && (
        <div className="du-save-notice" role="status">
          <Check size={18} />
          <span>{notice}</span>
        </div>
      )}
      {result && (
        <section
          ref={output}
          className="panel du-ready"
          aria-label="Prepared prompt"
        >
          <div className="du-ready-heading">
            <div>
              <span className="eyebrow">READY TO TAKE WITH YOU</span>
              <h2>Your story is already in the brief.</h2>
              <p>
                {result.included.length}{" "}
                {result.included.length === 1 ? "memory" : "memories"} included
                · Approx. {Math.ceil(prompt.length / 4).toLocaleString()} tokens
              </p>
            </div>
            <button
              className="btn primary"
              disabled={stale || busy || !prompt.trim()}
              onClick={() => void copy()}
            >
              <Copy size={17} />
              Copy prompt
            </button>
          </div>
          {stale && (
            <p className="context-warning" role="alert">
              Your task or memory changed. Prepare the prompt again before
              copying.
            </p>
          )}
          {!result.included.length && (
            <p className="context-warning">
              No relevant memories matched. Choose memories below or add context
              before using this prompt.
            </p>
          )}
          <div className="du-context-chips">
            {result.included.map((m) => (
              <span key={m.id}>
                <Check size={13} />
                {m.title.slice(0, 50)}
              </span>
            ))}
          </div>
          <details className="du-selection">
            <summary>
              <SlidersHorizontal size={16} />
              Review what goes with you
            </summary>
            <p>
              Only checked records enter the prompt. Each selection rebuilds the
              text below.
            </p>
            <label className="context-check">
              <input
                type="checkbox"
                checked={includePrivate}
                disabled={busy}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  setIncludePrivate(enabled);
                  const ids = enabled
                    ? selected
                    : selected.filter((id) =>
                        records.some(
                          (m) =>
                            m.id === id && contextMeta(m).sharing !== "private",
                        ),
                      );
                  compile(ids, enabled);
                }}
              />
              <span>Let me select private memories for this prompt</span>
            </label>
            <div className="du-selection-list">
              {active.map((m) => (
                <label key={m.id}>
                  <input
                    type="checkbox"
                    checked={selected.includes(m.id)}
                    disabled={
                      busy ||
                      (contextMeta(m).sharing === "private" && !includePrivate)
                    }
                    onChange={(e) =>
                      compile(
                        e.target.checked
                          ? [...selected, m.id]
                          : selected.filter((id) => id !== m.id),
                      )
                    }
                  />
                  <span>
                    <strong>{m.title}</strong>
                    <small>
                      {contextMeta(m).sharing === "private" ? "Private · " : ""}
                      {contextFreshness(m) === "current"
                        ? "Reviewed"
                        : "Check freshness"}{" "}
                      · {m.source}
                    </small>
                    <p>{m.notes.slice(0, 180)}</p>
                  </span>
                </label>
              ))}
            </div>
          </details>
          {result.warnings.length > 0 && (
            <p className="studio-footnote">
              Review before sharing: {result.warnings.join("; ")}
            </p>
          )}
          {(result.trimmed.length > 0 || result.omitted.length > 0) && (
            <p className="context-warning">
              To fit the prompt:{" "}
              {result.trimmed.length > 0
                ? `shortened ${result.trimmed.join(", ")}. `
                : ""}
              {result.omitted.length > 0
                ? `Left out ${result.omitted.join(", ")}.`
                : ""}{" "}
              Use advanced controls for a larger prompt.
            </p>
          )}
          <label className="field">
            <span>Exact prompt · edit anything before sharing</span>
            <textarea
              className="du-prompt-text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={12}
            />
          </label>
          <div className="du-prompt-tools">
            <button
              className="text-btn"
              disabled={stale || !prompt.trim()}
              onClick={() =>
                downloadFile("digital-u-prompt.txt", prompt, "text/plain")
              }
            >
              <Download size={16} />
              Save as text
            </button>
            <button className="text-btn" onClick={onAdvanced}>
              Advanced prompt controls
            </button>
          </div>
          <div className="du-handoff">
            <div>
              <MessageCircle size={22} />
              <p>
                <strong>Use the AI you already like.</strong>
                <br />
                Copy the prompt, open your AI, and paste it. Your memory stays
                here.
              </p>
            </div>
            <a
              className="btn secondary"
              href="https://chatgpt.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open ChatGPT
              <ExternalLink size={15} />
            </a>
          </div>
          <div className="du-return">
            <p>
              Learned something new about yourself? Bring it back for next time.
            </p>
            <button className="text-btn" onClick={onHome}>
              Add a check-in
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
