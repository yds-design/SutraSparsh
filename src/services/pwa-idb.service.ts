/**
 * SutraSparsh Offline IndexedDB Storage Engine
 * Zero-dependency Promise wrapper for structured persistence across sessions:
 * bookmarks, reading progress, streaks, downloaded offline audio/sutra packs,
 * user settings mirror, and offline mutation sync queue.
 *
 * Gracefully falls back to an in-memory map in non-browser/private contexts.
 */

export const PWA_DB_NAME = "sutrasparsh-pwa-db";
export const PWA_DB_VERSION = 1;

export const PWA_STORES = {
  KV_STATE: "kv_state",
  BOOKMARKS: "bookmarks",
  READING_PROGRESS: "reading_progress",
  STREAKS: "streaks",
  AUDIO_PACKS: "audio_packs",
  SYNC_QUEUE: "sync_queue",
} as const;

export type PwaStoreName = (typeof PWA_STORES)[keyof typeof PWA_STORES];

export interface OfflineSyncMutation {
  id: string;
  type: "bookmark_toggle" | "reading_complete" | "journal_save" | "streak_checkin" | "analytics_event";
  payload: Record<string, unknown>;
  createdAt: string;
  attempts: number;
}

export interface DownloadedPackRecord {
  id: string;
  title: string;
  sanskritTitle: string;
  trackIds: string[];
  verseIds: string[];
  byteSize: number;
  downloadedAt: string;
  version: number;
}

const memoryFallback = new Map<PwaStoreName, Map<string, unknown>>();

function getMemoryStore(storeName: PwaStoreName): Map<string, unknown> {
  let store = memoryFallback.get(storeName);
  if (!store) {
    store = new Map<string, unknown>();
    memoryFallback.set(storeName, store);
  }
  return store;
}

function hasIndexedDB(): boolean {
  return typeof indexedDB !== "undefined" && indexedDB !== null;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

export function openPwaDb(): Promise<IDBDatabase | null> {
  if (!hasIndexedDB()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = indexedDB.open(PWA_DB_NAME, PWA_DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        const storeNames: PwaStoreName[] = [
          PWA_STORES.KV_STATE,
          PWA_STORES.BOOKMARKS,
          PWA_STORES.READING_PROGRESS,
          PWA_STORES.STREAKS,
          PWA_STORES.AUDIO_PACKS,
          PWA_STORES.SYNC_QUEUE,
        ];
        for (const name of storeNames) {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name);
          }
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };
      request.onblocked = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

export async function idbPut<T>(
  storeName: PwaStoreName,
  key: string,
  value: T
): Promise<boolean> {
  getMemoryStore(storeName).set(key, value);
  const db = await openPwaDb();
  if (!db) return true;

  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(value as unknown, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbGet<T>(
  storeName: PwaStoreName,
  key: string
): Promise<T | null> {
  const db = await openPwaDb();
  if (!db) {
    const val = getMemoryStore(storeName).get(key);
    return (val as T) ?? null;
  }

  return new Promise<T | null>((resolve) => {
    try {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => {
        resolve((req.result as T) ?? (getMemoryStore(storeName).get(key) as T) ?? null);
      };
      req.onerror = () => {
        resolve((getMemoryStore(storeName).get(key) as T) ?? null);
      };
    } catch {
      resolve((getMemoryStore(storeName).get(key) as T) ?? null);
    }
  });
}

export async function idbDelete(
  storeName: PwaStoreName,
  key: string
): Promise<boolean> {
  getMemoryStore(storeName).delete(key);
  const db = await openPwaDb();
  if (!db) return true;

  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbGetAll<T>(storeName: PwaStoreName): Promise<T[]> {
  const db = await openPwaDb();
  if (!db) {
    return Array.from(getMemoryStore(storeName).values()) as T[];
  }

  return new Promise<T[]>((resolve) => {
    try {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => {
        resolve(Array.isArray(req.result) ? (req.result as T[]) : []);
      };
      req.onerror = () => {
        resolve(Array.from(getMemoryStore(storeName).values()) as T[]);
      };
    } catch {
      resolve(Array.from(getMemoryStore(storeName).values()) as T[]);
    }
  });
}

export async function idbClear(storeName: PwaStoreName): Promise<boolean> {
  getMemoryStore(storeName).clear();
  const db = await openPwaDb();
  if (!db) return true;

  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}
