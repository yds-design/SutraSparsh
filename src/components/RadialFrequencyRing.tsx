import React, { useEffect, useRef } from "react";
import { recitationEngine } from "../utils/recitationEngine";
import { getWaveformThemePalette } from "./AudioWaveformCanvas";
import type { AppTheme } from "../types";

export interface RadialFrequencyRingProps {
  isPlaying: boolean;
  theme?: AppTheme | string;
  barCount?: number;
  ringSpread?: number;
  className?: string;
}

/**
 * Samples a point (x, y) and outward unit normal (nx, ny) at normalized perimeter
 * parameter t in [0, 1) along a rounded-stadium (pill) contour centered at (cx, cy).
 */
function samplePillPerimeter(
  t: number,
  cx: number,
  cy: number,
  straightLen: number,
  radius: number
): { x: number; y: number; nx: number; ny: number } {
  const halfStraight = straightLen / 2;
  const arcLen = Math.PI * radius;
  const totalPerimeter = 2 * straightLen + 2 * arcLen;
  let dist = ((t % 1) + 1) % 1 * totalPerimeter;

  // 1. Top straight segment (left -> right)
  if (dist < straightLen) {
    return {
      x: cx - halfStraight + dist,
      y: cy - radius,
      nx: 0,
      ny: -1,
    };
  }
  dist -= straightLen;

  // 2. Right semicircle (top -> bottom, angle -PI/2 -> +PI/2)
  if (dist < arcLen) {
    const angle = -Math.PI / 2 + (dist / arcLen) * Math.PI;
    const nx = Math.cos(angle);
    const ny = Math.sin(angle);
    return {
      x: cx + halfStraight + nx * radius,
      y: cy + ny * radius,
      nx,
      ny,
    };
  }
  dist -= arcLen;

  // 3. Bottom straight segment (right -> left)
  if (dist < straightLen) {
    return {
      x: cx + halfStraight - dist,
      y: cy + radius,
      nx: 0,
      ny: 1,
    };
  }
  dist -= straightLen;

  // 4. Left semicircle (bottom -> top, angle +PI/2 -> +3*PI/2)
  const angle = Math.PI / 2 + (dist / arcLen) * Math.PI;
  const nx = Math.cos(angle);
  const ny = Math.sin(angle);
  return {
    x: cx - halfStraight + nx * radius,
    y: cy + ny * radius,
    nx,
    ny,
  };
}

/**
 * Live radial audio frequency visualizer ring rendered around the Recite button
 * during 432Hz Sanskrit mantra chanting. Reads real-time frequency bins from
 * recitationEngine and radiates smooth golden/saffron bars along the button's contour.
 */
