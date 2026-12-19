import React, { useState } from "react";
import { PaperCutLandscape, type LandscapePaletteKey } from "./PaperCutLandscape";

interface DeckScriptureCard {
  id: string;
  title: string;
  devanagari: string;
  palette: LandscapePaletteKey;
  tag1: string;
  tag2: string;
  traditionFilter: string;
  showBoat: boolean;
}

const DECK_CARDS: DeckScriptureCard[] = [
  {
    id: "gita",
    title: "Bhagavad Gita",
    devanagari: "भगवद्गीता",
    palette: "dawn",
    tag1: "18 chapters",
    tag2: "700 verses",
    traditionFilter: "Bhagavad Gita",
    showBoat: true,
  },
  {
    id: "yoga",
    title: "Yoga Sutras",
    devanagari: "योगसूत्र",
    palette: "dusk",
    tag1: "4 padas",
    tag2: "196 sutras",
    traditionFilter: "Patanjali",
    showBoat: false,
  },
  {
    id: "vedas",
    title: "Vedic Chants & Chalisa",
    devanagari: "वैदिक सूक्त एवं स्तोत्र",
    palette: "rose",
    tag1: "Sacred chants",
    tag2: "432Hz Audio",
    traditionFilter: "Vedas",
    showBoat: true,
  },
  {
    id: "upanishads",
    title: "Upanishads",
    devanagari: "उपनिषद्",
    palette: "forest",
    tag1: "10 principal",
    tag2: "Advaita Bhashya",
    traditionFilter: "Upanishads",
    showBoat: false,
  },
];

const MOOD_TILES = [
  {
    title: "Calm",
    devanagari: "शान्ति",
    c: "#2a8a8c",
    c2: "#1f6f78",
    r: "-1deg",
    category: "Mind & Meditation",
  },
  {
    title: "Courage",
    devanagari: "शौर्य",
    c: "#d9472b",
    c2: "#a8341d",
    r: "1.1deg",
    category: "Karma Yoga",
  },
  {
    title: "Gratitude",
    devanagari: "कृतज्ञता",
    c: "#3f8f4a",
    c2: "#2b6e35",
    r: "0.9deg",
    category: "Vedic Chants",
  },
  {
    title: "Wisdom",
    devanagari: "ज्ञान",
    c: "#7a4fa3",
    c2: "#5d3a85",
    r: "-1.1deg",
    category: "Jnana / Vedanta",
  },
];

const UPCOMING_TICKETS = [
  {
    eyebrow: "Upcoming",
    title: "Pradosh Vrat",
    subtitle: "Evening Shiva sadhana",
    query: "shiva",
  },
  {
    eyebrow: "Full Moon",
    title: "Purnima",
    subtitle: "Satyanarayan & dhyana",
    query: "peace",
  },
  {
    eyebrow: "Sacred Tithi",
    title: "Ekadashi",
    subtitle: "Fasting & Naam Jap",
    query: "karma",
  },
  {
    eyebrow: "Community",
    title: "Gita Jayanti",
    subtitle: "Read chapter 2 together",
    query: "gita",
  },
];

interface PaperCutExploreShowcaseProps {
  onSelectTradition: (tradition: string) => void;
  onSelectCategory: (category: string) => void;
  onQuickSearch: (query: string) => void;
}

