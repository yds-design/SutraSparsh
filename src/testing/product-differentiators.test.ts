import fs from "fs";
import path from "path";

// Polyfill localStorage cleanly for Node test runtime
if (typeof globalThis.localStorage === "undefined") {
  const store = new Map<string, string>();
  globalThis.localStorage = {
    getItem: (key: string) => store.get(key) || null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    get length() {
      return store.size;
    },
    key: (index: number) => Array.from(store.keys())[index] || null,
  };
}

import { getTodayPanchang } from "../services/panchang.service.js";
import {
  VERSES_DATABASE,
  getOfficeMirrorForVerse,
  getDailyShlokaForDate,
} from "../data/scriptureCorpus.js";
import {
  GUIDED_JOURNEYS,
  PASSPORT_MILESTONES,
  guidedJourneysService,
} from "../services/guided-journeys.service.js";
import { recitationEngine } from "../utils/recitationEngine.js";
import { sharingService } from "../services/sharing.service.js";

let passed = 0;
let failed = 0;

function assert(desc: string, condition: boolean) {
  if (condition) {
    console.log(`  ✓ [PASS] ${desc}`);
    passed++;
  } else {
    console.error(`  ✗ [FAIL] ${desc}`);
    failed++;
  }
}

async function runSuite() {
  console.log("=== SutraSparsh Product Differentiators Verification Suite ===");

  // 1. Live Panchang & Festival Micro-Journey Cues
  console.log("\n[1. Live Panchang & Festival Micro-Journey Cues]");
  const panchang = getTodayPanchang(new Date("2026-12-16T08:00:00Z"));
  assert("Panchang computes Paksha & Tithi", Boolean(panchang.paksha && panchang.tithiName));
  assert(
    "Panchang produces Hindi Suprabhat stamp",
    Boolean(panchang.suprabhatStamp.includes("पक्ष") && panchang.suprabhatStamp.includes("वार"))
  );
  assert(
    "Festival cue references an existing verse in VERSES_DATABASE",
    Boolean(VERSES_DATABASE[panchang.festivalCue.verseId])
  );

  // Sample 30 consecutive days to guarantee Ekadashi/Purnima/Amavasya cues trigger properly
  const cuesSeen = new Set<string>();
  for (let d = 0; d < 30; d++) {
    const dt = new Date(Date.UTC(2026, 11, 1 + d, 9, 0, 0));
    const p = getTodayPanchang(dt);
    cuesSeen.add(p.festivalCue.id);
    assert(
      `Day ${d + 1} festival verse ${p.festivalCue.verseId} exists`,
      Boolean(VERSES_DATABASE[p.festivalCue.verseId])
    );
  }
  assert("30-day synodic cycle hits Ekadashi stillness cue", cuesSeen.has("ekadashi-stillness"));
  assert("30-day synodic cycle hits Purnima illumination cue", cuesSeen.has("purnima-illumination"));
  assert("30-day synodic cycle hits Amavasya silence cue", cuesSeen.has("amavasya-silence"));

  // 2. Modern Office Mirror ("For Your Day")
  console.log("\n[2. Modern Office Mirror · Bilingual Takeaways]");
  const sampleDaily = getDailyShlokaForDate(new Date());
  const mirror = getOfficeMirrorForVerse(sampleDaily);
  assert("Office mirror has non-empty English workplace takeaway", mirror.en.length > 20);
  assert("Office mirror has non-empty Hindi workplace takeaway", mirror.hi.length > 15);
  assert(
    "Core Gita 2.47 verse has dedicated Office Mirror copy",
    getOfficeMirrorForVerse(VERSES_DATABASE.bg_2_47).en.includes("effort") ||
      getOfficeMirrorForVerse(VERSES_DATABASE.bg_2_47).en.includes("outcome")
  );

  // 3. Chant-Along Repeat Loops (1x / 3x / 11x) & Spoken Meaning Engine
  console.log("\n[3. Chant-Along Repeat Loops & Guided Pause Audio]");
  recitationEngine.setRepeatCount(3);
  assert("Repeat loop updates to 3x", recitationEngine.getRepeatCount() === 3);
  recitationEngine.setRepeatCount(11);
  assert("Repeat loop updates to 11x", recitationEngine.getRepeatCount() === 11);
  recitationEngine.setRepeatCount(1);
  assert("Repeat loop resets cleanly to 1x", recitationEngine.getRepeatCount() === 1);
  assert(
    "recitationEngine exposes speakMeaningAloud & stopMeaningAloud",
    typeof recitationEngine.speakMeaningAloud === "function" &&
      typeof recitationEngine.stopMeaningAloud === "function"
  );

  // 4. Morning Family Forward (Suprabhat Card) & Senior Family Share Deep Links
  console.log("\n[4. Suprabhat Cards & Senior Family Share Links]");
  const sampleShareVerse = {
    id: "gita-2-47",
    title: "Bhagavad Gita 2.47",
    sanskritText: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।",
    meaning: "Right to action alone.",
    hindiMeaning: "कर्म पर ही तुम्हारा अधिकार है।",
    source: "Bhagavad Gita",
  };
  const seniorUrl = sharingService.generateCanonicalUrl(sampleShareVerse, "whatsapp", {
    lang: "hi",
    seniorMode: true,
    listen: true,
  });
  assert(
    "Senior canonical URL includes large=1, lang=hi, and listen=1",
    seniorUrl.includes("large=1") && seniorUrl.includes("lang=hi") && seniorUrl.includes("listen=1")
  );
  const suprabhatMsg = sharingService.formatShareMessage(
    sampleShareVerse,
    "whatsapp",
    undefined,
    "hi",
    true,
    true
  );
  assert(
    "Suprabhat share message includes morning Tithi greeting and direct listen URL",
    suprabhatMsg.text.includes("सुप्रभात") &&
      suprabhatMsg.url.includes("listen=1") &&
      suprabhatMsg.url.includes("large=1")
  );

  // 5. Guided Micro-Journeys (14d / 21d / 30d) & Yatra Passport
  console.log("\n[5. Guided Micro-Journeys & Yatra Passport]");
  assert("Defines 3 curated micro-journeys (21d, 30d, 14d)", GUIDED_JOURNEYS.length === 3);
  assert(
    "Defines passport milestones up to 30 days",
    PASSPORT_MILESTONES.some((m) => m.days === 30)
  );

  localStorage.clear();
  const track = GUIDED_JOURNEYS[0];
  guidedJourneysService.enroll(track.id);
  const afterEnroll = guidedJourneysService.getProgress(track.id);
  assert("Enrolling creates journey progress record", Boolean(afterEnroll?.startedAt));

  const afterDay1 = guidedJourneysService.markDayComplete(track.id, 1);
  assert("Marking Day 1 stamps completedDays", afterDay1.completedDays.includes(1));
  assert("Total stamped days increments to 1", guidedJourneysService.getTotalStampedDays() >= 1);

  const day1Verse = guidedJourneysService.getVerseForDay(track, 1);
  assert("Journey Day 1 maps to a valid DetailedVerse", Boolean(day1Verse?.sanskrit));

  // 6. UI Wiring & Feature Gate Integrity
  console.log("\n[6. UI Wiring & Phase-1 Gate Integrity]");
  const homeCode = fs.readFileSync(path.resolve("src/components/PaperCutHomeView.tsx"), "utf8");
  const bmCode = fs.readFileSync(path.resolve("src/components/BetweenMeetingsModal.tsx"), "utf8");
  const shareCode = fs.readFileSync(path.resolve("src/components/ShareModal.tsx"), "utf8");
  const flagsCode = fs.readFileSync(path.resolve("src/services/feature-flags.service.ts"), "utf8");

  assert("PaperCutHomeView wires BetweenMeetingsModal", homeCode.includes("<BetweenMeetingsModal"));
  assert(
    "PaperCutHomeView wires 1x/1.5x/2x speed stepper toggle",
    homeCode.includes('id="shloka-speed-toggle"') &&
      homeCode.includes('id="shloka-speed-decrease"') &&
      homeCode.includes('id="shloka-speed-increase"')
  );
  assert("PaperCutHomeView wires Modern Office Mirror toggle", homeCode.includes("shloka-subview-office"));
  assert("PaperCutHomeView wires Panchang Festival cue button", homeCode.includes("panchang-festival-cue-btn"));
  assert("PaperCutHomeView wires Senior Arrival banner", homeCode.includes("senior-family-arrival-banner"));
  assert("BetweenMeetingsModal orchestrates breathing, chanting, meaning, silence stages", bmCode.includes('"breathing"') && bmCode.includes('"chanting"') && bmCode.includes('"meaning"') && bmCode.includes('"silence"'));
  assert("ShareModal exposes Suprabhat Card toggle", shareCode.includes("btn-toggle-suprabhat-card"));
  assert(
    "Phase 1 feature flags keep Shubh Pass & Sadhaka Pass monetization gated off",
    flagsCode.includes('"flag-shubh-pass"') &&
      flagsCode.includes('"flag-sadhaka-access"') &&
      flagsCode.includes("enabled: false")
  );

  console.log(`\n=== Product Differentiators Verification: ${passed}/${passed + failed} passed ===`);
  if (failed > 0) process.exit(1);
}

runSuite().catch((err) => {
  console.error("Test suite fatal error:", err);
  process.exit(1);
});
