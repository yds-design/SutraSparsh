import React from "react";
import { WordExplorerService } from "../services/wordExplorer.service";
import type { VerseToken } from "../types/wordExplorer.types";

interface InteractiveVerseTextProps {
  verseText: string;
  onSelectWord: (surface: string, token?: VerseToken) => void;
  selectedSurface?: string;
  className?: string;
}

export const InteractiveVerseText: React.FC<InteractiveVerseTextProps> = ({
  verseText,
  onSelectWord,
  selectedSurface,
  className = "",
}) => {
  const tokens = React.useMemo(() => {
    return WordExplorerService.tokenizeVerse(verseText);
  }, [verseText]);

  const cleanSelected = React.useMemo(() => {
    if (!selectedSurface) return "";
    return selectedSurface.replace(/[।॥,\.!\?;:\"\'\-–—\s]/g, "").toLowerCase();
  }, [selectedSurface]);

  return (
    <p
      className={`pc-deva pc-shloka-deva font-sanskrit text-[22px] sm:text-[27px] md:text-[30px] text-[var(--pc-ink)] leading-[1.85] whitespace-pre-line select-text ${className}`}
    >
      {tokens.map((token) => {
        if (!token.isWord) {
          return <span key={token.id}>{token.raw}</span>;
        }

        const cleanToken = token.cleaned.replace(/[।॥,\.!\?;:\"\'\-–—\s]/g, "").toLowerCase();
        const isSelected = Boolean(cleanSelected && cleanToken === cleanSelected);

        return (
          <button
            key={token.id}
            type="button"
            role="button"
            aria-pressed={isSelected}
            aria-label={`Sanskrit word: ${token.cleaned}${token.hasAnalysis ? " (Verified Paninian Analysis Available)" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              onSelectWord(token.cleaned, token);
            }}
            className={`group inline-block pc-deva font-sanskrit relative mx-1.5 my-1 px-3 py-1 rounded-xl cursor-pointer transition-all duration-200 text-left focus:outline-none focus:ring-2 focus:ring-[var(--pc-saf)] ${
              isSelected
                ? "bg-[var(--pc-saf)] text-[#2a1305] border-2 border-[var(--pc-saf-edge)] shadow-[0_3px_0_var(--pc-saf-edge)] font-bold scale-[1.04] z-10"
                : token.hasAnalysis
                ? "hover:bg-[var(--pc-p2)] hover:text-[var(--pc-ink)] hover:ring-2 hover:ring-[var(--pc-saf)]/60 hover:-translate-y-0.5 text-[var(--pc-ink)]"
                : "hover:bg-[var(--pc-p2)]/80 hover:text-[var(--pc-ink)] text-[var(--pc-ink)]/90"
            }`}
            title={`Explore Sanskrit word "${token.cleaned}" in Word Explorer`}
          >
            {token.raw}
            {isSelected && (
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#2a1305] ml-1.5 animate-pulse align-middle" />
            )}
            {/* Subtle indicator for words with indexed deep linguistic analysis */}
            {token.hasAnalysis && !isSelected && (
              <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[var(--pc-saf)] opacity-80 group-hover:opacity-100 group-hover:scale-125 transition-all" />
            )}
          </button>
        );
      })}
    </p>
  );
};
