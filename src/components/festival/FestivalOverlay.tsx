import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { EffectiveFestival, FestivalTheme } from "../../types/festival";
import { useFestivalOverlay } from "../../hooks/useFestivalOverlay";
import { getParticleCount, getTithiDisplayLine } from "../../utils/festivalEngine";

/**
 * Small, respectful geometric inline SVG emblems (no deity faces, Om, swastika, or mantra text).
 */
export const FestivalEmblemSvg: React.FC<{ theme: FestivalTheme; className?: string }> = ({
  theme,
  className = "w-7 h-7",
}) => {
  switch (theme) {
    case "kites":
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M16 4L25 14L16 24L7 14L16 4Z" fill="#f2a33a" stroke="#c47a14" strokeWidth="1.5" />
          <path d="M16 4V24M7 14H25" stroke="#fffaf0" strokeWidth="1.2" opacity="0.85" />
          <path d="M16 24C14 26 18 27.5 16 29.5" stroke="#d9472b" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "mustard-petals":
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <ellipse cx="16" cy="10" rx="4" ry="6" fill="#f6c453" />
          <ellipse cx="16" cy="22" rx="4" ry="6" fill="#eab308" />
          <ellipse cx="10" cy="16" rx="6" ry="4" fill="#facc15" />
          <ellipse cx="22" cy="16" rx="6" ry="4" fill="#f6c453" />
          <circle cx="16" cy="16" r="3" fill="#c47a14" />
        </svg>
      );
    case "moonlight-motes":
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path
            d="M21.5 21.5A8.5 8.5 0 0 1 11 9.5a8.5 8.5 0 1 0 10.5 12Z"
            fill="#93a5d6"
            stroke="#5b6fa8"
            strokeWidth="1.2"
          />
          <circle cx="22" cy="10" r="1.4" fill="#e2e8f0" />
          <circle cx="25" cy="15" r="1" fill="#cbd5e1" />
        </svg>
      );
    case "gulal-puffs":
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="17" r="6" fill="#f9a8d4" opacity="0.88" />
          <circle cx="20" cy="14" r="5.5" fill="#fde047" opacity="0.85" />
          <circle cx="18" cy="21" r="4.5" fill="#67e8f9" opacity="0.82" />
          <circle cx="13" cy="11" r="3.5" fill="#c4b5fd" opacity="0.8" />
        </svg>
      );
    case "hibiscus-petals":
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <ellipse cx="16" cy="9" rx="4.5" ry="6" fill="#d9472b" />
          <ellipse cx="22.5" cy="14" rx="5.5" ry="4" transform="rotate(20 22.5 14)" fill="#e1563b" />
          <ellipse cx="9.5" cy="14" rx="5.5" ry="4" transform="rotate(-20 9.5 14)" fill="#c93b21" />
          <ellipse cx="12" cy="22" rx="4" ry="5.5" transform="rotate(-28 12 22)" fill="#e1563b" />
          <ellipse cx="20" cy="22" rx="4" ry="5.5" transform="rotate(28 20 22)" fill="#d9472b" />
          <circle cx="16" cy="16" r="2.6" fill="#f6c453" />
        </svg>
      );
    case "saffron-sparks":
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="5.5" fill="#f97316" opacity="0.3" />
          <path d="M16 6L18.2 13.8L26 16L18.2 18.2L16 26L13.8 18.2L6 16L13.8 13.8L16 6Z" fill="#ea580c" />
          <circle cx="16" cy="16" r="2.4" fill="#fde68a" />
        </svg>
      );
    case "rakhi-threads":
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M4 16H28" stroke="#d9472b" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M5 18.5H27" stroke="#f6c453" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="16" cy="16" r="5.5" fill="#f2a33a" stroke="#a8341d" strokeWidth="1.4" />
          <circle cx="16" cy="16" r="2.4" fill="#fffaf0" />
        </svg>
      );
    case "peacock-tones":
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M16 5C22 9 25 16 16 27C7 16 10 9 16 5Z" fill="#0f766e" opacity="0.88" />
          <ellipse cx="16" cy="15" rx="4.5" ry="6" fill="#0284c7" />
          <ellipse cx="16" cy="15.5" rx="2.6" ry="3.4" fill="#1e3a8a" />
          <circle cx="16" cy="14" r="1.1" fill="#f6c453" />
        </svg>
      );
    case "marigold-petals":
    case "marigold-red-petals":
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="9.5" fill={theme === "marigold-red-petals" ? "#d9472b" : "#f2a33a"} />
          <circle cx="16" cy="16" r="6.8" fill="#f6c453" />
          <circle cx="16" cy="16" r="3.4" fill="#c47a14" />
        </svg>
      );
    case "diya-glow":
    default:
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <circle cx="16" cy="11" r="6" fill="#fde047" opacity="0.28" />
          <path d="M16 6C19.5 10.5 19.5 14 16 16C12.5 14 12.5 10.5 16 6Z" fill="#f59e0b" />
          <path d="M16 9.5C17.6 12 17.6 13.8 16 15C14.4 13.8 14.4 12 16 9.5Z" fill="#fef3c7" />
          <path d="M6 18H26C25 23.5 21 26.5 16 26.5C11 26.5 7 23.5 6 18Z" fill="#c47a14" stroke="#8c5308" strokeWidth="1" />
        </svg>
      );
  }
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  alpha: number;
  color: string;
  secondaryColor?: string;
  phase: number;
}

