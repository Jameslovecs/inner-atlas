/// <reference lib="webworker" />
import { env, pipeline } from "@huggingface/transformers";
env.allowLocalModels = false;
// Single-threaded WASM works without cross-origin isolation, including mobile Safari.
env.backends.onnx.wasm!.numThreads = 1;
const scope = self as unknown as DedicatedWorkerGlobalScope;
let extractor: any;
const cache = new Map<string, { text: string; vector: number[] }>();
scope.onmessage = async (event) => {
  const { id, type, query, memories } = event.data;
  try {
    extractor ||= await pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2",
      {
        dtype: "q8",
        device: "wasm",
        progress_callback: (p: any) => {
          if (p.status === "progress")
            scope.postMessage({
              type: "progress",
              progress: Math.round(p.progress || 0),
              file: p.file,
            });
        },
      },
    );
    if (type === "load") {
      scope.postMessage({ id, type: "ready" });
      return;
    }
    const embed = async (s: string) =>
      Array.from(
        (
          await extractor(s.slice(0, 1500), {
            pooling: "mean",
            normalize: true,
          })
        ).data,
      ) as number[];
    const vector = await embed(query);
    const scores: Record<string, number> = {};
    const active = new Set<string>(memories.map((m: any) => m.id));
    for (const key of cache.keys()) if (!active.has(key)) cache.delete(key);
    for (const m of memories) {
      let entry = cache.get(m.id);
      if (!entry || entry.text !== m.text) {
        entry = { text: m.text, vector: await embed(m.text) };
        cache.set(m.id, entry);
      }
      scores[m.id] = entry.vector.reduce((sum, n, i) => sum + n * vector[i], 0);
    }
    scope.postMessage({ id, type: "result", scores });
  } catch (e) {
    scope.postMessage({
      id,
      type: "error",
      error: e instanceof Error ? e.message : "Model could not load.",
    });
  }
};
