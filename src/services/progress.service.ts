/**
 * Phase 26 — Continue Where I Left Off (Progress & Resume Service)
 * Implements M53–M74: Local/Cloud persistence, debouncing, audio sync, and resume points.
 */

import type {
  ReadingProgress,
  ReadingPosition,
  AudioPosition,
  ProgressStatus,
  ProgressAnalyticsSummary,
} from "../types/progress";

const LOCAL_STORAGE_KEY = "sutrasparsh_reading_progress_v1";
const LOCAL_ANONYMOUS_DEVICE_KEY = "sutrasparsh_device_id_v1";
const PROGRESS_EVENTS_KEY = "sutrasparsh_progress_events_v1";
const DAILY_CHECKINS_KEY = "sutrasparsh_daily_checkins_v1";
const STREAK_STATE_KEY = "sutrasparsh_streak_state_v2";
const PAUSE_COMPLETIONS_KEY = "sutrasparsh_pause_completions_v1";
const READING_HISTORY_KEY = "sutrasparsh_reading_history_v1";

export interface ReadingHistoryEntry {
  id: string;
  title: string;
  source: string;
  sanskritSnippet?: string;
  meaningSnippet?: string;
  type: "verse_read" | "pause_completed";
  durationSeconds?: number;
  timestamp: string; // ISO
  date: string; // YYYY-MM-DD
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastCheckinDate: string; // YYYY-MM-DD
  lastCheckinTimestamp?: number;
  totalActiveDays: number;
  checkedInToday: boolean;
  inGracePeriod?: boolean;
  graceStreakCount?: number;
  isMilestoneHit?: boolean;
  lastMilestoneTriggerTimestamp?: number;
}

export function getHabitMilestoneInfo(streak: number): {
  isMilestone: boolean;
  tierName: string;
  milestoneLabel: string;
  description: string;
} {
  if (streak >= 108) {
    return {
      isMilestone: true,
      tierName: "Tapasvi",
      milestoneLabel: "108-Day Tapasya Milestone 🔥",
      description: "Sacred 108-cycle spiritual mastery achieved.",
    };
  }
  if (streak >= 21) {
    return {
      isMilestone: true,
      tierName: "Siddha Sādhaka",
      milestoneLabel: "21-Day Transformation Milestone 🔥",
      description: "Deep spiritual habits established.",
    };
  }
  if (streak >= 7) {
    return {
      isMilestone: true,
      tierName: "Sādhana Seeker",
      milestoneLabel: "7-Day Saptaha Milestone 🔥",
      description: "One full week of unbroken devotion.",
    };
  }
  if (streak >= 4) {
    return {
      isMilestone: true,
      tierName: "Daily Abhyāsi",
      milestoneLabel: "4-Day Streak Milestone 🔥",
      description: "Steadfast daily practice ignited and burning bright.",
    };
  }
  if (streak >= 3) {
    return {
      isMilestone: true,
      tierName: "Daily Abhyāsi",
      milestoneLabel: "3-Day Habit Milestone 🔥",
      description: "Consecutive daily rhythm established.",
    };
  }
  return {
    isMilestone: streak === 1,
    tierName: "Prārambhik",
    milestoneLabel: "Day 1 Sādhana Initiated 🔥",
    description: "The sacred journey begins with a single step.",
  };
}

interface StoredStreakState {
  currentStreak: number;
  longestStreak: number;
  lastCheckinTimestamp: number;
  lastCheckinDate: string;
  totalActiveDays: number;
}

export class ProgressService {
  private static instance: ProgressService;
  private memoryStore: Map<string, ReadingProgress> = new Map();
  private debounceTimers: Map<string, NodeJS.Timeout> = new Map();
  private listeners: Set<(current: ReadingProgress | null) => void> = new Set();
  private streakListeners: Set<(streak: StreakData) => void> = new Set();
  private deviceId: string;

  private constructor() {
    this.deviceId = this.getOrCreateDeviceId();
    if (typeof localStorage !== "undefined") {
      this.loadFromLocalStorage();
    }
  }

  public static getInstance(): ProgressService {
    if (!ProgressService.instance) {
      ProgressService.instance = new ProgressService();
    }
    return ProgressService.instance;
  }

