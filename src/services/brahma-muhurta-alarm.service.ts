/**
 * Brahma Muhurta Local Alarm & Web Push Scheduler Service
 *
 * Manages:
 * - Persistent user schedule (`localStorage`) with weekday mask, time, snooze & dawn chime
 * - Pure, unit-testable schedule math (parseAlarmTime, computeNextAlarmDate, computeBrahmaMuhurtaFromSunrise, etc.)
 * - Drift-corrected local alarm scheduler (`setTimeout` + 20s heartbeat + `visibilitychange` catch-up)
 * - Browser Notification API permission flow + Service Worker `SHOW_ALARM_NOTIFICATION` / `pushManager` sync
 * - Listening for `OPEN_BRAHMA_MUHURTA` and `SNOOZE_BRAHMA_MUHURTA` messages from `public/sw-notifications.js`
 * - In-app `activeAlarm` state subscription for `BrahmaMuhurtaAlarmBanner`
 */

import { soundEngine } from "../utils/audio";

export const BRAHMA_MUHURTA_ALARM_STORAGE_KEY = "sutrasparsh_brahma_muhurta_alarm_v1";

export type SnoozeDuration = 5 | 10 | 15;
export type AlarmReason = "scheduled" | "snooze" | "test";
export type NotificationPermissionState = NotificationPermission | "unsupported";

export interface BrahmaMuhurtaAlarmConfig {
  enabled: boolean;
  /** Local 24-hour time string in HH:MM format, e.g. "04:30" */
  time: string;
  /** Allowed weekdays (0 = Sunday .. 6 = Saturday) */
  days: number[];
  soundEnabled: boolean;
  pushEnabled: boolean;
  snoozeMinutes: SnoozeDuration;
  /** Local YYYY-MM-DD of the most recent scheduled alarm trigger (prevents duplicate rings) */
  lastTriggeredDateKey: string | null;
  /** ISO timestamp when a snoozed alarm should fire */
  snoozeUntilIso: string | null;
}

export interface ActiveAlarmEvent {
  id: string;
  reason: AlarmReason;
  triggeredAt: string;
  scheduledTime: string;
  snoozeMinutes: SnoozeDuration;
}

export interface AlarmStateSnapshot {
  config: BrahmaMuhurtaAlarmConfig;
  permission: NotificationPermissionState;
  nextAlarmAt: Date | null;
  activeAlarm: ActiveAlarmEvent | null;
  pushMode: "web-push" | "local-sw-scheduler" | "unknown";
  isSyncedWithServer: boolean;
}

export const DEFAULT_BRAHMA_MUHURTA_ALARM_CONFIG: BrahmaMuhurtaAlarmConfig = {
  enabled: false,
  time: "04:30",
  days: [0, 1, 2, 3, 4, 5, 6],
  soundEnabled: true,
  pushEnabled: true,
  snoozeMinutes: 10,
  lastTriggeredDateKey: null,
  snoozeUntilIso: null,
};

export const VEDIC_TIME_PRESETS: Array<{ label: string; time: string; subtitle: string }> = [
  { label: "04:24", time: "04:24", subtitle: "Exact Brahma Muhurta (96 min pre-dawn)" },
  { label: "04:30", time: "04:30", subtitle: "Classic Dawn Sadhana" },
  { label: "05:00", time: "05:00", subtitle: "Early Morning Jap" },
  { label: "05:30", time: "05:30", subtitle: "Sunrise Prep" },
  { label: "06:00", time: "06:00", subtitle: "Gentle Pratah Smarana" },
];

export const WEEKDAY_OPTIONS: Array<{ index: number; short: string; label: string }> = [
  { index: 0, short: "S", label: "Sunday" },
  { index: 1, short: "M", label: "Monday" },
  { index: 2, short: "T", label: "Tuesday" },
  { index: 3, short: "W", label: "Wednesday" },
  { index: 4, short: "T", label: "Thursday" },
  { index: 5, short: "F", label: "Friday" },
  { index: 6, short: "S", label: "Saturday" },
];

// ---------------------------------------------------------------------------
// Pure, testable schedule helpers
// ---------------------------------------------------------------------------

export function parseAlarmTime(timeStr: string): { hour: number; minute: number } {
  if (typeof timeStr !== "string") {
    return { hour: 4, minute: 30 };
  }
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) {
    return { hour: 4, minute: 30 };
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return { hour: 4, minute: 30 };
  }
  return { hour, minute };
}

