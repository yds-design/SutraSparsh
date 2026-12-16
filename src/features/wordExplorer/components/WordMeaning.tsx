import React from "react";
import { BookOpen, Compass, Feather, Languages } from "lucide-react";
import type { SanskritWord } from "../types/wordExplorer.types";

interface WordMeaningProps {
  word: SanskritWord;
  isLight?: boolean;
}

export const WordMeaning: React.FC<WordMeaningProps> = ({ word, isLight = false }) => {
  const accentText = isLight ? "text-[#9a5408]" : "text-[#f6c453]";
  const hindiMeaning =
    word.meaningHi ||
    word.meanings?.find((m) => m.language.toLowerCase() === "hindi")?.text;

  return (
    <div className="space-y-3.5">
      {/* Bilingual Hindi + English General Meaning */}
      <div className="space-y-1.5">
        <div className={`flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.1em] ${accentText}`}>
          <BookOpen className="w-3.5 h-3.5" />
          <span>Word Meaning • शब्दार्थ</span>
        </div>
        <div className="pc-card bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] rounded-2xl p-3.5 sm:p-4 space-y-2.5 text-[var(--pc-ink)]">
          <p className="leading-relaxed text-sm font-semibold">{word.generalMeaning}</p>
          {hindiMeaning && (
            <div className="pt-2 border-t border-dashed border-[var(--pc-edge)]/80 flex items-start gap-2">
              <Languages className={`w-4 h-4 shrink-0 mt-0.5 ${accentText}`} />
              <p className="font-devanagari text-sm sm:text-[15px] leading-[1.85] font-medium text-[var(--pc-ink)]">
                <span className={`font-bold mr-1.5 ${accentText}`}>हिन्दी:</span>
                {hindiMeaning}
              </p>
            </div>
          )}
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

