import React, { useEffect, useRef, useState } from "react";
import {
  Volume2,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Share2,
  ArrowRight,
  CheckCircle2,
  Target,
} from "lucide-react";
import type {
  JapActiveSession,
  JapCounterPreferences,
  JapStreakState,
  NaamEntry,
  SankalpEntry,
} from "../../types/naamJap";
import type { AppTheme } from "../../types";
import { recitationEngine } from "../../utils/recitationEngine";
import { naamJapService, getLocalDateString } from "../../services/naam-jap.service";

interface MalaRingCounterProps {
  naam: NaamEntry;
  naams?: NaamEntry[];
  session: JapActiveSession;
  preferences: JapCounterPreferences;
  streak?: JapStreakState;
  activeSankalp: SankalpEntry | null;
  theme?: AppTheme;
  onTap: () => void;
  onUndo: () => void;
  onManualAdjust: (count: number) => void;
  onSetRoundTarget: (target: number) => void;
  onStartNextRound: () => void;
  onUpdatePrefs: (patch: Partial<JapCounterPreferences>) => void;
  onSelectNaam?: (naamId: string) => void;
  onOpenShareCard: () => void;
  onOpenNaamPicker: () => void;
}

interface CelebrationPetal {
  id: number;
  x: number;
  y: number;
  color: string;
  delay: number;
}

const TARGET_PRESETS = [11, 21, 54, 108] as const;
const PETAL_COLORS = ["#f2a33a", "#f6c453", "#e98a7a", "#d9472b"];

