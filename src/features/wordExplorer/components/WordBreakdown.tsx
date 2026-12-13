import React, { useEffect } from "react";
import { Plus, ArrowDown, Layers } from "lucide-react";
import type { WordComponent } from "../types/wordExplorer.types";
import { WordExplorerService } from "../services/wordExplorer.service";

interface WordBreakdownProps {
  components: WordComponent[];
  selectedComponentId: string | null;
  onSelectComponent: (id: string) => void;
  fullWordSurface: string;
  isLight?: boolean;
}

export const WordBreakdown: React.FC<WordBreakdownProps> = ({
  components,
  selectedComponentId,
  onSelectComponent,
  fullWordSurface,
  isLight = false,
}) => {
  const accentText = isLight ? "text-[#9a5408]" : "text-[#f6c453]";

  useEffect(() => {
    if (components && components.length > 0) {
      WordExplorerService.trackEvent("word_breakdown_viewed", {
        fullWordSurface,
        componentCount: components.length,
      });
    }
  }, [fullWordSurface, components.length]);

  if (!components || components.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Layers className={`w-3.5 h-3.5 ${accentText}`} />
          <h3 className={`text-xs font-extrabold uppercase tracking-[0.1em] ${accentText}`}>
            Word Decomposition • पद-विच्छेद
          </h3>
        </div>
        <span className="text-[10px] font-semibold text-[var(--pc-ink-soft)]">
          Tap component to inspect
        </span>
      </div>

      {/* Stacked Cut-Paper Decomposition Sheet */}
      <div className="pc-card pc-stack bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] rounded-2xl p-3.5 sm:p-4 space-y-2.5">
        {/* Full surface pill */}
        <div className="text-center pb-2 border-b-2 border-dashed border-[var(--pc-edge)]">
          <span className="pc-eyebrow block mb-0.5 !text-[10px]">
            Syntactic Compound (संयुक्त पद)
          </span>
          <span className="pc-deva font-sanskrit text-lg sm:text-xl font-bold tracking-wide text-[var(--pc-ink)]">
            {fullWordSurface}
          </span>
        </div>

        <div className="flex justify-center -my-1">
          <span className="w-6 h-6 rounded-full bg-[var(--pc-saf)] text-[#2a1305] shadow-[0_2px_0_var(--pc-saf-edge)] grid place-items-center">
            <ArrowDown className="w-3 h-3" />
          </span>
        </div>

        {/* Interactive Cut-Paper Components Chain */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
          {components.map((comp, index) => {
            const isSelected = selectedComponentId === comp.id;
            return (
              <React.Fragment key={comp.id}>
                <button
                  type="button"
                  onClick={() => onSelectComponent(comp.id)}
                  className={`group relative flex flex-col items-center px-3 py-1.5 rounded-xl border-2 transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "bg-[var(--pc-saf)] border-[var(--pc-saf-edge)] text-[#2a1305] shadow-[0_4px_0_var(--pc-saf-edge)] scale-[1.03]"
                      : "bg-[var(--pc-card)] border-[var(--pc-edge)] text-[var(--pc-ink)] shadow-[0_3px_0_var(--pc-edge)] hover:border-[var(--pc-saf)] hover:-translate-y-0.5"
                  }`}
                >
                  <span
                    className={`pc-deva font-sanskrit text-sm sm:text-base font-bold ${
                      isSelected ? "text-[#2a1305]" : "text-[var(--pc-ink)]"
                    }`}
                  >
                    {comp.surfaceForm}
                  </span>
                  <span
                    className={`text-[10px] italic font-serif mt-0.5 ${
                      isSelected ? "text-[#3a2306] font-semibold" : accentText
                    }`}
                  >
                    {comp.transliteration}
                  </span>
                  {comp.type && (
                    <span
                      className={`mt-1 text-[8.5px] font-bold px-2 py-0.5 rounded-full ${
                        isSelected
                          ? "bg-[#2a1305]/15 text-[#2a1305]"
                          : "bg-[var(--pc-paper)] text-[var(--pc-ink-soft)] border border-[var(--pc-edge)]"
                      }`}
                    >
                      {(comp.type || "").split("/")[0].trim()}
                    </span>
                  )}
                </button>

                {/* Plus connector between components */}
                {index < components.length - 1 && (
                  <span className={`flex items-center justify-center ${accentText}`}>
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
