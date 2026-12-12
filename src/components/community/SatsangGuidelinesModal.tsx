import React from "react";
import { ShieldCheck, Check, X } from "lucide-react";
import { ModalPortal } from "../ModalPortal";
import { PaperCutLandscape } from "../PaperCutLandscape";

interface SatsangGuidelinesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept: () => void;
  isLight?: boolean;
}

export const SatsangGuidelinesModal: React.FC<SatsangGuidelinesModalProps> = ({
  isOpen,
  onClose,
  onAccept,
  isLight = true,
}) => {
  if (!isOpen) return null;

  const guidelines = [
    {
      glyph: "स",
      badgeBg: "#f2a33a",
      badgeFg: "#2a1305",
      sanskrit: "सत्यम् (Satyam)",
      title: "Truthful & Authentic Inquiry",
      desc: "Share genuine realizations, study reflections, and questions born of authentic spiritual seeking.",
    },
    {
      glyph: "अ",
      badgeBg: "#2a8a8c",
      badgeFg: "#ffffff",
      sanskrit: "अहिंसा (Ahiṃsā)",
      title: "Respectful & Non-Harmful Speech",
      desc: "Express differing philosophical viewpoints with kindness. Harassment, personal attacks, and intolerance are strictly prohibited.",
    },
    {
      glyph: "स्व",
      badgeBg: "#27306b",
      badgeFg: "#fff6e6",
      sanskrit: "स्वाध्याय (Svādhyāya)",
      title: "Rooted in Sacred Wisdom",
      desc: "Anchor discussions in the timeless teachings of Bhagavad Gītā, Upaniṣads, and Yoga Sūtras to uplift the collective mind.",
    },
    {
      glyph: "शौ",
      badgeBg: "#3f8f4a",
      badgeFg: "#ffffff",
      sanskrit: "शौचम् (Śaucam)",
      title: "Cleanliness & No Commercial Spam",
      desc: "No advertisements, commercial schemes, cryptocurrency, external spam links, or self-promotion.",
    },
  ];

  const cardSurface = isLight ? "#fffaf0" : "#241c33";

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#17121f]/75 backdrop-blur-md animate-fadeIn overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="guidelines-title"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg rounded-t-[44px] rounded-b-[28px] bg-[var(--pc-card)] text-[var(--pc-ink)] shadow-[0_8px_0_var(--pc-edge),0_28px_48px_-14px_rgba(23,18,31,0.55)] overflow-hidden relative pc-unfold-arch my-auto"
        >
          {/* Layered Paper-Cut Sanctuary Header */}
          <div className="relative h-32 sm:h-36 overflow-hidden">
            <PaperCutLandscape
              palette={isLight ? "dawn" : "dusk"}
              edgeColor={cardSurface}
              showBoat={true}
            />
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-[var(--pc-card)] text-[var(--pc-ink)] shadow-[0_3px_0_var(--pc-edge)] hover:scale-105 active:translate-y-0.5 transition-all flex items-center justify-center cursor-pointer"
              aria-label="Close guidelines"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="absolute left-6 bottom-5 z-10 flex items-center gap-3">
              <div className="w-11 h-11 rounded-t-full rounded-b-xl bg-[#27306b] text-[#f6c453] shadow-[0_4px_0_#161b45] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="bg-[var(--pc-card)]/92 backdrop-blur-xs px-3.5 py-1.5 rounded-2xl shadow-[0_3px_0_var(--pc-edge)]">
                <span className="block text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#d9472b]">
                  Satsang Maryādā • सत्संग मर्यादा
                </span>
                <h2
                  id="guidelines-title"
                  className="pc-display text-lg sm:text-xl font-extrabold text-[var(--pc-ink)] leading-tight"
                >
                  Community Principles &amp; Code
                </h2>
              </div>
            </div>
          </div>

          <div className="px-6 pb-6 pt-3 sm:px-7 sm:pb-7 space-y-5">
            <p className="text-xs sm:text-sm leading-relaxed text-[var(--pc-ink-soft)]">
              SutraSparsh Community is a sacred virtual <em>Satsang Mandali</em> where seekers,
              practitioners, and scholars gather to deepen contemplation. By entering, you commit to
              honoring these core principles:
            </p>

            {/* Layered Paper-Cut Guidelines List */}
            <div className="space-y-2.5 max-h-[42vh] overflow-y-auto pr-1">
              {guidelines.map((g, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3.5 rounded-[18px] bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] shadow-[0_3px_0_var(--pc-edge)] transition-transform hover:-translate-y-0.5"
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: g.badgeBg, color: g.badgeFg }}
                    className="w-9 h-10 rounded-t-full rounded-b-lg pc-deva text-base font-bold flex items-center justify-center shrink-0 shadow-[0_3px_0_rgba(42,31,61,0.18)]"
                  >
                    {g.glyph}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mb-0.5">
                      <span className="pc-deva text-xs font-bold text-[#d9472b]">
                        {g.sanskrit}
                      </span>
                      <span className="text-xs sm:text-[13px] font-extrabold text-[var(--pc-ink)]">
                        {g.title}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--pc-ink-soft)]">{g.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Tactile Paper-Cut Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onAccept}
                className="pc-btn w-full sm:flex-1 py-3 px-6 text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>I Commit &amp; Enter Satsang</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="pc-btn pc-btn-secondary w-full sm:w-auto py-3 px-5 text-xs cursor-pointer"
              >
                View Feed Only
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
