import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");

console.log("=== SutraSparsh Mobile Footer & Verse Card Toolbar Verification Suite ===");

const appTsx = read("src/App.tsx");
const homeTsx = read("src/components/PaperCutHomeView.tsx");
const toolbarTsx = read("src/components/VerseCardToolbar.tsx");
const verseCardTsx = read("src/components/VerseCard.tsx");
const mobileNavTsx = read("src/components/MobileBottomNav.tsx");
const css = read("src/styles/paper-cut.css");
const serverTs = read("server.ts");
const dynamicMeta = read("src/components/DynamicMetadata.tsx");
const robotsTxt = read("public/robots.txt");
const sitemapXml = read("public/sitemap.xml");
const llmsTxt = read("public/llms.txt");

// 1. Footer Optimization (FR-F01 .. FR-F04)
assert.ok(appTsx.includes('id="main-app-footer"'), "Footer preserves canonical id");
assert.ok(
  appTsx.includes("grid grid-cols-2 max-[359px]:grid-cols-1"),
  "FR-F01: Footer CTAs use balanced 2-col mobile grid with 320px single-column fallback"
);
assert.ok(
  appTsx.includes("सूत्रस्पर्श") &&
    appTsx.includes("सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः") &&
    appTsx.includes("your.daily.shloka@gmail.com"),
  "BR-04: Footer preserves Devanagari badge, Sanskrit blessing, and contact email"
);
assert.ok(
  appTsx.includes("grid grid-cols-2 gap-x-3 gap-y-0.5 md:grid-cols-3") &&
    appTsx.includes('className="contents md:block"'),
  "FR-F02: Discover & Rituals uses 2-column CSS Grid on mobile while preserving 3 desktop <nav> columns"
);
assert.ok(
  appTsx.includes("© 2026–2027 SutraSparsh · All rights reserved.") &&
    appTsx.includes("Privacy Policy") &&
    appTsx.includes("Terms") &&
    appTsx.includes("Cookies"),
  "FR-F03: Footer consolidates copyright, legal links, and contact into 2-row dot-separated cluster"
);
assert.ok(
  appTsx.includes("pb-[calc(74px+env(safe-area-inset-bottom,16px))]"),
  "FR-F04: Footer integrates dynamic safe-area bottom clearance above floating dock"
);
assert.ok(
  appTsx.includes("overflow-x-clip"),
  "BR-02: Footer prevents horizontal overflow across 320px-430px viewports"
);
assert.ok(
  mobileNavTsx.includes("env(safe-area-inset-bottom"),
  "FR-F04: MobileBottomNav respects dynamic safe-area-inset-bottom"
);

// 2. Verse Card SSOT De-Duplication & Anti-Clipping Toolbar (FR-V01 .. FR-V04)
assert.ok(homeTsx.includes("<VerseCardToolbar"), "FR-V01: PaperCutHomeView wires VerseCardToolbar");
assert.equal(
  (homeTsx.match(/onToggleBookmark|handleToggleDailyBookmark/g) || []).filter(() => true).length > 0,
  true,
  "Bookmark handler remains wired"
);
assert.equal(
  (homeTsx.match(/handleCopyDailyVerse/g) || []).length,
  2,
  "FR-V01: handleCopyDailyVerse only declared once and passed once to VerseCardToolbar (zero duplicates)"
);
assert.equal(
  (homeTsx.match(/handleToggleDailyBookmark/g) || []).length,
  2,
  "FR-V01: handleToggleDailyBookmark only declared once and passed once to VerseCardToolbar (zero duplicates)"
);
assert.ok(
  !homeTsx.includes("hidden sm:inline-flex pc-verse-header-btn"),
  "FR-V01: Legacy duplicated header Copy/Bookmark buttons removed from PaperCutHomeView"
);
assert.ok(
  homeTsx.includes("line-clamp-2 sm:line-clamp-1 flex-1 min-w-0"),
  "FR-V03: Discourse eyebrow title wraps adaptively without tearing card borders"
);
assert.ok(
  homeTsx.includes("w-full max-w-full overflow-x-clip"),
  "FR-V02: Shloka card content enforces horizontal anti-clipping without hiding vertical tooltips"
);
assert.ok(
  toolbarTsx.includes('id="hero-shloka-copy-share-btn"') &&
    toolbarTsx.includes('id="hero-shloka-bookmark-btn"') &&
    toolbarTsx.includes("font-mono tabular-nums") &&
    toolbarTsx.includes("h-[34px]"),
  "FR-V04: VerseCardToolbar provides SSOT Copy/Save, 34px font scaler, and tabular-nums day stepper"
);
assert.ok(
  verseCardTsx.includes("w-full max-w-full overflow-hidden") &&
    verseCardTsx.includes("min-w-0 flex-1"),
  "VerseCard grid item enforces anti-clipping overflow guards"
);

// 3. CSS Touch Targets, Compact Footer Strip & High Contrast (BR-05)
assert.ok(css.includes(".pc-touch-target::before") && css.includes("min-height: 44px"), "WCAG 44px touch-target utility present");
assert.ok(css.includes(".pc-touch-target-y::before"), "Vertical touch-target utility present for tight segmented controls");
assert.ok(css.includes("--pc-soft: #4a3f37"), "Light-mode secondary text darkened for >=8.9:1 parchment contrast");
assert.match(css, /\.pc-toran-footer-strip\s*\{[^}]*height:\s*16px/, "Mobile footer toran strip compacted to 16px");

// 4. Domain, SEO, GEO & Admin noindex Protection
assert.ok(
  serverTs.includes("X-Robots-Tag") && serverTs.includes("admin.sutrasparsh.in"),
  "server.ts emits HTTP X-Robots-Tag noindex on admin.sutrasparsh.*"
);
assert.ok(
  dynamicMeta.includes("isIndianDomain") &&
    dynamicMeta.includes("PUBLIC_ORIGIN_INDIA") &&
    dynamicMeta.includes('upsertAlternate("x-default"'),
  "DynamicMetadata resolves host-aware canonical URLs and bidirectional hreflang"
);
assert.ok(
  robotsTxt.includes("https://sutrasparsh.in") && robotsTxt.includes("Disallow: /admin/"),
  "robots.txt documents .in/.com public hosts and blocks /admin/"
);
assert.ok(
  sitemapXml.includes('hreflang="en-IN" href="https://sutrasparsh.in/"'),
  "sitemap.xml includes regional en-IN alternates on home"
);
assert.ok(
  llmsTxt.includes("VerseCardToolbar") && llmsTxt.includes("admin.sutrasparsh.in"),
  "llms.txt documents mobile architecture and protected admin hosts"
);

// 5. Required Markdown Blueprint
assert.ok(
  fs.existsSync(path.join(ROOT, "docs/MOBILE_UI_FOOTER_OPTIMIZATION_BRD_FRD.md")),
  "docs/MOBILE_UI_FOOTER_OPTIMIZATION_BRD_FRD.md exists"
);

console.log("✅ All Mobile Footer & Verse Card Toolbar assertions passed!");
