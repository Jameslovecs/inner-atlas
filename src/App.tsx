import { useEffect, useRef, useState } from "react";
import {
  LayoutGrid,
  Map,
  Sparkles,
  Heart,
  Database,
  Plus,
  Search,
  FileUp,
  ShieldCheck,
  ChevronDown,
  Compass,
  Download,
  Trash2,
  Github,
  BookOpen,
  MapPin,
  Check,
  Menu,
  X,
  ExternalLink,
  LoaderCircle,
  Home,
  MessageCircle,
  SlidersHorizontal,
} from "lucide-react";
import type { Memory, Workspace } from "./types";
import { DEFAULT_PREFERENCES } from "./types";
import { demoWorkspace } from "./data";
import {
  mergeMemories,
  searchable,
  MAX_MEMORIES,
  restoreWorkspace,
} from "./lib";
import { readWorkspace, saveWorkspace, downloadFile } from "./storage";
import { Brand, MemoryCard, Modal } from "./ui";
import { ImportPanel } from "./ImportPanel";
import { MemoryEditor } from "./MemoryEditor";
import { AssistantPanel } from "./AssistantPanel";
import { Profile } from "./Profile";
import { Discovery } from "./DiscoveryPanel";
import { ContextStudio } from "./ContextStudio";
import { MapView } from "./MapView";
import { DigitalHome } from "./DigitalHome";
import { UseAI } from "./UseAI";
import { SourceHub } from "./SourceHub";
import { applyCheckIn, undoCheckIn, type LearningReceipt } from "./learning";
type Page =
  | "home"
  | "use"
  | "advanced"
  | "context"
  | "discover"
  | "memories"
  | "map"
  | "assistant"
  | "profile"
  | "sources"
  | "data";
