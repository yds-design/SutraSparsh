import React from "react";

const CHUNK_RELOAD_STORAGE_KEY = "ss_chunk_reload_at";
const CHUNK_RELOAD_COOLDOWN_MS = 10_000;

/**
 * Detects browser errors caused by stale or transiently unreachable ES module chunks
 * (common after dev server rebuilds or new production deployments).
 */
export function isDynamicImportError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : String(error || "");
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Loading chunk \d+ failed/i.test(
    message
  );
}

/**
 * Performs at most one guarded page reload within a cooldown window so users
 * recover seamlessly from stale module hashes without infinite reload loops.
 */
export function tryOnceChunkReload(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const now = Date.now();
    const last = Number(window.sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY) || "0");
    if (now - last < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(now));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

/**
 * Wraps React.lazy() with a brief retry and single guarded reload fallback for
 * transient network hiccups or stale Vite/bundler dynamic imports.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    try {
      const mod = await factory();
      // Clear reload guard once a lazy module loads cleanly
      try {
        window.sessionStorage?.removeItem(CHUNK_RELOAD_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      return mod;
    } catch (firstError) {
      if (!isDynamicImportError(firstError)) {
        throw firstError;
      }

      // Brief delay then single in-place retry for transient dev rebuilds / flaky networks
      await new Promise((resolve) => setTimeout(resolve, 350));

      try {
        const mod = await factory();
        try {
          window.sessionStorage?.removeItem(CHUNK_RELOAD_STORAGE_KEY);
        } catch {
          // ignore storage errors
        }
        return mod;
      } catch (retryError) {
        if (tryOnceChunkReload()) {
          // Keep Suspense pending while browser reloads cleanly
          return new Promise<{ default: T }>(() => {});
        }
        throw retryError;
      }
    }
  });
}
