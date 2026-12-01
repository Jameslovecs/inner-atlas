export type MemoryKind = "place" | "note";
export type Feeling = "loved" | "liked" | "neutral" | "avoid" | "unrated";
export type VisitStatus = "visited" | "saved" | "reservation" | "note";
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
