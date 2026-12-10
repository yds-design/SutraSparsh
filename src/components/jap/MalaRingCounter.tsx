import React, { useEffect, useRef, useState } from "react";
import {
  Volume2,
  RotateCcw,
  Lock,
  Unlock,
  Sun,
  Vibrate,
  SlidersHorizontal,
  Sparkles,
  Share2,
  ArrowRight,
  Play,
  Pause,
  CheckCircle2,
  Target,
} from "lucide-react";
import type {
  JapActiveSession,
  JapCounterPreferences,
  NaamEntry,
  SankalpEntry,
} from "../../types/naamJap";
import type { AppTheme } from "../../types";
import { recitationEngine } from "../../utils/recitationEngine";

interface MalaRingCounterProps {
  naam: NaamEntry;
  session: JapActiveSession;
  preferences: JapCounterPreferences;
  activeSankalp: SankalpEntry | null;
  theme?: AppTheme;
  onTap: () => void;
  onUndo: () => void;
  onManualAdjust: (count: number) => void;
  onSetRoundTarget: (target: number) => void;
  onStartNextRound: () => void;
  onUpdatePrefs: (patch: Partial<JapCounterPreferences>) => void;
  onOpenShareCard: () => void;
  onOpenNaamPicker: () => void;
}

const TARGET_PRESETS = [11, 21, 54, 108] as const;

