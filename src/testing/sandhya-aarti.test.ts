import fs from "node:fs";
import path from "node:path";
import type { SandhyaAartiCatalogFile } from "../types/sandhyaAarti";
import {
  formatDuration,
  clampPlaybackSpeed,
  findActiveStanzaIndex,
  isPeakSandhyaWindow,
  computeCompletionMetrics,
  computeNextSandhyaReminder,
  getLocalDateKey,
  isSafeAudioUrl,
  validateAartiCatalog,
  findAartiBySlug,
  buildAartiShareUrl,
} from "../utils/sandhyaAartiEngine";
import {
  DEFAULT_SANDHYA_AARTI_CATALOG,
  SANDHYA_TIME_PRESETS,
} from "../data/sandhyaAartiDefaults";

const ROOT = process.cwd();
let passed = 0;
let failed = 0;

function assert(cond: boolean, label: string, detail?: string) {
  if (cond) {
    passed++;
    console.log(`  PASS: ${label}`);
  } else {
    failed++;
    console.error(`  FAIL: ${label}${detail ? ` -> ${detail}` : ""}`);
  }
}

console.log("\n===========================================");
console.log("  Sandhya Aarti Test Suite");
console.log("===========================================\n");

// 1. Public catalog JSON integrity & schema validation
const catalogPath = path.join(ROOT, "public", "sandhya-aarti-catalog.json");
assert(fs.existsSync(catalogPath), "public/sandhya-aarti-catalog.json exists");

const catalogRaw = fs.readFileSync(catalogPath, "utf8");
const catalog = JSON.parse(catalogRaw) as SandhyaAartiCatalogFile;
const validation = validateAartiCatalog(catalog);
assert(validation.valid, "Catalog schema validates cleanly", validation.errors.join("; "));
assert(catalog.aartis.length === 4, "Catalog contains 4 starter Aartis", `found ${catalog.aartis.length}`);

const expectedSlugs = [
  "om-jai-jagdish-hare",
  "ganga-aarti",
  "shiv-aarti",
  "shanti-path-sandhya",
];
for (const slug of expectedSlugs) {
  const found = findAartiBySlug(catalog, slug);
  assert(Boolean(found && found.status === "published"), `Published Aarti slug '${slug}' resolves`);
  assert(Boolean(found && found.stanzas.length >= 2), `Aarti '${slug}' has synchronized stanzas`);
  assert(Boolean(found && isSafeAudioUrl(found.audioUrl)), `Aarti '${slug}' has safe audio URL`);
}

// Defaults fallback integrity
const defaultValidation = validateAartiCatalog(DEFAULT_SANDHYA_AARTI_CATALOG);
assert(defaultValidation.valid, "Offline fallback default catalog validates cleanly");
assert(SANDHYA_TIME_PRESETS.length >= 4, "At least 4 dusk reminder presets provided");

// 2. Engine helpers
assert(formatDuration(0) === "0:00", "formatDuration(0) === 0:00");
assert(formatDuration(95) === "1:35", "formatDuration(95) === 1:35");
assert(formatDuration(-5) === "0:00", "formatDuration negative clamps to 0:00");

assert(clampPlaybackSpeed(0.5) === 0.75, "clampPlaybackSpeed clamps low to 0.75");
assert(clampPlaybackSpeed(0.85) === 0.85, "clampPlaybackSpeed keeps 0.85");
assert(clampPlaybackSpeed(1.0) === 1, "clampPlaybackSpeed keeps 1");
assert(clampPlaybackSpeed(2.0) === 1.25, "clampPlaybackSpeed clamps high to 1.25");

const sampleStanzas = catalog.aartis[0].stanzas;
assert(findActiveStanzaIndex([], 10) === -1, "findActiveStanzaIndex empty array returns -1");
assert(findActiveStanzaIndex(sampleStanzas, 0) === 0, "findActiveStanzaIndex at 0s returns first stanza");
assert(
  findActiveStanzaIndex(sampleStanzas, sampleStanzas[1].startSec + 1) === 1,
  "findActiveStanzaIndex tracks second stanza accurately"
);
assert(
  findActiveStanzaIndex(sampleStanzas, 99999) === sampleStanzas.length - 1,
  "findActiveStanzaIndex past end returns last stanza"
);

// 3. Peak IST Sandhya window (17:30 - 20:30 IST = 12:00 - 15:00 UTC)
const ist1830 = Date.UTC(2026, 11, 26, 13, 0, 0);
const ist1200 = Date.UTC(2026, 11, 26, 6, 30, 0);
const ist2200 = Date.UTC(2026, 11, 26, 16, 30, 0);
assert(isPeakSandhyaWindow(ist1830) === true, "18:30 IST is inside peak Sandhya window");
assert(isPeakSandhyaWindow(ist1200) === false, "12:00 IST is outside peak Sandhya window");
assert(isPeakSandhyaWindow(ist2200) === false, "22:00 IST is outside peak Sandhya window");

// 4. Completion KPI (80% threshold)
const c79 = computeCompletionMetrics(79, 100);
const c80 = computeCompletionMetrics(80, 100);
const cZero = computeCompletionMetrics(10, 0);
assert(c79.percentage === 79 && !c79.isCompleted, "79% playback is not yet KPI completed");
assert(c80.percentage === 80 && c80.isCompleted, "80% playback satisfies KPI completion");
assert(cZero.percentage === 0 && !cZero.isCompleted, "Zero duration safely returns 0%");

