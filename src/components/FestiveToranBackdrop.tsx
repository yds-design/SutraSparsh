import React, { useId } from "react";

interface FestiveToranBackdropProps {
  /**
   * "header": Full top navbar backdrop (126-146px tall) with draping bunting & bells below bar
   * "modal": Compact festive toran header backdrop for modals & drawers
   * "footer": Decorative toran bunting & marigold crown adorning the top of the app footer
   */
  variant?: "header" | "modal" | "footer";
  isDarkMood?: boolean;
  className?: string;
}

/**
 * Reusable Festive Bunting & Marigold Toran SVG artwork (Paper-Cut UI/UX).
 * Uses React.useId() so multiple simultaneous instances (main Header, Footer,
 * Look Closer, Word Explorer, Settings/Auth modals) never collide on SVG defs IDs.
 */
export const FestiveToranBackdrop: React.FC<FestiveToranBackdropProps> = ({
  variant = "header",
  isDarkMood = false,
  className = "",
}) => {
  const uid = useId().replace(/:/g, "");
  const shadowId = `ss-toran-shadow-${uid}`;
  const marigoldId = `ss-toran-marigold-${uid}`;
  const bellId = `ss-toran-bell-${uid}`;
  const outerDropId = `ss-toran-outer-drop-${uid}`;
  const innerDropId = `ss-toran-inner-drop-${uid}`;
  const clusterId = `ss-toran-cluster-${uid}`;

  const containerClass =
    variant === "header"
      ? "pc-toran-backdrop"
      : variant === "modal"
      ? "pc-toran-modal-backdrop"
      : "pc-toran-footer-backdrop";

  if (variant === "footer") {
    const miniClusterId = `ss-toran-footer-cluster-${uid}`;
    const miniLeafId = `ss-toran-mango-leaf-${uid}`;
    const miniMarigoldId = `ss-toran-footer-marigold-${uid}`;
    const miniOuterId = `ss-toran-footer-outer-${uid}`;
    const miniInnerId = `ss-toran-footer-inner-${uid}`;
    const strokeRope = isDarkMood ? "#a87442" : "#8a5632";

    return (
      <div className={`${containerClass} ${className}`} aria-hidden="true">
        <svg
          className="pc-toran-svg"
          viewBox="0 0 1200 42"
          preserveAspectRatio="xMidYMin slice"
        >
          <defs>
            {/* Compact uncropped marigold blossom */}
            <g id={miniMarigoldId}>
              <circle cx="0" cy="0" r="6.8" fill="#e67e17" />
              <circle cx="0" cy="0" r="5" fill="#f59e0b" />
              <circle cx="0" cy="0" r="2.4" fill="#fbbf24" />
              <circle cx="0" cy="0" r="1.1" fill="#b45309" />
            </g>

            {/* Compact uncropped auspicious mango leaf (आम्रपल्लव) */}
            <path
              id={miniLeafId}
              d="M0,0 C-4.2,5.5 -4.2,13 0,18.5 C4.2,13 4.2,5.5 0,0 Z"
              fill="#4d7c3f"
              stroke="#2f5226"
              strokeWidth="0.7"
            />

            {/* Short uncropped marigold tassel drop (stays fully within y=0..38) */}
            <g id={miniOuterId}>
              <line x1="0" y1="0" x2="0" y2="29" stroke={strokeRope} strokeWidth="1.4" />
              <use href={`#${miniMarigoldId}`} x="0" y="9" />
              <use href={`#${miniMarigoldId}`} x="0" y="21" />
              <circle cx="0" cy="31.5" r="3" fill="#e5b046" stroke="#9a6412" strokeWidth="0.8" />
            </g>

            {/* Short uncropped gold bead charm drop (stays fully within y=0..32) */}
            <g id={miniInnerId}>
              <line x1="0" y1="0" x2="0" y2="22" stroke={strokeRope} strokeWidth="1.3" />
              <circle cx="0" cy="9" r="2.8" fill="#e5b046" />
              <circle cx="0" cy="17" r="2.6" fill="#d97706" />
              <circle cx="0" cy="24.5" r="2.2" fill="#f2b73b" stroke="#9a6412" strokeWidth="0.7" />
            </g>

            {/* 300px repeating festive garland & bunting unit (tiled 4× across 1200px) */}
            <g id={miniClusterId}>
              <path
                d="M0,5 Q150,24 300,5"
                fill="none"
                stroke={strokeRope}
                strokeWidth="1.6"
              />
              {/* Pennants seated along the swag curve, max y=30 */}
              <polygon points="18,8 46,12 30,27" fill="#d45b36" />
              <polygon points="56,13 84,16 69,30" fill="#ea8c28" />
              <polygon points="94,17 122,19 107,32" fill="#f2b73b" />
              <polygon points="178,19 206,17 193,32" fill="#ea8c28" />
              <polygon points="216,16 244,13 231,30" fill="#d45b36" />
              <polygon points="254,12 282,8 270,27" fill="#f2b73b" />

              {/* Auspicious mango leaves flanking marigold knots */}
              <g transform="translate(8, 3) rotate(14)">
                <use href={`#${miniLeafId}`} />
              </g>
              <g transform="translate(150, 14) scale(0.92)">
                <use href={`#${miniLeafId}`} />
              </g>
              <g transform="translate(292, 3) rotate(-14)">
                <use href={`#${miniLeafId}`} />
              </g>

              {/* Center marigold blossom accent */}
              <use href={`#${miniMarigoldId}`} x="150" y="13" />
            </g>
          </defs>

          <g className="pc-toran-sway" opacity={isDarkMood ? "0.88" : "0.96"}>
            <use href={`#${miniClusterId}`} x="0" />
            <use href={`#${miniClusterId}`} x="300" />
            <use href={`#${miniClusterId}`} x="600" />
            <use href={`#${miniClusterId}`} x="900" />

            {/* Live animated drops for subtle ambient wind & hover spring */}
            <g transform="translate(48, 0)">
              <g className="pc-toran-drop pc-toran-drop-outer pc-toran-drop-1">
                <use href={`#${miniOuterId}`} />
              </g>
            </g>
            <g transform="translate(252, 0)">
              <g className="pc-toran-drop pc-toran-drop-inner pc-toran-drop-2">
                <use href={`#${miniInnerId}`} />
              </g>
            </g>
            <g transform="translate(348, 0)">
              <g className="pc-toran-drop pc-toran-drop-inner pc-toran-drop-3">
                <use href={`#${miniInnerId}`} />
              </g>
            </g>
            <g transform="translate(552, 0)">
              <g className="pc-toran-drop pc-toran-drop-outer pc-toran-drop-4">
                <use href={`#${miniOuterId}`} />
              </g>
            </g>
            <g transform="translate(648, 0)">
              <g className="pc-toran-drop pc-toran-drop-outer pc-toran-drop-3">
                <use href={`#${miniOuterId}`} />
              </g>
            </g>
            <g transform="translate(852, 0)">
              <g className="pc-toran-drop pc-toran-drop-inner pc-toran-drop-4">
                <use href={`#${miniInnerId}`} />
              </g>
            </g>
            <g transform="translate(948, 0)">
              <g className="pc-toran-drop pc-toran-drop-inner pc-toran-drop-1">
                <use href={`#${miniInnerId}`} />
              </g>
            </g>
            <g transform="translate(1152, 0)">
              <g className="pc-toran-drop pc-toran-drop-outer pc-toran-drop-2">
                <use href={`#${miniOuterId}`} />
              </g>
            </g>
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div className={`${containerClass} ${className}`} aria-hidden="true">
      <svg
        className="pc-toran-svg"
        viewBox="0 0 1200 156"
        preserveAspectRatio="xMidYMin slice"
      >
        <defs>
          {/* Soft Paper-Cut Drop Shadow */}
          <filter id={shadowId} x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow
              dx="0"
              dy="2"
              stdDeviation="2"
              floodColor="#3b2314"
              floodOpacity={isDarkMood ? "0.38" : "0.18"}
            />
          </filter>

          {/* Reusable Marigold Blossom */}
          <g id={marigoldId}>
            <circle cx="0" cy="0" r="10.5" fill="#e67e17" />
            <circle cx="0" cy="0" r="8.2" fill="#f59e0b" />
            <path
              d="M-6,-4 Q0,-9 6,-4 Q9,0 6,4 Q0,9 -6,4 Q-9,0 -6,-4 Z"
              fill="#d97706"
              opacity="0.65"
            />
            <circle cx="0" cy="0" r="4" fill="#fbbf24" />
            <circle cx="0" cy="0" r="1.8" fill="#b45309" />
          </g>

          {/* Reusable Auspicious Mango Leaf (आम्रपल्लव) */}
          <path
            id={`ss-toran-mango-leaf-${uid}`}
            d="M0,0 C-7,10 -7,24 0,34 C7,24 7,10 0,0 Z"
            fill="#4d7c3f"
            stroke="#2f5226"
            strokeWidth="0.9"
          />

          {/* Reusable Brass Temple Bell */}
          <g id={bellId} filter={`url(#${shadowId})`}>
            <circle cx="0" cy="24" r="3.2" fill="#9a6412" />
            <path
              d="M-3,0 L3,0 C6,0 9,5 10,12 C11,17 15,20 16,22 L-16,22 C-15,20 -11,17 -10,12 C-9,5 -6,0 -3,0 Z"
              fill="#e5b046"
            />
            <path
              d="M-2,2 C-4,6 -5,14 -8,20 L-3,20 C-2,14 -1,6 0,2 Z"
              fill="#fae09e"
              opacity="0.72"
            />
            <rect x="-16" y="20" width="32" height="2.6" rx="1.3" fill="#b87d1e" />
            <rect x="-10.5" y="12" width="21" height="1.6" rx="0.8" fill="#c78b26" />
          </g>

          {/* Vertical Marigold Garland + Long Temple Bell */}
          <g id={outerDropId}>
            <line x1="0" y1="0" x2="0" y2="112" stroke="#8a5632" strokeWidth="2" />
            <use href={`#${marigoldId}`} x="0" y="8" />
            <use href={`#${marigoldId}`} x="0" y="25" />
            <use href={`#${marigoldId}`} x="0" y="42" />
            <use href={`#${marigoldId}`} x="0" y="59" />
            <use href={`#${marigoldId}`} x="0" y="76" />
            <use href={`#${marigoldId}`} x="0" y="93" />
            <use href={`#${marigoldId}`} x="0" y="109" />
            <use href={`#${bellId}`} x="0" y="118" />
          </g>

          {/* Vertical Gold Bead String + Short Temple Bell */}
          <g id={innerDropId}>
            <line x1="0" y1="0" x2="0" y2="88" stroke="#8a5632" strokeWidth="1.8" />
            <circle cx="0" cy="12" r="4" fill="#e5b046" />
            <circle cx="0" cy="27" r="4" fill="#e5b046" />
            <circle cx="0" cy="42" r="4" fill="#e5b046" />
            <circle cx="0" cy="57" r="4" fill="#e5b046" />
            <circle cx="0" cy="72" r="4" fill="#e5b046" />
            <circle cx="0" cy="85" r="3" fill="#b87d1e" />
            <use href={`#${bellId}`} x="0" y="87" />
          </g>

          {/* Multi-Swag Bunting Cluster (600px wide, tiled twice across 1200px) */}
          <g id={clusterId} filter={`url(#${shadowId})`}>
            {/* Upper Crossing Cords */}
            <path d="M160,0 Q300,64 440,0" fill="none" stroke="#8a5632" strokeWidth="2" />
            <path d="M235,0 Q340,78 465,36" fill="none" stroke="#8a5632" strokeWidth="1.8" />

            {/* Top Center Pennants */}
            <polygon points="172,7 206,22 178,36" fill="#d45b36" />
            <polygon points="212,24 246,35 220,51" fill="#ea8c28" />
            <polygon points="252,36 286,42 264,61" fill="#f2b73b" />
            <polygon points="292,42 326,41 312,62" fill="#ea8c28" />
            <polygon points="332,39 366,32 356,55" fill="#ea8c28" />
            <polygon points="372,29 406,18 398,43" fill="#d45b36" />
            <polygon points="412,15 444,2 442,29" fill="#ea8c28" />

            {/* Middle Full-Width Swag Rope */}
            <path d="M0,34 Q300,82 600,34" fill="none" stroke="#8a5632" strokeWidth="2.2" />

            {/* Middle Row Pennants with Outlined Triangle Accents */}
            <polygon points="6,36 48,43 22,68" fill="#d45b36" />
            <polygon points="54,44 96,50 72,76" fill="#ea8c28" />
            <polygon points="102,50 144,55 121,81" fill="#f2b73b" />
            <polygon
              points="109,54 137,57 121,74"
              fill="none"
              stroke="#d45b36"
              strokeWidth="1.5"
            />
            <polygon points="150,55 192,58 170,84" fill="#d45b36" />
            <polygon points="198,58 240,60 219,86" fill="#f2b73b" />
            <polygon points="246,60 288,60 267,86" fill="#d45b36" />
            <polygon points="294,60 336,59 315,85" fill="#d45b36" />
            <polygon points="342,59 384,56 364,82" fill="#f2b73b" />
            <polygon points="390,56 432,52 413,78" fill="#d45b36" />
            <polygon points="438,51 480,46 462,72" fill="#f2b73b" />
            <polygon
              points="445,54 473,50 461,66"
              fill="none"
              stroke="#d45b36"
              strokeWidth="1.5"
            />
            <polygon points="486,45 528,39 511,65" fill="#ea8c28" />
            <polygon points="534,38 576,31 560,57" fill="#d45b36" />

            {/* Lower Sweeping Swag Rope */}
            <path d="M0,74 Q300,32 600,74" fill="none" stroke="#8a5632" strokeWidth="2" />

            {/* Lower Row Pennants */}
            <polygon points="12,73 54,67 37,93" fill="#d45b36" />
            <polygon points="64,66 106,61 88,87" fill="#ea8c28" />
            <polygon points="116,60 158,56 140,82" fill="#f2b73b" />
            <polygon points="168,55 210,52 191,78" fill="#d45b36" />
            <polygon points="220,51 262,49 242,75" fill="#f2b73b" />
            <polygon points="272,49 314,49 293,75" fill="#d45b36" />
            <polygon points="324,49 366,51 344,77" fill="#f2b73b" />
            <polygon points="376,52 418,55 395,81" fill="#d45b36" />
            <polygon points="428,56 470,61 446,87" fill="#ea8c28" />
            <polygon points="480,62 522,68 497,94" fill="#f2b73b" />
            <polygon points="532,69 574,75 548,101" fill="#ea8c28" />

            {/* Auspicious Mango Leaf Accents flanking the Swag */}
            <g transform="translate(22, 6) rotate(22)"><use href={`#ss-toran-mango-leaf-${uid}`} /></g>
            <g transform="translate(300, 38) scale(0.9)"><use href={`#ss-toran-mango-leaf-${uid}`} /></g>
            <g transform="translate(578, 6) rotate(-22)"><use href={`#ss-toran-mango-leaf-${uid}`} /></g>
          </g>
        </defs>

        <g className="pc-toran-sway" opacity={isDarkMood ? "0.86" : "0.96"}>
          <use href={`#${clusterId}`} x="0" />
          <use href={`#${clusterId}`} x="600" />

          {/* Hanging Marigold & Brass Bell Drops (live DOM nodes for cross-browser hover pendulum swing) */}
          <g transform="translate(68, 0)">
            <g className="pc-toran-drop pc-toran-drop-outer pc-toran-drop-1">
              <use href={`#${outerDropId}`} />
            </g>
          </g>
          <g transform="translate(136, 0)">
            <g className="pc-toran-drop pc-toran-drop-inner pc-toran-drop-2">
              <use href={`#${innerDropId}`} />
            </g>
          </g>
          <g transform="translate(464, 0)">
            <g className="pc-toran-drop pc-toran-drop-inner pc-toran-drop-3">
              <use href={`#${innerDropId}`} />
            </g>
          </g>
          <g transform="translate(532, 0)">
            <g className="pc-toran-drop pc-toran-drop-outer pc-toran-drop-4">
              <use href={`#${outerDropId}`} />
            </g>
          </g>

          <g transform="translate(668, 0)">
            <g className="pc-toran-drop pc-toran-drop-outer pc-toran-drop-3">
              <use href={`#${outerDropId}`} />
            </g>
          </g>
          <g transform="translate(736, 0)">
            <g className="pc-toran-drop pc-toran-drop-inner pc-toran-drop-4">
              <use href={`#${innerDropId}`} />
            </g>
          </g>
          <g transform="translate(1064, 0)">
            <g className="pc-toran-drop pc-toran-drop-inner pc-toran-drop-1">
              <use href={`#${innerDropId}`} />
            </g>
          </g>
          <g transform="translate(1132, 0)">
            <g className="pc-toran-drop pc-toran-drop-outer pc-toran-drop-2">
              <use href={`#${outerDropId}`} />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
};