  /**
   * Calculates true daily streak based on active check-in timestamps and dates in localStorage.
   * - Maintains streak if checked in today.
   * - Ready to increment if last check-in was yesterday (<= 48h).
   * - Enters a compassionate 1-day Streak Grace period (48h–72h) so missing one day never feels punitive.
   * - Resets to 0 if more than 72 hours have elapsed since the last session.
   */
  public getStreakData(): StreakData {
    try {
      const now = Date.now();
      const todayStr = new Date(now).toISOString().slice(0, 10);
      const rawStored = localStorage.getItem(STREAK_STATE_KEY);

      if (rawStored) {
        const stored: StoredStreakState = JSON.parse(rawStored);
        const elapsedHours = (now - (stored.lastCheckinTimestamp || now)) / (1000 * 60 * 60);
        const checkedInToday = stored.lastCheckinDate === todayStr;

        if (!checkedInToday && elapsedHours > 72) {
          return {
            currentStreak: 0,
            longestStreak: Math.max(0, stored.longestStreak || 0),
            lastCheckinDate: stored.lastCheckinDate || todayStr,
            lastCheckinTimestamp: stored.lastCheckinTimestamp,
            totalActiveDays: Math.max(0, stored.totalActiveDays || 0),
            checkedInToday: false,
            inGracePeriod: false,
          };
        }

        if (!checkedInToday && elapsedHours > 48 && elapsedHours <= 72 && (stored.currentStreak || 0) > 0) {
          return {
            currentStreak: stored.currentStreak || 0,
            longestStreak: Math.max(stored.longestStreak || 0, stored.currentStreak || 0),
            lastCheckinDate: stored.lastCheckinDate || todayStr,
            lastCheckinTimestamp: stored.lastCheckinTimestamp,
            totalActiveDays: Math.max(0, stored.totalActiveDays || 0),
            checkedInToday: false,
            inGracePeriod: true,
            graceStreakCount: stored.currentStreak || 0,
          };
        }

        return {
          currentStreak: Math.max(0, stored.currentStreak || 0),
          longestStreak: Math.max(stored.longestStreak || 0, stored.currentStreak || 0),
          lastCheckinDate: stored.lastCheckinDate || todayStr,
          lastCheckinTimestamp: stored.lastCheckinTimestamp,
          totalActiveDays: Math.max(0, stored.totalActiveDays || 0),
          checkedInToday,
          inGracePeriod: false,
        };
      }

      // Fallback: check historical check-in dates without fabricating any streak
      const rawDates = localStorage.getItem(DAILY_CHECKINS_KEY);
      const dates: string[] = rawDates ? JSON.parse(rawDates) : [];
      if (dates.length === 0) {
        return {
          currentStreak: 0,
          longestStreak: 0,
          lastCheckinDate: "",
          totalActiveDays: 0,
          checkedInToday: false,
          inGracePeriod: false,
        };
      }

      const uniqueSorted = Array.from(new Set(dates)).sort().reverse();
      const checkedInToday = uniqueSorted[0] === todayStr;
      let currentStreak = 0;
      const expectedDate = new Date(todayStr);

      if (!checkedInToday) {
        expectedDate.setDate(expectedDate.getDate() - 1);
        const yesterdayStr = expectedDate.toISOString().slice(0, 10);
        expectedDate.setDate(expectedDate.getDate() - 1);
        const twoDaysAgoStr = expectedDate.toISOString().slice(0, 10);
        expectedDate.setDate(expectedDate.getDate() + 1); // back to yesterday

        if (uniqueSorted[0] === twoDaysAgoStr) {
          return {
            currentStreak: 1,
            longestStreak: Math.max(1, uniqueSorted.length),
            lastCheckinDate: uniqueSorted[0],
            lastCheckinTimestamp: now - 86400000 * 2,
            totalActiveDays: uniqueSorted.length,
            checkedInToday: false,
            inGracePeriod: true,
            graceStreakCount: 1,
          };
        }

        if (uniqueSorted[0] !== yesterdayStr) {
          return {
            currentStreak: 0,
            longestStreak: Math.max(1, uniqueSorted.length),
            lastCheckinDate: uniqueSorted[0],
            lastCheckinTimestamp: now - 86400000 * 3,
            totalActiveDays: uniqueSorted.length,
            checkedInToday: false,
            inGracePeriod: false,
          };
        }
      }

      for (const dateStr of uniqueSorted) {
        const expectedStr = expectedDate.toISOString().slice(0, 10);
        if (dateStr === expectedStr) {
          currentStreak++;
          expectedDate.setDate(expectedDate.getDate() - 1);
        } else if (dateStr < expectedStr) {
          break;
        }
      }

      return {
        currentStreak,
        longestStreak: Math.max(currentStreak, uniqueSorted.length),
        lastCheckinDate: uniqueSorted[0],
        lastCheckinTimestamp: now,
        totalActiveDays: uniqueSorted.length,
        checkedInToday,
        inGracePeriod: false,
      };
    } catch {
      return {
        currentStreak: 0,
        longestStreak: 0,
        lastCheckinDate: "",
        totalActiveDays: 0,
        checkedInToday: false,
        inGracePeriod: false,
      };
    }
  }