export const MalaRingCounter: React.FC<MalaRingCounterProps> = ({
  naam,
  session,
  preferences,
  activeSankalp,
  theme = "light",
  onTap,
  onUndo,
  onManualAdjust,
  onSetRoundTarget,
  onStartNextRound,
  onUpdatePrefs,
  onOpenShareCard,
  onOpenNaamPicker,
}) => {
  const isLight = theme === "light";
  const isPrismPulse = theme === "prism-pulse";
  const isLightCanvas = isLight || isPrismPulse;
  const isAmethyst = theme === "amethyst";
  const isFestival = theme === "festival";
  const isGoldenHour = theme === "golden-hour";

  const [bounceSeq, setBounceSeq] = useState(0);
  const [isBouncing, setIsBouncing] = useState(false);
  const [goldenRipples, setGoldenRipples] = useState<{ id: number; beadIdx: number }[]>([]);
  const [showManualAdjust, setShowManualAdjust] = useState(false);
  const [manualValue, setManualValue] = useState(String(session.count));
  const [targetInputValue, setTargetInputValue] = useState(String(session.roundTarget));
  const [wakeLockNote, setWakeLockNote] = useState<string | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const audioGuidedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevCountRef = useRef<number>(session.count);
  const bounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const roundTarget = Math.max(1, session.roundTarget || 108);
  const isRoundComplete = session.count >= roundTarget;

  useEffect(() => {
    setManualValue(String(session.count));

    // Trigger satisfying haptic-like bounce + golden ripple whenever count increments (manual tap OR audio-guided)
    if (session.count > prevCountRef.current) {
      const rippleId = Date.now() + Math.random();
      const visualCount = Math.min(roundTarget, 108);
      const beadIdx = Math.max(
        0,
        Math.min(
          visualCount - 1,
          roundTarget <= 108
            ? session.count - 1
            : Math.floor(((session.count - 1) / roundTarget) * visualCount)
        )
      );

      setBounceSeq((s) => s + 1);
      setIsBouncing(true);
      if (bounceTimerRef.current) clearTimeout(bounceTimerRef.current);
      bounceTimerRef.current = setTimeout(() => setIsBouncing(false), 380);

      setGoldenRipples((prev) => [...prev.slice(-4), { id: rippleId, beadIdx }]);
      setTimeout(() => {
        setGoldenRipples((prev) => prev.filter((r) => r.id !== rippleId));
      }, 720);
    }

    prevCountRef.current = session.count;
  }, [session.count, roundTarget]);

  useEffect(() => {
    return () => {
      if (bounceTimerRef.current) clearTimeout(bounceTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setTargetInputValue(String(roundTarget));
  }, [roundTarget]);

  // Wake Lock API management (Off by default per NFR battery guidance)
  useEffect(() => {
    let active = true;
    const acquireWakeLock = async () => {
      if (!preferences.stayAwakeEnabled) {
        if (wakeLockRef.current) {
          try {
            await wakeLockRef.current.release();
          } catch {}
          wakeLockRef.current = null;
        }
        setWakeLockNote(null);
        return;
      }

      try {
        const nav = navigator as unknown as {
          wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
        };
        if (nav.wakeLock) {
          const sentinel = await nav.wakeLock.request("screen");
          if (active) {
            wakeLockRef.current = sentinel;
            setWakeLockNote("Screen awake enabled (uses extra battery during long sessions)");
          } else {
            await sentinel.release();
          }
        } else {
          setWakeLockNote("Stay-awake is not supported in this browser.");
        }
      } catch {
        setWakeLockNote("Stay-awake paused by device battery saver.");
      }
    };

    acquireWakeLock();
    return () => {
      active = false;
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [preferences.stayAwakeEnabled]);

  // Optional audio-guided chanting & auto-count (FR-B8)
  useEffect(() => {
    if (audioGuidedTimerRef.current) {
      clearInterval(audioGuidedTimerRef.current);
      audioGuidedTimerRef.current = null;
    }

    if (!preferences.audioGuidedEnabled || isRoundComplete || preferences.tapLockEnabled) {
      return;
    }

    const intervalMs = Math.max(1800, preferences.audioGuidedIntervalMs || 3200);
    audioGuidedTimerRef.current = setInterval(() => {
      recitationEngine.play(naam.id, naam.chantText, 0.92);
      onTap();
    }, intervalMs);

    return () => {
      if (audioGuidedTimerRef.current) {
        clearInterval(audioGuidedTimerRef.current);
        audioGuidedTimerRef.current = null;
      }
    };
  }, [
    preferences.audioGuidedEnabled,
    preferences.audioGuidedIntervalMs,
    preferences.tapLockEnabled,
    isRoundComplete,
    naam.id,
    naam.chantText,
    onTap,
  ]);

  const handleTapInteraction = () => {
    if (isRoundComplete || preferences.tapLockEnabled) return;

    if (preferences.hapticsEnabled && typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        // Distinct celebratory haptic pattern when completing the round target
        if (session.count + 1 >= roundTarget) {
          navigator.vibrate([45, 50, 75, 50, 110]);
        } else {
          navigator.vibrate(14);
        }
      } catch {}
    }

    onTap();
  };

  const handlePlayNaamPronunciation = () => {
    recitationEngine.play(naam.id, naam.chantText, 0.88);
  };

  // Dynamic Mala Ring geometry — matches user's exact target (e.g., 14 beads renders 14 beads; >108 maps proportionally to 108 beads)
  const visualBeadCount = Math.min(roundTarget, 108);
  const completedVisualBeads =
    roundTarget <= 108
      ? session.count
      : Math.floor((session.count / roundTarget) * visualBeadCount);
  const cx = 160;
  const cy = 160;
  const radius = 136;

  // Scale bead dot sizes slightly larger for smaller custom targets (e.g. 11, 14, 21)
  const baseBeadR = visualBeadCount <= 27 ? 4.4 : visualBeadCount <= 54 ? 3.2 : 2.3;
  const doneBeadR = visualBeadCount <= 27 ? 5.6 : visualBeadCount <= 54 ? 4.0 : 3.2;
  const currBeadR = visualBeadCount <= 27 ? 6.6 : visualBeadCount <= 54 ? 5.0 : 4.4;

  const activeBeadColor = isAmethyst
    ? "#c084fc"
    : isFestival
    ? "#FF8A00"
    : isGoldenHour
    ? "#E5983B"
    : isPrismPulse
    ? "#7C3AED"
    : isLight
    ? "#b8801f"
    : "#f59e0b";

  const inactiveBeadColor = isLightCanvas ? "#dcd7e8" : "rgba(255,255,255,0.16)";
  const meruColor = isAmethyst ? "#e879f9" : isLight ? "#1b1740" : "#fbbf24";

  const surfaceClass = isLight
    ? "bg-white border-[#cfcbe0] text-[#1d1b2e]"
    : isPrismPulse
    ? "bg-white border-stone-200 text-[#1e1b2e]"
    : isAmethyst
    ? "bg-[#180C2C]/90 border-[#52297A]/50 text-[#F3EAFA]"
    : isFestival
    ? "bg-[#450A12]/90 border-[#FF8A00]/35 text-[#FFF6E3]"
    : isGoldenHour
    ? "bg-[#281B12]/90 border-[#C9822B]/40 text-[#FFF4D8]"
    : "bg-stone-900/80 border-stone-800 text-stone-100";

  const handleApplyTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(targetInputValue, 10);
    if (!Number.isNaN(parsed) && parsed >= 1) {
      onSetRoundTarget(parsed);
    }
  };

  return (
    <div className="space-y-4">
      {/* Active Naam Card — Balanced Header Row + Full-Width Mantra Body (Zero Dead Space) */}
      <div className={`rounded-3xl border p-4 sm:p-5 shadow-sm space-y-3 ${surfaceClass}`}>
        <div
          className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${
            isLightCanvas ? "border-stone-200/90" : "border-white/10"
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold uppercase tracking-wider opacity-75 min-w-0">
            <span className="text-amber-500">{naam.deity} Tradition</span>
            <span aria-hidden="true">·</span>
            <span>{naam.sourceLineage}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePlayNaamPronunciation}
              className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isLightCanvas
                  ? "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
                  : "bg-amber-500/15 border-amber-500/35 text-amber-300 hover:bg-amber-500/25"
              }`}
              title="Listen to pronunciation"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Pronounce</span>
            </button>
            <button
              type="button"
              onClick={onOpenNaamPicker}
              className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                isLightCanvas
                  ? "bg-stone-50 border-stone-200 text-stone-700 hover:border-amber-400"
                  : "bg-white/5 border-white/10 text-stone-200 hover:bg-white/10"
              }`}
            >
              Change Naam
            </button>
          </div>
        </div>

        {/* Full-Width Mantra & Translation */}
        <div className="space-y-1">
          <h2
            className={`font-sanskrit text-2xl sm:text-3xl font-bold leading-snug ${
              isLight ? "text-[#1b1740]" : isLightCanvas ? "text-stone-900" : "text-amber-200"
            }`}
          >
            {naam.devanagari}
          </h2>
          <p className="text-xs sm:text-sm italic opacity-80">{naam.transliteration}</p>
          <p className="text-xs sm:text-sm opacity-75 leading-relaxed">{naam.meaningEn}</p>
        </div>

        {/* Active Sankalp Banner if set */}
        {activeSankalp && (
          <div
            className={`pt-2.5 border-t flex flex-wrap items-center justify-between gap-2 text-xs ${
              isLightCanvas ? "border-stone-200/90" : "border-white/10"
            }`}
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="font-semibold">Active Sankalp:</span>
              <span className="opacity-85">{activeSankalp.purpose}</span>
            </div>
            <span className="font-mono font-bold tabular-nums text-amber-500">
              {activeSankalp.completedRounds} / {activeSankalp.targetRounds} rounds
            </span>
          </div>
        )}
      </div>

      {/* Main Dynamic Mala Ring & Central Ergonomic Tap Target */}
      <div className={`rounded-3xl border p-5 sm:p-7 flex flex-col items-center ${surfaceClass}`}>
        {/* Round Target Selector Bar (Presets + Custom Count e.g. 14) */}
        <div
          className={`w-full max-w-lg mb-5 pb-4 border-b flex flex-wrap items-center justify-between gap-2 text-xs ${
            isLightCanvas ? "border-stone-200/90" : "border-white/10"
          }`}
        >
          <div className="flex items-center gap-1.5 font-semibold opacity-80">
            <Target className="w-3.5 h-3.5 text-amber-500" />
            <span>Jap Target:</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {TARGET_PRESETS.map((preset) => {
              const isSelected = roundTarget === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onSetRoundTarget(preset)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold tabular-nums border transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-amber-500 border-amber-500 text-stone-950"
                      : isLightCanvas
                      ? "bg-stone-50 border-stone-200 text-stone-700 hover:border-amber-400"
                      : "bg-white/5 border-white/10 text-stone-300 hover:border-amber-500/40"
                  }`}
                >
                  {preset}
                </button>
              );
            })}

            <form onSubmit={handleApplyTarget} className="inline-flex items-center gap-1 ml-1">
              <input
                type="number"
                data-testid="jap-target-input"
                aria-label="Custom Jap target count"
                min={1}
                max={1008}
                value={targetInputValue}
                onChange={(e) => setTargetInputValue(e.target.value)}
                className={`w-16 px-2 py-1 rounded-lg border text-center text-xs font-mono tabular-nums outline-none ${
                  isLightCanvas
                    ? "bg-white border-stone-300 text-stone-900 focus:border-amber-500"
                    : "bg-stone-950 border-stone-700 text-stone-100 focus:border-amber-400"
                }`}
              />
              <button
                type="submit"
                data-testid="jap-target-apply"
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  isLightCanvas
                    ? "bg-[#1b1740] border-[#1b1740] text-white hover:opacity-90"
                    : "bg-amber-500/20 border-amber-500/45 text-amber-300 hover:bg-amber-500/30"
                }`}
              >
                Set
              </button>
            </form>
          </div>
        </div>

        {isRoundComplete ? (
          <div className="py-6 text-center space-y-5 max-w-md animate-fadeIn">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-500">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-500">
                {roundTarget} Mala Complete · पूर्ण माला
              </p>
              <h3 className="font-serif-sacred text-2xl sm:text-3xl font-bold">
                Shubhamastu — Round Completed
              </h3>
              <p className="text-xs sm:text-sm opacity-75">
                You completed <strong className="font-semibold tabular-nums">{roundTarget}</strong>{" "}
                repetitions of <strong className="font-semibold">{naam.title}</strong>. May
                stillness and clarity accompany your day.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onStartNextRound}
                className="min-h-[44px] px-6 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm inline-flex items-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <span>Begin Next {roundTarget} Round</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenShareCard}
                className={`min-h-[44px] px-5 py-2.5 rounded-2xl border font-semibold text-sm inline-flex items-center gap-2 transition-all cursor-pointer ${
                  isLightCanvas
                    ? "bg-stone-50 border-stone-200 text-stone-800 hover:border-amber-400"
                    : "bg-white/5 border-white/15 text-stone-100 hover:bg-white/10"
                }`}
              >
                <Share2 className="w-4 h-4" />
                <span>Share Completion Card</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="relative w-[300px] h-[300px] sm:w-[320px] sm:h-[320px] flex items-center justify-center">
              {/* Layered Golden Ripples radiating from the digital prayer bead on each increment */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center z-0"
              >
                {goldenRipples.map((ripple) => (
                  <React.Fragment key={ripple.id}>
                    <span
                      data-testid="jap-golden-ripple"
                      className="absolute w-[214px] h-[214px] sm:w-[230px] sm:h-[230px] rounded-full border-2 border-amber-400/80 animate-japGoldenRipple"
                      style={{
                        background:
                          "radial-gradient(circle, rgba(251,191,36,0.22) 0%, rgba(245,158,11,0.10) 52%, rgba(245,158,11,0) 75%)",
                        boxShadow: "0 0 28px rgba(245, 158, 11, 0.42)",
                      }}
                    />
                    <span
                      className="absolute w-[214px] h-[214px] sm:w-[230px] sm:h-[230px] rounded-full border border-amber-300/70 animate-japGoldenRippleInner"
                    />
                  </React.Fragment>
                ))}
              </div>

              {/* Dynamic Mala Ring SVG */}
              <svg
                viewBox="0 0 320 320"
                className="absolute inset-0 w-full h-full pointer-events-none z-10"
                aria-hidden="true"
              >
                {/* Meru (Crown) Bead at 12 o'clock */}
                <circle
                  cx={cx}
                  cy={cy - radius - 10}
                  r={6.5}
                  fill={meruColor}
                  opacity={session.count >= roundTarget ? 1 : 0.85}
                />

                {Array.from({ length: visualBeadCount }).map((_, idx) => {
                  const angle = (idx / visualBeadCount) * Math.PI * 2 - Math.PI / 2;
                  const x = cx + radius * Math.cos(angle);
                  const y = cy + radius * Math.sin(angle);
                  const isCompleted = idx < completedVisualBeads;
                  const isCurrent = idx === completedVisualBeads;

                  return (
                    <circle
                      key={idx}
                      cx={x}
                      cy={y}
                      r={isCurrent ? currBeadR : isCompleted ? doneBeadR : baseBeadR}
                      fill={isCompleted || isCurrent ? activeBeadColor : inactiveBeadColor}
                      opacity={isCurrent ? 1 : isCompleted ? 0.92 : 0.7}
                    />
                  );
                })}

                {/* Golden Halo Ripple on the newly chanted bead on the Mala Ring */}
                {goldenRipples.map((ripple) => {
                  const angle = (ripple.beadIdx / visualBeadCount) * Math.PI * 2 - Math.PI / 2;
                  const rx = cx + radius * Math.cos(angle);
                  const ry = cy + radius * Math.sin(angle);
                  return (
                    <circle
                      key={`svg-ripple-${ripple.id}`}
                      cx={rx}
                      cy={ry}
                      r={6}
                      fill="none"
                      stroke="#f59e0b"
                      className="animate-japSvgBeadRipple"
                    />
                  );
                })}
              </svg>

              {/* Big Ergonomic Central Digital Prayer Bead Tap Button */}
              <button
                type="button"
                data-testid="jap-tap-button"
                onClick={handleTapInteraction}
                disabled={preferences.tapLockEnabled}
                aria-label={`Count Naam Jap bead ${session.count + 1} of ${roundTarget}`}
                className={`relative z-20 w-[212px] h-[212px] sm:w-[228px] sm:h-[228px] rounded-full flex flex-col items-center justify-center select-none transition-shadow duration-200 cursor-pointer border-2 focus:outline-none focus:ring-4 focus:ring-amber-500/35 ${
                  isBouncing
                    ? bounceSeq % 2 === 1
                      ? "animate-japBeadBounce"
                      : "animate-japBeadBounceAlt"
                    : "hover:scale-[1.015] active:scale-[0.94] transition-transform"
                } ${preferences.tapLockEnabled ? "opacity-55 cursor-not-allowed" : ""} ${
                  isLight
                    ? "bg-gradient-to-b from-[#fffdf8] to-[#f7f2e3] border-[#d9a441]/60 shadow-[0_14px_34px_-14px_rgba(27,23,64,0.22)]"
                    : isPrismPulse
                    ? "bg-gradient-to-b from-white to-violet-50 border-violet-300 shadow-lg"
                    : isAmethyst
                    ? "bg-gradient-to-b from-[#251345] to-[#140A26] border-purple-400/50 shadow-2xl"
                    : isFestival
                    ? "bg-gradient-to-b from-[#5c111b] to-[#34060d] border-[#FF8A00]/60 shadow-2xl"
                    : "bg-gradient-to-b from-stone-800/95 to-stone-950 border-amber-500/50 shadow-2xl"
                }`}
                style={
                  isBouncing
                    ? {
                        boxShadow:
                          "0 0 0 4px rgba(245, 158, 11, 0.24), 0 0 36px rgba(245, 158, 11, 0.38)",
                      }
                    : undefined
                }
              >
                <span className="text-[11px] font-semibold uppercase tracking-widest opacity-65">
                  {preferences.tapLockEnabled ? "Tap Locked" : "Tap to Chant"}
                </span>
                <span
                  key={`count-${bounceSeq}`}
                  data-testid="jap-count-display"
                  className={`text-6xl sm:text-7xl font-bold font-serif-sacred tabular-nums leading-none mt-1 ${
                    isBouncing ? "animate-japCountPop" : ""
                  } ${
                    isLight ? "text-[#1b1740]" : isLightCanvas ? "text-stone-900" : "text-amber-300"
                  }`}
                >
                  {session.count}
                </span>
                <span
                  data-testid="jap-target-display"
                  className="text-xs font-mono opacity-65 mt-1.5 tabular-nums"
                >
                  of {roundTarget} beads
                </span>
                <span className="text-[11px] font-sanskrit opacity-80 mt-2 px-4 truncate max-w-[190px]">
                  {naam.devanagari}
                </span>
              </button>
            </div>

            {/* Secondary Controls Row */}
            <div className="w-full max-w-lg mt-6 pt-5 border-t border-current/10 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onUndo}
                disabled={session.count <= 0}
                className={`min-h-[44px] px-3.5 rounded-2xl border text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 transition-colors cursor-pointer ${
                  isLightCanvas
                    ? "bg-stone-50 border-stone-200 text-stone-700 hover:border-amber-400"
                    : "bg-white/5 border-white/10 text-stone-200 hover:bg-white/10"
                }`}
                title="Undo last count"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>

              <button
                type="button"
                onClick={() => setShowManualAdjust((v) => !v)}
                className={`min-h-[44px] px-3.5 rounded-2xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  showManualAdjust
                    ? "bg-amber-500/20 border-amber-500/50 text-amber-500"
                    : isLightCanvas
                    ? "bg-stone-50 border-stone-200 text-stone-700 hover:border-amber-400"
                    : "bg-white/5 border-white/10 text-stone-200 hover:bg-white/10"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Adjust Bead</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdatePrefs({ tapLockEnabled: !preferences.tapLockEnabled })}
                className={`min-h-[44px] px-3.5 rounded-2xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  preferences.tapLockEnabled
                    ? "bg-rose-500/15 border-rose-500/40 text-rose-500"
                    : isLightCanvas
                    ? "bg-stone-50 border-stone-200 text-stone-700 hover:border-amber-400"
                    : "bg-white/5 border-white/10 text-stone-200 hover:bg-white/10"
                }`}
                title="Lock counter to prevent accidental pocket taps"
              >
                {preferences.tapLockEnabled ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <Unlock className="w-3.5 h-3.5" />
                )}
                <span>{preferences.tapLockEnabled ? "Locked" : "Lock"}</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdatePrefs({ hapticsEnabled: !preferences.hapticsEnabled })}
                className={`min-h-[44px] px-3.5 rounded-2xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  preferences.hapticsEnabled
                    ? "bg-amber-500/15 border-amber-500/40 text-amber-500"
                    : isLightCanvas
                    ? "bg-stone-50 border-stone-200 text-stone-600"
                    : "bg-white/5 border-white/10 text-stone-400"
                }`}
                title="Toggle haptic vibration on tap"
              >
                <Vibrate className="w-3.5 h-3.5" />
                <span>Haptics {preferences.hapticsEnabled ? "On" : "Off"}</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdatePrefs({ stayAwakeEnabled: !preferences.stayAwakeEnabled })}
                className={`min-h-[44px] px-3.5 rounded-2xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  preferences.stayAwakeEnabled
                    ? "bg-amber-500/15 border-amber-500/40 text-amber-500"
                    : isLightCanvas
                    ? "bg-stone-50 border-stone-200 text-stone-600"
                    : "bg-white/5 border-white/10 text-stone-400"
                }`}
                title="Keep screen awake during chanting (uses extra battery)"
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Stay Awake {preferences.stayAwakeEnabled ? "On" : "Off"}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdatePrefs({ audioGuidedEnabled: !preferences.audioGuidedEnabled })
                }
                className={`min-h-[44px] px-3.5 rounded-2xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  preferences.audioGuidedEnabled
                    ? "bg-emerald-500/15 border-emerald-500/45 text-emerald-500"
                    : isLightCanvas
                    ? "bg-stone-50 border-stone-200 text-stone-700 hover:border-amber-400"
                    : "bg-white/5 border-white/10 text-stone-200 hover:bg-white/10"
                }`}
                title="Chant aloud and auto-advance beads gently"
              >
                {preferences.audioGuidedEnabled ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>{preferences.audioGuidedEnabled ? "Stop Guided" : "Audio Guided"}</span>
              </button>
            </div>

            {wakeLockNote && (
              <p className="text-[11px] opacity-65 mt-2 text-center">{wakeLockNote}</p>
            )}

            {/* Manual Current-Bead Correction Panel */}
            {showManualAdjust && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = parseInt(manualValue, 10);
                  if (!Number.isNaN(parsed)) {
                    onManualAdjust(parsed);
                    setShowManualAdjust(false);
                  }
                }}
                className={`mt-4 w-full max-w-sm p-3.5 rounded-2xl border flex items-center justify-between gap-2 text-xs ${
                  isLightCanvas
                    ? "bg-stone-50 border-stone-200"
                    : "bg-stone-950/70 border-stone-700"
                }`}
              >
                <label className="font-semibold shrink-0" htmlFor="manual-jap-count">
                  Current bead (0–{Math.max(0, roundTarget - 1)}):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="manual-jap-count"
                    type="number"
                    min={0}
                    max={Math.max(0, roundTarget - 1)}
                    value={manualValue}
                    onChange={(e) => setManualValue(e.target.value)}
                    className={`w-20 px-2.5 py-1.5 rounded-xl border text-center font-mono tabular-nums ${
                      isLightCanvas
                        ? "bg-white border-stone-300 text-stone-900"
                        : "bg-stone-900 border-stone-700 text-stone-100"
                    }`}
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
};