// 5. Reminder scheduling
const fixedNow = new Date(2026, 11, 26, 17, 0, 0); // 17:00 local
const nextRem = computeNextSandhyaReminder(
  {
    enabled: true,
    time: "18:30",
    days: [0, 1, 2, 3, 4, 5, 6],
    soundEnabled: true,
    pushEnabled: true,
    lastTriggeredDateKey: null,
  },
  fixedNow
);
assert(Boolean(nextRem && nextRem.getHours() === 18 && nextRem.getMinutes() === 30), "Next reminder schedules same-day 18:30");

const disabledRem = computeNextSandhyaReminder(
  {
    enabled: false,
    time: "18:30",
    days: [0, 1, 2, 3, 4, 5, 6],
    soundEnabled: true,
    pushEnabled: true,
    lastTriggeredDateKey: null,
  },
  fixedNow
);
assert(disabledRem === null, "Disabled reminder returns null");
assert(/^\d{4}-\d{2}-\d{2}$/.test(getLocalDateKey(fixedNow)), "getLocalDateKey formats YYYY-MM-DD");

// 6. Audio URL safety & share URLs
assert(isSafeAudioUrl("") === true, "Empty audioUrl allowed (triggers guided chanting fallback)");
assert(isSafeAudioUrl("https://cdn.sutrasparsh.in/aarti.mp3") === true, "HTTPS audioUrl allowed");
assert(isSafeAudioUrl("/audio/aarti.mp3") === true, "Same-origin relative audioUrl allowed");
assert(isSafeAudioUrl("http://insecure.example.com/a.mp3") === false, "HTTP audioUrl rejected");
assert(isSafeAudioUrl("javascript:alert(1)") === false, "javascript: audioUrl rejected");
assert(isSafeAudioUrl("//evil.example.com/a.mp3") === false, "Protocol-relative audioUrl rejected");

assert(
  buildAartiShareUrl("ganga-aarti", "sutrasparsh.in") === "https://sutrasparsh.in/sandhya-aarti/ganga-aarti",
  "Share URL uses sutrasparsh.in for Indian domain"
);
assert(
  buildAartiShareUrl("ganga-aarti", "sutrasparsh.com") === "https://sutrasparsh.com/sandhya-aarti/ganga-aarti",
  "Share URL uses sutrasparsh.com for global domain"
);

// 7. Rejection of invalid catalog JSON
const badCatalog = validateAartiCatalog({
  aartis: [
    { id: "dup", slug: "dup", titleEn: "T", titleHi: "टी", audioUrl: "http://bad", durationSeconds: -1, stanzas: [] },
    { id: "dup", slug: "dup", titleEn: "", titleHi: "", audioUrl: "", durationSeconds: 10, stanzas: [] },
  ],
});
assert(!badCatalog.valid && badCatalog.errors.length >= 4, "Invalid catalog produces validation errors");

// 8. Route, home card, SEO/GEO, caching, and docs wiring checks
const homeSource = fs.readFileSync(path.join(ROOT, "src", "components", "PaperCutHomeView.tsx"), "utf8");
assert(homeSource.includes('actionType: "sandhya-aarti"') && homeSource.includes("onOpenSandhyaAarti"), "PaperCutHomeView wires Sandhya Aarti navigation");

const appSource = fs.readFileSync(path.join(ROOT, "src", "App.tsx"), "utf8");
assert(appSource.includes("SandhyaAartiView") && appSource.includes("footer-sandhya-aarti-link"), "App.tsx mounts SandhyaAartiView and footer link");

const adminAuthSource = fs.readFileSync(path.join(ROOT, "src", "services", "admin-auth.service.ts"), "utf8");
const sandhyaPermissionMatches = adminAuthSource.match(/"sandhya-aarti":/g) || [];
assert(sandhyaPermissionMatches.length === 6, "All 6 admin roles define sandhya-aarti permissions", `found ${sandhyaPermissionMatches.length}`);

const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
assert(indexHtml.includes("https://sutrasparsh.com/sandhya-aarti"), "index.html includes Sandhya Aarti breadcrumb");
assert(indexHtml.includes('href="/sandhya-aarti"'), "index.html noscript nav links to /sandhya-aarti");

const robotsTxt = fs.readFileSync(path.join(ROOT, "public", "robots.txt"), "utf8");
assert(robotsTxt.includes("Allow: /sandhya-aarti") && robotsTxt.includes("Allow: /sandhya-aarti-catalog.json"), "robots.txt allows Sandhya Aarti routes & JSON");

const sitemapXml = fs.readFileSync(path.join(ROOT, "public", "sitemap.xml"), "utf8");
assert(sitemapXml.includes("https://sutrasparsh.com/sandhya-aarti"), "sitemap.xml lists /sandhya-aarti hub");
for (const slug of expectedSlugs) {
  assert(sitemapXml.includes(`https://sutrasparsh.in/sandhya-aarti/${slug}`), `sitemap.xml includes sutrasparsh.in hreflang for ${slug}`);
}

const llmsTxt = fs.readFileSync(path.join(ROOT, "public", "llms.txt"), "utf8");
assert(llmsTxt.includes("/sandhya-aarti") && llmsTxt.includes("/sandhya-aarti-catalog.json"), "llms.txt documents Sandhya Aarti");

const viteConfig = fs.readFileSync(path.join(ROOT, "vite.config.ts"), "utf8");
assert(viteConfig.includes("sutrasparsh-aarti-v1"), "vite.config.ts defines sutrasparsh-aarti-v1 runtime cache");

const docsPath = path.join(ROOT, "docs", "SANDHYA_AARTI.md");
assert(fs.existsSync(docsPath), "docs/SANDHYA_AARTI.md exists");

console.log(`\nSandhya Aarti Results: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
