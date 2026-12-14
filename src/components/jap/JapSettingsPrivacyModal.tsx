import React, { useState } from "react";
import { X, Bell, Shield, Download, Trash2, Check, AlertTriangle } from "lucide-react";
import { ModalPortal } from "../ModalPortal";
import { FestiveToranBackdrop } from "../FestiveToranBackdrop";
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

  const isDark = theme !== "light" && theme !== "prism-pulse";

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
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#17121f]/75 backdrop-blur-md p-3 sm:p-4 overflow-y-auto animate-fadeIn"
        onClick={onClose}
      >
        <div
          id="jap-settings-privacy-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Reminders, Privacy & Your Data"
          onClick={(e) => e.stopPropagation()}
          className="pc-unfold-arch relative w-full max-w-lg rounded-t-[34px] rounded-b-[26px] bg-[var(--pc-card)] border-2 border-[var(--pc-edge)] text-[var(--pc-ink)] shadow-[0_10px_0_var(--pc-edge),0_28px_56px_rgba(0,0,0,0.45)] overflow-hidden my-auto"
        >
          {/* Subtle Paper Grain */}
          <div className="pc-paper-grain absolute inset-0 pointer-events-none z-0" aria-hidden="true" />

          {/* Consistent Festive Toran Header Navbar */}
          <div className="pc-toran-modal-header">
            <FestiveToranBackdrop variant="modal" isDarkMood={isDark} />
            <div className="pc-toran-navbar-overlay !min-h-[70px] px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-11 shrink-0 rounded-t-full rounded-b-xl bg-[var(--pc-saf)] text-[#2a1305] shadow-[0_3px_0_var(--pc-saf-edge)] grid place-items-center"
                  aria-hidden="true"
                >
                  <Shield className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="pc-eyebrow !text-[10px] block truncate">
                    नियम एवं गोपनीयता • Naam Jap Sanctuary
                  </span>
                  <h3 className="pc-display text-lg sm:text-xl font-extrabold text-[var(--pc-ink)] truncate">
                    Reminders, Privacy &amp; Your Data
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="pc-toran-control w-9 h-9 rounded-full grid place-items-center cursor-pointer shrink-0"
                aria-label="Close settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Paper-Cut Modal Body */}
          <div className="relative z-10 p-5 sm:p-6 space-y-5">
            {feedback && (
              <div
                role="status"
                className="p-3 rounded-2xl bg-[var(--pc-paper)] border-2 border-[var(--pc-leaf)] text-[var(--pc-leaf)] text-xs font-bold shadow-[0_3px_0_var(--pc-edge)] flex items-center gap-2 animate-fadeIn"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>{feedback}</span>
              </div>
            )}

            {/* Module E: Opt-in Reminders (Cut-Paper Card Inset) */}
            <div className="rounded-2xl bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] shadow-[0_4px_0_var(--pc-edge)] p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-t-full rounded-b-lg bg-[var(--pc-card)] border border-[var(--pc-edge)] shadow-[0_2px_0_var(--pc-edge)] grid place-items-center text-[var(--pc-saf-edge)] shrink-0">
                    <Bell className="w-4 h-4 text-[var(--pc-saf)]" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="pc-display font-bold text-sm text-[var(--pc-ink)]">
                      Gentle Daily Reminder
                    </h4>
                    <p className="text-[11px] text-[var(--pc-ink-soft)] leading-snug">
                      Optional, respectful reminder — max once per day, never pushy.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={reminder.enabled}
                  onClick={handleToggleReminder}
                  className="inline-flex items-center gap-2 shrink-0 cursor-pointer bg-transparent border-0 p-0"
                >
                  <span className="text-[11px] font-bold text-[var(--pc-ink-soft)]">
                    {reminder.enabled ? "Enabled" : "Off"}
                  </span>
                  <span className={`pc-switch ${reminder.enabled ? "pc-switch-on" : ""}`} />
                </button>
              </div>

              {reminder.enabled && (
                <div className="space-y-3 pt-3 border-t-2 border-dashed border-[var(--pc-edge)]">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <label htmlFor="jap-reminder-time" className="font-bold text-[var(--pc-ink)]">
                      Preferred Time
                    </label>
                    <input
                      id="jap-reminder-time"
                      type="time"
                      value={reminder.timeHHMM}
                      onChange={(e) => naamJapService.updateReminder({ timeHHMM: e.target.value })}
                      className="px-3 py-1.5 rounded-full border-2 border-[var(--pc-edge)] bg-[var(--pc-card)] text-[var(--pc-ink)] shadow-[0_2px_0_var(--pc-edge)] font-mono text-xs font-bold focus:outline-none focus:border-[var(--pc-saf)]"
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
                          className={`pc-chip !min-h-[32px] !py-1 !px-2.5 !text-[11px] border border-[var(--pc-edge)] ${
                            active ? "pc-chip-active" : "opacity-75"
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
                    <p className="text-[11px] text-[var(--pc-ink-soft)] leading-relaxed bg-[var(--pc-card)] rounded-xl p-2.5 border border-dashed border-[var(--pc-edge)]">
                      Browser notifications are currently off on this device. You will instead see a
                      quiet, dismissible in-app reminder banner on your chosen days — no system
                      popups.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Module H: Privacy & Data Ownership (Cut-Paper Card Inset) */}
            <div className="rounded-2xl bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] shadow-[0_4px_0_var(--pc-edge)] p-4 space-y-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-t-full rounded-b-lg bg-[var(--pc-card)] border border-[var(--pc-edge)] shadow-[0_2px_0_var(--pc-edge)] grid place-items-center text-[var(--pc-leaf)] shrink-0">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="pc-display font-bold text-sm text-[var(--pc-ink)]">
                    Privacy &amp; Data Control
                  </h4>
                  <p className="text-[11px] text-[var(--pc-ink-soft)]">
                    Your Sankalp notes and Jap counts remain strictly yours.
                  </p>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs cursor-pointer p-3 rounded-xl bg-[var(--pc-card)] border border-[var(--pc-edge)]">
                <input
                  type="checkbox"
                  checked={privacy.practiceAnalyticsConsent}
                  onChange={(e) =>
                    naamJapService.updatePrivacyPreferences({
                      practiceAnalyticsConsent: e.target.checked,
                    })
                  }
                  className="mt-0.5 accent-[#f2a33a] w-4 h-4 cursor-pointer"
                />
                <span className="text-[var(--pc-ink)] leading-relaxed">
                  Allow anonymous feature usage analytics (never includes your private Sankalp notes).
                </span>
              </label>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="pc-btn pc-btn-secondary flex-1 !min-h-[42px] !text-xs border-2 border-[var(--pc-edge)]"
                >
                  <Download className="w-4 h-4 text-[var(--pc-teal)]" />
                  <span>Export My Jap Data (JSON)</span>
                </button>

                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="pc-btn flex-1 !min-h-[42px] !text-xs !bg-[#d9472b] !text-white !shadow-[0_4px_0_#a8341d]"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete All Jap Data</span>
                  </button>
                ) : (
                  <div className="w-full p-3.5 rounded-2xl border-2 border-[#d9472b]/50 bg-[var(--pc-card)] shadow-[0_3px_0_var(--pc-edge)] space-y-2.5 animate-fadeIn">
                    <div className="flex items-start gap-2 text-xs text-[#d9472b] font-semibold">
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
                        className="pc-btn !min-h-[36px] !py-1.5 !px-4 !text-xs !bg-[#d9472b] !text-white !shadow-[0_3px_0_#a8341d]"
                      >
                        Confirm Delete All
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="pc-btn pc-btn-secondary !min-h-[36px] !py-1.5 !px-4 !text-xs border border-[var(--pc-edge)]"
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
      </div>
    </ModalPortal>
  );
};
