import type {
  EffectiveFestival,
  FestivalCalendarFile,
  FestivalConfigFile,
  FestivalDensity,
  FestivalEntry,
  FestivalOverride,
  FestivalStatus,
  FestivalTheme,
  FestivalValidationResult,
} from "../types/festival";

export const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
export const DISMISSAL_STORAGE_PREFIX = "sutrasparsh:festival-dismissed:";

export const ALLOWED_FESTIVAL_THEMES: ReadonlyArray<FestivalTheme> = [
  "kites",
  "mustard-petals",
  "moonlight-motes",
  "gulal-puffs",
  "hibiscus-petals",
  "saffron-sparks",
  "rakhi-threads",
  "peacock-tones",
  "marigold-petals",
  "marigold-red-petals",
  "diya-glow",
];

export const DENSITY_PARTICLE_COUNTS: Record<FestivalDensity, number> = {
  low: 15,
  medium: 30,
  high: 50,
};

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
}

/**
 * Parses an ISO-8601 timestamp (expects explicit timezone offset such as +05:30).
 * Returns NaN if invalid or missing explicit timezone designator.
 */
export function parseIstIso(iso?: string): number {
  if (!iso || typeof iso !== "string") return Number.NaN;
  const trimmed = iso.trim();
  const hasOffset = /(Z|[+-]\d{2}:\d{2})$/.test(trimmed);
  if (!hasOffset) return Number.NaN;
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/**
 * Resolves the calendar year in IST (Asia/Kolkata, UTC+05:30).
 */
export function getIstYear(nowMs: number): number {
  const istDate = new Date(nowMs + IST_OFFSET_MS);
  return istDate.getUTCFullYear();
}

/**
 * Formats a concise human-readable tithi line for the festival badge.
 * Examples: "Kartika Amavasya", "Phalguna Krishna Chaturdashi", "Sun enters Makara".
 */
export function getTithiDisplayLine(entry: FestivalEntry): string {
  if (entry.paksha === "Solar") {
    return entry.tithi;
  }
  if (entry.tithi.toLowerCase().includes("amavasya") || entry.tithi.toLowerCase().includes("purnima")) {
    return `${entry.maas} ${entry.tithi}`;
  }
  return `${entry.maas} ${entry.paksha} ${entry.tithi}`;
}

/**
 * Formats Purnimanta and Amanta comparison label when month names differ.
 */
export function getDualCalendarTithiLabel(entry: FestivalEntry): {
  purnimanta: string;
  amanta: string | null;
} {
  const purnimanta = getTithiDisplayLine(entry);
  if (!entry.maasAmanta || entry.maasAmanta === entry.maas || entry.paksha === "Solar") {
    return { purnimanta, amanta: null };
  }
  const suffix =
    entry.tithi.toLowerCase().includes("amavasya") || entry.tithi.toLowerCase().includes("purnima")
      ? entry.tithi
      : `${entry.paksha} ${entry.tithi}`;
  return {
    purnimanta,
    amanta: `${entry.maasAmanta} ${suffix}`,
  };
}

/**
 * Merges a festival entry with optional config overrides from /festival-config.json.
 */
export function applyFestivalOverride(
  entry: FestivalEntry,
  config: FestivalConfigFile,
  override?: FestivalOverride
): EffectiveFestival & { isDisabled: boolean } {
  const resolvedStartAt =
    override?.startAt && Number.isFinite(parseIstIso(override.startAt))
      ? override.startAt
      : entry.startAt;
  const resolvedEndAt =
    override?.endAt && Number.isFinite(parseIstIso(override.endAt))
      ? override.endAt
      : entry.endAt;

  const baseDensity: FestivalDensity = override?.density || config.density || "medium";
  const effectiveDensity: FestivalDensity = entry.calmObservance ? "low" : baseDensity;
  const effectiveShowBadge =
    typeof override?.showBadge === "boolean" ? override.showBadge : config.showBadge !== false;
  const isDisabled = config.enabled === false || override?.enabled === false;

  return {
    ...entry,
    startAt: resolvedStartAt,
    endAt: resolvedEndAt,
    greeting: {
      en: override?.greeting?.en?.trim() || entry.greeting.en,
      hi: override?.greeting?.hi?.trim() || entry.greeting.hi,
    },
    effectiveDensity,
    effectiveShowBadge,
    isDisabled,
  };
}

/**
 * Computes the lifecycle status of a festival entry at a given timestamp.
 */
export function resolveFestivalStatus(
  entry: FestivalEntry,
  config: FestivalConfigFile,
  nowMs: number
): FestivalStatus {
  const override = config.overrides?.[entry.id];
  if (config.enabled === false || override?.enabled === false) {
    return "Disabled";
  }
  if (!entry.verified) {
    return "Unverified";
  }
  const merged = applyFestivalOverride(entry, config, override);
  const startMs = parseIstIso(merged.startAt);
  const endMs = parseIstIso(merged.endAt);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) {
    return "Disabled";
  }
  if (nowMs < startMs) return "Scheduled";
  if (nowMs > endMs) return "Expired";
  return "Active";
}

