import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Bell,
  BellOff,
  Check,
  Copy,
  Download,
  Flame,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Share2,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  WifiOff,
  AlertCircle,
} from "lucide-react";
import type {
  AartiFontScale,
  AartiMeaningLang,
  AartiPlaybackSpeed,
  AartiRepeatMode,
  SandhyaAartiCatalogFile,
  SandhyaAartiItem,
  SandhyaReminderConfig,
} from "../../types/sandhyaAarti";
import {
  DEFAULT_SANDHYA_AARTI_CATALOG,
  SANDHYA_TIME_PRESETS,
} from "../../data/sandhyaAartiDefaults";
import {
  ALLOWED_PLAYBACK_SPEEDS,
  buildAartiShareUrl,
  computeCompletionMetrics,
  findAartiBySlug,
  findActiveStanzaIndex,
  formatDuration,
  isPeakSandhyaWindow,
} from "../../utils/sandhyaAartiEngine";
import {
  getNextReminderLabel,
  getSandhyaNotificationPermission,
  getSandhyaReminderConfig,
  getSandhyaTelemetry,
  getSavedOfflineAartiIds,
  loadSandhyaAartiCatalog,
  recordSandhyaEvent,
  removeOfflineAarti,
  requestSandhyaNotificationPermission,
  saveAartiOffline,
  saveSandhyaReminderConfig,
  triggerSandhyaReminderNotification,
} from "../../services/sandhya-aarti.service";
import { soundEngine } from "../../utils/audio";
import { recitationEngine } from "../../utils/recitationEngine";

interface SandhyaAartiViewProps {
  initialSlug?: string | null;
  onBackHome: () => void;
  onSelectSlug?: (slug: string) => void;
}

const FONT_SIZE_CLASSES: Record<AartiFontScale, { deva: string; iast: string; meaning: string }> = {
  sm: { deva: "text-lg sm:text-xl", iast: "text-xs sm:text-sm", meaning: "text-xs sm:text-sm" },
  md: { deva: "text-xl sm:text-2xl", iast: "text-sm sm:text-base", meaning: "text-sm sm:text-base" },
  lg: { deva: "text-2xl sm:text-3xl", iast: "text-base sm:text-lg", meaning: "text-base sm:text-lg" },
};

const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

