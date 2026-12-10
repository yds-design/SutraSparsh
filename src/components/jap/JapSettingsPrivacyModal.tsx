import React, { useState } from "react";
import { X, Bell, Shield, Download, Trash2, Check, AlertTriangle } from "lucide-react";
import { ModalPortal } from "../ModalPortal";
import type {
  JapPrivacyPreferences,
  JapReminderConfig,
} from "../../types/naamJap";
import type { AppTheme } from "../../types";
import { naamJapService } from "../../services/naam-jap.service";

interface JapSettingsPrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
  reminder: JapReminderConfig;
  privacy: JapPrivacyPreferences;
  theme?: AppTheme;
}

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const JapSettingsPrivacyModal: React.FC<JapSettingsPrivacyModalProps> = ({
  isOpen,
  onClose,
  reminder,
  privacy,
  theme = "light",
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const isLight = theme === "light" || theme === "prism-pulse";

  const handleToggleReminder = async () => {
    const nextEnabled = !reminder.enabled;
    await naamJapService.updateReminder({ enabled: nextEnabled }, nextEnabled);
    setFeedback(
      nextEnabled
        ? "Daily reminder enabled. You can pause or adjust it anytime."
        : "Daily reminder turned off."
    );
    setTimeout(() => setFeedback(null), 2800);
  };

  const handleToggleDay = (dayIndex: number) => {
    const exists = reminder.daysOfWeek.includes(dayIndex);
    const updated = exists
      ? reminder.daysOfWeek.filter((d) => d !== dayIndex)
      : [...reminder.daysOfWeek, dayIndex].sort();
    naamJapService.updateReminder({ daysOfWeek: updated.length > 0 ? updated : [dayIndex] });
  };

  const handleExportJson = () => {
    const payload = naamJapService.exportAllJapData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sutrasparsh-108-naam-jap-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setFeedback("All Naam Jap & Sankalp data exported as JSON.");
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleDeleteAll = () => {
    naamJapService.deleteAllJapData();
    setConfirmDelete(false);
    setFeedback("All local Naam Jap counts, history, sankalps, and reminders have been cleared.");
    setTimeout(() => setFeedback(null), 3500);
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
        <div
          className={`w-full max-w-lg rounded-3xl border p-6 space-y-5 shadow-2xl ${
            isLight
              ? "bg-white border-stone-200 text-stone-900"
              : "bg-stone-900 border-stone-700 text-stone-100"
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="font-serif-sacred text-xl font-bold">
              Reminders, Privacy & Your Data
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Close settings"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {feedback && (
            <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-500 text-xs flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Module E: Opt-in Reminders */}
          <div className="space-y-3 pb-4 border-b border-current/10">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-500" />
                <div>
                  <h4 className="font-bold text-sm">Gentle Daily Reminder</h4>
                  <p className="text-[11px] opacity-70">
                    Optional, respectful reminder — max once per day, never pushy.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggleReminder}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  reminder.enabled
                    ? "bg-amber-500 border-amber-500 text-stone-950"
                    : isLight
                    ? "bg-stone-100 border-stone-200 text-stone-700"
                    : "bg-white/5 border-white/15 text-stone-300"
                }`}
              >
                {reminder.enabled ? "Enabled" : "Off"}
              </button>
            </div>

            {reminder.enabled && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <label htmlFor="jap-reminder-time" className="font-semibold opacity-80">
                    Preferred Time
                  </label>
                  <input
                    id="jap-reminder-time"
                    type="time"
                    value={reminder.timeHHMM}
                    onChange={(e) => naamJapService.updateReminder({ timeHHMM: e.target.value })}
                    className={`px-3 py-1.5 rounded-xl border font-mono text-xs ${
                      isLight
                        ? "bg-stone-50 border-stone-200 text-stone-900"
                        : "bg-stone-950 border-stone-700 text-stone-100"
                    }`}
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {DAY_LABELS.map((day, idx) => {
                    const active = reminder.daysOfWeek.includes(idx);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => handleToggleDay(idx)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          active
                            ? "bg-amber-500/20 border-amber-500/50 text-amber-500"
                            : "border-current/15 opacity-60"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>

                {/* Non-nagging browser permission fallback (AC-6) */}
                {(reminder.permissionState === "denied" ||
                  reminder.permissionState === "unsupported") && (
                  <p className="text-[11px] opacity-75 leading-relaxed">
                    Browser notifications are currently off on this device. You will instead see a
                    quiet, dismissible in-app reminder banner on your chosen days — no system
                    popups.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Module H: Privacy & Data Ownership (AC-5) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-500" />
              <h4 className="font-bold text-sm">Privacy & Data Control</h4>
            </div>

            <label className="flex items-start gap-2.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={privacy.practiceAnalyticsConsent}
                onChange={(e) =>
                  naamJapService.updatePrivacyPreferences({
                    practiceAnalyticsConsent: e.target.checked,
                  })
                }
                className="mt-0.5 accent-amber-500"
              />
              <span className="opacity-85 leading-relaxed">
                Allow anonymous feature usage analytics (never includes your private Sankalp notes).
              </span>
            </label>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleExportJson}
                className={`flex-1 min-h-[44px] px-4 rounded-2xl border text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
                  isLight
                    ? "bg-stone-50 border-stone-200 text-stone-800 hover:border-amber-400"
                    : "bg-white/5 border-white/15 text-stone-100 hover:bg-white/10"
                }`}
              >
                <Download className="w-4 h-4" />
                <span>Export My Jap Data (JSON)</span>
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="flex-1 min-h-[44px] px-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 text-rose-500 text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-rose-500/20 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete All Jap Data</span>
                </button>
              ) : (
                <div className="w-full p-3.5 rounded-2xl border border-rose-500/45 bg-rose-500/10 space-y-2.5">
                  <div className="flex items-start gap-2 text-xs text-rose-500">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      This will permanently erase your local 108 Naam Jap counter, streaks, history,
                      sankalps, and reminder settings.
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDeleteAll}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Confirm Delete All
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-4 py-2 rounded-xl border border-current/20 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
