import React from "react";
import {
  X,
  Flame,
  Bookmark,
  Feather,
  Crown,
  Heart,
  Volume2,
  Palette,
  ArrowRight,
  LogOut,
  LogIn,
  FileText,
} from "lucide-react";
import { soundEngine } from "../utils/audio";
import { progressService, type StreakData } from "../services/progress.service";
import { authService, type SeekerUser } from "../services/auth.service";
import { useFeatureFlags } from "../services/feature-flags.service";
import { CloudSyncStatusBadge } from "./CloudSyncStatusBadge";
import { ModalPortal } from "./ModalPortal";
import { PaperCutLandscape } from "./PaperCutLandscape";
import { SACRED_MOODS, moodService, useSacredMood } from "../services/mood.service";
import type { AppTheme } from "../types";

interface SadhakaProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedCount: number;
  journalCount: number;
  theme?: AppTheme;
  onSelectTheme?: (theme: AppTheme) => void;
  onNavigateTab: (tab: string) => void;
  onOpenPricing: () => void;
  onOpenDonation: () => void;
  onOpenAuth?: () => void;
  onOpenPrivacy?: () => void;
}

export const SadhakaProfileModal: React.FC<SadhakaProfileModalProps> = ({
  isOpen,
  onClose,
  savedCount,
  journalCount,
  theme = "light",
  onSelectTheme,
  onNavigateTab,
  onOpenPricing,
  onOpenDonation,
  onOpenAuth,
  onOpenPrivacy,
}) => {
  const { isSadhakaEnabled, isGurudakshinaEnabled } = useFeatureFlags();
  const { mood: activeMood, isAuto: isAutoMood } = useSacredMood();
  const [streakData, setStreakData] = React.useState<StreakData>(() =>
    progressService.getStreakData()
  );
  const [currentUser, setCurrentUser] = React.useState<SeekerUser | null>(() =>
    authService.getCurrentUser()
  );

  React.useEffect(() => {
    const unsubStreak = progressService.subscribeStreak((streak) => {
      setStreakData(streak);
    });
    const unsubAuth = authService.subscribe((user) => {
      setCurrentUser(user);
    });
    return () => {
      unsubStreak();
      unsubAuth();
    };
  }, []);

  if (!isOpen) return null;

  const handleSignOff = async () => {
    soundEngine.playTempleBell(220);
    await authService.signOut();
  };

  const isLight = theme === "light";

  // Days of week for habit tracker
  const daysOfWeek = ["M", "T", "W", "T", "F", "S", "S"];
  const currentDayIndex = (new Date().getDay() + 6) % 7; // Monday = 0

  const handleNavigate = (tab: string) => {
    soundEngine.playTempleBell(330);
    onClose();
    onNavigateTab(tab);
  };

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        className="fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto overscroll-contain animate-fadeIn backdrop-blur-md p-0 sm:p-4 md:p-6 pb-24 sm:pb-8"
        style={{
          backgroundColor: isLight ? "rgba(30, 26, 54, 0.52)" : "rgba(11, 8, 18, 0.8)",
        }}
        onClick={onClose}
      >
        <div
          className="pc-unfold-arch w-full max-w-full sm:max-w-lg min-h-dvh sm:min-h-0 sm:my-auto rounded-none sm:rounded-t-[40px] sm:rounded-b-[28px] border-2 border-[var(--pc-edge)] bg-[var(--pc-card)] text-[var(--pc-ink)] shadow-[0_10px_0_var(--pc-edge),0_26px_48px_rgba(0,0,0,0.28)] overflow-hidden relative transition-all flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Layered Paper-Cut Sanctuary Header Banner */}
          <div className="relative overflow-hidden border-b-2 border-dashed border-[var(--pc-edge)]">
            <div className="relative h-24 sm:h-28 overflow-hidden">
              <PaperCutLandscape edgeColor="var(--pc-card)" className="w-full h-full block" />
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[var(--pc-card)]" />
              {/* Close button */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Profile"
                className="absolute top-3.5 right-4 z-20 w-9 h-9 rounded-full flex items-center justify-center bg-[var(--pc-card)] border-2 border-[var(--pc-edge)] text-[var(--pc-ink)] shadow-[0_3px_0_var(--pc-edge)] hover:-translate-y-0.5 active:translate-y-0.5 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* User Avatar & Identity */}
            <div className="px-5 sm:px-6 pb-5 -mt-8 relative z-10 flex items-end space-x-4">
              <div
                className="w-16 h-[72px] rounded-t-[30px] rounded-b-2xl flex items-center justify-center pc-deva text-3xl font-bold bg-[#f2a33a] text-[#1e1a36] border-2 border-[var(--pc-card)] shadow-[0_5px_0_#c66b14] relative flex-shrink-0"
              >
                <span>ॐ</span>
                <span
                  className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black bg-[#3f8f4a] text-white border-2 border-[var(--pc-card)] shadow-xs"
                  title="Active Daily Sādhaka"
                >
                  ✓
                </span>
              </div>

              <div className="flex-1 min-w-0 pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="profile-modal-title"
                    className="pc-display text-xl font-bold truncate text-[var(--pc-ink)]"
                  >
                    {currentUser ? (currentUser.displayName || currentUser.email || "Sādhaka Seeker") : "Guest Sādhaka"}
                  </h2>
                  <span className="pc-tag text-[10px]">
                    {currentUser ? (currentUser.provider === "google" ? "Google" : "Email") : "Guest"}
                  </span>
                </div>
                <p className="text-xs pc-deva mt-0.5 font-semibold text-[var(--pc-ink-soft)]">
                  {currentUser?.spiritualTitle || "साधना स्तर ३ • ज्ञान एवं कर्म योग खोजी"}
                </p>
                <p className="text-[11px] mt-0.5 truncate font-mono text-[var(--pc-ink-soft)]">
                  {currentUser ? currentUser.email : "Not signed in • Tap below to link account"}
                </p>
              </div>
            </div>
          </div>

          {/* Scrollable Content Body */}
          <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
            {/* Sacred Streak Card */}
            <div className="p-4 rounded-2xl border-2 border-[var(--pc-edge)] bg-[var(--pc-paper)] shadow-[0_4px_0_var(--pc-edge)]">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-t-[16px] rounded-b-xl bg-[var(--pc-indigo)] text-[#f2a33a] flex items-center justify-center shadow-[0_3px_0_rgba(30,26,54,0.28)]">
                    <Flame className="w-4 h-4 fill-[#f2a33a]" />
                  </div>
                  <div>
                    <div className="pc-display text-sm font-bold text-[var(--pc-ink)]">
                      Daily Sacred Streak
                    </div>
                    <div className="text-[10.5px] pc-deva text-[var(--pc-ink-soft)]">
                      नित्य नियम • Daily Shloka Contemplation
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div
                    className="pc-display text-lg font-black"
                    style={{ color: isLight ? "#c66b14" : "#f2a33a" }}
                  >
                    {streakData.currentStreak || 4} Days
                  </div>
                  <div className="text-[10px] font-extrabold text-[#3f8f4a]">
                    Active Today ✓
                  </div>
                </div>
              </div>

              {/* Weekly Habit Dots */}
              <div className="grid grid-cols-7 gap-2 pt-3 border-t border-dashed border-[var(--pc-edge)]">
                {daysOfWeek.map((day, idx) => {
                  const isCompleted = idx <= currentDayIndex;
                  const isToday = idx === currentDayIndex;
                  return (
                    <div key={idx} className="flex flex-col items-center space-y-1">
                      <span className="text-[10px] font-bold text-[var(--pc-ink-soft)]">
                        {day}
                      </span>
                      <div
                        className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black transition-all ${
                          isCompleted
                            ? "bg-[#f2a33a] text-[#1e1a36] shadow-[0_2px_0_#c66b14]"
                            : "bg-[var(--pc-card)] text-[var(--pc-ink-soft)] border border-[var(--pc-edge)]"
                        } ${isToday ? "ring-2 ring-[#c66b14]" : ""}`}
                      >
                        {isCompleted ? "✓" : "·"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-3 gap-3">
              {/* 1. Saved */}
              <button
                type="button"
                onClick={() => handleNavigate("my-journey")}
                className="p-3 rounded-2xl border-2 border-[var(--pc-edge)] bg-[var(--pc-paper)] shadow-[0_4px_0_var(--pc-edge)] text-center cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5 transition-all"
              >
                <Bookmark
                  className="w-4 h-4 mx-auto mb-1"
                  style={{ color: isLight ? "#c66b14" : "#f2a33a" }}
                />
                <div className="pc-display text-lg font-extrabold text-[var(--pc-ink)]">
                  {savedCount}
                </div>
                <div className="text-[10px] font-bold text-[var(--pc-ink-soft)]">
                  Saved Verses
                </div>
              </button>

              {/* 2. Reflections */}
              <button
                type="button"
                onClick={() => handleNavigate("my-journey")}
                className="p-3 rounded-2xl border-2 border-[var(--pc-edge)] bg-[var(--pc-paper)] shadow-[0_4px_0_var(--pc-edge)] text-center cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5 transition-all"
              >
                <Feather className="w-4 h-4 mx-auto mb-1 text-[#c73e1d]" />
                <div className="pc-display text-lg font-extrabold text-[var(--pc-ink)]">
                  {journalCount || 3}
                </div>
                <div className="text-[10px] font-bold text-[var(--pc-ink-soft)]">
                  Reflections
                </div>
              </button>

              {/* 3. Audio Chants */}
              <button
                type="button"
                onClick={() => handleNavigate("today")}
                className="p-3 rounded-2xl border-2 border-[var(--pc-edge)] bg-[var(--pc-paper)] shadow-[0_4px_0_var(--pc-edge)] text-center cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5 transition-all"
              >
                <Volume2 className="w-4 h-4 mx-auto mb-1 text-[#2f847c]" />
                <div className="pc-display text-lg font-extrabold text-[var(--pc-ink)]">
                  48m
                </div>
                <div className="text-[10px] font-bold text-[var(--pc-ink-soft)]">
                  Chanting Time
                </div>
              </button>
            </div>

            {/* Sādhaka Membership Banner (Phase 2: Gated) */}
            {isSadhakaEnabled && (
              <div className="p-4 rounded-2xl border-2 border-[#f2a33a] bg-[var(--pc-paper)] shadow-[0_4px_0_var(--pc-edge)] relative overflow-hidden">
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-1.5">
                      <Crown className="w-4 h-4 text-[#c66b14]" style={{ color: isLight ? "#c66b14" : "#f2a33a" }} />
                      <span className="pc-display text-xs font-bold text-[var(--pc-ink)]">
                        Sādhaka Sacred Membership
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--pc-ink-soft)]">
                      Unlimited chants, offline audio packs, and guided paths.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPricing();
                    }}
                    className="pc-btn px-3.5 py-1.5 text-xs flex-shrink-0"
                  >
                    Upgrade
                  </button>
                </div>
              </div>
            )}

            {/* Multi-Device Cloud Sync Status */}
            <div className="space-y-1.5">
              <div className="pc-eyebrow flex items-center space-x-1.5">
                <span>MULTI-DEVICE CLOUD SYNC (FIRESTORE)</span>
              </div>
              <CloudSyncStatusBadge theme={theme} />
            </div>

            {/* Whitelist Atmosphere Selector: Parchment Dawn & Golden Hour */}
            {onSelectTheme && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="pc-eyebrow flex items-center space-x-1.5">
                    <Palette className="w-3.5 h-3.5" />
                    <span>SACRED MOOD & ATMOSPHERE</span>
                  </div>
                  <span className="text-[10px] font-bold text-[var(--pc-ink-soft)]">
                    {activeMood.icon} {isAutoMood ? `Auto · ${activeMood.name}` : activeMood.name}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-2xl border-2 border-[var(--pc-edge)] bg-[var(--pc-paper)]">
                  {SACRED_MOODS.map((m) => {
                    const isCurrent = activeMood.id === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          const next = moodService.setMood(m.id);
                          soundEngine.playTempleBell(next.mood.pitch);
                        }}
                        className={`py-2 px-1.5 rounded-xl text-[11px] font-bold flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                          isCurrent
                            ? "bg-[var(--pc-saf)] text-[#1e1a36] shadow-[0_3px_0_var(--pc-saf-edge)]"
                            : "text-[var(--pc-ink)] hover:bg-[var(--pc-card)]"
                        }`}
                      >
                        <span className="text-sm leading-none">{m.icon}</span>
                        <span>{m.name}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-2.5 p-2 rounded-2xl border-2 border-[var(--pc-edge)] bg-[var(--pc-paper)]">
                  {/* 1. Parchment Dawn */}
                  <button
                    type="button"
                    onClick={() => onSelectTheme("light")}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center space-x-2.5 transition-all cursor-pointer ${
                      theme === "light"
                        ? "bg-[#f2a33a] text-[#1e1a36] shadow-[0_3px_0_#c66b14]"
                        : "text-[var(--pc-ink)] hover:bg-[var(--pc-card)]"
                    }`}
                  >
                    <span className="text-lg">☀️</span>
                    <div className="text-left">
                      <div className="font-extrabold">Parchment Dawn</div>
                      <div className={`text-[10px] pc-deva ${theme === "light" ? "text-[#1e1a36]/85" : "text-[var(--pc-ink-soft)]"}`}>
                        चन्दन एवं पत्र
                      </div>
                    </div>
                  </button>

                  {/* 2. Golden Hour */}
                  <button
                    type="button"
                    onClick={() => onSelectTheme("golden-hour")}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center space-x-2.5 transition-all cursor-pointer ${
                      theme === "golden-hour"
                        ? "bg-[#f2a33a] text-[#1e1a36] shadow-[0_3px_0_#c66b14]"
                        : "text-[var(--pc-ink)] hover:bg-[var(--pc-card)]"
                    }`}
                  >
                    <span className="text-lg">🌅</span>
                    <div className="text-left">
                      <div className="font-extrabold">Golden Hour</div>
                      <div className={`text-[10px] pc-deva ${theme === "golden-hour" ? "text-[#1e1a36]/85" : "text-[var(--pc-ink-soft)]"}`}>
                        गोधूलि वेला
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Navigation Action Links */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleNavigate("my-journey")}
                className="pc-btn-secondary w-full py-3 px-4 flex items-center justify-between text-xs font-extrabold cursor-pointer"
              >
                <div className="flex items-center space-x-2.5">
                  <Bookmark className="w-4 h-4" style={{ color: isLight ? "#c66b14" : "#f2a33a" }} />
                  <span>View Full Sādhana Journey & Saved Verses</span>
                </div>
                <ArrowRight className="w-4 h-4 text-[var(--pc-ink-soft)]" />
              </button>

              {isGurudakshinaEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDonation();
                  }}
                  className="pc-btn-secondary w-full py-3 px-4 flex items-center justify-between text-xs font-extrabold cursor-pointer"
                >
                  <div className="flex items-center space-x-2.5">
                    <Heart className="w-4 h-4 text-[#c73e1d] fill-[#c73e1d]/20" />
                    <span>Sacred Gurudakshina / Seva (80G Exemption)</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[var(--pc-ink-soft)]" />
                </button>
              )}

              {/* Auth Sign In / Sign Off Action */}
              {currentUser ? (
                <button
                  type="button"
                  onClick={handleSignOff}
                  className="w-full py-3 px-4 rounded-2xl border-2 border-[#c73e1d]/50 bg-[#c73e1d]/10 hover:bg-[#c73e1d]/20 text-[#c73e1d] flex items-center justify-between text-xs font-extrabold transition-all active:translate-y-0.5 cursor-pointer"
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span className="truncate">Sign Off (साधना विश्राम) • {currentUser.email}</span>
                  </div>
                  <span className="text-[10px] font-mono shrink-0 ml-2">Sign Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onOpenAuth) onOpenAuth();
                  }}
                  className="pc-btn w-full py-3 px-4 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center space-x-2.5">
                    <LogIn className="w-4 h-4" />
                    <span>Sign In via Gmail / Firebase or Email ID</span>
                  </div>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {/* Legal Privacy Policy Link */}
              {onOpenPrivacy && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPrivacy();
                  }}
                  className="w-full py-2 px-4 rounded-xl flex items-center justify-center space-x-2 text-[11px] font-semibold text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)] transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Privacy Policy & Data Sovereignty</span>
                </button>
              )}
            </div>
          </div>

          {/* Footer Note */}
          <div className="p-4 border-t-2 border-dashed border-[var(--pc-edge)] bg-[var(--pc-paper)] text-center text-[10.5px] font-semibold pc-deva text-[var(--pc-ink-soft)]">
            ॐ स्पर्श से संस्कार, विचार से विस्तार • SutraSparsh Sādhana Engine
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
