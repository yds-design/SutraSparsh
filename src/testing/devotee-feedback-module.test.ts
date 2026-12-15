import fs from "fs";
import path from "path";
import assert from "assert";
import { panditService } from "../services/pandit.service";
import {
  formatInitialsPrivacyName,
  EXPERIENCE_TAGS,
  RATING_LABELS,
  sortPanditReviews,
  REVIEW_SORT_OPTIONS,
} from "../components/services/DevoteeFeedbackModule";
import {
  filterPandits,
  extractSpecificRitualTypes,
  extractLanguagesWithCounts,
  AVAILABILITY_FILTER_OPTIONS,
} from "../utils/panditFilters";
import { PANDIT_CORPUS } from "../data/panditCorpus";
import type { PanditReview } from "../types/pandit";

const ROOT = process.cwd();
const read = (relPath: string) => fs.readFileSync(path.join(ROOT, relPath), "utf-8");

console.log("Running SutraSparsh Devotee Feedback & Rating Module Verification Suite...");

// 1. Privacy Initials Formatter Edge Cases
assert.strictEqual(
  formatInitialsPrivacyName("Vishal Gupta"),
  "V. G. (Verified Yajamana)",
  "Formats standard two-part name to initials"
);
assert.strictEqual(
  formatInitialsPrivacyName("  Ramesh   Kumar   Shastri  "),
  "R. K. S. (Verified Yajamana)",
  "Handles multi-word names and extra spaces"
);
assert.strictEqual(
  formatInitialsPrivacyName("Ananya"),
  "A. (Verified Yajamana)",
  "Handles single-word name"
);
assert.strictEqual(
  formatInitialsPrivacyName("   "),
  "Verified Yajamana",
  "Handles empty/whitespace name gracefully"
);

// 2. Rating Labels & Experience Tags Coverage
for (const star of [1, 2, 3, 4, 5]) {
  assert.ok(
    RATING_LABELS[star]?.en && RATING_LABELS[star]?.sa,
    `Rating label ${star} defines both English and Sanskrit descriptors`
  );
}
assert.ok(EXPERIENCE_TAGS.length >= 4 && EXPERIENCE_TAGS.length <= 6, "Experience tags bounded within Firestore limit (<= 6)");

// 3. End-to-End Service Flow: Submit Review, Live Rating Recalculation, Tag Analytics, Volumetric Clamping & Delete
panditService.resetToDefaultCorpus();
const allPandits = panditService.getAllPandits();
assert.ok(allPandits.length > 0, "Corpus has at least one Vedic Purohit");
const targetPandit = allPandits[0];
const beforeSummary = panditService.getRatingSummary(targetPandit.id);

const oversizedComment = "A".repeat(520);
const tooManyTags = [
  "Clear Mantra Explanation",
  "Authentic Vidhi",
  "Punctual & Disciplined",
  "Calm & Guiding",
  "Samagri Guidance",
  "Devotional Atmosphere",
  "Extra Tag 7 Should Be Trimmed",
];

const created = panditService.submitReview({
  panditId: targetPandit.id,
  userId: "test_yajamana_001",
  userName: formatInitialsPrivacyName("Vishal Gupta"),
  bookingId: "test-booking-123",
  ritualName: targetPandit.rituals[0]?.name || "Griha Pravesha",
  rating: 4,
  title: "Serene and deeply authentic Vedic sankalpa",
  comment: oversizedComment,
  tags: tooManyTags,
  displayAsInitials: true,
});

assert.ok(created.id.startsWith("rev-"), "Created review has valid rev- prefixed ID");
assert.strictEqual(created.comment.length, 400, "Defensively clamps review comment to 400 chars matching firebase-blueprint.json");
assert.strictEqual(created.tags?.length, 6, "Defensively clamps tags array to max 6 matching firebase-blueprint.json");
assert.strictEqual(created.isVerifiedYajamana, true, "Marks review as Verified Yajamana");
assert.strictEqual(created.displayAsInitials, true, "Persists displayAsInitials privacy flag");

const afterSummary = panditService.getRatingSummary(targetPandit.id);
assert.strictEqual(
  afterSummary.count,
  beforeSummary.count + 1,
  "Increments review count immediately"
);
assert.strictEqual(
  afterSummary.starsBreakdown[4],
  (beforeSummary.starsBreakdown[4] || 0) + 1,
  "Updates 4-star breakdown count immediately"
);
assert.ok(
  afterSummary.tagCounts["Clear Mantra Explanation"] >= 1 &&
    afterSummary.tagCounts["Authentic Vidhi"] >= 1,
  "Aggregates ritual & experience tag counts accurately"
);

const updatedPandit = panditService.getPanditById(targetPandit.id);
assert.strictEqual(
  updatedPandit?.reviewCount,
  afterSummary.count,
  "Updates live PanditProfile.reviewCount for directory card display"
);
assert.strictEqual(
  updatedPandit?.rating,
  afterSummary.average,
  "Updates live PanditProfile.rating for directory card display"
);

