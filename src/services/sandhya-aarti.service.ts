/**
 * Sandhya Aarti Service
 * - Fetches /sandhya-aarti-catalog.json (CMS versioned JSON)
 * - Mirrors catalog into IndexedDB (PWA_STORES.KV_STATE) for guaranteed offline access
 * - Gracefully falls back to IndexedDB cache -> bundled defaults (never blank/broken)
 * - Manages optional audio caching in sutrasparsh-audio-v1
 * - Manages smart evening reminder config + SW notification trigger
 * - Tracks playback health metrics (starts, >=80% completions, fallbacks, errors, evening streak)
 */

import type {
  SandhyaAartiCatalogFile,
  SandhyaAartiItem,
  SandhyaPlaybackTelemetry,
  SandhyaReminderConfig,
} from "../types/sandhyaAarti";
import {
  DEFAULT_SANDHYA_AARTI_CATALOG,
  DEFAULT_SANDHYA_REMINDER_CONFIG,
} from "../data/sandhyaAartiDefaults";
import {
  computeNextSandhyaReminder,
  getLocalDateKey,
  validateAartiCatalog,
} from "../utils/sandhyaAartiEngine";
import { PWA_STORES, idbGet, idbPut as idbSet } from "./pwa-idb.service";
import { soundEngine } from "../utils/audio";

export const SANDHYA_AARTI_IDB_KEY = "sandhya_aarti_catalog_v1";
export const SANDHYA_OFFLINE_SAVED_KEY = "sutrasparsh_sandhya_aarti_saved_ids_v1";
export const SANDHYA_REMINDER_STORAGE_KEY = "sutrasparsh_sandhya_aarti_reminder_v1";
export const SANDHYA_TELEMETRY_STORAGE_KEY = "sutrasparsh_sandhya_aarti_telemetry_v1";
export const SANDHYA_AUDIO_CACHE_BUCKET = "sutrasparsh-audio-v1";

const DEFAULT_TELEMETRY: SandhyaPlaybackTelemetry = {
  totalStarts: 0,
  totalCompletions: 0,
  totalFallbacks: 0,
  totalErrors: 0,
  lastPlayedAartiId: null,
  lastPlayedAt: null,
  eveningStreakDays: 0,
  lastStreakDateKey: null,
};

function getSafeStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export async function loadSandhyaAartiCatalog(): Promise<{
  catalog: SandhyaAartiCatalogFile;
  source: "network" | "idb-cache" | "bundled-default";
}> {
  if (typeof fetch !== "undefined") {
    try {
      const res = await fetch("/sandhya-aarti-catalog.json", { cache: "no-store" });
      if (res.ok) {
        const contentType = res.headers.get("content-type") || "";
        if (!contentType.includes("text/html")) {
          const data = (await res.json()) as SandhyaAartiCatalogFile;
          if (validateAartiCatalog(data).valid) {
            void idbSet(PWA_STORES.KV_STATE, SANDHYA_AARTI_IDB_KEY, data);
            return { catalog: data, source: "network" };
          }
        }
      }
    } catch {
      // Fall through to IndexedDB offline cache
    }
  }

  try {
    const cached = await idbGet<SandhyaAartiCatalogFile>(
      PWA_STORES.KV_STATE,
      SANDHYA_AARTI_IDB_KEY
    );
    if (cached && validateAartiCatalog(cached).valid) {
      return { catalog: cached, source: "idb-cache" };
    }
  } catch {
    // Fall through to bundled default
  }

  return { catalog: DEFAULT_SANDHYA_AARTI_CATALOG, source: "bundled-default" };
}

export function getSavedOfflineAartiIds(): string[] {
  const storage = getSafeStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(SANDHYA_OFFLINE_SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : [];
  } catch {
    return [];
  }
}

