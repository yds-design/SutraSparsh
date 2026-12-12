import React from "react";
import { Sparkles, Layers } from "lucide-react";

import type { DetailedVerse } from "../../../data/scriptureCorpus";
import type { ContentItem } from "../../../types";

interface LookCloserBannerProps {
  onOpenLookCloser: (verse?: DetailedVerse | ContentItem) => void;
  onOpenExplorer: () => void;
  currentVerse?: DetailedVerse | ContentItem;
  theme?: string;
}

export const LookCloserBanner: React.FC<LookCloserBannerProps> = ({
  onOpenLookCloser,
  onOpenExplorer,
  currentVerse,
  theme = "light",
}) => {
  const isLight = theme === "light";

  return (
    <div
      id="look-closer-feature-card"
      className="pc-card relative overflow-hidden p-6 sm:p-8 transition-all duration-300"
    >
      {/* Subtle Paper-Cut Corner Arch Accent */}
      <div
        className="absolute -top-12 -right-12 w-52 h-52 rounded-full pointer-events-none opacity-25"
        style={{
          background: isLight
            ? "radial-gradient(circle, #f2a33a 0%, transparent 70%)"
            : "radial-gradient(circle, #f2a33a 0%, transparent 70%)",
        }}
      />

      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          {/* Eyebrow & Category Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="pc-tag inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>SutraSparsh Discovery</span>
            </span>
            <span className="text-xs font-semibold text-[var(--pc-ink-soft)]">
              • Look Closer Experience
            </span>
          </div>

          {/* Primary Heading */}
          <h3 className="pc-display text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[var(--pc-ink)]">
            Don't just read the translation.{" "}
            <span
              className="italic font-semibold"
              style={{ color: isLight ? "#c66b14" : "#f2a33a" }}
            >
              Explore the word.
            </span>
          </h3>

          {/* Body Copy */}
          <p className="text-sm leading-relaxed text-[var(--pc-ink-soft)]">
            A translation tells you what a sentence means. But sometimes, the words tell you much more. Tap individual Sanskrit words to unlock their roots, Sandhi synthesis, grammatical cases, and scriptural occurrences.
          </p>

          {/* Mini Interactive Cut-Paper Sandhi Breakdown */}
          <div className="pt-1 flex flex-wrap items-center gap-2 text-xs">
            <span className="pc-deva font-bold px-3.5 py-1 rounded-full border-2 border-[var(--pc-edge)] bg-[var(--pc-indigo)] text-[#f8f1df] shadow-[0_2px_0_rgba(30,26,54,0.3)]">
              कर्मण्येवाधिकारस्ते
            </span>
            <span
              className="font-black"
              style={{ color: isLight ? "#c66b14" : "#f2a33a" }}
            >
              →
            </span>
            {["कर्मणि", "एव", "अधिकारः", "ते"].map((word, idx) => (
              <React.Fragment key={word}>
                {idx > 0 && <span className="text-[var(--pc-ink-soft)] font-bold">+</span>}
                <span className="pc-deva font-semibold px-3 py-0.5 rounded-full border border-[var(--pc-edge)] bg-[var(--pc-paper)] text-[var(--pc-ink)]">
                  {word}
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Action CTAs */}
        <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={() => {
              onOpenLookCloser(currentVerse);
            }}
            className="pc-btn w-full sm:w-auto px-6 py-3 text-xs sm:text-sm flex items-center justify-center space-x-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Launch "Look Closer"</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenExplorer();
            }}
            className="pc-btn-secondary w-full sm:w-auto px-6 py-2.5 text-xs flex items-center justify-center space-x-2"
          >
            <Layers className="w-4 h-4" style={{ color: isLight ? "#c66b14" : "#f2a33a" }} />
            <span>Browse Word Explorer</span>
          </button>
        </div>
      </div>
    </div>
  );
};