export function formatTime12h(timeStr: string): string {
  const { hour, minute } = parseAlarmTime(timeStr);
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${String(minute).padStart(2, "0")} ${period}`;
}

export function getLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Computes Brahma Muhurta window (traditionally 96 min to 48 min before local sunrise).
 */
export function computeBrahmaMuhurtaFromSunrise(sunriseTime: string): {
  startTime: string;
  endTime: string;
  recommendedTime: string;
} {
  const { hour, minute } = parseAlarmTime(sunriseTime);
  const sunriseMinutes = hour * 60 + minute;
  const wrap = (mins: number) => ((mins % 1440) + 1440) % 1440;
  const fmt = (mins: number) => {
    const w = wrap(mins);
    const h = Math.floor(w / 60);
    const m = w % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  };
  const start = fmt(sunriseMinutes - 96);
  const end = fmt(sunriseMinutes - 48);
  return { startTime: start, endTime: end, recommendedTime: start };
}

export function computeNextAlarmDate(
  config: Pick<BrahmaMuhurtaAlarmConfig, "enabled" | "time" | "days" | "lastTriggeredDateKey" | "snoozeUntilIso">,
  now: Date = new Date()
): Date | null {
  if (config.snoozeUntilIso) {
    const snoozeDate = new Date(config.snoozeUntilIso);
    if (!Number.isNaN(snoozeDate.getTime()) && snoozeDate.getTime() > now.getTime() - 60_000) {
      return snoozeDate;
    }
  }

  if (!config.enabled) return null;
  const validDays = Array.isArray(config.days) && config.days.length > 0
    ? new Set(config.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))
    : new Set([0, 1, 2, 3, 4, 5, 6]);
  if (validDays.size === 0) return null;

  const { hour, minute } = parseAlarmTime(config.time);

  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
      hour,
      minute,
      0,
      0
    );
    if (!validDays.has(candidate.getDay())) continue;
    if (candidate.getTime() <= now.getTime()) continue;
    if (offset === 0 && config.lastTriggeredDateKey === getLocalDateKey(candidate)) continue;
    return candidate;
  }

  return null;
}

export function formatCountdown(target: Date | null, now: Date = new Date()): string {
  if (!target) return "Off";
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) return "Now";
  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return `${days}d ${remHours}h ${String(minutes).padStart(2, "0")}m`;
  }
  return `${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
}

export function shouldFireNow(
  config: BrahmaMuhurtaAlarmConfig,
  now: Date = new Date(),
  graceWindowMs = 15 * 60 * 1000
): "snooze" | "scheduled" | null {
  // Check snooze first (works even if user paused the repeating alarm right after snoozing)
  if (config.snoozeUntilIso) {
    const snoozeMs = new Date(config.snoozeUntilIso).getTime();
    if (!Number.isNaN(snoozeMs)) {
      const elapsed = now.getTime() - snoozeMs;
      if (elapsed >= 0 && elapsed <= graceWindowMs) {
        return "snooze";
      }
    }
  }

  if (!config.enabled) return null;
  const activeDays = config.days.length > 0 ? config.days : [0, 1, 2, 3, 4, 5, 6];
  if (!activeDays.includes(now.getDay())) return null;

  const todayKey = getLocalDateKey(now);
  if (config.lastTriggeredDateKey === todayKey) return null;

  const { hour, minute } = parseAlarmTime(config.time);
  const scheduledToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0);
  const elapsed = now.getTime() - scheduledToday.getTime();
  if (elapsed >= 0 && elapsed <= graceWindowMs) {
    return "scheduled";
  }

  return null;
}