const THEME_PALETTES: Record<FestivalTheme, string[]> = {
  kites: ["#f2a33a", "#d9472b", "#2a8a8c", "#f6c453", "#7a4fa3"],
  "mustard-petals": ["#facc15", "#f6c453", "#eab308", "#fef08a"],
  "moonlight-motes": ["#cbd5e1", "#e2e8f0", "#93a5d6", "#f8fafc"],
  "gulal-puffs": ["#f9a8d4", "#fde047", "#67e8f9", "#c4b5fd", "#fdba74"],
  "hibiscus-petals": ["#d9472b", "#e1563b", "#c93b21", "#e98a7a"],
  "saffron-sparks": ["#f97316", "#f2a33a", "#fb923c", "#fde68a"],
  "rakhi-threads": ["#d9472b", "#f6c453", "#e98a7a", "#2a8a8c"],
  "peacock-tones": ["#0f766e", "#0284c7", "#1e3a8a", "#2a8a8c", "#f6c453"],
  "marigold-petals": ["#f2a33a", "#f6c453", "#ea580c", "#fbbf24"],
  "marigold-red-petals": ["#f2a33a", "#d9472b", "#f6c453", "#c93b21"],
  "diya-glow": ["#f6c453", "#f2a33a", "#fef08a", "#fb923c"],
};