export const RadialFrequencyRing: React.FC<RadialFrequencyRingProps> = ({
  isPlaying,
  theme = "light",
  barCount = 44,
  ringSpread = 15,
  className = "",
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const smoothedRef = useRef<number[]>(new Array(barCount).fill(0));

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
    let startTs = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      const rect = parent?.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssWidth = Math.max(88, Math.ceil((rect?.width || 116) + ringSpread * 2));
      const cssHeight = Math.max(58, Math.ceil((rect?.height || 38) + ringSpread * 2));

      if (
        canvas.width !== Math.floor(cssWidth * dpr) ||
        canvas.height !== Math.floor(cssHeight * dpr)
      ) {
        canvas.width = Math.floor(cssWidth * dpr);
        canvas.height = Math.floor(cssHeight * dpr);
      }
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const drawFrame = (now: number) => {
      if (isDisposed) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;
      ctx.clearRect(0, 0, width, height);

      if (!isPlaying) {
        // Decay smoothly to zero when stopped
        let anyEnergy = false;
        for (let i = 0; i < barCount; i++) {
          const val = (smoothedRef.current[i] || 0) * 0.78;
          smoothedRef.current[i] = val < 0.01 ? 0 : val;
          if (smoothedRef.current[i] > 0) anyEnergy = true;
        }
        if (!anyEnergy) return;
      }

      const elapsedSec = (now - startTs) / 1000;
      const targetSamples = isPlaying
        ? recitationEngine.getWaveformSamples(barCount)
        : new Array<number>(barCount).fill(0);

      if (smoothedRef.current.length !== barCount) {
        smoothedRef.current = new Array(barCount).fill(0);
      }

      const btnW = Math.max(40, width - ringSpread * 2);
      const btnH = Math.max(28, height - ringSpread * 2);
      const baseRadius = btnH / 2 + 2.5;
      const straightLen = Math.max(0, btnW - btnH);
      const cx = width / 2;
      const cy = height / 2;

      // 432Hz sub-harmonic breathing wave (4.32 rad/s gentle meditative pulse)
      const harmonicBreath = prefersReducedMotion
        ? 0.5
        : 0.5 + 0.5 * Math.sin(elapsedSec * 4.32);

      let avgEnergy = 0;
      for (let i = 0; i < barCount; i++) {
        const rawTarget = isPlaying
          ? prefersReducedMotion
            ? 0.34 + ((i * 5) % 4) * 0.08
            : targetSamples[i]
          : 0;
        const prev = smoothedRef.current[i] ?? 0;
        const nextVal = prev + (rawTarget - prev) * (isPlaying ? 0.32 : 0.22);
        smoothedRef.current[i] = nextVal;
        avgEnergy += nextVal;
      }
      avgEnergy /= Math.max(1, barCount);

      // 1. Soft 432Hz Harmonic Resonance Halo Ring hugging the button
      const haloRadius = baseRadius + 1.5 + avgEnergy * 3.5 + harmonicBreath * 1.5;
      ctx.save();
      ctx.beginPath();
      const halfS = straightLen / 2;
      ctx.moveTo(cx - halfS, cy - haloRadius);
      ctx.lineTo(cx + halfS, cy - haloRadius);
      ctx.arc(cx + halfS, cy, haloRadius, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(cx - halfS, cy + haloRadius);
      ctx.arc(cx - halfS, cy, haloRadius, Math.PI / 2, (Math.PI * 3) / 2);
      ctx.closePath();
      ctx.strokeStyle = palette.glow;
      ctx.lineWidth = 1.5 + avgEnergy * 1.5;
      ctx.globalAlpha = Math.min(0.85, 0.25 + avgEnergy * 0.75);
      ctx.stroke();
      ctx.restore();

      // 2. Live Radial Frequency Rays around the stadium perimeter
      const maxBarLen = Math.max(6, ringSpread - 2.5);
      ctx.save();
      ctx.lineCap = "round";

      for (let i = 0; i < barCount; i++) {
        const t = i / barCount;
        const energy = smoothedRef.current[i] || 0;
        if (energy <= 0.015) continue;

        // Subtle 432Hz harmonic shimmer across neighboring rays
        const shimmer = prefersReducedMotion
          ? 1
          : 0.86 + 0.14 * Math.sin(elapsedSec * 6.48 + i * 0.65);
        const len = Math.max(2.5, Math.min(maxBarLen, energy * maxBarLen * shimmer + 2));

        const { x, y, nx, ny } = samplePillPerimeter(t, cx, cy, straightLen, baseRadius);
        const x2 = x + nx * len;
        const y2 = y + ny * len;

        const grad = ctx.createLinearGradient(x, y, x2, y2);
        grad.addColorStop(0, palette.primary);
        grad.addColorStop(0.65, palette.secondary);
        grad.addColorStop(1, "rgba(246, 196, 83, 0.25)");

        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.1;
        ctx.shadowColor = palette.glow;
        ctx.shadowBlur = 4;

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();

      if (isPlaying && !prefersReducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      } else if (!isPlaying && avgEnergy > 0.01) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    if (isPlaying) {
      startTs = performance.now();
    }
    rafId = requestAnimationFrame(drawFrame);

    const parent = canvas.parentElement;
    const ro =
      typeof ResizeObserver !== "undefined" && parent
        ? new ResizeObserver(() => {
            resize();
            drawFrame(performance.now());
          })
        : null;
    if (parent && ro) ro.observe(parent);

    return () => {
      isDisposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [isPlaying, theme, barCount, ringSpread]);

  return (
    <canvas
      ref={canvasRef}
      id="recite-radial-visualizer"
      aria-hidden="true"
      className={`pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-0 transition-opacity duration-300 ${
        isPlaying ? "opacity-100" : "opacity-0"
      } ${className}`}
    />
  );
};
