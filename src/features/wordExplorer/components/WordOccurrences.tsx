import React from "react";
import { BookMarked } from "lucide-react";
import type { WordOccurrence } from "../types/wordExplorer.types";

interface WordOccurrencesProps {
  occurrences?: WordOccurrence[];
  wordSurface: string;
  isLight?: boolean;
}

export const WordOccurrences: React.FC<WordOccurrencesProps> = ({
  occurrences,
  wordSurface: _wordSurface,
  isLight = false,
}) => {
  const accentText = isLight ? "text-[#9a5408]" : "text-[#f6c453]";

  if (!occurrences || occurrences.length === 0) {
    return (
      <div className="pc-card bg-[var(--pc-paper)] border-2 border-dashed border-[var(--pc-edge)] text-center py-6 px-4 text-xs italic text-[var(--pc-ink-soft)]">
        Corpus cross-references across the Upanishads and Patanjali Yoga Sutras are being catalogued.
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <div className={`flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.1em] ${accentText}`}>
        <BookMarked className="w-4 h-4" />
        <span>Sacred Corpus Occurrences ({occurrences.length})</span>
      </div>

      <div className="space-y-3">
        {occurrences.map((occ) => (
          <div
            key={occ.id}
            className="pc-card pc-card-hover bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] rounded-2xl p-4 sm:p-5 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-xs font-extrabold ${accentText}`}>
                {occ.scripture} • {occ.chapterVerse}
              </span>
              <span className="pc-tag !text-[10px]">Canonical Verse</span>
            </div>

            <p className="pc-deva font-sanskrit text-base sm:text-lg font-bold whitespace-pre-line leading-relaxed text-[var(--pc-ink)]">
              {occ.verseSnippet}
            </p>

            <p className="text-xs sm:text-sm italic font-serif pt-2 border-t-2 border-dashed border-[var(--pc-edge)] text-[var(--pc-ink-soft)]">
              “{occ.translationSnippet}”
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