const listForPandit = panditService.getReviewsForPandit(targetPandit.id);
assert.strictEqual(listForPandit[0].id, created.id, "Newly submitted review appears first (newest-first ordering)");

// Delete review & verify live rollback
const deleted = panditService.deleteReview(created.id);
assert.strictEqual(deleted, true, "Deletes review cleanly");
const afterDeleteSummary = panditService.getRatingSummary(targetPandit.id);
assert.strictEqual(afterDeleteSummary.count, beforeSummary.count, "Recomputes review count cleanly after deletion");

// 4. Firestore Blueprint & Hardened Security Rules Synchronicity
const blueprint = JSON.parse(read("firebase-blueprint.json"));
assert.ok(blueprint.entities?.PanditReview, "firebase-blueprint.json defines PanditReview entity");
assert.strictEqual(blueprint.entities.PanditReview.properties.comment.maxLength, 400, "Blueprint comment maxLength is 400");
assert.strictEqual(blueprint.entities.PanditReview.properties.tags.maxLength, 6, "Blueprint tags maxLength is 6");
assert.ok(blueprint.firestore?.["/pandit_reviews/{reviewId}"], "firebase-blueprint.json maps /pandit_reviews/{reviewId}");

const rules = read("firestore.rules");
for (const snippet of [
  "function isValidPanditReview(data, reviewId)",
  "match /pandit_reviews/{reviewId}",
  "data.comment.size() <= 400",
  "data.tags.size() <= 6",
  "incoming().authorUid == request.auth.uid",
  "resource.data.status == 'PUBLISHED'",
  "allow create: if isVerified()",
]) {
  assert.ok(rules.includes(snippet), `firestore.rules enforces ${snippet}`);
}

// 5. Embedded Directory Modal & Cloud Sync UI Integration
const profileModal = read("src/components/services/PanditProfileModal.tsx");
const reviewsDrawer = read("src/components/services/PanditReviewsDrawer.tsx");
const servicesView = read("src/components/services/PanditServicesView.tsx");
const feedbackModule = read("src/components/services/DevoteeFeedbackModule.tsx");

assert.ok(
  profileModal.includes("DevoteeFeedbackModule") && profileModal.includes("ModalPortal"),
  "PanditProfileModal embeds DevoteeFeedbackModule directly inside the directory modal"
);
assert.ok(
  reviewsDrawer.includes("DevoteeFeedbackModule") && reviewsDrawer.includes("ModalPortal"),
  "PanditReviewsDrawer embeds DevoteeFeedbackModule inside the portaled drawer"
);
assert.ok(
  servicesView.includes("syncReviewsFromFirestore") && servicesView.includes("onFeedbackSubmitted={showToast}"),
  "PanditServicesView syncs Cloud Firestore reviews on mount and wires feedback toasts to directory modals"
);
assert.ok(
  feedbackModule.includes('role="radiogroup"') &&
    feedbackModule.includes("validateSubmissionGuard") &&
    feedbackModule.includes("maxLength={400}"),
  "DevoteeFeedbackModule implements accessible 5-star radiogroup, anti-spam guard, and blueprint-matched 400-char limit"
);

// 6. Smooth Star Hover-Selection Scale & Color Transition Verification
const paperCutCss = read("src/styles/paper-cut.css");
assert.ok(
  paperCutCss.includes(".vc-star-btn") &&
    paperCutCss.includes('.vc-star-btn[data-state="hovered"]') &&
    paperCutCss.includes(".vc-star-icon") &&
    paperCutCss.includes(".vc-star-wave-5"),
  "paper-cut.css defines smooth scale, color, and cascade transition classes for star rating hover-selection"
);
assert.ok(
  feedbackModule.includes("vc-star-btn") &&
    feedbackModule.includes("vc-star-icon") &&
    feedbackModule.includes("data-state={starState}"),
  "DevoteeFeedbackModule binds star hover-selection animation states"
);

// 7. Purohit Reviews Modal Sorting Controls (Most Recent, Highest Rated, Verified First)
assert.deepStrictEqual(
  REVIEW_SORT_OPTIONS.map((o) => o.value),
  ["recent", "highest", "verified"],
  "Exposes Most Recent, Highest Rated, and Verified First sorting options"
);
const sampleReviews: PanditReview[] = [
  {
    id: "r-old-verified-4",
    panditId: "p1",
    userId: "u1",
    userName: "Verified Older 4-Star",
    isVerifiedYajamana: true,
    bookingId: "b1",
    ritualName: "Griha Pravesha",
    rating: 4,
    comment: "Very serene and punctual experience.",
    createdAt: "2024-08-01T10:00:00.000Z",
    status: "PUBLISHED",
  },
  {
    id: "r-new-unverified-3",
    panditId: "p1",
    userId: "u2",
    userName: "Newest Unverified 3-Star",
    isVerifiedYajamana: false,
    bookingId: "b2",
    ritualName: "Satyanarayan",
    rating: 3,
    comment: "Good recitation overall.",
    createdAt: "2025-01-15T10:00:00.000Z",
    status: "PUBLISHED",
  },
  {
    id: "r-mid-unverified-5",
    panditId: "p1",
    userId: "u3",
    userName: "Highest Unverified 5-Star",
    isVerifiedYajamana: false,
    bookingId: "b3",
    ritualName: "Rudrabhishek",
    rating: 5,
    comment: "Exceptional Sanskrit pronunciation.",
    createdAt: "2024-11-10T10:00:00.000Z",
    status: "PUBLISHED",
  },
];

