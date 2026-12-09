export type MemoryKind = "place" | "note";
export type Feeling = "loved" | "liked" | "neutral" | "avoid" | "unrated";
export type VisitStatus = "visited" | "saved" | "reservation" | "note";
export type ContextCategory =
  | "background"
  | "work"
  | "goals"
  | "preferences"
  | "constraints"
  | "relationships"
  | "logistics"
  | "experiences"
  | "other";
export interface ContextMeta {
  category: ContextCategory;
  sharing: "reusable" | "review" | "private";
  state: "active" | "archived";
  pinned: boolean;
  updatedAt: string;
  reviewedAt?: string;
  replacesId?: string;
}
export interface Memory {
  id: string;
  kind: MemoryKind;
  title: string;
  city: string;
  date: string;
  notes: string;
  tags: string[];
  feeling: Feeling;
  status: VisitStatus;
  source: string;
  sourceText: string;
  latitude?: number;
  longitude?: number;
  mapsUrl?: string;
  createdAt: string;
  context?: ContextMeta;
  provenance?: {
    recordId: string;
    sourceId: string;
    platform: "email" | "wechat" | "qq" | "custom";
    author: string;
    authorRole: "self" | "other" | "unknown";
    timestampOriginal: string;
    excerpted: boolean;
  };
}
export interface Preferences {
  likes: string[];
  avoids: string[];
  goal: string;
}
export interface Workspace {
  version: 1;
  mode: "demo" | "personal";
  memories: Memory[];
  preferences: Preferences;
}
export interface Answer {
  text: string;
  evidence: Memory[];
  search?: { label: string; url: string };
}
export const DEFAULT_PREFERENCES: Preferences = {
  likes: [],
  avoids: [],
  goal: "",
};
