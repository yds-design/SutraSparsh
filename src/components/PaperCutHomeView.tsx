import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Volume2,
  Square,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Check,
  Plus,
  Music,
  ChevronDown,
  ChevronUp,
  X,
  Heart,
  Share2,
  Play,
  Pause,
  ArrowRight,
  BookOpen,
  Loader2,
  RotateCcw,
} from "lucide-react";
import type { AppTheme, ContentItem } from "../types";
import type { DetailedVerse } from "../data/scriptureCorpus";
import {
  PaperCutLandscape,
  PaperCutDiyaIcon,
} from "./PaperCutLandscape";
import { AudioWaveformCanvas } from "./AudioWaveformCanvas";
import { RadialFrequencyRing } from "./RadialFrequencyRing";
import { ShareModal } from "./ShareModal";
import { ModalPortal } from "./ModalPortal";
import { useDailyWisdom } from "../services/daily-wisdom.service";
import { recitationEngine, type RecitationState } from "../utils/recitationEngine";
import { soundEngine } from "../utils/audio";
import { naamJapService } from "../services/naam-jap.service";
import { useSacredMood } from "../services/mood.service";
import { WordExplorerService } from "../features/wordExplorer/services/wordExplorer.service";
import { matchesSanskritQuery } from "../utils/sanskritSearch";

interface PaperCutHomeViewProps {
  theme: AppTheme;
  onNavigateTab: (tab: string) => void;
  onSearchSubmit: (query: string) => void;
  onOpenLookCloser: (verseOverride?: DetailedVerse) => void;
  onReplayWelcomePopup: () => void;
  showDeepSanctuary: boolean;
  onToggleDeepSanctuary: () => void;
  verses?: ContentItem[];
  bookmarks?: string[];
  onToggleBookmark?: (id: string, title?: string) => void;
  onOpenVerseModal?: (verse: ContentItem) => void;
  onOpenWordExplorer?: (word: string) => void;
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
const FONT_STORAGE_KEY = "sutrasparsh_shloka_font_lg_v1";
const LANG_STORAGE_KEY = "sutrasparsh_meaning_lang_v1";
const PAUSE_DONE_PREFIX = "sutrasparsh_pause_done_";
const SEARCH_SUGGESTIONS = ["karma", "gita", "peace", "ekadashi", "pooja"];

const VEDIC_VAAR_NAMES = [
  "RAVIVAAR",
  "SOMAVAAR",
  "MANGALVAAR",
  "BUDHVAAR",
  "GURUVAAR",
  "SHUKRAVAAR",
  "SHANIVAAR",
];

function getTodayVaarDateLabel(): string {
  const now = new Date();
  const vaar = VEDIC_VAAR_NAMES[now.getDay()] || "SHUBH DIN";
  const formatted = now
    .toLocaleDateString("en-IN", { day: "numeric", month: "short" })
    .toUpperCase();
  return `${vaar} · ${formatted}`;
}

const QUICK_SHORTCUT_RESULTS = [
  {
    kind: "Purohit" as const,
    title: "Pt. Ananta Sharma",
    subtitle: "Yajurveda · Griha Pravesh · Verified Purohit",
    targetTab: "services",
    queryKey: "purohit pooja pandit ananta griha pravesh",
  },
  {
    kind: "Festival" as const,
    title: "Ekadashi & Pradosh Vrat",
    subtitle: "Fasting & Naam Jap observances · Sacred calendar",
    targetTab: "explore",
    queryKey: "ekadashi pradosh festival fasting vrat",
  },
  {
    kind: "Practice" as const,
    title: "108 Naam Jap Mala",
    subtitle: "Guided digital rudraksha mala · Breath & bell",
    targetTab: "jap",
    queryKey: "jap mala mantra chant 108 om ram",
  },
];

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatPauseTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export const PaperCutHomeView: React.FC<PaperCutHomeViewProps> = ({
  theme,
  onNavigateTab,
  onSearchSubmit,
  onOpenLookCloser,
  onReplayWelcomePopup,
  showDeepSanctuary,
  onToggleDeepSanctuary,
  verses = [],
  bookmarks = [],
  onToggleBookmark,
  onOpenVerseModal,
  onOpenWordExplorer,
}) => {
  const isLight = theme === "light";
  const { dailyWisdom, dateOffset, setOffset } = useDailyWisdom();

  // Global Sacred Mood (controlled from Top Bar across the entire app)
  const { mood: activeMood } = useSacredMood();
  const [parallaxX, setParallaxX] = useState(0);

  // Floating Search Overlay Drawer (Ctrl/Cmd+K & Esc)
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  // Shloka Card Controls: A/A+ font size, Bhavartha/Word tabs, EN/HI switch, persistent Done banner
  const [isLargeText, setIsLargeText] = useState<boolean>(() => {
    try {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        if (params.get("large") === "1") return true;
      }
      return localStorage.getItem(FONT_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [activeCardTab, setActiveCardTab] = useState<"meaning" | "word">("meaning");
  const [meaningLang, setMeaningLang] = useState<"en" | "hi">(() => {
    try {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const langParam = params.get("lang");
        if (langParam === "hi" || langParam === "en") return langParam;
      }
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === "hi" ? "hi" : "en";
    } catch {
      return "en";
    }
  });
  const [selectedWordSurface, setSelectedWordSurface] = useState<string>("");
  const [isMobileWordSheetOpen, setIsMobileWordSheetOpen] = useState<boolean>(false);
  const [isWordPronouncing, setIsWordPronouncing] = useState<boolean>(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
  const [doneToday, setDoneToday] = useState<boolean>(() => {
    try {
      return localStorage.getItem(`${PAUSE_DONE_PREFIX}${getTodayKey()}`) === "1";
    } catch {
      return false;
    }
  });

  // 5-Minute Pause Timer (supports +5m extend)
  const [pauseRunning, setPauseRunning] = useState(false);
  const [pauseSecondsLeft, setPauseSecondsLeft] = useState(300);
  const [pauseTargetSeconds, setPauseTargetSeconds] = useState(300);

  // Toast state (replaces alert/confirm)
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    return {};
  });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 2800);
  };

