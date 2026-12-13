import React, { useEffect, useState } from "react";
import {
  Search,
  Volume2,
  Square,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Compass,
  Check,
  Plus,
  Music,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { AppTheme } from "../types";
import { PaperCutLandscape } from "./PaperCutLandscape";
import { AudioWaveformCanvas } from "./AudioWaveformCanvas";
import { useDailyWisdom } from "../services/daily-wisdom.service";
import { recitationEngine, type RecitationState } from "../utils/recitationEngine";
import { soundEngine } from "../utils/audio";
import { naamJapService } from "../services/naam-jap.service";

interface PaperCutHomeViewProps {
  theme: AppTheme;
  onNavigateTab: (tab: string) => void;
  onSearchSubmit: (query: string) => void;
  onOpenLookCloser: () => void;
  onReplayWelcomePopup: () => void;
  showDeepSanctuary: boolean;
  onToggleDeepSanctuary: () => void;
}

interface YatraStop {
  id: string;
  timeTop: string;
  timeBot: string;
  title: string;
  subtitle: string;
  actionLabel: string;
  actionType: "jap" | "look-closer" | "tanpura";
}

const YATRA_STORAGE_KEY = "sutrasparsh_yatra_completed_v1";

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return "Suprabhat";
  if (hr < 17) return "Shubh Madhyahna";
  return "Shubh Sandhya";
}

