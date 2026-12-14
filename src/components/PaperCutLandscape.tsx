import React from "react";
import { useSacredMood } from "../services/mood.service";

export type LandscapePaletteKey = "dawn" | "dusk" | "forest" | "rose";

interface LandscapePalette {
  sky: string;
  sun: string;
  far: string;
  mid: string;
  mid2: string;
  river: string;
  river2: string;
  fore: string;
}

export const PAPER_CUT_PALETTES: Record<LandscapePaletteKey, LandscapePalette> = {
  dawn: {
    sky: "#f9d9a8",
    sun: "#f2a33a",
    far: "#ee9a86",
    mid: "#d9674a",
    mid2: "#b84a35",
    river: "#2a8a8c",
    river2: "#1f6f78",
    fore: "#27306b",
  },
  dusk: {
    sky: "#cdbdea",
    sun: "#f6c453",
    far: "#9a85cc",
    mid: "#6a58a8",
    mid2: "#4d3f8a",
    river: "#27306b",
    river2: "#1d2552",
    fore: "#161a3f",
  },
  forest: {
    sky: "#dcefcb",
    sun: "#f6c453",
    far: "#92c78c",
    mid: "#52a068",
    mid2: "#3a8050",
    river: "#2a8a8c",
    river2: "#206f72",
    fore: "#1d4a35",
  },
  rose: {
    sky: "#fbd6d1",
    sun: "#f2a33a",
    far: "#ea8f9d",
    mid: "#c9506a",
    mid2: "#a53a55",
    river: "#7a4fa3",
    river2: "#5d3a85",
    fore: "#3a1f4a",
  },
};

interface PaperCutLandscapeProps {
  palette?: LandscapePaletteKey;
  edgeColor?: string;
  showBoat?: boolean;
  className?: string;
  parallaxX?: number;
  parallaxY?: number;
}

const WAVE_1 =
  "M0 204Q30 194 60 204T120 204T180 204T240 204T300 204T360 204T420 204T480 204T540 204V240H0Z";
const WAVE_2 =
  "M0 214Q30 206 60 214T120 214T180 214T240 214T300 214T360 214T420 214T480 214T540 214V240H0Z";

export const PaperCutLandscape: React.FC<PaperCutLandscapeProps> = ({
  palette,
  edgeColor = "var(--pc-paper, #f8efdc)",
  showBoat = true,
  className = "w-full h-full block",
  parallaxX = 0,
  parallaxY = 0,
}) => {
  const { mood } = useSacredMood();
  const resolvedPalette = palette || mood.palette;
  const p = PAPER_CUT_PALETTES[resolvedPalette] || PAPER_CUT_PALETTES.dawn;

  return (
    <svg
      viewBox="0 0 360 240"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      className={`w-full h-full block ${className}`}
      style={
        {
          "--px": parallaxX,
          "--sy": parallaxY,
        } as React.CSSProperties
      }
    >
      <rect width="360" height="240" fill={p.sky} />

      {/* Layered Sun & Halo */}
      <g className="pc-land-layer" style={{ "--d": 0.4 } as React.CSSProperties}>
        <circle cx="268" cy="84" r="56" fill={p.sun} opacity="0.28" />
        <circle cx="268" cy="84" r="38" fill={p.sun} />
      </g>

      {/* Drifting Birds */}
      <g className="pc-land-layer" style={{ "--d": 0.7 } as React.CSSProperties}>
        <path
          className="pc-birds"
          d="M50 52l7-6 7 6M92 68l5-4 5 4M132 46l4-3 4 3"
          stroke={p.fore}
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
        />
      </g>

      {/* Far Temple Shikhara Ridge */}
      <g className="pc-land-layer pc-land-shadow" style={{ "--d": 1 } as React.CSSProperties}>
        <path
          d="M0 176V134Q36 112 66 136L78 100 86 136Q122 116 152 140L170 86 178 70 186 86 208 142Q250 114 290 138L306 106 318 138Q344 126 360 132V240H0Z"
          fill={p.far}
        />
        <circle cx="178" cy="68" r="3" fill={p.sun} />
      </g>

      {/* Mid Kashi Ghat Steps & Twin Temple Towers */}
      <g className="pc-land-layer pc-land-shadow" style={{ "--d": 2 } as React.CSSProperties}>
        <path
          d="M0 194V180H44V172H80V164H122V156H168V164H214V172H258V180H310V188H360V240H0Z"
          fill={p.mid}
        />
        <path d="M92 164V138L106 104 120 138V164Z" fill={p.mid2} />
        <circle cx="106" cy="101" r="3.5" fill={p.sun} />
        <path d="M236 172V150L248 122 260 150V172Z" fill={p.mid2} />
        <circle cx="248" cy="119" r="3" fill={p.sun} />
      </g>

      {/* Animated River Ganga Waves */}
      <g className="pc-land-layer pc-land-shadow" style={{ "--d": 3 } as React.CSSProperties}>
        <path className="pc-wave" d={WAVE_1} fill={p.river} />
      </g>
      <g className="pc-land-layer pc-land-shadow" style={{ "--d": 3.6 } as React.CSSProperties}>
        <path className="pc-wave-2" d={WAVE_2} fill={p.river2} />
      </g>

      {/* Bobbing Diya Boat */}
      {showBoat && (
        <g className="pc-land-layer" style={{ "--d": 3.3 } as React.CSSProperties}>
          <g className="pc-boat">
            <path d="M168 206h34l-6 9h-22z" fill="#d9472b" />
            <path d="M185 190q5 8 0 14q-5-6 0-14z" fill="#f6c453" />
          </g>
        </g>
      )}

      {/* Foreground Paper Foliage & Marigold Blossoms */}
      <g className="pc-land-layer pc-land-shadow" style={{ "--d": 4.4 } as React.CSSProperties}>
        <path
          d="M0 240V214Q18 200 34 216Q42 200 62 212Q50 228 46 240Z"
          fill={p.fore}
        />
        <path
          d="M360 240V216Q342 202 326 218Q318 202 298 214Q310 228 314 240Z"
          fill={p.fore}
        />
        <circle cx="22" cy="210" r="5" fill="#f6c453" />
        <circle cx="40" cy="206" r="4" fill="#f2a33a" />
        <circle cx="338" cy="212" r="5" fill="#f6c453" />
      </g>

      {/* Scalloped Paper Bottom Seam */}
      {edgeColor !== "transparent" && (
        <path
          d="M0 232Q45 222 90 232T180 232T270 232T360 232V240H0Z"
          fill={edgeColor}
        />
      )}
    </svg>
  );
};

interface PaperCutDiyaIconProps {
  lit?: boolean;
  className?: string;
}

export const PaperCutDiyaIcon: React.FC<PaperCutDiyaIconProps> = ({
  lit = false,
  className = "w-4 h-4",
}) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className={`${className} ${lit ? "pc-diya-lit" : ""}`}
  >
    <path
      d="M12 1.5c2.3 3 3.2 5.2 1.6 7.6-.9 1.2-2.3 1.2-3.2 0C8.9 6.8 10.2 4.6 12 1.5z"
      fill={lit ? "#ffb21f" : "rgba(201, 119, 42, 0.25)"}
    />
    <path
      d="M2.5 13h19c0 4.2-4.2 7.5-9.5 7.5S2.5 17.2 2.5 13z"
      fill="currentColor"
    />
  </svg>
);
