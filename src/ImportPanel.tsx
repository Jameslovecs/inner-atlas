import { useState, useRef } from "react";
import {
  FileUp,
  Mail,
  MapPin,
  FileText,
  Check,
  AlertCircle,
  ClipboardPaste,
  Download,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";
import { parseFile, parseText, type ImportResult } from "./importers";
import { downloadFile } from "./storage";
import type { Memory } from "./types";
import { Modal } from "./ui";
export function ImportPanel({
  onClose,
  onImport,
  isDemo,
}: {
  onClose: () => void;
  onImport: (records: Memory[]) => Promise<boolean>;
  isDemo: boolean;
}) {
  const [tab, setTab] = useState<"files" | "paste">("files"),
    [paste, setPaste] = useState(""),
    [result, setResult] = useState<ImportResult | null>(null),
    [selected, setSelected] = useState(new Set<string>()),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [page, setPage] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  function preview(r: ImportResult) {
    if (!r.memories.length) {
      setError(
        "No supported memories found. Try the CSV template or paste a note.",
      );
      return;
    }
    setResult(r);
    setSelected(new Set(r.memories.map((m) => m.id)));
    setPage(0);
  }
  async function files(list: FileList | File[]) {
    setError("");
    setBusy(true);
    try {
      const combined: ImportResult = { memories: [], warnings: [] };
      let total = 0;
      for (const file of Array.from(list).slice(0, 10)) {
        total += file.size;
        if (total > 20 * 1024 * 1024)
          throw new Error("Import up to 20 MB at a time.");
        const r = await parseFile(file);
        combined.memories.push(...r.memories);
        combined.warnings.push(...r.warnings);
      }
      preview({
        memories: combined.memories.slice(0, 1000),
        warnings: [
          ...new Set([
            ...combined.warnings,
            ...(combined.memories.length > 1000
              ? ["Preview is limited to 1,000 records."]
              : []),
            ...(list.length > 10 ? ["Only the first 10 files were read."] : []),
          ]),
        ],
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read this file.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }
  return (
    <Modal
      title={result ? "Review your memories" : "Bring your world together"}
      onClose={busy ? () => {} : onClose}
      wide
    >
      <p className="modal-intro">
        {result
          ? "Choose what to keep. You can edit any memory after importing."
          : "A reservation, an old travel plan, a place worth remembering. Start with a little."}
      </p>
      {!result ? (
        <>
          <div className="segment">
            <button
              className={tab === "files" ? "active" : ""}
              onClick={() => setTab("files")}
            >
              <FileUp size={16} />
              Import files
            </button>
            <button
              className={tab === "paste" ? "active" : ""}
              onClick={() => setTab("paste")}
            >
              <ClipboardPaste size={16} />
              Paste a note
            </button>
          </div>
          {tab === "files" ? (
            <>
              <input
                ref={input}
                type="file"
                multiple
                accept=".json,.geojson,.csv,.eml,.mbox,.txt,.md"
                className="sr-only"
                aria-label="Choose files to import"
                onChange={(e) => {
                  if (e.target.files) void files(e.target.files);
                }}
              />
              <button
                className="dropzone"
                disabled={busy}
                onClick={() => input.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (!busy) void files(e.dataTransfer.files);
                }}
              >
                {busy ? (
                  <LoaderCircle className="spin" size={30} />
                ) : (
                  <FileUp size={30} strokeWidth={1.4} />
                )}
                <strong>
                  {busy
                    ? "Reading your files locally…"
                    : "Drop your files here, or browse"}
                </strong>
                <span>CSV, JSON, GeoJSON, EML, MBOX, TXT, MD</span>
                <small>Up to 10 MB per file · Nothing is uploaded</small>
              </button>
              <div className="import-guides">
                <div>
                  <MapPin size={20} />
                  <strong>Google Maps</strong>
                  <p>
                    Takeout saved-place CSV/GeoJSON, or supported Timeline JSON
                    exports.
                  </p>
                </div>
                <div>
                  <Mail size={20} />
                  <strong>Gmail</strong>
                  <p>
                    Download a message as EML, or a small MBOX export.
                    Attachments are skipped.
                  </p>
                </div>
                <div>
                  <FileText size={20} />
                  <strong>Google Drive & notes</strong>
                  <p>
                    Download a Doc as plain text, or use Markdown and CSV files.
                  </p>
                </div>
              </div>
              <button
                className="text-btn"
                onClick={() =>
                  downloadFile(
                    "inner-atlas-template.csv",
                    'title,city,date,notes,tags,feeling,status,kind,latitude,longitude\nMy favorite cafe,San Francisco,2026-11-20,"Quiet seats, excellent coffee","coffee;quiet",loved,visited,place,37.76,-122.42\n',
                    "text/csv",
                  )
                }
              >
                <Download size={15} />
                Download example CSV
              </button>
              <details className="help-details">
                <summary>How do I export from Google?</summary>
                <p>
                  <strong>Gmail:</strong> Open a message on desktop, choose the
                  three-dot menu beside Reply, then Download message.
                </p>
                <p>
                  <strong>Drive:</strong> Open a Google Doc, choose File →
                  Download → Plain Text (.txt).
                </p>
                <p>
                  <strong>Maps:</strong> Use Google Takeout for Saved places.
                  For Timeline, export from the Maps app on your phone. Formats
                  vary; review imported entries carefully.
                </p>
                <p>
                  This release does not sign in to or continuously sync your
                  Google account. ZIP, PDF, and DOCX are not supported.
                </p>
              </details>
            </>
          ) : (
            <>
              <label className="field">
                <span>Your note or email text</span>
                <textarea
                  rows={8}
                  maxLength={50000}
                  placeholder={
                    "A weekend in Portland\n\nThat little bakery on the corner had the best cardamom buns. I want to go back."
                  }
                  value={paste}
                  onChange={(e) => setPaste(e.target.value)}
                />
              </label>
              <p className="fine-print">
                The first line becomes the title. Text is saved as a note; no
                visits or preferences are assumed.
              </p>
              <button
                className="btn primary"
                onClick={() => {
                  try {
                    setError("");
                    preview(parseText(paste));
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                Preview note
              </button>
            </>
          )}
        </>
      ) : (
        <>
          <div className="preview-toolbar">
            <span>
              {selected.size} of {result.memories.length} selected
            </span>
            <button
              className="text-btn"
              onClick={() =>
                setSelected(
                  selected.size === result.memories.length
                    ? new Set()
                    : new Set(result.memories.map((m) => m.id)),
                )
              }
            >
              {selected.size === result.memories.length
                ? "Deselect all"
                : "Select all"}
            </button>
          </div>
          <div className="import-preview">
            {result.memories.slice(page * 30, (page + 1) * 30).map((m) => (
              <label className="preview-row" key={m.id}>
                <input
                  type="checkbox"
                  checked={selected.has(m.id)}
                  onChange={() =>
                    setSelected((prev) => {
                      const next = new Set(prev);
                      next.has(m.id) ? next.delete(m.id) : next.add(m.id);
                      return next;
                    })
                  }
                />
                <span>
                  <strong>{m.title}</strong>
                  <small>
                    {m.city ||
                      (m.kind === "note"
                        ? "Note"
                        : "Location not specified")}{" "}
                    · {m.status} · {m.feeling}
                  </small>
                  <p>{m.notes.slice(0, 160)}</p>
                </span>
              </label>
            ))}
          </div>
          {result.memories.length > 30 && (
            <div className="pagination">
              <button
                className="btn secondary"
                disabled={!page}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <span>
                {page + 1} / {Math.ceil(result.memories.length / 30)}
              </span>
              <button
                className="btn secondary"
                disabled={(page + 1) * 30 >= result.memories.length}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          )}
          {result.warnings.map((w) => (
            <p key={w} className="notice">
              <AlertCircle size={16} />
              {w}
            </p>
          ))}
          {isDemo && (
            <p className="notice">
              These records will start your personal atlas. The fictional demo
              will be replaced.
            </p>
          )}
          <div className="modal-actions">
            <button
              className="btn secondary"
              disabled={busy}
              onClick={() => {
                setResult(null);
                setError("");
              }}
            >
              Back
            </button>
            <button
              className="btn primary"
              disabled={!selected.size || busy}
              onClick={async () => {
                setBusy(true);
                try {
                  if (
                    await onImport(
                      result.memories.filter((m) => selected.has(m.id)),
                    )
                  )
                    onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Check size={16} />
              {busy
                ? "Saving…"
                : `Import ${selected.size} ${selected.size === 1 ? "memory" : "memories"}`}
            </button>
          </div>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          <AlertCircle size={16} />
          {error}
        </p>
      )}
      <p className="privacy-note">
        <ShieldCheck size={15} />
        Processed and saved in this browser. You control what stays.
      </p>
    </Modal>
  );
}
