import React, { useState, useEffect } from "react";
import {
  Target,
  Clock,
  BookOpen,
  CheckCircle2,
  Sparkles,
  Flame,
  X,
  Plus,
  RotateCcw,
  Zap,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ModalPortal } from "./ModalPortal";
import {
  dailyGoalService,
  type DailyGoalConfig,
  type DailyGoalProgress,
  type DailyGoalMetric,
} from "../services/dailyGoal.service";

interface DailyGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  isLight?: boolean;
}

export const DailyGoalModal: React.FC<DailyGoalModalProps> = ({
  isOpen,
  onClose,
  isLight = false,
}) => {
  const [config, setConfig] = useState<DailyGoalConfig>(() =>
    dailyGoalService.getGoalConfig()
  );
  const [progress, setProgress] = useState<DailyGoalProgress>(() =>
    dailyGoalService.getDailyProgress()
  );

  useEffect(() => {
    if (!isOpen) return;
    const unsub = dailyGoalService.subscribe((p, c) => {
      setProgress(p);
      setConfig(c);
    });
    return unsub;
  }, [isOpen]);

  if (!isOpen) return null;

  const handleMetricToggle = (metric: DailyGoalMetric) => {
    dailyGoalService.setGoalConfig({ metric });
  };

  const handleMinutesChange = (targetMinutes: number) => {
    dailyGoalService.setGoalConfig({ targetMinutes, metric: "minutes" });
  };

  const handleVersesChange = (targetVerses: number) => {
    dailyGoalService.setGoalConfig({ targetVerses, metric: "verses" });
  };

  const handleAutoCheckinToggle = () => {
    dailyGoalService.setGoalConfig({
      autoCheckinOnGoalMet: !config.autoCheckinOnGoalMet,
    });
  };

  const handleAddFiveMinutes = () => {
    dailyGoalService.addManualStudyMinutes(5);
  };

  const handleResetToday = () => {
    if (window.confirm("Reset today's study progress back to 0?")) {
      dailyGoalService.resetTodayProgress();
    }
  };

  const minutePresets = [5, 10, 15, 20, 30, 45, 60];
  const versePresets = [1, 3, 5, 10, 15, 20];

  const currentSeconds = progress.secondsStudied;
  const currentMinutesFormatted = `${Math.floor(currentSeconds / 60)}m ${currentSeconds % 60}s`;

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="pc-card pc-stack pc-unfold-arch relative w-full max-w-lg rounded-[26px] border-2 border-[var(--pc-edge)] overflow-hidden flex flex-col max-h-[92vh]"
          style={{ backgroundColor: "var(--pc-card)", color: "var(--pc-ink)" }}
        >
          {/* Header */}
          <div
            className="p-5 sm:p-6 border-b-2 border-dashed border-[var(--pc-edge)] flex items-start justify-between relative overflow-hidden"
            style={{ backgroundColor: "var(--pc-paper)" }}
          >
            <div className="flex items-center space-x-3.5">
              <div
                className="w-11 h-11 rounded-t-[18px] rounded-b-xl border-2 flex items-center justify-center font-bold shadow-[0_3px_0_rgba(30,26,54,0.2)]"
                style={{
                  backgroundColor: "var(--pc-ind)",
                  borderColor: "var(--pc-ind-edge)",
                  color: "#f2a33a",
                }}
              >
                <Target className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="pc-display text-lg sm:text-xl font-bold text-[var(--pc-ink)]">
                    Daily Sādhana Goal
                  </h3>
                  <span className="pc-tag pc-deva text-[10px]">
                    स्वाध्याय लक्ष्य
                  </span>
                </div>
                <p className="text-xs mt-0.5 text-[var(--pc-ink-soft)]">
                  Build an unbroken daily habit of Sanskrit scriptural reflection.
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              type="button"
              className="pc-chip p-2 cursor-pointer"
              title="Close modal"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
            {/* 1. Today's Progress Card */}
            <div
              className="p-4 sm:p-5 rounded-2xl border-2 relative overflow-hidden"
              style={{
                backgroundColor: "var(--pc-p2)",
                borderColor: progress.isGoalMet ? "var(--pc-leaf)" : "var(--pc-edge)",
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <Flame
                    className="w-4 h-4"
                    style={{ color: progress.isGoalMet ? "var(--pc-leaf)" : "var(--pc-saf)" }}
                  />
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--pc-saf)]">
                    Today&apos;s Progress
                  </span>
                </div>
                {progress.isGoalMet ? (
                  <span
                    className="pc-tag text-xs font-bold"
                    style={{ color: "var(--pc-leaf)", borderColor: "var(--pc-leaf)" }}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Goal Met Today!</span>
                  </span>
                ) : (
                  <span className="text-xs font-bold tabular-nums text-[var(--pc-saf)]">
                    {progress.percentage}% Achieved
                  </span>
                )}
              </div>

              {/* Progress Bar */}
              <div
                className="w-full h-3 rounded-full overflow-hidden relative border"
                style={{ backgroundColor: "var(--pc-paper)", borderColor: "var(--pc-edge)" }}
              >
                <motion.div
                  initial={false}
                  animate={{ width: `${Math.min(100, progress.percentage)}%` }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  className="h-full rounded-full"
                  style={{
                    backgroundColor: progress.isGoalMet ? "var(--pc-leaf)" : "var(--pc-saf)",
                  }}
                />
              </div>

              {/* Numbers breakdown */}
              <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-amber-500/10">
                <div className="flex items-center space-x-2.5">
                  <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                  <div>
                    <div className="text-[11px] text-stone-400 font-medium">Study Duration</div>
                    <div className="text-sm font-mono font-bold">
                      {currentMinutesFormatted}{" "}
                      <span className="text-xs font-normal opacity-70">
                        / {config.targetMinutes}m
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2.5">
                  <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
                  <div>
                    <div className="text-[11px] text-stone-400 font-medium">Verses Contemplated</div>
                    <div className="text-sm font-mono font-bold">
                      {progress.versesRead}{" "}
                      <span className="text-xs font-normal opacity-70">
                        / {config.targetVerses} shlokas
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Choose Goal Metric */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-amber-500 flex items-center justify-between">
                <span>Select Daily Goal Type</span>
                <span className="text-[10.5px] font-normal lowercase opacity-80">
                  how you prefer to measure progress
                </span>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleMetricToggle("minutes")}
                  className="p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer relative"
                  style={{
                    backgroundColor: config.metric === "minutes" ? "var(--pc-p2)" : "var(--pc-paper)",
                    borderColor: config.metric === "minutes" ? "var(--pc-saf)" : "var(--pc-edge)",
                    color: "var(--pc-ink)",
                  }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center space-x-2 font-bold text-xs">
                      <Clock className="w-4 h-4 text-[var(--pc-saf)]" />
                      <span>Minutes of Study</span>
                    </div>
                    {config.metric === "minutes" && (
                      <CheckCircle2 className="w-4 h-4 text-[var(--pc-saf)]" />
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--pc-ink-soft)]">
                    Active reading & chant listening time. (Default: 15 mins/day)
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleMetricToggle("verses")}
                  className="p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer relative"
                  style={{
                    backgroundColor: config.metric === "verses" ? "var(--pc-p2)" : "var(--pc-paper)",
                    borderColor: config.metric === "verses" ? "var(--pc-saf)" : "var(--pc-edge)",
                    color: "var(--pc-ink)",
                  }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center space-x-2 font-bold text-xs">
                      <BookOpen className="w-4 h-4 text-[var(--pc-saf)]" />
                      <span>Number of Verses</span>
                    </div>
                    {config.metric === "verses" && (
                      <CheckCircle2 className="w-4 h-4 text-[var(--pc-saf)]" />
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--pc-ink-soft)]">
                    Count of distinct shlokas recited and reflected upon.
                  </p>
                </button>
              </div>
            </div>

            {/* 3. Target Presets */}
            {config.metric === "minutes" ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-500">
                    TARGET MINUTES PER DAY
                  </span>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    {config.targetMinutes} minutes/day
                  </span>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                  {minutePresets.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => handleMinutesChange(mins)}
                      className={`pc-chip py-2 px-1 text-xs font-bold cursor-pointer justify-center relative ${
                        config.targetMinutes === mins ? "chip-glow-selected" : ""
                      }`}
                      style={
                        config.targetMinutes === mins
                          ? { backgroundColor: "var(--pc-saf)", color: "#fff", borderColor: "var(--pc-saf-edge)" }
                          : undefined
                      }
                    >
                      <span>{mins}m</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--pc-saf)]">
                    TARGET VERSES PER DAY
                  </span>
                  <span className="pc-tag text-xs font-bold">
                    {config.targetVerses} verses/day
                  </span>
                </div>

                <div className="grid grid-cols-6 gap-2">
                  {versePresets.map((verses) => (
                    <button
                      key={verses}
                      type="button"
                      onClick={() => handleVersesChange(verses)}
                      className={`pc-chip py-2 px-1 text-xs font-bold cursor-pointer justify-center relative ${
                        config.targetVerses === verses ? "chip-glow-selected" : ""
                      }`}
                      style={
                        config.targetVerses === verses
                          ? { backgroundColor: "var(--pc-saf)", color: "#fff", borderColor: "var(--pc-saf-edge)" }
                          : undefined
                      }
                    >
                      <span>{verses}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 4. Habit Integration Options */}
            <div
              className="p-4 rounded-2xl border-2 border-dashed space-y-3"
              style={{ backgroundColor: "var(--pc-p2)", borderColor: "var(--pc-edge)" }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Zap className="w-4 h-4 text-[var(--pc-saf)] shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-[var(--pc-ink)]">Auto-Checkin on Sādhana Goal</div>
                    <div className="text-[10.5px] text-[var(--pc-ink-soft)]">
                      Automatically registers your daily streak check-in when goal is hit.
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={config.autoCheckinOnGoalMet}
                  onClick={handleAutoCheckinToggle}
                  className="pc-switch cursor-pointer"
                  data-on={config.autoCheckinOnGoalMet ? "true" : "false"}
                  aria-label="Toggle auto checkin"
                />
              </div>

              {/* Quick Actions for testing and manual additions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/5 text-xs">
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={handleAddFiveMinutes}
                    className="pc-chip inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[var(--pc-saf)]" />
                    <span>+5m Manual Log</span>
                  </button>

                  <button
                    type="button"
                    data-testid="test-complete-goal-btn"
                    onClick={() => {
                      if (config.metric === "minutes") {
                        dailyGoalService.addManualStudyMinutes(config.targetMinutes);
                      } else {
                        for (let i = 1; i <= config.targetVerses; i++) {
                          dailyGoalService.recordVerseRead(`test_verse_${i}`);
                        }
                      }
                    }}
                    className="pc-btn-secondary inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-bold cursor-pointer"
                    title="Test reaching 100% daily goal and trigger celebration animation"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Hit Goal (Test)</span>
                  </button>
                </div>

                <button
                  type="button"
                  data-testid="test-reset-goal-btn"
                  onClick={handleResetToday}
                  className="pc-chip inline-flex items-center space-x-1 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                  title="Reset today's progress"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Today</span>
                </button>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div
            className="p-4 sm:p-5 border-t-2 border-dashed border-[var(--pc-edge)] flex items-center justify-end"
            style={{ backgroundColor: "var(--pc-paper)" }}
          >
            <button
              type="button"
              onClick={onClose}
              className="pc-btn px-6 py-2.5 text-xs sm:text-sm font-bold cursor-pointer"
            >
              Done & Save Goal
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