// ---------------------------------------------------------------------------
// Utility: Base64 URL -> Uint8Array for Web Push VAPID public key
// ---------------------------------------------------------------------------

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = typeof window !== "undefined" ? window.atob(base64) : "";
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function sanitizeConfig(raw: unknown): BrahmaMuhurtaAlarmConfig {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_BRAHMA_MUHURTA_ALARM_CONFIG };
  }
  const obj = raw as Record<string, unknown>;
  const validDays = Array.isArray(obj.days)
    ? Array.from(new Set(obj.days.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))).sort((a, b) => a - b)
    : [...DEFAULT_BRAHMA_MUHURTA_ALARM_CONFIG.days];

  const { hour, minute } = parseAlarmTime(typeof obj.time === "string" ? obj.time : "04:30");
  const normalizedTime = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

  const rawSnooze = Number(obj.snoozeMinutes);
  const snoozeMinutes: SnoozeDuration = rawSnooze === 5 || rawSnooze === 10 || rawSnooze === 15 ? rawSnooze : 10;

  return {
    enabled: Boolean(obj.enabled),
    time: normalizedTime,
    days: validDays.length > 0 ? validDays : [0, 1, 2, 3, 4, 5, 6],
    soundEnabled: obj.soundEnabled !== undefined ? Boolean(obj.soundEnabled) : true,
    pushEnabled: obj.pushEnabled !== undefined ? Boolean(obj.pushEnabled) : true,
    snoozeMinutes,
    lastTriggeredDateKey: typeof obj.lastTriggeredDateKey === "string" ? obj.lastTriggeredDateKey : null,
    snoozeUntilIso: typeof obj.snoozeUntilIso === "string" ? obj.snoozeUntilIso : null,
  };
}

// ---------------------------------------------------------------------------
// Singleton Scheduler Service
// ---------------------------------------------------------------------------

type StateListener = (snapshot: AlarmStateSnapshot) => void;
type OpenShlokaHandler = () => void;

class BrahmaMuhurtaAlarmService {
  private config: BrahmaMuhurtaAlarmConfig = { ...DEFAULT_BRAHMA_MUHURTA_ALARM_CONFIG };
  private activeAlarm: ActiveAlarmEvent | null = null;
  private pushMode: "web-push" | "local-sw-scheduler" | "unknown" = "unknown";
  private isSyncedWithServer = false;
  private listeners = new Set<StateListener>();
  private openShlokaHandlers = new Set<OpenShlokaHandler>();
  private timeoutId: ReturnType<typeof setTimeout> | null = null;
  private heartbeatId: ReturnType<typeof setInterval> | null = null;
  private started = false;
  private visibilityListener: (() => void) | null = null;
  private swMessageListener: ((event: MessageEvent) => void) | null = null;
  private storageListener: ((event: StorageEvent) => void) | null = null;

  constructor() {
    this.config = this.loadConfig();
  }

  private loadConfig(): BrahmaMuhurtaAlarmConfig {
    if (typeof window === "undefined") {
      return { ...DEFAULT_BRAHMA_MUHURTA_ALARM_CONFIG };
    }
    try {
      const raw = window.localStorage.getItem(BRAHMA_MUHURTA_ALARM_STORAGE_KEY);
      if (raw) {
        return sanitizeConfig(JSON.parse(raw));
      }
    } catch {
      // Fallback to defaults if storage is unavailable
    }
    return { ...DEFAULT_BRAHMA_MUHURTA_ALARM_CONFIG };
  }