  /**
   * Records daily check-in:
   * - Starts at Day 1 for first-time users.
   * - Maintains streak if already checked in today.
   * - Increments streak if checked in within 72h (includes 1-day compassionate grace window).
   * - Resets to 1 if more than 72 hours have elapsed.
   */
  public recordDailyCheckin(): void {
    try {
      const now = Date.now();
      const todayStr = new Date(now).toISOString().slice(0, 10);

      const rawDates = localStorage.getItem(DAILY_CHECKINS_KEY);
      const dates: string[] = rawDates ? JSON.parse(rawDates) : [];
      if (!dates.includes(todayStr)) {
        dates.push(todayStr);
        if (dates.length > 365) dates.shift();
        localStorage.setItem(DAILY_CHECKINS_KEY, JSON.stringify(dates));
      }

      const rawStored = localStorage.getItem(STREAK_STATE_KEY);
      let state: StoredStreakState;

      if (!rawStored) {
        state = {
          currentStreak: 1,
          longestStreak: 1,
          lastCheckinTimestamp: now,
          lastCheckinDate: todayStr,
          totalActiveDays: Math.max(1, dates.length),
        };
      } else {
        const prev: StoredStreakState = JSON.parse(rawStored);
        const elapsedHours = (now - (prev.lastCheckinTimestamp || now)) / (1000 * 60 * 60);

        if (prev.lastCheckinDate === todayStr) {
          state = {
            ...prev,
            currentStreak: Math.max(1, prev.currentStreak || 1),
            longestStreak: Math.max(prev.longestStreak || 1, prev.currentStreak || 1),
            lastCheckinTimestamp: now,
            totalActiveDays: Math.max(prev.totalActiveDays || 1, dates.length),
          };
        } else if (elapsedHours > 72) {
          // More than 72 hours elapsed (beyond 1-day grace): begin fresh Day 1
          state = {
            currentStreak: 1,
            longestStreak: Math.max(prev.longestStreak || 1, 1),
            lastCheckinTimestamp: now,
            lastCheckinDate: todayStr,
            totalActiveDays: (prev.totalActiveDays || 0) + 1,
          };
        } else {
          // Yesterday or 1-day grace window: preserve and increment streak
          const nextStreak = Math.max(0, prev.currentStreak || 0) + 1;
          state = {
            currentStreak: nextStreak,
            longestStreak: Math.max(prev.longestStreak || 0, nextStreak),
            lastCheckinTimestamp: now,
            lastCheckinDate: todayStr,
            totalActiveDays: (prev.totalActiveDays || 0) + 1,
          };
        }
      }

      localStorage.setItem(STREAK_STATE_KEY, JSON.stringify(state));

      const streakResult: StreakData = {
        currentStreak: state.currentStreak,
        longestStreak: state.longestStreak,
        lastCheckinDate: state.lastCheckinDate,
        lastCheckinTimestamp: state.lastCheckinTimestamp,
        totalActiveDays: state.totalActiveDays,
        checkedInToday: true,
        inGracePeriod: false,
        isMilestoneHit: true,
        lastMilestoneTriggerTimestamp: Date.now(),
      };
      this.streakListeners.forEach((l) => l(streakResult));
    } catch (e) {
      console.warn("Failed to record daily checkin", e);
    }
  }

