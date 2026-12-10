import React, { useMemo, useState } from "react";
import { Flame, Award, Calendar, ShieldCheck, Sparkles } from "lucide-react";
import type { JapStreakState } from "../../types/naamJap";
import type { AppTheme } from "../../types";
import { naamJapService, STREAK_MILESTONES } from "../../services/naam-jap.service";

interface JapStreakHistoryViewProps {
  streak: JapStreakState;
  theme?: AppTheme;
  onMilestoneDedicate?: (milestoneDay: number) => void;
}

export const JapStreakHistoryView: React.FC<JapStreakHistoryViewProps> = ({
  streak,
  theme = "light",
  onMilestoneDedicate,
}) => {
  const isLight = theme === "light";
  const isPrismPulse = theme === "prism-pulse";
  const isLightCanvas = isLight || isPrismPulse;

  const [period, setPeriod] = useState<"day" | "week" | "month">("day");

  const historyBars = useMemo(
    () => naamJapService.getAggregatedHistory(period),
    [period, streak.totalLifetimeRounds]
  );

  const maxRounds = Math.max(1, ...historyBars.map((b) => b.rounds));
  const graceAvailable = naamJapService.canUseGracePause();

  const cardSurface = isLight
    ? "bg-white border-[#cfcbe0] text-[#1d1b2e]"
    : isPrismPulse
    ? "bg-white border-stone-200 text-[#1e1b2e]"
    : "bg-stone-900/75 border-stone-800 text-stone-100";

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Core Sadhana Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className={`rounded-2xl border p-4 space-y-1 ${cardSurface}`}>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider opacity-65">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>Current Streak</span>
          </div>
          <div className="text-3xl font-bold font-serif-sacred tabular-nums text-amber-500">
            {streak.currentStreak}
            <span className="text-xs font-sans font-medium opacity-70 ml-1">days</span>
          </div>
        </div>

        <div className={`rounded-2xl border p-4 space-y-1 ${cardSurface}`}>
          <div className="text-[11px] font-semibold uppercase tracking-wider opacity-65">
            Longest Streak
          </div>
          <div className="text-3xl font-bold font-serif-sacred tabular-nums">
            {streak.longestStreak}
            <span className="text-xs font-sans font-medium opacity-70 ml-1">days</span>
          </div>
        </div>

        <div className={`rounded-2xl border p-4 space-y-1 ${cardSurface}`}>
          <div className="text-[11px] font-semibold uppercase tracking-wider opacity-65">
            Completed Rounds
          </div>
          <div className="text-3xl font-bold font-serif-sacred tabular-nums">
            {streak.totalLifetimeRounds}
            <span className="text-xs font-sans font-medium opacity-70 ml-1">rounds</span>
          </div>
        </div>

        <div className={`rounded-2xl border p-4 space-y-1 ${cardSurface}`}>
          <div className="text-[11px] font-semibold uppercase tracking-wider opacity-65">
            Lifetime Naam Japs
          </div>
          <div className="text-3xl font-bold font-serif-sacred tabular-nums">
            {streak.totalLifetimeJaps.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Grace Pause Status */}
      <div
        className={`rounded-2xl border p-4 flex items-center justify-between gap-3 text-xs ${cardSurface}`}
      >
        <div className="flex items-center gap-2.5">
          <ShieldCheck
            className={`w-4 h-4 shrink-0 ${graceAvailable ? "text-emerald-500" : "opacity-50"}`}
          />
          <div>
            <p className="font-semibold">
              Gentle 1-Day Grace Pause:{" "}
              <span className={graceAvailable ? "text-emerald-500" : "opacity-70"}>
                {graceAvailable ? "Available" : "Used within last 30 days"}
              </span>
            </p>
            <p className="opacity-70 text-[11px]">
              Missing 1 day will not reset your sadhana streak once every 30 days.
            </p>
          </div>
        </div>
      </div>

      {/* Milestones (7, 21, 40, 108 Days) */}
      <div className={`rounded-3xl border p-5 space-y-4 ${cardSurface}`}>
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-500" />
          <h3 className="font-serif-sacred text-lg font-bold">Sadhana Milestones</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {STREAK_MILESTONES.map((day) => {
            const unlocked = streak.unlockedMilestones.includes(day) || streak.longestStreak >= day;
            return (
              <div
                key={day}
                className={`rounded-2xl border p-3.5 text-center space-y-1.5 transition-all ${
                  unlocked
                    ? "bg-amber-500/12 border-amber-500/45"
                    : isLightCanvas
                    ? "bg-stone-50 border-stone-200 opacity-65"
                    : "bg-stone-950/50 border-stone-800 opacity-60"
                }`}
              >
                <div className="text-xl font-serif-sacred font-bold tabular-nums text-amber-500">
                  {day} Days
                </div>
                <div className="text-[11px] font-medium">
                  {unlocked ? "Milestone Achieved" : `${Math.max(0, day - streak.currentStreak)}d to go`}
                </div>
                {unlocked && onMilestoneDedicate && (
                  <button
                    type="button"
                    onClick={() => onMilestoneDedicate(day)}
                    className="text-[11px] font-semibold text-amber-500 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Honor with Pooja</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Day / Week / Month History Bar View */}
      <div className={`rounded-3xl border p-5 space-y-4 ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-500" />
            <h3 className="font-serif-sacred text-lg font-bold">Chanting History</h3>
          </div>
          <div
            className={`inline-flex rounded-xl border p-1 text-xs ${
              isLightCanvas ? "bg-stone-100 border-stone-200" : "bg-stone-950 border-stone-800"
            }`}
          >
            {(["day", "week", "month"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3 py-1 rounded-lg capitalize font-semibold cursor-pointer transition-colors ${
                  period === p ? "bg-amber-500 text-stone-950" : "opacity-70 hover:opacity-100"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 items-end h-36 pt-4">
          {historyBars.map((bar, idx) => {
            const heightPct = bar.rounds > 0 ? Math.max(18, Math.round((bar.rounds / maxRounds) * 100)) : 6;
            return (
              <div key={`${bar.label}-${idx}`} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="text-[10px] font-mono tabular-nums opacity-75">
                  {bar.rounds > 0 ? `${bar.rounds}×` : ""}
                </span>
                <div
                  className={`w-full max-w-[36px] rounded-t-xl transition-all duration-300 ${
                    bar.rounds > 0 ? "bg-amber-500" : "bg-current/10"
                  }`}
                  style={{ height: `${heightPct}%` }}
                  title={`${bar.label}: ${bar.rounds} rounds (${bar.japs} japs)`}
                />
                <span className="text-[11px] font-medium opacity-75">{bar.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