  useEffect(() => {
    const unsubRec = recitationEngine.subscribe((s) => setRecitationState(s));
    const unsubJap = naamJapService.subscribe((snap) => {
      setJapTarget(snap.activeSession.roundTarget || 108);
    });
    return () => {
      unsubRec();
      unsubJap();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Keyboard shortcuts for Search Overlay Drawer (Ctrl/Cmd+K & Escape) + Click Outside
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => {
          const next = !prev;
          if (next) setTimeout(() => searchInputRef.current?.focus(), 40);
          return next;
        });
      } else if (e.key === "Escape" && isSearchOpen) {
        setIsSearchOpen(false);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (
        isSearchOpen &&
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsSearchOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isSearchOpen]);

  // 5-Minute Pause Countdown Timer
  useEffect(() => {
    if (!pauseRunning) return;
    const interval = setInterval(() => {
      setPauseSecondsLeft((prev) => {
        if (prev <= 1) {
          setPauseRunning(false);
          soundEngine.playTempleBell(528);
          setDoneToday(true);
          try {
            localStorage.setItem(`${PAUSE_DONE_PREFIX}${getTodayKey()}`, "1");
          } catch {}
          showToast("Pause complete. Diya lit.");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [pauseRunning]);

  // Tokenize active Daily Shloka for interactive tappable words
  const verseTokens = useMemo(
    () => WordExplorerService.tokenizeVerse(dailyWisdom.sanskrit || ""),
    [dailyWisdom.sanskrit]
  );

  // Stop recitation cleanly & pick a sensible default word whenever dailyWisdom changes
  useEffect(() => {
    if (recitationEngine.getState().verseId && recitationEngine.getState().verseId !== dailyWisdom.id) {
      recitationEngine.stop();
    }
    const firstWord = verseTokens.find((t) => t.isWord && t.cleaned.length > 1);
    setSelectedWordSurface(firstWord?.cleaned || "");
    setIsMobileWordSheetOpen(false);
  }, [dailyWisdom.id, verseTokens]);

  const activeWordDetails = useMemo(() => {
    if (!selectedWordSurface) return null;
    return WordExplorerService.getWordBySurfaceSync(selectedWordSurface, dailyWisdom);
  }, [selectedWordSurface, dailyWisdom]);

  // Live results inside the floating Search Overlay Drawer
  const drawerResults = useMemo(() => {
    const q = quickQuery.trim();
    if (!q) return [];

    const qLower = q.toLowerCase();
    const results: Array<{
      id: string;
      badge: string;
      title: string;
      subtitle: string;
      onSelect: () => void;
    }> = [];

    // 1. Matching scriptures/verses
    for (const v of verses) {
      if (results.length >= 3) break;
      if (
        matchesSanskritQuery(v.title || "", q) ||
        matchesSanskritQuery(v.body || "", q) ||
        (v.meaning && matchesSanskritQuery(v.meaning, q)) ||
        (v.transliteration && matchesSanskritQuery(v.transliteration, q))
      ) {
        results.push({
          id: `v-${v.id}`,
          badge: "Verse",
          title: v.title,
          subtitle: v.meaning ? v.meaning.slice(0, 74) + (v.meaning.length > 74 ? "…" : "") : v.subtitle || "Sacred Shloka",
          onSelect: () => {
            setIsSearchOpen(false);
            if (onOpenVerseModal) {
              onOpenVerseModal(v);
            } else {
              onSearchSubmit(q);
            }
          },
        });
      }
    }

    // 2. Matching curated Sanskrit words
    const curatedWords = WordExplorerService.getAllCuratedWords();
    for (const w of curatedWords) {
      if (results.length >= 5) break;
      if (
        w.surfaceForm.toLowerCase().includes(qLower) ||
        w.transliteration.toLowerCase().includes(qLower) ||
        w.generalMeaning.toLowerCase().includes(qLower)
      ) {
        results.push({
          id: `w-${w.id}`,
          badge: "Word",
          title: `${w.surfaceForm} · ${w.transliteration}`,
          subtitle: w.generalMeaning.slice(0, 72) + (w.generalMeaning.length > 72 ? "…" : ""),
          onSelect: () => {
            setIsSearchOpen(false);
            if (onOpenWordExplorer) {
              onOpenWordExplorer(w.surfaceForm);
            } else {
              onSearchSubmit(w.transliteration);
            }
          },
        });
      }
    }

    // 3. Matching Purohit / Festival / Practice shortcuts
    for (const sc of QUICK_SHORTCUT_RESULTS) {
      if (results.length >= 5) break;
      if (
        sc.queryKey.includes(qLower) ||
        sc.title.toLowerCase().includes(qLower) ||
        sc.subtitle.toLowerCase().includes(qLower)
      ) {
        results.push({
          id: `sc-${sc.title}`,
          badge: sc.kind,
          title: sc.title,
          subtitle: sc.subtitle,
          onSelect: () => {
            setIsSearchOpen(false);
            onNavigateTab(sc.targetTab);
          },
        });
      }
    }

    return results.slice(0, 5);
  }, [quickQuery, verses, onOpenVerseModal, onOpenWordExplorer, onNavigateTab, onSearchSubmit]);

  const handleToggleFont = (large: boolean) => {
    setIsLargeText(large);
    try {
      localStorage.setItem(FONT_STORAGE_KEY, large ? "1" : "0");
      document.documentElement.setAttribute("data-text-scale", large ? "large" : "normal");
    } catch {}
  };

  const handleSelectMeaningLang = (lang: "en" | "hi") => {
    setMeaningLang(lang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {}
  };

  const handleToggleSearch = () => {
    setIsSearchOpen((prev) => {
      const next = !prev;
      if (next) setTimeout(() => searchInputRef.current?.focus(), 40);
      return next;
    });
  };

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    if (!trimmed) return;
    setIsSearchOpen(false);
    onSearchSubmit(trimmed);
  };

  const handleTogglePause = () => {
    if (pauseRunning) {
      setPauseRunning(false);
      showToast(`Pause held at ${formatPauseTime(pauseSecondsLeft)}.`);
    } else {
      if (pauseSecondsLeft === 0) {
        setPauseSecondsLeft(300);
        setPauseTargetSeconds(300);
      }
      setPauseRunning(true);
      showToast("5-minute pause started. Read slowly, breathe.");
    }
  };

  const handleExtendPause = () => {
    setPauseSecondsLeft((prev) => prev + 300);
    setPauseTargetSeconds((prev) => prev + 300);
    setPauseRunning(true);
    soundEngine.playTempleBell(528);
    showToast("Extended pause by +5 minutes.");
  };

  const handleResetPause = () => {
    setPauseRunning(false);
    setPauseSecondsLeft(300);
    setPauseTargetSeconds(300);
  };

  const handleCompleteToday = () => {
    setDoneToday(true);
    try {
      localStorage.setItem(`${PAUSE_DONE_PREFIX}${getTodayKey()}`, "1");
    } catch {}
    soundEngine.playTempleBell(528);
    showToast("Marked as read. Diya lit.");
  };

  const handleShareShloka = () => {
    setIsShareModalOpen(true);
  };

  // Match bookmark ID cleanly (dailyWisdom.id may use underscore like bg_2_47 while corpus uses gita-2-47)
  const matchingCorpusVerse = useMemo(() => {
    return verses.find(
      (v) =>
        v.id === dailyWisdom.id ||
        v.title.toLowerCase() === dailyWisdom.title.toLowerCase()
    );
  }, [verses, dailyWisdom.id, dailyWisdom.title]);

  const bookmarkTargetId = matchingCorpusVerse?.id || dailyWisdom.id;
  const isDailyBookmarked =
    bookmarks.includes(bookmarkTargetId) || bookmarks.includes(dailyWisdom.id);

  const handleToggleDailyBookmark = () => {
    if (onToggleBookmark) {
      onToggleBookmark(bookmarkTargetId, dailyWisdom.title);
      showToast(isDailyBookmarked ? "Removed from bookmarks." : "Saved to your bookmarks.");
    }
  };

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
  const isCurrentVerseLoading =
    recitationState.isLoading && recitationState.verseId === dailyWisdom.id;
  const isCurrentVersePaused =
    !recitationState.isPlaying &&
    !recitationState.isLoading &&
    recitationState.verseId === dailyWisdom.id &&
    recitationState.mode !== "idle";

  const handleToggleListen = () => {
    if (isCurrentVerseLoading) {
      recitationEngine.stop();
      return;
    }
    if (isCurrentVersePlaying) {
      recitationEngine.pause();
    } else if (isCurrentVersePaused) {
      recitationEngine.resume(dailyWisdom.sanskrit, 0.88);
    } else {
      soundEngine.playTempleBell(432);
      recitationEngine.play(dailyWisdom.id, dailyWisdom.sanskrit, 0.88);
    }
  };

  const handleWordClick = (cleanedWord: string) => {
    setSelectedWordSurface(cleanedWord);
    setActiveCardTab("word");
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setIsMobileWordSheetOpen(true);
    }
  };

  const handlePronounceSelectedWord = async () => {
    const wordToSpeak = activeWordDetails?.surfaceForm || selectedWordSurface;
    if (!wordToSpeak || isWordPronouncing) return;
    setIsWordPronouncing(true);
    try {
      await recitationEngine.speakWord(wordToSpeak, 0.82);
    } finally {
      setIsWordPronouncing(false);
    }
  };

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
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
      onOpenLookCloser(dailyWisdom);
    } else {
      const active = soundEngine.toggleTanpuraDrone();
      setIsTanpuraOn(active);
    }
  };

  const activePalette = activeMood.palette;
  const useLightGreetingText = !isLight || activeMood.darkGreeting;
  const pauseProgressPct = Math.min(
    100,
    Math.max(0, ((pauseTargetSeconds - pauseSecondsLeft) / Math.max(1, pauseTargetSeconds)) * 100)
  );
  const todayVaarDateLabel = useMemo(() => getTodayVaarDateLabel(), []);

  return (
    <section
      className="space-y-8 animate-fadeIn"
      aria-label="SutraSparsh Paper-Cut Sanctuary Home"
    >
      {/* 1 & 2. UNIFIED LAYERED STAGE: Paper-Cut Hero (background, ~70% opacity, fade mask) + Foreground Shloka Card */}
      <div
        id="hero-stage"
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={() => setParallaxX(0)}
        className="relative isolate -mx-4 sm:-mx-6 lg:-mx-8 -mt-6 sm:-mt-8 px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-2"
      >
        {/* Background Paper-Cut Landscape Layer — sits behind greeting & shloka card */}
        <div
          className="pc-hero-stage-bg absolute inset-x-0 top-0 h-[320px] sm:h-[375px] -z-10 opacity-75 overflow-hidden pointer-events-none select-none"
          aria-hidden="true"
        >
          <PaperCutLandscape
            palette={activePalette}
            edgeColor="transparent"
            showBoat={true}
            parallaxX={parallaxX}
          />
        </div>

        <div className="max-w-5xl mx-auto">
          {/* Greeting Row + Compact Overlay Search Button & What's New Pill */}
          <div
            ref={searchContainerRef}
            className="relative flex items-start justify-between gap-3 px-1 sm:px-0"
          >
            <div className="min-w-0">
              <p
                className={`text-[11px] font-extrabold uppercase tracking-[0.16em] ${
                  useLightGreetingText
                    ? "text-[#fffaf0] drop-shadow-[0_1px_2px_rgba(18,12,28,0.65)]"
                    : "text-[#942a16] drop-shadow-[0_1px_0_rgba(255,250,240,0.8)]"
                }`}
              >
                {activeMood.greetingLabel} · {todayVaarDateLabel}
              </p>
              <h1
                className={`pc-display text-[24px] sm:text-[36px] lg:text-[40px] leading-[1.08] mt-0.5 ${
                  useLightGreetingText
                    ? "text-[#fffaf0] drop-shadow-[0_2px_6px_rgba(18,12,28,0.55)]"
                    : "text-[#2a1f3d] drop-shadow-[0_1px_0_rgba(255,250,240,0.75)]"
                }`}
              >
                Begin with one quiet verse
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0 pt-0.5">
              <button
                type="button"
                onClick={onReplayWelcomePopup}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--pc-card)]/95 hover:bg-[var(--pc-card)] text-[var(--pc-ink)] text-xs font-bold border border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)] transition-all cursor-pointer active:translate-y-0.5"
                title="Preview the paper-cut welcome tour"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#d9472b]" />
                <span>What&apos;s new</span>
              </button>

              <button
                type="button"
                id="hero-search-toggle-btn"
                onClick={handleToggleSearch}
                aria-label="Search verses, words, Purohits"
                aria-expanded={isSearchOpen}
                title="Search (Ctrl+K)"
                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all cursor-pointer active:translate-y-0.5 ${
                  isSearchOpen
                    ? "bg-[var(--pc-saf)] text-[#2a1305] border-[var(--pc-saf-edge)] shadow-[0_3px_0_var(--pc-saf-edge)]"
                    : "bg-[var(--pc-card)]/95 hover:bg-[var(--pc-card)] text-[var(--pc-ink)] border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)]"
                }`}
              >
                {isSearchOpen ? (
                  <X className="w-4 h-4" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Overlay Search Drawer — floats cleanly over content without pushing the shloka card */}
            {isSearchOpen && (
              <div
                id="hero-search-drawer"
                role="dialog"
                aria-label="Quick Sanskrit search"
                className="absolute right-0 top-12 sm:top-14 z-40 w-full sm:w-[min(92vw,520px)] animate-fadeIn"
              >
                <div className="pc-card border-2 border-[var(--pc-saf)]/70 p-2.5 shadow-[0_6px_0_var(--pc-edge),0_22px_48px_-12px_rgba(22,34,56,0.42)]">
                  <form
                    onSubmit={handleQuickSearchSubmit}
                    className="flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-2xl bg-[var(--pc-paper)] border border-[var(--pc-edge)]"
                  >
                    <Search
                      className="w-4 h-4 opacity-70 shrink-0 text-[var(--pc-ink)]"
                      aria-hidden="true"
                    />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={quickQuery}
                      onChange={(e) => setQuickQuery(e.target.value)}
                      autoComplete="off"
                      aria-label="Search shlokas, words, Purohits"
                      placeholder="Search shlokas, words, Purohits…"
                      className="w-full bg-transparent text-sm text-[var(--pc-ink)] placeholder:text-[var(--pc-ink-soft)] focus:outline-none py-1.5 min-w-0"
                    />
                    {quickQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickQuery("");
                          searchInputRef.current?.focus();
                        }}
                        aria-label="Clear search text"
                        className="w-6 h-6 rounded-full bg-[var(--pc-p2)] hover:brightness-95 flex items-center justify-center cursor-pointer border-0 shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <span className="hidden sm:inline-block text-[10px] font-bold text-[var(--pc-ink-soft)] border border-[var(--pc-edge)] rounded px-1.5 py-0.5 shrink-0">
                      Esc
                    </span>
                    <button
                      type="submit"
                      className="pc-btn !min-h-[32px] !py-1 !px-3 !text-xs shrink-0"
                    >
                      Go
                    </button>
                  </form>

                  {/* Live Results or Suggestion Chips */}
                  <div className="px-1.5 pt-2 pb-1">
                    {!quickQuery.trim() ? (
                      <div className="space-y-1.5">
                        <div className="px-1 text-[11px] font-bold text-[var(--pc-ink-soft)]">
                          Try:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {SEARCH_SUGGESTIONS.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => {
                                setQuickQuery(chip);
                                searchInputRef.current?.focus();
                              }}
                              className="pc-chip !min-h-[30px] !py-1 !px-3 !text-xs border border-[var(--pc-edge)]"
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : drawerResults.length > 0 ? (
                      <div className="space-y-1">
                        {drawerResults.map((res) => (
                          <button
                            key={res.id}
                            type="button"
                            onClick={res.onSelect}
                            className="w-full text-left flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[var(--pc-paper)] transition-colors cursor-pointer bg-transparent border-0"
                          >
                            <span className="pc-tag shrink-0 !text-[10px]">
                              {res.badge}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="pc-deva font-bold text-sm text-[var(--pc-ink)] truncate">
                                {res.title}
                              </div>
                              <div className="text-[11px] text-[var(--pc-ink-soft)] truncate">
                                {res.subtitle}
                              </div>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                          </button>
                        ))}
                        <div className="pt-1.5 mt-1 border-t border-dashed border-[var(--pc-edge)] flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setIsSearchOpen(false);
                              onSearchSubmit(quickQuery.trim());
                            }}
                            className="text-xs font-bold text-[#d9472b] hover:underline inline-flex items-center gap-1 cursor-pointer bg-transparent border-0 px-2 py-0.5"
                          >
                            <span>View all matches in Search</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="px-2 py-2.5 flex items-center justify-between gap-2 text-xs text-[var(--pc-ink-soft)]">
                        <span>
                          No instant match for &ldquo;{quickQuery.trim()}&rdquo;.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setIsSearchOpen(false);
                            onSearchSubmit(quickQuery.trim());
                          }}
                          className="font-bold text-[#d9472b] hover:underline cursor-pointer bg-transparent border-0 shrink-0"
                        >
                          Search full corpus →
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 3. FOREGROUND SHLOKA CARD (Overlaps Hero Artwork, Gentle Float-In & Hover Shadow Lift) */}
          <div className="pc-shloka-float-wrap relative z-20 mt-4 sm:mt-5">
            <div
              id="hero-shloka-card"
              className="pc-card pc-stack pc-shloka-card border-2 border-[var(--pc-edge)]"
              style={{ "--r": "-0.35deg" } as React.CSSProperties}
            >
              {/* Top 5-Minute Pause Progress Line (clipped strictly to top rounded edge) */}
              <div className="absolute inset-x-0 top-0 h-1.5 rounded-t-[20px] overflow-hidden pointer-events-none z-10">
                <div
                  id="shloka-pause-progress"
                  className="h-1 bg-[var(--pc-saf)] transition-all duration-1000"
                  style={{ width: `${pauseProgressPct}%` }}
                />
              </div>

              <div className="p-4 sm:p-6 lg:p-7">
                {/* Card Header: Reference + A/A+ Text Size Toggle + ‹ Today › Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b-2 border-dashed border-[var(--pc-edge)]">
                  <div
                    key={`shloka-eyebrow-${dailyWisdom.id}-${dateOffset}`}
                    className="pc-eyebrow animate-sacred-stagger"
                    style={{ "--stagger-index": 0 } as React.CSSProperties}
                  >
                    {dailyWisdom.title} · {dailyWisdom.chapterName || dailyWisdom.source || "Karma Yoga"}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* A / A+ Text Size Toggle (>= 44px senior-accessible touch targets) */}
                    <div
                      className="flex items-center bg-[var(--pc-paper)] rounded-full p-0.5 border border-[var(--pc-edge)]"
                      role="group"
                      aria-label="Text size"
                    >
                      <button
                        type="button"
                        id="shloka-font-normal"
                        onClick={() => handleToggleFont(false)}
                        aria-pressed={!isLargeText}
                        aria-label="Normal text size"
                        className={`min-w-[40px] min-h-[40px] px-3 rounded-full text-sm font-bold transition cursor-pointer border-0 ${
                          !isLargeText
                            ? "bg-[var(--pc-saf)] text-[#2a1305]"
                            : "bg-transparent text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)]"
                        }`}
                      >
                        A
                      </button>
                      <button
                        type="button"
                        id="shloka-font-large"
                        onClick={() => handleToggleFont(true)}
                        aria-pressed={isLargeText}
                        aria-label="Large text size"
                        className={`min-w-[44px] min-h-[40px] px-3 rounded-full text-base font-extrabold transition cursor-pointer border-0 ${
                          isLargeText
                            ? "bg-[var(--pc-saf)] text-[#2a1305]"
                            : "bg-transparent text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)]"
                        }`}
                      >
                        A+
                      </button>
                    </div>

                    {/* ‹ Today › Verse Switcher (>= 40px touch targets) */}
                    <div className="flex items-center gap-0.5 bg-[var(--pc-paper)] px-1 py-0.5 rounded-full border border-[var(--pc-edge)]">
                      <button
                        type="button"
                        onClick={() => setOffset(dateOffset - 1)}
                        aria-label="Previous day verse"
                        className="w-10 h-10 rounded-full hover:bg-[var(--pc-p2)] flex items-center justify-center cursor-pointer transition-all bg-transparent border-0 text-[var(--pc-ink)]"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setOffset(0)}
                        className="px-2.5 h-10 rounded-full text-xs sm:text-sm font-bold cursor-pointer hover:bg-[var(--pc-p2)] bg-transparent border-0 text-[var(--pc-ink)] min-w-[58px]"
                      >
                        {dateOffset === 0
                          ? "Today"
                          : dateOffset === -1
                          ? "Yesterday"
                          : dateOffset === 1
                          ? "Tomorrow"
                          : dateOffset > 0
                          ? `+${dateOffset}d`
                          : `${dateOffset}d`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setOffset(dateOffset + 1)}
                        aria-label="Next day verse"
                        className="w-10 h-10 rounded-full hover:bg-[var(--pc-p2)] flex items-center justify-center cursor-pointer transition-all bg-transparent border-0 text-[var(--pc-ink)]"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Card Body: Spacious Centered Devanagari Verse (Left) + Balanced Bhavartha / Word Meaning Panel (Right) */}
                <div
                  key={`shloka-body-${dailyWisdom.id}-${dateOffset}`}
                  className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 lg:gap-6 items-stretch"
                >
                  {/* Left: Interactive Sanskrit Shloka & Transliteration in Balanced Paper Inset */}
                  <div className="md:col-span-7 lg:col-span-6 flex flex-col justify-between rounded-2xl bg-[var(--pc-paper)]/72 border border-dashed border-[var(--pc-edge)] px-4 sm:px-6 lg:px-7 py-4 sm:py-5">
                    <div className="my-auto space-y-3 text-center">
                      <div
                        className={`pc-deva pc-shloka-deva font-bold leading-[1.92] whitespace-pre-line animate-sacred-stagger ${
                          isLargeText
                            ? "text-[29px] sm:text-[34px] lg:text-[38px]"
                            : "text-[23px] sm:text-[27px] lg:text-[31px]"
                        }`}
                        style={{ "--stagger-index": 1 } as React.CSSProperties}
                      >
                        {verseTokens.map((tok) => {
                          if (!tok.isWord) {
                            return <span key={tok.id}>{tok.raw}</span>;
                          }
                          const isSelectedWord =
                            selectedWordSurface === tok.cleaned && activeCardTab === "word";
                          return (
                            <button
                              key={tok.id}
                              type="button"
                              onClick={() => handleWordClick(tok.cleaned)}
                              className={`pc-sanskrit-word inline font-inherit text-inherit bg-transparent border-x-0 border-t-0 ${
                                isSelectedWord ? "pc-sanskrit-word-active" : ""
                              }`}
                              title={`Tap to inspect "${tok.cleaned}"`}
                            >
                              {tok.raw}
                            </button>
                          );
                        })}
                      </div>

                      {dailyWisdom.transliteration && (
                        <p
                          className={`pt-3 border-t border-dashed border-[var(--pc-edge)]/85 italic opacity-85 leading-[1.72] tracking-wide whitespace-pre-line animate-sacred-stagger ${
                            isLargeText
                              ? "text-[16px] sm:text-[17.5px]"
                              : "text-[13.5px] sm:text-[14.5px]"
                          }`}
                          style={{ "--stagger-index": 2 } as React.CSSProperties}
                        >
                          {dailyWisdom.transliteration}
                        </p>
                      )}
                    </div>

                    {/* Live Theme-Matched Audio Waveform Canvas when reciting */}
                    {isCurrentVersePlaying && (
                      <div
                        className="pt-3 animate-sacred-stagger"
                        style={{ "--stagger-index": 2 } as React.CSSProperties}
                      >
                        <div className="rounded-2xl bg-[var(--pc-p2)] px-4 py-2 border border-[var(--pc-edge)]">
                          <AudioWaveformCanvas
                            isPlaying={isCurrentVersePlaying}
                            theme={theme}
                            height={36}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right: Tabbed Panel (Bhavartha | Word meaning) */}
                  <div
                    className="md:col-span-5 lg:col-span-6 flex flex-col bg-[var(--pc-paper)] rounded-2xl border-2 border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)] animate-sacred-stagger"
                    style={{ "--stagger-index": 3 } as React.CSSProperties}
                  >
                    <div
                      className="flex items-center gap-1 p-1.5 border-b border-dashed border-[var(--pc-edge)]"
                      role="tablist"
                    >
                      <button
                        type="button"
                        role="tab"
                        id="shloka-tab-meaning"
                        aria-selected={activeCardTab === "meaning"}
                        onClick={() => setActiveCardTab("meaning")}
                        className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0 ${
                          activeCardTab === "meaning"
                            ? "bg-[var(--pc-saf)] text-[#2a1305] shadow-[0_2px_0_var(--pc-saf-edge)]"
                            : "bg-transparent text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)]"
                        }`}
                      >
                        Bhavartha
                      </button>
                      <button
                        type="button"
                        role="tab"
                        id="shloka-tab-word"
                        aria-selected={activeCardTab === "word"}
                        onClick={() => setActiveCardTab("word")}
                        className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0 ${
                          activeCardTab === "word"
                            ? "bg-[var(--pc-saf)] text-[#2a1305] shadow-[0_2px_0_var(--pc-saf-edge)]"
                            : "bg-transparent text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)]"
                        }`}
                      >
                        Word meaning
                      </button>
                    </div>

                    {activeCardTab === "meaning" ? (
                      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--pc-ink-soft)]">
                              Tap any Sanskrit word
                            </span>
                            <div className="flex gap-1 text-xs">
                              <button
                                type="button"
                                onClick={() => handleSelectMeaningLang("en")}
                                aria-pressed={meaningLang === "en"}
                                className={`min-h-[38px] px-3.5 rounded-full font-bold cursor-pointer border-0 transition-colors ${
                                  meaningLang === "en"
                                    ? "bg-[var(--pc-teal)] text-white"
                                    : "bg-[var(--pc-card)] text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)]"
                                }`}
                              >
                                EN
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSelectMeaningLang("hi")}
                                aria-pressed={meaningLang === "hi"}
                                className={`min-h-[38px] px-3.5 rounded-full font-bold cursor-pointer border-0 transition-colors ${
                                  meaningLang === "hi"
                                    ? "bg-[var(--pc-teal)] text-white"
                                    : "bg-[var(--pc-card)] text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)]"
                                }`}
                              >
                                हिन्दी
                              </button>
                            </div>
                          </div>

                          <p
                            className={`text-[var(--pc-ink)] leading-[1.78] ${
                              isLargeText ? "text-[17.5px] sm:text-[18.5px]" : "text-[14.5px] sm:text-[15.5px]"
                            }`}
                          >
                            {meaningLang === "hi" && dailyWisdom.hindiMeaning
                              ? dailyWisdom.hindiMeaning
                              : dailyWisdom.meaning}
                          </p>
                        </div>

                        {/* Quick-Tap Key Sanskrit Words Strip */}
                        {verseTokens.some((t) => t.isWord) && (
                          <div className="pt-3 border-t border-dashed border-[var(--pc-edge)] space-y-2">
                            <div className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[var(--pc-ink-soft)]">
                              Explore Padam · पद-ज्ञान
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {verseTokens
                                .filter((t) => t.isWord && t.cleaned.length > 1)
                                .slice(0, 5)
                                .map((tok) => (
                                  <button
                                    key={`chip-${tok.id}`}
                                    type="button"
                                    onClick={() => handleWordClick(tok.cleaned)}
                                    className="min-h-[38px] px-3 py-1 rounded-full bg-[var(--pc-card)] hover:bg-[var(--pc-saf)]/25 border border-[var(--pc-edge)] text-[13px] pc-deva font-bold text-[var(--pc-ink)] transition-colors cursor-pointer"
                                  >
                                    {tok.cleaned}
                                  </button>
                                ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p
                                className={`pc-deva font-bold text-[var(--pc-ink)] truncate ${
                                  isLargeText ? "text-2xl" : "text-lg sm:text-xl"
                                }`}
                              >
                                {activeWordDetails?.surfaceForm || selectedWordSurface || "Select a word"}
                              </p>
                              {activeWordDetails?.transliteration && (
                                <p className={`${isLargeText ? "text-sm" : "text-xs"} italic text-[var(--pc-saffron-deep)]`}>
                                  {activeWordDetails.transliteration}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={handlePronounceSelectedWord}
                              disabled={isWordPronouncing}
                              className="min-h-[40px] px-3 rounded-full bg-[var(--pc-card)] border border-[var(--pc-edge)] inline-flex items-center gap-1.5 text-xs font-bold text-[var(--pc-teal)] hover:brightness-95 cursor-pointer shrink-0 disabled:opacity-60"
                            >
                              {isWordPronouncing ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5" />
                              )}
                              <span>{isWordPronouncing ? "Speaking..." : "Pronounce"}</span>
                            </button>
                          </div>

                          {/* Padachheda / Sandhi Split & Dhatu Badges right inside inline card */}
                          {(activeWordDetails?.sandhi?.components?.length || activeWordDetails?.root?.form) && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {activeWordDetails?.sandhi?.components && activeWordDetails.sandhi.components.length > 1 && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--pc-card)] border border-[var(--pc-edge)] text-[11px] font-bold text-[var(--pc-ink)]">
                                  <span className="opacity-65 uppercase text-[9.5px]">Split:</span>
                                  <span className="pc-deva">{activeWordDetails.sandhi.components.join(" + ")}</span>
                                </span>
                              )}
                              {activeWordDetails?.root?.form && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--pc-saf)]/20 border border-[var(--pc-saf)]/40 text-[11px] font-bold text-[var(--pc-ink)]">
                                  <span className="opacity-70 uppercase text-[9.5px]">Dhātu:</span>
                                  <span className="pc-deva">√{activeWordDetails.root.form}</span>
                                </span>
                              )}
                            </div>
                          )}

                          <p
                            className={`text-[var(--pc-ink-soft)] leading-[1.72] ${
                              isLargeText ? "text-[16px] sm:text-[17px]" : "text-[14px] sm:text-[15px]"
                            }`}
                          >
                            {activeWordDetails?.contextMeaning ||
                              activeWordDetails?.generalMeaning ||
                              "Tap any underlined Sanskrit word in the verse to see its Paninian meaning and root."}
                          </p>
                        </div>

                        {activeWordDetails && onOpenWordExplorer && (
                          <div className="pt-2.5 border-t border-dashed border-[var(--pc-edge)]">
                            <button
                              type="button"
                              onClick={() => onOpenWordExplorer(activeWordDetails.surfaceForm)}
                              className="min-h-[40px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#d9472b] hover:underline cursor-pointer bg-transparent border-0"
                            >
                              <BookOpen className="w-4 h-4" />
                              <span>Open full Word Explorer →</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Active Pause Control Strip (with +5m Extend & Reset) */}
                {(pauseRunning || (pauseSecondsLeft < pauseTargetSeconds && pauseSecondsLeft > 0)) && (
                  <div
                    id="shloka-pause-strip"
                    className="mt-4 rounded-2xl bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] p-3.5 flex flex-wrap items-center justify-between gap-3 animate-fadeIn"
                  >
                    <div className="flex items-center gap-3">
                      <span className="pc-display text-lg sm:text-xl font-extrabold tabular-nums text-[var(--pc-sin)]">
                        {formatPauseTime(pauseSecondsLeft)}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold text-[var(--pc-ink)]">
                        {pauseRunning
                          ? "Breathe slowly. Rest with today's shloka."
                          : "Pause held — resume whenever ready."}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        id="shloka-pause-extend-btn"
                        onClick={handleExtendPause}
                        className="pc-chip min-h-[42px] px-3.5 text-xs font-bold border border-[var(--pc-edge)] inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>5m</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleResetPause}
                        aria-label="Reset timer"
                        className="pc-chip min-h-[42px] px-3 text-xs font-semibold border border-[var(--pc-edge)] inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Completion Banner (persists across reload; offers +5m Extend & WhatsApp Share) */}
                {doneToday && (
                  <div
                    id="shloka-done-banner"
                    className="mt-4 rounded-2xl bg-[var(--pc-paper)] border-2 border-[var(--pc-saf)] p-3.5 flex flex-wrap items-center justify-between gap-3 animate-fadeIn"
                  >
                    <div className="flex items-center gap-3">
                      <PaperCutDiyaIcon lit={true} className="w-8 h-8 shrink-0" />
                      <div className="text-xs sm:text-sm text-[var(--pc-ink)]">
                        <b>Diya lit for today.</b>{" "}
                        <span className="opacity-80">
                          Carry this stillness into your day.
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleExtendPause}
                        className="pc-chip min-h-[42px] px-3.5 text-xs font-bold border border-[var(--pc-edge)]"
                      >
                        +5m Pause
                      </button>
                      <button
                        type="button"
                        onClick={handleShareShloka}
                        className="pc-btn min-h-[42px] py-2 px-4 text-xs"
                      >
                        <span>Share Card</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Bottom-Docked Action Bar (Senior-Accessible >= 44px Touch Targets) */}
                <div className="mt-4 pt-4 border-t-2 border-dashed border-[var(--pc-edge)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative inline-flex items-center justify-center py-0.5">
                      <RadialFrequencyRing
                        isPlaying={isCurrentVersePlaying}
                        theme={theme}
                        barCount={44}
                        ringSpread={15}
                      />
                      <button
                        type="button"
                        id="shloka-recite-btn"
                        onClick={handleToggleListen}
                        aria-pressed={isCurrentVersePlaying}
                        className={`pc-btn relative z-10 min-h-[44px] py-2 px-4 text-xs sm:text-sm ${
                          isCurrentVersePlaying ? "pc-recite-ring-active" : ""
                        }`}
                      >
                        {isCurrentVerseLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Preparing...</span>
                          </>
                        ) : isCurrentVersePlaying ? (
                          <>
                            <Pause className="w-4 h-4" />
                            <span>Pause Audio</span>
                          </>
                        ) : isCurrentVersePaused ? (
                          <>
                            <Play className="w-4 h-4 fill-current" />
                            <span>Resume</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-4 h-4" />
                            <span>Listen</span>
                          </>
                        )}
                      </button>
                    </div>

                    {(isCurrentVersePlaying || isCurrentVersePaused) && (
                      <button
                        type="button"
                        onClick={() => recitationEngine.stop()}
                        aria-label="Stop recitation"
                        className="pc-chip min-h-[44px] px-3.5 text-xs font-bold border border-[var(--pc-edge)] inline-flex items-center gap-1"
                      >
                        <Square className="w-3.5 h-3.5 fill-current text-[#d9472b]" />
                        <span>Stop</span>
                      </button>
                    )}

                    <button
                      type="button"
                      id="shloka-pause-btn"
                      onClick={handleTogglePause}
                      className="pc-btn pc-btn-secondary min-h-[44px] py-2 px-4 text-xs sm:text-sm border-2 border-[var(--pc-edge)]"
                    >
                      {pauseRunning ? (
                        <Pause className="w-4 h-4 text-[#d9472b]" />
                      ) : (
                        <Play className="w-4 h-4 text-[var(--pc-teal)]" />
                      )}
                      <span>
                        {pauseRunning
                          ? `Pause · ${formatPauseTime(pauseSecondsLeft)}`
                          : pauseSecondsLeft < pauseTargetSeconds && pauseSecondsLeft > 0
                          ? `Resume · ${formatPauseTime(pauseSecondsLeft)}`
                          : "5-min pause"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenLookCloser(dailyWisdom)}
                      className="pc-btn pc-btn-secondary min-h-[44px] py-2 px-4 text-xs sm:text-sm border-2 border-[var(--pc-edge)]"
                    >
                      <Sparkles className="w-4 h-4 text-[#d9472b]" />
                      <span>Look closer</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleDailyBookmark}
                      className={`pc-chip min-h-[44px] py-2 px-3.5 text-xs sm:text-sm border border-[var(--pc-edge)] inline-flex items-center gap-1.5 ${
                        isDailyBookmarked ? "!text-[#d9472b] font-bold" : ""
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isDailyBookmarked ? "fill-[#d9472b] text-[#d9472b]" : ""
                        }`}
                      />
                      <span>{isDailyBookmarked ? "Saved" : "Save"}</span>
                    </button>

                    <button
                      type="button"
                      id="shloka-share-btn"
                      onClick={handleShareShloka}
                      className="pc-chip min-h-[44px] py-2 px-3.5 text-xs sm:text-sm border border-[var(--pc-edge)] inline-flex items-center gap-1.5 font-bold"
                    >
                      <Share2 className="w-4 h-4 text-[#3d9150]" />
                      <span>Share</span>
                    </button>

                    <button
                      type="button"
                      id="shloka-done-btn"
                      onClick={handleCompleteToday}
                      className={`pc-chip min-h-[44px] py-2 px-4 text-xs sm:text-sm inline-flex items-center gap-1.5 font-bold ${
                        doneToday
                          ? "!bg-[var(--pc-leaf)] !text-white !shadow-[0_3px_0_var(--pc-leaf-edge)]"
                          : "!bg-[var(--pc-ind)] !text-[#fffaf0] !shadow-[0_3px_0_var(--pc-ind-edge)]"
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      <span>Done</span>
                    </button>
                  </div>
                </div>
              </div>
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

      {/* Mobile Soft-Touch Word Dictionary Bottom Sheet (immediate feedback on 375x812 word tap) */}
      {isMobileWordSheetOpen && (
        <ModalPortal>
          <div
            className="md:hidden fixed inset-0 z-[65] flex items-end bg-black/50 backdrop-blur-[2px] animate-fadeIn"
            onClick={() => setIsMobileWordSheetOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Sanskrit Word Meaning"
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-[28px] bg-[var(--pc-card)] text-[var(--pc-ink)] border-t-2 border-x-2 border-[var(--pc-edge)] shadow-[0_-12px_36px_rgba(20,12,40,0.38)] px-5 pt-3 pb-[calc(env(safe-area-inset-bottom,0.75rem)+1.25rem)] space-y-3.5"
            >
              <div className="flex justify-center">
                <span className="w-12 h-1.5 rounded-full bg-[var(--pc-edge)]" aria-hidden="true" />
              </div>

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="pc-deva font-bold text-2xl text-[var(--pc-ink)] leading-snug">
                    {activeWordDetails?.surfaceForm || selectedWordSurface}
                  </p>
                  {activeWordDetails?.transliteration && (
                    <p className="text-sm italic text-[var(--pc-saffron-deep)]">
                      {activeWordDetails.transliteration}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handlePronounceSelectedWord}
                    disabled={isWordPronouncing}
                    className="min-h-[44px] px-3.5 rounded-full bg-[var(--pc-paper)] border border-[var(--pc-edge)] inline-flex items-center gap-1.5 text-xs font-bold text-[var(--pc-teal)] cursor-pointer disabled:opacity-60"
                  >
                    {isWordPronouncing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                    <span>{isWordPronouncing ? "..." : "Listen"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsMobileWordSheetOpen(false)}
                    aria-label="Close word sheet"
                    className="w-11 h-11 rounded-full bg-[var(--pc-paper)] border border-[var(--pc-edge)] flex items-center justify-center text-[var(--pc-ink)] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {(activeWordDetails?.sandhi?.components?.length || activeWordDetails?.root?.form) && (
                <div className="flex flex-wrap gap-2">
                  {activeWordDetails?.sandhi?.components && activeWordDetails.sandhi.components.length > 1 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--pc-paper)] border border-[var(--pc-edge)] text-xs font-bold text-[var(--pc-ink)]">
                      <span className="opacity-65 uppercase text-[10px]">Padachheda:</span>
                      <span className="pc-deva">{activeWordDetails.sandhi.components.join(" + ")}</span>
                    </span>
                  )}
                  {activeWordDetails?.root?.form && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--pc-saf)]/20 border border-[var(--pc-saf)]/40 text-xs font-bold text-[var(--pc-ink)]">
                      <span className="opacity-70 uppercase text-[10px]">Dhātu:</span>
                      <span className="pc-deva">√{activeWordDetails.root.form}</span>
                    </span>
                  )}
                </div>
              )}

              <p className={`${isLargeText ? "text-[17px]" : "text-[15px]"} leading-relaxed text-[var(--pc-ink)]`}>
                {activeWordDetails?.contextMeaning ||
                  activeWordDetails?.generalMeaning ||
                  "Tap any Sanskrit word to explore its contextual meaning and Paninian root."}
              </p>

              {activeWordDetails && onOpenWordExplorer && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileWordSheetOpen(false);
                    onOpenWordExplorer(activeWordDetails.surfaceForm);
                  }}
                  className="pc-btn w-full min-h-[46px] text-sm"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Explore Deep Grammar &amp; Roots →</span>
                </button>
              )}
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Visual Card & WhatsApp Share Modal (replaces plain-text copy without URL) */}
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        appTheme={theme}
        initialLang={meaningLang}
        content={{
          id: bookmarkTargetId,
          title: dailyWisdom.title,
          subtitle: dailyWisdom.chapterName || dailyWisdom.source,
          sanskritText: dailyWisdom.sanskrit,
          transliteration: dailyWisdom.transliteration,
          meaning: dailyWisdom.meaning,
          hindiMeaning: dailyWisdom.hindiMeaning,
          source: dailyWisdom.source || "Sacred Scripture",
        }}
      />

      {/* In-App Paper-Cut Toast Feedback (replaces browser alert/confirm) */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 -translate-x-1/2 bottom-24 md:bottom-8 z-[70] max-w-[90vw] px-4 py-2.5 rounded-full bg-[var(--pc-ind)] text-[#fffaf0] text-xs font-bold shadow-[0_4px_0_var(--pc-ind-edge),0_16px_28px_rgba(0,0,0,0.35)] animate-fadeIn"
        >
          {toastMsg}
        </div>
      )}
    </section>
  );
};