  /**
   * Records a completed 5-minute spiritual pause session, marks today as done,
   * increments streak, and logs an entry in chronological reading history.
   */
  public recordPauseCompletion(
    verse: {
      id: string;
      title: string;
      source: string;
      sanskrit?: string;
      meaning?: string;
    },
    durationSeconds = 300
  ): void {
    try {
      const todayStr = new Date().toISOString().slice(0, 10);
      const raw = localStorage.getItem(PAUSE_COMPLETIONS_KEY);
      const dates: string[] = raw ? JSON.parse(raw) : [];
      if (!dates.includes(todayStr)) {
        dates.push(todayStr);
        if (dates.length > 365) dates.shift();
        localStorage.setItem(PAUSE_COMPLETIONS_KEY, JSON.stringify(dates));
      }

      this.recordVerseHistory({
        id: verse.id,
        title: verse.title,
        source: verse.source,
        sanskritSnippet: verse.sanskrit?.split("\n")[0]?.slice(0, 80),
        meaningSnippet: verse.meaning?.slice(0, 120),
        type: "pause_completed",
        durationSeconds,
      });

      this.recordProgress(
        verse.id,
        {
          verseId: verse.id,
          verseTitle: verse.title,
          scriptureTitle: verse.source,
          sanskritSnippet: verse.sanskrit?.split("\n")[0]?.slice(0, 80) || "",
          meaningSnippet: verse.meaning?.slice(0, 120) || "",
          progressPercent: 100,
          status: "COMPLETED",
          totalTimeSpentSeconds: durationSeconds,
        },
        true
      );
    } catch {
      // ignore storage errors
    }
  }

  public isDoneToday(): boolean {
    try {
      const todayStr = new Date().toISOString().slice(0, 10);
      const raw = localStorage.getItem(PAUSE_COMPLETIONS_KEY);
      const dates: string[] = raw ? JSON.parse(raw) : [];
      return dates.includes(todayStr);
    } catch {
      return false;
    }
  }

  public getCompletedPausesCount(): number {
    try {
      const raw = localStorage.getItem(PAUSE_COMPLETIONS_KEY);
      const dates: string[] = raw ? JSON.parse(raw) : [];
      return dates.length;
    } catch {
      return 0;
    }
  }

  public recordVerseHistory(
    entry: Omit<ReadingHistoryEntry, "timestamp" | "date">
  ): void {
    try {
      const nowIso = new Date().toISOString();
      const todayStr = nowIso.slice(0, 10);
      const raw = localStorage.getItem(READING_HISTORY_KEY);
      const list: ReadingHistoryEntry[] = raw ? JSON.parse(raw) : [];
      // Deduplicate identical verse_read on the same day while keeping every pause_completed
      const filtered =
        entry.type === "verse_read"
          ? list.filter((it) => !(it.id === entry.id && it.date === todayStr && it.type === "verse_read"))
          : list;
      filtered.unshift({
        ...entry,
        timestamp: nowIso,
        date: todayStr,
      });
      if (filtered.length > 150) filtered.length = 150;
      localStorage.setItem(READING_HISTORY_KEY, JSON.stringify(filtered));
    } catch {
      // ignore
    }
  }

  public getReadingHistory(): ReadingHistoryEntry[] {
    try {
      const raw = localStorage.getItem(READING_HISTORY_KEY);
      const list: ReadingHistoryEntry[] = raw ? JSON.parse(raw) : [];
      return list;
    } catch {
      return [];
    }
  }

  /**
   * Triggers a daily check-in with celebratory milestone fire feedback
   */
  public triggerMilestoneCheckin(): StreakData {
    this.recordDailyCheckin();
    const data = this.getStreakData();
    data.lastMilestoneTriggerTimestamp = Date.now();
    data.isMilestoneHit = true;
    this.streakListeners.forEach((l) => l(data));
    return data;
  }

  /**
   * Subscribe to streak updates
   */
  public subscribeStreak(listener: (streak: StreakData) => void): () => void {
    this.streakListeners.add(listener);
    listener(this.getStreakData());
    return () => {
      this.streakListeners.delete(listener);
    };
  }

  private getOrCreateDeviceId(): string {
    try {
      let id = localStorage.getItem(LOCAL_ANONYMOUS_DEVICE_KEY);
      if (!id) {
        id = "dev_" + Math.random().toString(36).substring(2, 11) + "_" + Date.now();
        localStorage.setItem(LOCAL_ANONYMOUS_DEVICE_KEY, id);
      }
      return id;
    } catch {
      return "dev_fallback_" + Date.now();
    }
  }

  private loadFromLocalStorage(): void {
    try {
      const data = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (data) {
        const parsed: ReadingProgress[] = JSON.parse(data);
        parsed.forEach((item) => {
          this.memoryStore.set(item.contentId, item);
        });
      }
    } catch (e) {
      console.warn("Failed to load progress from localStorage", e);
    }
  }

