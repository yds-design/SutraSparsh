import React from "react";
import { Volume2, Loader2, Sparkles, ShieldCheck, HelpCircle, Copy, Check } from "lucide-react";
import type { SanskritWord } from "../types/wordExplorer.types";
import { recitationEngine } from "../../../utils/recitationEngine";

interface WordHeaderProps {
  word: SanskritWord;
  isLight?: boolean;
}

export const WordHeader: React.FC<WordHeaderProps> = ({ word, isLight = false }) => {
  const [copied, setCopied] = React.useState(false);
  const [isPronouncing, setIsPronouncing] = React.useState(false);
  const speakSeqRef = React.useRef(0);
  const accentText = isLight ? "text-[#9a5408]" : "text-[#f6c453]";

  const handlePronounce = async () => {
    if (isPronouncing) {
      speakSeqRef.current++;
      recitationEngine.stopWord();
      setIsPronouncing(false);
      return;
    }
    const seq = ++speakSeqRef.current;
    setIsPronouncing(true);
    try {
      await recitationEngine.speakWord(word.surfaceForm, 0.85);
    } finally {
      if (speakSeqRef.current === seq) {
        setIsPronouncing(false);
      }
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(`${word.surfaceForm} (${word.transliteration}) - ${word.generalMeaning}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="pc-card bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] rounded-2xl p-4 sm:p-5 space-y-3">
      {/* Top badges & Copy control */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {word.isVerified ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--pc-leaf)] text-[#fffaf0] shadow-[0_2px_0_var(--pc-leaf-edge)]">
              <ShieldCheck className="w-3 h-3" />
              <span>Verified Linguistic Analysis</span>
            </span>
          ) : (
            <span className="pc-tag inline-flex items-center gap-1 !text-[10px]">
              <HelpCircle className="w-3 h-3" />
              <span>Lexicon Verification in Progress</span>
            </span>
          )}

          {word.sandhi?.isSandhi && (
            <span className="pc-tag inline-flex items-center gap-1 !text-[10px]">
              <Sparkles className="w-2.5 h-2.5" />
              <span>Sandhi Composite</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="pc-chip !min-h-0 !py-1 !px-2.5 !text-[10px] border border-[var(--pc-edge)] flex items-center gap-1"
          title="Copy word details"
        >
          {copied ? <Check className="w-3 h-3 text-[var(--pc-leaf)]" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? "Copied!" : "Copy Word"}</span>
        </button>
      </div>

      {/* Main Sanskrit Surface Form & Chant CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
        <div className="min-w-0">
          <h1 className="pc-deva font-sanskrit text-2xl sm:text-3xl font-bold tracking-wide text-[var(--pc-ink)] leading-snug">
            {word.surfaceForm}
          </h1>
          <p className={`transliteration-text font-serif italic font-semibold text-sm sm:text-base mt-0.5 ${accentText}`}>
            {word.transliteration}
          </p>
        </div>

        <button
          type="button"
          onClick={handlePronounce}
          className="pc-btn !min-h-[36px] !py-1.5 !px-3.5 !text-xs shrink-0"
          title="Listen to resonant pronunciation"
        >
          {isPronouncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Volume2 className="w-3.5 h-3.5" />}
          <span>{isPronouncing ? "Speaking..." : "Chant Form"}</span>
        </button>
      </div>

      {/* Root quick tag if available */}
      {word.root && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] rounded-xl px-3 py-1.5 w-fit bg-[var(--pc-card)] border-2 border-[var(--pc-edge)] shadow-[0_2px_0_var(--pc-edge)]">
          <span className={`font-bold pc-deva font-sanskrit ${accentText}`}>
            धातु (Root):
          </span>
          <span className="pc-deva font-sanskrit font-bold text-[var(--pc-ink)] text-sm">
            {word.root.form}
          </span>
          <span className="italic text-[var(--pc-ink-soft)]">
            ({word.root.transliteration})
          </span>
        </div>
      )}
    </div>
  );
};
