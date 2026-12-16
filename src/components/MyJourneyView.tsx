import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Flame,
  Bookmark,
  BookOpen,
  Feather,
  Sun,
  Compass,
  Crown,
  Heart,
  Share2,
  Calendar,
  CheckCircle2,
  ArrowRight,
  Zap,
  Volume2,
  Trash2,
  Plus,
  Copy,
  ExternalLink,
  ShieldCheck,
  Clock,
  Target,
  Award,
  Search,
  X,
  FolderPlus,
  Folder,
  Edit3,
  Check,
  Tag,
  Sliders,
  Users,
} from "lucide-react";
import type { ContentItem, JournalEntry } from "../types";
import type { ReadingProgress } from "../types/progress";
import { soundEngine } from "../utils/audio";
import { progressService, type StreakData, type ReadingHistoryEntry } from "../services/progress.service";
import { useFeatureFlags } from "../services/feature-flags.service";
import {
  bookmarkCollectionsService,
  type BookmarkCollection,
} from "../services/bookmark-collections.service";
import { StreakFireCounter } from "./StreakFireCounter";
import { CloudSyncStatusBadge } from "./CloudSyncStatusBadge";
import { PaperCutLandscape } from "./PaperCutLandscape";
import { GuidedJourneysSection } from "./GuidedJourneysSection";

interface MyJourneyViewProps {
  verses: ContentItem[];
  bookmarks: string[];
  journalEntries: JournalEntry[];
  onToggleBookmark: (id: string) => void;
  onSaveJournalNote: (verseId: string, verseTitle: string, note: string) => void;
  onDeleteJournalEntry: (id: string) => void;
  onOpenVerseModal: (verse: ContentItem) => void;
  onOpenPricing: () => void;
  onOpenDonation: () => void;
  onNavigateTab: (
    tab: "today" | "explore" | "search" | "my-journey" | "preferences" | "community"
  ) => void;
  onManualSync?: () => void;
  theme?: "sandstone" | "amethyst" | "light" | "festival" | "golden-hour" | "prism-pulse";
}