export const MalaRingCounter: React.FC<MalaRingCounterProps> = ({
  naam,
  naams = [],
  session,
  preferences,
  streak,
  activeSankalp,
  onTap,
  onUndo,
  onManualAdjust,
  onSetRoundTarget,
  onStartNextRound,
  onUpdatePrefs,
  onSelectNaam,
  onOpenShareCard,
  onOpenNaamPicker,
}) => {
  const [bounceSeq, setBounceSeq] = useState(0);
  const [isBouncing, setIsBouncing] = useState(false);
  const [goldenRipples, setGoldenRipples] = useState<{ id: number; beadIdx: number }[]>([]);
  const [petals, setPetals] = useState<CelebrationPetal[]>([]);
  const [bellEnabled, setBellEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem("sutrasparsh_jap_bell_v1") === "true";
    } catch {
      return false;
    }
  });
  const [showManualAdjust, setShowManualAdjust] = useState(false);
  const [manualValue, setManualValue] = useState(String(session.count));
  const [targetInputValue, setTargetInputValue] = useState(String(session.roundTarget));
  const [wakeLockNote, setWakeLockNote] = useState<string | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const audioGuidedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevCountRef = useRef<number>(session.count);
  const bounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bellAudioCtxRef = useRef<AudioContext | null>(null);

  const roundTarget = Math.max(1, session.roundTarget || 108);
  const isRoundComplete = session.count >= roundTarget;

  const playSoftBell = (isCompleteBead: boolean) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!bellAudioCtxRef.current) {
        bellAudioCtxRef.current = new AudioCtx();
      }
      const ctx = bellAudioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = isCompleteBead ? 660 : 880;
      gain.gain.setValueAtTime(0.16, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.56);
    } catch {}
  };

  const toggleBell = () => {
    setBellEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("sutrasparsh_jap_bell_v1", String(next));
      } catch {}
      if (next) playSoftBell(false);
      return next;
    });
  };

  useEffect(() => {
    setManualValue(String(session.count));

    // Trigger haptic-like bounce + dual golden ripples whenever count increments (manual tap OR audio-guided)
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

      // Burst 28 celebratory marigold/sindoor petals when reaching the round target
      if (session.count >= roundTarget) {
        const batchId = Date.now();
        const burst: CelebrationPetal[] = Array.from({ length: 28 }).map((_, i) => {
          const angle = Math.random() * Math.PI * 2;
          const dist = 85 + Math.random() * 80;
          return {
            id: batchId + i,
            x: Math.round(Math.cos(angle) * dist),
            y: Math.round(Math.sin(angle) * dist),
            color: PETAL_COLORS[i % PETAL_COLORS.length],
            delay: Number((Math.random() * 0.14).toFixed(2)),
          };
        });
        setPetals(burst);
        setTimeout(() => setPetals([]), 1350);
      }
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

  // Wake Lock API management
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
            setWakeLockNote("Screen stays awake during chanting");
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

  // Optional audio-guided chanting & auto-count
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

    if (bellEnabled) {
      playSoftBell(session.count + 1 >= roundTarget);
    }

    if (preferences.hapticsEnabled && typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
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

  const handleApplyTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(targetInputValue, 10);
    if (!Number.isNaN(parsed) && parsed >= 1) {
      onSetRoundTarget(parsed);
    }
  };

  // Dynamic Mala Ring geometry — matches user's exact target (e.g., 14 beads renders 14 beads; >108 maps proportionally to 108)
  const visualBeadCount = Math.min(roundTarget, 108);
  const completedVisualBeads =
    roundTarget <= 108
      ? session.count
      : Math.floor((session.count / roundTarget) * visualBeadCount);
  const cx = 160;
  const cy = 160;
  const radius = 136;

  const baseBeadR = visualBeadCount <= 27 ? 4.8 : visualBeadCount <= 54 ? 3.8 : 3.2;
  const doneBeadR = visualBeadCount <= 27 ? 5.8 : visualBeadCount <= 54 ? 4.4 : 3.6;
  const currBeadR = visualBeadCount <= 27 ? 7.0 : visualBeadCount <= 54 ? 5.4 : 4.8;

  const todayIso = getLocalDateString();
  const todayStats = naamJapService
    .getSnapshot()
    .dailyHistory.find((entry) => entry.date === todayIso);
  const malasToday = todayStats?.roundsCompleted ?? session.completedRoundsInSession ?? 0;
  const totalNaamToday = todayStats?.totalJaps ?? session.count;
  const dayStreak = streak?.currentStreak ?? 0;

  return (
    <div className="space-y-5">
      {/* Quick Naam Selector Chips (Paper-Cut Prototype Style) */}
      {naams.length > 0 && onSelectNaam && (
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-0.5"
          role="tablist"
          aria-label="Quick select sacred Naam"
        >
          {naams.slice(0, 7).map((entry) => {
            const active = entry.id === naam.id;
            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectNaam(entry.id)}
                className={`pc-chip ${active ? "pc-chip-on" : ""}`}
              >
                {entry.title}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenNaamPicker}
            className="pc-chip text-[#d9472b]"
          >
            All ({naams.length}) ›
          </button>
        </div>
      )}

      {/* Active Naam Card — Balanced Header Row + Full-Width Mantra Body (Zero Dead Space) */}
      <div className="pc-card p-4 sm:p-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-dashed border-[var(--pc-edge)]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold uppercase tracking-wider min-w-0">
            <span className="text-[#d9472b]">{naam.deity} Tradition</span>
            <span aria-hidden="true" className="opacity-50">
              ·
            </span>
            <span className="opacity-75">{naam.sourceLineage}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePlayNaamPronunciation}
              className="pc-btn !py-1.5 !px-3.5 !min-h-[36px] text-xs"
              title="Listen to pronunciation"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Pronounce</span>
            </button>
            <button
              type="button"
              onClick={onOpenNaamPicker}
              className="pc-btn pc-btn-secondary !py-1.5 !px-3.5 !min-h-[36px] text-xs"
            >
              Change Naam
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="pc-deva text-2xl sm:text-[28px] font-bold leading-snug">
            {naam.devanagari}
          </h2>
          <p className="text-xs sm:text-sm italic opacity-80">{naam.transliteration}</p>
          <p className="text-xs sm:text-sm opacity-75 leading-relaxed">{naam.meaningEn}</p>
        </div>

        {activeSankalp && (
          <div className="pt-2.5 border-t border-dashed border-[var(--pc-edge)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#f2a33a] shrink-0" />
              <span className="font-bold">Active Sankalp:</span>
              <span className="opacity-85">{activeSankalp.purpose}</span>
            </div>
            <span className="font-mono font-bold tabular-nums text-[#d9472b]">
              {activeSankalp.completedRounds} / {activeSankalp.targetRounds} rounds
            </span>
          </div>
        )}
      </div>

      {/* Main Responsive 2-Column Paper-Cut Counter & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Paper-Cut Concentric Mala Ring & Tap Button */}
        <div className="lg:col-span-7 pc-card p-5 sm:p-7 flex flex-col items-center">
          {isRoundComplete ? (
            <div className="py-6 text-center space-y-5 max-w-md animate-fadeIn">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#3f8f4a]/15 border-2 border-[#3f8f4a] flex items-center justify-center text-[#3f8f4a]">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div className="space-y-1.5">
                <p className="pc-eyebrow !text-[#3f8f4a]">
                  {roundTarget} Mala Complete · पूर्ण माला
                </p>
                <h3 className="pc-display text-2xl sm:text-3xl">
                  Shubhamastu — Round Completed
                </h3>
                <p className="text-xs sm:text-sm opacity-80">
                  You completed <strong className="font-bold tabular-nums">{roundTarget}</strong>{" "}
                  repetitions of <strong className="font-bold">{naam.title}</strong>. May stillness
                  and clarity accompany your day.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onStartNextRound}
                  className="pc-btn"
                >
                  <span>Begin Next {roundTarget} Round</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenShareCard}
                  className="pc-btn pc-btn-secondary"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share Completion Card</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="relative w-[308px] h-[308px] sm:w-[330px] sm:h-[330px] flex items-center justify-center">
                {/* Celebratory Petal Burst on Round Completion */}
                {petals.map((p) => (
                  <span
                    key={p.id}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 w-2.5 h-3.5 rounded-[50%_50%_50%_0] z-30 pc-petal-bit"
                    style={
                      {
                        background: p.color,
                        "--bx": `${p.x}px`,
                        "--by": `${p.y}px`,
                        animationDelay: `${p.delay}s`,
                      } as React.CSSProperties
                    }
                  />
                ))}

                {/* Layered Golden Ripples radiating from the digital prayer bead on each increment */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center z-0"
                >
                  {goldenRipples.map((ripple) => (
                    <React.Fragment key={ripple.id}>
                      <span
                        data-testid="jap-golden-ripple"
                        className="absolute w-[178px] h-[178px] sm:w-[188px] sm:h-[188px] rounded-full border-[3px] border-[#f2a33a] animate-japGoldenRipple"
                        style={{
                          background:
                            "radial-gradient(circle, rgba(246,196,83,0.28) 0%, rgba(242,163,58,0.12) 55%, rgba(242,163,58,0) 78%)",
                          boxShadow: "0 0 26px rgba(242, 163, 58, 0.45)",
                        }}
                      />
                      <span className="absolute w-[178px] h-[178px] sm:w-[188px] sm:h-[188px] rounded-full border-2 border-[#f6c453]/80 animate-japGoldenRippleInner" />
                    </React.Fragment>
                  ))}
                </div>

                {/* Dynamic Mala Ring SVG */}
                <svg
                  viewBox="0 0 320 320"
                  className="absolute inset-0 w-full h-full pointer-events-none z-10"
                  aria-hidden="true"
                >
                  {/* Mala Thread */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="none"
                    stroke="#cdb892"
                    strokeWidth="1.4"
                    opacity="0.7"
                  />

                  {/* Guru / Meru Sindoor Bead at 12 o'clock */}
                  <circle
                    cx={cx}
                    cy={cy - radius - 10}
                    r={6.8}
                    fill="#d9472b"
                    stroke="#8c2a14"
                    strokeWidth="1"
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
                        fill={
                          isCurrent
                            ? "#f6c453"
                            : isCompleted
                            ? "#f2a33a"
                            : "#e2cfa6"
                        }
                        stroke={
                          isCurrent || isCompleted ? "#b5701a" : "#c9ae78"
                        }
                        strokeWidth={isCurrent ? 1.2 : 0.8}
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
                        stroke="#f2a33a"
                        className="animate-japSvgBeadRipple"
                      />
                    );
                  })}
                </svg>

                {/* Paper-Cut Concentric Disc 1: Ganga Teal */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute w-[238px] h-[238px] sm:w-[248px] sm:h-[248px] rounded-full bg-[#2a8a8c] shadow-[0_6px_0_#1f6f78,0_18px_22px_-12px_rgba(0,0,0,0.45)] z-10"
                />

                {/* Paper-Cut Concentric Disc 2: Cut Ivory Paper */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute w-[206px] h-[206px] sm:w-[216px] sm:h-[216px] rounded-full bg-[var(--pc-card)] shadow-[inset_0_3px_0_var(--pc-edge)] z-10"
                />

                {/* Central 3D Saffron Digital Prayer Bead Tap Button */}
                <button
                  type="button"
                  data-testid="jap-tap-button"
                  onClick={handleTapInteraction}
                  disabled={preferences.tapLockEnabled}
                  aria-label={`Count Naam Jap bead ${session.count + 1} of ${roundTarget}`}
                  className={`relative z-20 w-[166px] h-[166px] sm:w-[176px] sm:h-[176px] rounded-full border-0 flex flex-col items-center justify-center select-none cursor-pointer overflow-hidden text-white focus-visible:outline-4 focus-visible:outline-[#f6c453] ${
                    isBouncing
                      ? bounceSeq % 2 === 1
                        ? "animate-japBeadBounce"
                        : "animate-japBeadBounceAlt"
                      : "hover:scale-[1.02] active:scale-[0.94] transition-transform"
                  } ${preferences.tapLockEnabled ? "opacity-55 cursor-not-allowed" : ""}`}
                  style={{
                    background: "radial-gradient(circle at 38% 28%, #ffc766, #f2a33a 55%, #e07a12)",
                    boxShadow: isBouncing
                      ? "0 5px 0 #b5620e, 0 0 0 4px rgba(246, 196, 83, 0.35), 0 0 34px rgba(242, 163, 58, 0.55)"
                      : "0 7px 0 #b5620e, 0 20px 22px -10px rgba(120, 50, 0, 0.65)",
                  }}
                >
                  {/* Slow-Spinning 8-Petal Paper Lotus Mandala */}
                  <svg
                    viewBox="0 0 160 160"
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full opacity-25 pointer-events-none pc-spin-slow"
                  >
                    {Array.from({ length: 8 }).map((_, i) => (
                      <path
                        key={i}
                        transform={`translate(80 80) rotate(${i * 45}) scale(0.72)`}
                        d="M0 0C-16 -20 -12 -58 0 -70C12 -58 16 -20 0 0Z"
                        fill="#ffffff"
                      />
                    ))}
                  </svg>

                  <span className="relative text-[10px] font-bold uppercase tracking-widest text-[#fff7e6]/90">
                    {preferences.tapLockEnabled ? "Tap Locked" : "Tap to Chant"}
                  </span>
                  <span
                    key={`count-${bounceSeq}`}
                    data-testid="jap-count-display"
                    className={`relative pc-display text-[54px] sm:text-[58px] leading-none text-white tabular-nums drop-shadow-[0_3px_0_rgba(150,70,0,0.45)] ${
                      isBouncing ? "animate-japCountPop" : ""
                    }`}
                  >
                    {session.count}
                  </span>
                  <span
                    data-testid="jap-target-display"
                    className="relative text-[11px] font-bold uppercase tracking-[0.12em] text-[#fff7e6]/95 mt-1 tabular-nums"
                  >
                    of {roundTarget} beads
                  </span>
                </button>
              </div>

              {/* Centered Active Naam Beneath Mala Ring */}
              <div className="text-center mt-4">
                <div className="pc-deva text-2xl sm:text-[26px] font-bold leading-snug">
                  {naam.devanagari}
                </div>
                <div className="text-xs opacity-70 mt-0.5">{naam.transliteration}</div>
              </div>
            </>
          )}
        </div>

        {/* Right Column: Paper-Cut Stats, Tactile Toggles & Custom Target */}
        <div className="lg:col-span-5 space-y-4">
          {/* 3 Paper-Cut Stat Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="pc-card p-3.5 text-center">
              <b className="pc-display text-2xl block tabular-nums">{malasToday}</b>
              <span className="text-[11px] opacity-70">Malas today</span>
            </div>
            <div className="pc-card p-3.5 text-center">
              <b className="pc-display text-2xl block tabular-nums">{totalNaamToday}</b>
              <span className="text-[11px] opacity-70">Naam today</span>
            </div>
            <div className="pc-card p-3.5 text-center">
              <b className="pc-display text-2xl block tabular-nums text-[#d9472b]">{dayStreak}</b>
              <span className="text-[11px] opacity-70">Day streak</span>
            </div>
          </div>

          {/* Paper-Cut Toggle Pills: Bell & Haptic + Auto-Chant & Stay Awake */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={toggleBell}
              aria-pressed={bellEnabled}
              className="pc-pill px-4 py-3 justify-between text-xs font-bold cursor-pointer border-0"
            >
              <span>Soft Bell</span>
              <span className={`pc-switch ${bellEnabled ? "pc-switch-on" : ""}`} />
            </button>

            <button
              type="button"
              onClick={() => onUpdatePrefs({ hapticsEnabled: !preferences.hapticsEnabled })}
              aria-pressed={preferences.hapticsEnabled}
              className="pc-pill px-4 py-3 justify-between text-xs font-bold cursor-pointer border-0"
            >
              <span>Haptic</span>
              <span className={`pc-switch ${preferences.hapticsEnabled ? "pc-switch-on" : ""}`} />
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdatePrefs({ audioGuidedEnabled: !preferences.audioGuidedEnabled })
              }
              aria-pressed={preferences.audioGuidedEnabled}
              className="pc-pill px-4 py-3 justify-between text-xs font-bold cursor-pointer border-0"
            >
              <span>Auto-Chant</span>
              <span
                className={`pc-switch ${preferences.audioGuidedEnabled ? "pc-switch-on" : ""}`}
              />
            </button>

            <button
              type="button"
              onClick={() => onUpdatePrefs({ stayAwakeEnabled: !preferences.stayAwakeEnabled })}
              aria-pressed={preferences.stayAwakeEnabled}
              className="pc-pill px-4 py-3 justify-between text-xs font-bold cursor-pointer border-0"
            >
              <span>Stay Awake</span>
              <span
                className={`pc-switch ${preferences.stayAwakeEnabled ? "pc-switch-on" : ""}`}
              />
            </button>
          </div>

          {/* Jap Target Presets & Custom Target (e.g. 14) */}
          <div className="pc-card p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold inline-flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-[#d9472b]" />
                <span>Jap Target</span>
              </span>
              <span className="font-mono text-[11px] opacity-70 tabular-nums">
                Current: {roundTarget} beads
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {TARGET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onSetRoundTarget(preset)}
                  className={`pc-chip !min-h-[34px] !py-1 !px-3 font-mono tabular-nums ${
                    roundTarget === preset ? "pc-chip-on" : ""
                  }`}
                >
                  {preset}
                </button>
              ))}

              <form onSubmit={handleApplyTarget} className="inline-flex items-center gap-1.5 ml-auto">
                <input
                  type="number"
                  data-testid="jap-target-input"
                  aria-label="Custom Jap target count"
                  min={1}
                  max={1008}
                  value={targetInputValue}
                  onChange={(e) => setTargetInputValue(e.target.value)}
                  className="w-16 px-2 py-1.5 rounded-full border border-[var(--pc-edge)] bg-[var(--pc-paper)] text-center text-xs font-mono font-bold tabular-nums outline-none focus:border-[#f2a33a]"
                />
                <button
                  type="submit"
                  data-testid="jap-target-apply"
                  className="pc-btn pc-btn-indigo !py-1.5 !px-3.5 !min-h-[34px] text-xs"
                >
                  Set
                </button>
              </form>
            </div>
          </div>

          {/* Secondary Utility Controls: Undo, Adjust, Tap Lock */}
          <div className="pc-card p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onUndo}
                disabled={session.count <= 0}
                className="pc-btn pc-btn-secondary !py-1.5 !px-3.5 !min-h-[38px] text-xs disabled:opacity-45"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>

              <button
                type="button"
                onClick={() => setShowManualAdjust((v) => !v)}
                className="pc-btn pc-btn-secondary !py-1.5 !px-3.5 !min-h-[38px] text-xs"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Adjust</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdatePrefs({ tapLockEnabled: !preferences.tapLockEnabled })}
                aria-pressed={preferences.tapLockEnabled}
                className={`pc-btn !py-1.5 !px-3.5 !min-h-[38px] text-xs ml-auto ${
                  preferences.tapLockEnabled ? "pc-btn-indigo" : "pc-btn-secondary"
                }`}
              >
                <span>{preferences.tapLockEnabled ? "Tap Locked" : "Lock Tap"}</span>
              </button>
            </div>

            {showManualAdjust && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = parseInt(manualValue, 10);
                  if (!Number.isNaN(parsed)) {
                    onManualAdjust(Math.max(0, Math.min(roundTarget, parsed)));
                    setShowManualAdjust(false);
                  }
                }}
                className="pt-2.5 border-t border-dashed border-[var(--pc-edge)] flex items-center gap-2 text-xs"
              >
                <label htmlFor="manual-jap-count" className="font-semibold opacity-80">
                  Set bead (0–{roundTarget}):
                </label>
                <input
                  id="manual-jap-count"
                  type="number"
                  min={0}
                  max={roundTarget}
                  value={manualValue}
                  onChange={(e) => setManualValue(e.target.value)}
                  className="w-20 px-2.5 py-1.5 rounded-full border border-[var(--pc-edge)] bg-[var(--pc-paper)] text-center font-mono font-bold tabular-nums outline-none"
                />
                <button type="submit" className="pc-btn !py-1.5 !px-3.5 !min-h-[34px] text-xs">
                  Apply
                </button>
              </form>
            )}

            {wakeLockNote && <p className="text-[11px] opacity-70">{wakeLockNote}</p>}
          </div>
        </div>
      </div>
    </div>
  );
};