/**
 * Selects the single active festival to display at `nowMs`.
 * Rules:
 *  - Global config.enabled must be true.
 *  - Missing calendar or empty festivals -> null.
 *  - Only verified: true entries may show.
 *  - Per-festival override enabled: false suppresses the festival.
 *  - Window check is inclusive: startAt <= nowMs <= endAt (IST offset respected).
 *  - If two windows overlap, the entry with the LATER startAt wins.
 */
export function selectActiveFestival(
  calendar: FestivalCalendarFile | null | undefined,
  config: FestivalConfigFile,
  nowMs: number
): EffectiveFestival | null {
  if (!calendar || !Array.isArray(calendar.festivals) || calendar.festivals.length === 0) {
    return null;
  }
  if (config.enabled === false) {
    return null;
  }

  const candidates: Array<{ festival: EffectiveFestival; startMs: number }> = [];

  for (const entry of calendar.festivals) {
    if (!entry.verified) continue;
    const override = config.overrides?.[entry.id];
    const merged = applyFestivalOverride(entry, config, override);
    if (merged.isDisabled) continue;

    const startMs = parseIstIso(merged.startAt);
    const endMs = parseIstIso(merged.endAt);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) continue;

    if (nowMs >= startMs && nowMs <= endMs) {
      const { isDisabled: _ignored, ...cleanFestival } = merged;
      candidates.push({ festival: cleanFestival, startMs });
    }
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    if (b.startMs !== a.startMs) return b.startMs - a.startMs;
    return b.festival.id.localeCompare(a.festival.id);
  });

  return candidates[0].festival;
}

/**
 * Resolves a local preview entry by id via `?festivalPreview=<id>`.
 * Matches exact id OR base slug prefix (e.g. `deepavali` matches `deepavali-2027`).
 * Ignores `verified` and time-window checks for local preview only.
 */
export function resolvePreviewFestival(
  calendar: FestivalCalendarFile | null | undefined,
  previewId: string | null | undefined,
  config: FestivalConfigFile
): EffectiveFestival | null {
  if (!calendar || !previewId || !previewId.trim()) return null;
  const query = previewId.trim().toLowerCase();

  const exact = calendar.festivals.find((f) => f.id.toLowerCase() === query);
  const partial =
    exact ||
    calendar.festivals.find((f) => f.id.toLowerCase().startsWith(`${query}-`)) ||
    calendar.festivals.find((f) => f.id.toLowerCase().includes(query));

  if (!partial) return null;

  const override = config.overrides?.[partial.id];
  const merged = applyFestivalOverride(partial, config, override);
  const { isDisabled: _ignored, ...cleanFestival } = merged;
  return {
    ...cleanFestival,
    isPreview: true,
  };
}

/**
 * Computes particle count honoring density presets, calm observances, and mobile viewport halving.
 * Desktop (>= 640px): low=15, medium=30, high=50.
 * Mobile (< 640px): half (rounded).
 * Calm observances (e.g. Maha Shivaratri): forced to low density.
 */
