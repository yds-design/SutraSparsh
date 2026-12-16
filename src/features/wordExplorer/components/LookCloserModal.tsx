import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  X,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Play,
  Pause,
  ChevronRight,
  Volume2,
} from "lucide-react";
import { WordExplorerService, VERIFIED_SANSKRIT_WORDS } from "../services/wordExplorer.service";
import { ModalPortal } from "../../../components/ModalPortal";
import { PaperCutLandscape } from "../../../components/PaperCutLandscape";
import { FestiveToranBackdrop } from "../../../components/FestiveToranBackdrop";
import type { SanskritWord } from "../types/wordExplorer.types";
import type { DetailedVerse } from "../../../data/scriptureCorpus";
import type { ContentItem } from "../../../types";
import { dailyWisdomService } from "../../../services/daily-wisdom.service";
import { recitationEngine } from "../../../utils/recitationEngine";

interface LookCloserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenWordExplorer: (word: SanskritWord) => void;
  verse?: DetailedVerse | ContentItem | null;
  targetWord?: SanskritWord | string;
  theme?: string;
}

export const LookCloserModal: React.FC<LookCloserModalProps> = ({
  isOpen,
  onClose,
  onOpenWordExplorer,
  verse,
  targetWord,
  theme = "light",
}) => {
  const [currentScene, setCurrentScene] = useState<1 | 2 | 3 | 4 | 5>(1);
  // Default to calm self-paced reading so seniors are never rushed by auto-advancing scenes
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedCompIndex, setSelectedCompIndex] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isLight =
    theme === "light" ||
    theme === "prism-pulse" ||
    theme === "parchment-dawn";

  // Active verse selection
  const activeVerse: {
    id: string;
    source: string;
    title: string;
    sanskrit: string;
    transliteration: string;
    meaning: string;
    hindiMeaning?: string;
  } = useMemo(() => {
    if (verse) {
      if ("sanskrit" in verse) {
        return {
          id: verse.id,
          source: verse.source,
          title: verse.title,
          sanskrit: verse.sanskrit,
          transliteration: verse.transliteration,
          meaning: verse.meaning,
          hindiMeaning: verse.hindiMeaning,
        };
      }
      return {
        id: verse.id,
        source: verse.metadata?.source || "Bhagavad Gita",
        title: verse.title,
        sanskrit: verse.body,
        transliteration: verse.transliteration || "",
        meaning: verse.meaning || "",
        hindiMeaning: "",
      };
    }
    // Single Source of Truth: Fallback to the active synchronized daily wisdom shloka
    const defaultV = dailyWisdomService.getActiveWisdom();
    return {
      id: defaultV.id,
      source: defaultV.source,
      title: defaultV.title,
      sanskrit: defaultV.sanskrit,
      transliteration: defaultV.transliteration,
      meaning: defaultV.meaning,
      hindiMeaning: defaultV.hindiMeaning,
    };
  }, [verse]);

  // Dynamically resolve flagship word for this verse
  const flagshipWord: SanskritWord = useMemo(() => {
    if (targetWord) {
      if (typeof targetWord === "object" && targetWord !== null) {
        return targetWord;
      }
      const resolved = WordExplorerService.getWordBySurfaceSync(targetWord, activeVerse);
      if (resolved) return resolved;
    }

    // Verse-specific curated flagship focal terms
    if (activeVerse.id === "bg_18_65") {
      return (
        VERIFIED_SANSKRIT_WORDS["man-mana-bhava-madbhakto"] ||
        WordExplorerService.getWordBySurfaceSync("मन्मना भव मद्भक्तो", activeVerse) ||
        VERIFIED_SANSKRIT_WORDS["manmana"]
      );
    }

    if (activeVerse.id === "bg_2_47") {
      return VERIFIED_SANSKRIT_WORDS["karmany-evadhikaraste"];
    }

    if (activeVerse.id === "bg_2_50") {
      return (
        VERIFIED_SANSKRIT_WORDS["yogah-karmasu-kausalam"] ||
        WordExplorerService.getWordBySurfaceSync("योगः कर्मसु कौशलम्", activeVerse)
      );
    }

    if (activeVerse.id === "bg_18_66") {
      return (
        VERIFIED_SANSKRIT_WORDS["sarvadharman-parityajya"] ||
        WordExplorerService.getWordBySurfaceSync("सर्वधर्मान्परित्यज्य", activeVerse)
      );
    }

    if (activeVerse.id === "ys_1_2") {
      return (
        VERIFIED_SANSKRIT_WORDS["cittavrttinirodhah"] ||
        WordExplorerService.getWordBySurfaceSync("योगश्चित्तवृत्तिनिरोधः", activeVerse)
      );
    }

    // Fallback: extract first significant token from the active verse
    const tokens = WordExplorerService.tokenizeVerse(activeVerse.sanskrit);
    const firstWordToken = tokens.find((t) => t.isWord && t.cleaned.length > 2);
    if (firstWordToken) {
      const dynamicWord = WordExplorerService.getWordBySurfaceSync(firstWordToken.cleaned, activeVerse);
      if (dynamicWord) return dynamicWord;
    }

    return VERIFIED_SANSKRIT_WORDS["karmany-evadhikaraste"];
  }, [activeVerse, targetWord]);

  // Optional gentle autoplay progression sequence (only when user taps Auto-Play)
  useEffect(() => {
    if (!isOpen || !isPlaying) return;

    const sceneDurations: Record<1 | 2 | 3 | 4 | 5, number> = {
      1: 6500, // Scene 1: Surface translation
      2: 5000, // Scene 2: Turning point / curiosity
      3: 6500, // Scene 3: Deconstructed components
      4: 7500, // Scene 4: Deep layers
      5: 999999, // Final scene stays until action
    };

    timerRef.current = setTimeout(() => {
      setCurrentScene((prev) => {
        if (prev < 5) {
          return (prev + 1) as 1 | 2 | 3 | 4 | 5;
        }
        return prev;
      });
    }, sceneDurations[currentScene]);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isOpen, isPlaying, currentScene]);

  // Reset to Scene 1 (self-paced) when opened or verse changes
  useEffect(() => {
    if (isOpen) {
      setCurrentScene(1);
      setIsPlaying(false);
      setSelectedCompIndex(0);
    }
  }, [isOpen, activeVerse.id]);

  if (!isOpen) return null;

  const handleNext = () => {
    setIsPlaying(false);
    if (currentScene < 5) {
      setCurrentScene((currentScene + 1) as 1 | 2 | 3 | 4 | 5);
    }
  };

  const handlePrev = () => {
    setIsPlaying(false);
    if (currentScene > 1) {
      setCurrentScene((currentScene - 1) as 1 | 2 | 3 | 4 | 5);
    }
  };

  const components = flagshipWord.components || [];
  const activeComponent = components[selectedCompIndex] || components[0] || {
    id: "comp-default",
    surfaceForm: flagshipWord.surfaceForm,
    transliteration: flagshipWord.transliteration,
    meaning: flagshipWord.generalMeaning,
    contextMeaning: flagshipWord.contextMeaning,
    type: "Sanskrit Padam",
    root: flagshipWord.root,
    grammar: flagshipWord.grammar,
  };

  const rawSanskrit: string = (activeVerse?.sanskrit as string) || ((activeVerse as any)?.body as string) || "";
  const sanskritLines: string[] = rawSanskrit.split("\n").filter((l: string) => l.trim().length > 0);
  const accentText = isLight ? "text-[#9a5408]" : "text-[#f6c453]";

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto overscroll-contain animate-fadeIn backdrop-blur-md bg-[#120b1c]/75 p-0 sm:p-4 md:p-6 pb-24 sm:pb-6"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          id="look-closer-experience"
          role="dialog"
          aria-modal="true"
          aria-label="SutraSparsh Discovery • Look Closer"
          className="pc-unfold-arch relative w-full max-w-full sm:max-w-2xl min-h-dvh sm:min-h-0 sm:my-auto bg-[var(--pc-card)] border-2 border-[var(--pc-edge)] text-[var(--pc-ink)] rounded-none sm:rounded-t-[38px] sm:rounded-b-[28px] shadow-[0_10px_0_var(--pc-edge),0_28px_56px_rgba(0,0,0,0.45)] overflow-hidden transition-all flex flex-col justify-between sm:justify-start"
        >
          {/* Subtle Paper Grain Overlay */}
          <div className="pc-paper-grain absolute inset-0 pointer-events-none z-0" aria-hidden="true" />

          {/* ── Consistent Festive Toran Paper-Cut Header ── */}
          <div className="pc-toran-modal-header">
            <FestiveToranBackdrop variant="modal" isDarkMood={!isLight} />
            <div className="pc-toran-navbar-overlay px-5 sm:px-7 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-11 shrink-0 rounded-t-full rounded-b-lg bg-[var(--pc-saf)] text-[#2a1305] border-2 border-white/85 shadow-[0_3px_0_var(--pc-saf-edge)] grid place-items-center"
                  aria-hidden="true"
                >
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--pc-sin)] block truncate">
                    SutraSparsh Discovery • Look Closer
                  </span>
                  <span className="pc-display text-xs sm:text-sm font-bold text-[var(--pc-ink)] block truncate">
                    {activeVerse.source} · {activeVerse.title}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="pc-toran-control min-h-[44px] px-3.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  title={isPlaying ? "Pause auto-advance" : "Enable gentle auto-advance"}
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4 text-[var(--pc-sin)]" />
                  ) : (
                    <Play className="w-4 h-4 text-[var(--pc-sin)]" />
                  )}
                  <span className="hidden sm:inline">{isPlaying ? "Pause" : "Auto-Play"}</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="pc-toran-control w-11 h-11 rounded-full grid place-items-center cursor-pointer"
                  title="Close experience"
                  aria-label="Close Look Closer experience"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* ── Full-Bleed Paper-Cut Landscape Body Stage ── */}
          <div className="relative flex-1 flex flex-col justify-between overflow-hidden">
            {/* Full-Popup Layered Cut-Paper Landscape Backdrop (spans edge-to-edge across the entire popup) */}
            <div
              className="absolute inset-0 z-0 pointer-events-none select-none overflow-hidden"
              aria-hidden="true"
            >
              <PaperCutLandscape
                edgeColor="transparent"
                className="w-full h-full block"
              />
              {/* Soft atmospheric mist veil keeps typography crystal-clear while letting the full temple, ghat & river scene breathe */}
              <div
                className="absolute inset-0"
                style={{
                  background: isLight
                    ? "linear-gradient(180deg, rgba(255, 250, 240, 0.56) 0%, rgba(255, 250, 240, 0.64) 46%, rgba(255, 250, 240, 0.28) 80%, rgba(255, 250, 240, 0.16) 100%)"
                    : "linear-gradient(180deg, rgba(23, 18, 31, 0.62) 0%, rgba(23, 18, 31, 0.68) 46%, rgba(23, 18, 31, 0.42) 82%, rgba(23, 18, 31, 0.34) 100%)",
                }}
              />
            </div>

            {/* ── Foreground Content Layer ── */}
            <div className="relative z-10 px-5 sm:px-8 pt-5 pb-6 sm:pb-7 flex-1 flex flex-col justify-between">
              {/* Scene Progress Dots (Frosted Paper-Cut Pill) */}
              <div className="flex justify-center mb-5">
                <div className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-full bg-[var(--pc-card)]/82 backdrop-blur-md border border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)]">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setCurrentScene(s as 1 | 2 | 3 | 4 | 5);
                      }}
                      className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                        currentScene === s
                          ? "w-9 bg-[var(--pc-sin)] shadow-[0_2px_0_var(--pc-sin-edge)]"
                          : currentScene > s
                          ? "w-4 bg-[var(--pc-saf)]"
                          : "w-3 bg-[var(--pc-edge-deep)] opacity-60 hover:opacity-100"
                      }`}
                      title={`Jump to Scene ${s}`}
                      aria-label={`Jump to Scene ${s}`}
                    />
                  ))}
                </div>
              </div>

              {/* ── Main Sequence Stage ── */}
              <div className="min-h-[320px] sm:min-h-[350px] flex flex-col justify-center py-1">
                {/* ════════ SCENE 1: Translation ════════ */}
                {currentScene === 1 && (
                  <div className="space-y-5 text-center animate-fadeIn">
                    <div className="space-y-2">
                      <span className="pc-tag shadow-[0_3px_0_var(--pc-saf-edge)]">The Surface</span>
                      <h2 className="pc-display text-2xl sm:text-3xl text-[var(--pc-ink)] leading-snug drop-shadow-[0_1px_8px_rgba(255,250,240,0.65)]">
                        “A translation tells you what a sentence means.”
                      </h2>
                    </div>

                    {/* Stacked Cut-Paper Verse Sheet */}
                    <div className="pc-card pc-stack bg-[var(--pc-card)]/96 backdrop-blur-sm border-2 border-[var(--pc-edge)] rounded-2xl p-5 sm:p-6 space-y-3 text-center shadow-[0_6px_0_var(--pc-edge),0_20px_38px_-12px_rgba(24,18,32,0.28)]">
                      <div className="space-y-2">
                        {sanskritLines.map((line, idx) => (
                          <p
                            key={idx}
                            className="pc-deva pc-shloka-deva font-sanskrit text-[22px] sm:text-[28px] font-bold text-[var(--pc-ink)] leading-[1.78]"
                          >
                            {line}
                          </p>
                        ))}
                      </div>

                      <div className="pt-3 border-t-2 border-dashed border-[var(--pc-edge)] space-y-1.5">
                        <p className="text-sm sm:text-base italic font-serif text-[var(--pc-ink)] leading-relaxed">
                          “{activeVerse.meaning}”
                        </p>
                        {activeVerse.hindiMeaning && (
                          <p className="text-xs font-serif text-[var(--pc-ink-soft)] leading-relaxed pt-0.5">
                            भावार्थ: {activeVerse.hindiMeaning}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => recitationEngine.play(activeVerse.id, rawSanskrit, 0.85)}
                        className="min-h-[44px] px-4 py-2 rounded-full bg-[var(--pc-card)]/92 border border-[var(--pc-edge)] text-xs font-bold text-[var(--pc-teal)] inline-flex items-center gap-1.5 shadow-sm cursor-pointer hover:brightness-95"
                      >
                        <Volume2 className="w-4 h-4" />
                        <span>Listen to Shloka</span>
                      </button>
                      <p className="inline-block px-3.5 py-2 rounded-full bg-[var(--pc-card)]/86 backdrop-blur-sm border border-[var(--pc-edge)] text-xs text-[var(--pc-ink)] italic shadow-sm">
                        Read at your own pace, then tap Next.
                      </p>
                    </div>
                  </div>
                )}

                {/* ════════ SCENE 2: Curiosity ════════ */}
                {currentScene === 2 && (
                  <div className="space-y-5 text-center animate-fadeIn">
                    <div className="space-y-2">
                      <span className="pc-tag shadow-[0_3px_0_var(--pc-saf-edge)]">The Turning Point</span>
                      <h2 className={`pc-display text-3xl sm:text-4xl italic ${accentText} drop-shadow-[0_1px_8px_rgba(255,250,240,0.65)]`}>
                        “But sometimes...”
                      </h2>
                    </div>

                    {/* Receding Verse with Highlighted Cut-Paper Focal Term */}
                    <div className="pc-card pc-stack bg-[var(--pc-card)]/96 backdrop-blur-sm border-2 border-[var(--pc-edge)] rounded-2xl p-6 space-y-4 shadow-[0_6px_0_var(--pc-edge),0_20px_38px_-12px_rgba(24,18,32,0.28)]">
                      <div className="space-y-2.5">
                        <div className="inline-block px-5 py-2.5 rounded-2xl bg-[var(--pc-ind)] text-[#fffaf0] border-2 border-[var(--pc-saf)] shadow-[0_5px_0_var(--pc-ind-edge)] pc-deva font-sanskrit font-bold text-2xl sm:text-3xl animate-pulse">
                          {flagshipWord.surfaceForm}
                        </div>
                        <p className={`text-xs sm:text-sm italic font-serif font-semibold ${accentText}`}>
                          ({flagshipWord.transliteration})
                        </p>
                      </div>

                      <div className="pt-3 border-t-2 border-dashed border-[var(--pc-edge)] opacity-85">
                        <p className="text-xs sm:text-sm italic font-serif text-[var(--pc-ink-soft)]">
                          “{activeVerse.meaning}”
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className={`inline-block px-3.5 py-1.5 rounded-full bg-[var(--pc-card)]/86 backdrop-blur-sm border border-[var(--pc-edge)] text-xs font-semibold italic shadow-sm ${accentText}`}>
                        The translated sentence recedes. A single sacred phrase beckons you to look deeper.
                      </p>
                    </div>
                  </div>
                )}

                {/* ════════ SCENE 3: Word Discovery ════════ */}
                {currentScene === 3 && (
                  <div className="space-y-5 text-center animate-fadeIn">
                    <div className="space-y-2">
                      <span className="pc-tag shadow-[0_3px_0_var(--pc-saf-edge)]">Deconstruction</span>
                      <h2 className="pc-display text-2xl sm:text-3xl text-[var(--pc-ink)] leading-snug drop-shadow-[0_1px_8px_rgba(255,250,240,0.65)]">
                        “The words tell you much more.”
                      </h2>
                    </div>

                    {/* The Word Breaks into Cut-Paper Components */}
                    <div className="pc-card pc-stack bg-[var(--pc-card)]/96 backdrop-blur-sm border-2 border-[var(--pc-edge)] rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_6px_0_var(--pc-edge),0_20px_38px_-12px_rgba(24,18,32,0.28)]">
                      <div className="pc-eyebrow">
                        Sacred Phrase &amp; Compound Structure
                      </div>
                      <div className={`pc-deva font-sanskrit text-2xl sm:text-3xl font-bold ${accentText}`}>
                        {flagshipWord.surfaceForm}
                      </div>

                      <div className="text-[11px] font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 text-[var(--pc-ink-soft)]">
                        <span>↓ Unfolds Into Conscious Components ↓</span>
                      </div>

                      {/* Splitting interactive chips — preserves chip-glow-selected contract */}
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1 py-1 px-0.5">
                        {components.map((comp, idx) => {
                          const isSelected = selectedCompIndex === idx;
                          return (
                            <React.Fragment key={comp.id || idx}>
                              <button
                                type="button"
                                onClick={() => setSelectedCompIndex(idx)}
                                className={`flex flex-col items-center px-3.5 py-2 rounded-2xl border-2 transition-all cursor-pointer ${
                                  isSelected
                                    ? "bg-[var(--pc-saf)] border-[var(--pc-saf-edge)] text-[#2a1305] shadow-[0_4px_0_var(--pc-saf-edge)] chip-glow-selected scale-105 font-bold"
                                    : "bg-[var(--pc-paper)] border-[var(--pc-edge)] text-[var(--pc-ink)] shadow-[0_3px_0_var(--pc-edge)] hover:border-[var(--pc-saf)] hover:-translate-y-0.5"
                                }`}
                              >
                                <span className="pc-deva font-sanskrit text-lg font-bold">
                                  {comp.surfaceForm}
                                </span>
                                <span
                                  className={`text-[10px] italic font-serif ${
                                    isSelected ? "text-[#3a2306] font-semibold" : "text-[var(--pc-ink-soft)]"
                                  }`}
                                >
                                  {comp.transliteration}
                                </span>
                              </button>
                              {idx < components.length - 1 && (
                                <span className={`font-extrabold text-sm ${accentText}`}>+</span>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <p className="inline-block px-3.5 py-1.5 rounded-full bg-[var(--pc-card)]/86 backdrop-blur-sm border border-[var(--pc-edge)] text-xs text-[var(--pc-ink)] shadow-sm">
                        This is not a mere translation lookup. It is an exploration of how sacred wisdom is assembled.
                      </p>
                    </div>
                  </div>
                )}

                {/* ════════ SCENE 4: Deeper Layers ════════ */}
                {currentScene === 4 && (
                  <div className="space-y-4 animate-fadeIn">
                    <div className="text-center space-y-1.5">
                      <span className="pc-tag shadow-[0_3px_0_var(--pc-saf-edge)]">The Infinite Depth</span>
                      <h2 className="pc-display text-2xl sm:text-3xl text-[var(--pc-ink)] drop-shadow-[0_1px_8px_rgba(255,250,240,0.65)]">
                        Deeper Layers of a Single Word
                      </h2>
                    </div>

                    {/* Component selection tabs */}
                    <div className="flex flex-wrap items-center justify-center gap-2 py-0.5">
                      {components.map((c, i) => (
                        <button
                          key={c.id || i}
                          type="button"
                          onClick={() => setSelectedCompIndex(i)}
                          className={`pc-chip pc-deva font-sanskrit text-xs font-bold !py-1.5 !px-3.5 !min-h-0 ${
                            selectedCompIndex === i ? "pc-chip-active" : ""
                          }`}
                        >
                          {c.surfaceForm}
                        </button>
                      ))}
                    </div>

                    {/* Layer Details Cut-Paper Card */}
                    <div className="pc-card bg-[var(--pc-card)]/96 backdrop-blur-sm border-2 border-[var(--pc-edge)] rounded-2xl p-4 sm:p-5 space-y-3.5 text-xs sm:text-sm shadow-[0_6px_0_var(--pc-edge),0_20px_38px_-12px_rgba(24,18,32,0.28)]">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-dashed border-[var(--pc-edge)] pb-2.5">
                        <div>
                          <span className="pc-deva font-sanskrit text-2xl font-bold text-[var(--pc-ink)]">
                            {activeComponent?.surfaceForm}
                          </span>
                          <span className={`font-serif italic ml-2 font-semibold ${accentText}`}>
                            ({activeComponent?.transliteration})
                          </span>
                        </div>
                        <span className="pc-tag">
                          {activeComponent?.type || "Sanskrit Padam"}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <span className="pc-eyebrow block">
                          Meaning in Context
                        </span>
                        <p className="text-[var(--pc-ink)] font-semibold leading-relaxed">
                          {activeComponent?.meaning}{" "}
                          {activeComponent?.contextMeaning && (
                            <span className="font-normal text-[var(--pc-ink-soft)]">
                              — {activeComponent.contextMeaning}
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        <div className="bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)] p-3 rounded-xl">
                          <span className={`text-[10px] uppercase tracking-wider font-extrabold block ${accentText}`}>
                            Root / धातु
                          </span>
                          <span className="pc-deva font-sanskrit text-sm font-bold text-[var(--pc-ink)] block mt-0.5">
                            {activeComponent?.root
                              ? `${activeComponent.root.form} (${activeComponent.root.transliteration || ""})`
                              : "Avyaya / Invariable (अव्यय)"}
                          </span>
                          {activeComponent?.root && (
                            <p className="text-[11px] text-[var(--pc-ink-soft)] mt-0.5">
                              {activeComponent.root.gana ? `${activeComponent.root.gana} · ` : ""}
                              {activeComponent.root.meaning}
                            </p>
                          )}
                        </div>

                        <div className="bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)] p-3 rounded-xl">
                          <span className={`text-[10px] uppercase tracking-wider font-extrabold block ${accentText}`}>
                            Grammar / विभक्ति / लकार
                          </span>
                          <span className="text-[var(--pc-ink)] text-xs font-bold block mt-0.5">
                            {activeComponent?.grammar?.case ||
                              activeComponent?.grammar?.tense ||
                              activeComponent?.grammar?.grammaticalForm ||
                              "Classical Paninian Form"}
                          </span>
                          <span className="text-[11px] text-[var(--pc-ink-soft)] block mt-0.5">
                            {activeComponent?.grammar?.number ||
                              activeComponent?.grammar?.notes ||
                              "Panini Ashtadhyayi"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-center">
                      <p className="inline-block px-3.5 py-1.5 rounded-full bg-[var(--pc-card)]/86 backdrop-blur-sm border border-[var(--pc-edge)] text-[11px] text-[var(--pc-ink)] italic shadow-sm">
                        Translation → Word → Components → Root → Context → Deeper Understanding
                      </p>
                    </div>
                  </div>
                )}

                {/* ════════ SCENE 5: Final Brand Message ════════ */}
                {currentScene === 5 && (
                  <div className="space-y-6 text-center animate-fadeIn py-2">
                    <div className="space-y-2">
                      <span className="pc-tag shadow-[0_3px_0_var(--pc-saf-edge)]">SutraSparsh Principle</span>
                      <h1 className="pc-display text-4xl sm:text-5xl font-extrabold text-[var(--pc-ink)] tracking-tight drop-shadow-[0_1px_10px_rgba(255,250,240,0.75)]">
                        “Look closer.”
                      </h1>
                      <p className={`font-serif text-lg sm:text-xl italic font-bold ${accentText} drop-shadow-[0_1px_6px_rgba(255,250,240,0.75)]`}>
                        One word. Many layers.
                      </p>
                    </div>

                    <div className="pc-card pc-stack max-w-md mx-auto bg-[var(--pc-card)]/96 backdrop-blur-sm border-2 border-[var(--pc-edge)] rounded-2xl p-5 text-xs sm:text-sm text-[var(--pc-ink)] leading-relaxed shadow-[0_6px_0_var(--pc-edge),0_20px_38px_-12px_rgba(24,18,32,0.28)]">
                      Because sometimes the deepest meaning is not hidden in the sentence.
                      <strong className={`block mt-1.5 text-sm sm:text-base ${accentText}`}>
                        It is hidden inside the words.
                      </strong>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenWordExplorer(flagshipWord);
                        }}
                        className="pc-btn w-full sm:w-auto px-6 py-3 text-sm"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>Enter Word Explorer</span>
                      </button>

                      <button
                        type="button"
                        onClick={onClose}
                        className="pc-btn pc-btn-secondary w-full sm:w-auto px-5 py-3 text-xs border-2 border-[var(--pc-edge)] bg-[var(--pc-card)]/95"
                      >
                        Return to Scripture
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* ── Bottom Step Navigation Controls (Frosted Paper-Cut Floating Dock) ── */}
              <div className="flex items-center justify-between px-3.5 py-2.5 mt-5 rounded-2xl bg-[var(--pc-card)]/88 backdrop-blur-md border-2 border-[var(--pc-edge)] shadow-[0_4px_0_var(--pc-edge)] text-xs">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={currentScene === 1}
                  className={`pc-btn pc-btn-secondary !min-h-[44px] !py-2 !px-4 !text-xs border-2 border-[var(--pc-edge)] ${
                    currentScene === 1 ? "opacity-40 cursor-not-allowed pointer-events-none" : ""
                  }`}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <span className="text-[var(--pc-ink)] font-mono font-bold text-xs bg-[var(--pc-paper)] px-3 py-1.5 rounded-full border border-[var(--pc-edge)] tabular-nums">
                  {currentScene} / 5
                </span>

                {currentScene < 5 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="pc-btn !min-h-[44px] !py-2 !px-4 !text-xs"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenWordExplorer(flagshipWord);
                    }}
                    className="pc-btn pc-btn-indigo !min-h-[44px] !py-2 !px-4 !text-xs"
                  >
                    <span>Explore</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
