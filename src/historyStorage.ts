import {
  HISTORY_FORMAT,
  VAULT_CHARS,
  VAULT_RECORDS,
  recordChars,
  matchesTheme,
  type HistoryBundle,
  type HistoryRecord,
  type HistorySource,
} from "./history";

export interface StoredSource extends HistorySource {
  count: number;
  chars: number;
}
const DB_NAME = "digital-u-history-v1";
let connection: Promise<IDBDatabase> | undefined;
function open() {
  if (!connection)
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore("sources", { keyPath: "id" });
        const records = db.createObjectStore("records", { keyPath: "id" });
        records.createIndex("sourceId", "sourceId");
        records.createIndex("importedAt", "importedAt");
      };
      request.onsuccess = () => {
        request.result.onversionchange = () => {
          request.result.close();
          connection = undefined;
        };
        resolve(request.result);
      };
      request.onerror = () => {
        connection = undefined;
        reject(request.error);
      };
      request.onblocked = () => {
        connection = undefined;
        reject(new Error("Close other Digital U tabs, then try again."));
      };
    });
  return connection;
}
function requestValue<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function listSources(): Promise<StoredSource[]> {
  return requestValue(
    (await open()).transaction("sources").objectStore("sources").getAll(),
  );
}
// A single read/write transaction makes duplicates, limits, source counts and data atomic,
// including when more than one tab imports at the same time.
export async function importHistory(
  sources: HistorySource[],
  records: HistoryRecord[],
) {
  const db = await open();
  return new Promise<{ added: number; duplicates: number }>(
    (resolve, reject) => {
      const tx = db.transaction(["sources", "records"], "readwrite"),
        sourceStore = tx.objectStore("sources"),
        recordStore = tx.objectStore("records");
      let added = 0,
        duplicates = 0,
        failure = "";
      tx.oncomplete = () => resolve({ added, duplicates });
      tx.onerror = () =>
        reject(
          new Error(
            failure ||
              tx.error?.message ||
              "History could not be saved. Nothing was added.",
          ),
        );
      tx.onabort = () =>
        reject(
          new Error(
            failure ||
              tx.error?.message ||
              "History import was cancelled. Nothing was added.",
          ),
        );
      const allSources = sourceStore.getAll();
      allSources.onsuccess = () => {
        const previous = allSources.result as StoredSource[],
          sourceMap = new Map(previous.map((s) => [s.id, s]));
        for (const source of sources) {
          const old = sourceMap.get(source.id);
          sourceMap.set(
            source.id,
            old
              ? {
                  ...old,
                  selfAliases: [
                    ...new Set([...old.selfAliases, ...source.selfAliases]),
                  ],
                }
              : { ...source, count: 0, chars: 0 },
          );
        }
        if ([...sourceMap.values()].some((s) => s.selfAliases.length > 50)) {
          failure =
            "A source can have up to 50 distinct aliases. Use a new source name for additional identities. Nothing was added.";
          tx.abort();
          return;
        }
        let total = previous.reduce((n, s) => n + s.count, 0),
          chars = previous.reduce((n, s) => n + s.chars, 0);
        const keys = recordStore.getAllKeys();
        keys.onsuccess = () => {
          const seen = new Set(keys.result);
          for (const record of records) {
            if (seen.has(record.id)) {
              duplicates++;
              continue;
            }
            const source = sourceMap.get(record.sourceId);
            if (!source) {
              failure = "A record is missing its source. Nothing was added.";
              tx.abort();
              return;
            }
            const size = recordChars(record);
            if (
              ++total > VAULT_RECORDS ||
              (chars += size) > VAULT_CHARS ||
              sourceMap.size > 500
            ) {
              failure =
                "History capacity reached (50,000 records / 40 million stored characters / 500 sources). Export and remove a source first. Nothing in this batch was added.";
              tx.abort();
              return;
            }
            seen.add(record.id);
            recordStore.add(record);
            added++;
            source.count++;
            source.chars += size;
          }
          for (const source of sourceMap.values())
            if (source.count) sourceStore.put(source);
        };
      };
    },
  );
}
export async function searchHistory({
  sourceId = "",
  query = "",
  role = "",
  theme = "",
  offset = 0,
  limit = 30,
}: {
  sourceId?: string;
  query?: string;
  role?: string;
  theme?: string;
  offset?: number;
  limit?: number;
} = {}) {
  const db = await open();
  return new Promise<{ records: HistoryRecord[]; more: boolean }>(
    (resolve, reject) => {
      const cursor = db
        .transaction("records")
        .objectStore("records")
        .index("importedAt")
        .openCursor(null, "prev");
      const records: HistoryRecord[] = [],
        term = query.trim().toLowerCase();
      let matched = 0;
      cursor.onerror = () => reject(cursor.error);
      cursor.onsuccess = () => {
        const item = cursor.result;
        if (!item) {
          resolve({ records, more: false });
          return;
        }
        const r = item.value as HistoryRecord;
        if (
          (!sourceId || r.sourceId === sourceId) &&
          (!role || r.author.role === role) &&
          matchesTheme(r, theme) &&
          (!term ||
            [
              r.text,
              r.title,
              r.author.name,
              r.author.address,
              r.conversation,
              r.timestampOriginal,
            ].some((x) => x.toLowerCase().includes(term)))
        ) {
          if (matched++ >= offset) {
            if (records.length >= limit) {
              resolve({ records, more: true });
              return;
            }
            records.push(r);
          }
        }
        item.continue();
      };
    },
  );
}
export async function exportHistory(sourceId?: string): Promise<HistoryBundle> {
  const db = await open(),
    tx = db.transaction(["sources", "records"]);
  const records = sourceId
    ? tx.objectStore("records").index("sourceId").getAll(sourceId)
    : tx.objectStore("records").getAll();
  const [sources, rows] = await Promise.all([
    requestValue<StoredSource[]>(tx.objectStore("sources").getAll()),
    requestValue<HistoryRecord[]>(records),
  ]);
  return {
    format: HISTORY_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    sources: sources
      .filter((s) => !sourceId || s.id === sourceId)
      .map(({ count: _count, chars: _chars, ...source }) => source),
    records: rows,
  };
}
export async function deleteHistorySource(sourceId: string) {
  const db = await open();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(["sources", "records"], "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () =>
      reject(tx.error || new Error("Could not remove the source."));
    tx.objectStore("sources").delete(sourceId);
    const request = tx
      .objectStore("records")
      .index("sourceId")
      .openCursor(IDBKeyRange.only(sourceId));
    request.onsuccess = () => {
      const c = request.result;
      if (c) {
        c.delete();
        c.continue();
      }
    };
  });
}
