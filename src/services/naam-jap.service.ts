import {
  DEFAULT_NAAM_LIBRARY,
  DEFAULT_ADMIN_FUNNEL_COPY,
  SANKALP_PURPOSE_RITUAL_MAP,
} from "../data/naamLibrary";
import type {
  AdminFunnelCopyConfig,
  JapActiveSession,
  JapCounterPreferences,
  JapDailyRecord,
  JapExportPayload,
  JapKpiSnapshot,
  JapPrivacyPreferences,
  JapReminderConfig,
  JapStreakState,
  NaamEntry,
  NaamReviewStatus,
  PanditFunnelPrompt,
  PanditFunnelState,
  PanditFunnelTrigger,
  SankalpEntry,
  SankalpPurpose,
} from "../types/naamJap";
import { analyticsService } from "./analytics.service";
import { consentService } from "./consent.service";

const STORAGE_KEYS = {
  SESSION: "sutrasparsh_jap_active_session_v1",
  STREAK: "sutrasparsh_jap_streak_v1",
  HISTORY: "sutrasparsh_jap_daily_history_v1",
  SANKALPS: "sutrasparsh_jap_sankalps_v1",
  PREFS: "sutrasparsh_jap_prefs_v1",
  REMINDER: "sutrasparsh_jap_reminder_v1",
  FUNNEL: "sutrasparsh_jap_pandit_funnel_v1",
  PRIVACY: "sutrasparsh_jap_privacy_v1",
  NAAMS: "sutrasparsh_jap_naams_custom_v1",
  ADMIN_COPY: "sutrasparsh_jap_admin_funnel_copy_v1",
  SHARES: "sutrasparsh_jap_shares_count_v1",
  SESSIONS_TOTAL: "sutrasparsh_jap_sessions_opened_v1",
} as const;

export const STREAK_MILESTONES = [7, 21, 40, 108] as const;
const MAX_FUNNEL_PROMPTS_PER_WEEK = 3;
const GRACE_PAUSE_WINDOW_DAYS = 30;
const ROUND_TARGET = 108;

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function diffDaysLocal(dateA: string, dateB: string): number {
  const [y1, m1, d1] = dateA.split("-").map(Number);
  const [y2, m2, d2] = dateB.split("-").map(Number);
  const utc1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const utc2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24));
}

function sanitizePrivateText(text: string, maxLen = 280): string {
  return text.replace(/[<>]/g, "").trim().slice(0, maxLen);
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === "undefined") return fallback;
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage quota / private-mode write errors
  }
}

export interface TapResult {
  accepted: boolean;
  reason?: "locked" | "too_fast" | "round_already_full";
  count: number;
  roundCompleted: boolean;
  milestoneUnlocked: number | null;
  sankalpCompleted: SankalpEntry | null;
  suggestedFunnelPrompt: PanditFunnelPrompt | null;
}

export interface NaamJapSnapshot {
  reviewedNaams: NaamEntry[];
  allNaams: NaamEntry[];
  activeSession: JapActiveSession;
  streak: JapStreakState;
  dailyHistory: JapDailyRecord[];
  sankalps: SankalpEntry[];
  preferences: JapCounterPreferences;
  reminder: JapReminderConfig;
  funnel: PanditFunnelState;
  privacy: JapPrivacyPreferences;
  adminCopy: AdminFunnelCopyConfig;
}

type Listener = (snapshot: NaamJapSnapshot) => void;

class NaamJapService {
  private naams: NaamEntry[] = [];
  private activeSession!: JapActiveSession;
  private streak!: JapStreakState;
  private dailyHistory: JapDailyRecord[] = [];
  private sankalps: SankalpEntry[] = [];
  private preferences!: JapCounterPreferences;
  private reminder!: JapReminderConfig;
  private funnel!: PanditFunnelState;
  private privacy!: JapPrivacyPreferences;
  private adminCopy!: AdminFunnelCopyConfig;
  private sharesCompleted = 0;
  private sessionsOpened = 0;
  private listeners: Set<Listener> = new Set();

  constructor() {
    this.hydrate();
  }

  private createDefaultPreferences(): JapCounterPreferences {
    return {
      hapticsEnabled: true,
      stayAwakeEnabled: false, // Off by default per NFR
      minTapIntervalMs: 250,
      tapLockEnabled: false,
      audioGuidedEnabled: false,
      audioGuidedIntervalMs: 3200,
      defaultNaamId: DEFAULT_NAAM_LIBRARY[0].id,
      favouriteNaamIds: [DEFAULT_NAAM_LIBRARY[0].id, DEFAULT_NAAM_LIBRARY[2].id],
    };
  }

  private createDefaultSession(naamId?: string): JapActiveSession {
    return {
      naamId: naamId || DEFAULT_NAAM_LIBRARY[0].id,
      count: 0,
      roundTarget: ROUND_TARGET,
      startedLocalDate: getLocalDateString(),
      startedAt: new Date().toISOString(),
      lastTapAt: 0,
      completedRoundsInSession: 0,
      undoStack: [],
    };
  }

  private createDefaultStreak(): JapStreakState {
    return {
      currentStreak: 0,
      longestStreak: 0,
      lastCompletedDate: null,
      totalLifetimeJaps: 0,
      totalLifetimeRounds: 0,
      gracePauseUsedDates: [],
      unlockedMilestones: [],
    };
  }

