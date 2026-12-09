import { useEffect, useRef, useState } from "react";
import {
  Search,
  MapPin,
  Coffee,
  Utensils,
  ShoppingBag,
  Palette,
  Trees,
  Heart,
  Check,
  Plus,
  X,
  ShieldCheck,
  Sparkles,
  Clock3,
  ExternalLink,
  Copy,
  Bookmark,
  Navigation,
  LoaderCircle,
  SlidersHorizontal,
  Link as LinkIcon,
} from "lucide-react";
import type { Memory, Preferences } from "./types";
import { mapsSearch } from "./lib";
import { Modal } from "./ui";
import {
  ACTIVITIES,
  TRAITS,
  AIMS,
  DEFAULT_INTENT,
  rankPlaces,
  rememberedPlaces,
  placeToMemory,
  routeUrl,
  searchLinks,
  researchBrief,
  sharedFinding,
  type Activity,
  type Destination,
  type Place,
  type Fit,
  type OutingIntent,
} from "./discovery";
import { searchDestinations, discoverPlaces, parsePlaces } from "./places";

const ICONS = {
  coffee: Coffee,
  food: Utensils,
  shopping: ShoppingBag,
  culture: Palette,
  outdoors: Trees,
};
const EXAMPLE: Destination = {
  id: "valley-fair",
  name: "Westfield Valley Fair",
  address: "Santa Clara, California, United States",
  latitude: 37.3253267,
  longitude: -121.9448415,
  kind: "mall",
};
const split = (v: string) =>
  [
    ...new Set(
      v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ].slice(0, 20);
const errorMessage = (e: unknown) =>
  e instanceof Error && e.name === "AbortError"
    ? "The free service took too long. Try again, or use the research links below."
    : e instanceof Error
      ? e.message
      : "This search could not finish. Please try again.";

export function Discovery({
  memories,
  preferences,
  isDemo,
  onPreferences,
  onSaveMemory,
  onOpenMemory,
  onProfile,
}: {
  memories: Memory[];
  preferences: Preferences;
  isDemo: boolean;
  onPreferences: (p: Preferences) => Promise<boolean>;
  onSaveMemory: (m: Memory, p: Preferences) => Promise<boolean>;
  onOpenMemory: (m: Memory) => void;
  onProfile: () => void;
}) {
  const [query, setQuery] = useState(""),
    [destinations, setDestinations] = useState<Destination[]>([]),
    [destination, setDestination] = useState<Destination | null>(null);
  const [intent, setIntent] = useState<OutingIntent>(DEFAULT_INTENT),
    [likes, setLikes] = useState(isDemo ? [] : preferences.likes),
    [avoids, setAvoids] = useState(isDemo ? "" : preferences.avoids.join(", "));
  const [places, setPlaces] = useState<Place[]>([]),
    [shortlist, setShortlist] = useState<Place[]>([]),
    [hidden, setHidden] = useState<string[]>([]),
    [saved, setSaved] = useState<string[]>([]);
  const [busy, setBusy] = useState<"destination" | "places" | "">(""),
    [error, setError] = useState(""),
    [status, setStatus] = useState(""),
    [hasSearched, setHasSearched] = useState(false),
    [limit, setLimit] = useState(3),
    [onlyShared, setOnlyShared] = useState(false);
  const [modal, setModal] = useState<"research" | "finding" | "scoring" | null>(
      null,
    ),
    [notice, setNotice] = useState(""),
    [persisting, setPersisting] = useState(false),
    [brief, setBrief] = useState("");
  const abort = useRef<AbortController | null>(null),
    noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const prefs: Preferences = {
    likes: split(likes.join(",")),
    avoids: split(avoids),
    goal: isDemo ? "" : preferences.goal,
  };
  const actualMemories = isDemo ? [] : memories;
  const local = destination
    ? rememberedPlaces(actualMemories, destination, intent.radius)
    : [];
  const all = [
    ...places,
    ...local.filter(
      (m) => !places.some((p) => p.name.toLowerCase() === m.name.toLowerCase()),
    ),
  ];
  const ranked = destination
    ? rankPlaces(
        all.filter((p) => !hidden.includes(p.id)),
        destination,
        intent,
        prefs,
        actualMemories,
      )
    : [];
  const displayed = onlyShared
    ? ranked.filter((r) => r.place.source === "Shared finding")
    : ranked;
  const links = destination ? searchLinks(destination, intent, prefs) : null;
  useEffect(
    () => () => {
      abort.current?.abort();
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    },
    [],
  );
  function message(text: string) {
    setNotice(text);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(""), 6500);
  }
  function choose(d: Destination) {
    abort.current?.abort();
    setBusy("");
    setDestination(d);
    setQuery(d.name);
    setDestinations([]);
    setPlaces([]);
    setShortlist([]);
    setHidden([]);
    setOnlyShared(false);
    setHasSearched(false);
    setStatus("");
    setError("");
  }
  async function findDestination(e: React.FormEvent) {
    e.preventDefault();
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setBusy("destination");
    setError("");
    setDestinations([]);
    try {
      const options = await searchDestinations(query, controller.signal);
      if (controller.signal.aborted) return;
      setDestinations(options);
      if (!options.length)
        setError(
          "No matching destination. Try the mall name and city, or a nearby neighborhood.",
        );
    } catch (e) {
      if (!controller.signal.aborted) setError(errorMessage(e));
    } finally {
      if (abort.current === controller) setBusy("");
    }
  }
  async function discover(d = destination) {
    if (!d) return;
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setBusy("places");
    setError("");
    setHasSearched(true);
    setLimit(3);
    setOnlyShared(false);
    const start = performance.now();
    try {
      const r = await discoverPlaces(d, intent.radius, controller.signal);
      if (controller.signal.aborted) return;
      setPlaces((previous) => [
        ...r.places,
        ...previous.filter((p) => p.source === "Shared finding"),
      ]);
      setHidden([]);
      setStatus(
        `${r.places.length} mapped places · ${r.cached ? "cached this session" : `retrieved in ${Math.max(1, Math.round((performance.now() - start) / 1000))}s`} · retrieved ${new Date(r.fetchedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}${r.dataAsOf ? ` · map data as of ${r.dataAsOf.slice(0, 10)}` : ""}`,
      );
      if (!r.places.length)
        setError(
          "This area has little mapped coverage. Your memories and shared findings can still help. Try a wider radius or open the research links.",
        );
      requestAnimationFrame(() =>
        resultsRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        }),
      );
    } catch (e) {
      if (!controller.signal.aborted) setError(errorMessage(e));
    } finally {
      if (abort.current === controller) setBusy("");
    }
  }
  async function example() {
    choose(EXAMPLE);
    setHasSearched(true);
    const controller = new AbortController();
    abort.current = controller;
    try {
      const r = await fetch(new URL("example-places.json", document.baseURI), {
        signal: controller.signal,
      });
      if (!r.ok)
        throw new Error(
          "Example could not load. Use Find my kind of place for live discovery.",
        );
      const raw = await r.json();
      if (controller.signal.aborted) return;
      setPlaces(parsePlaces(raw, raw.digital_u_retrieved_at));
      setStatus(
        `Example snapshot · map data as of ${raw.osm3s?.timestamp_osm_base?.slice(0, 10)} · refresh with Find my kind of place`,
      );
    } catch (e) {
      if (!controller.signal.aborted) setError(errorMessage(e));
    }
  }
  function togglePlan(p: Place) {
    if (shortlist.some((s) => s.id === p.id)) {
      setShortlist(shortlist.filter((s) => s.id !== p.id));
      return;
    }
    if (shortlist.length === 3) {
      message("Your plan has three stops. Remove one before adding another.");
      return;
    }
    setShortlist([...shortlist, p]);
    message(`${p.name} added to this outing.`);
  }
  async function savePlace(p: Place, visited = false) {
    if (!destination) return;
    setPersisting(true);
    const m = placeToMemory(p, destination);
    if (visited) {
      m.status = "visited";
      m.feeling = "loved";
      m.date = "";
    }
    try {
      if (await onSaveMemory(m, prefs)) {
        setSaved([...saved, p.id]);
        message(
          visited
            ? "Visit remembered. Similar activities will count toward future matches."
            : "Saved to My memories. Rate it after your visit to teach Digital U.",
        );
      }
    } finally {
      setPersisting(false);
    }
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      message("Copied. Share only with a service you choose.");
    } catch {
      message(
        "Clipboard access is unavailable. Select and copy the text in the brief.",
      );
    }
  }
  const canRoute =
    shortlist.length > 0 && shortlist.every((p) => p.locationKnown !== false);
  return (
    <div className="discovery">
      <div className="discovery-promise">
        <span>
          <Clock3 size={16} /> A good choice, with less searching
        </span>
        <span>
          <ShieldCheck size={16} /> Your preferences stay on this device
        </span>
      </div>
      <div className="discovery-setup">
        <section className="outing-composer" aria-label="Plan an outing">
          <div className="composer-title">
            <span className="discovery-icon">
              <Navigation size={22} />
            </span>
            <div>
              <h2>Where are you heading?</h2>
              <p>A mall, a neighborhood, a little time to yourself.</p>
            </div>
          </div>
          <form className="destination-form" onSubmit={findDestination}>
            <label className="sr-only" htmlFor="destination-search">
              Mall, neighborhood, or city
            </label>
            <div className="destination-input">
              <MapPin size={19} />
              <input
                id="destination-search"
                placeholder="Try a mall or neighborhood + city"
                maxLength={150}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setDestinations([]);
                }}
                autoComplete="off"
                required
                minLength={3}
              />
            </div>
            <button className="btn secondary" disabled={!!busy} type="submit">
              {busy === "destination" ? (
                <LoaderCircle size={17} className="spin" />
              ) : (
                <Search size={17} />
              )}
              Find area
            </button>
          </form>
          {destinations.length > 0 && (
            <div
              className="destination-results"
              aria-label="Matching destinations"
            >
              {destinations.map((d, i) => (
                <button key={`${d.id}-${i}`} onClick={() => choose(d)}>
                  <MapPin size={18} />
                  <span>
                    <strong>{d.name}</strong>
                    <small>{d.address || d.kind}</small>
                  </span>
                  <span className="choose-label">Choose</span>
                </button>
              ))}
            </div>
          )}
          {destination ? (
            <div className="chosen-destination">
              <MapPin size={17} />
              <span>
                <strong>{destination.name}</strong>
                <small>{destination.address}</small>
              </span>
              <Check size={17} />
            </div>
          ) : (
            <button className="example-link" onClick={example}>
              Try Valley Fair, California <span>shopping, food & coffee</span>
            </button>
          )}
          <label className="field day-aim">
            <span>What would make today better?</span>
            <select
              value={intent.aim}
              onChange={(e) =>
                setIntent({
                  ...intent,
                  aim: e.target.value as OutingIntent["aim"],
                })
              }
            >
              {AIMS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="outing-fieldset">
            <legend>What sounds good?</legend>
            <div className="activity-options">
              {ACTIVITIES.map((a) => {
                const Icon = ICONS[a.id];
                return (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={intent.activities.includes(a.id)}
                    className={
                      intent.activities.includes(a.id) ? "selected" : ""
                    }
                    onClick={() =>
                      setIntent({
                        ...intent,
                        activities: intent.activities.includes(a.id)
                          ? intent.activities.filter((x) => x !== a.id)
                          : [...intent.activities, a.id],
                      })
                    }
                  >
                    <Icon size={17} />
                    {a.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div className="outing-controls">
            <label className="field">
              <span>Time to explore</span>
              <select
                value={intent.minutes}
                onChange={(e) =>
                  setIntent({ ...intent, minutes: Number(e.target.value) })
                }
              >
                <option value={45}>45 minutes</option>
                <option value={90}>90 minutes</option>
                <option value={120}>2 hours</option>
                <option value={240}>Half a day</option>
              </select>
            </label>
            <label className="field">
              <span>Search radius</span>
              <select
                value={intent.radius}
                disabled={!!busy}
                onChange={(e) => {
                  setIntent({ ...intent, radius: Number(e.target.value) });
                  if (hasSearched)
                    setStatus(
                      "Radius changed — find places again to refresh the area.",
                    );
                }}
              >
                <option value={600}>600 m · stay close</option>
                <option value={1200}>1.2 km · a little walk</option>
                <option value={2500}>2.5 km · explore more</option>
              </select>
            </label>
            <label className="field">
              <span>Budget</span>
              <select
                value={intent.budget}
                onChange={(e) =>
                  setIntent({
                    ...intent,
                    budget: e.target.value as OutingIntent["budget"],
                  })
                }
              >
                <option value="any">No preference</option>
                <option value="low">Keep it affordable</option>
                <option value="mid">A little treat</option>
                <option value="flexible">Flexible</option>
              </select>
            </label>
          </div>
          <button
            className="btn primary find-places"
            disabled={!destination || !intent.activities.length || !!busy}
            onClick={() => discover()}
          >
            {busy === "places" ? (
              <LoaderCircle className="spin" size={18} />
            ) : (
              <Sparkles size={18} />
            )}{" "}
            {busy === "places"
              ? "Finding your kind of place…"
              : "Find my kind of place"}
          </button>
          <p className="discovery-small">
            Search sends the destination and area to public map services.
            Preferences and memories are matched here in your browser. Coverage
            varies.
          </p>
          {busy === "places" && (
            <button
              className="text-btn"
              onClick={() => {
                abort.current?.abort();
                setBusy("");
                setError(
                  "Search stopped. You can try again or use the research links.",
                );
              }}
            >
              Stop search
            </button>
          )}
        </section>
        <aside className="digital-profile">
          <div className="profile-orbit" aria-hidden="true">
            <span>U</span>
            <Coffee className="orbit-coffee" size={19} />
            <Heart className="orbit-heart" size={17} />
            <Trees className="orbit-tree" size={18} />
          </div>
          <span className="eyebrow">YOUR DIGITAL U</span>
          <h2>Bring yourself along.</h2>
          <p>The more you tell it, the more your choices feel like you.</p>
          <div className="trait-options" aria-label="Preferences for matching">
            {TRAITS.map((t) => (
              <button
                key={t}
                aria-pressed={likes.includes(t)}
                className={likes.includes(t) ? "selected" : ""}
                onClick={() =>
                  setLikes(
                    likes.includes(t)
                      ? likes.filter((x) => x !== t)
                      : [...likes, t],
                  )
                }
              >
                {likes.includes(t) ? <Check size={13} /> : <Plus size={13} />}{" "}
                {t}
              </button>
            ))}
          </div>
          <details className="custom-preferences">
            <summary>Fine-tune my preferences</summary>
            <label className="field">
              <span>I like</span>
              <input
                value={likes.join(", ")}
                onChange={(e) =>
                  setLikes(e.target.value.split(",").map((s) => s.trimStart()))
                }
                onBlur={() => setLikes(split(likes.join(",")))}
                maxLength={1000}
                placeholder="Coffee, books, vegetarian food"
              />
              <small>
                Separate with commas. Matching recognizes common activity, diet,
                and access terms.
              </small>
            </label>
            <label className="field">
              <span>I prefer to avoid</span>
              <input
                maxLength={1000}
                value={avoids}
                onChange={(e) => setAvoids(e.target.value)}
                placeholder="Loud music, crowds"
              />
            </label>
          </details>
          <button
            className="btn secondary remember-prefs"
            disabled={persisting}
            onClick={async () => {
              setPersisting(true);
              try {
                if (
                  await onPreferences({
                    ...prefs,
                    likes: split(likes.join(",")),
                  })
                )
                  message("Your preferences are saved for next time.");
              } finally {
                setPersisting(false);
              }
            }}
          >
            <Bookmark size={16} />
            Remember my preferences
          </button>
          <div className="profile-memory-line">
            <Heart size={15} />
            <span>
              {
                actualMemories.filter(
                  (m) =>
                    m.status === "visited" &&
                    ["loved", "liked"].includes(m.feeling),
                ).length
              }{" "}
              positive visits inform your matches
            </span>
          </div>
          <button className="text-btn" onClick={onProfile}>
            See my memories & patterns
          </button>
        </aside>
      </div>
      {error && (
        <div className="discovery-error" role="alert">
          <strong>A small detour.</strong>
          <span>{error}</span>
        </div>
      )}
      {destination && (
        <>
          <div className="discovery-results-heading" ref={resultsRef}>
            <div>
              <span className="eyebrow">LESS SCROLLING. MORE LIVING.</span>
              <h2>
                {ranked.length
                  ? "A few places that fit."
                  : "Your next good choice starts here."}
              </h2>
              <p>
                {status ||
                  `${destination.name} · choose your interests, then find places.`}
              </p>
            </div>
            <button className="text-btn" onClick={() => setModal("scoring")}>
              <SlidersHorizontal size={16} />
              How matching works
            </button>
          </div>
          {places.some((p) => p.source === "Shared finding") && (
            <div className="finding-filters" aria-label="Result source">
              <button
                className={!onlyShared ? "selected" : ""}
                aria-pressed={!onlyShared}
                onClick={() => setOnlyShared(false)}
              >
                All matches ({ranked.length})
              </button>
              <button
                className={onlyShared ? "selected" : ""}
                aria-pressed={onlyShared}
                onClick={() => setOnlyShared(true)}
              >
                Shared findings (
                {
                  ranked.filter((r) => r.place.source === "Shared finding")
                    .length
                }
                )
              </button>
            </div>
          )}
          {ranked.length > 0 && (
            <>
              <div className="fit-card-grid">
                {displayed.slice(0, limit).map((fit, i) => (
                  <PlaceCard
                    key={fit.place.id}
                    fit={fit}
                    top={i === 0}
                    planned={shortlist.some((p) => p.id === fit.place.id)}
                    saved={
                      saved.includes(fit.place.id) ||
                      actualMemories.some(
                        (m) =>
                          m.title.toLowerCase() ===
                          fit.place.name.toLowerCase(),
                      )
                    }
                    saving={persisting}
                    onPlan={() => togglePlan(fit.place)}
                    onSave={() => savePlace(fit.place)}
                    onLove={() => savePlace(fit.place, true)}
                    onDismiss={() => {
                      setHidden([...hidden, fit.place.id]);
                      setShortlist(
                        shortlist.filter((p) => p.id !== fit.place.id),
                      );
                      message(
                        "Hidden for this outing. You can change lasting preferences in My Digital U.",
                      );
                    }}
                    onOpenMemory={onOpenMemory}
                  />
                ))}
              </div>
              {displayed.length > limit && (
                <button
                  className="btn secondary more-places"
                  onClick={() => setLimit(limit + 3)}
                >
                  See {Math.min(3, displayed.length - limit)} more options
                </button>
              )}
              <p className="source-caption">
                Place data ©{" "}
                <a
                  href="https://www.openstreetmap.org/copyright"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  OpenStreetMap contributors
                </a>
                , ODbL. Distances are straight-line estimates, not walking
                routes. Mapped tags can be outdated. Check hours, access, and
                prices before going.
              </p>
            </>
          )}
          {!ranked.length && hasSearched && !busy && (
            <div className="discovery-empty">
              <MapPin size={28} />
              <h3>No matching places yet.</h3>
              <p>
                Try another activity or add a place you found on Maps or
                Xiaohongshu. It can join the same comparison.
              </p>
            </div>
          )}
          <div className="outing-bottom">
            <section className="outing-plan">
              <div className="panel-heading">
                <Navigation size={21} />
                <h2>Your little outing</h2>
                <span className="tag">{shortlist.length}/3 stops</span>
              </div>
              {shortlist.length ? (
                <>
                  <ol>
                    {shortlist.map((p, i) => (
                      <li key={p.id}>
                        <span className="stop-number">{i + 1}</span>
                        <div>
                          <strong>{p.name}</strong>
                          <small>
                            {p.categoryLabel}
                            {p.locationKnown === false
                              ? " · location unverified"
                              : ""}
                          </small>
                        </div>
                        <div className="stop-controls">
                          {i > 0 && (
                            <button
                              className="text-btn"
                              onClick={() => {
                                const next = [...shortlist];
                                [next[i - 1], next[i]] = [next[i], next[i - 1]];
                                setShortlist(next);
                              }}
                              aria-label={`Move ${p.name} earlier`}
                            >
                              Earlier
                            </button>
                          )}
                          <button
                            className="icon-btn"
                            aria-label={`Remove ${p.name} from outing`}
                            onClick={() => togglePlan(p)}
                          >
                            <X size={15} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <div className="plan-actions">
                    {canRoute ? (
                      <a
                        className="btn primary"
                        href={routeUrl(shortlist, destination)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Navigation size={16} />
                        Open walking route
                      </a>
                    ) : (
                      <span className="discovery-small">
                        Add verified coordinates to shared findings before
                        routing.
                      </span>
                    )}
                    <button
                      className="btn secondary"
                      onClick={() =>
                        copy(
                          `My Digital U outing near ${destination.name}\n${shortlist.map((p, i) => `${i + 1}. ${p.name} — ${p.categoryLabel}\n${p.sourceUrl}`).join("\n")}\n${canRoute ? routeUrl(shortlist, destination) : "Confirm locations before traveling."}`,
                        )
                      }
                    >
                      <Copy size={15} />
                      Copy plan
                    </button>
                  </div>
                  <p className="discovery-small">
                    Stops follow your order. Google Maps checks the route; this
                    is not a booking. This draft lasts while you stay on this
                    page. Save places to keep them.
                  </p>
                </>
              ) : (
                <div className="plan-empty">
                  <span className="empty-path" aria-hidden="true">
                    <MapPin />
                    <span />
                    <Coffee />
                    <span />
                    <ShoppingBag />
                  </span>
                  <p>
                    Keep up to three places.
                    <br />
                    Make room to enjoy them.
                  </p>
                </div>
              )}
            </section>
            <section className="research-card">
              <div className="panel-heading">
                <Search size={21} />
                <h2>Take your taste anywhere.</h2>
              </div>
              <p>
                Use a search shaped by you on Maps or Xiaohongshu. Bring back a
                useful finding to compare it here.
              </p>
              <div className="research-actions">
                <button
                  className="btn secondary"
                  onClick={() => {
                    setBrief(researchBrief(destination, intent, prefs));
                    setModal("research");
                  }}
                >
                  <Copy size={16} />
                  Prepare research brief
                </button>
                <button
                  className="btn secondary"
                  onClick={() => setModal("finding")}
                >
                  <Plus size={16} />
                  Add a finding
                </button>
              </div>
              <p className="discovery-small">
                Read-only research handoff. Digital U does not sign in, scrape
                private accounts, post, or purchase. You choose what to share
                and save.
              </p>
            </section>
          </div>
        </>
      )}
      {!destination && (
        <div className="discovery-how">
          <div>
            <span className="how-icon">
              <Heart size={21} />
            </span>
            <h3>It begins with you.</h3>
            <p>
              Likes, dislikes, and places you actually loved. Your small,
              evolving memory.
            </p>
          </div>
          <div>
            <span className="how-icon">
              <Search size={21} />
            </span>
            <h3>Find the fit faster.</h3>
            <p>
              A short list with reasons, source links, and honest gaps in what
              we know.
            </p>
          </div>
          <div>
            <span className="how-icon">
              <Bookmark size={21} />
            </span>
            <h3>Every outing teaches it.</h3>
            <p>
              Save a possibility. After your visit, tell it what felt right.
            </p>
          </div>
        </div>
      )}
      <div className="organic-note">
        <ShieldCheck size={15} />
        <span>
          Independent matches. No paid placements in this release. Sponsorship
          must never change your fit score.
        </span>
      </div>
      {notice && (
        <div className="discovery-notice" role="status">
          <Check size={17} />
          {notice}
        </div>
      )}
      {modal === "research" && destination && links && (
        <Modal
          title="Let your Digital U guide the search"
          onClose={() => setModal(null)}
          wide
        >
          <p className="modal-intro">
            Review what you share. The brief includes the preferences below.
            Search links use only this visible query; no saved memory text is
            included.
          </p>
          <label className="field">
            <span>Search query shared when you open a link</span>
            <input readOnly value={links.query} />
          </label>
          <div className="research-link-row">
            <a
              className="btn secondary"
              href={links.maps}
              target="_blank"
              rel="noopener noreferrer"
            >
              Google Maps <ExternalLink size={15} />
            </a>
            <a
              className="btn secondary"
              href={links.xhs}
              target="_blank"
              rel="noopener noreferrer"
            >
              Xiaohongshu <ExternalLink size={15} />
            </a>
            <a
              className="btn secondary"
              href={links.web}
              target="_blank"
              rel="noopener noreferrer"
            >
              Search public posts <ExternalLink size={15} />
            </a>
          </div>
          <p className="discovery-small">
            Xiaohongshu may ask you to sign in. These are search handoffs, not
            posts already read by Digital U.
          </p>
          <label className="field">
            <span>Editable brief for your own browser assistant</span>
            <textarea
              rows={13}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              maxLength={10000}
            />
          </label>
          <button className="btn primary" onClick={() => copy(brief)}>
            <Copy size={16} />
            Copy research brief
          </button>
          <p className="discovery-small">
            The brief permits reading and comparing. External account changes,
            messages, bookings, and purchases require separate approval.
          </p>
        </Modal>
      )}
      {modal === "finding" && destination && (
        <FindingForm
          destination={destination}
          onClose={() => setModal(null)}
          onAdd={(p) => {
            setPlaces([...places, p]);
            if (!intent.activities.includes(p.category))
              setIntent({
                ...intent,
                activities: [...intent.activities, p.category],
              });
            setHasSearched(true);
            setOnlyShared(true);
            setModal(null);
            requestAnimationFrame(() =>
              resultsRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              }),
            );
            message(
              "Finding added to the comparison. Its description is marked unverified.",
            );
          }}
        />
      )}
      {modal === "scoring" && (
        <Modal
          title="A fit score you can inspect"
          onClose={() => setModal(null)}
        >
          <div className="scoring-explainer">
            <p>
              Scores are transparent matching signals out of 99, not a
              prediction of happiness or a verified business rating.
            </p>
            <ul>
              <li>
                Chosen activity is the starting point. Closer places receive a
                small boost.
              </li>
              <li>
                Explicit preferences and similar activities in positively rated
                visits add evidence. A saved place alone is not a positive
                visit. Your selected aim gives a small boost to relevant
                categories or proximity; it never guarantees how you will feel.
              </li>
              <li>
                Source tags can support diet and access needs. Missing
                information stays unknown. Budget and quietness never get
                invented.
              </li>
              <li>
                Known conflicts and time constraints lower the score. Distances
                are straight-line estimates; verify actual routes.
              </li>
              <li>
                Matching understands a limited set of common interests. Custom
                preferences remain in your research brief even when they do not
                change the score.
              </li>
              <li>
                There are no ads here. Future sponsors must be labeled
                separately and cannot buy a better fit score.
              </li>
            </ul>
            <p>
              The ordering is computed locally. The optional AI in Ask my
              memories improves recall by meaning; it does not generate these
              place facts.
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}

function PlaceCard({
  fit,
  top,
  planned,
  saved,
  saving,
  onPlan,
  onSave,
  onLove,
  onDismiss,
  onOpenMemory,
}: {
  fit: Fit;
  top: boolean;
  planned: boolean;
  saved: boolean;
  saving: boolean;
  onPlan: () => void;
  onSave: () => void;
  onLove: () => void;
  onDismiss: () => void;
  onOpenMemory: (m: Memory) => void;
}) {
  const { place: p } = fit,
    Icon = ICONS[p.category];
  return (
    <article className={`fit-card ${top ? "top-fit" : ""}`}>
      <div className={`fit-card-top category-${p.category}`}>
        <span className="place-category">
          <Icon size={19} />
          {p.categoryLabel}
        </span>
        <button
          className="icon-btn"
          aria-label={`Hide ${p.name} for this outing`}
          onClick={onDismiss}
        >
          <X size={16} />
        </button>
      </div>
      <div className="fit-card-body">
        <div className="fit-title">
          <h3>{p.name}</h3>
          <span
            className="fit-score"
            aria-label={`${fit.score} match signals out of 99`}
          >
            {fit.score}
            <small>/99</small>
          </span>
        </div>
        <div className="fit-meta">
          <span>{fit.label}</span>
          <span>
            {p.locationKnown === false
              ? "Location unverified"
              : `${fit.distance < 1000 ? Math.round(fit.distance / 10) * 10 + " m" : (fit.distance / 1000).toFixed(1) + " km"} away`}
          </span>
        </div>
        <ul className="fit-reasons">
          {fit.matches.slice(0, 3).map((m) => (
            <li key={m}>
              <Check size={14} />
              {m}
            </li>
          ))}
        </ul>
        {fit.cautions.map((c) => (
          <p className="fit-caution" key={c}>
            {c}
          </p>
        ))}
        <div className="fit-unknown">
          <strong>Before you go</strong>
          <p>{fit.unknowns.join(" · ")}</p>
        </div>
        <details className="fit-evidence">
          <summary>See the evidence</summary>
          {p.notes && <blockquote>{p.notes}</blockquote>}
          {fit.memoryEvidence.map((m) => (
            <button
              className="evidence-link"
              key={m.id}
              onClick={() => onOpenMemory(m)}
            >
              <Heart size={13} />
              {m.title} · {m.feeling}
            </button>
          ))}
          {Object.keys(p.tags).length > 0 && (
            <dl>
              {Object.entries(p.tags)
                .filter(([k]) =>
                  [
                    "cuisine",
                    "diet:vegetarian",
                    "diet:vegan",
                    "wheelchair",
                    "opening_hours",
                    "brand",
                    "shop",
                    "amenity",
                  ].includes(k),
                )
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k.replaceAll("_", " ")}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
          )}
          <p className="discovery-small">
            {p.source} · retrieved{" "}
            {new Date(p.fetchedAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
            {p.dataAsOf ? ` · map data as of ${p.dataAsOf.slice(0, 10)}` : ""}
          </p>
          {p.sourceUrl && (
            <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer">
              Open original source <ExternalLink size={12} />
            </a>
          )}
          <button
            className="text-btn been-here"
            onClick={onLove}
            disabled={saving}
          >
            <Heart size={14} />
            I’ve visited & loved it
          </button>
          <small>This records a real visit, not a wish list entry.</small>
        </details>
        <div className="fit-actions">
          <button
            className={`btn ${planned ? "secondary" : "primary"}`}
            onClick={onPlan}
          >
            {planned ? <Check size={15} /> : <Plus size={15} />}{" "}
            {planned ? "In my outing" : "Add to outing"}
          </button>
          <button
            className="save-place"
            disabled={saving || saved}
            onClick={onSave}
            aria-label={`Save ${p.name} to memories`}
          >
            <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
            {saved ? "Saved" : "Save"}
          </button>
        </div>
        <a
          className="place-map-link"
          href={mapsSearch(
            `${p.name} ${p.address || `${p.latitude},${p.longitude}`}`,
          )}
          target="_blank"
          rel="noopener noreferrer"
        >
          Check on Google Maps <ExternalLink size={12} />
        </a>
      </div>
    </article>
  );
}
function FindingForm({
  destination,
  onAdd,
  onClose,
}: {
  destination: Destination;
  onAdd: (p: Place) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(""),
    [url, setUrl] = useState(""),
    [notes, setNotes] = useState(""),
    [category, setCategory] = useState<Activity>("coffee"),
    [latitude, setLatitude] = useState(""),
    [longitude, setLongitude] = useState(""),
    [error, setError] = useState("");
  return (
    <Modal title="Bring back a useful finding" onClose={onClose}>
      <p className="modal-intro">
        Paste what you learned from a public post or place page. It stays
        labeled as a shared, unverified description.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          try {
            onAdd(
              sharedFinding(
                { name, url, notes, category, latitude, longitude },
                destination,
              ),
            );
          } catch (e) {
            setError(errorMessage(e));
          }
        }}
      >
        <label className="field">
          <span>Place name</span>
          <input
            required
            maxLength={200}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="The place you found"
          />
        </label>
        <label className="field">
          <span>
            <LinkIcon size={15} />
            Original source URL
          </span>
          <input
            type="url"
            required
            maxLength={2000}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://…"
          />
        </label>
        <label className="field">
          <span>Activity</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Activity)}
          >
            {ACTIVITIES.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>What did you learn?</span>
          <textarea
            required
            maxLength={4000}
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Your short summary, what appealed to you, and anything that still needs checking."
          />
        </label>
        <details className="finding-coords">
          <summary>Add coordinates if you know them (optional)</summary>
          <div className="coordinate-fields">
            <label className="field">
              <span>Latitude</span>
              <input
                type="number"
                step="any"
                min="-90"
                max="90"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Longitude</span>
              <input
                type="number"
                step="any"
                min="-180"
                max="180"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
              />
            </label>
          </div>
          <p className="discovery-small">
            Without coordinates, distance and route remain unknown.
          </p>
        </details>
        {error && (
          <p className="discovery-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn primary">
          <Plus size={16} />
          Add to comparison
        </button>
        <p className="discovery-small">
          This adds a candidate to this outing. Use Save to keep it in your
          memories.
        </p>
      </form>
    </Modal>
  );
}
