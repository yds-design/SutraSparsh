import React, { useMemo, useState } from "react";
import {
  Search,
  Heart,
  Volume2,
  Check,
  Sparkles,
  BookOpen,
  Star,
} from "lucide-react";
import type { NaamDeityCategory, NaamEntry } from "../../types/naamJap";
import type { AppTheme } from "../../types";
import { recitationEngine } from "../../utils/recitationEngine";

interface NaamLibraryViewProps {
  naams: NaamEntry[];
  activeNaamId: string;
  defaultNaamId: string;
  favouriteIds: string[];
  theme?: AppTheme;
  onSelectNaam: (naamId: string) => void;
  onToggleFavourite: (naamId: string) => void;
  onSetDefault: (naamId: string) => void;
  onLearnRelatedPooja: (naam: NaamEntry) => void;
}

const DEITY_FILTERS: ("All" | "Favourites" | NaamDeityCategory)[] = [
  "All",
  "Favourites",
  "Ram",
  "Krishna",
  "Shiv",
  "Hanuman",
  "Durga",
  "Gayatri",
  "Ganesh",
  "Vishnu",
];

export const NaamLibraryView: React.FC<NaamLibraryViewProps> = ({
  naams,
  activeNaamId,
  defaultNaamId,
  favouriteIds,
  theme = "light",
  onSelectNaam,
  onToggleFavourite,
  onSetDefault,
  onLearnRelatedPooja,
}) => {
  const isLight = theme === "light";
  const isPrismPulse = theme === "prism-pulse";
  const isLightCanvas = isLight || isPrismPulse;

  const [search, setSearch] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<"All" | "Favourites" | NaamDeityCategory>(
    "All"
  );
  const [meaningLang, setMeaningLang] = useState<"en" | "hi">("en");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return naams.filter((n) => {
      if (selectedFilter === "Favourites" && !favouriteIds.includes(n.id)) return false;
      if (
        selectedFilter !== "All" &&
        selectedFilter !== "Favourites" &&
        n.deity !== selectedFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.deity.toLowerCase().includes(q) ||
        n.devanagari.includes(q) ||
        n.transliteration.toLowerCase().includes(q) ||
        n.meaningEn.toLowerCase().includes(q) ||
        n.meaningHi.includes(q) ||
        n.sourceLineage.toLowerCase().includes(q)
      );
    });
  }, [naams, search, selectedFilter, favouriteIds]);

  const cardSurface = isLight
    ? "bg-white border-[#cfcbe0] text-[#1d1b2e]"
    : isPrismPulse
    ? "bg-white border-stone-200 text-[#1e1b2e]"
    : "bg-stone-900/75 border-stone-800 text-stone-100";

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Search + Meaning Language Toggle */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by deity, mantra, script, or meaning..."
            className={`w-full pl-10 pr-4 py-2.5 rounded-2xl border text-sm outline-none ${
              isLightCanvas
                ? "bg-white border-stone-200 text-stone-900 focus:border-amber-500"
                : "bg-stone-900/80 border-stone-700 text-stone-100 focus:border-amber-400"
            }`}
          />
        </div>

        <div
          className={`inline-flex rounded-2xl border p-1 self-start ${
            isLightCanvas ? "bg-stone-100 border-stone-200" : "bg-stone-900 border-stone-800"
          }`}
        >
          <button
            type="button"
            onClick={() => setMeaningLang("en")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              meaningLang === "en"
                ? "bg-amber-500 text-stone-950"
                : "opacity-70 hover:opacity-100"
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setMeaningLang("hi")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              meaningLang === "hi"
                ? "bg-amber-500 text-stone-950"
                : "opacity-70 hover:opacity-100"
            }`}
          >
            हिन्दी
          </button>
        </div>
      </div>

      {/* Deity Category Filter Chips */}
      <div className="flex flex-wrap gap-2">
        {DEITY_FILTERS.map((cat) => {
          const active = selectedFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedFilter(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                active
                  ? isLight
                    ? "bg-[#1b1740] border-[#1b1740] text-white"
                    : "bg-amber-500 border-amber-500 text-stone-950"
                  : isLightCanvas
                  ? "bg-white border-stone-200 text-stone-700 hover:border-amber-400"
                  : "bg-stone-900/60 border-stone-800 text-stone-300 hover:border-amber-500/40"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Reviewed Naam Cards */}
      {filtered.length === 0 ? (
        <div className={`rounded-3xl border p-10 text-center space-y-2 ${cardSurface}`}>
          <p className="text-sm font-medium">No matching reviewed naams found.</p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setSelectedFilter("All");
            }}
            className="text-xs font-semibold text-amber-500 hover:underline cursor-pointer"
          >
            Clear search & filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((naam) => {
            const isActive = naam.id === activeNaamId;
            const isDefault = naam.id === defaultNaamId;
            const isFav = favouriteIds.includes(naam.id);

            return (
              <div
                key={naam.id}
                className={`rounded-3xl border p-5 flex flex-col justify-between gap-4 transition-all ${cardSurface} ${
                  isActive ? "ring-2 ring-amber-500/60" : ""
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-500">
                        {naam.deity}
                      </span>
                      <h3 className="font-serif-sacred font-bold text-base leading-snug">
                        {naam.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => recitationEngine.play(naam.id, naam.chantText, 0.88)}
                        className="p-2 rounded-xl hover:bg-amber-500/15 text-amber-500 transition-colors cursor-pointer"
                        title="Listen to pronunciation"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavourite(naam.id)}
                        className={`p-2 rounded-xl transition-colors cursor-pointer ${
                          isFav ? "text-rose-500" : "opacity-50 hover:opacity-100"
                        }`}
                        title={isFav ? "Remove from favourites" : "Add to favourites"}
                      >
                        <Heart className={`w-4 h-4 ${isFav ? "fill-current" : ""}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetDefault(naam.id)}
                        className={`p-2 rounded-xl transition-colors cursor-pointer ${
                          isDefault ? "text-amber-500" : "opacity-45 hover:opacity-100"
                        }`}
                        title={isDefault ? "Default Naam" : "Set as Default Naam"}
                      >
                        <Star className={`w-4 h-4 ${isDefault ? "fill-current" : ""}`} />
                      </button>
                    </div>
                  </div>

                  <p
                    className={`font-sanskrit text-xl font-bold leading-relaxed ${
                      isLight ? "text-[#1b1740]" : isLightCanvas ? "text-stone-900" : "text-amber-200"
                    }`}
                  >
                    {naam.devanagari}
                  </p>
                  <p className="text-xs italic opacity-75">{naam.transliteration}</p>
                  <p className="text-xs leading-relaxed opacity-85">
                    {meaningLang === "hi" ? naam.meaningHi : naam.meaningEn}
                  </p>
                  <p className="text-[11px] opacity-60 flex items-center gap-1.5">
                    <BookOpen className="w-3 h-3 shrink-0" />
                    <span>{naam.sourceLineage}</span>
                  </p>
                </div>

                <div className="pt-3 border-t border-current/10 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectNaam(naam.id)}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                      isActive
                        ? "bg-emerald-500/15 border border-emerald-500/40 text-emerald-500"
                        : "bg-amber-500 hover:bg-amber-400 text-stone-950"
                    }`}
                  >
                    {isActive && <Check className="w-3.5 h-3.5" />}
                    <span>{isActive ? "Active in Counter" : "Chant This Naam"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onLearnRelatedPooja(naam)}
                    className="text-xs font-semibold text-amber-500 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Related Pooja</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
