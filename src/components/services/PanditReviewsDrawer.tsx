import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import type { PanditProfile } from "../../types/pandit";
import { ModalPortal } from "../ModalPortal";
import {
  DevoteeFeedbackModule,
  RATING_LABELS,
  EXPERIENCE_TAGS,
  formatInitialsPrivacyName,
} from "./DevoteeFeedbackModule";
import { type AppTheme } from "../../types";

export { RATING_LABELS, EXPERIENCE_TAGS, formatInitialsPrivacyName };

export interface PanditReviewsDrawerProps {
  pandit: PanditProfile | null;
  isOpen: boolean;
  onClose: () => void;
  theme?: AppTheme;
  initialView?: "list" | "write";
  onFeedbackSubmitted?: (message: string) => void;
}

export const PanditReviewsDrawer: React.FC<PanditReviewsDrawerProps> = ({
  pandit,
  isOpen,
  onClose,
  initialView = "list",
  onFeedbackSubmitted,
}) => {
  const [viewMode, setViewMode] = useState<"list" | "write">(initialView);

  useEffect(() => {
    if (!isOpen) return;
    setViewMode(initialView);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, initialView, pandit?.id, onClose]);

  if (!isOpen || !pandit) return null;

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reviews-drawer-title"
        className="vc-modal-backdrop animate-fadeIn"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="vc-modal-frame max-w-xl animate-scaleUp"
        >
          <div className="vc-modal-sheet">
            {/* Confined 32px Scalloped Festive Paper Band */}
            <div className="vc-modal-top-band" aria-hidden="true">
              <div className="absolute inset-x-0 top-1.5 flex items-center justify-center gap-2 opacity-85">
                <span className="w-1.5 h-1.5 rounded-full bg-[#fff8ea]" />
                <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#fff8ea]">
                  {viewMode === "write"
                    ? "Yajamana Feedback • समीक्षा"
                    : "Verified Devotee Reviews"}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#fff8ea]" />
              </div>
            </div>

            {/* Clean Header Zone */}
            <div className="px-5 sm:px-6 pt-4 pb-3.5 bg-[var(--vc-paper-cream-top)] border-b-2 border-dashed border-[#dcb878]/70 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h2
                  id="reviews-drawer-title"
                  className="pc-display text-lg sm:text-xl font-black text-[var(--vc-ink-navy)] leading-tight"
                >
                  {viewMode === "write"
                    ? `Share Feedback for ${pandit.name}`
                    : "Devotee Reviews & Feedback"}
                </h2>
                <p className="text-xs font-bold text-[var(--vc-ink-secondary)] mt-0.5 truncate">
                  {pandit.name}
                  {pandit.sanskritName ? ` (${pandit.sanskritName})` : ""} •{" "}
                  {pandit.location.city}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close reviews drawer"
                className="shrink-0 w-9 h-9 rounded-full bg-[#f6e4c2] text-[#2a2150] hover:bg-[#ffd98a] shadow-[0_2px_0_rgba(110,60,15,0.25)] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Embedded Paper-Cut Devotee Feedback & Rating Module */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1">
              <DevoteeFeedbackModule
                pandit={pandit}
                initialView={initialView}
                onViewChange={setViewMode}
                onFeedbackSubmitted={(msg) => onFeedbackSubmitted?.(msg)}
              />
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