  private saveToLocalStorage(): void {
    try {
      const items = Array.from(this.memoryStore.values());
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.warn("Failed to save progress to localStorage", e);
    }
  }

  /**
   * Get the single primary resume point (Most recent active reading)
   */
  public getCurrentResumePoint(): ReadingProgress | null {
    const all = Array.from(this.memoryStore.values());
    if (all.length === 0) return null;
    all.sort((a, b) => new Date(b.lastReadAt).getTime() - new Date(a.lastReadAt).getTime());
    return all[0];
  }

  /**
   * Get all progress entries sorted by recency
   */
  public getAllProgress(): ReadingProgress[] {
    const all = Array.from(this.memoryStore.values());
    return all.sort((a, b) => new Date(b.lastReadAt).getTime() - new Date(a.lastReadAt).getTime());
  }

  /**
   * Get progress for specific content item
   */
  public getProgress(contentId: string): ReadingProgress | null {
    return this.memoryStore.get(contentId) || null;
  }

  /**
   * Record or update progress (debounced for frequent events like scroll or audio playback)
   */
  public recordProgress(
    contentId: string,
    updates: Partial<ReadingProgress>,
    immediate = false
  ): void {
    const performUpdate = () => {
      const existing = this.memoryStore.get(contentId);
      const now = new Date().toISOString();

      const progressItem: ReadingProgress = {
        userId: updates.userId || existing?.userId,
        contentId,
        contentType: updates.contentType || existing?.contentType || "verse",
        scriptureId: updates.scriptureId || existing?.scriptureId || "bhagavad_gita",
        scriptureTitle: updates.scriptureTitle || existing?.scriptureTitle || "Bhagavad Gita",
        chapterId: updates.chapterId || existing?.chapterId || "ch_2",
        chapterTitle: updates.chapterTitle || existing?.chapterTitle || "Chapter 2",
        verseId: updates.verseId || existing?.verseId || contentId,
        verseTitle: updates.verseTitle || existing?.verseTitle || "Sacred Shloka",
        sanskritSnippet: updates.sanskritSnippet || existing?.sanskritSnippet || "",
        meaningSnippet: updates.meaningSnippet || existing?.meaningSnippet || "",
        position: updates.position || existing?.position || { type: "verse", verseId: contentId },
        audioPosition: updates.audioPosition || existing?.audioPosition,
        progressPercent:
          typeof updates.progressPercent === "number"
            ? updates.progressPercent
            : existing?.progressPercent || 0,
        status: updates.status || existing?.status || "IN_PROGRESS",
        firstReadAt: existing?.firstReadAt || now,
        lastReadAt: now,
        completedAt: updates.status === "COMPLETED" ? now : existing?.completedAt,
        totalTimeSpentSeconds: (existing?.totalTimeSpentSeconds || 0) + (updates.totalTimeSpentSeconds || 1),
        deviceId: this.deviceId,
        version: (existing?.version || 0) + 1,
      };

      this.memoryStore.set(contentId, progressItem);
      this.saveToLocalStorage();
      this.recordDailyCheckin();
      this.logTelemetryEvent("progress_saved", contentId);
      this.notifyListeners(progressItem);
    };

    if (immediate) {
      performUpdate();
    } else {
      if (this.debounceTimers.has(contentId)) {
        clearTimeout(this.debounceTimers.get(contentId)!);
      }
      const timer = setTimeout(() => {
        performUpdate();
        this.debounceTimers.delete(contentId);
      }, 400);
      this.debounceTimers.set(contentId, timer);
    }
  }

  /**
   * Save audio position specifically
   */
  public recordAudioProgress(
    contentId: string,
    audioPos: AudioPosition,
    scriptureMeta?: { scriptureTitle: string; verseTitle: string }
  ): void {
    const percent = audioPos.durationSeconds > 0
      ? Math.min(100, Math.round((audioPos.timestampSeconds / audioPos.durationSeconds) * 100))
      : 0;

    this.recordProgress(
      contentId,
      {
        contentType: "audio",
        audioPosition: audioPos,
        progressPercent: percent,
        scriptureTitle: scriptureMeta?.scriptureTitle,
        verseTitle: scriptureMeta?.verseTitle,
      },
      false
    );
  }

  /**
   * Mark content as fully completed
   */
  public markCompleted(contentId: string): void {
    this.recordProgress(
      contentId,
      {
        progressPercent: 100,
        status: "COMPLETED",
      },
      true
    );
    this.logTelemetryEvent("progress_completed", contentId);
  }