export const MyJourneyView: React.FC<MyJourneyViewProps> = ({
  verses,
  bookmarks,
  journalEntries,
  onToggleBookmark,
  onSaveJournalNote,
  onDeleteJournalEntry,
  onOpenVerseModal,
  onOpenPricing,
  onOpenDonation,
  onNavigateTab,
  onManualSync,
  theme: propTheme,
}) => {
  const currentTheme =
    propTheme ||
    (typeof window !== "undefined"
      ? (localStorage.getItem("sutrasparsh_theme") as any) || "sandstone"
      : "sandstone");

  const isLight = currentTheme === "light";
  const isFestival = currentTheme === "festival";
  const isAmethyst = currentTheme === "amethyst";
  const isGoldenHour = currentTheme === "golden-hour";
  const isPrismPulse = currentTheme === "prism-pulse";
  const isLightCanvas = isLight || isPrismPulse;
  const { isSadhakaEnabled, isGurudakshinaEnabled } = useFeatureFlags();

  const bannerBgClass = isLight
    ? "bg-white border border-[#cfcbe0] text-[#1d1b2e] shadow-[0_1px_2px_rgb(27_23_64_/_0.06)] hover:shadow-[0_10px_30px_-12px_rgb(27_23_64_/_0.28)] hover:border-[#d9a441] rounded-[28px]"
    : isPrismPulse
    ? "bg-white border-stone-200 text-[#1e1b2e] shadow-xs"
    : isFestival
    ? "bg-[#450A12]/90 border-[#FF8A00]/30 text-[#FFF6E3] shadow-2xl"
    : isAmethyst
    ? "bg-[#180C2C]/90 border-[#52297A]/40 text-[#EDE0F8] shadow-2xl"
    : isGoldenHour
    ? "bg-[#281B12]/90 border-[#C9822B]/35 text-[#FFF4D8] shadow-2xl"
    : "bg-gradient-to-br from-amber-950/40 via-stone-900 to-stone-950 border-amber-500/30 text-stone-100 shadow-2xl";

  const [subSection, setSubSection] = useState<
    "overview" | "saved" | "journeys" | "history" | "reflections" | "recommendations" | "membership" | "advocacy"
  >(() => {
    try {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        if (params.get("open") === "journeys") return "journeys";
      }
    } catch {}
    return "saved";
  });

  const [newReflectionText, setNewReflectionText] = useState("");
  const [selectedVerseForReflection, setSelectedVerseForReflection] = useState<string>(
    verses.length > 0 ? verses[0].id : ""
  );
  const [notification, setNotification] = useState<string | null>(null);
  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);
  const [journalSearchQuery, setJournalSearchQuery] = useState("");

  // Custom Bookmark Collections state
  const [collections, setCollections] = useState<BookmarkCollection[]>(() =>
    bookmarkCollectionsService.getAll()
  );
  const [activeCollectionId, setActiveCollectionId] = useState<string>("all");
  const [showCreateCollection, setShowCreateCollection] = useState<boolean>(false);
  const [newCollectionName, setNewCollectionName] = useState<string>("");
  const [newCollectionAccent, setNewCollectionAccent] =
    useState<BookmarkCollection["accent"]>("amber");
  const [renamingCollectionId, setRenamingCollectionId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState<string>("");
  const [openCollectionMenuVerseId, setOpenCollectionMenuVerseId] = useState<string | null>(null);

  useEffect(() => {
    return bookmarkCollectionsService.subscribe(setCollections);
  }, []);

  const filteredJournalEntries = React.useMemo(() => {
    const query = journalSearchQuery.trim().toLowerCase();
    if (!query) return journalEntries;
    return journalEntries.filter((entry) => {
      const noteMatch = entry.note ? entry.note.toLowerCase().includes(query) : false;
      const titleMatch = entry.verseTitle ? entry.verseTitle.toLowerCase().includes(query) : false;
      const idMatch = entry.verseId ? entry.verseId.toLowerCase().includes(query) : false;
      return noteMatch || titleMatch || idMatch;
    });
  }, [journalEntries, journalSearchQuery]);

  const [streakData, setStreakData] = useState<StreakData>(() => progressService.getStreakData());
  const [currentProgress, setCurrentProgress] = useState<ReadingProgress | null>(() =>
    progressService.getCurrentResumePoint()
  );
  const [readingHistory, setReadingHistory] = useState<ReadingHistoryEntry[]>(() =>
    progressService.getReadingHistory()
  );
  const [completedPausesCount, setCompletedPausesCount] = useState<number>(() =>
    progressService.getCompletedPausesCount()
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("sutrasparsh_daily_goal_minutes");
      return saved ? parseInt(saved, 10) : 5;
    } catch {
      return 5;
    }
  });

  useEffect(() => {
    const unsubStreak = progressService.subscribeStreak((streak) => {
      setStreakData(streak);
      setReadingHistory(progressService.getReadingHistory());
      setCompletedPausesCount(progressService.getCompletedPausesCount());
    });
    const unsubProgress = progressService.subscribe((progress) => {
      setCurrentProgress(progress);
      setReadingHistory(progressService.getReadingHistory());
      setCompletedPausesCount(progressService.getCompletedPausesCount());
    });
    return () => {
      unsubStreak();
      unsubProgress();
    };
  }, []);

  const handleSelectDailyGoal = (mins: number) => {
    setDailyGoalMinutes(mins);
    try {
      localStorage.setItem("sutrasparsh_daily_goal_minutes", mins.toString());
    } catch {}
    soundEngine.playTempleBell(330);
    setNotification(`Daily Sādhana Goal set to ${mins} minutes.`);
    setTimeout(() => setNotification(null), 2500);
  };

  // Aggregated reading time calculation using progressService data
  const allProgressItems = progressService.getAllProgress();
  const totalSecondsLogged = allProgressItems.reduce(
    (sum, p) => sum + (p.totalTimeSpentSeconds || 0),
    0
  );
  const readingTimeMinutes = Math.max(
    Math.round(totalSecondsLogged / 60),
    currentProgress ? Math.round((currentProgress.totalTimeSpentSeconds || 0) / 60) : 0
  );
  const goalPercentage = Math.min(100, Math.round((readingTimeMinutes / dailyGoalMinutes) * 100));
  const isGoalCompleted = readingTimeMinutes >= dailyGoalMinutes;

  // Filter bookmarked verses
  const savedVersesList = verses.filter((v) => bookmarks.includes(v.id));

  // Last active verse for "Continue Reading"
  const lastActiveVerse = savedVersesList.length > 0 ? savedVersesList[0] : (verses.length > 0 ? verses[0] : null);

  // Recommendations based on habits
  const recommendedVerses = verses.filter((v) => !bookmarks.includes(v.id)).slice(0, 3);

  const handleCreateReflection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReflectionText.trim()) return;
    const targetVerse = verses.find((v) => v.id === selectedVerseForReflection) || verses[0];
    onSaveJournalNote(targetVerse.id, targetVerse.title, newReflectionText.trim());
    setNewReflectionText("");
    setNotification("Sacred reflection saved to your journal.");
    setTimeout(() => setNotification(null), 3000);
  };

  const handleCopyWisdomCard = (verse: ContentItem) => {
    const shareText = `"${verse.body}"\n\n${verse.meaning || ""}\n— ${verse.title}\n\nExplore timeless Sanskrit wisdom on SutraSparsh: https://sutrasparsh.in/verse/${verse.id}`;
    navigator.clipboard.writeText(shareText);
    setCopiedCardId(verse.id);
    setNotification(`Sacred Wisdom Card for "${verse.title}" copied to clipboard.`);
    setTimeout(() => {
      setCopiedCardId(null);
      setNotification(null);
    }, 2500);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fadeIn">
      {/* Paper-Cut Journey Banner & Philosophy Header */}
      <div className="pc-card relative overflow-hidden transition-all">
        <div className="relative h-28 sm:h-32 overflow-hidden">
          <PaperCutLandscape edgeColor="var(--pc-card)" className="w-full h-full block" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[var(--pc-card)]" />
          <div className="absolute top-3.5 left-6 sm:left-8 z-10">
            <span className="pc-tag pc-deva">
              <Compass className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5" />
              Personal Sanctuary • मेरी साधना
            </span>
          </div>
        </div>

        <div className="px-6 sm:px-10 pb-6 sm:pb-8 -mt-5 relative z-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <h1 className="pc-display text-2xl sm:text-4xl font-bold tracking-tight text-[var(--pc-ink)]">
                My Sacred Journey
              </h1>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--pc-ink-soft)]">
                Where timeless Sanskrit wisdom transforms into personal daily practice. Track your habit, review saved verses, journal contemplations, and deepen your spiritual journey.
              </p>
            </div>

            {/* Sādhana Habit Signals (Dynamic Streak with Fire Pulse Animation) */}
            <StreakFireCounter
              variant="card"
              streakData={streakData}
              isLight={isLightCanvas}
              onCheckin={() => {
                progressService.triggerMilestoneCheckin();
              }}
            />
          </div>

          {/* Sub-Navigation Tabs inside My Journey (>=44px senior-accessible targets, Saved first) */}
          <div className="mt-7 pt-5 border-t-2 border-dashed border-[var(--pc-edge)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => setSubSection("saved")}
                className={`pc-chip min-h-[44px] flex items-center space-x-2 ${
                  subSection === "saved" ? "pc-chip-active" : ""
                }`}
              >
                <Bookmark className="w-4 h-4" />
                <span>Saved Wisdom ({savedVersesList.length})</span>
              </button>

              <button
                type="button"
                id="journey-tab-tracks"
                onClick={() => setSubSection("journeys")}
                className={`pc-chip min-h-[44px] flex items-center space-x-2 ${
                  subSection === "journeys" ? "pc-chip-active" : ""
                }`}
              >
                <Compass className="w-4 h-4" />
                <span>21d / 30d Journeys</span>
              </button>

              <button
                type="button"
                onClick={() => setSubSection("overview")}
                className={`pc-chip min-h-[44px] flex items-center space-x-2 ${
                  subSection === "overview" ? "pc-chip-active" : ""
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>Practice &amp; Habits</span>
              </button>

              <button
                type="button"
                id="journey-tab-history"
                onClick={() => {
                  setReadingHistory(progressService.getReadingHistory());
                  setSubSection("history");
                }}
                className={`pc-chip min-h-[44px] flex items-center space-x-2 ${
                  subSection === "history" ? "pc-chip-active" : ""
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>History ({readingHistory.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setSubSection("reflections")}
                className={`pc-chip min-h-[44px] flex items-center space-x-2 ${
                  subSection === "reflections" ? "pc-chip-active" : ""
                }`}
              >
                <Feather className="w-4 h-4" />
                <span>Journal ({journalEntries.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setSubSection("recommendations")}
                className={`pc-chip min-h-[44px] flex items-center space-x-2 ${
                  subSection === "recommendations" ? "pc-chip-active" : ""
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>For You</span>
              </button>

              {(isSadhakaEnabled || isGurudakshinaEnabled) && (
                <button
                  type="button"
                  onClick={() => setSubSection("membership")}
                  className={`pc-chip min-h-[44px] flex items-center space-x-2 ${
                    subSection === "membership" ? "pc-chip-active" : ""
                  }`}
                >
                  <Crown className="w-4 h-4" />
                  <span>Membership &amp; Seva</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSubSection("advocacy")}
                className={`pc-chip min-h-[44px] flex items-center space-x-2 ${
                  subSection === "advocacy" ? "pc-chip-active" : ""
                }`}
              >
                <Share2 className="w-4 h-4" />
                <span>Share Cards</span>
              </button>
            </div>

            {/* Mobile-Accessible Quick Links to Audio Studio/Settings & Satsang */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab("community")}
                className="pc-chip min-h-[44px] px-3.5 text-xs border border-[var(--pc-edge)] inline-flex items-center gap-1.5 font-bold"
              >
                <Users className="w-4 h-4 text-[var(--pc-teal)]" />
                <span>Satsang</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("preferences")}
                className="pc-chip min-h-[44px] px-3.5 text-xs border border-[var(--pc-edge)] inline-flex items-center gap-1.5 font-bold"
              >
                <Sliders className="w-4 h-4 text-[var(--pc-saffron-deep)]" />
                <span>Audio &amp; Settings</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {notification && (
        <div className="bg-emerald-950/70 border border-emerald-800 text-emerald-200 text-xs px-4 py-3 rounded-2xl flex items-center space-x-2 shadow-md animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {streakData.inGracePeriod && !streakData.checkedInToday && (
        <div
          id="streak-grace-banner"
          className="pc-card border-2 border-[var(--pc-saf)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn"
        >
          <div className="space-y-0.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--pc-sin)]">
              Streak Grace Active · 1-Day Sanctuary Buffer
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[var(--pc-ink)]">
              Missed yesterday? Your {streakData.graceStreakCount || streakData.currentStreak}-day sankalp stays warm — complete a 5-minute pause today to keep it flowing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("today")}
            className="pc-btn min-h-[44px] text-xs shrink-0"
          >
            Resume Today&apos;s Shloka →
          </button>
        </div>
      )}

      {/* SECTION 0: GUIDED MICRO-JOURNEYS & YATRA PASSPORT */}
      {subSection === "journeys" && (
        <GuidedJourneysSection
          onOpenTodayWithVerse={() => onNavigateTab("today")}
          onNotify={(msg) => {
            setNotification(msg);
            setTimeout(() => setNotification(null), 2800);
          }}
        />
      )}

      {/* SECTION 1: PRACTICE & HABITS OVERVIEW */}
      {subSection === "overview" && (
        <div className="space-y-8 animate-fadeIn">
          {/* Continue Reading Card */}
          {lastActiveVerse && (
            <div className="pc-card p-6 sm:p-8 relative overflow-hidden transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-dashed border-[var(--pc-edge)] pb-4 mb-4">
                <div
                  className={`flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider ${
                    isLight
                      ? "text-[#b8801f]"
                      : isPrismPulse
                      ? "text-[#7C3AED]"
                      : "text-amber-400"
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Continue Where You Left Off</span>
                </div>
                <span className={`text-[11px] font-mono ${isLight ? "text-[#55526b]" : "text-stone-500"}`}>
                  Last Active: Today
                </span>
              </div>

              <div className="space-y-3">
                <h3
                  className={`font-serif-sacred text-xl sm:text-2xl font-bold ${
                    isLight
                      ? "text-[#1b1740]"
                      : isPrismPulse
                      ? "text-[#1e1b2e]"
                      : "text-amber-100"
                  }`}
                >
                  {lastActiveVerse.title}
                </h3>
                <p
                  className={`font-sanskrit text-lg whitespace-pre-line leading-relaxed ${
                    isLight
                      ? "text-[#1b1740] font-semibold"
                      : isPrismPulse
                      ? "text-[#181326] font-bold"
                      : "text-amber-200/90"
                  }`}
                >
                  {lastActiveVerse.body}
                </p>
                {lastActiveVerse.meaning && (
                  <p
                    className={`text-xs sm:text-sm italic leading-relaxed ${
                      isLight
                        ? "text-[#1d1b2e]"
                        : isPrismPulse
                        ? "text-[#2d3748]"
                        : "text-stone-300"
                    }`}
                  >
                    "{lastActiveVerse.meaning}"
                  </p>
                )}

                <div className="pt-4 flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => onOpenVerseModal(lastActiveVerse)}
                    className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-bold text-xs shadow-md hover:scale-105 transition-all cursor-pointer ${
                      isLight
                        ? "bg-[#1b1740] hover:bg-[#2b2560] text-[#f4f2ff]"
                        : "bg-gradient-to-r from-amber-500 to-orange-500 text-stone-950"
                    }`}
                  >
                    <span>Resume Contemplation</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => onNavigateTab("today")}
                    className={`px-4 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                      isLight
                        ? "bg-white border-[#cfcbe0] hover:bg-[#efedf6] text-[#1b1740]"
                        : isPrismPulse
                        ? "bg-stone-100 border-stone-200 hover:border-amber-500/40 text-stone-800"
                        : "bg-stone-950 border border-stone-800 hover:border-amber-500/40 text-stone-300"
                    }`}
                  >
                    Explore Today's Shloka
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* DAILY READING TIME GOAL RADIAL PROGRESS BAR (M53-M74 PROGRESS SERVICE) */}
          <div
            className={`rounded-[20px] border p-6 sm:p-8 relative overflow-hidden shadow-[0_1px_2px_rgb(27_23_64_/_0.06)] transition-all ${
              isLight
                ? "bg-white border-[#cfcbe0] text-[#1d1b2e]"
                : isPrismPulse
                ? "bg-white border-stone-200 text-[#1e1b2e] shadow-xs"
                : isFestival
                ? "bg-[#450A12]/80 border-[#FF8A00]/30 text-[#FFF6E3]"
                : isAmethyst
                ? "bg-[#180C2C]/80 border-[#52297A]/40 text-[#EDE0F8]"
                : isGoldenHour
                ? "bg-[#281B12]/80 border-[#C9822B]/35 text-[#FFF4D8]"
                : "bg-stone-900/60 border-amber-500/30 text-stone-100"
            }`}
          >
            <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
              {/* Radial Meter SVG */}
              <div className="flex items-center space-x-6">
                <div className="relative w-32 h-32 flex-shrink-0 flex items-center justify-center">
                  <svg aria-hidden="true" className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                    {/* Background Track Circle */}
                    <circle
                      cx="60"
                      cy="60"
                      r="48"
                      strokeWidth="10"
                      fill="transparent"
                      stroke={
                        isLightCanvas
                          ? "#EAE0D2"
                          : isFestival
                          ? "rgba(255, 138, 0, 0.15)"
                          : isAmethyst
                          ? "rgba(168, 85, 247, 0.15)"
                          : isGoldenHour
                          ? "rgba(201, 130, 43, 0.15)"
                          : "rgba(245, 158, 11, 0.15)"
                      }
                    />
                    {/* Animated Progress Circle */}
                    <circle
                      cx="60"
                      cy="60"
                      r="48"
                      strokeWidth="10"
                      strokeDasharray={301.59}
                      strokeDashoffset={301.59 - (goalPercentage / 100) * 301.59}
                      strokeLinecap="round"
                      fill="transparent"
                      stroke={
                        isGoalCompleted
                          ? "#10B981"
                          : isPrismPulse
                          ? "#936BFA"
                          : isFestival
                          ? "#FF8A00"
                          : isAmethyst
                          ? "#C084FC"
                          : isGoldenHour
                          ? "#E5983B"
                          : "#F59E0B"
                      }
                      className="transition-all duration-700 ease-out"
                    />
                  </svg>

                  {/* Inside Center Metrics */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span
                      className={`font-mono text-lg font-extrabold ${
                        isGoalCompleted
                          ? "text-emerald-500"
                          : isLightCanvas
                          ? isPrismPulse
                            ? "text-[#6D28D9]"
                            : "text-stone-900"
                          : "text-amber-200"
                      }`}
                    >
                      {readingTimeMinutes}m
                    </span>
                    <span className="text-[10px] font-mono opacity-60">
                      of {dailyGoalMinutes}m
                    </span>
                    <span
                      className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded-full mt-0.5 ${
                        isGoalCompleted
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-amber-500/20 text-amber-400"
                      }`}
                    >
                      {goalPercentage}%
                    </span>
                  </div>
                </div>

                {/* Text Description */}
                <div className="space-y-1.5 max-w-sm">
                  <div
                    className={`flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider ${
                      isLightCanvas
                        ? isPrismPulse
                          ? "text-[#7C3AED]"
                          : "text-amber-800"
                        : "text-amber-500"
                    }`}
                  >
                    <Target className="w-4 h-4" />
                    <span>Daily Svādhyāya Goal • दैनिक स्वाध्याय</span>
                  </div>
                  <h4
                    className={`font-serif-sacred text-lg font-bold ${
                      isLightCanvas
                        ? isPrismPulse
                          ? "text-[#1e1b2e]"
                          : "text-stone-900"
                        : "text-amber-100"
                    }`}
                  >
                    {isGoalCompleted
                      ? "Daily Contemplation Goal Achieved!"
                      : `${Math.max(1, dailyGoalMinutes - readingTimeMinutes)} min remaining today`}
                  </h4>
                  <p className="text-xs opacity-75 leading-relaxed">
                    {isGoalCompleted
                      ? "You have fulfilled your daily meditation vow. Continue reading to deepen insights."
                      : `Dedicated study time tracked in real-time from active scripture chanting and reading.`}
                  </p>
                  {currentProgress && (
                    <div className="text-[11px] font-mono text-amber-400/90 pt-1 flex items-center space-x-1 truncate">
                      <Clock className="w-3 h-3 flex-shrink-0" />
                      <span className="truncate">Active: {currentProgress.verseTitle}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Goal Target Adjuster Controls */}
              <div className="flex flex-col sm:items-end space-y-2.5 w-full lg:w-auto">
                <span className="text-[11px] font-semibold opacity-70 flex items-center space-x-1.5">
                  <Award className="w-3.5 h-3.5 text-amber-400" />
                  <span>Set Daily Goal (Min/Day):</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {[5, 10, 15, 20, 30].map((mins) => (
                    <button
                      key={mins}
                      onClick={() => handleSelectDailyGoal(mins)}
                      className={`min-h-[42px] px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer ${
                        dailyGoalMinutes === mins
                          ? "bg-gradient-to-r from-amber-500 to-orange-500 text-stone-950 shadow-md scale-105"
                          : isLight
                          ? "bg-[#F5EEDB] border border-[#E8DCC2] hover:bg-[#FBEFD3] text-[#4A3A2F]"
                          : isPrismPulse
                          ? "bg-stone-100 hover:bg-stone-200 text-stone-800"
                          : "bg-stone-950 border border-stone-800 text-stone-300 hover:border-amber-500/40"
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Habit Formation Statistics Matrix */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "Total Contemplations",
                icon: BookOpen,
                value: String(Math.max(readingHistory.length, completedPausesCount)),
                sub:
                  completedPausesCount > 0
                    ? `${completedPausesCount} 5-min pause${completedPausesCount === 1 ? "" : "s"} completed`
                    : "Verses read and reflected upon",
                color: "amber",
              },
              {
                label: "Saved to Sanctuary",
                icon: Bookmark,
                value: bookmarks.length,
                sub: "Sacred verses bookmarked",
                color: "amber",
              },
              {
                label: "Journal Entries",
                icon: Feather,
                value: journalEntries.length,
                sub: "Personal reflections logged",
                color: "amber",
              },
              {
                label: "Habit Tier",
                icon: Flame,
                value:
                  streakData.currentStreak >= 21
                    ? "Siddha Sādhaka"
                    : streakData.currentStreak >= 7
                    ? "Sādhana Seeker"
                    : streakData.currentStreak >= 3
                    ? "Daily Abhyāsi"
                    : "Prārambhik",
                sub:
                  streakData.currentStreak >= 7
                    ? `Consistent ${streakData.currentStreak}+ days practice`
                    : `${streakData.currentStreak} day streak active`,
                color: "orange",
              },
            ].map((stat, i) => (
              <div
                key={i}
                className={`border rounded-2xl p-5 space-y-2 transition-all ${
                  isLight
                    ? "bg-[#FFFDF8] border-[#E8DCC2] text-[#261B12] shadow-sm"
                    : isPrismPulse
                    ? "bg-white border-stone-200 text-[#1e1b2e] shadow-xs"
                    : isFestival
                    ? "bg-[#450A12]/60 border-[#FF8A00]/25 text-[#FFF6E3]"
                    : isAmethyst
                    ? "bg-[#180C2C]/60 border-[#52297A]/35 text-[#EDE0F8]"
                    : isGoldenHour
                    ? "bg-[#281B12]/60 border-[#C9822B]/30 text-[#FFF4D8]"
                    : "bg-stone-900/40 border-stone-800/80 text-stone-100"
                }`}
              >
                <div
                  className={`flex items-center justify-between text-xs ${
                    isLight ? "text-[#6E5C4E]" : isPrismPulse ? "text-stone-600" : "text-stone-400"
                  }`}
                >
                  <span>{stat.label}</span>
                  <stat.icon
                    className={`w-4 h-4 ${
                      stat.color === "orange"
                        ? "text-orange-400"
                        : isLightCanvas && isPrismPulse
                        ? "text-[#7C3AED]"
                        : "text-amber-500"
                    }`}
                  />
                </div>
                <div
                  className={`font-mono text-2xl font-bold ${
                    stat.color === "orange"
                      ? "text-orange-400"
                      : isLightCanvas
                      ? isPrismPulse
                        ? "text-[#6D28D9]"
                        : "text-amber-800"
                      : "text-amber-200"
                  }`}
                >
                  {stat.value}
                </div>
                <p
                  className={`text-[11px] ${
                    isLightCanvas ? "text-stone-500" : "text-stone-500"
                  }`}
                >
                  {stat.sub}
                </p>
              </div>
            ))}
          </div>

          {/* Value Recognition Prompt (Phase 2 Feature: Shown when membership or seva is active) */}
          {(isSadhakaEnabled || isGurudakshinaEnabled) && (
            <div
              className={`border rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 transition-all ${
                isLightCanvas
                  ? isPrismPulse
                    ? "bg-white border-stone-200 text-[#1e1b2e] shadow-xs"
                    : "bg-white border-stone-200 text-stone-900 shadow-sm"
                  : isFestival
                  ? "bg-[#450A12]/80 border-[#FF8A00]/30 text-[#FFF6E3]"
                  : isAmethyst
                  ? "bg-[#180C2C]/80 border-[#52297A]/40 text-[#EDE0F8]"
                  : isGoldenHour
                  ? "bg-[#281B12]/80 border-[#C9822B]/35 text-[#FFF4D8]"
                  : "bg-stone-900/60 border-amber-500/30 text-stone-100"
              }`}
            >
              <div className="space-y-1">
                <span
                  className={`font-serif-sacred font-bold text-sm sm:text-base ${
                    isLightCanvas
                      ? isPrismPulse
                        ? "text-[#1e1b2e]"
                        : "text-stone-900"
                      : "text-amber-100"
                  }`}
                >
                  "SutraSparsh has become part of my daily spiritual practice."
                </span>
                <p className="text-xs opacity-75">
                  Deepen your journey with full audios, guided study paths, and offline chanting under Sādhaka Membership.
                </p>
              </div>
              <button
                onClick={() => setSubSection("membership")}
                className="shrink-0 px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 text-xs font-bold transition-all"
              >
                Explore Membership & Seva →
              </button>
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: SAVED WISDOM & BOOKMARKS */}
      {subSection === "saved" && (() => {
        const activeCollection =
          activeCollectionId === "all"
            ? null
            : collections.find((c) => c.id === activeCollectionId) || null;
        const displayedSavedVerses = activeCollection
          ? savedVersesList.filter((v) => activeCollection.verseIds.includes(v.id))
          : savedVersesList;

        const accentDotClass = (accent: BookmarkCollection["accent"]) => {
          switch (accent) {
            case "violet":
              return "bg-purple-400";
            case "emerald":
              return "bg-emerald-400";
            case "rose":
              return "bg-rose-400";
            case "sky":
              return "bg-sky-400";
            case "amber":
            default:
              return "bg-amber-400";
          }
        };

        const handleCreateCollection = (e: React.FormEvent) => {
          e.preventDefault();
          const created = bookmarkCollectionsService.createCollection(
            newCollectionName,
            newCollectionAccent
          );
          if (created) {
            setNewCollectionName("");
            setShowCreateCollection(false);
            setActiveCollectionId(created.id);
            setNotification(`Collection "${created.name}" created.`);
            setTimeout(() => setNotification(null), 2500);
          }
        };

        const handleCommitRename = (collectionId: string) => {
          if (bookmarkCollectionsService.renameCollection(collectionId, renameDraft)) {
            setNotification("Collection renamed.");
            setTimeout(() => setNotification(null), 2200);
          }
          setRenamingCollectionId(null);
          setRenameDraft("");
        };

        return (
        <div className="space-y-6 animate-fadeIn">
          {/* Cloud Sync Status */}
          <CloudSyncStatusBadge onManualSync={onManualSync} />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                className={`font-serif-sacred text-xl font-bold ${
                  isLightCanvas
                    ? isPrismPulse
                      ? "text-[#1e1b2e]"
                      : "text-stone-900"
                    : "text-amber-100"
                }`}
              >
                Saved Verses & Custom Collections
              </h2>
              <p className="text-xs opacity-65 mt-0.5">
                Organize your bookmarked wisdom into personal collections like Morning Mantras or Gita Gems.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs opacity-60 tabular-nums">
                {savedVersesList.length} verses saved
              </span>
              <button
                type="button"
                onClick={() => setShowCreateCollection((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  isLight
                    ? "bg-[#fbf0d6] border-[#f0cf8a] text-[#b8801f] hover:bg-[#f0cf8a]"
                    : isPrismPulse
                    ? "bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100"
                    : "bg-amber-500/15 border-amber-500/35 text-amber-300 hover:bg-amber-500/25"
                }`}
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>New Collection</span>
              </button>
            </div>
          </div>

          {/* Inline Create Collection Form */}
          {showCreateCollection && (
            <form
              onSubmit={handleCreateCollection}
              className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center gap-3 ${
                isLightCanvas
                  ? "bg-white border-stone-200 shadow-xs"
                  : "bg-stone-900/70 border-amber-500/30"
              }`}
            >
              <input
                type="text"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                placeholder="Collection name (e.g., Morning Mantras, Gita Gems)"
                maxLength={48}
                className={`flex-1 px-3.5 py-2 rounded-xl text-xs border outline-none ${
                  isLightCanvas
                    ? "bg-stone-50 border-stone-200 text-stone-900 focus:border-amber-500"
                    : "bg-stone-950/70 border-stone-700 text-stone-100 focus:border-amber-400"
                }`}
                autoFocus
              />
              <div className="flex items-center gap-1.5" aria-label="Collection color">
                {(["amber", "violet", "emerald", "rose", "sky"] as const).map((accent) => (
                  <button
                    key={accent}
                    type="button"
                    onClick={() => setNewCollectionAccent(accent)}
                    className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform cursor-pointer ${accentDotClass(accent)} ${
                      newCollectionAccent === accent
                        ? "ring-2 ring-offset-2 ring-amber-400 scale-110"
                        : "opacity-65 hover:opacity-100"
                    }`}
                    title={`Color: ${accent}`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={!newCollectionName.trim()}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-stone-950 text-xs font-bold transition-colors cursor-pointer"
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateCollection(false);
                    setNewCollectionName("");
                  }}
                  className="p-2 rounded-xl opacity-70 hover:opacity-100 cursor-pointer"
                  aria-label="Cancel creating collection"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* Collection Filter Strip */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveCollectionId("all")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                activeCollectionId === "all"
                  ? isLight
                    ? "bg-[#1b1740] border-[#1b1740] text-white"
                    : "bg-amber-500 border-amber-500 text-stone-950"
                  : isLightCanvas
                  ? "bg-white border-stone-200 text-stone-700 hover:border-amber-400"
                  : "bg-stone-900/60 border-stone-800 text-stone-300 hover:border-amber-500/40"
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>All Saved</span>
              <span className="opacity-75 tabular-nums">({savedVersesList.length})</span>
            </button>

            {collections.map((col) => {
              const count = savedVersesList.filter((v) => col.verseIds.includes(v.id)).length;
              const isSelected = activeCollectionId === col.id;
              return (
                <div key={col.id} className="inline-flex items-center">
                  {renamingCollectionId === col.id ? (
                    <div className="inline-flex items-center gap-1 px-2 py-1 rounded-xl border border-amber-500/50 bg-stone-950/60">
                      <input
                        type="text"
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleCommitRename(col.id);
                          if (e.key === "Escape") setRenamingCollectionId(null);
                        }}
                        className="w-32 bg-transparent text-xs outline-none text-amber-100"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleCommitRename(col.id)}
                        className="p-1 text-emerald-400 hover:text-emerald-300 cursor-pointer"
                        title="Save name"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveCollectionId(col.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        isSelected
                          ? isLight
                            ? "bg-[#1b1740] border-[#1b1740] text-white"
                            : "bg-amber-500 border-amber-500 text-stone-950"
                          : isLightCanvas
                          ? "bg-white border-stone-200 text-stone-700 hover:border-amber-400"
                          : "bg-stone-900/60 border-stone-800 text-stone-300 hover:border-amber-500/40"
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${accentDotClass(col.accent)}`} />
                      <span>{col.name}</span>
                      <span className="opacity-75 tabular-nums">({count})</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Active Collection Header Actions (Rename / Delete) */}
          {activeCollection && (
            <div
              className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl border text-xs ${
                isLightCanvas
                  ? "bg-stone-50 border-stone-200 text-stone-700"
                  : "bg-stone-900/50 border-stone-800 text-stone-300"
              }`}
            >
              <div className="flex items-center gap-2">
                <Folder className="w-3.5 h-3.5 text-amber-500" />
                <span className="font-semibold">{activeCollection.name}</span>
                <span className="opacity-65">
                  · {displayedSavedVerses.length}{" "}
                  {displayedSavedVerses.length === 1 ? "verse" : "verses"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRenamingCollectionId(activeCollection.id);
                    setRenameDraft(activeCollection.name);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-amber-500/15 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Rename</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    bookmarkCollectionsService.deleteCollection(activeCollection.id);
                    setActiveCollectionId("all");
                    setNotification(`Deleted collection "${activeCollection.name}".`);
                    setTimeout(() => setNotification(null), 2500);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          )}

          {savedVersesList.length === 0 ? (
            <div
              className={`border rounded-3xl p-12 text-center space-y-4 ${
                isLightCanvas
                  ? "bg-white border-stone-200 text-stone-600 shadow-xs"
                  : "bg-stone-900/40 border-stone-800 text-stone-400"
              }`}
            >
              <Bookmark className="w-10 h-10 text-stone-400 mx-auto" />
              <p className="text-sm">You have not bookmarked any verses yet.</p>
              <button
                onClick={() => onNavigateTab("explore")}
                className="px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-500 text-xs font-semibold hover:bg-amber-500/30 transition-all"
              >
                Browse Sacred Corpus →
              </button>
            </div>
          ) : displayedSavedVerses.length === 0 && activeCollection ? (
            <div
              className={`border rounded-3xl p-10 text-center space-y-3 ${
                isLightCanvas
                  ? "bg-white border-stone-200 text-stone-600 shadow-xs"
                  : "bg-stone-900/40 border-stone-800 text-stone-400"
              }`}
            >
              <Folder className="w-8 h-8 text-amber-500/70 mx-auto" />
              <p className="text-sm font-medium">
                No verses in "{activeCollection.name}" yet.
              </p>
              <p className="text-xs opacity-75">
                Switch to "All Saved" and use the Collection button on any saved verse to add it here.
              </p>
              <button
                type="button"
                onClick={() => setActiveCollectionId("all")}
                className="px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-500 text-xs font-semibold hover:bg-amber-500/30 transition-all cursor-pointer"
              >
                View All Saved Verses
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayedSavedVerses.map((verse) => {
                const verseCollections = collections.filter((c) =>
                  c.verseIds.includes(verse.id)
                );
                const isMenuOpen = openCollectionMenuVerseId === verse.id;

                return (
                <div
                  key={verse.id}
                  className={`border rounded-[20px] p-5 space-y-3 transition-all flex flex-col justify-between relative ${
                    isLight
                      ? "bg-white hover:bg-[#faf9fd] border-[#cfcbe0] hover:border-[#d9a441] text-[#1d1b2e] shadow-[0_1px_2px_rgb(27_23_64_/_0.06)]"
                      : isPrismPulse
                      ? "bg-white border-stone-200 text-[#1e1b2e] shadow-xs hover:border-[#7C3AED]/40"
                      : isFestival
                      ? "bg-[#450A12]/80 border-[#FF8A00]/30 text-[#FFF6E3] hover:border-[#FF8A00]/60"
                      : isAmethyst
                      ? "bg-[#180C2C]/80 border-[#52297A]/40 text-[#EDE0F8] hover:border-[#C084FC]/40"
                      : isGoldenHour
                      ? "bg-[#281B12]/80 border-[#C9822B]/35 text-[#FFF4D8] hover:border-[#E5983B]/50"
                      : "bg-stone-900/60 border-stone-800 hover:border-amber-500/40 text-stone-100"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-serif-sacred font-bold text-sm ${
                          isLight
                            ? "text-[#1b1740]"
                            : isLightCanvas
                            ? isPrismPulse
                              ? "text-[#1e1b2e]"
                              : "text-stone-900"
                            : "text-amber-100"
                        }`}
                      >
                        {verse.title}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenCollectionMenuVerseId(isMenuOpen ? null : verse.id)
                          }
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                            isMenuOpen
                              ? "bg-amber-500/20 border-amber-500/50 text-amber-500"
                              : isLightCanvas
                              ? "border-stone-200 text-stone-600 hover:border-amber-400"
                              : "border-stone-700 text-stone-300 hover:border-amber-500/40"
                          }`}
                          title="Organize into collections"
                        >
                          <Tag className="w-3 h-3" />
                          <span>Collections</span>
                        </button>
                        <button
                          onClick={() => onToggleBookmark(verse.id)}
                          className={`p-1 transition-colors ${
                            isLight ? "text-[#b8801f] hover:text-rose-500" : "text-amber-400 hover:text-rose-400"
                          }`}
                          title="Remove bookmark"
                        >
                          <Bookmark className="w-4 h-4 fill-current" />
                        </button>
                      </div>
                    </div>

                    {/* Assigned Collection Tags */}
                    {verseCollections.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {verseCollections.map((col) => (
                          <span
                            key={col.id}
                            className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                              isLightCanvas
                                ? "bg-stone-100 border-stone-200 text-stone-700"
                                : "bg-white/5 border-white/10 text-amber-200"
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${accentDotClass(col.accent)}`} />
                            <span>{col.name}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Collection Assignment Dropdown */}
                    {isMenuOpen && (
                      <div
                        className={`p-3 rounded-xl border space-y-2 text-xs ${
                          isLightCanvas
                            ? "bg-stone-50 border-stone-200 text-stone-800"
                            : "bg-stone-950/90 border-amber-500/30 text-stone-100"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold opacity-80">Assign to Collections</span>
                          <button
                            type="button"
                            onClick={() => setOpenCollectionMenuVerseId(null)}
                            className="opacity-60 hover:opacity-100 cursor-pointer"
                            aria-label="Close collections menu"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {collections.length === 0 ? (
                          <p className="text-[11px] opacity-70">
                            No collections yet. Click "New Collection" above to create one.
                          </p>
                        ) : (
                          <div className="space-y-1">
                            {collections.map((col) => {
                              const checked = col.verseIds.includes(verse.id);
                              return (
                                <button
                                  key={col.id}
                                  type="button"
                                  onClick={() => {
                                    bookmarkCollectionsService.toggleVerseInCollection(
                                      col.id,
                                      verse.id
                                    );
                                  }}
                                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                                    checked
                                      ? "bg-amber-500/15 text-amber-500 font-semibold"
                                      : isLightCanvas
                                      ? "hover:bg-stone-200/60"
                                      : "hover:bg-white/5"
                                  }`}
                                >
                                  <span className="flex items-center gap-2">
                                    <span className={`w-2 h-2 rounded-full ${accentDotClass(col.accent)}`} />
                                    <span>{col.name}</span>
                                  </span>
                                  {checked && <Check className="w-3.5 h-3.5" />}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    <p
                      className={`font-sanskrit text-sm whitespace-pre-line leading-relaxed ${
                        isLight
                          ? "text-[#1b1740] font-semibold"
                          : isLightCanvas
                          ? isPrismPulse
                            ? "text-[#181326] font-bold"
                            : "text-[#1C0F05] font-semibold"
                          : "text-amber-200"
                      }`}
                    >
                      {verse.body}
                    </p>

                    {verse.meaning && (
                      <p
                        className={`text-xs italic leading-relaxed ${
                          isLight
                            ? "text-[#1d1b2e]"
                            : isLightCanvas
                            ? isPrismPulse
                              ? "text-[#4a5568]"
                              : "text-stone-600"
                            : "text-stone-300"
                        }`}
                      >
                        "{verse.meaning}"
                      </p>
                    )}
                  </div>

                  <div
                    className={`pt-3 border-t flex items-center justify-between text-xs ${
                      isLight
                        ? "border-[#cfcbe0] border-dashed"
                        : isLightCanvas
                        ? "border-stone-200"
                        : "border-stone-800/80"
                    }`}
                  >
                    <button
                      onClick={() => onOpenVerseModal(verse)}
                      className={`font-semibold flex items-center space-x-1 ${
                        isLight
                          ? "text-[#1b1740] hover:text-[#b8801f]"
                          : isLightCanvas && isPrismPulse
                          ? "text-[#7C3AED] hover:text-[#6D28D9]"
                          : "text-amber-500 hover:text-amber-400"
                      }`}
                    >
                      <span>Read Commentary</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleCopyWisdomCard(verse)}
                      className={`flex items-center space-x-1 transition-colors ${
                        isLightCanvas
                          ? "text-stone-500 hover:text-stone-800"
                          : "text-stone-400 hover:text-stone-200"
                      }`}
                      title="Share Quote"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share</span>
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
        );
      })()}

      {/* SECTION 2B: CHRONOLOGICAL READING & PAUSE HISTORY */}
      {subSection === "history" && (
        <div className="space-y-5 animate-fadeIn">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="pc-display text-xl font-bold text-[var(--pc-ink)]">
                Reading &amp; Pause History
              </h2>
              <p className="text-xs text-[var(--pc-ink-soft)] mt-0.5">
                A quiet log of verses you&apos;ve visited and 5-minute sanctuary pauses you&apos;ve completed.
              </p>
            </div>
            <span className="pc-tag text-[11px] tabular-nums">
              {completedPausesCount} Pause{completedPausesCount === 1 ? "" : "s"} Completed
            </span>
          </div>

          {readingHistory.length === 0 ? (
            <div className="pc-card p-10 text-center space-y-3">
              <Clock className="w-9 h-9 mx-auto text-[var(--pc-saffron-deep)] opacity-75" />
              <p className="text-sm font-semibold text-[var(--pc-ink)]">
                Your reading log will appear here as you read verses or complete a 5-minute pause.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab("today")}
                className="pc-btn min-h-[44px] text-xs"
              >
                Open Today&apos;s Shloka →
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {readingHistory.map((entry, idx) => {
                const matchedVerse = verses.find(
                  (v) =>
                    v.id === entry.id ||
                    v.title.toLowerCase() === entry.title.toLowerCase()
                );
                const formattedDate = (() => {
                  try {
                    return new Date(entry.timestamp).toLocaleString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "2-digit",
                    });
                  } catch {
                    return entry.date;
                  }
                })();

                return (
                  <div
                    key={`${entry.id}-${entry.timestamp}-${idx}`}
                    className="pc-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10.5px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                            entry.type === "pause_completed"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                              : "bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30"
                          }`}
                        >
                          {entry.type === "pause_completed"
                            ? `Pause Completed · ${Math.max(1, Math.round((entry.durationSeconds || 300) / 60))}m`
                            : "Verse Read"}
                        </span>
                        <span className="text-[11px] font-mono text-[var(--pc-ink-soft)]">
                          {formattedDate}
                        </span>
                      </div>
                      <h3 className="pc-display text-base font-bold text-[var(--pc-ink)]">
                        {entry.title}
                      </h3>
                      {entry.sanskritSnippet && (
                        <p className="pc-deva text-sm font-semibold text-[var(--pc-ink)] truncate">
                          {entry.sanskritSnippet}
                        </p>
                      )}
                      {entry.meaningSnippet && (
                        <p className="text-xs text-[var(--pc-ink-soft)] line-clamp-2">
                          {entry.meaningSnippet}
                        </p>
                      )}
                    </div>

                    {matchedVerse && (
                      <button
                        type="button"
                        onClick={() => onOpenVerseModal(matchedVerse)}
                        className="pc-chip min-h-[44px] px-3.5 text-xs font-bold border border-[var(--pc-edge)] inline-flex items-center gap-1.5 shrink-0 self-start sm:self-center"
                      >
                        <span>Revisit</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: REFLECTIONS & SPIRITUAL JOURNAL */}
      {subSection === "reflections" && (
        <div className="space-y-6 animate-fadeIn">
          {/* Cloud Sync Status */}
          <CloudSyncStatusBadge onManualSync={onManualSync} />

          {/* New Reflection Composer */}
          <div
            className={`border rounded-[20px] p-6 space-y-4 shadow-[0_1px_2px_rgb(27_23_64_/_0.06)] ${
              isLight
                ? "bg-white border-[#cfcbe0] text-[#1d1b2e]"
                : isPrismPulse
                ? "bg-white border-stone-200 text-[#1e1b2e] shadow-xs"
                : isFestival
                ? "bg-[#450A12]/80 border-[#FF8A00]/30 text-[#FFF6E3]"
                : isAmethyst
                ? "bg-[#180C2C]/80 border-[#52297A]/40 text-[#EDE0F8]"
                : isGoldenHour
                ? "bg-[#281B12]/80 border-[#C9822B]/35 text-[#FFF4D8]"
                : "bg-stone-900/60 border-stone-800 text-stone-100"
            }`}
          >
            <div
              className={`flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider ${
                isLight
                  ? "text-[#b8801f]"
                  : isPrismPulse
                  ? "text-[#7C3AED]"
                  : "text-amber-400"
              }`}
            >
              <Feather className="w-4 h-4" />
              <span>Record Daily Contemplation • स्वाध्याय</span>
            </div>

            <form onSubmit={handleCreateReflection} className="space-y-4">
              <div>
                <label
                  className={`block text-xs font-medium mb-1 ${
                    isLight ? "text-[#55526b]" : isLightCanvas ? "text-stone-700" : "text-stone-400"
                  }`}
                >
                  Connect Reflection to Sacred Verse:
                </label>
                <select
                  value={selectedVerseForReflection}
                  onChange={(e) => setSelectedVerseForReflection(e.target.value)}
                  className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none transition-colors ${
                    isLight
                      ? "bg-white border border-[#cfcbe0] text-[#1d1b2e] focus:border-[#d9a441]"
                      : isLightCanvas
                      ? "bg-stone-50 border border-stone-300 text-stone-900 focus:border-amber-500"
                      : "bg-stone-950 border border-stone-800 text-stone-200 focus:border-amber-500/60"
                  }`}
                >
                  {verses.map((v) => (
                    <option key={v.id} value={v.id} className={isLight ? "bg-white text-[#1d1b2e]" : ""}>
                      {v.title} — {v.metadata.category || "Scripture"}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  className={`block text-xs font-medium mb-1 ${
                    isLight ? "text-[#55526b]" : isLightCanvas ? "text-stone-700" : "text-stone-400"
                  }`}
                >
                  Your Personal Contemplation:
                </label>
                <textarea
                  rows={3}
                  value={newReflectionText}
                  onChange={(e) => setNewReflectionText(e.target.value)}
                  placeholder="How does this shloka apply to your mind, work, or inner stillness today?"
                  className={`w-full rounded-xl p-3 text-xs focus:outline-none resize-none transition-colors ${
                    isLight
                      ? "bg-white border border-[#cfcbe0] text-[#1d1b2e] placeholder:text-[#55526b] focus:border-[#d9a441]"
                      : isLightCanvas
                      ? "bg-stone-50 border border-stone-300 text-stone-900 focus:border-amber-500"
                      : "bg-stone-950 border border-stone-800 text-stone-200 focus:border-amber-500/60"
                  }`}
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!newReflectionText.trim()}
                  className={`px-5 py-2 rounded-full font-bold text-xs shadow-xs hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 transition-all flex items-center space-x-1.5 cursor-pointer ${
                    isLight
                      ? "bg-[#1b1740] hover:bg-[#100e2b] text-[#f4f2ff]"
                      : "bg-gradient-to-r from-amber-500 to-orange-500 text-stone-950"
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  <span>Save Reflection</span>
                </button>
              </div>
            </form>
          </div>

          {/* List of Reflections with Keyword Search Filter */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <h3
                className={`font-serif-sacred text-lg font-bold flex items-center space-x-2 ${
                  isLight
                    ? "text-[#1b1740]"
                    : isLightCanvas
                    ? isPrismPulse
                      ? "text-[#1e1b2e]"
                      : "text-stone-900"
                    : "text-amber-100"
                }`}
              >
                <span>Journal Entries</span>
                <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full bg-[#fbf0d6] text-[#b8801f] border border-[#f0cf8a]/60">
                  {journalEntries.length}
                </span>
              </h3>

              {journalEntries.length > 0 && (
                <span className="text-[11px] font-mono text-[#55526b]">
                  {journalSearchQuery.trim()
                    ? `Showing ${filteredJournalEntries.length} of ${journalEntries.length}`
                    : `${journalEntries.length} reflections recorded`}
                </span>
              )}
            </div>

            {/* Keyword Search Input for Journal Entries */}
            {journalEntries.length > 0 && (
              <div
                className={`relative flex items-center rounded-full border transition-all ${
                  isLight
                    ? "bg-white border-[#cfcbe0] focus-within:border-[#d9a441] focus-within:ring-2 focus-within:ring-[#d9a441]/20 shadow-xs"
                    : isPrismPulse
                    ? "bg-white border-stone-200 focus-within:border-purple-500 focus-within:ring-2 focus-within:ring-purple-500/20 shadow-xs"
                    : "bg-stone-900/80 border-stone-800 focus-within:border-amber-500/60 focus-within:ring-2 focus-within:ring-amber-500/20"
                }`}
              >
                <div className="pl-3.5 pr-2 pointer-events-none text-stone-400">
                  <Search className={`w-4 h-4 ${isLight ? "text-[#b8801f]" : "text-amber-500"}`} />
                </div>
                <input
                  type="text"
                  value={journalSearchQuery}
                  onChange={(e) => setJournalSearchQuery(e.target.value)}
                  placeholder="Search reflections by keyword (e.g. peace, karma, mind, stillness)..."
                  className={`w-full py-2.5 pr-10 text-xs sm:text-sm bg-transparent focus:outline-none font-medium ${
                    isLight ? "text-[#1d1b2e] placeholder:text-[#55526b]" : isPrismPulse ? "text-[#1e1b2e] placeholder:text-stone-400" : "text-stone-100 placeholder:text-stone-400"
                  }`}
                  aria-label="Search journal reflections by keyword"
                />
                {journalSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setJournalSearchQuery("")}
                    className="absolute right-3 p-1 rounded-full text-[#55526b] hover:text-[#1b1740] hover:bg-[#efedf6] transition-all cursor-pointer"
                    title="Clear search filter"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {journalEntries.length === 0 ? (
              <div
                className={`border rounded-[20px] p-8 text-center text-xs ${
                  isLight
                    ? "bg-white border-[#cfcbe0] text-[#55526b] shadow-xs"
                    : isLightCanvas
                    ? "bg-white border-stone-200 text-stone-600 shadow-xs"
                    : "bg-stone-900/40 border-stone-800 text-stone-400"
                }`}
              >
                No reflections recorded yet. Use the composer above to begin your spiritual journaling habit.
              </div>
            ) : filteredJournalEntries.length === 0 ? (
              <div
                className={`border rounded-[20px] p-8 text-center space-y-3 ${
                  isLight
                    ? "bg-white border-[#cfcbe0] text-[#55526b] shadow-xs"
                    : isLightCanvas
                    ? "bg-white border-stone-200 text-stone-600 shadow-xs"
                    : "bg-stone-900/40 border-stone-800 text-stone-400"
                }`}
              >
                <p className="text-xs sm:text-sm font-medium">
                  No reflections match "{journalSearchQuery}".
                </p>
                <p className="text-[11px] opacity-75">
                  Try searching with a different word or clear the filter to view all entries.
                </p>
                <button
                  type="button"
                  onClick={() => setJournalSearchQuery("")}
                  className="px-4 py-1.5 rounded-full text-xs font-semibold bg-[#fbf0d6] hover:bg-[#f0cf8a] text-[#b8801f] border border-[#f0cf8a] transition-all cursor-pointer"
                >
                  Clear Search Filter
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredJournalEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className={`border rounded-[20px] p-5 space-y-2 relative transition-all ${
                      isLight
                        ? "bg-white border-[#cfcbe0] text-[#1d1b2e] shadow-[0_1px_2px_rgb(27_23_64_/_0.06)]"
                        : isPrismPulse
                        ? "bg-white border-stone-200 text-[#1e1b2e] shadow-xs"
                        : isFestival
                        ? "bg-[#450A12]/80 border-[#FF8A00]/25 text-[#FFF6E3]"
                        : isAmethyst
                        ? "bg-[#180C2C]/80 border-[#52297A]/35 text-[#EDE0F8]"
                        : isGoldenHour
                        ? "bg-[#281B12]/80 border-[#C9822B]/30 text-[#FFF4D8]"
                        : "bg-stone-900/50 border-stone-800 text-stone-100"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={`font-serif-sacred font-bold ${
                          isLight
                            ? "text-[#1b1740]"
                            : isPrismPulse
                            ? "text-[#6D28D9]"
                            : "text-amber-800"
                        }`}
                      >
                        {entry.verseTitle}
                      </span>
                      <div className="flex items-center space-x-3 text-[#55526b] text-[11px]">
                        <span>{new Date(entry.createdAt).toLocaleDateString()}</span>
                        <button
                          onClick={() => onDeleteJournalEntry(entry.id)}
                          className="text-[#55526b] hover:text-rose-500 p-1 transition-colors cursor-pointer"
                          title="Delete entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p
                      className={`text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                        isLight ? "text-[#1d1b2e]" : isLightCanvas ? "text-stone-700" : "text-stone-300"
                      }`}
                    >
                      {entry.note}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 4: RECOMMENDATIONS */}
      {subSection === "recommendations" && (
        <div className="space-y-6 animate-fadeIn">
          <div className="space-y-1">
            <h2
              className={`font-serif-sacred text-xl font-bold ${
                isLight
                  ? "text-[#1b1740]"
                  : isLightCanvas
                  ? isPrismPulse
                    ? "text-[#1e1b2e]"
                    : "text-stone-900"
                  : "text-amber-100"
              }`}
            >
              Personalized Wisdom Recommendations
            </h2>
            <p className="text-xs opacity-60">
              Curated based on your reflection themes, tradition preferences, and daily reading habit.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recommendedVerses.map((verse) => (
              <div
                key={verse.id}
                className={`border rounded-[20px] p-5 space-y-3 transition-all flex flex-col justify-between ${
                  isLight
                    ? "bg-white hover:bg-[#faf9fd] border-[#cfcbe0] hover:border-[#d9a441] text-[#1d1b2e] shadow-[0_1px_2px_rgb(27_23_64_/_0.06)]"
                    : isPrismPulse
                    ? "bg-white border-stone-200 text-[#1e1b2e] shadow-xs hover:border-[#7C3AED]/40"
                    : isFestival
                    ? "bg-[#450A12]/80 border-[#FF8A00]/30 text-[#FFF6E3] hover:border-[#FF8A00]/60"
                    : isAmethyst
                    ? "bg-[#180C2C]/80 border-[#52297A]/40 text-[#EDE0F8] hover:border-[#C084FC]/40"
                    : isGoldenHour
                    ? "bg-[#281B12]/80 border-[#C9822B]/35 text-[#FFF4D8] hover:border-[#E5983B]/50"
                    : "bg-stone-900/60 border-stone-800 hover:border-amber-500/40 text-stone-100"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20">
                      Recommended
                    </span>
                    <button
                      onClick={() => onToggleBookmark(verse.id)}
                      className="text-stone-400 hover:text-amber-400 p-1"
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>
                  </div>

                  <h4
                    className={`font-serif-sacred font-bold text-sm ${
                      isLight
                        ? "text-[#1b1740]"
                        : isLightCanvas
                        ? isPrismPulse
                          ? "text-[#1e1b2e]"
                          : "text-stone-900"
                        : "text-amber-100"
                    }`}
                  >
                    {verse.title}
                  </h4>

                  <p
                    className={`font-sanskrit text-xs whitespace-pre-line leading-relaxed ${
                      isLight
                        ? "text-[#1b1740] font-semibold"
                        : isLightCanvas
                        ? isPrismPulse
                          ? "text-[#181326] font-bold"
                          : "text-[#1C0F05] font-semibold"
                        : "text-amber-200"
                    }`}
                  >
                    {verse.body}
                  </p>

                  {verse.meaning && (
                    <p
                      className={`text-xs italic leading-relaxed ${
                        isLight
                          ? "text-[#1d1b2e]"
                          : isLightCanvas
                          ? isPrismPulse
                            ? "text-[#4a5568]"
                            : "text-stone-600"
                          : "text-stone-300"
                      }`}
                    >
                      "{verse.meaning}"
                    </p>
                  )}
                </div>

                <div
                  className={`pt-3 border-t flex items-center justify-between text-xs ${
                    isLight ? "border-[#efedf6]" : isLightCanvas ? "border-stone-200" : "border-stone-800/80"
                  }`}
                >
                  <button
                    onClick={() => onOpenVerseModal(verse)}
                    className={`font-semibold flex items-center space-x-1 ${
                      isLightCanvas && isPrismPulse
                        ? "text-[#7C3AED] hover:text-[#6D28D9]"
                        : "text-amber-500 hover:text-amber-400"
                    }`}
                  >
                    <span>Read Shloka</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 5: MEMBERSHIP & SEVA (Phase 2 Features: Shown only when active) */}
      {subSection === "membership" && (
        <div className="space-y-8 animate-fadeIn">
          {/* Sādhaka & Rishi Plan Cards */}
          <div className={`grid grid-cols-1 ${isSadhakaEnabled && isGurudakshinaEnabled ? "md:grid-cols-2" : "max-w-xl mx-auto"} gap-6`}>
            {/* Sādhaka Membership */}
            {isSadhakaEnabled && (
              <div
                className={`rounded-[24px] p-6 sm:p-8 space-y-6 relative shadow-[0_1px_2px_rgb(27_23_64_/_0.06)] border transition-all ${
                  isLight
                    ? "bg-white border-[#cfcbe0] text-[#1d1b2e]"
                    : isPrismPulse
                    ? "bg-white border-stone-200 text-[#1e1b2e]"
                    : "bg-gradient-to-br from-stone-900 to-stone-950 border-amber-500/40 text-stone-100"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div
                      className={`flex items-center space-x-2 text-xs font-mono uppercase tracking-wider ${
                        isLight ? "text-[#b8801f]" : isLightCanvas && isPrismPulse ? "text-[#7C3AED]" : "text-amber-500"
                      }`}
                    >
                      <Crown className="w-4 h-4" />
                      <span>Sādhaka Membership</span>
                    </div>
                    <h3
                      className={`font-serif-sacred text-2xl font-bold ${
                        isLight
                          ? "text-[#1b1740]"
                          : isLightCanvas
                          ? isPrismPulse
                            ? "text-[#1e1b2e]"
                            : "text-stone-900"
                          : "text-amber-100"
                      }`}
                    >
                      Deepen Your Daily Practice
                    </h3>
                  </div>
                  <div className="text-right">
                    <span
                      className={`font-mono text-2xl font-bold ${
                        isLight
                          ? "text-[#b8801f]"
                          : isLightCanvas
                          ? isPrismPulse
                            ? "text-[#6D28D9]"
                            : "text-amber-800"
                          : "text-amber-300"
                      }`}
                    >
                      ₹199
                    </span>
                    <span className="text-xs opacity-60">/mo</span>
                  </div>
                </div>

                <ul
                  className={`space-y-2.5 text-xs ${
                    isLight ? "text-[#1d1b2e]" : isLightCanvas ? "text-stone-700" : "text-stone-300"
                  }`}
                >
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${isLight ? "text-[#2f5d50]" : "text-amber-500"}`} />
                    <span>Full Sanskrit audio chants with variable tempo pronunciation</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${isLight ? "text-[#2f5d50]" : "text-amber-500"}`} />
                    <span>Complete Shankaracharya & Ramanuja comparative commentaries</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${isLight ? "text-[#2f5d50]" : "text-amber-500"}`} />
                    <span>Offline study downloads for contemplative meditation</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${isLight ? "text-[#2f5d50]" : "text-amber-500"}`} />
                    <span>Unlimited journal sync across devices</span>
                  </li>
                </ul>

                <button
                  onClick={onOpenPricing}
                  className={`w-full py-3 rounded-full font-bold text-xs shadow-xs hover:scale-105 transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                    isLight
                      ? "bg-[#1b1740] hover:bg-[#100e2b] text-[#f4f2ff]"
                      : "bg-gradient-to-r from-amber-500 to-orange-500 text-stone-950"
                  }`}
                >
                  <Zap className="w-4 h-4 fill-current" />
                  <span>Begin Sādhaka Practice →</span>
                </button>
              </div>
            )}

            {/* Sacred Gurudakshina / Seva (80G Tax Exemption) */}
            {isGurudakshinaEnabled && (
              <div
                className={`rounded-[24px] p-6 sm:p-8 space-y-6 relative shadow-[0_1px_2px_rgb(27_23_64_/_0.06)] border transition-all ${
                  isLight
                    ? "bg-[#fdf2f4] border-[#f9cbd3] text-[#1d1b2e]"
                    : isPrismPulse
                    ? "bg-rose-50/50 border-rose-200 text-stone-900"
                    : "bg-gradient-to-br from-rose-950/20 via-stone-900 to-stone-950 border-rose-800/40 text-stone-100"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2 text-[#b23c63] text-xs font-mono uppercase tracking-wider">
                      <Heart className="w-4 h-4 fill-[#b23c63]/20" />
                      <span>Sacred Seva &amp; Gurudakshina</span>
                    </div>
                    <h3
                      className={`font-serif-sacred text-2xl font-bold ${
                        isLight ? "text-[#1b1740]" : isLightCanvas ? "text-stone-900" : "text-rose-100"
                      }`}
                    >
                      Preserve Vedic Heritage
                    </h3>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20 font-bold">
                      80G Tax Exempt
                    </span>
                  </div>
                </div>

                <p
                  className={`text-xs leading-relaxed ${
                    isLightCanvas ? "text-stone-700" : "text-stone-300"
                  }`}
                >
                  Support the scholarly digitization, audio chanting archival, and free open access of ancient Sanskrit wisdom for seekers worldwide.
                </p>

                <ul
                  className={`space-y-2.5 text-xs ${
                    isLightCanvas ? "text-stone-700" : "text-stone-300"
                  }`}
                >
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>Instant 80G Tax Exemption receipt generation</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>Preserves endangered Vedic manuscripts & chanting oral traditions</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>Transparent ashram & scholarship allocation</span>
                  </li>
                </ul>

                <button
                  onClick={onOpenDonation}
                  className={`w-full py-3 rounded-xl font-bold text-xs shadow-lg transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                    isLightCanvas
                      ? "bg-rose-600 text-white hover:bg-rose-700"
                      : "bg-rose-950/80 border border-rose-700/80 text-rose-200 hover:bg-rose-900"
                  }`}
                >
                  <Heart className="w-4 h-4 fill-current" />
                  <span>Offer Seva / Gurudakshina →</span>
                </button>
              </div>
            )}

            {!isSadhakaEnabled && !isGurudakshinaEnabled && (
              <div
                className={`col-span-full text-center py-12 p-6 rounded-3xl border space-y-2 ${
                  isLightCanvas
                    ? "bg-white border-stone-200 shadow-xs text-stone-700"
                    : "bg-stone-900/50 border-stone-800 text-stone-300"
                }`}
              >
                <p
                  className={`font-serif-sacred text-base font-bold ${
                    isLightCanvas ? "text-amber-800" : "text-amber-200"
                  }`}
                >
                  Phase 1 Sanctuary
                </p>
                <p className="text-xs opacity-75 max-w-md mx-auto">
                  Sādhaka and Gurudakshina portals are currently reserved for Phase 2 launch. Enjoy complete, uninterrupted sacred study.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 6: WISDOM CARDS & ADVOCACY LOOP */}
      {subSection === "advocacy" && (
        <div className="space-y-6 animate-fadeIn">
          <div className="space-y-1">
            <h2
              className={`font-serif-sacred text-xl font-bold ${
                isLightCanvas
                  ? isPrismPulse
                    ? "text-[#1e1b2e]"
                    : "text-stone-900"
                  : "text-amber-100"
              }`}
            >
              Sacred Wisdom Cards & Advocacy
            </h2>
            <p className="text-xs opacity-60">
              Share authentic Sanskrit shlokas and translations with fellow seekers. Bring wisdom to the world.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {verses.slice(0, 4).map((verse) => (
              <div
                key={verse.id}
                className={`rounded-[20px] p-6 sm:p-8 space-y-4 shadow-[0_1px_2px_rgb(27_23_64_/_0.06)] relative border transition-all ${
                  isLight
                    ? "bg-white border-[#cfcbe0] text-[#1d1b2e]"
                    : isPrismPulse
                    ? "bg-white border-stone-200 text-[#1e1b2e] shadow-xs"
                    : isFestival
                    ? "bg-[#450A12]/90 border-[#FF8A00]/30 text-[#FFF6E3]"
                    : isAmethyst
                    ? "bg-[#180C2C]/90 border-[#52297A]/40 text-[#EDE0F8]"
                    : isGoldenHour
                    ? "bg-[#281B12]/90 border-[#C9822B]/35 text-[#FFF4D8]"
                    : "bg-gradient-to-br from-stone-900 via-stone-950 to-stone-900 border-amber-500/30 text-stone-100"
                }`}
              >
                <div
                  className={`flex items-center justify-between text-xs border-b pb-3 ${
                    isLight
                      ? "text-[#b8801f] border-[#cfcbe0] border-dashed"
                      : isLightCanvas
                      ? isPrismPulse
                        ? "text-[#7C3AED] border-stone-200"
                        : "text-amber-800 border-stone-200"
                      : "text-amber-400 border-stone-800"
                  }`}
                >
                  <div className="flex items-center space-x-1.5 font-serif-sacred font-bold">
                    <span>ॐ</span>
                    <span>SutraSparsh Sacred Card</span>
                  </div>
                  <span className="font-mono text-[10px] opacity-60">{verse.title}</span>
                </div>

                <div className="text-center py-2 space-y-2">
                  <p
                    className={`font-sanskrit text-lg sm:text-xl leading-loose whitespace-pre-line ${
                      isLight
                        ? "text-[#1b1740] font-semibold"
                        : isLightCanvas
                        ? isPrismPulse
                          ? "text-[#181326] font-bold"
                          : "text-[#1C0F05] font-semibold"
                        : "text-amber-200"
                    }`}
                  >
                    {verse.body}
                  </p>
                  {verse.transliteration && (
                    <p
                      className={`font-serif text-xs italic ${
                        isLight
                          ? "text-[#55526b]"
                          : isLightCanvas
                          ? isPrismPulse
                            ? "text-[#6D28D9]"
                            : "text-amber-800"
                          : "text-amber-400/80"
                      }`}
                    >
                      {verse.transliteration}
                    </p>
                  )}
                  {verse.meaning && (
                    <p
                      className={`text-xs sm:text-sm leading-relaxed w-full pt-2 border-t ${
                        isLight
                          ? "text-[#1d1b2e] border-[#cfcbe0] border-dashed"
                          : isLightCanvas
                          ? isPrismPulse
                            ? "text-[#4a5568] border-stone-200"
                            : "text-stone-600 border-stone-200"
                          : "text-stone-300 border-stone-800/60"
                      }`}
                    >
                      "{verse.meaning}"
                    </p>
                  )}
                </div>

                <div
                  className={`pt-3 border-t flex items-center justify-between text-xs ${
                    isLight ? "border-[#efedf6]" : isLightCanvas ? "border-stone-200" : "border-stone-800"
                  }`}
                >
                  <span className="text-[11px] opacity-60 font-mono">sutrasparsh.com</span>
                  <button
                    onClick={() => handleCopyWisdomCard(verse)}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-500 hover:bg-amber-500/30 text-xs font-semibold transition-all"
                  >
                    {copiedCardId === verse.id ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Copied Card!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Quote Card</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
