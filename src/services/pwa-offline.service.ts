/**
 * SutraSparsh Offline Storage, Downloadable Pack Manager & Sync Queue Service
 * - Manages explicit CacheStorage bucket `sutrasparsh-audio-v1`
 * - Reports live usage via `navigator.storage.estimate()`
 * - Queues offline mutations in IndexedDB and flushes on `online` events
 */

import { AUTHENTIC_AUDIO_TRACKS } from "../data/audioTracks";
import { VERSES_DATABASE } from "../data/scriptureCorpus";
import {
  PWA_STORES,
  idbClear,
  idbDelete,
  idbGetAll,
  idbPut,
  type DownloadedPackRecord,
  type OfflineSyncMutation,
} from "./pwa-idb.service";

export const OFFLINE_AUDIO_CACHE_NAME = "sutrasparsh-audio-v1";
export const OFFLINE_QUEUE_EVENT = "sutrasparsh:offline_queue_changed";
export const OFFLINE_PACKS_EVENT = "sutrasparsh:offline_packs_changed";

export interface OfflinePackDefinition {
  id: string;
  title: string;
  sanskritTitle: string;
  description: string;
  estimatedLabel: string;
  verseIds: string[];
  trackIds: string[];
}

export const OFFLINE_AUDIO_PACKS: OfflinePackDefinition[] = [
  {
    id: "gita-essentials",
    title: "Bhagavad Gītā Essentials",
    sanskritTitle: "गीता सार संग्रह",
    description: "Core Karma & Equanimity shlokas with commentary and offline chant metadata.",
    estimatedLabel: "~180 KB text & metadata",
    verseIds: ["bg_2_47", "bg_2_70", "bg_3_19", "bg_9_22"],
    trackIds: ["bg_2_47", "bg_2_70", "bg_3_19", "bg_9_22"],
  },
  {
    id: "upanishad-meditations",
    title: "Upaniṣadic Stillness",
    sanskritTitle: "उपनिषद् ध्यान संग्रह",
    description: "Īśa, Māṇḍūkya & Yoga Sūtra contemplative verses ready for airplane mode.",
    estimatedLabel: "~140 KB text & metadata",
    verseIds: ["ys_1_2", "isha_1", "mandukya_7", "vc_1"],
    trackIds: ["ys_1_2", "isha_1", "mandukya_7", "vc_1"],
  },
  {
    id: "daily-mantras",
    title: "Sacred Daily Mantras",
    sanskritTitle: "नित्य मन्त्र पाठ",
    description: "Gāyatrī, Mahāmṛtyuñjaya & Advaita opening invocations for offline sadhana.",
    estimatedLabel: "~110 KB text & metadata",
    verseIds: ["ag_1_1", "gayatri_1", "mrityunjaya_1"],
    trackIds: ["ag_1_1", "gayatri_1", "mrityunjaya_1"],
  },
];

export interface StorageEstimateInfo {
  supported: boolean;
  usedBytes: number;
  quotaBytes: number;
  usedMB: string;
  quotaMB: string;
  percentUsed: number;
}

function emitEvent(name: string, detail?: unknown): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(name, { detail }));
  }
}

export async function estimateStorage(): Promise<StorageEstimateInfo> {
  if (
    typeof navigator === "undefined" ||
    !navigator.storage ||
    typeof navigator.storage.estimate !== "function"
  ) {
    return {
      supported: false,
      usedBytes: 0,
      quotaBytes: 0,
      usedMB: "0.0",
      quotaMB: "0.0",
      percentUsed: 0,
    };
  }

  try {
    const est = await navigator.storage.estimate();
    const usedBytes = Math.max(0, Number(est.usage || 0));
    const quotaBytes = Math.max(0, Number(est.quota || 0));
    const usedMB = (usedBytes / (1024 * 1024)).toFixed(usedBytes < 1024 * 1024 ? 2 : 1);
    const quotaMB = (quotaBytes / (1024 * 1024)).toFixed(0);
    const percentUsed =
      quotaBytes > 0 ? Math.min(100, Math.round((usedBytes / quotaBytes) * 1000) / 10) : 0;

    return {
      supported: true,
      usedBytes,
      quotaBytes,
      usedMB,
      quotaMB,
      percentUsed,
    };
  } catch {
    return {
      supported: false,
      usedBytes: 0,
      quotaBytes: 0,
      usedMB: "0.0",
      quotaMB: "0.0",
      percentUsed: 0,
    };
  }
}

export async function listDownloadedPacks(): Promise<DownloadedPackRecord[]> {
  return idbGetAll<DownloadedPackRecord>(PWA_STORES.AUDIO_PACKS);
}

