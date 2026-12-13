import React from "react";
import { Sparkles, ArrowRight, BookOpen } from "lucide-react";
import type { WordSandhi as IWordSandhi } from "../types/wordExplorer.types";

interface WordSandhiProps {
  sandhi?: IWordSandhi;
  surfaceForm: string;
  isLight?: boolean;
}

export const WordSandhi: React.FC<WordSandhiProps> = ({ sandhi, surfaceForm: _surfaceForm, isLight = false }) => {
  const accentText = isLight ? "text-[#9a5408]" : "text-[#f6c453]";

  if (!sandhi || !sandhi.isSandhi) {
    return (
      <div className="pc-card bg-[var(--pc-paper)] border-2 border-dashed border-[var(--pc-edge)] text-center py-6 px-4 text-xs italic text-[var(--pc-ink-soft)]">
        This term is a base non-composite word (अखण्ड पद); no inter-word Sandhi combination is present.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className={`flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.1em] ${accentText}`}>
          <Sparkles className="w-4 h-4" />
          <span>Sandhi Synthesis • सन्धि-नियम</span>
        </div>
        {sandhi.type && <span className="pc-tag">{sandhi.type}</span>}
      </div>

      {/* Sandhi Formula Overview */}
      <div className="pc-card pc-stack bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] rounded-2xl p-4 sm:p-5 space-y-3">
        <span className="pc-eyebrow block !text-[10px]">
          Constituent Junction (सन्धि-सूत्र)
        </span>
        <p className="pc-deva font-sanskrit text-lg sm:text-xl font-bold leading-relaxed text-[var(--pc-ink)]">
          {sandhi.formula || sandhi.components?.join(" + ")}
        </p>

        {sandhi.sutraRef && (
          <div className="pt-2.5 border-t-2 border-dashed border-[var(--pc-edge)] flex items-center gap-2 text-xs text-[var(--pc-ink-soft)]">
            <BookOpen className={`w-3.5 h-3.5 shrink-0 ${accentText}`} />
            <span>
              Paninian Authority:{" "}
              <strong className={accentText}>{sandhi.sutraRef}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Step by step transformations if available */}
      {sandhi.steps && sandhi.steps.length > 0 && (
        <div className="space-y-2.5">
          <span className="text-xs font-extrabold uppercase tracking-[0.1em] block text-[var(--pc-ink-soft)]">
            Step-by-Step Morpho-Phonemic Rules
          </span>
          <div className="space-y-2.5">
            {sandhi.steps.map((step, idx) => (
              <div
                key={idx}
                className="rounded-2xl p-3.5 sm:p-4 space-y-2 bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[var(--pc-ind)] text-[#fffaf0] text-[10px] font-extrabold">
                    Step {idx + 1}
                  </span>
                  {step.paniniSutra && (
                    <span className="pc-deva font-sanskrit text-[11px] font-semibold text-[var(--pc-ink-soft)]">
                      {step.paniniSutra}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 text-sm sm:text-base pc-deva font-sanskrit font-bold">
                  <span className="px-2.5 py-1 rounded-lg bg-[var(--pc-card)] border border-[var(--pc-edge)] text-[var(--pc-ink-soft)]">
                    {step.from}
                  </span>
                  <ArrowRight className={`w-4 h-4 shrink-0 ${accentText}`} />
                  <span className="px-2.5 py-1 rounded-lg bg-[var(--pc-saf)] text-[#2a1305] shadow-[0_2px_0_var(--pc-saf-edge)]">
                    {step.into}
                  </span>
                </div>

                <p className="text-xs text-[var(--pc-ink-soft)] font-medium">{step.ruleName}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