export async function saveAartiOffline(aarti: SandhyaAartiItem): Promise<{
  savedText: boolean;
  savedAudio: boolean;
  audioNote?: string;
}> {
  const storage = getSafeStorage();
  const ids = new Set(getSavedOfflineAartiIds());
  ids.add(aarti.id);
  if (storage) {
    try {
      storage.setItem(SANDHYA_OFFLINE_SAVED_KEY, JSON.stringify(Array.from(ids)));
    } catch {
      // ignore storage quota errors
    }
  }

  await idbSet(PWA_STORES.KV_STATE, `sandhya_aarti_item_${aarti.id}`, aarti);

  let savedAudio = false;
  let audioNote: string | undefined;
  if (aarti.audioUrl && aarti.audioUrl.trim() && typeof caches !== "undefined") {
    try {
      const cache = await caches.open(SANDHYA_AUDIO_CACHE_BUCKET);
      const res = await fetch(aarti.audioUrl, { mode: "cors" });
      if (res.ok) {
        await cache.put(aarti.audioUrl, res.clone());
        savedAudio = true;
      } else {
        audioNote = `Audio cache skipped (HTTP ${res.status}); lyrics saved offline.`;
      }
    } catch {
      audioNote = "Audio download unavailable offline; lyrics saved for reading.";
    }
  } else {
    audioNote = "Lyrics saved offline. Guided Chanting & Tanpura work without downloads.";
  }

  return { savedText: true, savedAudio, audioNote };
}

export function removeOfflineAarti(aartiId: string): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    const next = getSavedOfflineAartiIds().filter((id) => id !== aartiId);
    storage.setItem(SANDHYA_OFFLINE_SAVED_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

// ---------------------------------------------------------------------------
// Evening Reminder Persistence & Notification Dispatch
// ---------------------------------------------------------------------------

export function getSandhyaReminderConfig(): SandhyaReminderConfig {
  const storage = getSafeStorage();
  if (!storage) return { ...DEFAULT_SANDHYA_REMINDER_CONFIG };
  try {
    const raw = storage.getItem(SANDHYA_REMINDER_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SANDHYA_REMINDER_CONFIG };
    const parsed = JSON.parse(raw) as Partial<SandhyaReminderConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      time: typeof parsed.time === "string" ? parsed.time : DEFAULT_SANDHYA_REMINDER_CONFIG.time,
      days:
        Array.isArray(parsed.days) && parsed.days.length > 0
          ? parsed.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
          : [...DEFAULT_SANDHYA_REMINDER_CONFIG.days],
      soundEnabled:
        typeof parsed.soundEnabled === "boolean"
          ? parsed.soundEnabled
          : DEFAULT_SANDHYA_REMINDER_CONFIG.soundEnabled,
      pushEnabled:
        typeof parsed.pushEnabled === "boolean"
          ? parsed.pushEnabled
          : DEFAULT_SANDHYA_REMINDER_CONFIG.pushEnabled,
      lastTriggeredDateKey:
        typeof parsed.lastTriggeredDateKey === "string" ? parsed.lastTriggeredDateKey : null,
    };
  } catch {
    return { ...DEFAULT_SANDHYA_REMINDER_CONFIG };
  }
}

export function saveSandhyaReminderConfig(config: SandhyaReminderConfig): SandhyaReminderConfig {
  const storage = getSafeStorage();
  if (storage) {
    try {
      storage.setItem(SANDHYA_REMINDER_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore
    }
  }
  return config;
}

export function getSandhyaNotificationPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export async function requestSandhyaNotificationPermission(): Promise<
  NotificationPermission | "unsupported"
> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function triggerSandhyaReminderNotification(options?: {
  reason?: "scheduled" | "test";
  aartiTitle?: string;
}): Promise<boolean> {
  const title = "SutraSparsh • संध्या आरती";
  const body = options?.aartiTitle
    ? `Evening Sandhya time — begin ${options.aartiTitle}.`
    : "Dusk stillness awaits. Begin your evening Sandhya Aarti with calm breath.";

  const config = getSandhyaReminderConfig();
  if (config.soundEnabled) {
    try {
      soundEngine.playTempleBell?.();
    } catch {
      // ignore audio unlock errors
    }
  }

  if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg?.active) {
        reg.active.postMessage({
          type: "SHOW_ALARM_NOTIFICATION",
          title,
          body,
          tag: "sutrasparsh-sandhya-aarti",
          url: "/sandhya-aarti?reminder=1",
          snoozeMinutes: 10,
          reason: options?.reason || "test",
        });
        return true;
      }
    } catch {
      // Fallback to Notification API directly
    }
  }

  if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, { body, tag: "sutrasparsh-sandhya-aarti" });
      return true;
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * Lightweight browser scheduler check (called safely by client lifecycle).
 */
