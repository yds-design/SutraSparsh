/**
 * Panchang-Driven Festival Overlay, Domain & SEO/GEO Verification Suite
 * Covers:
 *  1. IST (+05:30) boundary precision & UTC->IST year rollover
 *  2. Unverified entries never display publicly
 *  3. Missing year file returns empty / displays nothing
 *  4. Overlapping windows: later startAt wins deterministically
 *  5. Per-(id, endAt) dismissal scoping & persistence
 *  6. Config overrides (window, greeting, on/off, global disabled)
 *  7. Particle density (15/30/50 desktop, half <640px, calm observance cap)
 *  8. Sacred-content rule validation on public/festivals-2027.json
 *  9. Local preview (?festivalPreview=<id>) resolution
 * 10. sutrasparsh.in / admin.sutrasparsh.in domain helpers & SEO/GEO assets
 */

import fs from "node:fs";
import path from "node:path";
import type { FestivalCalendarFile, FestivalConfigFile, FestivalEntry } from "../types/festival";
import {
  ALLOWED_FESTIVAL_THEMES,
  applyFestivalOverride,
  dismissFestival,
  getDismissalStorageKey,
  getDualCalendarTithiLabel,
  getIstYear,
  getParticleCount,
  getTithiDisplayLine,
  isFestivalDismissed,
  parseIstIso,
  resolveFestivalStatus,
  resolvePreviewFestival,
  selectActiveFestival,
  validateFestivalCalendar,
  type StorageLike,
} from "../utils/festivalEngine";
import {
  getAdminBaseUrl,
  getPublicBaseUrl,
  isAdminHostname,
  isIndianDomain,
} from "../config/domains";

let passed = 0;
let failed = 0;

function assert(condition: boolean, label: string): void {
  if (condition) {
    console.log(`  ✓ [PASS] ${label}`);
    passed++;
  } else {
    console.error(`  ✗ [FAIL] ${label}`);
    failed++;
  }
}

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function makeFestival(overrides: Partial<FestivalEntry>): FestivalEntry {
  return {
    id: "test-festival-2027",
    nameEn: "Test Festival",
    nameHi: "परीक्षण पर्व",
    maas: "Kartika",
    paksha: "Krishna",
    tithi: "Amavasya",
    festivalDate: "2027-10-29",
    startAt: "2027-10-27T00:00:00+05:30",
    endAt: "2027-10-31T23:59:59+05:30",
    theme: "diya-glow",
    greeting: { en: "Peaceful wishes", hi: "शांतिमय शुभकामनाएँ" },
    source: "Test",
    verified: true,
    ...overrides,
  };
}

const baseConfig: FestivalConfigFile = {
  version: "1.0.0",
  enabled: true,
  density: "medium",
  showBadge: true,
  defaultYear: 2027,
  overrides: {},
};

console.log("=== SutraSparsh Festival Overlay, Domain & GEO Suite ===\n");

// 1. Seed JSON & Config validation
const cal2027Path = path.resolve("public/festivals-2027.json");
const cfgPath = path.resolve("public/festival-config.json");
assert(fs.existsSync(cal2027Path), "public/festivals-2027.json exists");
assert(fs.existsSync(cfgPath), "public/festival-config.json exists");

const cal2027 = JSON.parse(fs.readFileSync(cal2027Path, "utf8")) as FestivalCalendarFile;
const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8")) as FestivalConfigFile;
const validation2027 = validateFestivalCalendar(cal2027);
assert(validation2027.valid, `festivals-2027.json passes schema validation (${validation2027.errors.join("; ")})`);
assert(cal2027.festivals.length === 11, "festivals-2027.json contains all 11 seed festivals");
assert(
  cal2027.festivals.every((f) => f.verified === false),
  "All 11 seed 2027 festivals start with verified: false"
);
assert(
  cal2027.festivals.every((f) => ALLOWED_FESTIVAL_THEMES.includes(f.theme)),
  "All 2027 seed festivals use strictly allowed sacred-content-compliant themes"
);

// Dual calendar (Purnimanta & Amanta) labels
const shivaratri = cal2027.festivals.find((f) => f.id === "maha-shivaratri-2027")!;
const deepavali = cal2027.festivals.find((f) => f.id === "deepavali-2027")!;
const shivLabels = getDualCalendarTithiLabel(shivaratri);
assert(shivLabels.purnimanta === "Phalguna Krishna Chaturdashi", "Shivaratri Purnimanta label correct");
assert(shivLabels.amanta === "Magha Krishna Chaturdashi", "Shivaratri Amanta label correct");
assert(getTithiDisplayLine(deepavali) === "Kartika Amavasya", "Deepavali badge tithi line is 'Kartika Amavasya'");
assert(shivaratri.calmObservance === true, "Maha Shivaratri marked as calmObservance");