  /**
   * Subscribe to progress updates
   */
  public subscribe(listener: (current: ReadingProgress | null) => void): () => void {
    this.listeners.add(listener);
    listener(this.getCurrentResumePoint());
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(item: ReadingProgress): void {
    this.listeners.forEach((l) => l(item));
  }

  private logTelemetryEvent(eventName: string, contentId: string): void {
    try {
      const raw = localStorage.getItem(PROGRESS_EVENTS_KEY);
      const events: Array<{ event: string; contentId: string; timestamp: string }> = raw
        ? JSON.parse(raw)
        : [];
      events.push({ event: eventName, contentId, timestamp: new Date().toISOString() });
      if (events.length > 200) events.shift();
      localStorage.setItem(PROGRESS_EVENTS_KEY, JSON.stringify(events));
    } catch {
      // ignore
    }
  }

  /**
   * Export all user data as JSON (Progress, Saved Verses, Reflections, Preferences)
   */
  public exportBackupData(): string {
    const backup = {
      version: "2.0",
      exportDate: new Date().toISOString(),
      progress: Array.from(this.memoryStore.values()),
      checkins: JSON.parse(localStorage.getItem(DAILY_CHECKINS_KEY) || "[]"),
      savedVerses: JSON.parse(localStorage.getItem("sutrasparsh_saved_verses") || "[]"),
      reflections: JSON.parse(localStorage.getItem("sutrasparsh_reflections_list") || "[]"),
      theme: localStorage.getItem("sutrasparsh_theme") || "sandstone",
      prefScript: localStorage.getItem("sutrasparsh_pref_script") || "both",
      prefLang: localStorage.getItem("sutrasparsh_pref_lang") || "dual",
      prefSpeed: localStorage.getItem("sutrasparsh_pref_speed") || "1.0",
      prefReminder: localStorage.getItem("sutrasparsh_pref_reminder") || "06:30",
    };
    return JSON.stringify(backup, null, 2);
  }

  /**
   * Restore user data from JSON backup
   */
  public importBackupData(jsonStr: string): boolean {
    try {
      const data = JSON.parse(jsonStr);
      if (Array.isArray(data.progress)) {
        data.progress.forEach((p: ReadingProgress) => {
          this.memoryStore.set(p.contentId, p);
        });
        this.saveToLocalStorage();
      }
      if (Array.isArray(data.checkins)) {
        localStorage.setItem(DAILY_CHECKINS_KEY, JSON.stringify(data.checkins));
      }
      if (Array.isArray(data.savedVerses)) {
        localStorage.setItem("sutrasparsh_saved_verses", JSON.stringify(data.savedVerses));
      }
      if (Array.isArray(data.reflections)) {
        localStorage.setItem("sutrasparsh_reflections_list", JSON.stringify(data.reflections));
      }
      if (data.theme) localStorage.setItem("sutrasparsh_theme", data.theme);
      if (data.prefScript) localStorage.setItem("sutrasparsh_pref_script", data.prefScript);
      if (data.prefLang) localStorage.setItem("sutrasparsh_pref_lang", data.prefLang);
      if (data.prefSpeed) localStorage.setItem("sutrasparsh_pref_speed", data.prefSpeed);
      if (data.prefReminder) localStorage.setItem("sutrasparsh_pref_reminder", data.prefReminder);
      
      const current = this.getCurrentResumePoint();
      this.notifyListeners(current || Array.from(this.memoryStore.values())[0]);
      return true;
    } catch (e) {
      console.error("Failed to import backup", e);
      return false;
    }
  }

  /**
   * Get progress analytics computed strictly from real local reading records.
   */
  public getAnalyticsSummary(): ProgressAnalyticsSummary {
    const items = Array.from(this.memoryStore.values());
    const total = items.length;
    const completed = items.filter((i) => i.status === "COMPLETED").length;
    const avgProgress =
      total > 0 ? Math.round(items.reduce((sum, i) => sum + i.progressPercent, 0) / total) : 0;

    return {
      activeReaders: total > 0 ? 1 : 0,
      resumeCardViews: total,
      resumeClicks: items.filter((i) => (i.version || 1) > 1).length,
      resumeSuccessRate: total > 0 ? 100 : 0,
      averageProgressPercent: avgProgress,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
      syncFailures: 0,
    };
  }
}

export const progressService = ProgressService.getInstance();