function createParticle(theme: FestivalTheme, width: number, height: number, randomY: boolean): Particle {
  const palette = THEME_PALETTES[theme] || THEME_PALETTES["marigold-petals"];
  const color = palette[Math.floor(Math.random() * palette.length)];
  const secondaryColor = palette[(Math.floor(Math.random() * palette.length) + 1) % palette.length];
  const risesUp = theme === "diya-glow" || theme === "saffron-sparks" || theme === "moonlight-motes";

  const baseSize =
    theme === "gulal-puffs"
      ? 14 + Math.random() * 20
      : theme === "kites"
      ? 9 + Math.random() * 8
      : theme === "moonlight-motes" || theme === "saffron-sparks"
      ? 2.2 + Math.random() * 3.8
      : theme === "diya-glow"
      ? 2.5 + Math.random() * 4.5
      : theme === "rakhi-threads"
      ? 12 + Math.random() * 14
      : 5 + Math.random() * 6;

  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : risesUp ? height + 16 : -16,
    vx:
      theme === "kites"
        ? 0.25 + Math.random() * 0.45
        : (Math.random() - 0.5) * (theme === "moonlight-motes" ? 0.25 : 0.65),
    vy: risesUp
      ? -(0.2 + Math.random() * (theme === "moonlight-motes" ? 0.35 : 0.65))
      : theme === "kites"
      ? -(0.08 + Math.random() * 0.2)
      : 0.35 + Math.random() * 0.75,
    size: baseSize,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * (theme === "moonlight-motes" ? 0.004 : 0.024),
    alpha:
      theme === "gulal-puffs"
        ? 0.12 + Math.random() * 0.14
        : theme === "moonlight-motes"
        ? 0.22 + Math.random() * 0.28
        : theme === "diya-glow"
        ? 0.35 + Math.random() * 0.4
        : 0.42 + Math.random() * 0.36,
    color,
    secondaryColor,
    phase: Math.random() * Math.PI * 2,
  };
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle, theme: FestivalTheme, timeSec: number) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.globalAlpha = p.alpha;

  if (theme === "kites") {
    const s = p.size;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.78, 0);
    ctx.lineTo(0, s);
    ctx.lineTo(-s * 0.78, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,250,240,0.65)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(0, s);
    ctx.moveTo(-s * 0.78, 0);
    ctx.lineTo(s * 0.78, 0);
    ctx.stroke();
    // Minimal trailing ribbon tail
    ctx.strokeStyle = p.secondaryColor || p.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, s);
    ctx.quadraticCurveTo(Math.sin(timeSec * 3 + p.phase) * 4, s + 6, 0, s + 12);
    ctx.stroke();
  } else if (theme === "gulal-puffs") {
    const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, p.size);
    grad.addColorStop(0, p.color);
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, p.size, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === "moonlight-motes" || theme === "diya-glow" || theme === "saffron-sparks") {
    const pulse = 0.75 + 0.25 * Math.sin(timeSec * (theme === "moonlight-motes" ? 1.2 : 3.2) + p.phase);
    const radius = p.size * (theme === "diya-glow" ? 2.6 : 2.1) * pulse;
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    grad.addColorStop(0, p.color);
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fffaf0";
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0.9, p.size * 0.42), 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === "rakhi-threads") {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-p.size * 0.7, 0);
    ctx.quadraticCurveTo(0, Math.sin(timeSec * 2 + p.phase) * 5, p.size * 0.7, 0);
    ctx.stroke();
    ctx.fillStyle = p.secondaryColor || "#f6c453";
    ctx.beginPath();
    ctx.arc(0, 0, 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Organic petal / peacock-feather tone droplets
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 0.95, p.size * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    if (theme === "peacock-tones") {
      ctx.fillStyle = p.secondaryColor || "#f6c453";
      ctx.beginPath();
      ctx.arc(p.size * 0.15, 0, Math.max(1.2, p.size * 0.22), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export interface FestivalCanvasProps {
  theme: FestivalTheme;
  particleCount: number;
  paused?: boolean;
  className?: string;
}

/**
 * Reusable pointer-events-none canvas renderer (also used in Admin live preview stage).
 */
export const FestivalCanvas: React.FC<FestivalCanvasProps> = ({
  theme,
  particleCount,
  paused = false,
  className = "fixed inset-0 w-full h-full pointer-events-none z-[34]",
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (paused || particleCount <= 0 || typeof window === "undefined") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: Particle[] = Array.from({ length: particleCount }, () =>
      createParticle(theme, width, height, true)
    );

    const startTime = performance.now();

    const tick = (now: number) => {
      const timeSec = (now - startTime) / 1000;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx + Math.sin(timeSec * 0.9 + p.phase) * (theme === "kites" ? 0.15 : 0.28);
        p.y += p.vy;
        p.angle += p.spin;

        const outBottom = p.y > height + 36;
        const outTop = p.y < -36;
        const outRight = p.x > width + 36;
        const outLeft = p.x < -36;

        if (outBottom || outTop || outRight || outLeft) {
          particles[i] = createParticle(theme, width, height, false);
          if (theme === "kites") {
            particles[i].x = -20;
            particles[i].y = Math.random() * height * 0.75;
          }
        }
        drawParticle(ctx, particles[i], theme, timeSec);
      }

      animId = window.requestAnimationFrame(tick);
    };

    window.addEventListener("resize", resize, { passive: true });
    animId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      ctx.clearRect(0, 0, width, height);
    };
  }, [theme, particleCount, paused]);

  if (paused || particleCount <= 0) return null;

  return (
    <canvas
      ref={canvasRef}
      id="sutrasparsh-festival-canvas"
      className={className}
      aria-hidden="true"
      style={{ pointerEvents: "none" }}
    />
  );
};

