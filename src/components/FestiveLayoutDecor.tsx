import React, { useId } from "react";

interface FestiveDecorProps {
  isDarkMood?: boolean;
  className?: string;
}

/**
 * Auspicious Paper-Cut Side Corner Garlands (Mango Leaves, Marigolds & Brass Bells).
 * Renders purely decoratively along wide desktop viewport margins (lg+) so it never
 * obstructs mobile screens or interactive controls.
 */
export const FestiveCornerDecor: React.FC<FestiveDecorProps> = ({
  isDarkMood = false,
  className = "",
}) => {
  const uid = useId().replace(/:/g, "");
  const leafId = `ss-decor-leaf-${uid}`;
  const marigoldId = `ss-decor-marigold-${uid}`;
  const shadowId = `ss-decor-shadow-${uid}`;

  return (
    <div
      className={`pc-festive-corners inset-x-0 top-[68px] z-0 pointer-events-none select-none overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {/* Left Auspicious Garland Cluster */}
      <svg
        className="pc-festive-corner-svg pc-festive-corner-left"
        width="84"
        height="210"
        viewBox="0 0 84 210"
        fill="none"
      >
        <defs>
          <filter id={shadowId} x="-20%" y="-10%" width="140%" height="130%">
            <feDropShadow
              dx="0"
              dy="2"
              stdDeviation="1.8"
              floodColor="#3b2314"
              floodOpacity={isDarkMood ? "0.45" : "0.18"}
            />
          </filter>
          <path
            id={leafId}
            d="M0,0 C-7,9 -8,23 0,34 C8,23 7,9 0,0 Z"
            fill="#4d7c3f"
            stroke="#2f5226"
            strokeWidth="0.9"
          />
          <g id={marigoldId}>
            <circle cx="0" cy="0" r="8.5" fill="#e67e17" />
            <circle cx="0" cy="0" r="6.2" fill="#f59e0b" />
            <circle cx="0" cy="0" r="3" fill="#fbbf24" />
            <circle cx="0" cy="0" r="1.4" fill="#b45309" />
          </g>
        </defs>

        {/* Outer Long Garland */}
        <g transform="translate(24, 0)">
          <g className="pc-toran-drop pc-corner-wind-1" filter={`url(#${shadowId})`}>
            <line x1="0" y1="0" x2="0" y2="146" stroke="#8a5632" strokeWidth="1.8" />
            <g transform="translate(-8, 12) rotate(28)"><use href={`#${leafId}`} /></g>
            <g transform="translate(8, 12) rotate(-28)"><use href={`#${leafId}`} /></g>
            <use href={`#${marigoldId}`} x="0" y="16" />
            <use href={`#${marigoldId}`} x="0" y="36" />
            <use href={`#${marigoldId}`} x="0" y="56" />
            <circle cx="0" cy="76" r="4.5" fill="#d45b36" />
            <use href={`#${marigoldId}`} x="0" y="96" />
            <use href={`#${marigoldId}`} x="0" y="116" />
            <circle cx="0" cy="134" r="3.5" fill="#e5b046" />
            {/* Tiny Brass Bell */}
            <path d="M-2.5,140 L2.5,140 C5,140 7,144 8,149 C9,153 11.5,155 12,157 L-12,157 C-11.5,155 -9,153 -8,149 C-7,144 -5,140 -2.5,140 Z" fill="#e5b046" />
            <rect x="-12" y="155" width="24" height="2.2" rx="1.1" fill="#b87d1e" />
            <circle cx="0" cy="159.5" r="2.4" fill="#9a6412" />
          </g>
        </g>

        {/* Inner Short Mango-Leaf & Lotus Tassel */}
        <g transform="translate(56, 0)">
          <g className="pc-toran-drop pc-corner-wind-2" filter={`url(#${shadowId})`}>
            <line x1="0" y1="0" x2="0" y2="88" stroke="#8a5632" strokeWidth="1.5" />
            <g transform="translate(0, 6) scale(0.85)"><use href={`#${leafId}`} /></g>
            <circle cx="0" cy="40" r="3.2" fill="#e5b046" />
            <circle cx="0" cy="54" r="3.2" fill="#e5b046" />
            <use href={`#${marigoldId}`} x="0" y="70" />
            <polygon points="0,80 -6,94 0,104 6,94" fill="#d45b36" />
            <circle cx="0" cy="92" r="2" fill="#fbbf24" />
          </g>
        </g>
      </svg>

      {/* Right Auspicious Garland Cluster (mirrored symmetrically) */}
      <svg
        className="pc-festive-corner-svg pc-festive-corner-right"
        width="84"
        height="210"
        viewBox="0 0 84 210"
        fill="none"
      >
        <g transform="scale(-1, 1) translate(-84, 0)">
          <g transform="translate(24, 0)">
            <g className="pc-toran-drop pc-corner-wind-2" filter={`url(#${shadowId})`}>
              <line x1="0" y1="0" x2="0" y2="146" stroke="#8a5632" strokeWidth="1.8" />
              <g transform="translate(-8, 12) rotate(28)"><use href={`#${leafId}`} /></g>
              <g transform="translate(8, 12) rotate(-28)"><use href={`#${leafId}`} /></g>
              <use href={`#${marigoldId}`} x="0" y="16" />
              <use href={`#${marigoldId}`} x="0" y="36" />
              <use href={`#${marigoldId}`} x="0" y="56" />
              <circle cx="0" cy="76" r="4.5" fill="#d45b36" />
              <use href={`#${marigoldId}`} x="0" y="96" />
              <use href={`#${marigoldId}`} x="0" y="116" />
              <circle cx="0" cy="134" r="3.5" fill="#e5b046" />
              <path d="M-2.5,140 L2.5,140 C5,140 7,144 8,149 C9,153 11.5,155 12,157 L-12,157 C-11.5,155 -9,153 -8,149 C-7,144 -5,140 -2.5,140 Z" fill="#e5b046" />
              <rect x="-12" y="155" width="24" height="2.2" rx="1.1" fill="#b87d1e" />
              <circle cx="0" cy="159.5" r="2.4" fill="#9a6412" />
            </g>
          </g>

          <g transform="translate(56, 0)">
            <g className="pc-toran-drop pc-corner-wind-1" filter={`url(#${shadowId})`}>
              <line x1="0" y1="0" x2="0" y2="88" stroke="#8a5632" strokeWidth="1.5" />
              <g transform="translate(0, 6) scale(0.85)"><use href={`#${leafId}`} /></g>
              <circle cx="0" cy="40" r="3.2" fill="#e5b046" />
              <circle cx="0" cy="54" r="3.2" fill="#e5b046" />
              <use href={`#${marigoldId}`} x="0" y="70" />
              <polygon points="0,80 -6,94 0,104 6,94" fill="#d45b36" />
              <circle cx="0" cy="92" r="2" fill="#fbbf24" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
};

/**
 * Compact Auspicious Paper-Cut Rangoli & Lit Diya Divider Ribbon.
 * Spans gracefully across the top of the main content area without taking vertical bloat.
 */
export const FestiveSectionDivider: React.FC<FestiveDecorProps> = ({
  isDarkMood = false,
  className = "",
}) => {
  return (
    <div
      className={`pc-festive-divider flex items-center justify-center gap-2.5 w-full mb-3 sm:mb-4 select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <span className="pc-festive-divider-line flex-1 max-w-[180px]" />
      {/* Paired Paper-Cut Mango Leaves + Lotus Diya Medallion */}
      <svg
        width="104"
        height="24"
        viewBox="0 0 104 24"
        fill="none"
        className="shrink-0"
      >
        {/* Left Mango Leaf & Marigold Bead */}
        <path d="M18,12 C12,6 6,7 2,12 C6,17 12,18 18,12 Z" fill="#4d7c3f" opacity="0.92" />
        <circle cx="26" cy="12" r="4.5" fill="#f59e0b" />
        <circle cx="26" cy="12" r="2" fill="#d45b36" />
        <circle cx="37" cy="12" r="2.2" fill="#e5b046" />

        {/* Central Auspicious Brass Diya */}
        <g transform="translate(52, 12)">
          <path
            d="M0,-10 C3,-6 3.5,-2.5 0,0 C-3.5,-2.5 -3,-6 0,-10 Z"
            fill="#f59e0b"
            className="pc-diya-lit"
          />
          <path d="M0,-7.5 C1.5,-5 1.8,-3 0,-1.2 C-1.8,-3 -1.5,-5 0,-7.5 Z" fill="#fff3b0" />
          <path
            d="M-11,1 C-9,7 -4,9.5 0,9.5 C4,9.5 9,7 11,1 Z"
            fill={isDarkMood ? "#e5b046" : "#d45b36"}
          />
          <rect x="-11" y="0" width="22" height="2" rx="1" fill="#b45309" />
        </g>

        {/* Right Marigold Bead & Mango Leaf */}
        <circle cx="67" cy="12" r="2.2" fill="#e5b046" />
        <circle cx="78" cy="12" r="4.5" fill="#f59e0b" />
        <circle cx="78" cy="12" r="2" fill="#d45b36" />
        <path d="M86,12 C92,6 98,7 102,12 C98,17 92,18 86,12 Z" fill="#4d7c3f" opacity="0.92" />
      </svg>
      <span className="pc-festive-divider-line flex-1 max-w-[180px]" />
    </div>
  );
};