export function isSandhyaReminderDueNow(config: SandhyaReminderConfig, now: Date = new Date()): boolean {
  if (!config.enabled) return false;
  const todayKey = getLocalDateKey(now);
  if (config.lastTriggeredDateKey === todayKey) return false;
  if (!config.days.includes(now.getDay())) return false;
  const match = config.time.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return false;
  return now.getHours() === Number(match[1]) && now.getMinutes() === Number(match[2]);
}

export function getNextReminderLabel(config: SandhyaReminderConfig, now: Date = new Date()): string | null {
  const next = computeNextSandhyaReminder(config, now);
  if (!next) return null;
  try {
    return next.toLocaleString(undefined, {
      weekday: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return next.toISOString();
  }
}

// ---------------------------------------------------------------------------
// Playback Health Telemetry & Evening Streak
// ---------------------------------------------------------------------------

export function getSandhyaTelemetry(): SandhyaPlaybackTelemetry {
  const storage = getSafeStorage();
  if (!storage) return { ...DEFAULT_TELEMETRY };
  try {
    const raw = storage.getItem(SANDHYA_TELEMETRY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TELEMETRY };
    return { ...DEFAULT_TELEMETRY, ...(JSON.parse(raw) as Partial<SandhyaPlaybackTelemetry>) };
  } catch {
    return { ...DEFAULT_TELEMETRY };
  }
}

function writeTelemetry(next: SandhyaPlaybackTelemetry): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(SANDHYA_TELEMETRY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function recordSandhyaEvent(
  event: "start" | "complete" | "fallback" | "error",
  aartiId: string,
  now: Date = new Date()
): SandhyaPlaybackTelemetry {
  const current = getSandhyaTelemetry();
  const next: SandhyaPlaybackTelemetry = {
    ...current,
    lastPlayedAartiId: aartiId,
    lastPlayedAt: now.toISOString(),
  };

  if (event === "start") {
    next.totalStarts += 1;
  } else if (event === "fallback") {
    next.totalFallbacks += 1;
  } else if (event === "error") {
    next.totalErrors += 1;
  } else if (event === "complete") {
    next.totalCompletions += 1;
    const todayKey = getLocalDateKey(now);
    if (current.lastStreakDateKey !== todayKey) {
      const yesterday = new Date(now.getTime());
      yesterday.setDate(yesterday.getDate() - 1);
      const yKey = getLocalDateKey(yesterday);
      next.eveningStreakDays = current.lastStreakDateKey === yKey ? current.eveningStreakDays + 1 : 1;
      next.lastStreakDateKey = todayKey;
    }
  }

  writeTelemetry(next);
  return next;
}

/**
 * Probes an optional audio URL from Admin CMS to verify availability.
 */
export async function probeAudioUrlHealth(audioUrl?: string): Promise<{
  ok: boolean;
  status?: number;
  message: string;
}> {
  if (!audioUrl || !audioUrl.trim()) {
    return {
      ok: true,
      message: "No external audio URL set — using built-in Guided Chanting + Tanpura mode.",
    };
  }
  try {
    const res = await fetch(audioUrl, { method: "HEAD" });
    if (res.ok) {
      return { ok: true, status: res.status, message: `Reachable (HTTP ${res.status}).` };
    }
    return {
      ok: false,
      status: res.status,
      message: `Unreachable (HTTP ${res.status}) — fallback mode will protect devotees.`,
    };
  } catch {
    return {
      ok: false,
      message: "Network/CORS probe failed — verify HTTPS CDN headers.",
    };
  }
}