  private createDefaultReminder(): JapReminderConfig {
    let permissionState: JapReminderConfig["permissionState"] = "unsupported";
    if (typeof window !== "undefined" && "Notification" in window) {
      permissionState = Notification.permission;
    }
    return {
      enabled: false,
      timeHHMM: "06:30",
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      permissionState,
      lastInAppBannerDate: null,
      frequencyCapPerDay: 1,
    };
  }

  private createDefaultFunnel(): PanditFunnelState {
    return {
      sessionPromptShown: false,
      sessionDismissed: false,
      weeklyPromptTimestamps: [],
      impressions: 0,
      clicks: 0,
      dismissals: 0,
      enquiriesStarted: 0,
      enquiriesSubmitted: 0,
    };
  }

  private createDefaultPrivacy(): JapPrivacyPreferences {
    return {
      practiceAnalyticsConsent: consentService.hasAnalyticsConsent(),
      cloudSyncOptIn: false,
    };
  }

  private hydrate(): void {
    const storedNaams = safeReadJson<NaamEntry[] | null>(STORAGE_KEYS.NAAMS, null);
    this.naams =
      storedNaams && Array.isArray(storedNaams) && storedNaams.length > 0
        ? storedNaams
        : DEFAULT_NAAM_LIBRARY.map((n) => ({ ...n }));

    this.preferences = {
      ...this.createDefaultPreferences(),
      ...safeReadJson<Partial<JapCounterPreferences>>(STORAGE_KEYS.PREFS, {}),
    };

    const storedSession = safeReadJson<Partial<JapActiveSession> | null>(STORAGE_KEYS.SESSION, null);
    const restoredTarget = storedSession?.roundTarget
      ? Math.max(1, Math.min(1008, Math.floor(Number(storedSession.roundTarget)) || ROUND_TARGET))
      : ROUND_TARGET;
    this.activeSession = storedSession
      ? {
          ...this.createDefaultSession(this.preferences.defaultNaamId),
          ...storedSession,
          roundTarget: restoredTarget,
          count: Math.max(0, Math.min(restoredTarget, Number(storedSession.count) || 0)),
          undoStack: Array.isArray(storedSession.undoStack) ? storedSession.undoStack.slice(-20) : [],
        }
      : this.createDefaultSession(this.preferences.defaultNaamId);

    this.streak = {
      ...this.createDefaultStreak(),
      ...safeReadJson<Partial<JapStreakState>>(STORAGE_KEYS.STREAK, {}),
    };

    this.dailyHistory = safeReadJson<JapDailyRecord[]>(STORAGE_KEYS.HISTORY, []);
    this.sankalps = safeReadJson<SankalpEntry[]>(STORAGE_KEYS.SANKALPS, []);

    const storedReminder = safeReadJson<Partial<JapReminderConfig>>(STORAGE_KEYS.REMINDER, {});
    this.reminder = {
      ...this.createDefaultReminder(),
      ...storedReminder,
    };

    const storedFunnel = safeReadJson<Partial<PanditFunnelState>>(STORAGE_KEYS.FUNNEL, {});
    // Session-level flags always reset on fresh app boot while weekly timestamps & totals persist
    this.funnel = {
      ...this.createDefaultFunnel(),
      ...storedFunnel,
      sessionPromptShown: false,
      sessionDismissed: false,
      weeklyPromptTimestamps: this.pruneWeeklyTimestamps(storedFunnel.weeklyPromptTimestamps || []),
    };

    this.privacy = {
      ...this.createDefaultPrivacy(),
      ...safeReadJson<Partial<JapPrivacyPreferences>>(STORAGE_KEYS.PRIVACY, {}),
    };

    this.adminCopy = {
      ...DEFAULT_ADMIN_FUNNEL_COPY,
      ...safeReadJson<Partial<AdminFunnelCopyConfig>>(STORAGE_KEYS.ADMIN_COPY, {}),
    };

    this.sharesCompleted = safeReadJson<number>(STORAGE_KEYS.SHARES, 0);
    this.sessionsOpened = safeReadJson<number>(STORAGE_KEYS.SESSIONS_TOTAL, 0);
  }

  private pruneWeeklyTimestamps(timestamps: string[]): string[] {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return timestamps.filter((iso) => {
      const ts = Date.parse(iso);
      return !Number.isNaN(ts) && ts >= cutoff;
    });
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((l) => l(snap));
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): NaamJapSnapshot {
    return {
      reviewedNaams: this.naams.filter((n) => n.reviewStatus === "reviewed").map((n) => ({ ...n })),
      allNaams: this.naams.map((n) => ({ ...n })),
      activeSession: { ...this.activeSession, undoStack: [...this.activeSession.undoStack] },
      streak: {
        ...this.streak,
        gracePauseUsedDates: [...this.streak.gracePauseUsedDates],
        unlockedMilestones: [...this.streak.unlockedMilestones],
      },
      dailyHistory: this.dailyHistory.map((d) => ({ ...d, naamCounts: { ...d.naamCounts } })),
      sankalps: this.sankalps.map((s) => ({ ...s })),
      preferences: { ...this.preferences, favouriteNaamIds: [...this.preferences.favouriteNaamIds] },
      reminder: { ...this.reminder, daysOfWeek: [...this.reminder.daysOfWeek] },
      funnel: { ...this.funnel, weeklyPromptTimestamps: [...this.funnel.weeklyPromptTimestamps] },
      privacy: { ...this.privacy },
      adminCopy: { ...this.adminCopy },
    };
  }

