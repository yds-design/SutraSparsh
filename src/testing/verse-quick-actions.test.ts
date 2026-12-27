import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { formatVerseForClipboard, copyVerseToClipboard } from "../utils/verseClipboard";

console.log("Running Verse Quick Actions, Hover Scale & Bookmark Header tests...");

// 1. formatVerseForClipboard — full verse with custom URL
{
  const formatted = formatVerseForClipboard({
    id: "gita-2-47",
    title: "Bhagavad Gita 2.47",
    source: "Bhagavad Gita",
    chapterName: "Sankhya Yoga",
    sanskrit: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।",
    transliteration: "karmaṇy evādhikāras te mā phaleṣu kadācana",
    meaning: "You have a right to action alone, never to its fruits.",
    url: "https://sutrasparsh.app/verse/gita-2-47",
  });

  assert.ok(formatted.includes("Bhagavad Gita 2.47 · Bhagavad Gita · Sankhya Yoga"), "Includes title and reference metadata");
  assert.ok(formatted.includes("कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।"), "Includes Devanagari Sanskrit verse");
  assert.ok(formatted.includes("karmaṇy evādhikāras te mā phaleṣu kadācana"), "Includes transliteration");
  assert.ok(formatted.includes("Meaning: You have a right to action alone, never to its fruits."), "Includes labeled meaning");
  assert.ok(formatted.includes("Read on SutraSparsh: https://sutrasparsh.app/verse/gita-2-47"), "Includes share link");
}

// 2. formatVerseForClipboard — deduplicates source matching title and handles missing optional fields
{
  const formatted = formatVerseForClipboard({
    title: "Isha Upanishad",
    source: "Isha Upanishad",
    chapterName: "Isha Upanishad",
    sanskrit: "ईशा वास्यमिदं सर्वम्।",
  });

  assert.ok(formatted.startsWith("Isha Upanishad\n\n"), "Deduplicates identical title/source/chapterName");
  assert.ok(!formatted.includes("Meaning:"), "Omits Meaning label when meaning is absent");
  assert.ok(formatted.endsWith("— SutraSparsh"), "Includes clean fallback attribution when no URL is present");
}

// 3. copyVerseToClipboard — graceful fallback outside browser environment
async function testCopyFallback() {
  const res = await copyVerseToClipboard({
    title: "Gayatri Mantra",
    sanskrit: "ॐ भूर्भुवः स्वः",
    meaning: "We meditate on the divine light.",
  });
  assert.equal(typeof res.ok, "boolean", "Returns boolean ok flag");
  assert.ok(res.text.includes("Gayatri Mantra"), "Returns formatted verse text even if clipboard unavailable");
  assert.ok(res.text.includes("ॐ भूर्भुवः स्वः"), "Returned text contains Sanskrit");
}