export function getParticleCount(
  density: FestivalDensity,
  viewportWidth: number,
  calmObservance = false
): number {
  const effectiveDensity: FestivalDensity = calmObservance ? "low" : density;
  const base = DENSITY_PARTICLE_COUNTS[effectiveDensity] ?? DENSITY_PARTICLE_COUNTS.medium;
  if (viewportWidth < 640) {
    return Math.round(base / 2);
  }
  return base;
}

/**
 * Per-festival dismissal key scoped to both `id` and `endAt`.
 * Changing either `id` or `endAt` (e.g. extending a window) surfaces the badge again.
 */
export function getDismissalStorageKey(id: string, endAt: string): string {
  return `${DISMISSAL_STORAGE_PREFIX}${id}:${endAt}`;
}

export function isFestivalDismissed(
  id: string,
  endAt: string,
  storage?: StorageLike | null
): boolean {
  const target = storage ?? getSafeLocalStorage();
  if (!target) return false;
  try {
    return target.getItem(getDismissalStorageKey(id, endAt)) === "1";
  } catch {
    return false;
  }
}

export function dismissFestival(
  id: string,
  endAt: string,
  storage?: StorageLike | null
): void {
  const target = storage ?? getSafeLocalStorage();
  if (!target) return;
  try {
    target.setItem(getDismissalStorageKey(id, endAt), "1");
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function getSafeLocalStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Validates a festival calendar JSON payload before importing or downloading.
 */
export function validateFestivalCalendar(data: unknown): FestivalValidationResult {
  const errors: string[] = [];
  if (!data || typeof data !== "object") {
    return { valid: false, errors: ["Calendar JSON must be an object."] };
  }
  const obj = data as Partial<FestivalCalendarFile>;
  if (typeof obj.year !== "number" || obj.year < 2024 || obj.year > 2100) {
    errors.push("`year` must be a valid four-digit number (2024–2100).");
  }
  if (!Array.isArray(obj.festivals)) {
    errors.push("`festivals` must be an array.");
    return { valid: false, errors };
  }

  const seenIds = new Set<string>();
  obj.festivals.forEach((f, idx) => {
    const label = f?.id || `index ${idx}`;
    if (!f?.id || typeof f.id !== "string") {
      errors.push(`Festival at ${label} is missing string 'id'.`);
    } else if (seenIds.has(f.id)) {
      errors.push(`Duplicate festival id '${f.id}'.`);
    } else {
      seenIds.add(f.id);
    }

    if (!f?.nameEn || !f?.nameHi) {
      errors.push(`Festival '${label}' requires both nameEn and nameHi.`);
    }
    if (!f?.greeting?.en || !f?.greeting?.hi) {
      errors.push(`Festival '${label}' requires respectful greeting.en and greeting.hi.`);
    }
    if (!f?.maas || !f?.tithi || !f?.paksha) {
      errors.push(`Festival '${label}' requires maas, paksha, and tithi labels.`);
    }
    if (!ALLOWED_FESTIVAL_THEMES.includes(f?.theme as FestivalTheme)) {
      errors.push(`Festival '${label}' uses unsupported theme '${String(f?.theme)}'.`);
    }
    const startMs = parseIstIso(f?.startAt);
    const endMs = parseIstIso(f?.endAt);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
      errors.push(`Festival '${label}' startAt/endAt must be ISO-8601 timestamps with +05:30 offset.`);
    } else if (endMs < startMs) {
      errors.push(`Festival '${label}' endAt cannot be earlier than startAt.`);
    }
    if (typeof f?.verified !== "boolean") {
      errors.push(`Festival '${label}' must include boolean 'verified'.`);
    }
  });

  return { valid: errors.length === 0, errors };
}

/**
 * Pretty-prints JSON for downloading and uploading to hosting /public/.
 */
export function serializeDownloadJson(payload: unknown): string {
  return JSON.stringify(payload, null, 2) + "\n";
}