  private saveConfig(): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(BRAHMA_MUHURTA_ALARM_STORAGE_KEY, JSON.stringify(this.config));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  public getPermissionState(): NotificationPermissionState {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return "unsupported";
    }
    return Notification.permission;
  }

  public getSnapshot(): AlarmStateSnapshot {
    return {
      config: { ...this.config, days: [...this.config.days] },
      permission: this.getPermissionState(),
      nextAlarmAt: computeNextAlarmDate(this.config),
      activeAlarm: this.activeAlarm ? { ...this.activeAlarm } : null,
      pushMode: this.pushMode,
      isSyncedWithServer: this.isSyncedWithServer,
    };
  }

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public onOpenShloka(handler: OpenShlokaHandler): () => void {
    this.openShlokaHandlers.add(handler);
    return () => {
      this.openShlokaHandlers.delete(handler);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => {
      try {
        fn(snap);
      } catch {
        // Isolate subscriber errors
      }
    });
  }

  public start(): void {
    if (this.started || typeof window === "undefined") return;
    this.started = true;
    this.config = this.loadConfig();

    this.reschedule();
    this.checkNow();

    // 20-second drift-corrected heartbeat
    this.heartbeatId = setInterval(() => {
      this.checkNow();
    }, 20_000);

    // Catch up immediately when returning to the tab or unlocking the device
    this.visibilityListener = () => {
      if (document.visibilityState === "visible") {
        this.checkNow();
        this.reschedule();
        this.emit();
      }
    };
    document.addEventListener("visibilitychange", this.visibilityListener);

    // Listen to actions sent back from `public/sw-notifications.js`
    if ("serviceWorker" in navigator) {
      this.swMessageListener = (event: MessageEvent) => {
        const data = event.data;
        if (!data || typeof data !== "object") return;
        if (data.type === "OPEN_BRAHMA_MUHURTA") {
          this.dismissActiveAlarm();
          this.openShlokaHandlers.forEach((fn) => fn());
        } else if (data.type === "SNOOZE_BRAHMA_MUHURTA") {
          const mins = Number(data.snoozeMinutes);
          const safeMins: SnoozeDuration = mins === 5 || mins === 10 || mins === 15 ? mins : this.config.snoozeMinutes;
          this.snoozeActiveAlarm(safeMins);
        }
      };
      navigator.serviceWorker.addEventListener("message", this.swMessageListener);
    }

    // Keep multiple tabs synchronized
    this.storageListener = (event: StorageEvent) => {
      if (event.key === BRAHMA_MUHURTA_ALARM_STORAGE_KEY) {
        this.config = this.loadConfig();
        this.reschedule();
        this.emit();
      }
    };
    window.addEventListener("storage", this.storageListener);

    // Best-effort status check with backend push route
    void this.refreshServerStatus();
  }

  public stop(): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    if (this.heartbeatId) {
      clearInterval(this.heartbeatId);
      this.heartbeatId = null;
    }
    if (this.visibilityListener && typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.visibilityListener);
      this.visibilityListener = null;
    }
    if (this.swMessageListener && typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.removeEventListener("message", this.swMessageListener);
      this.swMessageListener = null;
    }
    if (this.storageListener && typeof window !== "undefined") {
      window.removeEventListener("storage", this.storageListener);
      this.storageListener = null;
    }
    this.started = false;
  }

  private reschedule(): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    const next = computeNextAlarmDate(this.config);
    if (!next) return;
    // Cap timeout delay to prevent 32-bit overflow (~24.8 days)
    const maxDelay = 24 * 60 * 60 * 1000;
    const delay = Math.min(Math.max(1000, next.getTime() - Date.now()), maxDelay);
    this.timeoutId = setTimeout(() => {
      this.checkNow();
      this.reschedule();
    }, delay);
  }

  private checkNow(): void {
    const dueReason = shouldFireNow(this.config, new Date());
    if (dueReason) {
      this.triggerAlarm(dueReason);
    }
  }

  public updateConfig(patch: Partial<BrahmaMuhurtaAlarmConfig>): BrahmaMuhurtaAlarmConfig {
    this.config = sanitizeConfig({ ...this.config, ...patch });
    this.saveConfig();
    this.reschedule();
    this.emit();
    if (this.config.enabled && this.config.pushEnabled) {
      void this.syncSubscriptionWithServer();
    }
    return this.getSnapshot().config;
  }

  public async requestPermission(): Promise<NotificationPermissionState> {
    if (typeof window === "undefined" || !("Notification" in window)) {
      this.emit();
      return "unsupported";
    }
    try {
      const result = await Notification.requestPermission();
      this.emit();
      if (result === "granted") {
        await this.syncSubscriptionWithServer();
      }
      return result;
    } catch {
      this.emit();
      return Notification.permission;
    }
  }

  public async refreshServerStatus(): Promise<void> {
    try {
      const res = await fetch("/api/notifications/status");
      if (!res.ok) return;
      const data = await res.json();
      if (data?.pushMode === "web-push" || data?.pushMode === "local-sw-scheduler") {
        this.pushMode = data.pushMode;
        this.emit();
      }
    } catch {
      // Backend optional when offline
    }
  }

  public async syncSubscriptionWithServer(): Promise<boolean> {
    if (typeof window === "undefined") return false;
    try {
      const keyRes = await fetch("/api/notifications/vapid-public-key");
      const keyData = keyRes.ok ? await keyRes.json() : null;
      const vapidPublicKey: string | null = keyData?.vapidPublicKey ?? keyData?.publicKey ?? null;
      if (keyData?.pushMode === "web-push" || keyData?.pushMode === "local-sw-scheduler") {
        this.pushMode = keyData.pushMode;
      }

      let pushSubscription: PushSubscriptionJSON | null = null;
      if (vapidPublicKey && "serviceWorker" in navigator && "PushManager" in window && this.getPermissionState() === "granted") {
        try {
          const registration = await navigator.serviceWorker.ready;
          let existing = await registration.pushManager.getSubscription();
          if (!existing) {
            existing = await registration.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
            });
          }
          pushSubscription = existing.toJSON();
        } catch {
          // Graceful fallback to local SW notification scheduler
        }
      }

      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const subRes = await fetch("/api/notifications/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: pushSubscription?.endpoint || `local://browser-alarm-scheduler/${encodeURIComponent(timezone)}`,
          keys: pushSubscription?.keys,
          schedule: {
            enabled: this.config.enabled,
            time: this.config.time,
            days: this.config.days,
            snoozeMinutes: this.config.snoozeMinutes,
            timezoneOffsetMinutes: -new Date().getTimezoneOffset(),
          },
        }),
      });

      this.isSyncedWithServer = subRes.ok;
      this.emit();
      return subRes.ok;
    } catch {
      this.isSyncedWithServer = false;
      this.emit();
      return false;
    }
  }

  public triggerAlarm(reason: AlarmReason = "scheduled"): ActiveAlarmEvent {
    const now = new Date();
    if (reason === "scheduled") {
      this.config = {
        ...this.config,
        lastTriggeredDateKey: getLocalDateKey(now),
        snoozeUntilIso: null,
      };
      this.saveConfig();
    } else if (reason === "snooze") {
      this.config = {
        ...this.config,
        snoozeUntilIso: null,
      };
      this.saveConfig();
    }

    const event: ActiveAlarmEvent = {
      id: `bm-alarm-${now.getTime()}`,
      reason,
      triggeredAt: now.toISOString(),
      scheduledTime: this.config.time,
      snoozeMinutes: this.config.snoozeMinutes,
    };
    this.activeAlarm = event;

    // Gentle ascending Vedic dawn chime (only plays when alarm fires or previewed)
    if (this.config.soundEnabled || reason === "test") {
      soundEngine.playBrahmaMuhurtaAlarm(reason !== "test");
    }

    // Dispatch browser/service-worker notification when permitted
    if (this.config.pushEnabled || reason === "test") {
      void this.showSystemNotification(event);
    }

    this.reschedule();
    this.emit();
    return event;
  }

  private async showSystemNotification(event: ActiveAlarmEvent): Promise<void> {
    if (this.getPermissionState() !== "granted") return;

    const title =
      event.reason === "test"
        ? "Brahma Muhurta Alarm Test"
        : event.reason === "snooze"
        ? "Brahma Muhurta Reminder"
        : "Brahma Muhurta Shloka Practice";

    const body = "Dawn stillness has arrived. Begin today's sacred shloka reflection with a calm mind.";

    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg?.active) {
          reg.active.postMessage({
            type: "SHOW_ALARM_NOTIFICATION",
            payload: {
              title,
              body,
              tag: "sutrasparsh-brahma-muhurta",
              url: "/?view=home&source=brahma-muhurta",
              snoozeMinutes: event.snoozeMinutes,
            },
          });
          return;
        }
      }
      // Direct Notification API fallback if SW is not active yet (e.g. dev mode)
      new Notification(title, {
        body,
        icon: "/assets/aistudio/icon_173da8aa.png",
        badge: "/assets/aistudio/icon_173da8aa.png",
        tag: "sutrasparsh-brahma-muhurta",
        requireInteraction: event.reason !== "test",
      });
    } catch {
      // In-app Paper-Cut alarm banner remains visible even if OS notifications are blocked
    }
  }

  public snoozeActiveAlarm(minutes?: SnoozeDuration): void {
    const snoozeMins = minutes ?? this.config.snoozeMinutes;
    const snoozeUntil = new Date(Date.now() + snoozeMins * 60_000).toISOString();
    soundEngine.stopBrahmaMuhurtaAlarm();
    this.activeAlarm = null;
    this.config = {
      ...this.config,
      snoozeUntilIso: snoozeUntil,
    };
    this.saveConfig();
    this.reschedule();
    this.emit();
  }

  public dismissActiveAlarm(): void {
    soundEngine.stopBrahmaMuhurtaAlarm();
    this.activeAlarm = null;
    this.config = {
      ...this.config,
      snoozeUntilIso: null,
    };
    this.saveConfig();
    this.reschedule();
    this.emit();
  }

  public requestOpenTodayShloka(): void {
    this.dismissActiveAlarm();
    this.openShlokaHandlers.forEach((fn) => fn());
  }

  public previewDawnChime(): void {
    soundEngine.playBrahmaMuhurtaAlarm(false);
  }

  public stopDawnChime(): void {
    soundEngine.stopBrahmaMuhurtaAlarm();
  }
}

export const brahmaMuhurtaAlarmService = new BrahmaMuhurtaAlarmService();
