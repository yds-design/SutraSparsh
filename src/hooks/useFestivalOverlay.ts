import { useCallback, useEffect, useState } from "react";
import type { EffectiveFestival } from "../types/festival";
import { loadFestivalRuntimeState } from "../services/festival.service";
import {
  dismissFestival,
  getParticleCount,
  isFestivalDismissed,
  resolvePreviewFestival,
  selectActiveFestival,
} from "../utils/festivalEngine";

export interface UseFestivalOverlayResult {
  festival: EffectiveFestival | null;
  particleCount: number;
  reducedMotion: boolean;
  isPageHidden: boolean;
  isDismissed: boolean;
  dismiss: () => void;
}

/**
 * Client-only hook driving the single root <FestivalOverlay /> component.
 * Safe for SSR/pre-rendering: touches window, Date, localStorage, and matchMedia only in effects.
 */
export function useFestivalOverlay(): UseFestivalOverlayResult {
  const [festival, setFestival] = useState<EffectiveFestival | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isPageHidden, setIsPageHidden] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(1280);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    setViewportWidth(window.innerWidth);
    setIsPageHidden(document.hidden);

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(motionQuery.matches);

    const handleMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    const handleVisibility = () => setIsPageHidden(document.hidden);
    const handleResize = () => setViewportWidth(window.innerWidth);

    motionQuery.addEventListener?.("change", handleMotionChange);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("resize", handleResize, { passive: true });

    let cancelled = false;

    const load = async () => {
      const params = new URLSearchParams(window.location.search);
      const previewId = params.get("festivalPreview");

      const { config, calendar } = await loadFestivalRuntimeState({
        nowMs: Date.now(),
        previewMode: Boolean(previewId),
      });

      if (cancelled) return;

      const selected = previewId
        ? resolvePreviewFestival(calendar, previewId, config)
        : selectActiveFestival(calendar, config, Date.now());

      if (!selected) {
        setFestival(null);
        setIsDismissed(false);
        return;
      }

      setFestival(selected);
      // Local preview ignores prior dismissal so developers can inspect repeatedly.
      setIsDismissed(
        selected.isPreview ? false : isFestivalDismissed(selected.id, selected.endAt)
      );
    };

    void load();

    return () => {
      cancelled = true;
      motionQuery.removeEventListener?.("change", handleMotionChange);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const dismiss = useCallback(() => {
    if (!festival) return;
    if (!festival.isPreview) {
      dismissFestival(festival.id, festival.endAt);
    }
    setIsDismissed(true);
  }, [festival]);

  const particleCount = festival
    ? getParticleCount(festival.effectiveDensity, viewportWidth, Boolean(festival.calmObservance))
    : 0;

  return {
    festival,
    particleCount,
    reducedMotion,
    isPageHidden,
    isDismissed,
    dismiss,
  };
}