assert.strictEqual(
  sortPanditReviews(sampleReviews, "recent")[0].id,
  "r-new-unverified-3",
  "Most Recent places newest review first"
);
assert.strictEqual(
  sortPanditReviews(sampleReviews, "highest")[0].id,
  "r-mid-unverified-5",
  "Highest Rated places 5-star review first"
);
assert.strictEqual(
  sortPanditReviews(sampleReviews, "verified")[0].id,
  "r-old-verified-4",
  "Verified First places verified Yajamana review first"
);
assert.ok(
  feedbackModule.includes('aria-label="Sort devotee reviews"') &&
    feedbackModule.includes("REVIEW_SORT_OPTIONS"),
  "DevoteeFeedbackModule renders accessible review sorting controls"
);

// 8. Advanced Vedic Purohit Directory Filters (Specific Rituals, Multi-Language Spoken, Availability)
const specificRituals = extractSpecificRitualTypes(PANDIT_CORPUS);
assert.ok(specificRituals.length >= 10, "Extracts distinct specific ritual types across the corpus");

const languagesWithCounts = extractLanguagesWithCounts(PANDIT_CORPUS);
assert.ok(
  languagesWithCounts.some((l) => l.language === "Sanskrit" && l.count === PANDIT_CORPUS.length),
  "Computes accurate spoken language counts across Purohit corpus"
);

const baseCriteria = {
  searchQuery: "",
  tradition: "All",
  selectedLanguage: "All",
  selectedLanguages: [] as string[],
  ritualCategory: "All",
  specificRitual: "All",
  availability: "all" as const,
  verifiedOnly: false,
  peerEndorsedOnly: false,
};

const upanayanaMatches = filterPandits(PANDIT_CORPUS, {
  ...baseCriteria,
  specificRitual: "Upanayana Samskara (Sacred Thread)",
});
assert.strictEqual(
  upanayanaMatches.length,
  1,
  "Filters Purohits by specific ritual type (Upanayana Samskara)"
);

const multiLangMatches = filterPandits(PANDIT_CORPUS, {
  ...baseCriteria,
  selectedLanguages: ["Tamil", "Sanskrit"],
});
assert.strictEqual(
  multiLangMatches.length,
  1,
  "Filters Purohits speaking all selected languages (Tamil + Sanskrit)"
);

const availableNowMatches = filterPandits(PANDIT_CORPUS, {
  ...baseCriteria,
  availability: "available_now",
});
assert.ok(
  availableNowMatches.length > 0 && availableNowMatches.every((p) => p.isAvailable),
  "Availability filter 'available_now' returns only immediately available Purohits"
);

const outstationMatches = filterPandits(PANDIT_CORPUS, {
  ...baseCriteria,
  availability: "willing_to_travel",
});
assert.ok(
  outstationMatches.length > 0 &&
    outstationMatches.every((p) => p.isAvailable && p.location.willingToTravel),
  "Availability filter 'willing_to_travel' returns available scholars willing to travel outstation"
);

const localOnlyMatches = filterPandits(PANDIT_CORPUS, {
  ...baseCriteria,
  availability: "local_only",
});
assert.ok(
  localOnlyMatches.length > 0 && localOnlyMatches.every((p) => !p.location.willingToTravel),
  "Availability filter 'local_only' returns local-city specialists"
);

const byAppointmentMatches = filterPandits(PANDIT_CORPUS, {
  ...baseCriteria,
  availability: "by_appointment",
});
assert.ok(
  byAppointmentMatches.length > 0 && byAppointmentMatches.every((p) => !p.isAvailable),
  "Availability filter 'by_appointment' returns by-appointment scholars"
);

assert.ok(
  AVAILABILITY_FILTER_OPTIONS.length === 5 &&
    servicesView.includes("filter-specific-ritual") &&
    servicesView.includes("filter-availability") &&
    servicesView.includes("purohit-advanced-filters-panel"),
  "PanditServicesView exposes specific ritual, multi-language spoken, and availability filters"
);

console.log(
  "✅ All Devotee Feedback, Star Hover Animation, Review Sorting & Advanced Purohit Filter assertions passed!"
);

