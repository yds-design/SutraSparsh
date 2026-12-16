import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Pause,
  Play,
  Plus,
  Volume2,
  EyeOff,
  Check,
  Music,
  Sparkles,
} from "lucide-react";
import type { DetailedVerse } from "../data/scriptureCorpus";
import { getOfficeMirrorForVerse } from "../data/scriptureCorpus";
import { recitationEngine } from "../utils/recitationEngine";
import { soundEngine } from "../utils/audio";
import { progressService } from "../services/progress.service";
import { ModalPortal } from "./ModalPortal";
import { PaperCutDiyaIcon } from "./PaperCutLandscape";

export interface BetweenMeetingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  verse: DetailedVerse;
  initialLang?: "en" | "hi";
  onCompleted?: () => void;
}

type GuidedStage = "breathing" | "chanting" | "meaning" | "silence" | "complete";

const STAGE_META: Array<{ id: GuidedStage; label: string; labelHi: string }> = [
  { id: "breathing", label: "1. Breath", labelHi: "१. श्वास" },
  { id: "chanting", label: "2. Shloka", labelHi: "२. श्लोक" },
  { id: "meaning", label: "3. Meaning", labelHi: "३. भावार्थ" },
  { id: "silence", label: "4. Stillness", labelHi: "४. मौन" },
];

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export const BetweenMeetingsModal: React.FC<BetweenMeetingsModalProps> = ({
  isOpen,
  onClose,
  verse,
  initialLang = "en",
  onCompleted,
}) => {
  const [stage, setStage] = useState<GuidedStage>("breathing");
  const [lang, setLang] = useState<"en" | "hi">(initialLang);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [secondsLeft, setSecondsLeft] = useState<number>(300);
  const [targetSeconds, setTargetSeconds] = useState<number>(300);
  const [breathPhase, setBreathPhase] = useState<"inhale" | "hold" | "exhale">("inhale");
  const [breathCountdown, setBreathCountdown] = useState<number>(4);
  const [ambienceActive, setAmbienceActive] = useState<boolean>(false);

  const stageSeqRef = useRef<number>(0);
  const previousStageRef = useRef<GuidedStage | null>(null);
  const breathSecRef = useRef<number>(0);

  // Clean start when modal opens
  useEffect(() => {
    if (!isOpen) {
      stageSeqRef.current += 1;
      recitationEngine.stop();
      recitationEngine.stopMeaningAloud();
      return;
    }

    setLang(initialLang);
    setStage("breathing");
    setSecondsLeft(300);
    setTargetSeconds(300);
    setIsRunning(true);
    setBreathPhase("inhale");
    setBreathCountdown(4);
    breathSecRef.current = 0;

    // Start soothing soundscape if not already running
    if (!soundEngine.getIsPlayingDrone()) {
      const started = soundEngine.toggleTanpuraDrone();
      setAmbienceActive(started);
    } else {
      setAmbienceActive(true);
    }
    soundEngine.playBreathCueTone("inhale");

    return () => {
      stageSeqRef.current += 1;
      recitationEngine.stop();
      recitationEngine.stopMeaningAloud();
    };
  }, [isOpen, initialLang, verse.id]);

  // Countdown tick + 4-4-6 breathing cadence during Stage 1
  useEffect(() => {
    if (!isOpen || !isRunning || stage === "complete") return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          setStage("complete");
          recitationEngine.stop();
          recitationEngine.stopMeaningAloud();
          soundEngine.playMeditationCompleteChime();
          progressService.recordPauseCompletion(
            {
              id: verse.id,
              title: verse.title,
              source: verse.source || "Sacred Scripture",
              sanskrit: verse.sanskrit,
              meaning: verse.meaning,
            },
            targetSeconds
          );
          onCompleted?.();
          return 0;
        }
        return prev - 1;
      });

      // Breathing cycle helper (0..13s per cycle: 4 inhale, 4 hold, 6 exhale)
      breathSecRef.current = (breathSecRef.current + 1) % 14;
      const t = breathSecRef.current;
      if (t === 0) {
        setBreathPhase("inhale");
        setBreathCountdown(4);
        if (stage === "breathing") soundEngine.playBreathCueTone("inhale");
      } else if (t < 4) {
        setBreathPhase("inhale");
        setBreathCountdown(4 - t);
      } else if (t === 4) {
        setBreathPhase("hold");
        setBreathCountdown(4);
        if (stage === "breathing") soundEngine.playBreathCueTone("hold");
      } else if (t < 8) {
        setBreathPhase("hold");
        setBreathCountdown(8 - t);
      } else if (t === 8) {
        setBreathPhase("exhale");
        setBreathCountdown(6);
        if (stage === "breathing") soundEngine.playBreathCueTone("exhale");
      } else {
        setBreathPhase("exhale");
        setBreathCountdown(14 - t);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, isRunning, stage, targetSeconds, verse, onCompleted]);

  // Auto-advance from Stage 1 (Breathing: 30s) -> Stage 2 (Chanting) -> Stage 3 (Meaning) -> Stage 4 (Silence)
  useEffect(() => {
    if (!isOpen || !isRunning) return;

    const elapsed = targetSeconds - secondsLeft;
    if (stage === "breathing" && elapsed >= 28) {
      setStage("chanting");
    }
  }, [isOpen, isRunning, stage, secondsLeft, targetSeconds]);

  // Orchestrate audio per stage cleanly
  useEffect(() => {
    if (!isOpen || !isRunning) return;
    if (previousStageRef.current === stage) return;
    previousStageRef.current = stage;

    const seq = ++stageSeqRef.current;

    if (stage === "breathing") {
      recitationEngine.stop();
      recitationEngine.stopMeaningAloud();
    } else if (stage === "chanting") {
      recitationEngine.stopMeaningAloud();
      void recitationEngine.play(verse.id, verse.sanskrit, 0.75, {
        repeatCount: 1,
        onSequenceComplete: () => {
          if (stageSeqRef.current === seq) {
            setStage("meaning");
          }
        },
      });
    } else if (stage === "meaning") {
      recitationEngine.stop();
      const mirror = getOfficeMirrorForVerse(verse);
      const baseMeaning =
        lang === "hi" && verse.hindiMeaning ? verse.hindiMeaning : verse.meaning;
      const takeaway = lang === "hi" ? mirror.hi : mirror.en;
      const spokenScript = `${baseMeaning}. ${takeaway}`;
      void recitationEngine.speakMeaningAloud(verse.id, spokenScript, lang, 0.92).then(() => {
        if (stageSeqRef.current === seq) {
          setStage("silence");
        }
      });
    } else if (stage === "silence") {
      recitationEngine.stop();
      recitationEngine.stopMeaningAloud();
    }
  }, [isOpen, isRunning, stage, verse, lang]);

  // Reset previousStageRef when modal closes
  useEffect(() => {
    if (!isOpen) {
      previousStageRef.current = null;
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const progressPct = Math.min(
    100,
    Math.max(0, ((targetSeconds - secondsLeft) / Math.max(1, targetSeconds)) * 100)
  );
  const mirror = getOfficeMirrorForVerse(verse);

  const handleTogglePlayPause = () => {
    if (isRunning) {
      setIsRunning(false);
      recitationEngine.pause();
      recitationEngine.stopMeaningAloud();
    } else {
      setIsRunning(true);
      if (stage === "chanting") {
        recitationEngine.resume(verse.sanskrit, 0.75);
      } else if (stage === "meaning") {
        previousStageRef.current = null;
      }
    }
  };

  const handleExtend5Min = () => {
    setSecondsLeft((prev) => prev + 300);
    setTargetSeconds((prev) => prev + 300);
    if (stage === "complete") {
      setStage("silence");
    }
    setIsRunning(true);
  };

  const handleJumpStage = (nextStage: GuidedStage) => {
    previousStageRef.current = null;
    setStage(nextStage);
    setIsRunning(true);
  };

  const handleCloseClean = () => {
    recitationEngine.stop();
    recitationEngine.stopMeaningAloud();
    if (soundEngine.getIsPlayingDrone()) {
      soundEngine.stopTanpuraDrone();
    }
    onClose();
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#162238]/75 backdrop-blur-sm animate-fadeIn"
        role="presentation"
        onClick={(e) => {
          if (e.target === e.currentTarget) handleCloseClean();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="between-meetings-title"
          className="relative w-full sm:max-w-[540px] max-h-[94dvh] rounded-t-[28px] sm:rounded-[26px] bg-[var(--pc-card)] text-[var(--pc-ink)] border-2 border-[var(--pc-edge)] shadow-[0_8px_0_var(--pc-edge),0_28px_64px_rgba(14,20,38,0.55)] overflow-hidden flex flex-col"
        >
          {/* Progress Ribbon */}
          <div className="h-1.5 w-full bg-[var(--pc-p2)]">
            <div
              className="h-full bg-[var(--pc-saf)] transition-all duration-1000"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Header */}
          <div className="px-5 py-3.5 border-b-2 border-dashed border-[var(--pc-edge)] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--pc-teal)]">
                <EyeOff className="w-3.5 h-3.5" />
                <span>Between-Meetings Guided Reset</span>
              </div>
              <h2
                id="between-meetings-title"
                className="pc-display text-lg sm:text-xl font-bold truncate"
              >
                {verse.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLang((prev) => (prev === "en" ? "hi" : "en"))}
                className="min-h-[40px] px-3 rounded-full bg-[var(--pc-paper)] border border-[var(--pc-edge)] text-xs font-bold cursor-pointer"
              >
                {lang === "hi" ? "हिन्दी" : "EN"}
              </button>
              <button
                type="button"
                onClick={handleCloseClean}
                aria-label="Exit guided pause"
                className="w-11 h-11 rounded-full bg-[var(--pc-paper)] border border-[var(--pc-edge)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Stage Selector Pills */}
          <div className="px-5 pt-3 flex items-center gap-1.5 overflow-x-auto">
            {STAGE_META.map((item) => {
              const active = stage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleJumpStage(item.id)}
                  className={`min-h-[38px] px-3 rounded-full text-xs font-bold border transition-all cursor-pointer shrink-0 ${
                    active
                      ? "bg-[var(--pc-saf)] text-[#2a1305] border-[var(--pc-saf-edge)] shadow-[0_2px_0_var(--pc-saf-edge)]"
                      : "bg-[var(--pc-paper)] text-[var(--pc-ink-soft)] border-[var(--pc-edge)] hover:text-[var(--pc-ink)]"
                  }`}
                >
                  {lang === "hi" ? item.labelHi : item.label}
                </button>
              );
            })}
          </div>

          {/* Center Sanctuary Stage */}
          <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-center">
            {stage === "complete" ? (
              <div className="py-4 space-y-4">
                <div className="flex justify-center">
                  <PaperCutDiyaIcon lit={true} className="w-16 h-16" />
                </div>
                <h3 className="pc-display text-2xl font-bold">
                  {lang === "hi" ? "विराम पूर्ण · मन शांत है" : "5-Minute Reset Complete"}
                </h3>
                <p className="text-sm text-[var(--pc-ink-soft)] max-w-sm mx-auto leading-relaxed">
                  {lang === "hi" ? mirror.hi : mirror.en}
                </p>
              </div>
            ) : (
              <>
                {/* Breathing Ring & Timer */}
                <div className="flex flex-col items-center justify-center space-y-2.5">
                  <div
                    className={`w-36 h-36 rounded-full border-4 border-[var(--pc-saf)] bg-[var(--pc-paper)] flex flex-col items-center justify-center shadow-[0_6px_0_var(--pc-edge)] transition-transform duration-1000 ${
                      stage === "breathing"
                        ? breathPhase === "inhale"
                          ? "scale-105"
                          : breathPhase === "hold"
                          ? "scale-105 border-[var(--pc-teal)]"
                          : "scale-95"
                        : "scale-100"
                    }`}
                  >
                    <span className="pc-display text-3xl font-extrabold tabular-nums">
                      {formatTimer(secondsLeft)}
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--pc-teal)] mt-1">
                      {stage === "breathing"
                        ? `${breathPhase === "inhale" ? "Inhale" : breathPhase === "hold" ? "Hold" : "Exhale"} · ${breathCountdown}s`
                        : stage === "chanting"
                        ? "Reciting Slowly"
                        : stage === "meaning"
                        ? "Listening Meaning"
                        : "Quiet Contemplation"}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-[var(--pc-ink-soft)]">
                    {stage === "breathing"
                      ? lang === "hi"
                        ? "आँखें बंद करें · ४ सेकंड श्वास लें, ४ रोकें, ६ छोड़ें"
                        : "Close your eyes · Soft 4-4-6 breath before the shloka"
                      : stage === "chanting"
                      ? lang === "hi"
                        ? "०.७५× धीमी गति से संस्कृत पाठ सुनें"
                        : "Slow 0.75× Sanskrit chanting playing"
                      : stage === "meaning"
                      ? lang === "hi"
                        ? "भावार्थ और आज का व्यावहारिक सूत्र सुनें"
                        : "Calm meaning & today's takeaway read aloud"
                      : lang === "hi"
                      ? "मौन में इस सूत्र को भीतर उतरने दें"
                      : "Rest your eyes until the soft completion chime"}
                  </p>
                </div>

                {/* Readable Anchor Card */}
                <div className="rounded-2xl bg-[var(--pc-paper)] border border-dashed border-[var(--pc-edge)] p-4 text-center space-y-2">
                  <p className="pc-deva font-bold text-lg sm:text-xl leading-relaxed whitespace-pre-line">
                    {verse.sanskrit}
                  </p>
                  <p className="text-xs sm:text-sm text-[var(--pc-ink-soft)] leading-relaxed">
                    {lang === "hi" ? mirror.hi : mirror.en}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Footer Controls */}
          <div className="px-5 py-4 border-t-2 border-dashed border-[var(--pc-edge)] bg-[var(--pc-paper)]/65 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              {stage !== "complete" && (
                <button
                  type="button"
                  onClick={handleTogglePlayPause}
                  className="pc-btn min-h-[46px] px-4 text-xs sm:text-sm"
                >
                  {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{isRunning ? "Pause" : "Resume"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const active = soundEngine.toggleTanpuraDrone();
                  setAmbienceActive(active);
                }}
                className={`pc-chip min-h-[44px] px-3.5 text-xs border border-[var(--pc-edge)] inline-flex items-center gap-1.5 ${
                  ambienceActive ? "!bg-[var(--pc-teal)] !text-white" : ""
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                <span>{ambienceActive ? "Sound On" : "Sound Off"}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExtend5Min}
                className="pc-chip min-h-[44px] px-3.5 text-xs font-bold border border-[var(--pc-edge)] inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>5m</span>
              </button>

              {stage === "complete" ? (
                <button
                  type="button"
                  onClick={handleCloseClean}
                  className="pc-btn min-h-[46px] px-4 text-xs sm:text-sm"
                >
                  <Check className="w-4 h-4" />
                  <span>Return to Day</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (stage === "breathing") handleJumpStage("chanting");
                    else if (stage === "chanting") handleJumpStage("meaning");
                    else if (stage === "meaning") handleJumpStage("silence");
                    else {
                      setSecondsLeft(1);
                    }
                  }}
                  className="pc-chip min-h-[44px] px-3.5 text-xs font-bold border border-[var(--pc-edge)] inline-flex items-center gap-1"
                >
                  {stage === "silence" ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-[var(--pc-teal)]" />
                      <span>Finish</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-[#d9472b]" />
                      <span>Next Step →</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
