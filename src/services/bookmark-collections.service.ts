/**
 * Custom Bookmark Collections Service
 * Allows devotees to organize bookmarked verses into named custom collections
 * (e.g., "Morning Mantras", "Gita Gems") directly inside My Journey.
 * Persists immediately to localStorage and syncs via user profile preferences when desired.
 */

export interface BookmarkCollection {
  id: string;
  name: string;
  description?: string;
  accent: "amber" | "violet" | "emerald" | "rose" | "sky";
  verseIds: string[];
  createdAt: string;
  updatedAt: string;
}

const COLLECTIONS_STORAGE_KEY = "sutrasparsh_bookmark_collections_v1";
const COLLECTIONS_INITIALIZED_KEY = "sutrasparsh_bookmark_collections_seeded_v1";

const DEFAULT_STARTER_COLLECTIONS: Omit<BookmarkCollection, "createdAt" | "updatedAt">[] = [
  {
    id: "col_morning_mantras",
    name: "Morning Mantras",
    description: "Verses and invocations for dawn stillness and centered beginnings.",
    accent: "amber",
    verseIds: [],
  },
  {
    id: "col_gita_gems",
    name: "Gita Gems",
    description: "Essential teachings on Karma, equanimity, and inner clarity.",
    accent: "violet",
    verseIds: [],
  },
];

type CollectionsListener = (collections: BookmarkCollection[]) => void;

function sanitizeName(name: string): string {
  return name.replace(/[<>]/g, "").trim().slice(0, 48);
}

class BookmarkCollectionsService {
  private collections: BookmarkCollection[] = [];
  private listeners: Set<CollectionsListener> = new Set();

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const raw = typeof localStorage !== "undefined" ? localStorage.getItem(COLLECTIONS_STORAGE_KEY) : null;
      const seeded = typeof localStorage !== "undefined" ? localStorage.getItem(COLLECTIONS_INITIALIZED_KEY) : null;

      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.collections = parsed
            .filter((item) => item && typeof item.id === "string" && typeof item.name === "string")
            .map((item) => ({
              id: item.id,
              name: sanitizeName(item.name) || "Untitled Collection",
              description: typeof item.description === "string" ? item.description.slice(0, 140) : "",
              accent: (["amber", "violet", "emerald", "rose", "sky"].includes(item.accent)
                ? item.accent
                : "amber") as BookmarkCollection["accent"],
              verseIds: Array.isArray(item.verseIds)
                ? Array.from(new Set(item.verseIds.filter((v: unknown) => typeof v === "string")))
                : [],
              createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
              updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : new Date().toISOString(),
            }));
          return;
        }
      }

      if (!seeded) {
        const now = new Date().toISOString();
        this.collections = DEFAULT_STARTER_COLLECTIONS.map((c) => ({
          ...c,
          createdAt: now,
          updatedAt: now,
        }));
        this.persist();
        if (typeof localStorage !== "undefined") {
          localStorage.setItem(COLLECTIONS_INITIALIZED_KEY, "true");
        }
      }
    } catch {
      this.collections = [];
    }
  }

  private persist(): void {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(COLLECTIONS_STORAGE_KEY, JSON.stringify(this.collections));
      }
    } catch {
      // Ignore storage quota errors
    }
    this.notify();
  }

  private notify(): void {
    const snapshot = this.getAll();
    this.listeners.forEach((listener) => listener(snapshot));
  }

  public subscribe(listener: CollectionsListener): () => void {
    this.listeners.add(listener);
    listener(this.getAll());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getAll(): BookmarkCollection[] {
    return this.collections.map((c) => ({ ...c, verseIds: [...c.verseIds] }));
  }

  public createCollection(
    name: string,
    accent: BookmarkCollection["accent"] = "amber",
    description = ""
  ): BookmarkCollection | null {
    const clean = sanitizeName(name);
    if (!clean) return null;

    // Prevent exact case-insensitive duplicates
    const duplicate = this.collections.find((c) => c.name.toLowerCase() === clean.toLowerCase());
    if (duplicate) return duplicate;

    const now = new Date().toISOString();
    const created: BookmarkCollection = {
      id: `col_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: clean,
      description: description.replace(/[<>]/g, "").trim().slice(0, 140),
      accent,
      verseIds: [],
      createdAt: now,
      updatedAt: now,
    };
    this.collections = [...this.collections, created];
    this.persist();
    return { ...created, verseIds: [] };
  }

  public renameCollection(collectionId: string, newName: string): boolean {
    const clean = sanitizeName(newName);
    if (!clean) return false;
    const idx = this.collections.findIndex((c) => c.id === collectionId);
    if (idx === -1) return false;
    this.collections[idx] = {
      ...this.collections[idx],
      name: clean,
      updatedAt: new Date().toISOString(),
    };
    this.persist();
    return true;
  }

  public deleteCollection(collectionId: string): boolean {
    const before = this.collections.length;
    this.collections = this.collections.filter((c) => c.id !== collectionId);
    if (this.collections.length === before) return false;
    this.persist();
    return true;
  }

  public toggleVerseInCollection(collectionId: string, verseId: string): boolean {
    const idx = this.collections.findIndex((c) => c.id === collectionId);
    if (idx === -1) return false;
    const existing = this.collections[idx];
    const hasVerse = existing.verseIds.includes(verseId);
    const updatedVerseIds = hasVerse
      ? existing.verseIds.filter((id) => id !== verseId)
      : [...existing.verseIds, verseId];

    this.collections[idx] = {
      ...existing,
      verseIds: updatedVerseIds,
      updatedAt: new Date().toISOString(),
    };
    this.persist();
    return !hasVerse;
  }

  public removeVerseFromAllCollections(verseId: string): void {
    let changed = false;
    this.collections = this.collections.map((c) => {
      if (!c.verseIds.includes(verseId)) return c;
      changed = true;
      return {
        ...c,
        verseIds: c.verseIds.filter((id) => id !== verseId),
        updatedAt: new Date().toISOString(),
      };
    });
    if (changed) this.persist();
  }

  public getCollectionsForVerse(verseId: string): BookmarkCollection[] {
    return this.collections
      .filter((c) => c.verseIds.includes(verseId))
      .map((c) => ({ ...c, verseIds: [...c.verseIds] }));
  }

  public resetForTesting(): void {
    this.collections = [];
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(COLLECTIONS_STORAGE_KEY);
      localStorage.removeItem(COLLECTIONS_INITIALIZED_KEY);
    }
    this.loadFromStorage();
  }
}

export const bookmarkCollectionsService = new BookmarkCollectionsService();