// 4. CSS tactile hover scale/shadow & active button states in paper-cut.css
const css = fs.readFileSync(path.resolve("src/styles/paper-cut.css"), "utf8");
assert.match(css, /\.pc-card-hover:hover\s*\{[^}]*scale\(1\.015\)/, ".pc-card-hover:hover scales smoothly to 1.015");
assert.match(css, /\.pc-card-hover:hover\s*\{[^}]*box-shadow:/, ".pc-card-hover:hover enhances layered shadow");
assert.match(css, /\.pc-card\.pc-shloka-card:hover\s*\{[^}]*scale\(1\.012\)/, ".pc-shloka-card:hover scales smoothly");
assert.match(css, /\.pc-verse-header-btn\s*\{/, "Defines .pc-verse-header-btn Paper-Cut control class");
assert.match(css, /\.pc-verse-header-btn:hover\s*\{[^}]*scale\(1\.05\)/, ".pc-verse-header-btn:hover applies tactile scale");
assert.match(css, /\.pc-bookmark-active\s*\{[^}]*var\(--pc-saf\)/, ".pc-bookmark-active uses saffron Paper-Cut active state");
assert.match(css, /\.pc-verse-header-btn\.pc-copied-active\s*\{[^}]*var\(--pc-teal/, ".pc-copied-active uses teal Paper-Cut feedback state");
assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*\.pc-card-hover[\s\S]*\.pc-verse-header-btn/, "Reduced motion disables hover scale transforms");

// 5. Consistent wiring across all 4 verse header & card components
const homeSrc = fs.readFileSync(path.resolve("src/components/PaperCutHomeView.tsx"), "utf8");
const toolbarSrc = fs.readFileSync(path.resolve("src/components/VerseCardToolbar.tsx"), "utf8");
assert.ok(homeSrc.includes("<VerseCardToolbar"), "PaperCutHomeView mounts SSOT VerseCardToolbar");
assert.ok(toolbarSrc.includes('id="hero-shloka-copy-share-btn"'), "VerseCardToolbar has canonical quick-action copy/share button");
assert.ok(toolbarSrc.includes('id="hero-shloka-bookmark-btn"'), "VerseCardToolbar has canonical dedicated bookmark toggle button");
assert.ok(toolbarSrc.includes("pc-bookmark-active"), "VerseCardToolbar bookmark button shows active Paper-Cut state");
assert.ok(homeSrc.includes("copyVerseToClipboard"), "Home hero uses shared copyVerseToClipboard formatter");
assert.ok(toolbarSrc.includes("aria-pressed={isBookmarked}"), "VerseCardToolbar bookmark exposes aria-pressed");

const cardSrc = fs.readFileSync(path.resolve("src/components/VerseCard.tsx"), "utf8");
assert.ok(cardSrc.includes("pc-card pc-card-hover"), "VerseCard uses tactile .pc-card-hover transitions");
assert.ok(cardSrc.includes("btn-copy-verse-"), "VerseCard has quick-action copy/share button");
assert.ok(cardSrc.includes("btn-bookmark-verse-"), "VerseCard has dedicated bookmark toggle button");
assert.ok(cardSrc.includes("copyVerseToClipboard"), "VerseCard uses shared copyVerseToClipboard formatter");
assert.ok(cardSrc.includes("pc-bookmark-active"), "VerseCard bookmark button uses active visual state");

const modalSrc = fs.readFileSync(path.resolve("src/components/VerseModal.tsx"), "utf8");
assert.ok(modalSrc.includes('id="verse-modal-copy-btn"'), "VerseModal header has quick-action copy/share button");
assert.ok(modalSrc.includes('id="verse-modal-bookmark-btn"'), "VerseModal header has dedicated bookmark toggle button");
assert.ok(modalSrc.includes("pc-bookmark-active"), "VerseModal bookmark button uses active visual state");
assert.ok(modalSrc.includes("copyVerseToClipboard"), "VerseModal uses shared copyVerseToClipboard formatter");
assert.ok(modalSrc.includes("pc-card-hover"), "VerseModal verseBox uses tactile hover scale/shadow");
const verseBoxMatches = modalSrc.match(/verseBox:\s*"pc-card-hover/g) || [];
assert.ok(verseBoxMatches.length >= 3, "VerseModal applies pc-card-hover across light, golden-hour, and default themes");

const templeSrc = fs.readFileSync(path.resolve("src/components/SutraSparshTempleApp.tsx"), "utf8");
assert.ok(templeSrc.includes('id="temple-verse-copy-btn"'), "Temple verse header has quick-action copy/share button");
assert.ok(templeSrc.includes('id="temple-verse-bookmark-btn"'), "Temple verse header has dedicated bookmark toggle button");
assert.ok(templeSrc.includes("pc-bookmark-active"), "Temple verse bookmark button uses active visual state");
assert.ok(templeSrc.includes("copyVerseToClipboard"), "Temple verse header uses shared copyVerseToClipboard formatter");
assert.ok(templeSrc.includes("data-bookmarked={isCurrentVerseSaved"), "Temple verse bookmark exposes data-bookmarked");

testCopyFallback()
  .then(() => {
    console.log("✅ All Verse Quick Actions, Hover Scale & Bookmark Header tests passed!");
  })
  .catch((err) => {
    console.error("❌ Test failed:", err);
    process.exit(1);
  });