  public recordHubOpened(): void {
    this.sessionsOpened += 1;
    safeWriteJson(STORAGE_KEYS.SESSIONS_TOTAL, this.sessionsOpened);
    analyticsService.trackEvent("jap_opened", {
      current_streak: this.streak.currentStreak,
      active_count: this.activeSession.count,
    });
  }

  // ── MODULE A: NAAM LIBRARY ──────────────────────────────────────────────

  public getReviewedNaams(): NaamEntry[] {
    return this.naams.filter((n) => n.reviewStatus === "reviewed").map((n) => ({ ...n }));
  }

  public getNaamById(id: string): NaamEntry | undefined {
    return this.naams.find((n) => n.id === id);
  }

  public selectNaam(naamId: string): void {
    const target = this.naams.find((n) => n.id === naamId && n.reviewStatus === "reviewed");
    if (!target) return;

    this.activeSession = {
      ...this.activeSession,
      naamId: target.id,
      // Preserve in-progress count only if switching back to same naam; otherwise start clean round
      count: this.activeSession.naamId === target.id ? this.activeSession.count : 0,
      undoStack: this.activeSession.naamId === target.id ? this.activeSession.undoStack : [],
      startedLocalDate:
        this.activeSession.naamId === target.id
          ? this.activeSession.startedLocalDate
          : getLocalDateString(),
      startedAt:
        this.activeSession.naamId === target.id
          ? this.activeSession.startedAt
          : new Date().toISOString(),
    };
    safeWriteJson(STORAGE_KEYS.SESSION, this.activeSession);
    analyticsService.trackEvent("naam_selected", {
      naam_id: target.id,
      deity: target.deity,
    });
    this.emit();
  }

  public toggleFavouriteNaam(naamId: string): void {
    const exists = this.preferences.favouriteNaamIds.includes(naamId);
    this.preferences = {
      ...this.preferences,
      favouriteNaamIds: exists
        ? this.preferences.favouriteNaamIds.filter((id) => id !== naamId)
        : [...this.preferences.favouriteNaamIds, naamId],
    };
    safeWriteJson(STORAGE_KEYS.PREFS, this.preferences);
    this.emit();
  }

  public setDefaultNaam(naamId: string): void {
    const target = this.naams.find((n) => n.id === naamId && n.reviewStatus === "reviewed");
    if (!target) return;
    this.preferences = { ...this.preferences, defaultNaamId: target.id };
    safeWriteJson(STORAGE_KEYS.PREFS, this.preferences);
    this.emit();
  }

  // ── MODULE B: 108 COUNTER (INSTANT PERSISTENCE, UNDO, ACCIDENTAL TAP GUARD) ──

  public updatePreferences(patch: Partial<JapCounterPreferences>): void {
    this.preferences = { ...this.preferences, ...patch };
    safeWriteJson(STORAGE_KEYS.PREFS, this.preferences);
    this.emit();
  }

  public incrementTap(nowMs: number = Date.now(), bypassIntervalGuard = false): TapResult {
    if (this.preferences.tapLockEnabled) {
      return {
        accepted: false,
        reason: "locked",
        count: this.activeSession.count,
        roundCompleted: false,
        milestoneUnlocked: null,
        sankalpCompleted: null,
        suggestedFunnelPrompt: null,
      };
    }

    if (
      !bypassIntervalGuard &&
      this.activeSession.lastTapAt > 0 &&
      nowMs - this.activeSession.lastTapAt < this.preferences.minTapIntervalMs
    ) {
      return {
        accepted: false,
        reason: "too_fast",
        count: this.activeSession.count,
        roundCompleted: false,
        milestoneUnlocked: null,
        sankalpCompleted: null,
        suggestedFunnelPrompt: null,
      };
    }

    if (this.activeSession.count >= this.activeSession.roundTarget) {
      return {
        accepted: false,
        reason: "round_already_full",
        count: this.activeSession.count,
        roundCompleted: false,
        milestoneUnlocked: null,
        sankalpCompleted: null,
        suggestedFunnelPrompt: null,
      };
    }

    const prevCount = this.activeSession.count;
    const isFreshStart = prevCount === 0;
    const nextCount = prevCount + 1;

    if (isFreshStart) {
      this.activeSession.startedLocalDate = getLocalDateString(new Date(nowMs));
      this.activeSession.startedAt = new Date(nowMs).toISOString();
      analyticsService.trackEvent("jap_round_started", {
        naam_id: this.activeSession.naamId,
      });
    }

    this.activeSession = {
      ...this.activeSession,
      count: nextCount,
      lastTapAt: nowMs,
      undoStack: [...this.activeSession.undoStack.slice(-19), prevCount],
    };

    // Instant localStorage save on EVERY tap (AC-1, AC-2)
    safeWriteJson(STORAGE_KEYS.SESSION, this.activeSession);

    let roundCompleted = false;
    let milestoneUnlocked: number | null = null;
    let sankalpCompleted: SankalpEntry | null = null;
    let suggestedFunnelPrompt: PanditFunnelPrompt | null = null;

    if (nextCount >= this.activeSession.roundTarget) {
      roundCompleted = true;
      const completionOutcome = this.finalizeCompletedRound();
      milestoneUnlocked = completionOutcome.milestoneUnlocked;
      sankalpCompleted = completionOutcome.sankalpCompleted;
      suggestedFunnelPrompt = completionOutcome.suggestedFunnelPrompt;
    }

    this.emit();

    return {
      accepted: true,
      count: nextCount,
      roundCompleted,
      milestoneUnlocked,
      sankalpCompleted,
      suggestedFunnelPrompt,
    };
  }

