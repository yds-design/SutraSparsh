import React, { useEffect, useRef, useState } from "react";
import { Bookmark, BookmarkCheck, Volume2, Pause, Loader2, ArrowRight, Compass, Copy, Check } from "lucide-react";
import type { ContentItem } from "../types";
import { recitationEngine, type RecitationState } from "../utils/recitationEngine";
import { copyVerseToClipboard } from "../utils/verseClipboard";

export interface VerseCardProps {
  item: ContentItem;
  isBookmarked: boolean;
  onToggleBookmark: (id: string, title?: string) => void;
  onSelect: (item: ContentItem) => void;
  onOpenJourney?: (item: ContentItem) => void;
  theme?: "sandstone" | "amethyst" | "light" | "festival" | "golden-hour" | "prism-pulse";
  staggerIndex?: number;
}

const VerseCardComponent: React.FC<VerseCardProps> = ({
  item,
  isBookmarked,
  onToggleBookmark,
  onSelect,
  onOpenJourney,
  staggerIndex = 0,
}) => {
  const [recState, setRecState] = useState<RecitationState>(() => recitationEngine.getState());
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return recitationEngine.subscribe(setRecState);
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const isThisPlaying = recState.isPlaying && recState.verseId === item.id;
  const isThisLoading = recState.isLoading && recState.verseId === item.id;

  const handleListen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isThisLoading) {
      recitationEngine.stop();
      return;
    }
    if (isThisPlaying) {
      recitationEngine.pause();
      return;
    }
    recitationEngine.play(item.id, item.body, 0.85);
  };

  const handleQuickCopyShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = await copyVerseToClipboard({
      id: item.id,
      title: item.title,
      sanskrit: verseBodyText,
      transliteration: item.transliteration,
      meaning: item.meaning,
      source: cleanAuthor,
      chapterName: item.subtitle,
    });
    if (res.ok) {
      setCopied(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const cleanAuthor =
    item.metadata?.author &&
    !["json", "production", "manual"].includes(item.metadata.author.toLowerCase())
      ? item.metadata.author
      : (item as any).source &&
        !["json", "production", "manual"].includes(String((item as any).source).toLowerCase())
      ? (item as any).source
      : (item.title || "").includes("Gita")
      ? "Bhagavad Gita"
      : (item.title || "").includes("Yoga")
      ? "Patanjali"
      : (item.title || "").includes("Upanishad")
      ? "Upanishads"
      : "Scripture";

  const category = item.metadata?.category || (item as any).category || "";

  const verseBodyText: string =
    (item.body as string) ||
    (item.metadata?.devanagari as string) ||
    ((item as any)?.sanskrit as string) ||
    "";
  const verseLines: string[] = verseBodyText.split("\n");

  return (
    <div
      id={`verse-card-${item.id}`}
      onClick={() => onSelect(item)}
      style={{ "--stagger-index": Math.min(staggerIndex, 10) } as React.CSSProperties}
      className="group pc-card pc-card-hover w-full max-w-full overflow-hidden p-4 sm:p-6 cursor-pointer flex flex-col justify-between animate-sacred-stagger"
    >
      <div className="min-w-0">
        {/* Top Metadata Row & Quick Actions (>=44px senior-accessible touch targets) */}
        <div className="flex items-start justify-between gap-2 mb-3 min-w-0">
          <div className="flex flex-wrap items-center gap-2 pt-1 min-w-0 flex-1">
            <span className="pc-tag max-w-full truncate">{cleanAuthor}</span>
            {category && (
              <span className="text-[11px] font-semibold opacity-80 line-clamp-1">{category}</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleListen}
              title={isThisPlaying ? "Pause verse recitation" : "Listen to verse recitation"}
              aria-label={isThisPlaying ? "Pause verse recitation" : "Listen to verse recitation"}
              aria-pressed={isThisPlaying}
              className={`pc-verse-header-btn pc-touch-target w-10 h-10 sm:w-11 sm:h-11 cursor-pointer ${
                isThisPlaying ? "pc-bookmark-active" : ""
              }`}
            >
              {isThisLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isThisPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <button
              id={`btn-copy-verse-${item.id}`}
              type="button"
              onClick={handleQuickCopyShare}
              title={copied ? "Copied verse to clipboard" : "Copy & share formatted verse"}
              aria-label={copied ? "Copied verse to clipboard" : "Copy and share formatted verse"}
              aria-pressed={copied}
              className={`pc-verse-header-btn pc-touch-target w-10 h-10 sm:w-11 sm:h-11 cursor-pointer ${
                copied ? "pc-copied-active" : ""
              }`}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
            <button
              id={`btn-bookmark-verse-${item.id}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleBookmark(item.id, item.title);
              }}
              title={isBookmarked ? "Remove Bookmark" : "Bookmark Verse"}
              aria-label={isBookmarked ? "Remove Bookmark" : "Bookmark Verse"}
              aria-pressed={isBookmarked}
              data-bookmarked={isBookmarked ? "true" : "false"}
              className={`pc-verse-header-btn pc-touch-target w-10 h-10 sm:w-11 sm:h-11 cursor-pointer ${
                isBookmarked ? "pc-bookmark-active" : ""
              }`}
            >
              {isBookmarked ? (
                <BookmarkCheck className="w-4 h-4 fill-current" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Title */}
        <h3 className="pc-display text-lg leading-snug group-hover:text-[#a8341d] transition-colors mb-0.5 min-w-0 break-words">
          {item.title}
        </h3>
        {item.subtitle && (
          <p className="text-xs italic opacity-80 mb-3 break-words">{item.subtitle}</p>
        )}

        {/* Sanskrit Devanagari Inset Paper Sheet */}
        <div className="rounded-2xl px-4 sm:px-5 py-4 min-h-[118px] flex flex-col justify-center bg-[var(--pc-paper)] border border-[var(--pc-edge)] mb-3.5">
          <div className="pc-deva pc-shloka-deva text-[19px] sm:text-[21px] leading-[1.78] font-bold text-center whitespace-pre-line select-text">
            {verseLines.map((line, idx) => (
              <span key={idx} className="block">
                {line}
              </span>
            ))}
          </div>
        </div>

        {/* Meaning Excerpt */}
        {item.meaning && (
          <p className="text-xs sm:text-[13px] opacity-85 leading-relaxed line-clamp-3 mb-4">
            {item.meaning}
          </p>
        )}
      </div>

      {/* Footer Explore & My Journey Actions */}
      <div className="pt-2.5 border-t border-dashed border-[var(--pc-edge)] flex items-center justify-between gap-2 text-xs">
        <button
          id={`btn-verse-journey-${item.id}`}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onOpenJourney) {
              onOpenJourney(item);
            }
          }}
          className="min-h-[40px] px-1.5 inline-flex items-center gap-1.5 font-semibold opacity-80 hover:opacity-100 hover:text-[#d9472b] transition-colors cursor-pointer bg-transparent border-0"
          title="Open My Journey Sanctuary"
        >
          <Compass className="w-4 h-4 text-[#2a8a8c]" />
          <span>Journey</span>
        </button>

        <button
          id={`btn-explore-verse-${item.id}`}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(item);
          }}
          className="min-h-[40px] px-1.5 inline-flex items-center gap-1 font-bold text-[#d9472b] group-hover:translate-x-0.5 transition-transform cursor-pointer bg-transparent border-0"
        >
          <span>Read &amp; Reflect</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export const VerseCard = React.memo(VerseCardComponent);
