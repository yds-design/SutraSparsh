import React, { useState } from "react";
import {
  Search,
  Mic,
  Bookmark,
  BookmarkCheck,
  Volume2,
  ArrowRight,
  X,
} from "lucide-react";
import type { ContentItem } from "../types";
import { soundEngine } from "../utils/audio";
import { matchesSanskritQuery } from "../utils/sanskritSearch";

interface SearchViewProps {
  verses: ContentItem[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  selectedTradition: string;
  setSelectedTradition: (tradition: string) => void;
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  onOpenVerseModal: (verse: ContentItem) => void;
  theme?: "sandstone" | "amethyst" | "light" | "festival" | "golden-hour" | "prism-pulse";
}

const RECENT_TAGS = ["karma", "gita", "peace", "dharma", "chitta"];

const TRENDING_TODAY = [
  {
    rank: 1,
    title: "Nishkama Karma & Gita 2.47",
    subtitle: "Verse · Action without clinging",
    query: "karma",
  },
  {
    rank: 2,
    title: "Stilling the fluctuations of mind",
    subtitle: "Yoga Sutra · Chitta vritti nirodha",
    query: "chitta",
  },
  {
    rank: 3,
    title: "Equanimity & inner peace",
    subtitle: "Contemplation · Samatvam yoga ucyate",
    query: "peace",
  },
];

const TRADITIONS = ["All", "Bhagavad Gita", "Patanjali", "Upanishads", "Vedas"];
const CATEGORIES = [
  "All",
  "Karma Yoga",
  "Raja Yoga",
  "Mind & Meditation",
  "Jnana / Vedanta",
  "Vedic Chants",
];

function highlightMatch(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q || !text) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="pc-mark">{text.slice(idx, idx + q.length)}</mark>
      {text.slice(idx + q.length)}
    </>
  );
}

function getBadgeStyle(source: string): { glyph: string; color: string } {
  const lower = source.toLowerCase();
  if (lower.includes("gita")) return { glyph: "ग", color: "#2a8a8c" };
  if (lower.includes("yoga") || lower.includes("patanjali")) return { glyph: "यो", color: "#27306b" };
  if (lower.includes("upanishad")) return { glyph: "उ", color: "#3f8f4a" };
  if (lower.includes("veda") || lower.includes("mantra")) return { glyph: "ॐ", color: "#f2a33a" };
  return { glyph: "श", color: "#d9472b" };
}