  public undoLastTap(): number {
    if (this.activeSession.count <= 0) return 0;
    const maxInProgress = Math.max(0, this.activeSession.roundTarget - 1);
    const stack = [...this.activeSession.undoStack];
    const previous = stack.length > 0 ? stack.pop()! : Math.max(0, this.activeSession.count - 1);
    this.activeSession = {
      ...this.activeSession,
      count: Math.max(0, Math.min(maxInProgress, previous)),
      undoStack: stack,
    };
    safeWriteJson(STORAGE_KEYS.SESSION, this.activeSession);
    this.emit();
    return this.activeSession.count;
  }

  public adjustCountManually(targetCount: number): number {
    const maxInProgress = Math.max(0, this.activeSession.roundTarget - 1);
    const clamped = Math.max(0, Math.min(maxInProgress, Math.floor(targetCount)));
    this.activeSession = {
      ...this.activeSession,
      undoStack: [...this.activeSession.undoStack.slice(-19), this.activeSession.count],
      count: clamped,
    };
    safeWriteJson(STORAGE_KEYS.SESSION, this.activeSession);
    this.emit();
    return clamped;
  }

  /**
   * Updates the target bead count for each round (e.g., 11, 14, 21, 54, 108, or custom 1..1008).
   * Persists immediately and keeps current count valid within the new target.
   */
  public setRoundTarget(target: number): number {
    const clampedTarget = Math.max(1, Math.min(1008, Math.floor(Number(target)) || ROUND_TARGET));
    const adjustedCount =
      this.activeSession.count >= clampedTarget ? 0 : this.activeSession.count;

    this.activeSession = {
      ...this.activeSession,
      roundTarget: clampedTarget,
      count: adjustedCount,
      undoStack: adjustedCount === 0 ? [] : this.activeSession.undoStack,
    };
    safeWriteJson(STORAGE_KEYS.SESSION, this.activeSession);
    this.emit();
    return clampedTarget;
  }

  public startNextRound(): void {
    this.activeSession = {
      ...this.activeSession,
      count: 0,
      startedLocalDate: getLocalDateString(),
      startedAt: new Date().toISOString(),
      lastTapAt: 0,
      undoStack: [],
    };
    safeWriteJson(STORAGE_KEYS.SESSION, this.activeSession);
    this.emit();
  }

  // ── MODULE C: STREAKS, GRACE PAUSE, MILESTONES & HISTORY ────────────────

