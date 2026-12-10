/**
 * SutraSparsh 108 Naam Jap — Domain Types (BRD & FRD Modules A–I)
 */

export type NaamDeityCategory =
  | "Ram"
  | "Krishna"
  | "Shiv"
  | "Hanuman"
  | "Durga"
  | "Gayatri"
  | "Ganesh"
  | "Vishnu";

export type NaamReviewStatus = "draft" | "pending_review" | "reviewed" | "unpublished";

export interface NaamEntry {
  id: string;
  deity: NaamDeityCategory;
  title: string;
  devanagari: string;
  transliteration: string;
  meaningEn: string;
  meaningHi: string;
  sourceLineage: string;
  chantText: string;
  languages: ("sa" | "hi" | "en")[];
  relatedPoojaTitle: string;
  relatedPoojaNote: string;
  panditSearchKeyword: string;
  panditRitualCategory: "Puja" | "Homa" | "Samskara" | "All";
  reviewStatus: NaamReviewStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  recommendedDurationSec?: number;
}

export interface JapActiveSession {
  naamId: string;
  count: number; // 0..108
  roundTarget: number; // Default 108
  startedLocalDate: string; // YYYY-MM-DD (attributed date for midnight safety)
  startedAt: string;
  lastTapAt: number; // epoch ms
  completedRoundsInSession: number;
  undoStack: number[]; // previous counts within current round
}

export interface JapDailyRecord {
  date: string; // YYYY-MM-DD in user's local timezone
  roundsCompleted: number;
  totalJaps: number;
  naamCounts: Record<string, number>;
  updatedAt: string;
}

export interface JapCounterPreferences {
  hapticsEnabled: boolean;
  stayAwakeEnabled: boolean; // Off by default per NFR battery note
  minTapIntervalMs: number; // Accidental-tap guard (default 250ms)
  tapLockEnabled: boolean;
  audioGuidedEnabled: boolean;
  audioGuidedIntervalMs: number;
  defaultNaamId: string;
  favouriteNaamIds: string[];
}

export interface JapStreakState {
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
  totalLifetimeJaps: number;
  totalLifetimeRounds: number;
  gracePauseUsedDates: string[]; // Max 1 grace pause per 30 days
  unlockedMilestones: number[]; // 7, 21, 40, 108
}

export type SankalpPurpose =
  | "Health & Wellbeing"
  | "New Home / Griha Pravesh"
  | "Naming / Samskara"
  | "Peace & Clarity"
  | "Gratitude / Vrat Completion"
  | "Family Harmony"
  | "Spiritual Growth";

export interface SankalpEntry {
  id: string;
  purpose: SankalpPurpose;
  /** Strictly private by default (AC-7). Never shared unless user explicitly opts in per enquiry. */
  privateNote: string;
  naamId: string;
  durationDays: number;
  targetRounds: number;
  completedRounds: number;
  startDate: string; // YYYY-MM-DD
  completedAt: string | null;
  status: "active" | "completed" | "archived";
  createdAt: string;
}

export interface JapReminderConfig {
  enabled: boolean;
  timeHHMM: string; // e.g. "06:30"
  daysOfWeek: number[]; // 0=Sun..6=Sat
  permissionState: "default" | "granted" | "denied" | "unsupported";
  lastInAppBannerDate: string | null;
  frequencyCapPerDay: number;
}

export type PanditFunnelTrigger =
  | "round_completed"
  | "streak_milestone"
  | "sankalp_purpose"
  | "auspicious_day"
  | "naam_detail_pooja";

export interface PanditFunnelPrompt {
  id: string;
  trigger: PanditFunnelTrigger;
  headline: string;
  body: string;
  ctaLabel: string;
  panditSearchKeyword: string;
  panditRitualCategory: "Puja" | "Homa" | "Samskara" | "All";
  sankalpId?: string;
  milestoneDay?: number;
}

export interface PanditFunnelState {
  sessionPromptShown: boolean;
  sessionDismissed: boolean;
  weeklyPromptTimestamps: string[]; // ISO timestamps within last 7 days
  impressions: number;
  clicks: number;
  dismissals: number;
  enquiriesStarted: number;
  enquiriesSubmitted: number;
}

export interface AdminFunnelCopyConfig {
  roundCompletedHeadline: string;
  roundCompletedBody: string;
  milestoneHeadline: string;
  milestoneBody: string;
  sankalpHeadline: string;
  sankalpBody: string;
  facilitatorDisclaimer: string;
}

export interface JapPrivacyPreferences {
  practiceAnalyticsConsent: boolean;
  cloudSyncOptIn: boolean;
}

export interface JapExportPayload {
  exportedAt: string;
  app: "SutraSparsh 108 Naam Jap";
  schemaVersion: 1;
  activeSession: JapActiveSession;
  streak: JapStreakState;
  dailyHistory: JapDailyRecord[];
  sankalps: SankalpEntry[];
  preferences: JapCounterPreferences;
  reminder: JapReminderConfig;
}

export interface JapKpiSnapshot {
  totalSessionsRecorded: number;
  totalRoundsCompleted: number;
  totalLifetimeJaps: number;
  activeStreakDays: number;
  sankalpsCreated: number;
  sankalpsCompleted: number;
  sharesCompleted: number;
  funnelImpressions: number;
  funnelClicks: number;
  funnelDismissals: number;
  panditEnquiriesStarted: number;
  panditEnquiriesSubmitted: number;
  funnelCtrPercent: number;
  enquiryConversionPercent: number;
  reviewedNaamCount: number;
  pendingNaamCount: number;
}