export const PaperCutExploreShowcase: React.FC<PaperCutExploreShowcaseProps> = ({
  onSelectTradition,
  onSelectCategory,
  onQuickSearch,
}) => {
  const [positions, setPositions] = useState<number[]>([0, 1, 2, 3]);
  const [isFlying, setIsFlying] = useState(false);
  const [flyDirection, setFlyDirection] = useState<"next" | "prev">("next");

  const topCardIndex = positions.indexOf(0);
  const topCard = DECK_CARDS[topCardIndex] || DECK_CARDS[0];

  const handleNextCard = () => {
    if (isFlying) return;
    setFlyDirection("next");
    setIsFlying(true);
    setTimeout(() => {
      setIsFlying(false);
      setPositions((prev) => prev.map((pos) => (pos + 3) % 4));
    }, 340);
  };

  const handlePrevCard = () => {
    if (isFlying) return;
    setFlyDirection("prev");
    setPositions((prev) => prev.map((pos) => (pos + 1) % 4));
    setIsFlying(true);
    setTimeout(() => {
      setIsFlying(false);
    }, 380);
  };

  const handleOpenTopCard = () => {
    onSelectTradition(topCard.traditionFilter);
    const resultsEl = document.getElementById("explore-scripture-results");
    if (resultsEl) {
      resultsEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="space-y-8">
      {/* Top 2-Column Showcase: Stacked Paper-Cut Deck + Editorial Intro & Moods */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Interactive Flickable Paper-Cut Scripture Deck */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="relative w-full max-w-[390px] h-[346px]">
            {DECK_CARDS.map((card, idx) => {
              const pos = positions[idx];
              const isTop = pos === 0;
              return (
                <div
                  key={card.id}
                  data-pos={pos}
                  onClick={() => {
                    if (isTop) handleNextCard();
                  }}
                  role={isTop ? "button" : undefined}
                  tabIndex={isTop ? 0 : -1}
                  onKeyDown={(e) => {
                    if (isTop && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      handleNextCard();
                    }
                  }}
                  aria-label={isTop ? `${card.title} — tap to cycle deck` : card.title}
                  className={`pc-deck-card h-[312px] ${
                    isTop ? "cursor-pointer" : "pointer-events-none"
                  } ${isTop && isFlying ? (flyDirection === "prev" ? "pc-deck-fly-prev" : "pc-deck-fly") : ""}`}
                >
                  <div className="h-[154px]">
                    <PaperCutLandscape
                      palette={card.palette}
                      edgeColor="var(--pc-card, #fffaf0)"
                      showBoat={card.showBoat}
                    />
                  </div>
                  <div className="px-5 pt-3 pb-4">
                    <h3 className="pc-display text-[23px] leading-tight">{card.title}</h3>
                    <div className="pc-deva text-[15px] opacity-75 mt-0.5">{card.devanagari}</div>
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <span className="pc-tag">{card.tag1}</span>
                      <span className="pc-tag">{card.tag2}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-2.5 mt-2">
            <button
              type="button"
              onClick={handlePrevCard}
              className="pc-btn pc-btn-secondary"
              aria-label="Previous scripture card"
            >
              ‹ Prev
            </button>
            <button
              type="button"
              onClick={handleNextCard}
              className="pc-btn pc-btn-secondary"
              aria-label="Next scripture card"
            >
              Next ›
            </button>
            <button
              type="button"
              onClick={handleOpenTopCard}
              className="pc-btn"
            >
              Open {topCard.title.split(" ")[0]}
            </button>
          </div>
        </div>

        {/* Right: Explore Heading + By Mood 4 Thick-Edge Tiles */}
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-1.5">
            <div className="pc-eyebrow">Sacred Scripture Library · दर्शन</div>
            <h1 className="pc-display text-3xl sm:text-4xl lg:text-[42px] leading-[1.08]">
              Explore timeless scriptures by tradition or mood
            </h1>
            <p className="text-sm opacity-80 max-w-2xl leading-relaxed">
              Flick through the stacked scripture deck or choose a contemplative mood below to
              study authentic Devanagari shlokas, transliterations, and 432Hz recitations.
            </p>
          </div>

          <div>
            <h2 className="pc-display text-xl mb-3">By mood</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {MOOD_TILES.map((mood) => (
                <button
                  key={mood.title}
                  type="button"
                  onClick={() => {
                    onSelectCategory(mood.category);
                    const resultsEl = document.getElementById("explore-scripture-results");
                    if (resultsEl) {
                      resultsEl.scrollIntoView({ behavior: "smooth", block: "start" });
                    }
                  }}
                  className="pc-tile h-[96px] justify-end"
                  style={
                    {
                      "--c": mood.c,
                      "--c2": mood.c2,
                      "--r": mood.r,
                    } as React.CSSProperties
                  }
                >
                  <b className="pc-display text-lg leading-tight">{mood.title}</b>
                  <small className="pc-deva text-xs opacity-90">{mood.devanagari}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Coming Up — Notched Paper-Cut Festival Tickets */}
      <div className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="pc-display text-xl sm:text-2xl">Coming up</h2>
          <span className="text-xs opacity-70">Sacred observances</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {UPCOMING_TICKETS.map((tkt) => (
            <button
              key={tkt.title}
              type="button"
              onClick={() => onQuickSearch(tkt.query)}
              className="pc-ticket-wrap text-left bg-transparent border-0 p-0 cursor-pointer group"
            >
              <div className="pc-ticket px-4 py-3.5 transition-transform duration-200 group-hover:-translate-y-1">
                <span className="pc-eyebrow block">{tkt.eyebrow}</span>
                <b className="pc-display text-[17px] leading-snug block mt-0.5">{tkt.title}</b>
                <hr className="border-0 border-t-2 border-dashed border-[var(--pc-edge)] my-2" />
                <span className="text-xs opacity-75 block">{tkt.subtitle}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
