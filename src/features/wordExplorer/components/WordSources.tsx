import React from "react";
import { ShieldCheck, ScrollText } from "lucide-react";
import type { WordSource } from "../types/wordExplorer.types";

interface WordSourcesProps {
  sources?: WordSource[];
  isVerified: boolean;
  unavailableReason?: string;
  isLight?: boolean;
}

export const WordSources: React.FC<WordSourcesProps> = ({
  sources,
  isVerified,
  unavailableReason,
  isLight = false,
}) => {
  const accentText = isLight ? "text-[#9a5408]" : "text-[#f6c453]";

  return (
    <div className="space-y-3 pt-1">
      <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.1em] text-[var(--pc-ink-soft)]">
        <ScrollText className={`w-3.5 h-3.5 ${accentText}`} />
        <span>Source Transparency &amp; Attributions • प्रमाण</span>
      </div>

      {!isVerified && unavailableReason && (
        <div className="p-3.5 rounded-2xl bg-[var(--pc-paper)] border-2 border-[var(--pc-saf)]/70 shadow-[0_3px_0_var(--pc-edge)] text-xs leading-relaxed text-[var(--pc-ink)]">
          <p className={`font-extrabold mb-1 ${accentText}`}>Authenticity Assurance:</p>
          <p>{unavailableReason}</p>
        </div>
      )}

      {sources && sources.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          {sources.map((src, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)]"
            >
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[var(--pc-leaf)]" />
              <div className="min-w-0">
                <span className="font-bold block text-[var(--pc-ink)]">{src.name}</span>
                {src.reference && (
                  <span className="text-[11px] block mt-0.5 text-[var(--pc-ink-soft)]">
                    {src.reference}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