// 2. IST boundaries & timezone rollover
const startMs = parseIstIso("2027-10-27T00:00:00+05:30");
const endMs = parseIstIso("2027-10-31T23:59:59+05:30");
const singleCal: FestivalCalendarFile = { ...cal2027, festivals: [makeFestival({})] };

assert(Number.isNaN(parseIstIso("2027-10-27T00:00:00")), "Rejects ISO timestamp without explicit timezone offset");
assert(selectActiveFestival(singleCal, baseConfig, startMs - 1) === null, "Hidden 1ms before IST startAt");
assert(selectActiveFestival(singleCal, baseConfig, startMs) !== null, "Active exactly at IST startAt");
assert(selectActiveFestival(singleCal, baseConfig, endMs) !== null, "Active exactly at IST endAt");
assert(selectActiveFestival(singleCal, baseConfig, endMs + 1) === null, "Hidden 1ms after IST endAt");
assert(getIstYear(Date.parse("2026-12-31T18:29:59Z")) === 2026, "IST year stays 2026 at 23:59:59 IST");
assert(getIstYear(Date.parse("2026-12-31T18:30:00Z")) === 2027, "IST year rolls over to 2027 at 00:00:00 IST");

// 3. Unverified entries & missing year
assert(
  selectActiveFestival(cal2027, baseConfig, parseIstIso("2027-10-29T12:00:00+05:30")) === null,
  "Unverified 2027 seed entries never display publicly"
);
assert(
  resolveFestivalStatus(deepavali, baseConfig, parseIstIso("2027-10-29T12:00:00+05:30")) === "Unverified",
  "Status reports 'Unverified' when verified: false"
);
assert(
  selectActiveFestival(null, baseConfig, parseIstIso("2028-10-17T12:00:00+05:30")) === null,
  "Missing year calendar returns null (shows nothing)"
);

// 4. Overlapping windows: later startAt wins
const overlapCal: FestivalCalendarFile = {
  ...cal2027,
  festivals: [
    makeFestival({
      id: "earlier-window",
      nameEn: "Earlier",
      startAt: "2027-10-01T00:00:00+05:30",
      endAt: "2027-10-10T23:59:59+05:30",
    }),
    makeFestival({
      id: "later-window",
      nameEn: "Later",
      startAt: "2027-10-05T00:00:00+05:30",
      endAt: "2027-10-08T23:59:59+05:30",
    }),
  ],
};
assert(
  selectActiveFestival(overlapCal, baseConfig, parseIstIso("2027-10-06T12:00:00+05:30"))?.id === "later-window",
  "When two windows overlap, entry with later startAt wins"
);
assert(
  selectActiveFestival(overlapCal, baseConfig, parseIstIso("2027-10-09T12:00:00+05:30"))?.id === "earlier-window",
  "After later window expires, earlier active window resumes"
);

// 5. Dismissal scoped to (id, endAt)
const store = createMemoryStorage();
dismissFestival("deepavali-2027", "2027-10-31T23:59:59+05:30", store);
assert(
  isFestivalDismissed("deepavali-2027", "2027-10-31T23:59:59+05:30", store) === true,
  "Dismissal remembered for matching id + endAt"
);
assert(
  isFestivalDismissed("deepavali-2027", "2027-11-01T23:59:59+05:30", store) === false,
  "Changing endAt resets dismissal cleanly"
);
assert(
  isFestivalDismissed("holi-2027", "2027-10-31T23:59:59+05:30", store) === false,
  "Different festival id is not affected by prior dismissal"
);
assert(
  getDismissalStorageKey("deepavali-2027", "2027-10-31T23:59:59+05:30") ===
    "sutrasparsh:festival-dismissed:deepavali-2027:2027-10-31T23:59:59+05:30",
  "Dismissal storage key encodes both id and endAt"
);

// 6. Config overrides & global disable
const disabledCfg: FestivalConfigFile = { ...baseConfig, enabled: false };
assert(selectActiveFestival(singleCal, disabledCfg, startMs + 1000) === null, "Global enabled: false suppresses overlay");