/**
 * Respectful bottom-left Paper-Cut Festival Badge.
 * Matches SutraSparsh design tokens and avoids overlapping navigation or floating buttons.
 */
export const FestivalBadge: React.FC<{
  festival: EffectiveFestival;
  onDismiss: () => void;
  inlinePreview?: boolean;
}> = ({ festival, onDismiss, inlinePreview = false }) => {
  const tithiLine = getTithiDisplayLine(festival);

  const wrapperClass = inlinePreview
    ? "relative max-w-xs"
    : "pc-pwa-safe-bottom fixed left-3 sm:left-5 z-[35] max-w-[292px] sm:max-w-[320px] pointer-events-none pc-pwa-toast-enter";

  return (
    <div
      id={inlinePreview ? "festival-badge-preview" : "sutrasparsh-festival-badge"}
      role="status"
      aria-live="polite"
      className={wrapperClass}
    >
      <div
        className="pc-card px-3.5 py-2.5 border-2 flex items-start gap-2.5 pointer-events-auto"
        style={{
          backgroundColor: "var(--pc-card)",
          borderColor: "var(--pc-edge)",
          color: "var(--pc-ink)",
        }}
      >
        <div
          className="w-9 h-9 rounded-t-[14px] rounded-b-lg flex items-center justify-center shrink-0 border"
          style={{
            backgroundColor: "var(--pc-p2)",
            borderColor: "var(--pc-edge)",
          }}
        >
          <FestivalEmblemSvg theme={festival.theme} className="w-6 h-6" />
        </div>

        <div className="min-w-0 flex-1 leading-tight">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="pc-display text-[12px] font-extrabold text-[var(--pc-ink)] truncate">
              {festival.nameEn}
            </span>
            {festival.isPreview && (
              <span
                className="text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-full"
                style={{ backgroundColor: "var(--pc-saf)", color: "#2a1305" }}
              >
                Preview
              </span>
            )}
          </div>
          <p className="text-[11px] font-semibold text-[var(--pc-ink)] mt-0.5 leading-snug">
            {festival.greeting.en}
          </p>
          <p className="pc-deva text-[10.5px] text-[var(--pc-sin)] mt-0.5 leading-snug">
            {festival.greeting.hi}
          </p>
          <p className="text-[10px] font-semibold text-[var(--pc-ink-soft)] mt-1 tracking-wide">
            {tithiLine}
          </p>
        </div>

        <button
          type="button"
          id={inlinePreview ? undefined : "btn-dismiss-festival-badge"}
          onClick={onDismiss}
          aria-label={`Dismiss ${festival.nameEn} greeting`}
          className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)] hover:bg-[var(--pc-p2)] transition-colors cursor-pointer border-0 bg-transparent shrink-0"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

/**
 * Single root-mounted FestivalOverlay component.
 * Renders nothing if unverified, disabled, missing year file, or dismissed.
 */
export const FestivalOverlay: React.FC = () => {
  const { festival, particleCount, reducedMotion, isPageHidden, isDismissed, dismiss } =
    useFestivalOverlay();

  if (!festival || isDismissed) {
    return null;
  }

  return (
    <>
      <FestivalCanvas
        theme={festival.theme}
        particleCount={particleCount}
        paused={reducedMotion || isPageHidden}
      />
      {festival.effectiveShowBadge && (
        <FestivalBadge festival={festival} onDismiss={dismiss} />
      )}
    </>
  );
};

/**
 * Helper exported for Admin preview stage so particle count logic matches production exactly.
 */
export function getPreviewParticleCount(festival: EffectiveFestival, width = 960): number {
  return getParticleCount(festival.effectiveDensity, width, Boolean(festival.calmObservance));
}
