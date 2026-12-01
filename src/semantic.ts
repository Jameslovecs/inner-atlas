import type { Memory } from "./types";
import { searchable } from "./lib";
let worker: Worker | null = null;
let nextId = 0;
let pending = new Map<
  number,
  {
    resolve: (data: any) => void;
    reject: (e: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }
>();
export function stopAI() {
  worker?.terminate();
  worker = null;
  for (const p of pending.values()) {
    clearTimeout(p.timer);
    p.reject(new Error("AI search stopped."));
  }
  pending.clear();
}
function request(
  type: string,
  payload: object = {},
  progress?: (n: number) => void,
): Promise<any> {
  if (!worker) {
    worker = new Worker(new URL("./semantic.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onerror = () => stopAI();
    worker.onmessage = ({ data }) => {
      if (data.type === "progress") {
        progress?.(data.progress);
        return;
      }
      const p = pending.get(data.id);
      if (!p) return;
      clearTimeout(p.timer);
      pending.delete(data.id);
      if (data.type === "error") p.reject(new Error(data.error));
      else p.resolve(data);
    };
  }
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(
        new Error(
          "AI search took too long. Try a smaller collection or use local keyword search.",
        ),
      );
    }, 180000);
    pending.set(id, { resolve, reject, timer });
    worker!.postMessage({ id, type, ...payload });
  });
}
export async function loadAI(progress: (n: number) => void) {
  await request("load", {}, progress);
}
export async function semanticScores(query: string, memories: Memory[]) {
  // Bound first-index latency on large archives; lexical search still covers the entire collection.
  const data = await request("search", {
    query,
    memories: memories
      .slice(-200)
      .map((m) => ({ id: m.id, text: searchable(m) })),
  });
  return data.scores as Record<string, number>;
}
