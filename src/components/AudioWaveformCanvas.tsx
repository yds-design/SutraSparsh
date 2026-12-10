import React, { useEffect, useRef } from "react";
import { recitationEngine } from "../utils/recitationEngine";
import type { AppTheme } from "../types";

export interface WaveformPalette {
  primary: string;
  secondary: string;
  muted: string;
  glow: string;
  tailwindToken: string;
}

/**
 * Returns theme-matched colors for the audio waveform canvas visualizer.
 * Sandstone -> amber-500 (#f59e0b)
 * Amethyst -> purple-400 (#c084fc)
 * Parchment Dawn (light) -> antique gold (#b8801f / #d9a441)
 * Golden Hour -> warm saffron gold (#E5983B)
 * Festival -> vermilion marigold (#FF8A00)
 * Prism Pulse -> luminous violet (#936BFA)
 */
export function getWaveformThemePalette(theme?: AppTheme | string): WaveformPalette {
  switch (theme) {
    case "amethyst":
      return {
        primary: "#c084fc", // Tailwind purple-400
        secondary: "#e879f9",
        muted: "rgba(192, 132, 252, 0.26)",
        glow: "rgba(192, 132, 252, 0.4)",
        tailwindToken: "purple-400",
      };
    case "light":
      return {
        primary: "#b8801f",
        secondary: "#d9a441",
        muted: "rgba(184, 128, 31, 0.24)",
        glow: "rgba(217, 164, 65, 0.32)",
        tailwindToken: "amber-600",
      };
    case "golden-hour":
      return {
        primary: "#E5983B",
        secondary: "#F5B863",
        muted: "rgba(229, 152, 59, 0.28)",
        glow: "rgba(229, 152, 59, 0.38)",
        tailwindToken: "amber-400",
      };
    case "festival":
      return {
        primary: "#FF8A00",
        secondary: "#FFB84D",
        muted: "rgba(255, 138, 0, 0.28)",
        glow: "rgba(255, 138, 0, 0.4)",
        tailwindToken: "orange-500",
      };
    case "prism-pulse":
      return {
        primary: "#936BFA",
        secondary: "#38BDF8",
        muted: "rgba(147, 107, 250, 0.25)",
        glow: "rgba(147, 107, 250, 0.35)",
        tailwindToken: "violet-400",
      };
    case "sandstone":
    case "dark":
    default:
      return {
        primary: "#f59e0b", // Tailwind amber-500
        secondary: "#fbbf24",
        muted: "rgba(245, 158, 11, 0.26)",
        glow: "rgba(245, 158, 11, 0.38)",
        tailwindToken: "amber-500",
      };
  }
}

export interface AudioWaveformCanvasProps {
  isPlaying: boolean;
  theme?: AppTheme | string;
  progressRatio?: number;
  barCount?: number;
  height?: number;
  onSeekRatio?: (ratio: number) => void;
  className?: string;
  ariaLabel?: string;
}

export const AudioWaveformCanvas: React.FC<AudioWaveformCanvasProps> = ({
  isPlaying,
  theme = "sandstone",
  progressRatio = 0,
  barCount = 30,
  height = 28,
  onSeekRatio,
  className = "",
  ariaLabel = "Audio recitation waveform visualizer",
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const smoothedRef = useRef<number[]>(new Array(barCount).fill(0.12));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = getWaveformThemePalette(theme);
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId: number | null = null;
    let isDisposed = false;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssWidth = Math.max(80, Math.floor(rect.width || 180));
      const cssHeight = Math.max(18, height);
      if (canvas.width !== Math.floor(cssWidth * dpr) || canvas.height !== Math.floor(cssHeight * dpr)) {
        canvas.width = Math.floor(cssWidth * dpr);
        canvas.height = Math.floor(cssHeight * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const drawFrame = () => {
      if (isDisposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const h = canvas.height / dpr;

      ctx.clearRect(0, 0, width, h);

      const targetSamples = recitationEngine.getWaveformSamples(barCount);
      if (smoothedRef.current.length !== barCount) {
        smoothedRef.current = new Array(barCount).fill(0.12);
      }

      const gap = Math.max(2, Math.floor(width / (barCount * 3.1)));
      const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);
      const centerY = h / 2;
      const clampedProgress = Math.max(0, Math.min(1, progressRatio));

      for (let i = 0; i < barCount; i++) {
        const target = prefersReducedMotion && isPlaying ? 0.35 + ((i * 7) % 5) * 0.1 : targetSamples[i];
        const prev = smoothedRef.current[i] ?? 0.12;
        const lerp = isPlaying ? 0.28 : 0.16;
        const nextVal = prev + (target - prev) * lerp;
        smoothedRef.current[i] = nextVal;

        const barHeight = Math.max(3, nextVal * (h - 4));
        const x = i * (barWidth + gap);
        const y = centerY - barHeight / 2;
        const barRatio = i / Math.max(1, barCount - 1);
        const isPlayedPortion = clampedProgress === 0 || barRatio <= clampedProgress;

        if (isPlaying && isPlayedPortion) {
          const grad = ctx.createLinearGradient(x, y, x, y + barHeight);
          grad.addColorStop(0, palette.secondary);
          grad.addColorStop(0.5, palette.primary);
          grad.addColorStop(1, palette.secondary);
          ctx.fillStyle = grad;
          ctx.shadowColor = palette.glow;
          ctx.shadowBlur = 5;
        } else if (isPlayedPortion) {
          ctx.fillStyle = palette.primary;
          ctx.shadowBlur = 0;
        } else {
          ctx.fillStyle = palette.muted;
          ctx.shadowBlur = 0;
        }

        const radius = Math.min(barWidth / 2, barHeight / 2);
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, radius);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      if (isPlaying && !prefersReducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            resize();
            if (!isPlaying || prefersReducedMotion) {
              drawFrame();
            }
          })
        : null;
    ro?.observe(canvas);

    return () => {
      isDisposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [isPlaying, theme, progressRatio, barCount, height]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onSeekRatio) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeekRatio(ratio);
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      role={onSeekRatio ? "slider" : "img"}
      aria-label={ariaLabel}
      aria-valuenow={onSeekRatio ? Math.round(progressRatio * 100) : undefined}
      aria-valuemin={onSeekRatio ? 0 : undefined}
      aria-valuemax={onSeekRatio ? 100 : undefined}
      style={{ height: `${height}px` }}
      className={`w-full block select-none ${onSeekRatio ? "cursor-pointer" : ""} ${className}`}
    />
  );
};