const navItems: { id: Page; label: string; icon: typeof Map }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "sources", label: "My sources", icon: Database },
  { id: "context", label: "My memory", icon: BookOpen },
  { id: "use", label: "Use with AI", icon: MessageCircle },
];
const moreItems: { id: Page; label: string; icon: typeof Map }[] = [
  { id: "discover", label: "Find my kind of place", icon: Compass },
  { id: "memories", label: "Places & notes", icon: LayoutGrid },
  { id: "map", label: "My places", icon: Map },
  { id: "assistant", label: "Ask my memories", icon: Sparkles },
  { id: "profile", label: "Place preferences", icon: Heart },
  { id: "advanced", label: "Advanced prompts", icon: SlidersHorizontal },
];
export default function App() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null),
    [loadError, setLoadError] = useState(""),
    [page, setPage] = useState<Page>("home"),
    [mobileNav, setMobileNav] = useState(false),
    [importing, setImporting] = useState(false),
    [editing, setEditing] = useState<Memory | "new" | null>(null),
    [filter, setFilter] = useState("All memories"),
    [query, setQuery] = useState(""),
    [sort, setSort] = useState("Newest first"),
    [limit, setLimit] = useState(12),
    [toast, setToast] = useState(""),
    [confirm, setConfirm] = useState<"fresh" | "demo" | "clear" | null>(null),
    [saving, setSaving] = useState(false);
  const [useRequest, setUseRequest] = useState<{
    task: string;
    example: boolean;
    id: number;
    samples?: Memory[];
  }>({
    task: "",
    example: false,
    id: 0,
  });
  const [memoryNeedsReview, setMemoryNeedsReview] = useState(false);
  const stateRef = useRef<Workspace | null>(null),
    lock = useRef(false),
    restoreInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    readWorkspace()
      .then((w) => {
        const current: Workspace = w || {
          version: 1,
          mode: "personal",
          memories: [],
          preferences: { ...DEFAULT_PREFERENCES },
        };
        setWorkspace(current);
        stateRef.current = current;
      })
      .catch((e) =>
        setLoadError(
          e.message ||
            "This browser is blocking local storage. Use a regular browsing window to save your atlas.",
        ),
      );
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 6500);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    setLimit(12);
  }, [filter, query]);
  async function commit(
    change: (w: Workspace) => Workspace,
    message?: string,
  ): Promise<boolean> {
    if (lock.current || !stateRef.current) return false;
    lock.current = true;
    setSaving(true);
    try {
      const next = change(stateRef.current);
      await saveWorkspace(next);
      stateRef.current = next;
      setWorkspace(next);
      if (message) setToast(message);
      return true;
    } catch (e) {
      setToast(
        `Could not save. Your changes were not applied. ${e instanceof Error ? e.message : "Browser storage may be full."}`,
      );
      return false;
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }
  function personal(w: Workspace): Workspace {
    return w.mode === "demo"
      ? {
          version: 1,
          mode: "personal",
          memories: [],
          preferences: { ...DEFAULT_PREFERENCES },
        }
      : w;
  }
  function go(p: Page) {
    if (p === "context") setMemoryNeedsReview(false);
    if (p === "use")
      setUseRequest((r) => ({ task: "", example: false, id: r.id + 1 }));
    setPage(p);
    setMobileNav(false);
  }
  if (!workspace)
    return (
      <div className="boot">
        <Brand />
        {loadError ? (
          <>
            <h1>Your browser couldn’t open Digital U.</h1>
            <p>{loadError}</p>
            <button className="btn primary" onClick={() => location.reload()}>
              Try again
            </button>
            <p>
              Try a regular browsing window with site storage enabled. Existing
              data has not been overwritten.
            </p>
          </>
        ) : (
          <>
            <LoaderCircle className="spin" />
            <p>Opening your Digital U…</p>
          </>
        )}
      </div>
    );
  const { memories: allMemories, preferences, mode } = workspace,
    memories = allMemories.filter((m) => m.context?.state !== "archived"),
    isDemo = mode === "demo";
  const places = memories.filter((m) => m.kind === "place"),
    loved = memories.filter((m) => m.feeling === "loved"),
    cities = new Set(places.map((m) => m.city).filter(Boolean));
  const visible = memories
    .filter(
      (m) =>
        (filter === "All memories" ||
          (filter === "Places" && m.kind === "place") ||
          (filter === "Notes" && m.kind === "note") ||
          (filter === "Loved" && m.feeling === "loved") ||
          (filter === "Want to go" && m.status === "saved")) &&
        (!query || searchable(m).toLowerCase().includes(query.toLowerCase())),
    )
    .sort((a, b) =>
      sort === "A to Z"
        ? a.title.localeCompare(b.title)
        : sort === "Oldest first"
          ? a.date.localeCompare(b.date)
          : b.date.localeCompare(a.date),
    );
  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
        <div className="sidebar-logo">
          <Brand />
          <button
            className="icon-btn mobile-only"
            aria-label="Close navigation"
            onClick={() => setMobileNav(false)}
          >
            <X size={20} />
          </button>
        </div>
        <div className="workspace-pill">
          <span className="avatar">{isDemo ? "S" : "Y"}</span>
          <span>
            {isDemo ? "Explore Digital U" : "Your Digital U"}
            <small>
              {isDemo ? "A little look around" : "Private to this browser"}
            </small>
          </span>
          <Compass size={16} />
        </div>
        <div className="nav-label">YOUR PERSONAL SPACE</div>
        <nav aria-label="Main navigation">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={page === id ? "active" : ""}
              onClick={() => go(id)}
              aria-current={page === id ? "page" : undefined}
            >
              <Icon size={19} strokeWidth={1.7} />
              {label}
              {id === "context" && !isDemo && memories.length > 0 && (
                <span className="nav-count">{memories.length}</span>
              )}
            </button>
          ))}
        </nav>
        <details className="more-tools">
          <summary>
            More tools
            <ChevronDown size={15} />
          </summary>
          <nav aria-label="More tools">
            {moreItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                className={page === id ? "active" : ""}
                onClick={() => go(id)}
                aria-current={page === id ? "page" : undefined}
              >
                <Icon size={18} />
                {label}
              </button>
            ))}
          </nav>
        </details>
        <div className="sidebar-bottom">
          <div className="private-card">
            <ShieldCheck size={22} strokeWidth={1.5} />
            <strong>A space that’s yours.</strong>
            <p>
              Your memories stay in this browser. No account. No tracking
              scripts.
            </p>
            <button className="text-btn" onClick={() => go("data")}>
              Your data, your control
            </button>
          </div>
          <button
            className={`data-nav ${page === "data" ? "active" : ""}`}
            onClick={() => go("data")}
          >
            <Database size={18} />
            Data & privacy
          </button>
          <a
            className="github-nav"
            href="https://github.com/Jameslovecs/inner-atlas"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Github size={15} />
            Made open source
            <ExternalLink size={12} />
          </a>
        </div>
      </aside>
      {mobileNav && (
        <button
          className="nav-overlay"
          aria-label="Close navigation"
          onClick={() => setMobileNav(false)}
        />
      )}
      <div className="main-shell">
        <header className="topbar">
          <div>
            <button
              className="icon-btn mobile-only"
              aria-label="Open navigation"
              onClick={() => setMobileNav(true)}
            >
              <Menu size={22} />
            </button>
            <span className="breadcrumb">
              Your space <span>/</span>{" "}
              <strong>
                {page === "data"
                  ? "Data & privacy"
                  : [...navItems, ...moreItems].find((n) => n.id === page)
                      ?.label}
              </strong>
            </span>
          </div>
          <div className="top-actions">
            <span className="local-indicator">
              <ShieldCheck size={15} />
              {saving ? "Saving…" : "Stored on this device"}
            </span>
            {!["home", "use", "context", "advanced", "sources"].includes(
              page,
            ) && (
              <button
                className="btn primary compact"
                onClick={() => setEditing("new")}
              >
                <Plus size={16} />
                Add memory
              </button>
            )}
          </div>
        </header>
        <main id="main-content">
          {page !== "home" && page !== "use" && page !== "sources" && (
            <div className="page-intro">
              <div>
                <span className="eyebrow">
                  {page === "context" || page === "advanced"
                    ? "YOUR CONTEXT. YOUR CHOICE OF AI."
                    : "YOUR DIGITAL SELF, OUT IN THE WORLD"}
                </span>
                <h1>
                  {page === "context" ? (
                    <>
                      What makes you <em>you.</em>
                    </>
                  ) : page === "advanced" ? (
                    <>
                      Your context. <em>Ready for anything.</em>
                    </>
                  ) : page === "discover" ? (
                    <>
                      A little more <em>your kind of day.</em>
                    </>
                  ) : page === "memories" ? (
                    <>
                      A little more <em>you.</em>
                    </>
                  ) : page === "map" ? (
                    <>
                      Places that <em>stay.</em>
                    </>
                  ) : page === "profile" ? (
                    <>
                      Know yourself <em>better.</em>
                    </>
                  ) : page === "assistant" ? (
                    <>
                      Follow a <em>memory.</em>
                    </>
                  ) : (
                    <>
                      Yours to <em>keep.</em>
                    </>
                  )}
                </h1>
                <p>
                  {page === "context"
                    ? "Everything you’ve chosen to remember. Correct it, keep it private, or let it go."
                    : page === "advanced"
                      ? "Fine-tune your context selection, prompt size, and exports."
                      : page === "discover"
                        ? "Remember what makes you happy. Find your next good choice."
                        : page === "memories"
                          ? "The places, moments, and small things that make up your world."
                          : page === "map"
                            ? "A familiar corner. A new city. A place you want to come back to."
                            : page === "profile"
                              ? "Make room for who you are, and who you’re becoming."
                              : page === "assistant"
                                ? "Connect the dots in the things you’ve chosen to remember."
                                : "Bring your memories in. Take them with you. You’re in control."}
                </p>
              </div>
              {page === "memories" && (
                <button
                  className="btn secondary"
                  onClick={() => setImporting(true)}
                >
                  <FileUp size={17} />
                  Import memories
                </button>
              )}
            </div>
          )}
          {isDemo &&
            !["home", "use", "discover", "context", "advanced"].includes(
              page,
            ) && (
              <div className="demo-banner">
                <span className="demo-icon">
                  <Compass size={21} />
                </span>
                <p>
                  <strong>You’re exploring a sample atlas.</strong>
                  <span>
                    These are fictional memories. Make this space your own
                    whenever you’re ready.
                  </span>
                </p>
                <button onClick={() => setConfirm("fresh")}>
                  Start my atlas
                </button>
              </div>
            )}
          {page === "home" && (
            <DigitalHome
              memories={isDemo ? [] : allMemories}
              onMemory={(reviewDue = false) => {
                setMemoryNeedsReview(reviewDue);
                setPage("context");
                setMobileNav(false);
              }}
              onData={() => go("data")}
              onImport={() => go("sources")}
              onUse={(task = "", example = false, samples) => {
                setUseRequest((r) => ({
                  task,
                  example,
                  samples,
                  id: r.id + 1,
                }));
                setPage("use");
                setMobileNav(false);
              }}
              onLearn={async (drafts, source) => {
                let result: {
                  receipt: LearningReceipt;
                  duplicates: number;
                } | null = null;
                const ok = await commit((w) => {
                  const base = personal(w);
                  const next = applyCheckIn(base.memories, drafts, source);
                  result = {
                    receipt: next.receipt,
                    duplicates: next.duplicates,
                  };
                  return { ...base, memories: next.memories };
                });
                return ok ? result : null;
              }}
              onUndo={(receipt) =>
                commit((w) => ({
                  ...w,
                  memories: undoCheckIn(w.memories, receipt),
                }))
              }
            />
          )}
          {page === "use" && (
            <UseAI
              key={useRequest.id}
              memories={isDemo ? [] : allMemories}
              preferences={isDemo ? DEFAULT_PREFERENCES : preferences}
              initialTask={useRequest.task}
              example={useRequest.example}
              sampleRecords={useRequest.samples}
              onHome={() => go("home")}
              onAdvanced={() => go("advanced")}
            />
          )}
          {page === "sources" && (
            <SourceHub
              memories={isDemo ? [] : allMemories}
              onMemory={() => go("context")}
              onSaveMemory={(m) =>
                commit((w) => {
                  const base = personal(w);
                  if (
                    base.memories.some(
                      (x) => x.provenance?.recordId === m.provenance?.recordId,
                    )
                  )
                    throw new Error(
                      "A memory already references this history record. Edit it in My memory.",
                    );
                  if (base.memories.length >= MAX_MEMORIES)
                    throw new Error(
                      "Your memory cards have reached the 1,000-record limit. Your source history has its own separate capacity.",
                    );
                  return { ...base, memories: [...base.memories, m] };
                })
              }
            />
          )}
          {(page === "context" || page === "advanced") && (
            <ContextStudio
              key={`${page}:${memoryNeedsReview}`}
              manageOnly={page === "context"}
              initialCategory={
                page === "context" && memoryNeedsReview ? "needs-review" : "all"
              }
              memories={isDemo ? [] : allMemories}
              preferences={isDemo ? DEFAULT_PREFERENCES : preferences}
              onImport={() => setImporting(true)}
              onData={() => go("data")}
              onSave={(m) =>
                commit((w) => {
                  const base = personal(w);
                  if (base.memories.length >= MAX_MEMORIES)
                    throw new Error(
                      "Your context vault has reached the 1,000-record limit.",
                    );
                  return { ...base, memories: [...base.memories, m] };
                })
              }
              onUpdate={(m) =>
                commit((w) => ({
                  ...w,
                  memories: w.memories.map((x) => (x.id === m.id ? m : x)),
                }))
              }
            />
          )}
          {page === "discover" && (
            <Discovery
              memories={memories}
              preferences={preferences}
              isDemo={isDemo}
              onProfile={() => go("profile")}
              onOpenMemory={setEditing}
              onPreferences={(p) =>
                commit((w) => ({ ...personal(w), preferences: p }))
              }
              onSaveMemory={(m, p) =>
                commit((w) => {
                  const base = personal(w);
                  const existing = base.memories.find(
                    (x) =>
                      x.kind === "place" &&
                      x.title.toLowerCase() === m.title.toLowerCase() &&
                      x.city === m.city,
                  );
                  if (existing)
                    return {
                      ...base,
                      preferences: p,
                      memories: base.memories.map((x) =>
                        x.id === existing.id && m.status === "visited"
                          ? {
                              ...x,
                              status: m.status,
                              feeling: m.feeling,
                              date: m.date || x.date,
                            }
                          : x,
                      ),
                    };
                  if (base.memories.length >= MAX_MEMORIES)
                    throw new Error(
                      "Your memories have reached the 1,000-record limit.",
                    );
                  return {
                    ...base,
                    preferences: p,
                    memories: [...base.memories, m],
                  };
                })
              }
            />
          )}
          {page === "memories" && (
            <>
              <div className="stats-row">
                <div>
                  <span className="stat-icon">
                    <BookOpen size={20} />
                  </span>
                  <span>
                    <strong>{memories.length}</strong>
                    <small>memories collected</small>
                  </span>
                </div>
                <div>
                  <span className="stat-icon peach">
                    <MapPin size={20} />
                  </span>
                  <span>
                    <strong>{cities.size}</strong>
                    <small>cities in your story</small>
                  </span>
                </div>
                <div>
                  <span className="stat-icon pink">
                    <Heart size={20} />
                  </span>
                  <span>
                    <strong>{loved.length}</strong>
                    <small>things you’ve loved</small>
                  </span>
                </div>
                <button
                  className="intention-stat"
                  onClick={() => go("profile")}
                >
                  <Compass size={22} />
                  <span>
                    <small>YOUR CURRENT INTENTION</small>
                    <strong>
                      {preferences.goal || "What would you like more of?"}
                    </strong>
                  </span>
                </button>
              </div>
              <div className="workspace-columns">
                <section
                  className="memories-section"
                  aria-label="Your memories"
                >
                  <div className="section-heading">
                    <h2>The little things, kept.</h2>
                    <div className="sort-select">
                      <label className="sr-only" htmlFor="sort-order">
                        Sort memories
                      </label>
                      <select
                        id="sort-order"
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                      >
                        <option>Newest first</option>
                        <option>Oldest first</option>
                        <option>A to Z</option>
                      </select>
                      <ChevronDown size={14} />
                    </div>
                  </div>
                  <div className="memory-toolbar">
                    <div className="filter-tabs" aria-label="Filter memories">
                      {[
                        "All memories",
                        "Places",
                        "Notes",
                        "Loved",
                        "Want to go",
                      ].map((f) => (
                        <button
                          key={f}
                          className={filter === f ? "active" : ""}
                          aria-pressed={filter === f}
                          onClick={() => setFilter(f)}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                    <label className="search-box">
                      <Search size={16} />
                      <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search your memories"
                        aria-label="Search your memories"
                      />
                      {query && (
                        <button
                          aria-label="Clear search"
                          onClick={() => setQuery("")}
                        >
                          <X size={14} />
                        </button>
                      )}
                    </label>
                  </div>
                  {visible.length ? (
                    <>
                      <div className="memory-grid">
                        {visible.slice(0, limit).map((m) => (
                          <MemoryCard
                            key={m.id}
                            memory={m}
                            onOpen={setEditing}
                          />
                        ))}
                      </div>
                      {visible.length > limit && (
                        <button
                          className="btn secondary load-more"
                          onClick={() => setLimit(limit + 12)}
                        >
                          Show more memories ({visible.length - limit}{" "}
                          remaining)
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="empty empty-large">
                      <BookOpen size={36} strokeWidth={1.2} />
                      <h3>
                        {memories.length
                          ? "No memories match just yet."
                          : "Every atlas starts somewhere."}
                      </h3>
                      <p>
                        {memories.length
                          ? "Try another word or change your filter."
                          : "Add a favorite place or import a note. A single memory is enough to begin."}
                      </p>
                      <button
                        className="btn primary"
                        onClick={() =>
                          memories.length
                            ? (setQuery(""), setFilter("All memories"))
                            : setEditing("new")
                        }
                      >
                        {memories.length
                          ? "Clear filters"
                          : "Add your first memory"}
                      </button>
                      {!memories.length && (
                        <button
                          className="text-btn"
                          onClick={() => setImporting(true)}
                        >
                          Import from a file
                        </button>
                      )}
                    </div>
                  )}
                  <p className="collection-footer">
                    {isDemo
                      ? "Illustrated scenes and fictional records for exploring the product."
                      : `${memories.length} of ${MAX_MEMORIES} memories · Export a backup in Data & privacy.`}
                  </p>
                </section>
                <AssistantPanel
                  memories={memories}
                  preferences={preferences}
                  onOpen={setEditing}
                />
              </div>
            </>
          )}
          {page === "map" && (
            <MapView memories={memories} onOpen={setEditing} demo={isDemo} />
          )}
          {page === "assistant" && (
            <div className="assistant-page">
              <AssistantPanel
                expanded
                memories={memories}
                preferences={preferences}
                onOpen={setEditing}
              />
              <div className="assistant-side-note">
                <Compass size={32} strokeWidth={1.2} />
                <h3>
                  A familiar voice,
                  <br />
                  with a paper trail.
                </h3>
                <p>
                  Every answer starts with something you saved. Open the source,
                  correct the memory, and let your atlas grow with you.
                </p>
                <p>
                  It won’t guess at missing experiences, or assume that
                  somewhere you went is somewhere you loved.
                </p>
                <button
                  className="btn secondary"
                  onClick={() => setImporting(true)}
                >
                  <FileUp size={16} />
                  Add more context
                </button>
              </div>
            </div>
          )}
          {page === "profile" && (
            <Profile
              key={mode}
              memories={memories}
              preferences={preferences}
              onOpen={setEditing}
              onSave={(p) =>
                commit(
                  (w) => ({ ...personal(w), preferences: p }),
                  "Preferences saved on this device.",
                )
              }
            />
          )}
          {page === "data" && (
            <>
              <div className="data-grid">
                <div className="panel">
                  <div className="panel-heading">
                    <FileUp size={21} />
                    <h2>Bring memories in</h2>
                  </div>
                  <p>
                    Keep email, chat exports, and documents in My sources.
                    Import Maps exports or individual notes directly as memory
                    cards below.
                  </p>
                  <button
                    className="btn secondary"
                    onClick={() => go("sources")}
                  >
                    Manage & export source history
                  </button>{" "}
                  <button
                    className="btn primary"
                    onClick={() => setImporting(true)}
                  >
                    Import memories
                  </button>
                  <div className="supported">
                    <span>Maps CSV & GeoJSON</span>
                    <span>Timeline JSON</span>
                    <span>EML & MBOX</span>
                    <span>TXT & Markdown</span>
                  </div>
                </div>
                <div className="panel">
                  <div className="panel-heading">
                    <Download size={21} />
                    <h2>Back up your memory cards</h2>
                  </div>
                  <p>
                    Export memory cards, including private and archived records,
                    original excerpts, and preferences as a portable JSON
                    backup. Source history is exported separately in My sources.
                  </p>
                  <button
                    className="btn secondary"
                    onClick={() => {
                      downloadFile(
                        `digital-u-${new Date().toISOString().slice(0, 10)}.json`,
                        JSON.stringify(workspace, null, 2),
                      );
                      setToast(
                        "Backup download started. It includes your private notes.",
                      );
                    }}
                  >
                    <Download size={16} />
                    Export memory backup
                  </button>
                  <input
                    className="sr-only"
                    ref={restoreInput}
                    type="file"
                    accept=".json"
                    aria-label="Restore atlas backup"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        if (file.size > 20 * 1024 * 1024)
                          throw new Error("Backup is larger than 20 MB.");
                        const parsed = restoreWorkspace(
                          JSON.parse(await file.text()),
                        );
                        if (!parsed)
                          throw new Error(
                            "This is not a supported Inner Atlas backup.",
                          );
                        if (
                          !window.confirm(
                            `Restore ${parsed.memories.length} memories and preferences? This replaces the current atlas. Export it first if you want to keep it.`,
                          )
                        )
                          return;
                        await commit(
                          () => parsed,
                          "Backup restored, including your preferences.",
                        );
                      } catch (err) {
                        setToast((err as Error).message);
                      } finally {
                        e.target.value = "";
                      }
                    }}
                  />
                  <button
                    className="text-btn restore-link"
                    onClick={() => restoreInput.current?.click()}
                  >
                    Restore a memory backup
                  </button>
                </div>
              </div>
              <div className="panel privacy-panel">
                <div className="panel-heading">
                  <ShieldCheck size={22} />
                  <h2>Privacy, in plain English</h2>
                </div>
                <div className="privacy-grid">
                  <div>
                    <h3>Your records stay here</h3>
                    <p>
                      Memories, source history, and preferences are stored in
                      this browser’s IndexedDB. There is no account, server
                      database, analytics, or automatic Google access. Anyone
                      with access to this browser profile may be able to read
                      them.
                    </p>
                  </div>
                  <div>
                    <h3>You choose when to connect</h3>
                    <p>
                      Enabling AI downloads model files from Hugging Face and
                      the runtime from jsDelivr. Loading the map requests
                      OpenStreetMap tiles. Discovery sends only your
                      destination/area to Photon and VK Maps. Search handoffs
                      send the displayed query to Google or Xiaohongshu. Hosting
                      providers receive normal website requests. Your saved
                      notes are not sent to these services.
                    </p>
                  </div>
                  <div>
                    <h3>Keep a backup</h3>
                    <p>
                      Browser storage is not a cloud backup or an encrypted
                      vault. Clearing site data, changing devices, or browser
                      storage eviction can remove your atlas. Export regularly.
                      No cross-device synchronization is included. Export both
                      your memory cards and source history to keep a complete
                      copy.
                    </p>
                  </div>
                  <div>
                    <h3>Know what’s connected</h3>
                    <p>
                      Google integrations use file imports and Maps links. Live
                      Gmail/Drive sync, current restaurant ratings, automatic
                      Xiaohongshu browsing, purchases, and generative chat are
                      not included. AI search is optional, with readable
                      evidence-based answers.
                    </p>
                  </div>
                </div>
              </div>
              <div className="panel reset-panel">
                <div>
                  <h3>A fresh page</h3>
                  <p>
                    Delete memory cards and preferences from this browser.
                    Source history is managed and removed separately in My
                    sources.
                  </p>
                </div>
                <button
                  className="btn danger-outline"
                  onClick={() => setConfirm("clear")}
                >
                  <Trash2 size={16} />
                  Delete memory cards
                </button>
              </div>
              {!isDemo && (
                <button className="text-btn" onClick={() => setConfirm("demo")}>
                  Replace this atlas with the fictional demo
                </button>
              )}
              <p className="version-line">
                <a
                  href="https://github.com/Jameslovecs/inner-atlas"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Digital U v5.0 · Source & setup guide
                </a>
                <span>Free to use. No subscriptions or API keys.</span>
              </p>
            </>
          )}
          <footer className="page-footer">
            <Brand small />
            <span>Your context travels with you.</span>
            <span>Built around you.</span>
          </footer>
        </main>
      </div>
      {importing && (
        <ImportPanel
          isDemo={isDemo}
          onClose={() => setImporting(false)}
          onImport={async (incoming) => {
            let summary = "";
            const ok = await commit((w) => {
              const base = personal(w);
              const merged = mergeMemories(base.memories, incoming);
              summary = `${merged.added} ${merged.added === 1 ? "memory" : "memories"} imported${merged.duplicates ? ` · ${merged.duplicates} duplicates skipped` : ""}${merged.overflow ? ` · ${merged.overflow} over the 1,000-memory limit` : ""}.`;
              return { ...base, memories: merged.memories };
            });
            if (ok) {
              setToast(summary);
              setPage("context");
            }
            return ok;
          }}
        />
      )}
      {editing && (
        <MemoryEditor
          memory={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSave={(m) =>
            commit((w) => {
              const base = editing === "new" ? personal(w) : w;
              if (
                base.memories.length >= MAX_MEMORIES &&
                !base.memories.some((x) => x.id === m.id)
              )
                throw new Error(
                  "Your atlas has reached the 1,000-memory limit.",
                );
              return {
                ...base,
                memories: base.memories.some((x) => x.id === m.id)
                  ? base.memories.map((x) => (x.id === m.id ? m : x))
                  : [...base.memories, m],
              };
            }, "Memory saved.")
          }
          onDelete={(id) =>
            commit(
              (w) => ({
                ...w,
                memories: w.memories.filter((m) => m.id !== id),
              }),
              "Memory deleted.",
            )
          }
        />
      )}
      {confirm && (
        <Modal
          title={
            confirm === "demo"
              ? "Explore the sample atlas?"
              : confirm === "clear"
                ? "Delete your memory cards?"
                : "Make room for your own story"
          }
          onClose={() => setConfirm(null)}
        >
          <p className="modal-intro">
            {confirm === "demo"
              ? "This replaces your current memories and preferences with fictional sample data. Export your current atlas first if you want to keep it."
              : confirm === "clear"
                ? "This permanently removes memory cards and preferences from this browser. Source history and downloaded backups remain. To remove source history, use My sources. This cannot be undone."
                : "Start with a clean atlas. The fictional sample memories will be removed, and you can add your own places and notes."}
          </p>
          <div className="modal-actions">
            <button className="btn secondary" onClick={() => setConfirm(null)}>
              Cancel
            </button>
            <button
              disabled={saving}
              className={`btn ${confirm === "clear" ? "danger-solid" : "primary"}`}
              onClick={async () => {
                const next: Workspace =
                  confirm === "demo"
                    ? demoWorkspace()
                    : {
                        version: 1,
                        mode: "personal",
                        memories: [],
                        preferences: { ...DEFAULT_PREFERENCES },
                      };
                if (
                  await commit(
                    () => next,
                    confirm === "clear"
                      ? "Memory cards and preferences deleted. Source history remains in My sources."
                      : "Your atlas is ready.",
                  )
                ) {
                  setConfirm(null);
                  setPage("home");
                  setFilter("All memories");
                  setQuery("");
                }
              }}
            >
              {confirm === "demo"
                ? "Load sample atlas"
                : confirm === "clear"
                  ? "Delete memory cards"
                  : "Start my atlas"}
            </button>
          </div>
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={18} />
          <span>{toast}</span>
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
