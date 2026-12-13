import React from "react";
import { Award } from "lucide-react";
import type { WordGrammar as IWordGrammar, WordRoot } from "../types/wordExplorer.types";

interface WordGrammarProps {
  grammar?: IWordGrammar;
  root?: WordRoot;
  isLight?: boolean;
}

export const WordGrammar: React.FC<WordGrammarProps> = ({ grammar, root, isLight = false }) => {
  const accentText = isLight ? "text-[#9a5408]" : "text-[#f6c453]";

  if (!grammar && !root) {
    return (
      <div className="pc-card bg-[var(--pc-paper)] border-2 border-dashed border-[var(--pc-edge)] text-center py-6 px-4 text-xs italic text-[var(--pc-ink-soft)]">
        Detailed grammatical attributes are being indexed from the Paninian Dhatupatha.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className={`flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.1em] ${accentText}`}>
        <Award className="w-4 h-4" />
        <span>Grammatical Anatomy • व्याकरण विन्यास</span>
      </div>

      {/* Root card */}
      {root && (
        <div className="pc-card pc-stack bg-[var(--pc-paper)] border-2 border-[var(--pc-saf)]/70 rounded-2xl p-4 sm:p-5 space-y-2.5">
          <span className="pc-eyebrow block !text-[10px]">
            Dhatu (Verbal Root) • धातु निर्देश
          </span>
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="pc-deva font-sanskrit text-3xl font-bold text-[var(--pc-ink)]">
              {root.form}
            </span>
            <span className={`font-serif italic font-semibold text-lg ${accentText}`}>
              ({root.transliteration})
            </span>
            {root.gana && (
              <span className="pc-tag">{root.gana}</span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[var(--pc-ink-soft)]">
            Root Meaning:{" "}
            <span className="font-bold text-[var(--pc-ink)]">{root.meaning}</span>
          </p>
        </div>
      )}

      {/* Grammar attributes grid */}
      {grammar && (
        <div className="pc-card bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] rounded-2xl p-4 sm:p-5 space-y-4">
          {grammar.grammaticalForm && (
            <div className="pb-3 border-b-2 border-dashed border-[var(--pc-edge)]">
              <span className="pc-eyebrow block mb-1 !text-[10px]">Syntactic Structure</span>
              <p className="pc-display text-sm sm:text-base font-extrabold text-[var(--pc-ink)]">
                {grammar.grammaticalForm}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {grammar.case && (
              <div className="rounded-xl p-3 bg-[var(--pc-card)] border-2 border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)]">
                <span className={`text-[10px] uppercase font-extrabold tracking-wider block ${accentText}`}>
                  Vibhakti / विभक्ति (Case)
                </span>
                <span className="text-xs sm:text-sm font-bold mt-1 block text-[var(--pc-ink)]">
                  {grammar.case}
                </span>
              </div>
            )}

            {grammar.number && (
              <div className="rounded-xl p-3 bg-[var(--pc-card)] border-2 border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)]">
                <span className={`text-[10px] uppercase font-extrabold tracking-wider block ${accentText}`}>
                  Vachana / वचन (Number)
                </span>
                <span className="text-xs sm:text-sm font-bold mt-1 block text-[var(--pc-ink)]">
                  {grammar.number}
                </span>
              </div>
            )}

            {grammar.gender && (
              <div className="rounded-xl p-3 bg-[var(--pc-card)] border-2 border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)]">
                <span className={`text-[10px] uppercase font-extrabold tracking-wider block ${accentText}`}>
                  Linga / लिङ्ग (Gender)
                </span>
                <span className="text-xs sm:text-sm font-bold mt-1 block text-[var(--pc-ink)]">
                  {grammar.gender}
                </span>
              </div>
            )}

            {grammar.person && (
              <div className="rounded-xl p-3 bg-[var(--pc-card)] border-2 border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)]">
                <span className={`text-[10px] uppercase font-extrabold tracking-wider block ${accentText}`}>
                  Purusha / पुरुष (Person)
                </span>
                <span className="text-xs sm:text-sm font-bold mt-1 block text-[var(--pc-ink)]">
                  {grammar.person}
                </span>
              </div>
            )}

            {grammar.tense && (
              <div className="rounded-xl p-3 bg-[var(--pc-card)] border-2 border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)]">
                <span className={`text-[10px] uppercase font-extrabold tracking-wider block ${accentText}`}>
                  Lakara / लकार (Tense/Mood)
                </span>
                <span className="text-xs sm:text-sm font-bold mt-1 block text-[var(--pc-ink)]">
                  {grammar.tense}
                </span>
              </div>
            )}
          </div>

          {grammar.notes && (
            <p className="text-xs pt-3 border-t-2 border-dashed border-[var(--pc-edge)] italic font-serif text-[var(--pc-ink-soft)]">
              Grammatical Note: {grammar.notes}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
