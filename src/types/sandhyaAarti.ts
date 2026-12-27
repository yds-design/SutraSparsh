/**
 * Sandhya Aarti Domain Type Definitions
 * Supports synchronized lyrics, managed CDN audio URLs with resilient fallback,
 * offline caching, evening reminder scheduling, and Admin CMS versioning.
 */

export type AartiStatus = "published" | "draft";
export type AartiPlaybackSpeed = 0.75 | 0.85 | 1 | 1.25;
export type AartiRepeatMode = 1 | 3 | 11;
export type AartiMeaningLang = "en" | "hi";
export type AartiFontScale = "sm" | "md" | "lg";

export interface AartiStanza {
  id: string;
  index: number;
  startSec: number;
  endSec: number;
  devanagari: string;
  transliteration: string;
  meaningEn: string;
  meaningHi: string;
}

export interface SandhyaAartiItem {
  id: string;
  slug: string;
  titleEn: string;
  titleHi: string;
  titleSa: string;
  deityTradition: string;
  durationSeconds: number;
  /** Optional managed HTTPS CDN/object storage audio URL (mp3/m4a/ogg). */
  audioUrl?: string;
  /** Optional video URL reserved for future phases. */
  videoUrl?: string;
  recommendedWindow: string;
  defaultSpeed: AartiPlaybackSpeed;
  tanpuraRecommended: boolean;
  status: AartiStatus;
  version: string;
  updatedAt: string;
  summaryEn: string;
  summaryHi: string;
  stanzas: AartiStanza[];
}

export interface SandhyaAartiCatalogFile {
  version: string;
  updatedAt: string;
  sourceNote: string;
  aartis: SandhyaAartiItem[];
}

export interface SandhyaReminderConfig {
  enabled: boolean;
  /** 24-hour local HH:MM time string (e.g. "18:30") */
  time: string;
  /** Allowed weekdays: 0 = Sun ... 6 = Sat */
  days: number[];
  soundEnabled: boolean;
  pushEnabled: boolean;
  lastTriggeredDateKey: string | null;
}

export interface SandhyaPlaybackTelemetry {
  totalStarts: number;
  totalCompletions: number;
  totalFallbacks: number;
  totalErrors: number;
  lastPlayedAartiId: string | null;
  lastPlayedAt: string | null;
  eveningStreakDays: number;
  lastStreakDateKey: string | null;
}

export interface AartiValidationResult {
  valid: boolean;
  errors: string[];
}
