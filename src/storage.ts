import { get, set, del } from "idb-keyval";
import type { Workspace } from "./types";
import { restoreWorkspace } from "./lib";
const KEY = "inner-atlas-workspace-v1";
export async function readWorkspace() {
  const raw = await get(KEY);
  if (raw === undefined) return null;
  const restored = restoreWorkspace(raw);
  if (!restored)
    throw new Error(
      "Saved data could not be read. Export a backup before resetting this browser.",
    );
  return restored;
}
export async function saveWorkspace(workspace: Workspace) {
  await set(KEY, workspace);
}
export async function deleteWorkspace() {
  await del(KEY);
}
export function downloadFile(
  name: string,
  contents: string,
  mime = "application/json",
) {
  const url = URL.createObjectURL(new Blob([contents], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
