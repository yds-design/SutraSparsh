import type {
  AartiPlaybackSpeed,
  AartiStanza,
  AartiValidationResult,
  SandhyaAartiCatalogFile,
  SandhyaAartiItem,
  SandhyaReminderConfig,
} from "../types/sandhyaAarti";
import { buildPublicUrl } from "../config/domains";

export const ALLOWED_PLAYBACK_SPEEDS: ReadonlyArray<AartiPlaybackSpeed> = [0.75, 0.85, 1, 1.25];
export const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
export const COMPLETION_THRESHOLD_RATIO = 0.8;

/**
 * Formats seconds cleanly as M:SS (e.g., 95 -> "1:35").
 */
export function formatDuration(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

/**
 * Clamps playback speed to supported calm listening steps.
 */
export function clampPlaybackSpeed(raw: number): AartiPlaybackSpeed {
  if (raw <= 0.78) return 0.75;
  if (raw <= 0.92) return 0.85;
  if (raw <= 1.12) return 1;
  return 1.25;
}

/**
 * Returns the index of the currently active synchronized stanza for a playback position.
 */
export function findActiveStanzaIndex(stanzas: AartiStanza[], currentTimeSec: number): number {
  if (!Array.isArray(stanzas) || stanzas.length === 0) return -1;
  const t = Number.isFinite(currentTimeSec) ? Math.max(0, currentTimeSec) : 0;

  for (let i = 0; i < stanzas.length; i++) {
    const s = stanzas[i];
    const isLast = i === stanzas.length - 1;
    if (t >= s.startSec && (t < s.endSec || (isLast && t <= s.endSec + 1))) {
      return i;
    }
  }
  if (t >= stanzas[stanzas.length - 1].endSec) {
    return stanzas.length - 1;
  }
  return 0;
}

/**
 * Detects whether a given UTC timestamp falls inside the peak Sandhya Aarti window
 * (17:30 – 20:30 IST / UTC+05:30).
 */
export function isPeakSandhyaWindow(nowMs: number): boolean {
  const ist = new Date(nowMs + IST_OFFSET_MS);
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  return minutes >= 17 * 60 + 30 && minutes <= 20 * 60 + 30;
}

/**
 * Computes completion percentage and whether the BRD's 80% completion KPI is reached.
 */
export function computeCompletionMetrics(
  playedSeconds: number,
  durationSeconds: number
): { percentage: number; isCompleted: boolean } {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return { percentage: 0, isCompleted: false };
  }
  const safePlayed = Math.max(0, Math.min(durationSeconds, playedSeconds));
  const ratio = safePlayed / durationSeconds;
  return {
    percentage: Math.round(ratio * 100),
    isCompleted: ratio >= COMPLETION_THRESHOLD_RATIO,
  };
}

/**
 * Computes the next scheduled Sandhya Aarti reminder Date in local time.
 */
export function computeNextSandhyaReminder(
  config: SandhyaReminderConfig,
  now: Date = new Date()
): Date | null {
  if (!config.enabled || !Array.isArray(config.days) || config.days.length === 0) {
    return null;
  }
  const match = config.time.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;

  for (let offsetDays = 0; offsetDays <= 7; offsetDays++) {
    const candidate = new Date(now.getTime());
    candidate.setDate(now.getDate() + offsetDays);
    candidate.setHours(hour, minute, 0, 0);
    if (candidate.getTime() > now.getTime() && config.days.includes(candidate.getDay())) {
      return candidate;
    }
  }
  return null;
}

/**
 * Returns local YYYY-MM-DD key for evening streak / reminder deduplication.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Validates that an external audio URL is safe HTTPS (or empty string / same-origin relative path).
 */
export function isSafeAudioUrl(url?: string): boolean {
  if (!url || !url.trim()) return true;
  const trimmed = url.trim();
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Validates a Sandhya Aarti CMS JSON catalog before import or publication.
 */
export function validateAartiCatalog(data: unknown): AartiValidationResult {
  const errors: string[] = [];
  if (!data || typeof data !== "object") {
    return { valid: false, errors: ["Catalog JSON must be an object."] };
  }
  const obj = data as Partial<SandhyaAartiCatalogFile>;
  if (!Array.isArray(obj.aartis) || obj.aartis.length === 0) {
    errors.push("`aartis` must be a non-empty array.");
    return { valid: false, errors };
  }

  const seenIds = new Set<string>();
  obj.aartis.forEach((a: SandhyaAartiItem, idx: number) => {
    const label = a?.id || `index ${idx}`;
    if (!a?.id || !a?.slug) {
      errors.push(`Aarti at ${label} requires both id and slug.`);
    } else if (seenIds.has(a.id)) {
      errors.push(`Duplicate Aarti id '${a.id}'.`);
    } else {
      seenIds.add(a.id);
    }

    if (!a?.titleEn || !a?.titleHi) {
      errors.push(`Aarti '${label}' requires titleEn and titleHi.`);
    }
    if (!isSafeAudioUrl(a?.audioUrl)) {
      errors.push(`Aarti '${label}' audioUrl must be HTTPS or empty.`);
    }
    if (!Number.isFinite(a?.durationSeconds) || a.durationSeconds <= 0) {
      errors.push(`Aarti '${label}' durationSeconds must be a positive number.`);
    }
    if (!Array.isArray(a?.stanzas) || a.stanzas.length === 0) {
      errors.push(`Aarti '${label}' must include at least one stanza.`);
      return;
    }
    a.stanzas.forEach((st, sIdx) => {
      if (!st?.devanagari || !st?.transliteration || !st?.meaningEn || !st?.meaningHi) {
        errors.push(`Aarti '${label}' stanza ${sIdx + 1} is missing lyrics or meaning.`);
      }
      if (st.endSec < st.startSec) {
        errors.push(`Aarti '${label}' stanza ${sIdx + 1} has endSec < startSec.`);
      }
    });
  });

  return { valid: errors.length === 0, errors };
}

/**
 * Resolves a single Aarti by slug/id (respecting published filter unless includeDrafts is true).
 */
export function findAartiBySlug(
  catalog: SandhyaAartiCatalogFile,
  slug?: string | null,
  includeDrafts = false
): SandhyaAartiItem | null {
  const pool = includeDrafts
    ? catalog.aartis
    : catalog.aartis.filter((a) => a.status === "published");
  if (pool.length === 0) return null;
  if (!slug || !slug.trim()) return pool[0];
  const normalized = slug.trim().toLowerCase();
  return (
    pool.find((a) => a.slug.toLowerCase() === normalized || a.id.toLowerCase() === normalized) ||
    null
  );
}

/**
 * Builds canonical share URL for a Sandhya Aarti on sutrasparsh.in or sutrasparsh.com.
 */
export function buildAartiShareUrl(slug: string, rawHostname?: string): string {
  return buildPublicUrl(`/sandhya-aarti/${encodeURIComponent(slug)}`, rawHostname);
}

export function serializeAartiJson(payload: unknown): string {
  return JSON.stringify(payload, null, 2) + "\n";
}
