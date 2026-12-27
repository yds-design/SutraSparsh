/**
 * Panchang-driven Festival Overlay Type Definitions
 * Calendar Source of Truth: /festivals-<year>.json (New Delhi, IST +05:30)
 * Runtime Config: /festival-config.json
 */

export type FestivalDensity = "low" | "medium" | "high";

/**
 * Sacred-content compliant visual themes ONLY:
 * petals, light, colour, threads, and minimalist kites.
 * Never deity faces, Om, swastika, or mantra text.
 */
export type FestivalTheme =
  | "kites"
  | "mustard-petals"
  | "moonlight-motes"
  | "gulal-puffs"
  | "hibiscus-petals"
  | "saffron-sparks"
  | "rakhi-threads"
  | "peacock-tones"
  | "marigold-petals"
  | "marigold-red-petals"
  | "diya-glow";

export interface FestivalGreeting {
  en: string;
  hi: string;
}

export interface FestivalEntry {
  id: string;
  nameEn: string;
  nameHi: string;
  nameSa?: string;
  /** Purnimanta month name (or Solar basis, e.g., "Makara Sankranti") */
  maas: string;
  /** Amanta month name where it differs from Purnimanta */
  maasAmanta?: string;
  paksha: "Shukla" | "Krishna" | "Solar" | "Both";
  tithi: string;
  /** Human-readable canonical festival date (YYYY-MM-DD in IST) */
  festivalDate: string;
  /** ISO-8601 timestamp with +05:30 IST offset */
  startAt: string;
  /** ISO-8601 timestamp with +05:30 IST offset */
  endAt: string;
  theme: FestivalTheme;
  greeting: FestivalGreeting;
  source: string;
  verified: boolean;
  /** Calm observances (e.g. Maha Shivaratri) enforce low density and no celebratory bursts */
  calmObservance?: boolean;
  regionalNotes?: string;
}

export interface FestivalCalendarFile {
  year: number;
  region: string;
  timezone: "Asia/Kolkata";
  calendarSystem: "Purnimanta (with Amanta cross-reference)";
  note: string;
  lastReviewedAt?: string;
  festivals: FestivalEntry[];
}

export interface FestivalOverride {
  enabled?: boolean;
  startAt?: string;
  endAt?: string;
  greeting?: Partial<FestivalGreeting>;
  density?: FestivalDensity;
  showBadge?: boolean;
}

export interface FestivalConfigFile {
  version: string;
  enabled: boolean;
  density: FestivalDensity;
  showBadge: boolean;
  defaultYear?: number;
  overrides: Record<string, FestivalOverride>;
}

export type FestivalStatus =
  | "Active"
  | "Scheduled"
  | "Expired"
  | "Disabled"
  | "Unverified";

export interface EffectiveFestival extends FestivalEntry {
  effectiveDensity: FestivalDensity;
  effectiveShowBadge: boolean;
  isPreview?: boolean;
}

export interface FestivalValidationResult {
  valid: boolean;
  errors: string[];
}