  private finalizeCompletedRound(): {
    milestoneUnlocked: number | null;
    sankalpCompleted: SankalpEntry | null;
    suggestedFunnelPrompt: PanditFunnelPrompt | null;
  } {
    // Attribute completed round to the start local date (FR-C1 midnight safety)
    const attributedDate = this.activeSession.startedLocalDate || getLocalDateString();
    const naamId = this.activeSession.naamId;
    const completedBeads = Math.max(1, this.activeSession.roundTarget || ROUND_TARGET);

    this.activeSession = {
      ...this.activeSession,
      completedRoundsInSession: this.activeSession.completedRoundsInSession + 1,
    };
    safeWriteJson(STORAGE_KEYS.SESSION, this.activeSession);

    // 1. Update Daily History
    const existingIdx = this.dailyHistory.findIndex((d) => d.date === attributedDate);
    if (existingIdx >= 0) {
      const existing = this.dailyHistory[existingIdx];
      this.dailyHistory[existingIdx] = {
        ...existing,
        roundsCompleted: existing.roundsCompleted + 1,
        totalJaps: existing.totalJaps + completedBeads,
        naamCounts: {
          ...existing.naamCounts,
          [naamId]: (existing.naamCounts[naamId] || 0) + completedBeads,
        },
        updatedAt: new Date().toISOString(),
      };
    } else {
      this.dailyHistory = [
        ...this.dailyHistory,
        {
          date: attributedDate,
          roundsCompleted: 1,
          totalJaps: completedBeads,
          naamCounts: { [naamId]: completedBeads },
          updatedAt: new Date().toISOString(),
        },
      ].sort((a, b) => a.date.localeCompare(b.date));
    }
    safeWriteJson(STORAGE_KEYS.HISTORY, this.dailyHistory);

    // 2. Update Streak & Grace Pause logic
    let nextStreak = this.streak.currentStreak;
    const lastDate = this.streak.lastCompletedDate;

    if (!lastDate) {
      nextStreak = 1;
    } else {
      const gap = diffDaysLocal(lastDate, attributedDate);
      if (gap === 0) {
        nextStreak = Math.max(1, this.streak.currentStreak);
      } else if (gap === 1) {
        nextStreak = this.streak.currentStreak + 1;
      } else if (gap === 2 && this.canUseGracePause(attributedDate)) {
        // 1 missed day covered by streak grace pause (FR-C3)
        nextStreak = this.streak.currentStreak + 1;
        this.streak.gracePauseUsedDates = [
          ...this.streak.gracePauseUsedDates,
          attributedDate,
        ].slice(-12);
      } else if (gap > 1) {
        nextStreak = 1;
      }
    }

    const longestStreak = Math.max(this.streak.longestStreak, nextStreak);
    let milestoneUnlocked: number | null = null;
    const unlockedMilestones = [...this.streak.unlockedMilestones];

    for (const m of STREAK_MILESTONES) {
      if (nextStreak >= m && !unlockedMilestones.includes(m)) {
        unlockedMilestones.push(m);
        milestoneUnlocked = m;
      }
    }

    this.streak = {
      ...this.streak,
      currentStreak: nextStreak,
      longestStreak,
      lastCompletedDate:
        !lastDate || diffDaysLocal(lastDate, attributedDate) >= 0 ? attributedDate : lastDate,
      totalLifetimeJaps: this.streak.totalLifetimeJaps + completedBeads,
      totalLifetimeRounds: this.streak.totalLifetimeRounds + 1,
      unlockedMilestones,
    };
    safeWriteJson(STORAGE_KEYS.STREAK, this.streak);

    analyticsService.trackEvent("jap_round_completed", {
      naam_id: naamId,
      lifetime_rounds: this.streak.totalLifetimeRounds,
      streak: nextStreak,
    });
    analyticsService.trackEvent("streak_updated", {
      current_streak: nextStreak,
      longest_streak: longestStreak,
    });

    // 3. Advance active Sankalp if any
    let sankalpCompleted: SankalpEntry | null = null;
    const activeSankalpIdx = this.sankalps.findIndex((s) => s.status === "active");
    if (activeSankalpIdx >= 0) {
      const target = this.sankalps[activeSankalpIdx];
      const nextCompleted = target.completedRounds + 1;
      const isNowDone = nextCompleted >= target.targetRounds;
      const updated: SankalpEntry = {
        ...target,
        completedRounds: nextCompleted,
        status: isNowDone ? "completed" : "active",
        completedAt: isNowDone ? new Date().toISOString() : null,
      };
      this.sankalps[activeSankalpIdx] = updated;
      safeWriteJson(STORAGE_KEYS.SANKALPS, this.sankalps);
      if (isNowDone) {
        sankalpCompleted = updated;
        analyticsService.trackEvent("sankalp_completed", {
          purpose: updated.purpose,
          target_rounds: updated.targetRounds,
        });
      }
    }

    // 4. Evaluate contextual Panditji funnel prompt (respecting strict frequency caps!)
    let suggestedFunnelPrompt: PanditFunnelPrompt | null = null;
    if (sankalpCompleted) {
      suggestedFunnelPrompt = this.evaluateFunnelPrompt("sankalp_purpose", {
        sankalp: sankalpCompleted,
      });
    } else if (milestoneUnlocked) {
      suggestedFunnelPrompt = this.evaluateFunnelPrompt("streak_milestone", {
        milestoneDay: milestoneUnlocked,
      });
    } else {
      suggestedFunnelPrompt = this.evaluateFunnelPrompt("round_completed", {
        naamId,
      });
    }

    return { milestoneUnlocked, sankalpCompleted, suggestedFunnelPrompt };
  }

  public canUseGracePause(referenceDate: string = getLocalDateString()): boolean {
    if (this.streak.gracePauseUsedDates.length === 0) return true;
    const lastUsed = this.streak.gracePauseUsedDates[this.streak.gracePauseUsedDates.length - 1];
    return diffDaysLocal(lastUsed, referenceDate) >= GRACE_PAUSE_WINDOW_DAYS;
  }

  public getAggregatedHistory(period: "day" | "week" | "month"): { label: string; rounds: number; japs: number }[] {
    if (period === "day") {
      const days: { label: string; rounds: number; japs: number }[] = [];
      const today = new Date();
      for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const key = getLocalDateString(d);
        const found = this.dailyHistory.find((h) => h.date === key);
        days.push({
          label: d.toLocaleDateString("en-IN", { weekday: "short" }),
          rounds: found?.roundsCompleted || 0,
          japs: found?.totalJaps || 0,
        });
      }
      return days;
    }

    if (period === "week") {
      const weeks: { label: string; rounds: number; japs: number }[] = [];
      const today = new Date();
      for (let w = 3; w >= 0; w--) {
        let rounds = 0;
        let japs = 0;
        for (let d = 0; d < 7; d++) {
          const dt = new Date(today);
          dt.setDate(today.getDate() - (w * 7 + d));
          const found = this.dailyHistory.find((h) => h.date === getLocalDateString(dt));
          if (found) {
            rounds += found.roundsCompleted;
            japs += found.totalJaps;
          }
        }
        weeks.push({
          label: w === 0 ? "This Wk" : `${w}w ago`,
          rounds,
          japs,
        });
      }
      return weeks;
    }

