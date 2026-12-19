import React, { useEffect, useMemo, useState } from "react";
import {
  AlarmClock,
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Sparkles,
  Sunrise,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  brahmaMuhurtaAlarmService,
  computeBrahmaMuhurtaFromSunrise,
  formatCountdown,
  formatTime12h,
  VEDIC_TIME_PRESETS,
  WEEKDAY_OPTIONS,
  type AlarmStateSnapshot,
  type SnoozeDuration,
} from "../services/brahma-muhurta-alarm.service";
import type { AppTheme } from "../types";

export interface BrahmaMuhurtaTimerProps {
  theme?: AppTheme;
  onOpenPref?: () => void;
  compact?: boolean;
  onClose?: () => void;
}

export const BrahmaMuhurtaTimer: React.FC<BrahmaMuhurtaTimerProps> = ({
  onOpenPref,
  compact = false,
  onClose,
}) => {
  const [snapshot, setSnapshot] = useState<AlarmStateSnapshot>(() =>
    brahmaMuhurtaAlarmService.getSnapshot()
  );
  const [now, setNow] = useState<Date>(() => new Date());
  const [showWisdom, setShowWisdom] = useState(false);
  const [sunriseInput, setSunriseInput] = useState("06:00");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [requestingPermission, setRequestingPermission] = useState(false);

  useEffect(() => {
    const unsub = brahmaMuhurtaAlarmService.subscribe(setSnapshot);
    const tick = setInterval(() => setNow(new Date()), 1000);
    return () => {
      unsub();
      clearInterval(tick);
    };
  }, []);

  const flashStatus = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const { config, permission, nextAlarmAt, pushMode } = snapshot;

  const isInSacredWindow = useMemo(() => {
    const totalSecs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    return totalSecs >= 4 * 3600 + 24 * 60 && totalSecs <= 5 * 3600 + 18 * 60;
  }, [now]);

  const countdownLabel = useMemo(
    () => formatCountdown(nextAlarmAt, now),
    [nextAlarmAt, now]
  );

  const sunriseRecommendation = useMemo(
    () => computeBrahmaMuhurtaFromSunrise(sunriseInput),
    [sunriseInput]
  );

  const handleToggleEnabled = () => {
    const nextEnabled = !config.enabled;
    brahmaMuhurtaAlarmService.updateConfig({
      enabled: nextEnabled,
      snoozeUntilIso: null,
    });
    if (nextEnabled) {
      try {
        localStorage.setItem("sutrasparsh_muhurta_reminder", JSON.stringify(true));
      } catch {
        // ignore
      }
      flashStatus(`Daily alarm scheduled for ${formatTime12h(config.time)}`);
    } else {
      try {
        localStorage.setItem("sutrasparsh_muhurta_reminder", JSON.stringify(false));
      } catch {
        // ignore
      }
      flashStatus("Daily Brahma Muhūrta alarm paused");
    }
  };

  const handleSelectTime = (time: string) => {
    brahmaMuhurtaAlarmService.updateConfig({ time, snoozeUntilIso: null });
    flashStatus(`Alarm time updated to ${formatTime12h(time)}`);
  };

  const handleToggleDay = (dayIndex: number) => {
    const exists = config.days.includes(dayIndex);
    if (exists && config.days.length === 1) {
      flashStatus("Select at least one day for your daily alarm");
      return;
    }
    const nextDays = exists
      ? config.days.filter((d) => d !== dayIndex)
      : [...config.days, dayIndex].sort((a, b) => a - b);
    brahmaMuhurtaAlarmService.updateConfig({ days: nextDays });
  };

  const handleSelectSnooze = (snoozeMinutes: SnoozeDuration) => {
    brahmaMuhurtaAlarmService.updateConfig({ snoozeMinutes });
    flashStatus(`Snooze set to ${snoozeMinutes} minutes`);
  };

  const handleRequestPermission = async () => {
    setRequestingPermission(true);
    try {
      const result = await brahmaMuhurtaAlarmService.requestPermission();
      if (result === "granted") {
        brahmaMuhurtaAlarmService.updateConfig({ pushEnabled: true });
        flashStatus("Browser push notifications enabled");
      } else if (result === "denied") {
        flashStatus("Notifications blocked in browser settings — in-app alarm stays active");
      } else if (result === "unsupported") {
        flashStatus("This browser uses in-app alarm alerts & dawn chimes");
      }
    } finally {
      setRequestingPermission(false);
    }
  };

  const handleTestAlarm = () => {
    brahmaMuhurtaAlarmService.triggerAlarm("test");
  };

  const handlePreviewChime = () => {
    brahmaMuhurtaAlarmService.previewDawnChime();
    flashStatus("Playing gentle Vedic dawn chime…");
  };

  const permissionBadge = (() => {
    if (permission === "granted") {
      return {
        label: pushMode === "web-push" ? "Push Ready" : "Alerts Allowed",
        color: "var(--pc-teal)",
        icon: <CheckCircle2 className="w-3.5 h-3.5" />,
      };
    }
    if (permission === "denied") {
      return {
        label: "Blocked · In-App Only",
        color: "var(--pc-sin)",
        icon: <BellOff className="w-3.5 h-3.5" />,
      };
    }
    if (permission === "unsupported") {
      return {
        label: "In-App Alarm",
        color: "var(--pc-ink-soft)",
        icon: <AlarmClock className="w-3.5 h-3.5" />,
      };
    }
    return {
      label: "Permission Needed",
      color: "var(--pc-saf)",
      icon: <Bell className="w-3.5 h-3.5" />,
    };
  })();

  return (
    <div
      id="brahma-muhurta-timer-card"
      className={`pc-card pc-stack ${compact ? "p-4 space-y-4" : "p-5 sm:p-6 space-y-5"}`}
      style={{
        backgroundColor: "var(--pc-card)",
        color: "var(--pc-ink)",
      }}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b-2 border-dashed border-[var(--pc-edge)]">
        <div className="flex items-start gap-3">
          <div
            className="w-11 h-11 rounded-t-[18px] rounded-b-xl flex items-center justify-center flex-shrink-0 border-2 shadow-[0_3px_0_rgba(30,26,54,0.2)]"
            style={{
              backgroundColor: isInSacredWindow ? "var(--pc-saf)" : "var(--pc-ind)",
              borderColor: isInSacredWindow ? "var(--pc-saf-edge)" : "var(--pc-ind-edge)",
              color: "#fff",
            }}
          >
            <Sunrise className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="pc-display text-base sm:text-lg font-bold text-[var(--pc-ink)]">
                Brahma Muhūrta Alarm
              </h3>
              <span className="pc-tag pc-deva text-[10px]">ब्राह्म मुहूर्त</span>
              {isInSacredWindow && (
                <span
                  className="pc-tag text-[10px]"
                  style={{
                    backgroundColor: "var(--pc-leaf)",
                    color: "#fff",
                    borderColor: "var(--pc-leaf)",
                  }}
                >
                  <Sparkles className="w-3 h-3" /> Active Window
                </span>
              )}
            </div>
            <p className="text-xs mt-0.5 text-[var(--pc-ink-soft)]">
              Daily push notification & local dawn chime for shloka practice
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Paper-Cut Master Switch */}
          <button
            id="bm-alarm-master-toggle"
            type="button"
            role="switch"
            aria-checked={config.enabled}
            aria-label="Enable daily Brahma Muhurta alarm"
            onClick={handleToggleEnabled}
            className="pc-switch cursor-pointer"
            data-on={config.enabled ? "true" : "false"}
          />
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Brahma Muhurta alarm scheduler"
              className="pc-chip p-2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Countdown + Next Alarm Readout */}
      <div
        className="rounded-2xl border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{
          backgroundColor: "var(--pc-p2)",
          borderColor: "var(--pc-edge)",
        }}
      >
        <div className="space-y-0.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--pc-ink-soft)] flex items-center gap-1.5">
            <AlarmClock className="w-3.5 h-3.5 text-[var(--pc-saf)]" />
            <span>
              {config.snoozeUntilIso
                ? "Snoozed Alarm In"
                : config.enabled
                ? "Next Sacred Alarm In"
                : "Alarm Currently Paused"}
            </span>
          </div>
          <div
            id="bm-alarm-countdown"
            className="pc-display text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-[var(--pc-ink)]"
          >
            {config.enabled || config.snoozeUntilIso ? countdownLabel : formatTime12h(config.time)}
          </div>
          <div className="text-xs font-medium text-[var(--pc-ink-soft)]">
            {nextAlarmAt
              ? `Rings ${nextAlarmAt.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} at ${formatTime12h(config.time)}`
              : "Turn the switch on to schedule your daily dawn practice"}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            id="bm-permission-badge"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border-2"
            style={{
              backgroundColor: "var(--pc-card)",
              borderColor: "var(--pc-edge)",
              color: permissionBadge.color,
            }}
          >
            {permissionBadge.icon}
            <span>{permissionBadge.label}</span>
          </span>

          {permission !== "granted" && permission !== "unsupported" && (
            <button
              id="bm-enable-notifications-btn"
              type="button"
              onClick={handleRequestPermission}
              disabled={requestingPermission}
              className="pc-btn px-3.5 py-1.5 text-xs font-bold cursor-pointer flex items-center gap-1.5"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>{requestingPermission ? "Requesting…" : "Enable Notifications"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Time Picker & Vedic Presets */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="bm-alarm-time-input"
            className="text-xs font-bold uppercase tracking-wider text-[var(--pc-ink-soft)] flex items-center gap-1.5"
          >
            <Clock className="w-3.5 h-3.5 text-[var(--pc-saf)]" />
            <span>Alarm Time (Local)</span>
          </label>
          <span className="text-xs font-bold text-[var(--pc-saf)] tabular-nums">
            {formatTime12h(config.time)}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {VEDIC_TIME_PRESETS.map((preset) => {
            const active = config.time === preset.time;
            return (
              <button
                key={preset.time}
                id={`bm-preset-${preset.time.replace(":", "")}`}
                type="button"
                onClick={() => handleSelectTime(preset.time)}
                title={preset.subtitle}
                className="pc-chip px-3 py-1.5 text-xs font-bold cursor-pointer tabular-nums"
                data-active={active ? "true" : "false"}
                style={
                  active
                    ? {
                        backgroundColor: "var(--pc-saf)",
                        color: "#fff",
                        borderColor: "var(--pc-saf-edge)",
                      }
                    : undefined
                }
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            id="bm-alarm-time-input"
            type="time"
            value={config.time}
            onChange={(e) => handleSelectTime(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border-2 text-sm font-bold tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-saf)]"
            style={{
              backgroundColor: "var(--pc-paper)",
              borderColor: "var(--pc-edge)",
              color: "var(--pc-ink)",
            }}
          />

          <div
            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border-2"
            style={{
              backgroundColor: "var(--pc-p2)",
              borderColor: "var(--pc-edge)",
            }}
          >
            <label
              htmlFor="bm-sunrise-input"
              className="text-[11px] font-bold text-[var(--pc-ink-soft)] whitespace-nowrap"
            >
              Sunrise:
            </label>
            <input
              id="bm-sunrise-input"
              type="time"
              value={sunriseInput}
              onChange={(e) => setSunriseInput(e.target.value)}
              className="bg-transparent text-xs font-bold tabular-nums focus:outline-none text-[var(--pc-ink)]"
            />
            <button
              type="button"
              onClick={() => handleSelectTime(sunriseRecommendation.recommendedTime)}
              className="text-[11px] font-bold text-[var(--pc-saf)] hover:underline cursor-pointer whitespace-nowrap"
              title={`Window: ${sunriseRecommendation.startTime}–${sunriseRecommendation.endTime}`}
            >
              Use {sunriseRecommendation.recommendedTime}
            </button>
          </div>
        </div>
      </div>

      {/* Repeat Weekdays & Snooze Duration */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--pc-ink-soft)]">
            Repeat Days
          </div>
          <div className="flex items-center gap-1.5">
            {WEEKDAY_OPTIONS.map((day) => {
              const selected = config.days.includes(day.index);
              return (
                <button
                  key={day.index}
                  id={`bm-day-${day.index}`}
                  type="button"
                  onClick={() => handleToggleDay(day.index)}
                  aria-label={day.label}
                  aria-pressed={selected}
                  className="pc-chip w-9 h-9 p-0 flex items-center justify-center text-xs font-bold cursor-pointer"
                  data-active={selected ? "true" : "false"}
                  style={
                    selected
                      ? {
                          backgroundColor: "var(--pc-ind)",
                          color: "#fff",
                          borderColor: "var(--pc-ind-edge)",
                        }
                      : undefined
                  }
                >
                  {day.short}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--pc-ink-soft)]">
            Snooze Duration
          </div>
          <div className="flex items-center gap-2">
            {([5, 10, 15] as SnoozeDuration[]).map((mins) => {
              const selected = config.snoozeMinutes === mins;
              return (
                <button
                  key={mins}
                  id={`bm-snooze-${mins}`}
                  type="button"
                  onClick={() => handleSelectSnooze(mins)}
                  aria-pressed={selected}
                  className="pc-chip px-3.5 py-2 text-xs font-bold cursor-pointer tabular-nums"
                  data-active={selected ? "true" : "false"}
                  style={
                    selected
                      ? {
                          backgroundColor: "var(--pc-saf)",
                          color: "#fff",
                          borderColor: "var(--pc-saf-edge)",
                        }
                      : undefined
                  }
                >
                  {mins}m
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sound Chime & Test Controls */}
      <div
        className="rounded-2xl border-2 p-3.5 flex flex-wrap items-center justify-between gap-3"
        style={{
          backgroundColor: "var(--pc-p2)",
          borderColor: "var(--pc-edge)",
        }}
      >
        <div className="flex items-center gap-2.5">
          {config.soundEnabled ? (
            <Volume2 className="w-4 h-4 text-[var(--pc-saf)]" />
          ) : (
            <VolumeX className="w-4 h-4 text-[var(--pc-ink-soft)]" />
          )}
          <div>
            <div className="text-xs font-bold text-[var(--pc-ink)]">
              Gentle Dawn Singing-Bowl Chime
            </div>
            <div className="text-[11px] text-[var(--pc-ink-soft)]">
              Ascending 216–528 Hz tone plays only on alarm
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handlePreviewChime}
            className="pc-chip px-3 py-1.5 text-xs font-bold cursor-pointer"
          >
            Preview Chime
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={config.soundEnabled}
            aria-label="Toggle dawn alarm chime"
            onClick={() =>
              brahmaMuhurtaAlarmService.updateConfig({ soundEnabled: !config.soundEnabled })
            }
            className="pc-switch cursor-pointer"
            data-on={config.soundEnabled ? "true" : "false"}
          />
        </div>
      </div>

      {/* Primary Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="bm-test-alarm-btn"
            type="button"
            onClick={handleTestAlarm}
            className="pc-btn px-4 py-2.5 text-xs font-bold cursor-pointer flex items-center gap-1.5"
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>Test Alarm Now</span>
          </button>

          {onOpenPref && (
            <button
              type="button"
              onClick={onOpenPref}
              className="pc-btn-secondary px-3.5 py-2.5 text-xs font-bold cursor-pointer"
            >
              Preferences
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowWisdom((w) => !w)}
          aria-expanded={showWisdom}
          className="pc-chip px-3 py-2 text-xs font-bold cursor-pointer flex items-center gap-1"
        >
          <span>Why Brahma Muhūrta?</span>
          {showWisdom ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {statusMessage && (
        <div
          id="bm-status-toast"
          role="status"
          className="rounded-xl border-2 px-3.5 py-2 text-xs font-bold flex items-center gap-2 animate-fadeIn"
          style={{
            backgroundColor: "var(--pc-paper)",
            borderColor: "var(--pc-teal)",
            color: "var(--pc-teal)",
          }}
        >
          <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {showWisdom && (
        <div
          className="rounded-2xl border-2 border-dashed p-4 space-y-1.5 animate-fadeIn"
          style={{
            backgroundColor: "var(--pc-paper)",
            borderColor: "var(--pc-edge)",
          }}
        >
          <p className="pc-deva text-sm font-bold text-[var(--pc-ink)]">
            ब्राह्मे मुहूर्ते उत्तिष्ठेत् स्वस्थो रक्षार्थमायुषः ।
          </p>
          <p className="text-xs italic text-[var(--pc-ink-soft)]">
            “Arise during Brahma Muhūrta (96 to 48 minutes before sunrise) to protect vitality, clarity, and serene memory.” — Aṣṭāṅga Hṛdaya
          </p>
          <p className="text-[11px] text-[var(--pc-ink-soft)]">
            Keep this app installed as a PWA for reliable morning notifications. Your browser schedules local reminders while the app runs in the background or upon wake.
          </p>
        </div>
      )}
    </div>
  );
};
