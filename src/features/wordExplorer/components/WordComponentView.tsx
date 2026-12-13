import React from "react";
import { BookOpen, Compass } from "lucide-react";
import type { WordComponent } from "../types/wordExplorer.types";

interface WordComponentViewProps {
  component: WordComponent;
  isLight?: boolean;
}

export const WordComponentView: React.FC<WordComponentViewProps> = ({ component, isLight = false }) => {
  const accentText = isLight ? "text-[#9a5408]" : "text-[#f6c453]";

  return (
    <div className="pc-card bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] rounded-2xl p-4 sm:p-5 space-y-4">
      {/* Component Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-dashed border-[var(--pc-edge)] pb-3">
        <div>
          <span className="pc-eyebrow block !text-[10px]">
            Selected Component • घटक पद
          </span>
          <div className="flex flex-wrap items-baseline gap-2.5 mt-0.5">
            <h4 className="pc-deva font-sanskrit text-2xl sm:text-3xl font-bold text-[var(--pc-ink)]">
              {component.surfaceForm}
            </h4>
            <span className={`font-serif italic font-semibold text-base ${accentText}`}>
              {component.transliteration}
            </span>
          </div>
        </div>

        {component.type && (
          <span className="pc-tag">{component.type}</span>
        )}
      </div>

      {/* Component Meaning */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 text-[var(--pc-ink-soft)]">
          <BookOpen className={`w-3.5 h-3.5 ${accentText}`} />
          <span>Linguistic Meaning</span>
        </span>
        <p className="text-sm sm:text-base font-semibold leading-relaxed p-3 rounded-xl bg-[var(--pc-card)] border-2 border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)] text-[var(--pc-ink)]">
          {component.meaning}
        </p>
      </div>

      {/* Contextual Meaning if available */}
      {component.contextMeaning && (
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 text-[var(--pc-ink-soft)]">
            <Compass className={`w-3.5 h-3.5 ${accentText}`} />
            <span>Nuance in this Verse</span>
          </span>
          <p className="text-xs sm:text-sm leading-relaxed italic font-serif p-3 rounded-xl bg-[var(--pc-card)] border-2 border-[var(--pc-saf)]/60 shadow-[0_3px_0_var(--pc-edge)] text-[var(--pc-ink)]">
            {component.contextMeaning}
          </p>
        </div>
      )}

      {/* Component Root & Grammar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-0.5">
        {component.root && (
          <div className="rounded-xl p-3 space-y-1 bg-[var(--pc-card)] border-2 border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)]">
            <span className={`text-[10.5px] font-extrabold uppercase tracking-wider block ${accentText}`}>
              Dhatu / धातु (Verbal Root)
            </span>
            <div className="flex items-baseline gap-2">
              <span className="pc-deva font-sanskrit text-lg font-bold text-[var(--pc-ink)]">
                {component.root.form}
              </span>
              <span className="italic text-xs text-[var(--pc-ink-soft)]">
                ({component.root.transliteration})
              </span>
            </div>
            <p className="text-xs text-[var(--pc-ink-soft)] leading-relaxed">
              {component.root.meaning}
            </p>
          </div>
        )}

        {component.grammar && (
          <div className="rounded-xl p-3 space-y-1.5 bg-[var(--pc-card)] border-2 border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)]">
            <span className={`text-[10.5px] font-extrabold uppercase tracking-wider block ${accentText}`}>
              Grammatical Classification
            </span>
            {component.grammar.grammaticalForm && (
              <p className="text-xs font-bold text-[var(--pc-ink)]">
                {component.grammar.grammaticalForm}
              </p>
            )}
            <div className="flex flex-wrap gap-1.5 text-[10px]">
              {component.grammar.case && (
                <span className="px-2 py-0.5 rounded-full font-bold bg-[var(--pc-paper)] text-[var(--pc-ink)] border border-[var(--pc-edge)]">
                  {component.grammar.case}
                </span>
              )}
              {component.grammar.number && (
                <span className="px-2 py-0.5 rounded-full font-semibold bg-[var(--pc-paper)] text-[var(--pc-ink-soft)] border border-[var(--pc-edge)]">
                  {component.grammar.number}
                </span>
              )}
              {component.grammar.gender && (
                <span className="px-2 py-0.5 rounded-full font-semibold bg-[var(--pc-paper)] text-[var(--pc-ink-soft)] border border-[var(--pc-edge)]">
                  {component.grammar.gender}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
