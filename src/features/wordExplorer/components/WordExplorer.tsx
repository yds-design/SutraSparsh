import React, { useState } from "react";
import {
  X,
  Search,
  BookOpen,
  Layers,
  Award,
  Sparkles,
  BookMarked,
} from "lucide-react";
import type { SanskritWord, WordExplorerViewMode } from "../types/wordExplorer.types";
import { WordHeader } from "./WordHeader";
import { WordBreakdown } from "./WordBreakdown";
import { WordComponentView } from "./WordComponentView";
import { WordMeaning } from "./WordMeaning";
import { WordGrammar } from "./WordGrammar";
import { WordSandhi } from "./WordSandhi";
import { WordOccurrences } from "./WordOccurrences";
import { WordSources } from "./WordSources";
import { ModalPortal } from "../../../components/ModalPortal";
import { FestiveToranBackdrop } from "../../../components/FestiveToranBackdrop";

interface WordExplorerProps {
  isOpen: boolean;
  word: SanskritWord | null;
  selectedComponentId: string | null;
  activeTab: WordExplorerViewMode;
  isLoading: boolean;
  searchResults: SanskritWord[];
  onClose: () => void;
  onSelectComponent: (componentId: string | null) => void;
  onSelectWord: (word: SanskritWord | string) => void;
  onTabChange: (tab: WordExplorerViewMode) => void;
  onSearch: (query: string) => void;
  theme?: string;
}

