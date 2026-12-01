import { useState } from "react";
import { Heart, Check, Compass, Sparkles, X } from "lucide-react";
import type { Memory, Preferences } from "./types";
import { preferenceInsights } from "./assistant";
import { Evidence } from "./ui";
export function Profile({
  memories,
  preferences,
  onSave,
  onOpen,
}: {
  memories: Memory[];
  preferences: Preferences;
  onSave: (p: Preferences) => Promise<boolean>;
  onOpen: (m: Memory) => void;
}) {
  const [likes, setLikes] = useState(preferences.likes.join(", ")),
    [avoids, setAvoids] = useState(preferences.avoids.join(", ")),
    [goal, setGoal] = useState(preferences.goal),
    [saved, setSaved] = useState(false),
    [busy, setBusy] = useState(false),
    [showEvidence, setShowEvidence] = useState("");
  const insights = preferenceInsights(memories);
  const list = (s: string) =>
    [
      ...new Set(
        s
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
      ),
    ].slice(0, 20);
  return (
    <>
      <div className="section-heading">
        <div>
          <h2>Getting to know you.</h2>
          <p>
            Your past is a starting point. You get to decide what fits today.
          </p>
        </div>
        <Heart size={25} strokeWidth={1.4} />
      </div>
      <div className="profile-grid">
        <form
          className="panel profile-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              if (
                await onSave({
                  likes: list(likes),
                  avoids: list(avoids),
                  goal: goal.trim(),
                })
              )
                setSaved(true);
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="panel-heading">
            <Check size={19} />
            <h3>In your own words</h3>
            <span className="tag">Confirmed by you</span>
          </div>
          <label className="field">
            <span>More of this</span>
            <input
              maxLength={1000}
              value={likes}
              onChange={(e) => {
                setLikes(e.target.value);
                setSaved(false);
              }}
              placeholder="Quiet spaces, vegetarian food, long walks"
            />
            <small>Separate preferences with commas.</small>
          </label>
          <label className="field">
            <span>Less of this</span>
            <input
              maxLength={1000}
              value={avoids}
              onChange={(e) => {
                setAvoids(e.target.value);
                setSaved(false);
              }}
              placeholder="Loud music, crowded spots"
            />
          </label>
          <label className="field">
            <span>
              <Compass size={16} />
              Your intention right now
            </span>
            <textarea
              maxLength={1000}
              rows={4}
              value={goal}
              onChange={(e) => {
                setGoal(e.target.value);
                setSaved(false);
              }}
              placeholder="What would you like more of in your life?"
            />
          </label>
          <button className="btn primary" disabled={busy}>
            <Check size={16} />
            {busy
              ? "Saving…"
              : saved
                ? "Preferences saved"
                : "Save preferences"}
          </button>
        </form>
        <div className="panel patterns">
          <div className="panel-heading">
            <Sparkles size={19} />
            <h3>A few emerging patterns</h3>
          </div>
          <p className="muted">
            These tags appear in at least two memories you rated positively.
            They are clues, not conclusions.
          </p>
          {insights.length ? (
            insights.map((p) => (
              <div className="pattern" key={p.tag}>
                <div>
                  <strong>{p.tag}</strong>
                  <span>{p.evidence.length} positive memories</span>
                  <button
                    className="text-btn"
                    onClick={() =>
                      setShowEvidence(showEvidence === p.tag ? "" : p.tag)
                    }
                  >
                    {showEvidence === p.tag ? <X size={15} /> : "See why"}
                  </button>
                </div>
                {showEvidence === p.tag &&
                  p.evidence.map((m) => (
                    <Evidence key={m.id} memory={m} onOpen={onOpen} />
                  ))}
                <button
                  className="confirm-pattern"
                  disabled={list(likes).some((x) => x.toLowerCase() === p.tag)}
                  onClick={() => {
                    setLikes([...new Set([...list(likes), p.tag])].join(", "));
                    setSaved(false);
                  }}
                >
                  <Check size={13} />
                  {list(likes).some((x) => x.toLowerCase() === p.tag)
                    ? "Added to your form"
                    : "Add to preferences"}
                </button>
              </div>
            ))
          ) : (
            <div className="empty">
              <Sparkles size={26} />
              <p>
                Rate a few memories and give them tags. Shared patterns will
                appear here.
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