    // Month (last 4 months)
    const months: { label: string; rounds: number; japs: number }[] = [];
    const today = new Date();
    for (let m = 3; m >= 0; m--) {
      const dt = new Date(today.getFullYear(), today.getMonth() - m, 1);
      const prefix = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
      const matching = this.dailyHistory.filter((h) => h.date.startsWith(prefix));
      months.push({
        label: dt.toLocaleDateString("en-IN", { month: "short" }),
        rounds: matching.reduce((sum, r) => sum + r.roundsCompleted, 0),
        japs: matching.reduce((sum, r) => sum + r.totalJaps, 0),
      });
    }
    return months;
  }

  // ── MODULE D: PRIVATE SANKALP ───────────────────────────────────────────

  public createSankalp(input: {
    purpose: SankalpPurpose;
    privateNote?: string;
    naamId: string;
    durationDays: number;
    targetRounds: number;
  }): SankalpEntry {
    // Archive any previous active sankalp so focus stays clear
    this.sankalps = this.sankalps.map((s) =>
      s.status === "active" ? { ...s, status: "archived" } : s
    );

    const created: SankalpEntry = {
      id: `sankalp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      purpose: input.purpose,
      privateNote: sanitizePrivateText(input.privateNote || "", 280),
      naamId: input.naamId,
      durationDays: Math.max(1, Math.min(365, Math.floor(input.durationDays) || 21)),
      targetRounds: Math.max(1, Math.min(1008, Math.floor(input.targetRounds) || 21)),
      completedRounds: 0,
      startDate: getLocalDateString(),
      completedAt: null,
      status: "active",
      createdAt: new Date().toISOString(),
    };

    this.sankalps = [created, ...this.sankalps];
    safeWriteJson(STORAGE_KEYS.SANKALPS, this.sankalps);

    // Note: privateNote is NEVER sent to analytics (strict AC-7 privacy!)
    analyticsService.trackEvent("sankalp_created", {
      purpose: created.purpose,
      duration_days: created.durationDays,
      target_rounds: created.targetRounds,
    });

    this.emit();
    return { ...created };
  }

  public deleteSankalp(sankalpId: string): void {
    this.sankalps = this.sankalps.filter((s) => s.id !== sankalpId);
    safeWriteJson(STORAGE_KEYS.SANKALPS, this.sankalps);
    this.emit();
  }

  /**
   * Builds a Panditji enquiry message enforcing AC-7 privacy invariant:
   * private sankalp free-text is NEVER included unless explicitUserOptIn === true.
   */
  public buildPanditEnquiryMessage(options: {
    panditName: string;
    purpose?: SankalpPurpose;
    naamTitle?: string;
    sankalpPrivateNote?: string;
    explicitUserOptInToShareSankalp?: boolean;
  }): string {
    const baseParts = [
      `Namaste ${options.panditName},`,
      `I found your verified profile on SutraSparsh.`,
    ];
    if (options.purpose) {
      baseParts.push(`I would like to enquire about a traditional pooja / ritual for: ${options.purpose}.`);
    } else if (options.naamTitle) {
      baseParts.push(`I have been practicing 108 ${options.naamTitle} Naam Jap and would like guidance on a related pooja or dedication.`);
    } else {
      baseParts.push(`I would like to enquire about booking a traditional Vedic ritual or consultation.`);
    }

    // STRICT PRIVACY INVARIANT (AC-7)
    if (options.explicitUserOptInToShareSankalp === true && options.sankalpPrivateNote?.trim()) {
      baseParts.push(`Personal Sankalp Context (shared by me): ${sanitizePrivateText(options.sankalpPrivateNote, 280)}`);
    }

    return baseParts.join(" ");
  }

  // ── MODULE E: OPT-IN REMINDERS ──────────────────────────────────────────

  public async updateReminder(
    patch: Partial<JapReminderConfig>,
    requestBrowserPermission = false
  ): Promise<JapReminderConfig> {
    let permissionState = this.reminder.permissionState;
    if (typeof window !== "undefined" && "Notification" in window) {
      permissionState = Notification.permission;
      if (requestBrowserPermission && patch.enabled && permissionState === "default") {
        try {
          permissionState = await Notification.requestPermission();
        } catch {
          permissionState = Notification.permission;
        }
      }
    } else {
      permissionState = "unsupported";
    }

    const wasEnabled = this.reminder.enabled;
    this.reminder = {
      ...this.reminder,
      ...patch,
      permissionState,
    };
    safeWriteJson(STORAGE_KEYS.REMINDER, this.reminder);

    if (!wasEnabled && this.reminder.enabled) {
      analyticsService.trackEvent("reminder_enabled", {
        permission: permissionState,
        days_count: this.reminder.daysOfWeek.length,
      });
    }

    this.emit();
    return { ...this.reminder };
  }

  public shouldShowInAppReminderBanner(): boolean {
    if (!this.reminder.enabled) return false;
    const today = getLocalDateString();
    const todayDow = new Date().getDay();
    if (!this.reminder.daysOfWeek.includes(todayDow)) return false;
    if (this.reminder.lastInAppBannerDate === today) return false;
    const todayRec = this.dailyHistory.find((d) => d.date === today);
    if (todayRec && todayRec.roundsCompleted > 0) return false;
    return true;
  }

  public dismissInAppReminderBanner(): void {
    this.reminder = {
      ...this.reminder,
      lastInAppBannerDate: getLocalDateString(),
    };
    safeWriteJson(STORAGE_KEYS.REMINDER, this.reminder);
    analyticsService.trackEvent("reminder_opened", { channel: "in_app_gentle_banner" });
    this.emit();
  }

  // ── MODULE F: SHARE TRACKING ────────────────────────────────────────────

  public recordShareClicked(naamId: string): void {
    analyticsService.trackEvent("share_clicked", { naam_id: naamId });
  }

  public recordShareCompleted(naamId: string, channel: "web_share" | "download_png" | "clipboard"): void {
    this.sharesCompleted += 1;
    safeWriteJson(STORAGE_KEYS.SHARES, this.sharesCompleted);
    analyticsService.trackEvent("share_completed", { naam_id: naamId, channel });
    this.emit();
  }

  // ── MODULE G: PANDITJI FUNNEL (STRICT FREQUENCY CAPS — AC-4) ───────────

  public canShowFunnelPrompt(): boolean {
    if (this.funnel.sessionDismissed) return false;
    if (this.funnel.sessionPromptShown) return false;
    const recent = this.pruneWeeklyTimestamps(this.funnel.weeklyPromptTimestamps);
    return recent.length < MAX_FUNNEL_PROMPTS_PER_WEEK;
  }

  public evaluateFunnelPrompt(
    trigger: PanditFunnelTrigger,
    context?: { naamId?: string; milestoneDay?: number; sankalp?: SankalpEntry }
  ): PanditFunnelPrompt | null {
    // Direct user-initiated "Learn about related pooja" is always allowed without counting as an unsolicited interruption
    const isUserInitiated = trigger === "naam_detail_pooja";
    if (!isUserInitiated && !this.canShowFunnelPrompt()) {
      return null;
    }

    const naam =
      this.getNaamById(context?.naamId || this.activeSession.naamId) ||
      this.getReviewedNaams()[0];

    let prompt: PanditFunnelPrompt;

    if (trigger === "sankalp_purpose" && context?.sankalp) {
      const mapping = SANKALP_PURPOSE_RITUAL_MAP[context.sankalp.purpose];
      prompt = {
        id: `funnel_${Date.now()}`,
        trigger,
        headline: this.adminCopy.sankalpHeadline,
        body: `${this.adminCopy.sankalpBody} Recommended tradition: ${mapping.suggestedRitual}.`,
        ctaLabel: `Explore Verified Panditjis for ${context.sankalp.purpose}`,
        panditSearchKeyword: mapping.keyword,
        panditRitualCategory: mapping.category,
        sankalpId: context.sankalp.id,
      };
    } else if (trigger === "streak_milestone" && context?.milestoneDay) {
      prompt = {
        id: `funnel_${Date.now()}`,
        trigger,
        headline: `${context.milestoneDay}-Day ${this.adminCopy.milestoneHeadline}`,
        body: this.adminCopy.milestoneBody,
        ctaLabel: "Find a Verified Panditji",
        panditSearchKeyword: naam?.panditSearchKeyword || "Homa",
        panditRitualCategory: naam?.panditRitualCategory || "Homa",
        milestoneDay: context.milestoneDay,
      };
    } else if (trigger === "naam_detail_pooja" && naam) {
      prompt = {
        id: `funnel_${Date.now()}`,
        trigger,
        headline: naam.relatedPoojaTitle,
        body: naam.relatedPoojaNote,
        ctaLabel: "Explore Verified Panditjis",
        panditSearchKeyword: naam.panditSearchKeyword,
        panditRitualCategory: naam.panditRitualCategory,
      };
    } else {
      prompt = {
        id: `funnel_${Date.now()}`,
        trigger,
        headline: this.adminCopy.roundCompletedHeadline,
        body: this.adminCopy.roundCompletedBody,
        ctaLabel: "Explore Verified Panditjis",
        panditSearchKeyword: naam?.panditSearchKeyword || "Puja",
        panditRitualCategory: naam?.panditRitualCategory || "Puja",
      };
    }

    if (!isUserInitiated) {
      const recent = this.pruneWeeklyTimestamps(this.funnel.weeklyPromptTimestamps);
      this.funnel = {
        ...this.funnel,
        sessionPromptShown: true,
        weeklyPromptTimestamps: [...recent, new Date().toISOString()],
        impressions: this.funnel.impressions + 1,
      };
      safeWriteJson(STORAGE_KEYS.FUNNEL, this.funnel);
    } else {
      this.funnel = {
        ...this.funnel,
        impressions: this.funnel.impressions + 1,
      };
      safeWriteJson(STORAGE_KEYS.FUNNEL, this.funnel);
    }

    analyticsService.trackEvent("pandit_prompt_shown", {
      trigger,
      keyword: prompt.panditSearchKeyword,
    });

    return prompt;
  }

  public recordFunnelClicked(trigger: PanditFunnelTrigger): void {
    this.funnel = {
      ...this.funnel,
      clicks: this.funnel.clicks + 1,
    };
    safeWriteJson(STORAGE_KEYS.FUNNEL, this.funnel);
    analyticsService.trackEvent("pandit_prompt_clicked", { trigger });
    this.emit();
  }

  public recordFunnelDismissed(trigger: PanditFunnelTrigger): void {
    this.funnel = {
      ...this.funnel,
      sessionDismissed: true,
      dismissals: this.funnel.dismissals + 1,
    };
    safeWriteJson(STORAGE_KEYS.FUNNEL, this.funnel);
    analyticsService.trackEvent("pandit_prompt_dismissed", { trigger });
    this.emit();
  }

  public recordPanditEnquiryStarted(panditId: string, source: string): void {
    this.funnel = {
      ...this.funnel,
      enquiriesStarted: this.funnel.enquiriesStarted + 1,
    };
    safeWriteJson(STORAGE_KEYS.FUNNEL, this.funnel);
    analyticsService.trackEvent("pandit_enquiry_started", { pandit_id: panditId, source });
    this.emit();
  }

  public recordPanditEnquirySubmitted(panditId: string, channel: string): void {
    this.funnel = {
      ...this.funnel,
      enquiriesSubmitted: this.funnel.enquiriesSubmitted + 1,
    };
    safeWriteJson(STORAGE_KEYS.FUNNEL, this.funnel);
    analyticsService.trackEvent("pandit_enquiry_submitted", { pandit_id: panditId, channel });
    this.emit();
  }

  // ── MODULE H: PRIVACY, EXPORT & DELETE ALL DATA (AC-5) ──────────────────

  public updatePrivacyPreferences(patch: Partial<JapPrivacyPreferences>): void {
    this.privacy = { ...this.privacy, ...patch };
    safeWriteJson(STORAGE_KEYS.PRIVACY, this.privacy);
    if (typeof patch.practiceAnalyticsConsent === "boolean") {
      consentService.savePreferences(patch.practiceAnalyticsConsent);
    }
    this.emit();
  }

  public exportAllJapData(): JapExportPayload {
    return {
      exportedAt: new Date().toISOString(),
      app: "SutraSparsh 108 Naam Jap",
      schemaVersion: 1,
      activeSession: { ...this.activeSession },
      streak: { ...this.streak },
      dailyHistory: this.dailyHistory.map((d) => ({ ...d })),
      sankalps: this.sankalps.map((s) => ({ ...s })),
      preferences: { ...this.preferences },
      reminder: { ...this.reminder },
    };
  }

  public deleteAllJapData(): void {
    if (typeof localStorage !== "undefined") {
      Object.values(STORAGE_KEYS).forEach((key) => {
        if (key !== STORAGE_KEYS.NAAMS && key !== STORAGE_KEYS.ADMIN_COPY) {
          localStorage.removeItem(key);
        }
      });
    }
    this.preferences = this.createDefaultPreferences();
    this.activeSession = this.createDefaultSession(this.preferences.defaultNaamId);
    this.streak = this.createDefaultStreak();
    this.dailyHistory = [];
    this.sankalps = [];
    this.reminder = this.createDefaultReminder();
    this.funnel = this.createDefaultFunnel();
    this.sharesCompleted = 0;
    this.sessionsOpened = 0;
    this.emit();
  }

  // ── MODULE I: ADMIN CONTENT REVIEW & KPIs ───────────────────────────────

  public upsertAdminNaam(entry: NaamEntry): void {
    const idx = this.naams.findIndex((n) => n.id === entry.id);
    if (idx >= 0) {
      this.naams[idx] = { ...entry };
    } else {
      this.naams = [...this.naams, { ...entry }];
    }
    safeWriteJson(STORAGE_KEYS.NAAMS, this.naams);
    this.emit();
  }

  public setNaamReviewStatus(naamId: string, status: NaamReviewStatus, reviewer = "Admin"): void {
    const idx = this.naams.findIndex((n) => n.id === naamId);
    if (idx < 0) return;
    this.naams[idx] = {
      ...this.naams[idx],
      reviewStatus: status,
      reviewedBy: reviewer,
      reviewedAt: new Date().toISOString().slice(0, 10),
    };
    safeWriteJson(STORAGE_KEYS.NAAMS, this.naams);
    this.emit();
  }

  public updateAdminFunnelCopy(patch: Partial<AdminFunnelCopyConfig>): void {
    this.adminCopy = { ...this.adminCopy, ...patch };
    safeWriteJson(STORAGE_KEYS.ADMIN_COPY, this.adminCopy);
    this.emit();
  }

  public getKpiSnapshot(): JapKpiSnapshot {
    const impressions = this.funnel.impressions;
    const clicks = this.funnel.clicks;
    const ctr = impressions > 0 ? Math.round((clicks / impressions) * 1000) / 10 : 0;
    const conv = clicks > 0 ? Math.round((this.funnel.enquiriesStarted / clicks) * 1000) / 10 : 0;

    return {
      totalSessionsRecorded: this.sessionsOpened,
      totalRoundsCompleted: this.streak.totalLifetimeRounds,
      totalLifetimeJaps: this.streak.totalLifetimeJaps,
      activeStreakDays: this.streak.currentStreak,
      sankalpsCreated: this.sankalps.length,
      sankalpsCompleted: this.sankalps.filter((s) => s.status === "completed").length,
      sharesCompleted: this.sharesCompleted,
      funnelImpressions: impressions,
      funnelClicks: clicks,
      funnelDismissals: this.funnel.dismissals,
      panditEnquiriesStarted: this.funnel.enquiriesStarted,
      panditEnquiriesSubmitted: this.funnel.enquiriesSubmitted,
      funnelCtrPercent: ctr,
      enquiryConversionPercent: conv,
      reviewedNaamCount: this.naams.filter((n) => n.reviewStatus === "reviewed").length,
      pendingNaamCount: this.naams.filter((n) => n.reviewStatus !== "reviewed").length,
    };
  }

  public resetForTesting(): void {
    if (typeof localStorage !== "undefined") {
      Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
    }
    this.hydrate();
    this.emit();
  }
}

export const naamJapService = new NaamJapService();
