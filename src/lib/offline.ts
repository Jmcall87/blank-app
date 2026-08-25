export interface QueuedSession {
  startedAt: number;
  durationSec: number;
  sessionType: string;
  soundId?: string;
  guidedId?: string;
  mood?: number;
}

const DB_NAME = "presence-offline";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("outbox")) db.createObjectStore("outbox", { autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const request = fn(t.objectStore(store));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      })
  );
}

export async function queueSession(s: QueuedSession): Promise<void> {
  await tx("outbox", "readwrite", (st) => st.add(s) as unknown as IDBRequest<IDBValidKey>);
}

export async function flushQueue(): Promise<number> {
  const [items, keys] = await Promise.all([
    tx<QueuedSession[]>("outbox", "readonly", (st) => st.getAll() as any),
    tx<IDBValidKey[]>("outbox", "readonly", (st) => st.getAllKeys() as any),
  ]);
  let sent = 0;
  for (let i = 0; i < items.length; i++) {
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(items[i]),
      });
      if (!res.ok) break;
      await tx("outbox", "readwrite", (st) => st.delete(keys[i]) as unknown as IDBRequest<undefined>);
      sent++;
    } catch {
      break;
    }
  }
  return sent;
}
