import React from "react";
import { Bookmark, BookmarkCheck, Volume2, ArrowRight, Compass } from "lucide-react";
import type { ContentItem } from "../types";
import { recitationEngine } from "../utils/recitationEngine";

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
  const handleListen = (e: React.MouseEvent) => {
    e.stopPropagation();
    recitationEngine.play(item.id, item.body, 0.85);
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
      className="group pc-card pc-card-hover p-5 sm:p-6 cursor-pointer flex flex-col justify-between animate-sacred-stagger"
    >
      <div>
        {/* Top Metadata Row & Quick Actions */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="pc-tag">{cleanAuthor}</span>
            {category && (
              <span className="text-[11px] font-semibold opacity-70">{category}</span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleListen}
              title="Listen to verse recitation"
              aria-label="Listen to verse recitation"
              className="w-8 h-8 rounded-full bg-[var(--pc-p2)] hover:brightness-95 flex items-center justify-center transition-all cursor-pointer border-0 text-[var(--pc-ink)]"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleBookmark(item.id, item.title);
              }}
              title={isBookmarked ? "Remove Bookmark" : "Bookmark Verse"}
              aria-label={isBookmarked ? "Remove Bookmark" : "Bookmark Verse"}
              className="w-8 h-8 rounded-full bg-[var(--pc-p2)] hover:brightness-95 flex items-center justify-center transition-all cursor-pointer border-0 text-[var(--pc-ink)]"
            >
              {isBookmarked ? (
                <BookmarkCheck className="w-4 h-4 text-[#d9472b]" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Title */}
        <h3 className="pc-display text-lg leading-snug group-hover:text-[#d9472b] transition-colors mb-0.5">
          {item.title}
        </h3>
        {item.subtitle && (
          <p className="text-xs italic opacity-75 mb-3">{item.subtitle}</p>
        )}

        {/* Sanskrit Devanagari Inset Paper Sheet */}
        <div className="rounded-2xl px-4 sm:px-5 py-4 min-h-[118px] flex flex-col justify-center bg-[var(--pc-paper)] border border-[var(--pc-edge)] mb-3.5">
          <div className="pc-deva pc-shloka-deva text-[19px] sm:text-[21px] leading-[1.75] font-bold text-center whitespace-pre-line select-text">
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
      <div className="pt-3 border-t border-dashed border-[var(--pc-edge)] flex items-center justify-between gap-2 text-xs">
        <button
          id={`btn-verse-journey-${item.id}`}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onOpenJourney) {
              onOpenJourney(item);
            }
          }}
          className="inline-flex items-center gap-1.5 font-semibold opacity-75 hover:opacity-100 hover:text-[#d9472b] transition-colors cursor-pointer bg-transparent border-0 p-0"
          title="Open My Journey Sanctuary"
        >
          <Compass className="w-3.5 h-3.5 text-[#2a8a8c]" />
          <span>Journey</span>
        </button>

        <button
          id={`btn-explore-verse-${item.id}`}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(item);
          }}
          className="inline-flex items-center gap-1 font-bold text-[#d9472b] group-hover:translate-x-0.5 transition-transform cursor-pointer bg-transparent border-0 p-0"
        >
          <span>Read &amp; Reflect</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const VerseCard = React.memo(VerseCardComponent);
