import React, { useEffect, useState, useMemo } from "react";
import { X } from "lucide-react";
import { ModalPortal } from "./ModalPortal";
import { PaperCutLandscape, type LandscapePaletteKey } from "./PaperCutLandscape";

interface DailyPromoPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onExploreToday?: () => void;
  onNavigateTab?: (tab: string) => void;
  todayVerse?: {
    devanagari: string;
    translation: string;
    source: string;
  };
}

interface LaunchSlide {
  palette: LandscapePaletteKey;
  title: string;
  description: string;
  features: string[];
  ctaLabel: string;
  targetTab: "jap" | "today" | "community";
  showBoat: boolean;
}

const CONFETTI_COLORS = ["#f2a33a", "#d9472b", "#2a8a8c", "#f6c453", "#e98a7a", "#7a4fa3"];

export const DailyPromoPopup: React.FC<DailyPromoPopupProps> = ({
  isOpen,
  onClose,
  onExploreToday,
  onNavigateTab,
  todayVerse = {
    devanagari: "योगः कर्मसु कौशलम्",
    translation: "Excellence and harmony in action is Yoga.",
    source: "Bhagavad Gita 2.50",
  },
}) => {
  const [slideIndex, setSlideIndex] = useState(0);
  const [isClosing, setIsClosing] = useState(false);

  const slides: LaunchSlide[] = useMemo(
    () => [
      {
        palette: "dawn",
        title: "Naam Jap is live",
        description:
          "Chant 108 names a day. Tap the golden prayer bead to count, hear a soft bell, and watch the mala fill.",
        features: ["Tap to count", "Bell sound", "Daily streak"],
        ctaLabel: "Start my first mala",
        targetTab: "jap",
        showBoat: true,
      },
      {
        palette: "dusk",
        title: "Today's sacred verse",
        description: todayVerse.translation,
        features: ["Panchang", "Reminders", "Hindi · English"],
        ctaLabel: "Explore today's verse",
        targetTab: "today",
        showBoat: false,
      },
      {
        palette: "forest",
        title: "Sit with others",
        description:
          "Join live satsang circles, reflect on the verse of the day, and light a diya for thoughtful posts.",
        features: ["Live rooms", "Circles", "Respectful"],
        ctaLabel: "Join a circle",
        targetTab: "community",
        showBoat: false,
      },
    ],
    [todayVerse]
  );

  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 20 }).map((_, i) => ({
        id: i,
        left: `${(i * 5.2 + (i % 3) * 2.3) % 96}%`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        isPetal: i % 2 === 1,
        delay: `${(i % 7) * 0.11}s`,
        duration: `${2.7 + (i % 5) * 0.35}s`,
      })),
    []
  );

  const triggerClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    try {
      const todayStr = new Date().toISOString().slice(0, 10);
      localStorage.setItem("sutrasparsh_promo_last_date", todayStr);
    } catch {}
    setTimeout(() => {
      setIsClosing(false);
      setSlideIndex(0);
      onClose();
    }, 280);
  };

  const handleCtaClick = () => {
    const target = slides[slideIndex].targetTab;
    triggerClose();
    if (target === "today" && onExploreToday) {
      onExploreToday();
    } else if (onNavigateTab) {
      onNavigateTab(target);
    } else if (onExploreToday) {
      onExploreToday();
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setSlideIndex(0);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") triggerClose();
      if (e.key === "ArrowRight") setSlideIndex((i) => Math.min(2, i + 1));
      if (e.key === "ArrowLeft") setSlideIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const activeSlide = slides[slideIndex];

  return (
    <ModalPortal>
      <div
        id="sutrasparsh-daily-promo-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="SutraSparsh Launch Welcome"
        onClick={triggerClose}
        className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-hidden transition-opacity duration-300 backdrop-blur-[3px] select-none ${
          isClosing ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
        style={{ backgroundColor: "rgba(32, 18, 52, 0.58)" }}
      >
        {/* Falling Paper-Cut Confetti */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-10">
          {confettiPieces.map((c) => (
            <span
              key={c.id}
              className="absolute top-[-14px] w-[9px] h-[13px] pc-confetti-bit"
              style={{
                left: c.left,
                backgroundColor: c.color,
                borderRadius: c.isPetal ? "50% 50% 50% 0" : "2px",
                animationDelay: c.delay,
                animationDuration: c.duration,
              }}
            />
          ))}
        </div>

        {/* Unfolding Paper-Cut Arch Modal */}
        <div
          id="sutrasparsh-daily-promo-card"
          onClick={(e) => e.stopPropagation()}
          className={`relative z-20 w-full max-w-[336px] sm:max-w-[360px] bg-[var(--pc-card)] text-[var(--pc-ink)] rounded-t-[156px] rounded-b-[28px] overflow-hidden text-center shadow-[0_7px_0_var(--pc-edge),0_34px_44px_-16px_rgba(0,0,0,0.65)] pc-unfold-arch transition-transform duration-300 ${
            isClosing ? "scale-95 opacity-0" : ""
          }`}
        >
          {/* Close Button */}
          <button
            id="btn-close-daily-promo"
            type="button"
            onClick={triggerClose}
            aria-label="Close welcome popup"
            className="absolute right-4 top-4 z-30 w-8 h-8 rounded-full border-0 bg-[var(--pc-card)] text-[var(--pc-ink)] shadow-[0_3px_0_var(--pc-edge)] hover:scale-105 active:scale-95 flex items-center justify-center cursor-pointer transition-transform"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Arched Paper-Cut Landscape Header */}
          <div className="h-[172px] relative">
            <PaperCutLandscape
              palette={activeSlide.palette}
              edgeColor="var(--pc-card, #fffaf0)"
              showBoat={activeSlide.showBoat}
            />
          </div>

          {/* Slide Body */}
          <div key={slideIndex} className="px-6 pt-3 pb-6 animate-fadeIn">
            <div className="pc-eyebrow">New · {slideIndex + 1} of 3</div>

            <h2 className="pc-display text-[25px] leading-[1.12] mt-1 mb-2">
              {activeSlide.title}
            </h2>

            {slideIndex === 1 && todayVerse?.devanagari && (
              <div className="pc-deva text-[17px] font-bold text-[#d9472b] leading-snug mb-1.5">
                {todayVerse.devanagari}
              </div>
            )}

            <p className="text-[13px] opacity-80 leading-relaxed mb-3.5 px-1">
              {activeSlide.description}
            </p>

            {/* Clean Unboxed Feature Highlights */}
            <div className="flex items-center justify-center gap-2 text-[11px] font-semibold opacity-75 mb-4">
              {activeSlide.features.map((feat, idx) => (
                <React.Fragment key={feat}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <span>{feat}</span>
                </React.Fragment>
              ))}
            </div>

            {/* Primary Tactile Paper-Cut CTA */}
            <button
              id="btn-explore-today-promo-cta"
              type="button"
              onClick={handleCtaClick}
              className="pc-btn w-full"
            >
              {activeSlide.ctaLabel}
            </button>

            {/* Step Indicator Dots */}
            <div className="flex items-center justify-center gap-2 mt-4 mb-2" role="tablist" aria-label="Welcome slides">
              {slides.map((s, idx) => (
                <button
                  key={s.title}
                  type="button"
                  role="tab"
                  aria-selected={idx === slideIndex}
                  aria-label={`Slide ${idx + 1}: ${s.title}`}
                  onClick={() => setSlideIndex(idx)}
                  className={`h-2 rounded-full border-0 cursor-pointer transition-all duration-300 ${
                    idx === slideIndex
                      ? "w-6 bg-[#d9472b]"
                      : "w-2 bg-[#dccaa0] hover:bg-[#c8b282]"
                  }`}
                />
              ))}
            </div>

            {/* Next / Dismiss Link */}
            <button
              type="button"
              onClick={() => {
                if (slideIndex < slides.length - 1) {
                  setSlideIndex((i) => i + 1);
                } else {
                  triggerClose();
                }
              }}
              className="text-xs font-semibold opacity-75 hover:opacity-100 bg-transparent border-0 cursor-pointer py-1 px-3"
            >
              {slideIndex < slides.length - 1 ? "Next ›" : "Maybe later"}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
