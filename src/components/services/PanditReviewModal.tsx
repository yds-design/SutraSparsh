import React from "react";
import type { PanditProfile } from "../../types/pandit";
import { type AppTheme } from "../../types";
import { PanditReviewsDrawer } from "./PanditReviewsDrawer";

export interface PanditReviewModalProps {
  pandit: PanditProfile | null;
  isOpen: boolean;
  onClose: () => void;
  theme?: AppTheme;
  onReviewSubmitted?: () => void;
}

/**
 * Paper-Cut Devotee Feedback Modal — delegates directly to the unified
 * portaled PanditReviewsDrawer in "write" mode so every feedback entry point
 * (card quick-rate, drawer CTA, or Full Credentials modal) shares the exact
 * same zero-clutter tactile cardstock flow and z-[1100] portal elevation.
 */
export const PanditReviewModal: React.FC<PanditReviewModalProps> = ({
  pandit,
  isOpen,
  onClose,
  theme = "light",
  onReviewSubmitted,
}) => {
  return (
    <PanditReviewsDrawer
      pandit={pandit}
      isOpen={isOpen}
      onClose={onClose}
      theme={theme}
      initialView="write"
      onFeedbackSubmitted={() => {
        onReviewSubmitted?.();
      }}
    />
  );
};