export const WordExplorer: React.FC<WordExplorerProps> = ({
  isOpen,
  word,
  selectedComponentId,
  activeTab,
  isLoading,
  searchResults,
  onClose,
  onSelectComponent,
  onSelectWord,
  onTabChange,
  onSearch,
  theme,
}) => {
  const isLight =
    theme === "light" ||
    theme === "parchment-dawn" ||
    (typeof document !== "undefined" &&
      (document.documentElement.getAttribute("data-theme") === "light" ||
        document.documentElement.getAttribute("data-theme") === "parchment-dawn" ||
        document.body.getAttribute("data-theme") === "light" ||
        document.body.getAttribute("data-theme") === "parchment-dawn" ||
        document.body.classList.contains("light-mode") ||
        document.body.classList.contains("theme-light") ||
        document.body.classList.contains("theme-parchment-dawn") ||
        document.body.classList.contains("parchment-dawn")));

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");

  if (!isOpen) return null;

  const activeComponent =
    word?.components?.find((c) => c.id === selectedComponentId) ||
    word?.components?.[0];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchInput);
  };

  const accentText = isLight ? "text-[#9a5408]" : "text-[#f6c453]";

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#120b1c]/75 backdrop-blur-md transition-opacity"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {/* Scoped Zero-Scrollbar Utility */}
        <style>{`
          #word-explorer-drawer * {
            scrollbar-width: none !important;
            -ms-overflow-style: none !important;
          }
          #word-explorer-drawer *::-webkit-scrollbar {
            display: none !important;
            width: 0 !important;
            height: 0 !important;
          }
        `}</style>

        {/* ── Main Paper-Cut Modal Container ── */}
        <div
          id="word-explorer-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="SutraSparsh Word Explorer"
          className="pc-unfold-arch relative w-full sm:max-w-3xl lg:max-w-4xl max-h-[94vh] sm:max-h-[89vh] rounded-t-[32px] sm:rounded-[30px] bg-[var(--pc-card)] border-2 border-[var(--pc-edge)] text-[var(--pc-ink)] shadow-[0_10px_0_var(--pc-edge),0_28px_56px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden"
        >
          {/* Subtle Paper Grain */}
          <div className="pc-paper-grain absolute inset-0 pointer-events-none z-0" aria-hidden="true" />

          {/* ── Consistent Festive Toran Paper-Cut Top Bar ── */}
          <div className="pc-toran-modal-header">
            <FestiveToranBackdrop variant="modal" isDarkMood={!isLight} />
            <div className="pc-toran-navbar-overlay px-5 sm:px-6 pt-2.5 sm:pt-4 pb-4">
              {/* Mobile Drag Handle */}
              <div className="sm:hidden flex justify-center pb-2.5 cursor-grab">
                <div className="w-12 h-1.5 rounded-full bg-[var(--pc-ink)]/25" />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-11 shrink-0 rounded-t-full rounded-b-lg bg-[var(--pc-saf)] text-[#2a1305] border-2 border-white/85 shadow-[0_3px_0_var(--pc-saf-edge)] grid place-items-center pc-deva font-extrabold text-lg"
                    aria-hidden="true"
                  >
                    प
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="pc-display text-sm sm:text-base font-extrabold tracking-tight text-[var(--pc-ink)]">
                        SutraSparsh Word Explorer
                      </span>
                      <span className="pc-tag pc-deva !text-[10.5px]">
                        पद-ज्ञान कोष्ठ
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-[var(--pc-ink-soft)] mt-0.5 hidden sm:block">
                      Paninian Morphological Decomposition, Dhātu Roots &amp; Sandhi Lexicon
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSearchOpen(!searchOpen)}
                    className={`h-9 px-3 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      searchOpen
                        ? "bg-[var(--pc-saf)] text-[#2a1305] border-2 border-[var(--pc-saf-edge)] shadow-[0_3px_0_var(--pc-saf-edge)] active:translate-y-0.5"
                        : "pc-toran-control"
                    }`}
                    title="Search verified Sanskrit words"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Search Lexicon</span>
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="pc-toran-control w-9 h-9 rounded-full grid place-items-center cursor-pointer"
                    title="Close Word Explorer (Esc)"
                    aria-label="Close Word Explorer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ── Collapsible Cut-Paper Search Tray ── */}
          {searchOpen && (
            <div className="relative z-10 px-5 sm:px-6 pt-5 pb-4 bg-[var(--pc-paper)] border-b-2 border-dashed border-[var(--pc-edge)] space-y-3">
              <form onSubmit={handleSearchSubmit} className="pc-pill border-2 border-[var(--pc-edge)] px-4 py-2">
                <Search className={`w-4 h-4 shrink-0 ${accentText}`} />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    onSearch(e.target.value);
                  }}
                  placeholder="Search Sanskrit word, root (e.g. कृ, योग), or meaning..."
                  className="w-full bg-transparent text-sm text-[var(--pc-ink)] placeholder:text-[var(--pc-ink-soft)] focus:outline-none"
                  autoFocus
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      onSearch("");
                    }}
                    className="text-xs font-bold text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </form>

              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto py-0.5">
                {searchResults.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => {
                      onSelectWord(res);
                      setSearchOpen(false);
                    }}
                    className="pc-chip !py-1.5 !px-3 !min-h-0 flex items-center gap-1.5 border border-[var(--pc-edge)]"
                  >
                    <span className={`pc-deva font-sanskrit font-bold text-sm ${accentText}`}>
                      {res.surfaceForm}
                    </span>
                    <span className="italic text-[11px] text-[var(--pc-ink-soft)]">
                      ({res.transliteration})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── Paper-Cut Sub-Navigation Tabs ── */}
          {word && (
            <div
              className={`relative z-10 flex items-center gap-2 border-b-2 border-dashed border-[var(--pc-edge)] bg-[var(--pc-paper)] px-4 sm:px-6 ${
                searchOpen ? "py-3" : "pt-5 pb-3"
              } overflow-x-auto no-scrollbar`}
            >
              <button
                type="button"
                onClick={() => onTabChange("overview")}
                className={`pc-chip !min-h-[34px] !py-1.5 !px-3.5 !text-xs flex items-center gap-1.5 ${
                  activeTab === "overview" ? "pc-chip-active" : "border border-[var(--pc-edge)]"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Overview &amp; Meaning</span>
              </button>

              {word.components && word.components.length > 0 && (
                <button
                  type="button"
                  onClick={() => onTabChange("components")}
                  className={`pc-chip !min-h-[34px] !py-1.5 !px-3.5 !text-xs flex items-center gap-1.5 ${
                    activeTab === "components" ? "pc-chip-active" : "border border-[var(--pc-edge)]"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Components ({word.components.length})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onTabChange("grammar")}
                className={`pc-chip !min-h-[34px] !py-1.5 !px-3.5 !text-xs flex items-center gap-1.5 ${
                  activeTab === "grammar" ? "pc-chip-active" : "border border-[var(--pc-edge)]"
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Grammar &amp; Dhātu</span>
              </button>

              {word.sandhi?.isSandhi && (
                <button
                  type="button"
                  onClick={() => onTabChange("sandhi")}
                  className={`pc-chip !min-h-[34px] !py-1.5 !px-3.5 !text-xs flex items-center gap-1.5 ${
                    activeTab === "sandhi" ? "pc-chip-active" : "border border-[var(--pc-edge)]"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Sandhi Rules</span>
                </button>
              )}

              {word.occurrences && word.occurrences.length > 0 && (
                <button
                  type="button"
                  onClick={() => onTabChange("occurrences")}
                  className={`pc-chip !min-h-[34px] !py-1.5 !px-3.5 !text-xs flex items-center gap-1.5 ${
                    activeTab === "occurrences" ? "pc-chip-active" : "border border-[var(--pc-edge)]"
                  }`}
                >
                  <BookMarked className="w-3.5 h-3.5" />
                  <span>Corpus Occurrences</span>
                </button>
              )}
            </div>
          )}

          {/* ── Scrollable Body Content ── */}
          <div
            id="word-explorer-body"
            className={`relative z-10 flex-1 overflow-y-auto no-scrollbar scrollbar-none px-4 sm:px-6 ${
              !word && !searchOpen ? "pt-6 pb-5" : "py-4 sm:py-5"
            } space-y-4`}
          >
            {isLoading ? (
              <div className="py-12 text-center text-[var(--pc-ink-soft)] space-y-2.5">
                <div className="w-8 h-8 rounded-full border-2 border-[var(--pc-saf)] border-t-transparent animate-spin mx-auto" />
                <p className="text-xs font-semibold">Illuminating Sanskrit linguistic layers...</p>
              </div>
            ) : !word ? (
              <div className="pc-card bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] p-8 text-center space-y-2.5 max-w-md mx-auto my-6">
                <div className="w-12 h-14 rounded-t-full rounded-b-xl bg-[var(--pc-saf)] text-[#2a1305] shadow-[0_4px_0_var(--pc-saf-edge)] grid place-items-center mx-auto">
                  <BookOpen className="w-5 h-5" />
                </div>
                <p className="pc-display text-lg font-extrabold text-[var(--pc-ink)]">
                  No Sanskrit word selected
                </p>
                <p className="text-xs text-[var(--pc-ink-soft)] leading-relaxed">
                  Tap any Sanskrit word in any verse, or search the verified lexicon above.
                </p>
              </div>
            ) : (
              <>
                {/* Tab 1: Overview & Meaning - Responsive 2-Column Split */}
                {activeTab === "overview" && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
                    {/* Left Column: Word Header & Breakdown Decomposition */}
                    <div className="lg:col-span-6 space-y-4">
                      <WordHeader word={word} isLight={isLight} />

                      {/* Decomposition Strip */}
                      {word.components && word.components.length > 0 && (
                        <WordBreakdown
                          components={word.components}
                          selectedComponentId={selectedComponentId}
                          onSelectComponent={onSelectComponent}
                          fullWordSurface={word.surfaceForm}
                          isLight={isLight}
                        />
                      )}

                      {/* Active Component Card if selected */}
                      {activeComponent && word.components && word.components.length > 1 && (
                        <WordComponentView component={activeComponent} isLight={isLight} />
                      )}
                    </div>

                    {/* Right Column: Lexical & Contextual Meaning + Sources */}
                    <div className="lg:col-span-6 space-y-4">
                      <WordMeaning word={word} isLight={isLight} />

                      <WordSources
                        sources={word.sources}
                        isVerified={word.isVerified}
                        unavailableReason={word.unavailableReason}
                        isLight={isLight}
                      />
                    </div>
                  </div>
                )}

                {/* Tab 2: Components Deep Dive */}
                {activeTab === "components" && word.components && (
                  <div className="space-y-4">
                    <WordHeader word={word} isLight={isLight} />
                    <WordBreakdown
                      components={word.components}
                      selectedComponentId={selectedComponentId}
                      onSelectComponent={onSelectComponent}
                      fullWordSurface={word.surfaceForm}
                      isLight={isLight}
                    />

                    {activeComponent ? (
                      <WordComponentView component={activeComponent} isLight={isLight} />
                    ) : (
                      <p className="text-xs italic text-[var(--pc-ink-soft)]">
                        Select any constituent above to view its root and grammatical function.
                      </p>
                    )}
                  </div>
                )}

                {/* Tab 3: Grammar & Dhatu */}
                {activeTab === "grammar" && (
                  <div className="space-y-5">
                    <WordGrammar grammar={word.grammar} root={word.root} isLight={isLight} />
                  </div>
                )}

                {/* Tab 4: Sandhi Synthesis */}
                {activeTab === "sandhi" && (
                  <div className="space-y-5">
                    <WordSandhi sandhi={word.sandhi} surfaceForm={word.surfaceForm} isLight={isLight} />
                  </div>
                )}

                {/* Tab 5: Corpus Occurrences */}
                {activeTab === "occurrences" && (
                  <div className="space-y-5">
                    <WordOccurrences
                      occurrences={word.occurrences}
                      wordSurface={word.surfaceForm}
                      isLight={isLight}
                    />
                  </div>
                )}
              </>
            )}
          </div>

          {/* ── Cut-Paper Footer ── */}
          <div className="relative z-10 px-5 sm:px-6 py-3 border-t-2 border-dashed border-[var(--pc-edge)] bg-[var(--pc-paper)] flex flex-wrap items-center justify-between text-[11px] gap-2 text-[var(--pc-ink-soft)]">
            <span className="font-semibold">
              SutraSparsh Lexicon • Paninian Morphological Analysis
            </span>
            <span className={`italic font-serif font-bold ${accentText}`}>
              “Don&apos;t just read the translation. Explore the word.”
            </span>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