export const SearchView: React.FC<SearchViewProps> = ({
  verses,
  searchTerm,
  setSearchTerm,
  selectedTradition,
  setSelectedTradition,
  selectedCategory,
  setSelectedCategory,
  bookmarks,
  onToggleBookmark,
  onOpenVerseModal,
}) => {
  const [queryError, setQueryError] = useState<string | null>(null);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);

  const handleSearchInputChange = (rawVal: string) => {
    if (/[<>]/.test(rawVal)) {
      setQueryError("Angle brackets (<, >) are not supported in scripture queries.");
      setSearchTerm(rawVal.replace(/[<>]/g, ""));
      return;
    }
    if (rawVal.length > 160) {
      setQueryError("Search query trimmed to the 160-character maximum.");
      setSearchTerm(rawVal.slice(0, 160));
      return;
    }
    setQueryError(null);
    setSearchTerm(rawVal);
  };

  const handleVoiceSearch = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceStatus("Voice dictation is unavailable in this browser. Type a keyword above.");
      setTimeout(() => setVoiceStatus(null), 3500);
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = "en-IN";
      rec.interimResults = false;
      setVoiceStatus("Listening… speak a verse or concept");
      rec.onresult = (event: any) => {
        const transcript = event?.results?.[0]?.[0]?.transcript || "";
        if (transcript) {
          handleSearchInputChange(transcript);
        }
        setVoiceStatus(null);
      };
      rec.onerror = () => setVoiceStatus(null);
      rec.onend = () => setVoiceStatus(null);
      rec.start();
    } catch {
      setVoiceStatus(null);
    }
  };

  const filteredVerses = verses.filter((v) => {
    if (!v) return false;
    const authorStr = (v.metadata?.author || (v as any).source || v.title || "").toLowerCase();
    const categoryStr = (v.metadata?.category || (v as any).category || "").toLowerCase();
    const tagsList = Array.isArray(v.metadata?.tags) ? v.metadata.tags : [];

    const matchesTradition =
      selectedTradition === "All" ||
      authorStr.includes(selectedTradition.toLowerCase()) ||
      (v.title && v.title.toLowerCase().includes(selectedTradition.toLowerCase()));

    const matchesCategory =
      selectedCategory === "All" || categoryStr === selectedCategory.toLowerCase();

    const matchesSearch =
      !searchTerm.trim() ||
      matchesSanskritQuery(v.title || "", searchTerm) ||
      matchesSanskritQuery(v.body || "", searchTerm) ||
      (v.transliteration && matchesSanskritQuery(v.transliteration, searchTerm)) ||
      (v.meaning && matchesSanskritQuery(v.meaning, searchTerm)) ||
      tagsList.some((t) => matchesSanskritQuery(t, searchTerm));

    const matchesBookmarked = !showBookmarkedOnly || bookmarks.includes(v.id);

    return matchesTradition && matchesCategory && matchesSearch && matchesBookmarked;
  });

  const hasActiveFilter =
    Boolean(searchTerm.trim()) ||
    selectedTradition !== "All" ||
    selectedCategory !== "All" ||
    showBookmarkedOnly;

  const handlePlayChime = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundEngine.playTempleBell(220);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="space-y-1">
        <div className="pc-eyebrow">Intent-Driven Discovery · ज्ञान खोज</div>
        <h1 className="pc-display text-3xl sm:text-4xl leading-tight">Search</h1>
        <p className="text-xs sm:text-sm opacity-75">
          Search sacred scriptures by Devanagari, IAST transliteration, or English philosophical
          terms.
        </p>
      </div>

      {/* Paper-Cut Search Pill with Pulsing Saffron Mic */}
      <div className="space-y-2">
        <div className="pc-pill pl-4 pr-2 py-1.5">
          <Search aria-hidden="true" className="w-5 h-5 opacity-75 shrink-0" />
          <input
            type="text"
            value={searchTerm}
            maxLength={161}
            aria-label="Search Sanskrit shlokas or keywords"
            aria-invalid={!!queryError}
            aria-describedby="search-validation-hint"
            onChange={(e) => handleSearchInputChange(e.target.value)}
            placeholder="Try: karma, peace, gita, chitta, dharma..."
            className="flex-1 bg-transparent border-0 outline-none text-[15px] py-2 min-w-0 placeholder:opacity-60"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setQueryError(null);
                setSearchTerm("");
              }}
              aria-label="Clear search query"
              className="w-11 h-11 rounded-full bg-[var(--pc-p2)] hover:brightness-95 flex items-center justify-center cursor-pointer border-0 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleVoiceSearch}
            aria-label="Voice search"
            title="Speak a search term"
            className="w-11 h-11 rounded-full bg-[#f2a33a] text-[#2a1305] border-0 flex items-center justify-center shrink-0 cursor-pointer pc-mic-pulse"
          >
            <Mic className="w-4 h-4" />
          </button>
        </div>

        <div id="search-validation-hint" className="flex items-center justify-between px-3 text-[11px]">
          {queryError ? (
            <span role="alert" className="text-[#d9472b] font-bold">
              {queryError}
            </span>
          ) : voiceStatus ? (
            <span className="text-[#2a8a8c] font-semibold">{voiceStatus}</span>
          ) : (
            <span className="opacity-70">
              Supports Devanagari, IAST, and English philosophical terms
            </span>
          )}
          <span className="font-mono opacity-65 tabular-nums">{searchTerm.length}/160</span>
        </div>
      </div>

      {/* Paper-Cut Filter Chips: Tradition & Category */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 overflow-x-auto py-1 px-0.5">
          <span className="text-xs font-bold opacity-75 shrink-0">Tradition:</span>
          {TRADITIONS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSelectedTradition(t)}
              data-testid={`search-tradition-${t.toLowerCase().replace(/\s+/g, "-")}`}
              className={`pc-chip !min-h-[44px] ${selectedTradition === t ? "pc-chip-on" : ""}`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto py-1 px-0.5">
          <span className="text-xs font-bold opacity-75 shrink-0">Category:</span>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCategory(c)}
              data-testid={`search-category-${c.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              className={`pc-chip !text-xs !py-2 !min-h-[44px] ${
                selectedCategory === c ? "pc-chip-on" : ""
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Quick-Filter Toggle: Bookmarked Verses Only */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-dashed border-[var(--pc-edge)]">
          <div className="flex items-center gap-2 py-1 px-0.5">
            <span className="text-xs font-bold opacity-75 shrink-0">Quick Filter:</span>
            <button
              type="button"
              id="search-bookmarked-filter-toggle"
              data-testid="search-bookmarked-filter-toggle"
              aria-pressed={showBookmarkedOnly}
              onClick={() => setShowBookmarkedOnly((prev) => !prev)}
              className={`pc-chip !text-xs !py-2 !min-h-[44px] inline-flex items-center gap-1.5 transition-all ${
                showBookmarkedOnly
                  ? "!bg-[#d9472b] !text-[#fffaf0] !shadow-[0_3px_0_#a8341d]"
                  : "border border-[var(--pc-edge)]"
              }`}
            >
              {showBookmarkedOnly ? (
                <BookmarkCheck className="w-4 h-4" />
              ) : (
                <Bookmark className="w-4 h-4 text-[#d9472b]" />
              )}
              <span>Bookmarked Only</span>
              <span
                className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums ${
                  showBookmarkedOnly
                    ? "bg-white/20 text-white"
                    : "bg-[var(--pc-p2)] text-[var(--pc-ink)]"
                }`}
              >
                {bookmarks.length}
              </span>
            </button>
          </div>
          {showBookmarkedOnly && (
            <span className="text-[11px] font-semibold text-[#d9472b]">
              Showing saved verses only
            </span>
          )}
        </div>
      </div>

      {/* Empty-Query Discovery: Recent Ribbon Tags + Trending Today */}
      {!hasActiveFilter && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-1">
          <div className="md:col-span-5 pc-card p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div>
                <h2 className="pc-display text-xl">Recent</h2>
                <p className="text-[11px] opacity-70 mt-0.5">Suggested Contemplation Queries</p>
              </div>
              <div className="flex flex-wrap gap-2 py-1 px-0.5">
                {RECENT_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSearchTerm(tag)}
                    className="pc-tag min-h-[38px] !py-2 !px-4 !text-xs border-0 cursor-pointer hover:brightness-95 transition-all"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t-2 border-dashed border-[var(--pc-edge)] space-y-2">
              <div className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[var(--pc-ink-soft)]">
                Sacred Roots &amp; Themes · मूल विषय
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { deva: "धर्म", label: "Dharma", q: "dharma" },
                  { deva: "योग", label: "Yoga", q: "yoga" },
                  { deva: "शान्ति", label: "Shanti", q: "peace" },
                  { deva: "भक्ति", label: "Bhakti", q: "devotion" },
                  { deva: "आत्मन्", label: "Atman", q: "self" },
                ].map((root) => (
                  <button
                    key={root.q}
                    type="button"
                    onClick={() => setSearchTerm(root.q)}
                    className="px-2.5 py-1 rounded-full bg-[var(--pc-paper)] hover:bg-[var(--pc-saf)]/25 border border-[var(--pc-edge)] text-xs font-semibold text-[var(--pc-ink)] inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <span className="pc-deva font-bold text-[#d9472b]">{root.deva}</span>
                    <span className="opacity-80">{root.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="md:col-span-7 pc-card p-5 space-y-2">
            <h2 className="pc-display text-xl mb-1">Trending today</h2>
            {TRENDING_TODAY.map((item) => (
              <button
                key={item.rank}
                type="button"
                onClick={() => setSearchTerm(item.query)}
                className="w-full text-left flex items-center gap-3.5 py-2.5 border-b-2 border-dashed border-[var(--pc-edge)] last:border-b-0 hover:translate-x-1 transition-transform cursor-pointer bg-transparent border-x-0 border-t-0"
              >
                <span className="pc-display text-xl text-[#d9472b] w-6 shrink-0 tabular-nums">
                  {item.rank}
                </span>
                <div>
                  <div className="font-bold text-sm leading-snug">{item.title}</div>
                  <div className="text-xs opacity-70">{item.subtitle}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results Summary Bar */}
      <div className="flex items-center justify-between text-xs px-1">
        <span className="font-semibold opacity-75 tabular-nums">
          {filteredVerses.length} sacred {filteredVerses.length === 1 ? "verse" : "verses"}
        </span>
        {hasActiveFilter && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setSelectedTradition("All");
              setSelectedCategory("All");
              setShowBookmarkedOnly(false);
            }}
            className="font-bold text-[#d9472b] hover:underline cursor-pointer bg-transparent border-0 p-0"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Live Highlighted Paper-Cut Search Results */}
      {filteredVerses.length === 0 ? (
        <div className="pc-card p-10 text-center space-y-3">
          <div className="pc-display text-xl">
            {showBookmarkedOnly
              ? searchTerm.trim()
                ? `No bookmarked verses match “${searchTerm}”.`
                : "No bookmarked verses match these filters yet."
              : `Nothing yet for “${searchTerm}”.`}
          </div>
          <p className="text-xs opacity-75">
            {showBookmarkedOnly
              ? "Tap the bookmark icon on any verse to save it, or turn off the Bookmarked Only filter."
              : "Try searching for “karma”, “gita”, “peace”, or “chitta”."}
          </p>
          {showBookmarkedOnly && (
            <button
              type="button"
              onClick={() => setShowBookmarkedOnly(false)}
              className="pc-btn !min-h-[36px] !py-1.5 !px-4 !text-xs mt-1"
            >
              Show All Verses
            </button>
          )}
        </div>
      ) : (
        <div
          key={`search-grid-${selectedTradition}-${selectedCategory}-${showBookmarkedOnly ? "bm" : "all"}`}
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          {filteredVerses.map((verse, idx) => {
            const isSaved = bookmarks.includes(verse.id);
            const cleanSource =
              verse.metadata?.source &&
              !["json", "production", "manual"].includes(verse.metadata.source.toLowerCase())
                ? verse.metadata.source
                : verse.metadata?.author &&
                  !["json", "production", "manual"].includes(verse.metadata.author.toLowerCase())
                ? verse.metadata.author
                : (verse.title || "").includes("Gita")
                ? "Bhagavad Gita"
                : (verse.title || "").includes("Yoga")
                ? "Patanjali Yoga Sutras"
                : "Scripture";
            const badge = getBadgeStyle(cleanSource);

            return (
              <div
                key={verse.id}
                onClick={() => onOpenVerseModal(verse)}
                style={{ "--stagger-index": Math.min(idx, 10) } as React.CSSProperties}
                className="group pc-card pc-card-hover p-4 sm:p-5 flex gap-3.5 cursor-pointer animate-sacred-stagger"
              >
                {/* Arched Devanagari Paper Icon Badge */}
                <div
                  className="w-10 h-12 rounded-t-[20px] rounded-b-[10px] text-white flex items-center justify-center pc-deva font-bold text-lg shrink-0 shadow-[0_3px_0_rgba(0,0,0,0.2)]"
                  style={{ backgroundColor: badge.color }}
                >
                  {badge.glyph}
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="pc-tag">
                        {verse.metadata?.category || (verse as any).category || "Verse"}
                      </span>
                      <span className="text-[11px] font-semibold opacity-70">{cleanSource}</span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={handlePlayChime}
                        aria-label="Play chime"
                        className="w-7 h-7 rounded-full bg-[var(--pc-p2)] flex items-center justify-center border-0 cursor-pointer text-[var(--pc-ink)]"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleBookmark(verse.id);
                        }}
                        aria-label={isSaved ? "Remove bookmark" : "Save verse"}
                        className="w-7 h-7 rounded-full bg-[var(--pc-p2)] flex items-center justify-center border-0 cursor-pointer text-[var(--pc-ink)]"
                      >
                        {isSaved ? (
                          <BookmarkCheck className="w-3.5 h-3.5 text-[#d9472b]" />
                        ) : (
                          <Bookmark className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <h3 className="pc-display text-base leading-snug group-hover:text-[#d9472b] transition-colors">
                    {highlightMatch(verse.title, searchTerm)}
                  </h3>

                  <div className="rounded-xl bg-[var(--pc-paper)]/75 border border-[var(--pc-edge)]/70 px-3.5 py-2.5 my-1">
                    <p className="pc-deva pc-shloka-deva text-[18px] sm:text-[19px] font-bold leading-[1.72] line-clamp-2">
                      {highlightMatch(verse.body, searchTerm)}
                    </p>
                  </div>

                  {verse.meaning && (
                    <p className="text-xs opacity-80 leading-relaxed line-clamp-2">
                      {highlightMatch(verse.meaning, searchTerm)}
                    </p>
                  )}

                  <div className="pt-1 flex items-center justify-end text-xs font-bold text-[#d9472b]">
                    <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      <span>Open verse</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