export async function downloadAudioPack(
  pack: OfflinePackDefinition
): Promise<DownloadedPackRecord> {
  let byteSize = 0;

  // Snapshot verse payloads + track metadata into dedicated CacheStorage bucket
  const payload = {
    packId: pack.id,
    title: pack.title,
    downloadedAt: new Date().toISOString(),
    verses: pack.verseIds
      .map((id) => VERSES_DATABASE[id])
      .filter(Boolean),
    tracks: pack.trackIds
      .map((id) => AUTHENTIC_AUDIO_TRACKS[id])
      .filter(Boolean),
  };

  const jsonBody = JSON.stringify(payload);
  byteSize += new TextEncoder().encode(jsonBody).byteLength;

  if (typeof caches !== "undefined") {
    const cache = await caches.open(OFFLINE_AUDIO_CACHE_NAME);
    const virtualUrl = `/__offline_pack__/${encodeURIComponent(pack.id)}.json`;
    await cache.put(
      virtualUrl,
      new Response(jsonBody, {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "X-Offline-Pack": pack.id,
        },
      })
    );

    // Fetch & store any real audio stream URLs attached to tracks into sutrasparsh-audio-v1
    for (const trackId of pack.trackIds) {
      const track = AUTHENTIC_AUDIO_TRACKS[trackId];
      if (!track?.audioUrl) continue;
      try {
        const res = await fetch(track.audioUrl, { mode: "cors" });
        if (res.ok) {
          const clone = res.clone();
          const buf = await clone.arrayBuffer();
          byteSize += buf.byteLength;
          await cache.put(track.audioUrl, res);
        }
      } catch {
        // Gracefully continue so bundled text/metadata stays available offline
      }
    }
  }

  const record: DownloadedPackRecord = {
    id: pack.id,
    title: pack.title,
    sanskritTitle: pack.sanskritTitle,
    trackIds: pack.trackIds,
    verseIds: pack.verseIds,
    byteSize,
    downloadedAt: new Date().toISOString(),
    version: 1,
  };

  await idbPut(PWA_STORES.AUDIO_PACKS, pack.id, record);
  emitEvent(OFFLINE_PACKS_EVENT, { action: "downloaded", packId: pack.id });
  return record;
}

export async function removeAudioPack(packId: string): Promise<void> {
  const packs = await listDownloadedPacks();
  const target = packs.find((p) => p.id === packId);

  if (typeof caches !== "undefined") {
    const cache = await caches.open(OFFLINE_AUDIO_CACHE_NAME);
    await cache.delete(`/__offline_pack__/${encodeURIComponent(packId)}.json`);
    if (target) {
      for (const trackId of target.trackIds) {
        const track = AUTHENTIC_AUDIO_TRACKS[trackId];
        if (track?.audioUrl) {
          await cache.delete(track.audioUrl);
        }
      }
    }
  }

  await idbDelete(PWA_STORES.AUDIO_PACKS, packId);
  emitEvent(OFFLINE_PACKS_EVENT, { action: "removed", packId });
}

export async function clearAllOfflineDownloads(): Promise<void> {
  if (typeof caches !== "undefined") {
    await caches.delete(OFFLINE_AUDIO_CACHE_NAME).catch(() => {});
  }
  await idbClear(PWA_STORES.AUDIO_PACKS);

  if (typeof navigator !== "undefined" && navigator.serviceWorker?.controller) {
    navigator.serviceWorker.controller.postMessage({ type: "CLEAR_AUDIO_PACK" });
  }

  emitEvent(OFFLINE_PACKS_EVENT, { action: "cleared" });
}

/**
 * Mirror critical user state into IndexedDB alongside localStorage.
 */
export async function mirrorStateToIdb<T>(
  storeName: typeof PWA_STORES.BOOKMARKS | typeof PWA_STORES.KV_STATE | typeof PWA_STORES.STREAKS | typeof PWA_STORES.READING_PROGRESS,
  key: string,
  value: T
): Promise<void> {
  await idbPut(storeName, key, {
    value,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Offline Mutation Queue (Background Sync fallback for Safari/iOS + instant replay on `online`).
 */
export async function enqueueOfflineMutation(
  type: OfflineSyncMutation["type"],
  payload: Record<string, unknown>
): Promise<OfflineSyncMutation> {
  const mutation: OfflineSyncMutation = {
    id: `mut_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    type,
    payload,
    createdAt: new Date().toISOString(),
    attempts: 0,
  };
  await idbPut(PWA_STORES.SYNC_QUEUE, mutation.id, mutation);
  const count = await getPendingQueueCount();
  emitEvent(OFFLINE_QUEUE_EVENT, { count });
  return mutation;
}

export async function getPendingQueueCount(): Promise<number> {
  const items = await idbGetAll<OfflineSyncMutation>(PWA_STORES.SYNC_QUEUE);
  return items.length;
}

export async function getPendingMutations(): Promise<OfflineSyncMutation[]> {
  return idbGetAll<OfflineSyncMutation>(PWA_STORES.SYNC_QUEUE);
}

let flushInFlight = false;

export async function flushOfflineQueue(
  handler?: (mutation: OfflineSyncMutation) => Promise<boolean>
): Promise<{ flushed: number; remaining: number }> {
  if (flushInFlight) {
    return { flushed: 0, remaining: await getPendingQueueCount() };
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { flushed: 0, remaining: await getPendingQueueCount() };
  }

  flushInFlight = true;
  let flushed = 0;

  try {
    const queue = await getPendingMutations();
    for (const item of queue) {
      let ok = true;
      if (handler) {
        try {
          ok = await handler(item);
        } catch {
          ok = false;
        }
      }

      if (ok) {
        await idbDelete(PWA_STORES.SYNC_QUEUE, item.id);
        flushed++;
      } else {
        const nextAttempts = item.attempts + 1;
        if (nextAttempts >= 5) {
          await idbDelete(PWA_STORES.SYNC_QUEUE, item.id);
        } else {
          await idbPut(PWA_STORES.SYNC_QUEUE, item.id, {
            ...item,
            attempts: nextAttempts,
          });
        }
      }
    }
  } finally {
    flushInFlight = false;
  }

  const remaining = await getPendingQueueCount();
  emitEvent(OFFLINE_QUEUE_EVENT, { count: remaining, flushed });
  return { flushed, remaining };
}

let onlineListenerRegistered = false;

export function registerOfflineQueueAutoFlush(
  handler?: (mutation: OfflineSyncMutation) => Promise<boolean>
): void {
  if (typeof window === "undefined" || onlineListenerRegistered) return;
  onlineListenerRegistered = true;

  window.addEventListener("online", () => {
    void flushOfflineQueue(handler);
  });

  if (typeof navigator !== "undefined" && navigator.onLine) {
    void flushOfflineQueue(handler);
  }
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
