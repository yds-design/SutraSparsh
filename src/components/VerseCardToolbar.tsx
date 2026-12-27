import React from "react";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Minus,
  Plus,
} from "lucide-react";

export type VerseTextScaleLevel = "normal" | "large" | "xlarge";

export interface VerseCardToolbarProps {
  /** Whether the verse text was recently copied to clipboard */
  isCopied: boolean;
  /** Copy formatted verse text & share URL */
  onCopy: () => void;
  /** Whether the verse is currently bookmarked */
  isBookmarked: boolean;
  /** Toggle bookmark state (syncs localStorage + bottom dock Saved badge) */
  onToggleBookmark: () => void;
  /** Active font scale tier */
  textScale: VerseTextScaleLevel;
  /** Step font scale down (-1) or up (+1) */
  onStepTextScale: (delta: -1 | 1) => void;
  /** Cycle font scale A → A+ → A++ → A */
  onCycleTextScale: () => void;
  /** Day offset relative to today (0 = Today, +3 = +3d, -1 = Prev, etc.) */
  dateOffset: number;
  /** Step to previous, today (0), or next day verse */
  onStepOffset: (nextOffset: number) => void;
  /** Optional Hindi/English UI hint */
  meaningLang?: "en" | "hi";
}

/**
 * VerseCardToolbar — Single Source of Truth (SSOT) anti-clipping action toolbar.
 *
 * Responsive Layout Architecture:
 * - Extra-Small / Mobile (< 640px): Split into 2 balanced rows spanning 100% card width:
 *     Row 1: [Copy] [Save / Saved]  (flex-1 min-w-0 h-9; compact at 320px–359px)
 *     Row 2: [- A+ +]  (left)   |   [< +3d >]  (right, tabular-nums font-mono)
 * - Tablet / Desktop (>= 640px): Unified single horizontal row (flex items-center justify-between gap-2).
 *
 * Accessibility:
 * - Every interactive control carries `.pc-touch-target` (or >= 44px bounds) so tap envelopes
 *   always satisfy WCAG 2.1 AA (>= 44x44px) without bloating compact mobile visual height.
 * - Zero rigid fixed pixel widths that clip on 320px–412px viewports.
 */
