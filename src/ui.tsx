import { useEffect, useRef, type ReactNode } from "react";
import {
  X,
  Coffee,
  Utensils,
  BookOpen,
  Trees,
  MapPin,
  Heart,
  ExternalLink,
} from "lucide-react";
import type { Memory } from "./types";
import { formatDate, mapsUrl } from "./lib";
export function Brand({ small = false }: { small?: boolean }) {
  return (
    <span className={`brand ${small ? "small" : ""}`}>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path d="M20 4 34 35 20 28 6 35Z" fill="currentColor" />
        <path d="M20 4v24l14 7Z" fill="#88b69b" />
      </svg>
      {!small && (
        <span>
          inner atlas<span className="brand-dot">.</span>
        </span>
      )}
    </span>
  );
}
export function MemoryIcon({
  memory,
  size = 20,
}: {
  memory: Memory;
  size?: number;
}) {
  const all = `${memory.title} ${memory.tags.join(" ")}`.toLowerCase();
  const Icon =
    memory.kind === "note"
      ? BookOpen
      : /coffee|cafe|bakery|tea/.test(all)
        ? Coffee
        : /garden|park|outdoors|walk/.test(all)
          ? Trees
          : Utensils;
  return <Icon size={size} strokeWidth={1.6} />;
}
export function Art({ variant = "cafe" }: { variant?: string }) {
  return (
    <svg
      className={`memory-art art-${variant}`}
      viewBox="0 0 480 220"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="480" height="220" fill="currentColor" />
      <path
        d="M0 180 Q130 130 240 173 T480 151 V220H0"
        fill="#fff"
        opacity=".18"
      />
      {variant === "garden" ? (
        <>
          <circle cx="353" cy="56" r="28" fill="#ecdda5" />
          <path
            d="M130 215V66M280 220V92M374 220V137"
            stroke="#315e4e"
            strokeWidth="8"
          />
          <ellipse cx="130" cy="78" rx="57" ry="66" fill="#729779" />
          <ellipse cx="280" cy="95" rx="47" ry="56" fill="#3f705d" />
          <ellipse cx="374" cy="143" rx="37" ry="39" fill="#8ba187" />
          <path d="m160 220 49-85h42l42 85" fill="#d9c8a3" />
        </>
      ) : variant === "note" ? (
        <>
          <path d="m120 39 202-12 22 158-202 13Z" fill="#f7f2df" />
          <path
            d="m152 73 123-8m-121 33 147-10m-143 35 132-8m-128 31 80-4"
            stroke="#a0a68c"
            strokeWidth="3"
          />
          <path d="m311 157 42-103 10 4-41 102-12 15Z" fill="#647f6a" />
          <circle cx="108" cy="174" r="29" fill="#b7c4a9" />
        </>
      ) : variant === "dinner" ? (
        <>
          <path d="M100 0v65m267-65v65" stroke="#284f44" strokeWidth="3" />
          <path d="m70 81 30-35 30 35Zm267 0 30-35 30 35Z" fill="#efdbab" />
          <rect
            x="174"
            y="37"
            width="132"
            height="126"
            rx="66"
            fill="#8da58e"
          />
          <path d="M240 37v126m-64-57h128" stroke="#4f7765" strokeWidth="5" />
          <path d="M54 172h372l-22 48H72Z" fill="#d0ac84" />
          <ellipse cx="195" cy="180" rx="37" ry="12" fill="#f6edd8" />
          <ellipse cx="305" cy="180" rx="37" ry="12" fill="#f6edd8" />
          <path
            d="M247 136v43m-10-42h20l-4 20h-12Z"
            stroke="#faf0cf"
            strokeWidth="3"
            fill="none"
          />
        </>
      ) : (
        <>
          <path d="M52 173V43Q52 15 82 15h103q30 0 30 28v130" fill="#e5ead4" />
          <path d="M133 15v158M52 91h163" stroke="#95ac8c" strokeWidth="5" />
          <path d="M0 181h480v39H0" fill="#bc9c76" />
          <ellipse
            cx="278"
            cy="186"
            rx="58"
            ry="9"
            fill="#8a775f"
            opacity=".3"
          />
          <path d="M245 135h67l-8 44q-25 14-51 0Z" fill="#f9f4e7" />
          <path
            d="M310 142h10q22 17-12 26"
            stroke="#f9f4e7"
            strokeWidth="9"
            fill="none"
          />
          <path
            d="M264 120q-10-10 0-20m17 20q-10-10 0-20"
            stroke="#f4efdb"
            strokeWidth="2"
            fill="none"
          />
          <path
            d="m379 173 9-65m0 37q-46-7-25-29 17-5 25 29m-1-14q36-5 29-29-19-5-29 29"
            fill="#51785a"
            stroke="#51785a"
            strokeWidth="3"
          />
          <path d="m369 157 36 0-6 29h-25Z" fill="#d5dabd" />
        </>
      )}
    </svg>
  );
}
export function artVariant(m: Memory) {
  return m.kind === "note"
    ? "note"
    : /outdoors|walking/.test(m.tags.join(" "))
      ? "garden"
      : /coffee|tea|bakery/.test(m.tags.join(" "))
        ? "cafe"
        : "dinner";
}
export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? "wide" : ""}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-label={title}
    >
      <div className="modal-top">
        <h2>{title}</h2>
        <button
          className="icon-btn"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function MemoryCard({
  memory: m,
  onOpen,
}: {
  memory: Memory;
  onOpen: (m: Memory) => void;
}) {
  return (
    <button className="memory-card" onClick={() => onOpen(m)}>
      <div className="card-art">
        <Art variant={artVariant(m)} />
        <span className="art-badge">
          <MemoryIcon memory={m} size={15} />
          {m.kind === "note"
            ? "Note"
            : m.status === "saved"
              ? "Want to go"
              : m.status === "reservation"
                ? "Reservation"
                : "Visited"}
        </span>
        {m.feeling === "loved" && (
          <span className="heart-badge" aria-label="Loved">
            <Heart size={16} fill="currentColor" />
          </span>
        )}
      </div>
      <div className="card-body">
        <span className="eyebrow muted">{m.city || "A moment to keep"}</span>
        <h3>{m.title}</h3>
        <p>{m.notes || "Add a note to remember what mattered."}</p>
        <div className="card-footer">
          <span>{formatDate(m.date)}</span>
          <span className="tag">
            {m.tags[0] || (m.kind === "note" ? "reflection" : "place")}
          </span>
        </div>
      </div>
    </button>
  );
}
export function Evidence({
  memory: m,
  onOpen,
}: {
  memory: Memory;
  onOpen: (m: Memory) => void;
}) {
  return (
    <button className="evidence" onClick={() => onOpen(m)}>
      <span className="evidence-icon">
        <MemoryIcon memory={m} size={18} />
      </span>
      <span>
        <strong>{m.title}</strong>
        <small>
          {m.city ? `${m.city} · ` : ""}
          {m.source}
        </small>
      </span>
      <BookOpen size={15} />
    </button>
  );
}
export function MapsLink({ memory }: { memory: Memory }) {
  return (
    <a
      className="btn secondary"
      href={mapsUrl(memory)}
      target="_blank"
      rel="noopener noreferrer"
    >
      <MapPin size={16} />
      Open Google Maps
      <ExternalLink size={14} />
    </a>
  );
}