export const PaperCutHomeView: React.FC<PaperCutHomeViewProps> = ({
  theme,
  onNavigateTab,
  onSearchSubmit,
  onOpenLookCloser,
  onReplayWelcomePopup,
  showDeepSanctuary,
  onToggleDeepSanctuary,
}) => {
  const isLight = theme === "light";
  const { dailyWisdom, dateOffset, setOffset } = useDailyWisdom();

  const [quickQuery, setQuickQuery] = useState("");
  const [parallaxX, setParallaxX] = useState(0);
  const [recitationState, setRecitationState] = useState<RecitationState>(() =>
    recitationEngine.getState()
  );
  const [isTanpuraOn, setIsTanpuraOn] = useState(false);
  const [japTarget, setJapTarget] = useState<number>(() => {
    try {
      return naamJapService.getSnapshot().activeSession.roundTarget || 108;
    } catch {
      return 108;
    }
  });

  const [completedStops, setCompletedStops] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(YATRA_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.date === getTodayKey() && parsed?.stops) {
          return parsed.stops;
        }
      }
    } catch {}
    return { brahma_jap: true };
  });

  useEffect(() => {
    const unsubRec = recitationEngine.subscribe((s) => setRecitationState(s));
    const unsubJap = naamJapService.subscribe((snap) => {
      setJapTarget(snap.activeSession.roundTarget || 108);
    });
    return () => {
      unsubRec();
      unsubJap();
    };
  }, []);

  const toggleYatraStop = (id: string) => {
    setCompletedStops((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(
          YATRA_STORAGE_KEY,
          JSON.stringify({ date: getTodayKey(), stops: next })
        );
      } catch {}
      return next;
    });
    soundEngine.playTempleBell(528);
  };

  const isCurrentVersePlaying =
    recitationState.isPlaying && recitationState.verseId === dailyWisdom.id;

  const handleToggleListen = () => {
    if (isCurrentVersePlaying) {
      recitationEngine.stop();
    } else {
      recitationEngine.play(dailyWisdom.id, dailyWisdom.sanskrit, 0.88);
    }
  };

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(quickQuery.trim());
  };

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const norm = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    setParallaxX(Number(norm.toFixed(3)));
  };

  const yatraStops: YatraStop[] = [
    {
      id: "brahma_jap",
      timeTop: "5:00",
      timeBot: "am",
      title: "Brahma Muhurta jap",
      subtitle: `1 mala · ${japTarget} naam`,
      actionLabel: "Open Jap",
      actionType: "jap",
    },
    {
      id: "verse_today",
      timeTop: "7:30",
      timeBot: "am",
      title: "Verse of the day",
      subtitle: `${dailyWisdom.title} · 3 min`,
      actionLabel: "Look closer",
      actionType: "look-closer",
    },
    {
      id: "sandhya_aarti",
      timeTop: "6:30",
      timeBot: "pm",
      title: "Sandhya aarti",
      subtitle: "Audio · tanpura drone",
      actionLabel: isTanpuraOn ? "Pause drone" : "Play drone",
      actionType: "tanpura",
    },
  ];

  const handleYatraAction = (actionType: YatraStop["actionType"]) => {
    if (actionType === "jap") {
      onNavigateTab("jap");
    } else if (actionType === "look-closer") {
      onOpenLookCloser();
    } else {
      const active = soundEngine.toggleTanpuraDrone();
      setIsTanpuraOn(active);
    }
  };

  const heroEdgeColor = isLight ? "#f8efdc" : "#17121f";

  return (
    <section className="space-y-8 animate-fadeIn" aria-label="SutraSparsh Paper-Cut Sanctuary Home">
      {/* 1. Layered Paper-Cut Kashi Ghat Hero */}
      <div
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={() => setParallaxX(0)}
        className="relative rounded-[28px] overflow-hidden h-[290px] sm:h-[340px] lg:h-[365px] shadow-[0_6px_0_var(--pc-edge),0_22px_32px_-16px_var(--pc-shadow-drop)]"
      >
        <PaperCutLandscape
          palette={isLight ? "dawn" : "dusk"}
          edgeColor={heroEdgeColor}
          showBoat={true}
          parallaxX={parallaxX}
        />

        {/* Hero Copy Overlay */}
        <div className="absolute inset-x-5 sm:inset-x-10 top-6 sm:top-10 z-10 flex items-start justify-between gap-4">
          <div className="max-w-xl">
            <div className="pc-eyebrow !text-[#a8341d] sm:!text-[#942a16] drop-shadow-[0_1px_0_rgba(255,250,240,0.75)]">
              {getGreeting()} · Shukla Ekadashi
            </div>
            <h1 className="pc-display text-[30px] sm:text-[42px] lg:text-[48px] leading-[1.06] text-[#2a1f3d] mt-1.5 drop-shadow-[0_1px_0_rgba(255,250,240,0.6)]">
              Begin with one
              <br />
              quiet verse
            </h1>
          </div>

          <button
            type="button"
            onClick={onReplayWelcomePopup}
            className="pc-btn pc-btn-secondary !py-2 !px-3.5 !min-h-[38px] text-xs shrink-0"
            title="Preview the paper-cut welcome tour"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#d9472b]" />
            <span className="hidden sm:inline">What&apos;s new</span>
          </button>
        </div>
      </div>

      {/* 2. Floating Paper-Cut Search Pill overlapping hero */}
      <div className="-mt-11 sm:-mt-12 relative z-20 max-w-2xl mx-auto px-2 sm:px-0">
        <form onSubmit={handleQuickSearchSubmit} className="pc-pill px-4 py-2 sm:px-5 sm:py-2.5">
          <Search className="w-5 h-5 shrink-0 opacity-75" aria-hidden="true" />
          <input
            type="text"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            aria-label="Search verses, words, Purohits"
            placeholder="Search verses, words, Purohits..."
            className="flex-1 bg-transparent border-0 outline-none text-sm sm:text-[15px] placeholder:opacity-65 min-w-0 py-1.5"
          />
          <button
            type="submit"
            className="pc-btn !py-2 !px-4 !min-h-[36px] text-xs"
          >
            Search
          </button>
        </form>
      </div>

      {/* 3. Stacked Shloka of the Day Card (.pc-card.pc-stack) */}
      <div className="max-w-4xl mx-auto pt-1">
        <div
          className="pc-card pc-stack p-5 sm:p-7"
          style={{ "--r": "-0.65deg" } as React.CSSProperties}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div
              key={`shloka-eyebrow-${dailyWisdom.id}-${dateOffset}`}
              className="pc-eyebrow animate-sacred-stagger"
              style={{ "--stagger-index": 0 } as React.CSSProperties}
            >
              {dailyWisdom.title} · {dailyWisdom.chapterName || dailyWisdom.source || "Karma Yoga"}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setOffset(dateOffset - 1)}
                aria-label="Previous day verse"
                className="w-8 h-8 rounded-full bg-[var(--pc-p2)] hover:brightness-95 flex items-center justify-center cursor-pointer transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOffset(0)}
                className="px-2.5 h-8 rounded-full bg-[var(--pc-p2)] text-[11px] font-bold cursor-pointer hover:brightness-95"
              >
                {dateOffset === 0 ? "Today" : dateOffset > 0 ? `+${dateOffset}d` : `${dateOffset}d`}
              </button>
              <button
                type="button"
                onClick={() => setOffset(dateOffset + 1)}
                aria-label="Next day verse"
                className="w-8 h-8 rounded-full bg-[var(--pc-p2)] hover:brightness-95 flex items-center justify-center cursor-pointer transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div key={`shloka-body-${dailyWisdom.id}-${dateOffset}`}>
            <p
              className="pc-deva text-[22px] sm:text-[26px] font-bold leading-[1.6] whitespace-pre-line mb-2 animate-sacred-stagger"
              style={{ "--stagger-index": 1 } as React.CSSProperties}
            >
              {dailyWisdom.sanskrit}
            </p>

            {dailyWisdom.transliteration && (
              <p
                className="text-xs sm:text-sm italic opacity-75 mb-2.5 whitespace-pre-line animate-sacred-stagger"
                style={{ "--stagger-index": 2 } as React.CSSProperties}
              >
                {dailyWisdom.transliteration}
              </p>
            )}

            <p
              className="text-sm sm:text-[15px] leading-relaxed opacity-90 mb-4 max-w-3xl animate-sacred-stagger"
              style={{ "--stagger-index": 3 } as React.CSSProperties}
            >
              {dailyWisdom.meaning}
            </p>

            {/* Live Theme-Matched Audio Waveform Canvas when reciting */}
            {isCurrentVersePlaying && (
              <div className="mb-4 rounded-2xl bg-[var(--pc-p2)] px-4 py-2.5 animate-sacred-stagger" style={{ "--stagger-index": 3 } as React.CSSProperties}>
                <AudioWaveformCanvas
                  isPlaying={isCurrentVersePlaying}
                  theme={theme}
                  height={38}
                />
              </div>
            )}

            <div
              className="flex flex-wrap items-center gap-2.5 animate-sacred-stagger"
              style={{ "--stagger-index": 4 } as React.CSSProperties}
            >
              <button
                type="button"
                onClick={handleToggleListen}
                className="pc-btn"
              >
                {isCurrentVersePlaying ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Stop recitation</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4" />
                    <span>Listen · 2 min</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenLookCloser}
                className="pc-btn pc-btn-secondary"
              >
                <span>Look closer</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab("my-journey")}
                className="pc-btn pc-btn-secondary ml-auto"
              >
                <Compass className="w-4 h-4 text-[#d9472b]" />
                <span>My Journey</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Where to today? — 4 Thick-Edge Paper-Cut Tiles */}
      <div className="space-y-3.5">
        <div className="flex items-baseline justify-between">
          <h2 className="pc-display text-2xl sm:text-[26px]">Where to today?</h2>
          <span className="text-xs font-medium opacity-70">Choose your practice</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <button
            type="button"
            onClick={() => onNavigateTab("jap")}
            className="pc-tile min-h-[126px] sm:min-h-[138px]"
            style={
              {
                "--c": "#f2a33a",
                "--c2": "#c47a14",
                "--r": "-1.2deg",
              } as React.CSSProperties
            }
          >
            <div className="pc-tile-glyph">ॐ</div>
            <b className="pc-display text-lg sm:text-xl leading-tight mt-auto text-[#2a1305]">
              108 Naam Jap
            </b>
            <small className="text-xs font-semibold text-[#3f1e07]/90 mt-0.5">
              Tap to chant
            </small>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab("explore")}
            className="pc-tile min-h-[126px] sm:min-h-[138px]"
            style={
              {
                "--c": "#2a8a8c",
                "--c2": "#1f6f78",
                "--r": "1.1deg",
              } as React.CSSProperties
            }
          >
            <div className="pc-tile-glyph">ग</div>
            <b className="pc-display text-lg sm:text-xl leading-tight mt-auto">
              Explore
            </b>
            <small className="text-xs opacity-90 mt-0.5">Scripture, mantras</small>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab("services")}
            className="pc-tile min-h-[126px] sm:min-h-[138px]"
            style={
              {
                "--c": "#d9472b",
                "--c2": "#a8341d",
                "--r": "0.9deg",
              } as React.CSSProperties
            }
          >
            <div className="pc-tile-glyph">प</div>
            <b className="pc-display text-lg sm:text-xl leading-tight mt-auto">
              Book a pooja
            </b>
            <small className="text-xs opacity-90 mt-0.5">Verified Purohits</small>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab("community")}
            className="pc-tile min-h-[126px] sm:min-h-[138px]"
            style={
              {
                "--c": "#27306b",
                "--c2": "#161b45",
                "--r": "-1.1deg",
              } as React.CSSProperties
            }
          >
            <div className="pc-tile-glyph">स</div>
            <b className="pc-display text-lg sm:text-xl leading-tight mt-auto">
              Satsang
            </b>
            <small className="text-xs opacity-90 mt-0.5">Reflect together</small>
          </button>
        </div>
      </div>

      {/* 5. Today's Yatra — Interactive Daily Sadhana Planner Timeline */}
      <div className="space-y-3.5">
        <div className="flex items-baseline justify-between">
          <h2 className="pc-display text-2xl sm:text-[26px]">Today&apos;s yatra</h2>
          <span className="text-xs font-medium opacity-70">Plan your day</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {yatraStops.map((stop, idx) => {
            const isDone = Boolean(completedStops[stop.id]);
            return (
              <div
                key={stop.id}
                className="relative grid grid-cols-[48px_1fr] md:grid-cols-1 gap-3 items-start"
              >
                {/* Mobile dashed timeline connector */}
                {idx < yatraStops.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="md:hidden absolute left-[23px] top-[50px] bottom-[-18px] border-l-2 border-dashed border-[#f2a33a]"
                  />
                )}

                <div className="w-12 h-12 rounded-full bg-[#f2a33a] text-[#2a1305] shadow-[0_4px_0_#c47a14] flex flex-col items-center justify-center font-bold text-[11px] leading-tight shrink-0 md:hidden">
                  <span>{stop.timeTop}</span>
                  <span>{stop.timeBot}</span>
                </div>

                <div className="pc-card pc-card-hover p-4 w-full">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2.5">
                      <span className="hidden md:inline-flex w-11 h-11 rounded-full bg-[#f2a33a] text-[#2a1305] shadow-[0_3px_0_#c47a14] flex-col items-center justify-center font-bold text-[10.5px] leading-tight shrink-0">
                        <span>{stop.timeTop}</span>
                        <span>{stop.timeBot}</span>
                      </span>
                      <div>
                        <b className="pc-display text-[17px] leading-snug block">
                          {stop.title}
                        </b>
                        <span className="text-xs opacity-70">{stop.subtitle}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleYatraStop(stop.id)}
                      aria-label={isDone ? `Mark ${stop.title} incomplete` : `Mark ${stop.title} done`}
                      className={`w-8 h-8 rounded-full border-0 flex items-center justify-center shrink-0 cursor-pointer transition-all duration-200 ${
                        isDone
                          ? "bg-[#3f8f4a] text-white rotate-[360deg]"
                          : "bg-[var(--pc-p2)] text-[var(--pc-ink)] hover:brightness-95"
                      }`}
                    >
                      {isDone ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="pt-2 mt-2 border-t border-dashed border-[var(--pc-edge)] flex items-center justify-between">
                    <span className="text-[11px] font-semibold opacity-70">
                      {isDone ? "Completed today" : "Scheduled"}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleYatraAction(stop.actionType)}
                      className="text-xs font-bold text-[#d9472b] hover:underline cursor-pointer inline-flex items-center gap-1 bg-transparent border-0 p-0"
                    >
                      {stop.actionType === "tanpura" && <Music className="w-3 h-3" />}
                      <span>{stop.actionLabel} →</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6. Collapsible Deep Study Sanctuary Toggle */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onToggleDeepSanctuary}
          className="w-full pc-card pc-card-hover px-5 py-3.5 flex items-center justify-between text-left cursor-pointer border-0"
        >
          <div>
            <div className="pc-eyebrow">Full Sanctuary Tools</div>
            <div className="pc-display text-base sm:text-lg mt-0.5">
              Word-by-Word Sanskrit Study, Brahma Muhurta Timer &amp; Tithis
            </div>
          </div>
          <span className="w-9 h-9 rounded-full bg-[var(--pc-p2)] flex items-center justify-center shrink-0">
            {showDeepSanctuary ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>
      </div>
    </section>
  );
};
