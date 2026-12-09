import { useState } from "react";
import { Check, Trash2, ChevronDown } from "lucide-react";
import type { Memory } from "./types";
import { Modal, MapsLink } from "./ui";
import { normalizeMemory } from "./lib";
export function MemoryEditor({
  memory,
  onSave,
  onDelete,
  onClose,
}: {
  memory?: Memory;
  onSave: (m: Memory) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const [kind, setKind] = useState(memory?.kind || "place"),
    [title, setTitle] = useState(memory?.title || ""),
    [city, setCity] = useState(memory?.city || ""),
    [date, setDate] = useState(memory?.date || ""),
    [notes, setNotes] = useState(memory?.notes || ""),
    [tags, setTags] = useState(memory?.tags.join(", ") || ""),
    [feeling, setFeeling] = useState(memory?.feeling || "unrated"),
    [status, setStatus] = useState(memory?.status || "visited"),
    [lat, setLat] = useState(memory?.latitude?.toString() || ""),
    [lng, setLng] = useState(memory?.longitude?.toString() || ""),
    [url, setUrl] = useState(memory?.mapsUrl || ""),
    [deleting, setDeleting] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <Modal
      title={memory ? "A memory, in your words" : "Keep a little moment"}
      onClose={busy ? () => {} : onClose}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!title.trim()) {
            setError("Give this memory a title.");
            return;
          }
          if (
            (lat || lng) &&
            (!lat ||
              !lng ||
              !Number.isFinite(Number(lat)) ||
              !Number.isFinite(Number(lng)) ||
              Math.abs(Number(lat)) > 90 ||
              Math.abs(Number(lng)) > 180)
          ) {
            setError(
              "Enter a valid latitude and longitude, or leave both blank.",
            );
            return;
          }
          const m = normalizeMemory({
            title,
            kind,
            city,
            date,
            notes,
            tags,
            feeling,
            status: kind === "note" ? "note" : status,
            latitude: lat,
            longitude: lng,
            mapsUrl: url,
            source: memory?.source || "Personal note",
            sourceText: memory?.sourceText || notes,
          })!;
          setBusy(true);
          try {
            if (
              await onSave({
                ...m,
                id: memory?.id || m.id,
                createdAt: memory?.createdAt || m.createdAt,
                provenance: memory?.provenance,
                context: memory?.context
                  ? {
                      ...memory.context,
                      updatedAt: new Date().toISOString(),
                      reviewedAt: undefined,
                    }
                  : undefined,
              })
            )
              onClose();
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="segment">
          <button
            type="button"
            className={kind === "place" ? "active" : ""}
            onClick={() => {
              setKind("place");
              if (status === "note") setStatus("visited");
            }}
          >
            A place
          </button>
          <button
            type="button"
            className={kind === "note" ? "active" : ""}
            onClick={() => setKind("note")}
          >
            A note
          </button>
        </div>
        <label className="field">
          <span>
            {kind === "place" ? "Place name" : "Title"}{" "}
            <span className="required">*</span>
          </span>
          <input
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              kind === "place"
                ? "That cafe you keep thinking about"
                : "Something worth remembering"
            }
          />
        </label>
        <div className="form-grid">
          <label className="field">
            <span>City or area</span>
            <input
              value={city}
              maxLength={300}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. San Francisco"
            />
          </label>
          <label className="field">
            <span>
              Date <small>(optional)</small>
            </span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        </div>
        <label className="field">
          <span>What do you want to remember?</span>
          <textarea
            value={notes}
            maxLength={10000}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            placeholder="The window seat, who you were with, what you would order again…"
          />
        </label>
        <div className="form-grid">
          {kind === "place" && (
            <label className="field">
              <span>Have you been?</span>
              <div className="select-wrap">
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as Memory["status"])
                  }
                >
                  <option value="visited">Visited</option>
                  <option value="saved">Want to go</option>
                  <option value="reservation">Reservation only</option>
                </select>
                <ChevronDown size={16} />
              </div>
            </label>
          )}
          <label className="field">
            <span>How did it feel?</span>
            <div className="select-wrap">
              <select
                value={feeling}
                onChange={(e) =>
                  setFeeling(e.target.value as Memory["feeling"])
                }
              >
                <option value="unrated">Not rated yet</option>
                <option value="loved">Loved it</option>
                <option value="liked">Liked it</option>
                <option value="neutral">Neutral</option>
                <option value="avoid">Not for me</option>
              </select>
              <ChevronDown size={16} />
            </div>
          </label>
        </div>
        <label className="field">
          <span>
            Tags <small>(separate with commas)</small>
          </span>
          <input
            value={tags}
            maxLength={1000}
            onChange={(e) => setTags(e.target.value)}
            placeholder="quiet, coffee, friends"
          />
        </label>
        {kind === "place" && (
          <details className="help-details">
            <summary>
              Map details <small>(optional)</small>
            </summary>
            <label className="field">
              <span>Google Maps link</span>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.google.com/maps/…"
              />
            </label>
            <div className="form-grid">
              <label className="field">
                <span>Latitude</span>
                <input
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Longitude</span>
                <input
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                />
              </label>
            </div>
            <p className="fine-print">
              Coordinates place this memory on your map. Google Maps search
              works without them.
            </p>
          </details>
        )}
        {memory && (
          <details className="help-details source-details">
            <summary>Original source · {memory.source}</summary>
            <p className="source-text">
              {memory.sourceText || "No original excerpt."}
            </p>
            <small>
              Original source text is preserved when you edit your notes.
            </small>
          </details>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <div className="modal-actions">
          {memory && (
            <button
              type="button"
              className="icon-btn danger"
              aria-label="Delete memory"
              onClick={() => setDeleting(true)}
            >
              <Trash2 size={18} />
            </button>
          )}
          {memory?.kind === "place" && <MapsLink memory={memory} />}
          <button className="btn primary" disabled={busy}>
            <Check size={16} />
            {busy ? "Saving…" : "Save memory"}
          </button>
        </div>
        {deleting && (
          <div className="delete-confirm">
            <p>Delete this memory? This cannot be undone.</p>
            <button
              type="button"
              className="btn secondary"
              onClick={() => setDeleting(false)}
            >
              Keep it
            </button>
            <button
              type="button"
              className="btn danger-solid"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  if (await onDelete(memory!.id)) onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              Delete memory
            </button>
          </div>
        )}
      </form>
    </Modal>
  );
}
