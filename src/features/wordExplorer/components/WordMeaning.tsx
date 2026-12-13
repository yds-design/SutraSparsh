import React from "react";
import { BookOpen, Compass, Feather } from "lucide-react";
import type { SanskritWord } from "../types/wordExplorer.types";

interface WordMeaningProps {
  word: SanskritWord;
  isLight?: boolean;
}

export const WordMeaning: React.FC<WordMeaningProps> = ({ word, isLight = false }) => {
  const accentText = isLight ? "text-[#9a5408]" : "text-[#f6c453]";

  return (
    <div className="space-y-3.5">
      {/* General Meaning */}
      <div className="space-y-1.5">
        <div className={`flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.1em] ${accentText}`}>
          <BookOpen className="w-3.5 h-3.5" />
          <span>General Lexical Meaning • शब्दार्थ</span>
        </div>
        <div className="pc-card bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] rounded-2xl p-3.5 sm:p-4 leading-relaxed text-xs sm:text-sm font-semibold text-[var(--pc-ink)]">
          {word.generalMeaning}
        </div>
      </div>

      {/* Contextual Meaning in this Verse (FR-07) */}
      {word.contextMeaning && (
        <div className="space-y-1.5">
          <div className={`flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.1em] ${accentText}`}>
            <Compass className="w-3.5 h-3.5" />
            <span>Meaning in This Verse • प्रकृत-भावार्थ</span>
          </div>
          <div className="pc-card pc-stack bg-[var(--pc-paper)] border-2 border-[var(--pc-saf)]/70 rounded-2xl p-3.5 sm:p-4 leading-relaxed text-xs sm:text-sm text-[var(--pc-ink)]">
            <p className="italic font-serif font-medium">{word.contextMeaning}</p>
          </div>
        </div>
      )}

      {/* Philosophical commentary note */}
      {word.philosophicalNote && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.1em] text-[var(--pc-ink-soft)]">
            <Feather className={`w-3.5 h-3.5 ${accentText}`} />
            <span>Philosophical Depth • दार्शनिक तात्पर्य</span>
          </div>
          <div className="rounded-2xl p-3 sm:p-3.5 leading-relaxed text-[11.5px] sm:text-xs bg-[var(--pc-paper)] border-2 border-dashed border-[var(--pc-edge)] text-[var(--pc-ink-soft)]">
            {word.philosophicalNote}
          </div>
        </div>
      )}
    </div>
  );
};