export const VerseCardToolbar: React.FC<VerseCardToolbarProps> = ({
  isCopied,
  onCopy,
  isBookmarked,
  onToggleBookmark,
  textScale,
  onStepTextScale,
  onCycleTextScale,
  dateOffset,
  onStepOffset,
  meaningLang = "en",
}) => {
  const dayLabel =
    dateOffset === 0
      ? meaningLang === "hi"
        ? "आज"
        : "Today"
      : dateOffset === -1
      ? meaningLang === "hi"
        ? "कल"
        : "Prev"
      : dateOffset === 1
      ? meaningLang === "hi"
        ? "अगला"
        : "Next"
      : dateOffset > 0
      ? `+${dateOffset}d`
      : `${dateOffset}d`;

  const fontLabel =
    textScale === "xlarge" ? "A++" : textScale === "large" ? "A+" : "A";

  return (
    <div
      id="hero-shloka-toolbar"
      className="relative hover:z-50 focus-within:z-50 w-full max-w-full min-w-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-2"
    >
      {/* Row 1 (Mobile) / Left Cluster (sm+): Canonical Copy & Save/Bookmark actions (SSOT) */}
      <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
        <button
          id="hero-shloka-copy-share-btn"
          type="button"
          onClick={onCopy}
          aria-label={
            isCopied
              ? "Verse copied to clipboard"
              : "Copy formatted verse to clipboard"
          }
          aria-pressed={isCopied}
          title={isCopied ? "Copied!" : "Copy formatted verse text"}
          className={`pc-verse-header-btn pc-touch-target flex-1 sm:flex-initial min-w-0 h-9 sm:h-[40px] px-2.5 sm:px-3 text-xs font-bold cursor-pointer whitespace-nowrap ${
            isCopied ? "pc-copied-active" : ""
          }`}
        >
          {isCopied ? (
            <>
              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {meaningLang === "hi" ? "कॉपी हुआ" : "Copied"}
              </span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {meaningLang === "hi" ? "कॉपी" : "Copy"}
              </span>
            </>
          )}
        </button>

        <button
          id="hero-shloka-bookmark-btn"
          type="button"
          onClick={onToggleBookmark}
          aria-label={
            isBookmarked ? "Remove verse bookmark" : "Bookmark this verse"
          }
          aria-pressed={isBookmarked}
          data-bookmarked={isBookmarked ? "true" : "false"}
          title={isBookmarked ? "Saved to bookmarks" : "Bookmark verse"}
          className={`pc-verse-header-btn pc-touch-target flex-1 sm:flex-initial min-w-0 h-9 sm:h-[40px] px-2.5 sm:px-3 text-xs font-bold cursor-pointer whitespace-nowrap ${
            isBookmarked ? "pc-bookmark-active" : ""
          }`}
        >
          {isBookmarked ? (
            <>
              <BookmarkCheck
                className="w-3.5 h-3.5 fill-current shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">
                {meaningLang === "hi" ? "सहेजा" : "Saved"}
              </span>
            </>
          ) : (
            <>
              <Bookmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {meaningLang === "hi" ? "सहेजें" : "Save"}
              </span>
            </>
          )}
        </button>
      </div>

      {/* Row 2 (Mobile) / Right Cluster (sm+): Compact Font Scaler + Day/Streak Stepper */}
      <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 w-full sm:w-auto min-w-0">
        {/* Segmented Font Size Controller (- A/A+/A++ +) — max height 34px on mobile */}
        <div
          className="inline-flex items-center gap-0.5 bg-[var(--pc-paper)] rounded-full p-0.5 border border-[var(--pc-edge)] shrink-0 h-[34px] sm:h-[38px]"
          role="group"
          aria-label="Font size"
        >
          <button
            type="button"
            id="shloka-font-decrease"
            onClick={() => onStepTextScale(-1)}
            disabled={textScale === "normal"}
            aria-label="Decrease font size"
            data-tooltip="Smaller"
            title="Decrease font size"
            className="pc-mobile-tip pc-touch-target-y w-7 max-[359px]:w-6 sm:w-8 h-[28px] sm:h-[32px] rounded-full flex items-center justify-center bg-transparent border-0 text-[var(--pc-ink)] hover:bg-[var(--pc-p2)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            id="shloka-font-toggle"
            onClick={onCycleTextScale}
            aria-label={`Font size: ${textScale}. Tap to cycle.`}
            title={`Font size: ${textScale} (tap to cycle)`}
            className="pc-touch-target-y min-w-[30px] max-[359px]:min-w-[26px] sm:min-w-[34px] h-[28px] sm:h-[32px] px-1.5 max-[359px]:px-1 sm:px-2 rounded-full bg-[var(--pc-saf)] text-[#2a1305] text-[11px] sm:text-xs font-extrabold border-0 cursor-pointer whitespace-nowrap transition-transform active:scale-95 tabular-nums"
          >
            {fontLabel}
          </button>
          <button
            type="button"
            id="shloka-font-increase"
            onClick={() => onStepTextScale(1)}
            disabled={textScale === "xlarge"}
            aria-label="Increase font size"
            data-tooltip="Larger"
            title="Increase font size"
            className="pc-mobile-tip pc-touch-target-y w-7 max-[359px]:w-6 sm:w-8 h-[28px] sm:h-[32px] rounded-full flex items-center justify-center bg-transparent border-0 text-[var(--pc-ink)] hover:bg-[var(--pc-p2)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Contextual Day / Offset Stepper (< Today / +3d >) with tabular-nums */}
        <div
          className="inline-flex items-center gap-0.5 bg-[var(--pc-paper)] px-0.5 py-0.5 rounded-full border border-[var(--pc-edge)] shrink-0 h-[34px] sm:h-[38px]"
          role="group"
          aria-label="Daily verse navigation"
        >
          <button
            type="button"
            id="shloka-prev-day-btn"
            onClick={() => onStepOffset(dateOffset - 1)}
            aria-label="Previous day verse"
            className="pc-touch-target-y w-7 max-[359px]:w-6 sm:w-8 h-[28px] sm:h-[32px] rounded-full hover:bg-[var(--pc-p2)] flex items-center justify-center cursor-pointer transition-all bg-transparent border-0 text-[var(--pc-ink)]"
          >
            <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            id="shloka-today-btn"
            onClick={() => onStepOffset(0)}
            aria-label={
              dateOffset === 0
                ? "Showing today's verse"
                : `Jump back to today (currently ${dayLabel})`
            }
            className="pc-touch-target-y px-1.5 sm:px-2.5 h-[28px] sm:h-[32px] rounded-full text-[11px] sm:text-xs font-bold font-mono tabular-nums cursor-pointer hover:bg-[var(--pc-p2)] bg-transparent border-0 text-[var(--pc-ink)] min-w-[40px] max-[359px]:min-w-[34px] sm:min-w-[52px] whitespace-nowrap"
          >
            {dayLabel}
          </button>
          <button
            type="button"
            id="shloka-next-day-btn"
            onClick={() => onStepOffset(dateOffset + 1)}
            aria-label="Next day verse"
            className="pc-touch-target-y w-7 max-[359px]:w-6 sm:w-8 h-[28px] sm:h-[32px] rounded-full hover:bg-[var(--pc-p2)] flex items-center justify-center cursor-pointer transition-all bg-transparent border-0 text-[var(--pc-ink)]"
          >
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
