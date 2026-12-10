import assert from "node:assert/strict";

// Mock localStorage for Node execution
const storageMap = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  get length() {
    return storageMap.size;
  },
  clear() {
    storageMap.clear();
  },
  getItem(key: string) {
    return storageMap.has(key) ? storageMap.get(key)! : null;
  },
  key(index: number) {
    return Array.from(storageMap.keys())[index] ?? null;
  },
  removeItem(key: string) {
    storageMap.delete(key);
  },
  setItem(key: string, value: string) {
    storageMap.set(key, String(value));
  },
};

import { getWaveformThemePalette } from "../components/AudioWaveformCanvas";
import { recitationEngine } from "../utils/recitationEngine";
import { estimateVerseReadingTime } from "../utils/readingTime";
import { bookmarkCollectionsService } from "../services/bookmark-collections.service";
import { naamJapService } from "../services/naam-jap.service";

async function runTests() {
  console.log("Running 108 Naam Jap + Audio Waveform + Bookmark Collections + Reading Time tests...");

  // ── 1. Audio Waveform Theme Palette & Samples ────────────────────────────
  const sandstonePalette = getWaveformThemePalette("sandstone");
  assert.equal(sandstonePalette.tailwindToken, "amber-500", "Sandstone should map to amber-500");
  assert.equal(sandstonePalette.primary, "#f59e0b", "Sandstone hex should match amber-500");

  const amethystPalette = getWaveformThemePalette("amethyst");
  assert.equal(amethystPalette.tailwindToken, "purple-400", "Amethyst should map to purple-400");
  assert.equal(amethystPalette.primary, "#c084fc", "Amethyst hex should match purple-400");

  const idleSamples = recitationEngine.getWaveformSamples(24);
  assert.equal(idleSamples.length, 24, "Waveform samples should match requested bar count");
  assert.ok(
    idleSamples.every((s) => s >= 0 && s <= 1),
    "Waveform samples must be normalized within [0..1]"
  );

  // ── 2. Verse Reading & Contemplation Time Estimator ──────────────────────
  const shortVerse = estimateVerseReadingTime({
    body: "अथ योगानुशासनम्॥",
    meaning: "Now, the discipline of Yoga commences.",
  });
  assert.equal(shortVerse.minutes, 1, "Short verse should estimate minimum 1 minute");
  assert.equal(shortVerse.label, "1 min read");

  const longVerse = estimateVerseReadingTime({
    body: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन। मा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि॥",
    meaning: "You have a right only to perform your prescribed duties, never to the fruits of your actions.",
    commentary: Array(260).fill("contemplation").join(" "),
  });
  assert.ok(longVerse.minutes >= 2, "Long verse with commentary should estimate >= 2 minutes");

  // ── 3. Custom Bookmark Collections ───────────────────────────────────────
  bookmarkCollectionsService.resetForTesting();
  const initialCols = bookmarkCollectionsService.getAll();
  assert.ok(
    initialCols.some((c) => c.name === "Morning Mantras"),
    "Starter collection 'Morning Mantras' should exist"
  );
  assert.ok(
    initialCols.some((c) => c.name === "Gita Gems"),
    "Starter collection 'Gita Gems' should exist"
  );

  const customCol = bookmarkCollectionsService.createCollection("Evening Peace", "violet");
  assert.ok(customCol, "Should create custom collection");
  assert.equal(customCol!.name, "Evening Peace");

  const added = bookmarkCollectionsService.toggleVerseInCollection(customCol!.id, "gita-2-47");
  assert.equal(added, true, "Should assign verse to custom collection");
  assert.equal(bookmarkCollectionsService.getCollectionsForVerse("gita-2-47").length, 1);

  assert.equal(
    bookmarkCollectionsService.renameCollection(customCol!.id, "Twilight Shlokas"),
    true,
    "Should rename collection"
  );
  assert.equal(
    bookmarkCollectionsService.getAll().find((c) => c.id === customCol!.id)?.name,
    "Twilight Shlokas"
  );
  assert.equal(
    bookmarkCollectionsService.deleteCollection(customCol!.id),
    true,
    "Should delete custom collection"
  );

  // ── 4. 108 Naam Jap Acceptance Criteria (AC-1 through AC-7 & FR-I2) ─────
  naamJapService.resetForTesting();

  // AC-2: Instant persistence at bead 57 with zero loss
  for (let i = 1; i <= 57; i++) {
    const res = naamJapService.incrementTap(1_000_000 + i * 400);
    assert.equal(res.accepted, true);
  }
  assert.equal(naamJapService.getSnapshot().activeSession.count, 57);
  const rawSaved = JSON.parse(localStorage.getItem("sutrasparsh_jap_active_session_v1") || "{}");
  assert.equal(rawSaved.count, 57, "AC-2: Bead 57 must be persisted immediately in localStorage");

  // Accidental tap protection (minTapIntervalMs = 250ms)
  const tooFast = naamJapService.incrementTap(1_000_000 + 57 * 400 + 50);
  assert.equal(tooFast.accepted, false);
  assert.equal(tooFast.reason, "too_fast");

  // Tap lock guard
  naamJapService.updatePreferences({ tapLockEnabled: true });
  const lockedTap = naamJapService.incrementTap(1_000_000 + 58 * 400);
  assert.equal(lockedTap.accepted, false);
  assert.equal(lockedTap.reason, "locked");
  naamJapService.updatePreferences({ tapLockEnabled: false });

  // Undo last tap
  const afterUndo = naamJapService.undoLastTap();
  assert.equal(afterUndo, 56, "Undo should revert count from 57 to 56");

  // AC-1: Complete full 108 round as guest without login
  let completionResult = null;
  for (let i = 57; i <= 108; i++) {
    completionResult = naamJapService.incrementTap(2_000_000 + i * 400);
  }
  assert.ok(completionResult?.roundCompleted, "AC-1: Reaching bead 108 must complete round");
  const afterRound = naamJapService.getSnapshot();
  assert.equal(afterRound.streak.totalLifetimeRounds, 1);
  assert.equal(afterRound.streak.totalLifetimeJaps, 108);
  assert.equal(afterRound.streak.currentStreak, 1);

  // AC-4: Panditji funnel prompt triggered once, capped at 1/session & 3/week
  assert.ok(completionResult?.suggestedFunnelPrompt, "First completed round should allow 1 funnel prompt");
  assert.equal(
    naamJapService.canShowFunnelPrompt(),
    false,
    "AC-4: Second prompt in same session must be blocked"
  );
  naamJapService.recordFunnelDismissed("round_completed");
  assert.equal(
    naamJapService.evaluateFunnelPrompt("round_completed"),
    null,
    "AC-4: Dismissed session must not show further unsolicited prompts"
  );

  // AC-7: Private Sankalp free-text strictly private unless explicit opt-in
  const sankalp = naamJapService.createSankalp({
    purpose: "Health & Wellbeing",
    privateNote: "For my mother's speedy recovery",
    naamId: afterRound.reviewedNaams[0].id,
    durationDays: 21,
    targetRounds: 21,
  });

  const defaultEnquiry = naamJapService.buildPanditEnquiryMessage({
    panditName: "Pandit Sharma",
    purpose: sankalp.purpose,
    sankalpPrivateNote: sankalp.privateNote,
    explicitUserOptInToShareSankalp: false,
  });
  assert.ok(
    !defaultEnquiry.includes("mother's speedy recovery"),
    "AC-7: Private Sankalp text MUST NOT be included by default"
  );

  const optedInEnquiry = naamJapService.buildPanditEnquiryMessage({
    panditName: "Pandit Sharma",
    purpose: sankalp.purpose,
    sankalpPrivateNote: sankalp.privateNote,
    explicitUserOptInToShareSankalp: true,
  });
  assert.ok(
    optedInEnquiry.includes("mother's speedy recovery"),
    "AC-7: Private Sankalp text should be included ONLY on explicit opt-in"
  );

  // AC-6: Reminder works gracefully without browser Notification API
  const rem = await naamJapService.updateReminder({ enabled: true, timeHHMM: "06:15" }, true);
  assert.equal(rem.enabled, true);
  assert.equal(rem.permissionState, "unsupported");

  // FR-I2: Unreviewed admin draft is hidden from end-user library until marked reviewed
  const beforeReviewedCount = naamJapService.getReviewedNaams().length;
  naamJapService.upsertAdminNaam({
    id: "naam_test_draft",
    deity: "Shiv",
    title: "Draft Test Mantra",
    devanagari: "ॐ शिवाय नमः",
    transliteration: "Om Shivaya Namah",
    meaningEn: "Test",
    meaningHi: "टेस्ट",
    sourceLineage: "Test",
    chantText: "ॐ शिवाय नमः",
    languages: ["sa", "en"],
    relatedPoojaTitle: "Test",
    relatedPoojaNote: "Test",
    panditSearchKeyword: "Shiv",
    panditRitualCategory: "Puja",
    reviewStatus: "pending_review",
  });
  assert.equal(
    naamJapService.getReviewedNaams().length,
    beforeReviewedCount,
    "FR-I2: Pending review naam must not be visible to users"
  );
  naamJapService.setNaamReviewStatus("naam_test_draft", "reviewed", "Editorial Test");
  assert.equal(
    naamJapService.getReviewedNaams().length,
    beforeReviewedCount + 1,
    "FR-I2: Approved naam becomes visible once marked reviewed"
  );

  // AC-5: Export JSON & Delete All Jap Data
  const exported = naamJapService.exportAllJapData();
  assert.equal(exported.streak.totalLifetimeRounds, 1);
  assert.equal(exported.sankalps.length, 1);

  naamJapService.deleteAllJapData();
  const wiped = naamJapService.getSnapshot();
  assert.equal(wiped.streak.totalLifetimeRounds, 0, "AC-5: Lifetime rounds cleared");
  assert.equal(wiped.streak.totalLifetimeJaps, 0, "AC-5: Lifetime japs cleared");
  assert.equal(wiped.sankalps.length, 0, "AC-5: Sankalps cleared");
  assert.equal(wiped.activeSession.count, 0, "AC-5: Active count cleared");

  // Custom Jap Target = 14 regression check
  const customTarget = naamJapService.setRoundTarget(14);
  assert.equal(customTarget, 14, "Should set custom roundTarget to 14");
  assert.equal(naamJapService.getSnapshot().activeSession.roundTarget, 14);
  let customCompletion = null;
  for (let i = 1; i <= 14; i++) {
    customCompletion = naamJapService.incrementTap(5_000_000 + i * 400);
  }
  assert.ok(customCompletion?.roundCompleted, "Custom target 14 must complete round on bead 14");
  const afterCustom14 = naamJapService.getSnapshot();
  assert.equal(afterCustom14.activeSession.count, 14);
  assert.equal(afterCustom14.streak.totalLifetimeJaps, 14, "Lifetime japs should record exact 14 beads");
  assert.equal(afterCustom14.streak.totalLifetimeRounds, 1);

  console.log("✅ All 108 Naam Jap, Waveform, Bookmark Collections & Reading Time tests passed!");
}

runTests().catch((err) => {
  console.error("❌ Test failure:", err);
  process.exit(1);
});
