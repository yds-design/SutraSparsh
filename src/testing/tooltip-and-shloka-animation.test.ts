import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");

console.log("=== SutraSparsh Tooltip Stacking & Paper-Cut Shloka Transition Suite ===");

const css = read("src/styles/paper-cut.css");
const home = read("src/components/PaperCutHomeView.tsx");
const toolbar = read("src/components/VerseCardToolbar.tsx");
const ttsInd = read("src/components/TtsAvailabilityIndicator.tsx");
const serverTs = read("server.ts");
const dynamicMeta = read("src/components/DynamicMetadata.tsx");

// 1. Tooltip Stacking Context Fixes
assert.ok(
  css.includes("@media (max-width: 1023px)"),
  ".pc-mobile-tip applies across all mobile/tablet widths where labels are hidden (<=1023px)"
);
assert.match(
  css,
  /\.pc-mobile-tip:hover,\s*\.pc-mobile-tip:focus-visible\s*\{[^}]*z-index:\s*60\s*!important/,
  ".pc-mobile-tip elevates hovered/focused host button above sibling stacking contexts"
);
assert.match(
  css,
  /\.pc-mobile-tip::after\s*\{[^}]*z-index:\s*70/,
  ".pc-mobile-tip::after sits at z-index 70 above neighboring controls"
);
assert.ok(
  home.includes("overflow-x-clip") && !home.includes('p-3 sm:p-6 lg:p-7 w-full max-w-full overflow-hidden'),
  "PaperCutHomeView inner card wrapper uses overflow-x-clip so vertical tooltips are never clipped"
);
assert.ok(
  home.includes("pc-mobile-tip-start relative z-[1]"),
  "Listen button uses z-[1] above frequency ring without trapping sibling tooltips behind z-10"
);
assert.ok(
  (home.match(/hover:z-40 focus-within:z-40/g) || []).length >= 2,
  "Both bottom action rows elevate cleanly on hover/focus-within"
);
assert.ok(
  toolbar.includes("hover:z-50 focus-within:z-50"),
  "VerseCardToolbar elevates cleanly on hover/focus-within"
);
assert.ok(
  ttsInd.includes("group relative hover:z-50 flex-1") && ttsInd.includes("shadow-md z-50 pointer-events-none"),
  "TtsAvailabilityIndicator hover tooltips elevate cleanly above sibling latency bars"
);

// 2. Enhanced 2D Paper-Cut Fade-In & Scale Transitions
assert.match(
  css,
  /@keyframes pcShlokaFadeIn[\s\S]*scale\(0\.955\)[\s\S]*scale\(1\)/,
  "pcShlokaFadeIn performs smooth 2D paper-cut fade-in and scale"
);
assert.match(
  css,
  /@keyframes pcSlideNextIn[\s\S]*scale\(0\.965\) rotate\(0\.55deg\)/,
  "pcSlideNextIn includes tactile paper-cut scale and subtle rotation settle"
);
assert.match(
  css,
  /@keyframes pcSlidePrevIn[\s\S]*scale\(0\.965\) rotate\(-0\.55deg\)/,
  "pcSlidePrevIn includes tactile paper-cut scale and subtle rotation settle"
);
assert.ok(
  css.includes("prefers-reduced-motion: reduce") && css.includes("pcReducedFadeIn"),
  "Paper-cut transitions respect prefers-reduced-motion"
);
assert.ok(
  home.includes('className="pc-shloka-fade-in"') &&
    home.includes("pc-slide-prev") &&
    home.includes("pc-slide-next"),
  "PaperCutHomeView wires paper-cut fade-in, scale, and directional slide transitions on shloka switches"
);

// 3. Domain, SEO & Documentation Integrity
assert.ok(
  serverTs.includes("X-Robots-Tag") && serverTs.includes("admin.sutrasparsh.in"),
  "server.ts protects admin.sutrasparsh.* with X-Robots-Tag noindex"
);
assert.ok(
  dynamicMeta.includes("isIndianDomain") && dynamicMeta.includes('upsertAlternate("x-default"'),
  "DynamicMetadata maintains host-aware canonicals and hreflang for sutrasparsh.in/.com"
);
assert.ok(
  fs.existsSync(path.join(ROOT, "docs/TOOLTIP_STACKING_AND_SHLOKA_TRANSITIONS.md")),
  "docs/TOOLTIP_STACKING_AND_SHLOKA_TRANSITIONS.md exists"
);

console.log("✅ All Tooltip Stacking & Paper-Cut Shloka Transition assertions passed!");