export const SandhyaAartiView: React.FC<SandhyaAartiViewProps> = ({
  initialSlug,
  onBackHome,
  onSelectSlug,
}) => {
  const [catalog, setCatalog] = useState<SandhyaAartiCatalogFile>(DEFAULT_SANDHYA_AARTI_CATALOG);
  const [catalogSource, setCatalogSource] = useState<"network" | "idb-cache" | "bundled-default">("bundled-default");
  const [selectedSlug, setSelectedSlug] = useState<string>(initialSlug || "om-jai-jagdish-hare");
  const [loading, setLoading] = useState(true);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [speed, setSpeed] = useState<AartiPlaybackSpeed>(0.85);
  const [repeatMode, setRepeatMode] = useState<AartiRepeatMode>(1);
  const [repeatCountDone, setRepeatCountDone] = useState(0);
  const [isLoopEnabled, setIsLoopEnabled] = useState(false);
  const [playbackMode, setPlaybackMode] = useState<"cdn-audio" | "guided-chant">("guided-chant");
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [isTanpuraOn, setIsTanpuraOn] = useState<boolean>(() => {
    try {
      return soundEngine.getIsPlayingDrone();
    } catch {
      return false;
    }
  });
  const [audioOnlyMode, setAudioOnlyMode] = useState(false);
  const [isFullscreenReading, setIsFullscreenReading] = useState(false);
  const completionRecordedRef = useRef<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stanzaRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Reading / Script preferences
  const [showDevanagari, setShowDevanagari] = useState(true);
  const [showTransliteration, setShowTransliteration] = useState(true);
  const [showMeaning, setShowMeaning] = useState(true);
  const [meaningLang, setMeaningLang] = useState<AartiMeaningLang>("en");
  const [fontScale, setFontScale] = useState<AartiFontScale>("md");

  // Offline & UX feedback
  const [savedIds, setSavedIds] = useState<string[]>(() => getSavedOfflineAartiIds());
  const [toast, setToast] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState(() => getSandhyaTelemetry());
  const [isPeakHour, setIsPeakHour] = useState<boolean>(() =>
    typeof window !== "undefined" ? isPeakSandhyaWindow(Date.now()) : false
  );

  // Reminder state
  const [reminder, setReminder] = useState<SandhyaReminderConfig>(() => getSandhyaReminderConfig());
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | "unsupported">(() =>
    getSandhyaNotificationPermission()
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Load CMS catalog with offline cache fallback
  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const result = await loadSandhyaAartiCatalog();
      if (!active) return;
      setCatalog(result.catalog);
      setCatalogSource(result.source);
      setLoading(false);
    };
    void load();
    const peakTimer = window.setInterval(() => {
      setIsPeakHour(isPeakSandhyaWindow(Date.now()));
    }, 60_000);
    return () => {
      active = false;
      window.clearInterval(peakTimer);
    };
  }, []);

  useEffect(() => {
    if (initialSlug && initialSlug !== selectedSlug) {
      setSelectedSlug(initialSlug);
    }
  }, [initialSlug, selectedSlug]);

  const publishedAartis = useMemo(
    () => catalog.aartis.filter((a) => a.status === "published"),
    [catalog.aartis]
  );

  const activeAarti: SandhyaAartiItem = useMemo(() => {
    return (
      findAartiBySlug(catalog, selectedSlug) ||
      publishedAartis[0] ||
      DEFAULT_SANDHYA_AARTI_CATALOG.aartis[0]
    );
  }, [catalog, publishedAartis, selectedSlug]);

  const hasCdnAudio = Boolean(activeAarti.audioUrl && activeAarti.audioUrl.trim());
  const effectiveDuration = Math.max(1, activeAarti.durationSeconds);
  const activeStanzaIndex = useMemo(
    () => findActiveStanzaIndex(activeAarti.stanzas, currentTime),
    [activeAarti.stanzas, currentTime]
  );
  const activeStanza = activeAarti.stanzas[Math.max(0, activeStanzaIndex)];

  // Reset playback position cleanly when switching Aarti
  const switchAarti = (item: SandhyaAartiItem) => {
    stopAllPlayback();
    setSelectedSlug(item.slug);
    setCurrentTime(0);
    setSpeed(item.defaultSpeed || 0.85);
    setRepeatCountDone(0);
    setMediaNotice(null);
    completionRecordedRef.current = null;
    setPlaybackMode(item.audioUrl && item.audioUrl.trim() ? "cdn-audio" : "guided-chant");
    onSelectSlug?.(item.slug);
  };

  const stopAllPlayback = useCallback(() => {
    setIsPlaying(false);
    recitationEngine.stop?.();
    if (audioRef.current) {
      try {
        audioRef.current.pause();
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      stopAllPlayback();
    };
  }, [stopAllPlayback]);

  // Synchronize completion KPI (>=80%)
  useEffect(() => {
    const metrics = computeCompletionMetrics(currentTime, effectiveDuration);
    if (metrics.isCompleted && completionRecordedRef.current !== activeAarti.id) {
      completionRecordedRef.current = activeAarti.id;
      setTelemetry(recordSandhyaEvent("complete", activeAarti.id));
    }
  }, [activeAarti.id, currentTime, effectiveDuration]);

  // Scroll active stanza gently into view when playing
  useEffect(() => {
    if (!isPlaying || !activeStanza) return;
    const el = stanzaRefs.current[activeStanza.id];
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [activeStanza, isPlaying]);

  // Speak active stanza via resilient recitationEngine in Guided Chanting fallback mode
  const speakActiveStanza = useCallback(
    (index: number) => {
      const stanza = activeAarti.stanzas[index];
      if (!stanza) return;
      try {
        recitationEngine.unlockAudio();
        void recitationEngine.play(stanza.id, stanza.devanagari, speed);
      } catch {
        // Silent fallback keeps visual timer & Tanpura peaceful
      }
    },
    [activeAarti.stanzas, speed]
  );

  // Timer loop for Guided Chanting mode (synchronized stanza progression)
  useEffect(() => {
    if (!isPlaying || playbackMode !== "guided-chant") return;
    const tickMs = 250;
    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + (tickMs / 1000) * speed;
        if (next >= effectiveDuration) {
          const nextRepeat = repeatCountDone + 1;
          if (isLoopEnabled || nextRepeat < repeatMode) {
            setRepeatCountDone(nextRepeat);
            return 0;
          }
          setIsPlaying(false);
          setRepeatCountDone(0);
          return effectiveDuration;
        }
        return next;
      });
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [effectiveDuration, isLoopEnabled, isPlaying, playbackMode, repeatCountDone, repeatMode, speed]);

  // Trigger guided stanza audio whenever stanza index changes while playing
  const lastSpokenStanzaRef = useRef<number>(-1);
  useEffect(() => {
    if (!isPlaying || playbackMode !== "guided-chant") {
      lastSpokenStanzaRef.current = -1;
      return;
    }
    if (activeStanzaIndex >= 0 && activeStanzaIndex !== lastSpokenStanzaRef.current) {
      lastSpokenStanzaRef.current = activeStanzaIndex;
      speakActiveStanza(activeStanzaIndex);
    }
  }, [activeStanzaIndex, isPlaying, playbackMode, speakActiveStanza]);

  // Lock-screen & Bluetooth MediaSession controls (BRD Commuting Listener persona)
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: activeAarti.titleEn,
        artist: "SutraSparsh Sandhya Aarti",
        album: activeAarti.deityTradition,
        artwork: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
      });
      navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";

      navigator.mediaSession.setActionHandler("play", () => handlePlayPause(true));
      navigator.mediaSession.setActionHandler("pause", () => handlePlayPause(false));
      navigator.mediaSession.setActionHandler("stop", () => {
        stopAllPlayback();
        setCurrentTime(0);
      });
      navigator.mediaSession.setActionHandler("previoustrack", () => jumpStanza(-1));
      navigator.mediaSession.setActionHandler("nexttrack", () => jumpStanza(1));
      navigator.mediaSession.setActionHandler("seekto", (details) => {
        if (typeof details.seekTime === "number") {
          handleSeek(details.seekTime);
        }
      });
    } catch {
      // Ignore MediaSession errors on restricted browsers
    }
  });

  const handlePlayPause = (forceState?: boolean) => {
    const nextPlaying = typeof forceState === "boolean" ? forceState : !isPlaying;
    if (!nextPlaying) {
      stopAllPlayback();
      return;
    }

    recitationEngine.unlockAudio();
    if (currentTime >= effectiveDuration - 0.5) {
      setCurrentTime(0);
      completionRecordedRef.current = null;
    }
    setMediaNotice(null);
    setTelemetry(recordSandhyaEvent("start", activeAarti.id));

    if (hasCdnAudio && playbackMode === "cdn-audio" && audioRef.current) {
      audioRef.current.playbackRate = speed;
      audioRef.current.currentTime = currentTime;
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setPlaybackMode("guided-chant");
          setMediaNotice(
            "Studio audio stream unavailable — switched seamlessly to Guided Sacred Chanting."
          );
          setTelemetry(recordSandhyaEvent("fallback", activeAarti.id));
          setIsPlaying(true);
        });
    } else {
      setPlaybackMode("guided-chant");
      setIsPlaying(true);
    }
  };

  const handleSeek = (sec: number) => {
    const clamped = Math.max(0, Math.min(effectiveDuration, sec));
    setCurrentTime(clamped);
    if (audioRef.current && hasCdnAudio && playbackMode === "cdn-audio") {
      try {
        audioRef.current.currentTime = clamped;
      } catch {
        // ignore
      }
    }
  };

  const jumpStanza = (delta: -1 | 1) => {
    const nextIdx = Math.max(0, Math.min(activeAarti.stanzas.length - 1, activeStanzaIndex + delta));
    const target = activeAarti.stanzas[nextIdx];
    if (target) {
      handleSeek(target.startSec);
      lastSpokenStanzaRef.current = -1;
    }
  };

  const cycleSpeed = () => {
    const idx = ALLOWED_PLAYBACK_SPEEDS.indexOf(speed);
    const nextSpeed = ALLOWED_PLAYBACK_SPEEDS[(idx + 1) % ALLOWED_PLAYBACK_SPEEDS.length];
    setSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  const cycleRepeat = () => {
    const order: AartiRepeatMode[] = [1, 3, 11];
    const next = order[(order.indexOf(repeatMode) + 1) % order.length];
    setRepeatMode(next);
    setRepeatCountDone(0);
  };

  const toggleTanpura = () => {
    const active = soundEngine.toggleTanpuraDrone();
    setIsTanpuraOn(active);
  };

  const handleRingBell = () => {
    try {
      soundEngine.playTempleBell?.();
      showToast("Sacred temple bell rung.");
    } catch {
      // ignore
    }
  };

  const handleSaveOffline = async () => {
    const isSaved = savedIds.includes(activeAarti.id);
    if (isSaved) {
      removeOfflineAarti(activeAarti.id);
      setSavedIds(getSavedOfflineAartiIds());
      showToast("Removed from offline Sandhya library.");
      return;
    }
    const res = await saveAartiOffline(activeAarti);
    setSavedIds(getSavedOfflineAartiIds());
    showToast(res.savedAudio ? "Lyrics & audio saved offline." : res.audioNote || "Saved offline.");
  };

  const handleCopyLyrics = async () => {
    const text = [
      `${activeAarti.titleEn} (${activeAarti.titleHi})`,
      "",
      ...activeAarti.stanzas.map((s) => `${s.devanagari}\n${s.meaningEn}`),
      "",
      `— SutraSparsh: ${buildAartiShareUrl(activeAarti.slug, window.location.hostname)}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      showToast("Aarti lyrics copied.");
    } catch {
      showToast("Could not copy automatically.");
    }
  };

  const handleShare = async () => {
    const url = buildAartiShareUrl(activeAarti.slug, window.location.hostname);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${activeAarti.titleEn} — SutraSparsh Sandhya Aarti`,
          text: activeAarti.summaryEn,
          url,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast("Share link copied to clipboard.");
    } catch {
      showToast(url);
    }
  };

  const updateReminder = (patch: Partial<SandhyaReminderConfig>) => {
    const next = saveSandhyaReminderConfig({ ...reminder, ...patch });
    setReminder(next);
  };

  const handleToggleReminder = async () => {
    const enabling = !reminder.enabled;
    if (enabling && notifPerm === "default") {
      const perm = await requestSandhyaNotificationPermission();
      setNotifPerm(perm);
    }
    updateReminder({ enabled: enabling });
    showToast(enabling ? `Daily Sandhya reminder set for ${reminder.time}.` : "Sandhya reminder paused.");
  };

  const fontClasses = FONT_SIZE_CLASSES[fontScale];
  const isSavedOffline = savedIds.includes(activeAarti.id);
  const nextReminderLabel = getNextReminderLabel(reminder);
  const completionPct = computeCompletionMetrics(currentTime, effectiveDuration).percentage;

  return (
    <section
      id="sutrasparsh-sandhya-aarti-page"
      className={`${
        isFullscreenReading ? "fixed inset-0 z-50 overflow-y-auto p-4 sm:p-8" : "max-w-5xl mx-auto"
      } space-y-6 animate-fadeIn`}
      style={isFullscreenReading ? { backgroundColor: "var(--pc-paper)" } : undefined}
      aria-labelledby="sandhya-aarti-title"
    >
      {/* Hidden managed HTML5 audio element for CMS CDN audioUrl */}
      {hasCdnAudio && (
        <audio
          ref={audioRef}
          src={activeAarti.audioUrl}
          preload="metadata"
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={(e) => {
            const nextRepeat = repeatCountDone + 1;
            if (isLoopEnabled || nextRepeat < repeatMode) {
              setRepeatCountDone(nextRepeat);
              e.currentTarget.currentTime = 0;
              void e.currentTarget.play().catch(() => {});
            } else {
              setIsPlaying(false);
              setRepeatCountDone(0);
            }
          }}
          onError={() => {
            setPlaybackMode("guided-chant");
            setMediaNotice("Audio file failed to load — switched to Guided Sacred Chanting.");
            setTelemetry(recordSandhyaEvent("error", activeAarti.id));
            setTelemetry(recordSandhyaEvent("fallback", activeAarti.id));
          }}
        />
      )}

      {/* Top Navigation Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="pc-toran-control inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Daily Shloka</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {catalogSource === "idb-cache" && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border border-[var(--pc-saf)] bg-[var(--pc-p2)] text-[var(--pc-ink)]">
              <WifiOff className="w-3 h-3 text-[var(--pc-sin)]" aria-hidden="true" />
              <span>Offline Cache</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => setAudioOnlyMode((v) => !v)}
            className="pc-toran-control px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer"
          >
            {audioOnlyMode ? "Show Lyrics" : "Audio-Only Mode"}
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreenReading((v) => !v)}
            className="pc-toran-control inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer"
            aria-label={isFullscreenReading ? "Exit distraction-free mode" : "Enter distraction-free reading mode"}
          >
            {isFullscreenReading ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isFullscreenReading ? "Exit Focus" : "Focus Mode"}</span>
          </button>
        </div>
      </div>

      {/* Dusk Hero Header */}
      <div className="pc-card p-5 sm:p-7 border-2 border-[var(--pc-edge)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[var(--pc-sin)]">
              <Flame className="w-4 h-4" aria-hidden="true" />
              <span>Sandhya Aarti · Evening Sanctuary</span>
              {isPeakHour && (
                <span
                  className="text-[10px] px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: "var(--pc-saf)", color: "#2a1305" }}
                >
                  Live Sandhya Hour
                </span>
              )}
            </div>
            <h1
              id="sandhya-aarti-title"
              className="pc-display text-2xl sm:text-3xl font-extrabold text-[var(--pc-ink)]"
            >
              {activeAarti.titleEn}
            </h1>
            <p className="pc-deva text-base font-bold text-[var(--pc-sin)]">
              {activeAarti.titleHi} · {activeAarti.deityTradition}
            </p>
            <p className="text-xs sm:text-sm text-[var(--pc-ink-soft)] max-w-2xl leading-relaxed">
              {meaningLang === "hi" ? activeAarti.summaryHi : activeAarti.summaryEn}
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0 text-xs">
            <span className="font-bold text-[var(--pc-ink)]">
              🔥 {telemetry.eveningStreakDays} day evening streak
            </span>
            <span className="text-[11px] text-[var(--pc-ink-soft)]">
              Best window: {activeAarti.recommendedWindow}
            </span>
            <span className="text-[10px] font-mono text-[var(--pc-ink-soft)]">
              Free for all devotees · v{activeAarti.version}
            </span>
          </div>
        </div>

        {/* Selector Strip */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-dashed border-[var(--pc-edge)]">
          {publishedAartis.map((item) => {
            const isSelected = item.id === activeAarti.id;
            return (
              <button
                key={item.id}
                type="button"
                id={`sandhya-tab-${item.slug}`}
                onClick={() => switchAarti(item)}
                className="px-3.5 py-2 rounded-2xl text-xs font-bold border-2 transition-all cursor-pointer"
                style={{
                  backgroundColor: isSelected ? "var(--pc-saf)" : "var(--pc-p2)",
                  borderColor: isSelected ? "var(--pc-saf-edge)" : "var(--pc-edge)",
                  color: isSelected ? "#2a1305" : "var(--pc-ink)",
                }}
              >
                <span>{item.titleEn}</span>
                <span className="ml-1.5 opacity-75 font-mono text-[10px]">
                  {formatDuration(item.durationSeconds)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Media Fallback Notice (never silent failure) */}
      {mediaNotice && (
        <div
          role="status"
          className="rounded-2xl border-2 px-4 py-2.5 text-xs flex items-center justify-between gap-3"
          style={{
            backgroundColor: "var(--pc-p2)",
            borderColor: "var(--pc-saf)",
            color: "var(--pc-ink)",
          }}
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[var(--pc-sin)] shrink-0" aria-hidden="true" />
            <span>{mediaNotice}</span>
          </span>
          {hasCdnAudio && (
            <button
              type="button"
              onClick={() => {
                setMediaNotice(null);
                setPlaybackMode("cdn-audio");
              }}
              className="inline-flex items-center gap-1 font-bold text-[var(--pc-sin)] hover:underline cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry audio</span>
            </button>
          )}
        </div>
      )}

      {/* Core Aarti Player Card */}
      <div className="pc-card p-5 sm:p-6 border-2 border-[var(--pc-edge)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="inline-flex items-center gap-2 font-bold text-[var(--pc-ink)]">
            <Volume2 className="w-4 h-4 text-[var(--pc-sin)]" aria-hidden="true" />
            <span>
              {playbackMode === "cdn-audio" && hasCdnAudio
                ? "Studio Audio Stream"
                : "Guided Sacred Chanting + Tanpura"}
            </span>
          </div>
          <span className="text-[11px] text-[var(--pc-ink-soft)] font-mono">
            {formatDuration(currentTime)} / {formatDuration(effectiveDuration)} · {completionPct}%
          </span>
        </div>

        {/* Seek Bar */}
        <input
          id="sandhya-aarti-seek"
          type="range"
          min={0}
          max={effectiveDuration}
          step={0.5}
          value={Math.min(currentTime, effectiveDuration)}
          onChange={(e) => handleSeek(Number(e.target.value))}
          aria-label="Seek Aarti playback position"
          className="w-full accent-[#d9472b] cursor-pointer h-2"
        />

        {/* Primary Transport Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => jumpStanza(-1)}
              aria-label="Previous stanza"
              className="w-10 h-10 rounded-full border-2 flex items-center justify-center cursor-pointer"
              style={{ backgroundColor: "var(--pc-p2)", borderColor: "var(--pc-edge)", color: "var(--pc-ink)" }}
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              id="btn-sandhya-aarti-play"
              onClick={() => handlePlayPause()}
              className="pc-btn min-h-[48px] px-6 text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              <span>{isPlaying ? "Pause Aarti" : "Play Sandhya Aarti"}</span>
            </button>

            <button
              type="button"
              onClick={() => jumpStanza(1)}
              aria-label="Next stanza"
              className="w-10 h-10 rounded-full border-2 flex items-center justify-center cursor-pointer"
              style={{ backgroundColor: "var(--pc-p2)", borderColor: "var(--pc-edge)", color: "var(--pc-ink)" }}
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={cycleSpeed}
              className="pc-toran-control px-3 py-1.5 rounded-full font-bold cursor-pointer font-mono"
              aria-label="Cycle playback speed"
            >
              {speed}x
            </button>
            <button
              type="button"
              onClick={cycleRepeat}
              className="pc-toran-control inline-flex items-center gap-1 px-3 py-1.5 rounded-full font-bold cursor-pointer"
              aria-label="Cycle repeat count"
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>{repeatMode}x</span>
            </button>
            <button
              type="button"
              onClick={() => setIsLoopEnabled((v) => !v)}
              className="px-3 py-1.5 rounded-full font-bold border-2 cursor-pointer"
              style={{
                backgroundColor: isLoopEnabled ? "var(--pc-saf)" : "var(--pc-p2)",
                borderColor: isLoopEnabled ? "var(--pc-saf-edge)" : "var(--pc-edge)",
                color: isLoopEnabled ? "#2a1305" : "var(--pc-ink)",
              }}
            >
              Loop {isLoopEnabled ? "On" : "Off"}
            </button>
            <button
              type="button"
              onClick={toggleTanpura}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full font-bold border-2 cursor-pointer"
              style={{
                backgroundColor: isTanpuraOn ? "var(--pc-teal)" : "var(--pc-p2)",
                borderColor: isTanpuraOn ? "var(--pc-teal-edge)" : "var(--pc-edge)",
                color: isTanpuraOn ? "#fffaf0" : "var(--pc-ink)",
              }}
            >
              <Music className="w-3.5 h-3.5" />
              <span>{isTanpuraOn ? "Tanpura On" : "Tanpura"}</span>
            </button>
            <button
              type="button"
              onClick={handleRingBell}
              className="pc-toran-control px-3 py-1.5 rounded-full font-bold cursor-pointer"
            >
              🔔 Bell
            </button>
          </div>
        </div>

        {/* Utility Row: Offline Save, Copy, Share */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-dashed border-[var(--pc-edge)] text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              id="btn-sandhya-save-offline"
              onClick={() => void handleSaveOffline()}
              className="pc-toran-control inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-bold cursor-pointer"
            >
              {isSavedOffline ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Download className="w-3.5 h-3.5" />}
              <span>{isSavedOffline ? "Saved Offline" : "Save Offline"}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopyLyrics()}
              className="pc-toran-control inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-bold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Lyrics</span>
            </button>
            <button
              type="button"
              onClick={() => void handleShare()}
              className="pc-toran-control inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-bold cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
          </div>
          <span className="text-[10.5px] text-[var(--pc-ink-soft)]">
            Lock-screen &amp; Bluetooth controls enabled
          </span>
        </div>
      </div>

      {/* Synchronized Lyrics Section */}
      {!audioOnlyMode && (
        <div className="pc-card p-5 sm:p-6 border-2 border-[var(--pc-edge)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[var(--pc-sin)]">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Synchronized Lyrics</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setShowDevanagari((v) => !v)}
                className="px-2.5 py-1 rounded-full border cursor-pointer"
                style={{
                  backgroundColor: showDevanagari ? "var(--pc-saf)" : "var(--pc-p2)",
                  borderColor: "var(--pc-edge)",
                  color: showDevanagari ? "#2a1305" : "var(--pc-ink)",
                }}
              >
                देवनागरी
              </button>
              <button
                type="button"
                onClick={() => setShowTransliteration((v) => !v)}
                className="px-2.5 py-1 rounded-full border cursor-pointer"
                style={{
                  backgroundColor: showTransliteration ? "var(--pc-saf)" : "var(--pc-p2)",
                  borderColor: "var(--pc-edge)",
                  color: showTransliteration ? "#2a1305" : "var(--pc-ink)",
                }}
              >
                IAST
              </button>
              <button
                type="button"
                onClick={() => setShowMeaning((v) => !v)}
                className="px-2.5 py-1 rounded-full border cursor-pointer"
                style={{
                  backgroundColor: showMeaning ? "var(--pc-saf)" : "var(--pc-p2)",
                  borderColor: "var(--pc-edge)",
                  color: showMeaning ? "#2a1305" : "var(--pc-ink)",
                }}
              >
                Meaning
              </button>
              <button
                type="button"
                onClick={() => setMeaningLang((l) => (l === "en" ? "hi" : "en"))}
                className="pc-toran-control px-2.5 py-1 rounded-full cursor-pointer"
              >
                {meaningLang === "en" ? "EN" : "हिन्दी"}
              </button>
              <div className="inline-flex items-center rounded-full border border-[var(--pc-edge)] overflow-hidden">
                {(["sm", "md", "lg"] as AartiFontScale[]).map((s, i) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setFontScale(s)}
                    className="px-2 py-1 cursor-pointer border-0"
                    style={{
                      backgroundColor: fontScale === s ? "var(--pc-ink)" : "var(--pc-p2)",
                      color: fontScale === s ? "var(--pc-card)" : "var(--pc-ink)",
                    }}
                    aria-label={`Set font size ${s}`}
                  >
                    {i === 0 ? "A" : i === 1 ? "A+" : "A++"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading ? (
            <p className="py-6 text-center text-sm text-[var(--pc-ink-soft)]">
              Loading Sandhya Aarti lyrics…
            </p>
          ) : (
            <div className="space-y-3">
              {activeAarti.stanzas.map((stanza, idx) => {
                const isActive = idx === activeStanzaIndex;
                return (
                  <button
                    key={stanza.id}
                    ref={(el) => {
                      stanzaRefs.current[stanza.id] = el;
                    }}
                    type="button"
                    onClick={() => {
                      handleSeek(stanza.startSec);
                      lastSpokenStanzaRef.current = -1;
                    }}
                    className="w-full text-left rounded-2xl p-4 border-2 transition-all cursor-pointer"
                    style={{
                      backgroundColor: isActive ? "var(--pc-p2)" : "var(--pc-card)",
                      borderColor: isActive ? "var(--pc-saf)" : "var(--pc-edge)",
                    }}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-[var(--pc-ink-soft)] mb-1.5">
                      <span>Stanza {stanza.index}</span>
                      <span>
                        {formatDuration(stanza.startSec)} – {formatDuration(stanza.endSec)}
                      </span>
                    </div>
                    {showDevanagari && (
                      <p
                        className={`pc-deva whitespace-pre-line font-bold leading-relaxed text-[var(--pc-ink)] ${fontClasses.deva}`}
                      >
                        {stanza.devanagari}
                      </p>
                    )}
                    {showTransliteration && (
                      <p
                        className={`whitespace-pre-line italic text-[var(--pc-ink-soft)] mt-2 leading-relaxed ${fontClasses.iast}`}
                      >
                        {stanza.transliteration}
                      </p>
                    )}
                    {showMeaning && (
                      <p
                        className={`text-[var(--pc-ink)] mt-2 leading-relaxed ${fontClasses.meaning}`}
                      >
                        {meaningLang === "hi" ? stanza.meaningHi : stanza.meaningEn}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Smart Evening Reminder Card */}
      <div className="pc-card p-5 sm:p-6 border-2 border-[var(--pc-edge)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-10 h-10 rounded-t-[16px] rounded-b-xl border flex items-center justify-center shrink-0"
              style={{ backgroundColor: "var(--pc-p2)", borderColor: "var(--pc-edge)" }}
            >
              {reminder.enabled ? (
                <Bell className="w-5 h-5 text-[var(--pc-sin)]" />
              ) : (
                <BellOff className="w-5 h-5 text-[var(--pc-ink-soft)]" />
              )}
            </div>
            <div>
              <h2 className="pc-display text-base font-extrabold text-[var(--pc-ink)]">
                Smart Evening Reminder
              </h2>
              <p className="text-xs text-[var(--pc-ink-soft)]">
                {reminder.enabled && nextReminderLabel
                  ? `Next dusk reminder: ${nextReminderLabel}`
                  : "Receive a gentle reminder at your preferred dusk time."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              id="btn-sandhya-reminder-toggle"
              onClick={() => void handleToggleReminder()}
              className="pc-btn min-h-[40px] px-4 text-xs font-bold cursor-pointer"
            >
              {reminder.enabled ? "Reminder On" : "Enable Reminder"}
            </button>
            <button
              type="button"
              onClick={async () => {
                await triggerSandhyaReminderNotification({
                  reason: "test",
                  aartiTitle: activeAarti.titleEn,
                });
                showToast("Test Sandhya reminder triggered.");
              }}
              className="pc-toran-control px-3 py-2 rounded-full text-xs font-bold cursor-pointer"
            >
              Test
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs pt-2 border-t border-dashed border-[var(--pc-edge)]">
          <div className="flex flex-wrap items-center gap-1.5">
            {SANDHYA_TIME_PRESETS.map((preset) => (
              <button
                key={preset.time}
                type="button"
                onClick={() => updateReminder({ time: preset.time })}
                title={preset.subtitle}
                className="px-2.5 py-1 rounded-full border font-bold cursor-pointer"
                style={{
                  backgroundColor: reminder.time === preset.time ? "var(--pc-saf)" : "var(--pc-p2)",
                  borderColor: "var(--pc-edge)",
                  color: reminder.time === preset.time ? "#2a1305" : "var(--pc-ink)",
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <input
            type="time"
            value={reminder.time}
            onChange={(e) => updateReminder({ time: e.target.value })}
            aria-label="Custom evening reminder time"
            className="px-2.5 py-1 rounded-lg border border-[var(--pc-edge)] text-xs font-mono"
            style={{ backgroundColor: "var(--pc-card)", color: "var(--pc-ink)" }}
          />

          <div className="flex items-center gap-1">
            {WEEKDAY_LABELS.map((label, dayIdx) => {
              const active = reminder.days.includes(dayIdx);
              return (
                <button
                  key={dayIdx}
                  type="button"
                  onClick={() => {
                    const nextDays = active
                      ? reminder.days.filter((d) => d !== dayIdx)
                      : [...reminder.days, dayIdx].sort();
                    if (nextDays.length > 0) updateReminder({ days: nextDays });
                  }}
                  aria-label={`Toggle reminder weekday ${label}`}
                  className="w-7 h-7 rounded-full text-[11px] font-bold border cursor-pointer"
                  style={{
                    backgroundColor: active ? "var(--pc-ink)" : "var(--pc-p2)",
                    borderColor: "var(--pc-edge)",
                    color: active ? "var(--pc-card)" : "var(--pc-ink)",
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed left-1/2 -translate-x-1/2 bottom-24 md:bottom-8 z-[70] px-4 py-2 rounded-full text-xs font-bold shadow-lg"
          style={{ backgroundColor: "var(--pc-ind)", color: "#fffaf0" }}
        >
          {toast}
        </div>
      )}
    </section>
  );
};