const overrideCfg: FestivalConfigFile = {
  ...baseConfig,
  overrides: {
    "test-festival-2027": {
      greeting: { en: "Custom EN Greeting", hi: "कस्टम हिंदी संदेश" },
      endAt: "2027-11-02T23:59:59+05:30",
    },
  },
};
const overridden = applyFestivalOverride(makeFestival({}), overrideCfg, overrideCfg.overrides["test-festival-2027"]);
assert(overridden.greeting.en === "Custom EN Greeting", "Per-festival English greeting override applied");
assert(overridden.greeting.hi === "कस्टम हिंदी संदेश", "Per-festival Hindi greeting override applied");
assert(overridden.endAt === "2027-11-02T23:59:59+05:30", "Per-festival endAt override applied");
assert(
  resolveFestivalStatus(
    makeFestival({}),
    { ...baseConfig, overrides: { "test-festival-2027": { enabled: false } } },
    startMs + 1000
  ) === "Disabled",
  "Per-festival enabled: false marks status Disabled"
);

// 7. Particle density & calm observance rules
assert(getParticleCount("low", 1280) === 15, "Desktop low density = 15");
assert(getParticleCount("medium", 1280) === 30, "Desktop medium density = 30");
assert(getParticleCount("high", 1280) === 50, "Desktop high density = 50");
assert(getParticleCount("low", 375) === 8, "Mobile (<640px) low density halved (8)");
assert(getParticleCount("medium", 375) === 15, "Mobile (<640px) medium density halved (15)");
assert(getParticleCount("high", 375) === 25, "Mobile (<640px) high density halved (25)");
assert(getParticleCount("high", 1280, true) === 15, "Calm observance caps density to low (15 desktop)");
assert(getParticleCount("high", 375, true) === 8, "Calm observance caps density to low (8 mobile)");

// 8. Local preview mode
const preview = resolvePreviewFestival(cal2027, "deepavali", cfg);
assert(preview !== null && preview.id === "deepavali-2027" && preview.isPreview === true, "festivalPreview resolves unverified seed festival locally");

// 9. Sacred-content guard (no Om, swastika, or deity labels in theme list)
assert(
  !ALLOWED_FESTIVAL_THEMES.some((t) => /om|swastika|deity|mantra|face|confetti/i.test(t)),
  "Allowed visual themes exclude deity faces, Om, swastika, mantra text, and confetti"
);

// 10. Domain helpers (sutrasparsh.in & admin.sutrasparsh.in)
assert(isAdminHostname("admin.sutrasparsh.in") === true, "admin.sutrasparsh.in recognized as admin host");
assert(isAdminHostname("admin.sutrasparsh.com") === true, "admin.sutrasparsh.com recognized as admin host");
assert(isAdminHostname("sutrasparsh.in") === false, "sutrasparsh.in recognized as public host");
assert(isIndianDomain("sutrasparsh.in") === true, "sutrasparsh.in recognized as Indian domain");
assert(getPublicBaseUrl("admin.sutrasparsh.in") === "https://sutrasparsh.in", "Admin .in links back to https://sutrasparsh.in");
assert(getAdminBaseUrl("sutrasparsh.in") === "https://admin.sutrasparsh.in", "Public .in maps to https://admin.sutrasparsh.in");
assert(getPublicBaseUrl("sutrasparsh.com") === "https://sutrasparsh.com", "Global domain keeps https://sutrasparsh.com");

// 11. SEO / GEO / Docs artifacts
assert(fs.existsSync(path.resolve("public/llms.txt")), "public/llms.txt GEO file exists");
assert(fs.existsSync(path.resolve("docs/FESTIVAL_OVERLAY.md")), "docs/FESTIVAL_OVERLAY.md exists");
assert(fs.existsSync(path.resolve("docs/SEO_GEO_DOMAINS.md")), "docs/SEO_GEO_DOMAINS.md exists");
const indexHtml = fs.readFileSync(path.resolve("index.html"), "utf8");
assert(indexHtml.includes('name="geo.region" content="IN-DL"'), "index.html contains GEO region meta tag");
assert(indexHtml.includes('hreflang="en-IN" href="https://sutrasparsh.in/"'), "index.html contains sutrasparsh.in hreflang");
const robots = fs.readFileSync(path.resolve("public/robots.txt"), "utf8");
assert(robots.includes("Allow: /festivals") && robots.includes("Allow: /llms.txt"), "robots.txt allows /festivals and /llms.txt");
const sitemap = fs.readFileSync(path.resolve("public/sitemap.xml"), "utf8");
assert(sitemap.includes("https://sutrasparsh.com/festivals") && sitemap.includes("https://sutrasparsh.in/festivals"), "sitemap.xml includes /festivals for .com and .in");

console.log(`\n=== Festival Overlay Suite Complete: ${passed}/${passed + failed} assertions passed ===\n`);
if (failed > 0) process.exit(1);
