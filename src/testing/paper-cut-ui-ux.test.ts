import fs from "fs";
import path from "path";
import assert from "assert";

const ROOT = process.cwd();
const read = (relPath: string) => fs.readFileSync(path.join(ROOT, relPath), "utf-8");

console.log("Running SutraSparsh Paper-Cut UI/UX Prototype Verification Suite...");

// 1. Design System & Typography
const indexHtml = read("index.html");
assert.ok(indexHtml.includes("Fraunces"), "index.html loads Fraunces display font");
assert.ok(indexHtml.includes("Noto+Serif+Devanagari"), "index.html loads Noto Serif Devanagari");

const paperCutCss = read("src/styles/paper-cut.css");
for (const token of [
  "--pc-paper",
  "--pc-card",
  "--pc-saffron",
  "--pc-vermilion",
  "--pc-teal",
  "--pc-indigo",
  ".pc-card",
  ".pc-stack",
  ".pc-nav-indigo",
  ".pc-nav-scallop-bottom",
  ".pc-nav-scallop-top",
  ".pc-ticket",
  ".pc-deck-card",
  ".pc-mark",
  "prefers-reduced-motion",
]) {
  assert.ok(paperCutCss.includes(token), `paper-cut.css defines ${token}`);
}

const indexCss = read("src/index.css");
assert.ok(indexCss.includes('./styles/paper-cut.css'), "index.css imports paper-cut.css");
assert.ok(indexCss.includes('./styles/sutrasparsh-theme.css'), "index.css preserves sutrasparsh-theme.css import");

// 2. Layered Paper-Cut Landscape Art & Accessibility
const landscapeTsx = read("src/components/PaperCutLandscape.tsx");
assert.ok(landscapeTsx.includes('aria-hidden="true"'), "PaperCutLandscape decorative SVG has aria-hidden=true");
for (const palette of ['dawn', 'dusk', 'forest', 'rose']) {
  assert.ok(landscapeTsx.includes(`${palette}:`), `PaperCutLandscape supports ${palette} palette`);
}
assert.ok(landscapeTsx.includes("export const PaperCutDiyaIcon"), "PaperCutDiyaIcon is exported");

// 3. Scalloped Indigo Header & Mobile Bottom Navigation
const headerTsx = read("src/components/Header.tsx");
assert.ok(headerTsx.includes("pc-nav-indigo"), "Header uses paper-cut indigo nav");
assert.ok(headerTsx.includes("pc-nav-scallop-bottom"), "Header uses scalloped bottom trim");
assert.ok(!headerTsx.includes('id="tab-my-journey"'), "Header preserves My Journey relocation contract");

const mobileNavTsx = read("src/components/MobileBottomNav.tsx");
assert.ok(mobileNavTsx.includes("pc-nav-indigo"), "MobileBottomNav uses paper-cut indigo nav");
assert.ok(mobileNavTsx.includes("pc-nav-scallop-top"), "MobileBottomNav uses scalloped top trim");

// 4. Screen 1: Home / Index with Kashi Ghat Hero, Stacked Shloka, 4 Tiles, Today's Yatra
const homeViewTsx = read("src/components/PaperCutHomeView.tsx");
assert.ok(homeViewTsx.includes("PaperCutLandscape"), "PaperCutHomeView renders Kashi Ghat landscape hero");
assert.ok(homeViewTsx.includes("pc-stack"), "PaperCutHomeView uses stacked paper card for Daily Shloka");
assert.ok(homeViewTsx.includes("AudioWaveformCanvas"), "PaperCutHomeView retains audio waveform visualizer");
assert.ok(homeViewTsx.includes("sutrasparsh_yatra_completed_v1"), "PaperCutHomeView persists Today's Yatra state");
assert.ok(homeViewTsx.includes("onReplayWelcomePopup"), "PaperCutHomeView exposes What's new popup replay");

// 5. Screen 2: 108 Naam Jap Concentric Paper-Cut Mala Counter
const malaCounterTsx = read("src/components/jap/MalaRingCounter.tsx");
assert.ok(malaCounterTsx.includes("jap-tap-button"), "MalaRingCounter keeps tap button test id");
assert.ok(malaCounterTsx.includes("jap-count-display"), "MalaRingCounter keeps dynamic count readout test id");
assert.ok(malaCounterTsx.includes("animate-japBeadBounce"), "MalaRingCounter preserves haptic scale bounce animation");
assert.ok(malaCounterTsx.includes("jap-golden-ripple"), "MalaRingCounter preserves golden ripple animation");
assert.ok(malaCounterTsx.includes("pc-spin-slow"), "MalaRingCounter includes spinning lotus mandala ornament");

assert.ok(malaCounterTsx.includes("Soft Bell"), "MalaRingCounter includes Soft Bell toggle");

const naamJapHubTsx = read("src/components/jap/NaamJapHub.tsx");
assert.ok(naamJapHubTsx.includes("MalaRingCounter"), "NaamJapHub renders MalaRingCounter");

// 6. Screen 3: Unfolding Paper-Arch Launch Popup
const promoPopupTsx = read("src/components/DailyPromoPopup.tsx");
assert.ok(promoPopupTsx.includes("pc-unfold-arch"), "DailyPromoPopup uses unfolding paper arch animation");
assert.ok(promoPopupTsx.includes("PaperCutLandscape"), "DailyPromoPopup renders paper-cut scene header");
assert.ok(promoPopupTsx.includes("onNavigateTab"), "DailyPromoPopup supports direct tab CTA navigation");

// 7. Screen 4: Explore Stacked Deck, By Mood & Festival Tickets
const exploreShowcaseTsx = read("src/components/PaperCutExploreShowcase.tsx");
assert.ok(exploreShowcaseTsx.includes("pc-deck-card"), "PaperCutExploreShowcase renders flickable card deck");
assert.ok(exploreShowcaseTsx.includes("pc-ticket"), "PaperCutExploreShowcase renders notched festival tickets");
assert.ok(exploreShowcaseTsx.includes("Bhagavad Gita"), "PaperCutExploreShowcase includes Gita deck card");

// 8. Screen 5: Search with Pulsing Saffron Mic & Live Match Highlights
const searchViewTsx = read("src/components/SearchView.tsx");
assert.ok(searchViewTsx.includes("pc-mark"), "SearchView highlights matching terms with pc-mark");
assert.ok(searchViewTsx.includes("pc-pill"), "SearchView uses paper-cut pill search input");
assert.ok(searchViewTsx.includes('role="alert"'), "SearchView retains accessible validation alert");

// 9. Screen 6: Community / Satsang with Live Indigo Room, Circles, Diya Reactions & FAB
const communityTsx = read("src/components/community/CommunityBoardView.tsx");
assert.ok(communityTsx.includes("satsang-live-banner"), "CommunityBoardView renders live Satsang indigo room banner");
assert.ok(communityTsx.includes("pc-spin-dashed"), "CommunityBoardView renders spinning-dashed Circles row");
assert.ok(communityTsx.includes("PaperCutDiyaIcon"), "CommunityBoardView renders PaperCutDiyaIcon reactions");
assert.ok(communityTsx.includes("btn-satsang-compose-fab"), "CommunityBoardView renders floating vermilion + FAB");

// 10. App.tsx Integration
const appTsx = read("src/App.tsx");
assert.ok(appTsx.includes("PaperCutHomeView"), "App.tsx wires PaperCutHomeView");
assert.ok(appTsx.includes("PaperCutExploreShowcase"), "App.tsx wires PaperCutExploreShowcase");
assert.ok(appTsx.includes("explore-scripture-results"), "App.tsx anchors Explore scripture results for smooth deck navigation");
assert.ok(appTsx.includes("onReplayWelcomePopup"), "App.tsx wires welcome popup replay button");

// 11. Extended Paper-Cut Sections: Community Principles, Pooja, More & Sacred Settings, Guest Sādhaka, Auth, Journey, VerseModal, Look Closer
const guidelinesTsx = read("src/components/community/SatsangGuidelinesModal.tsx");
assert.ok(guidelinesTsx.includes("pc-unfold-arch"), "SatsangGuidelinesModal uses unfolding paper arch animation");
assert.ok(guidelinesTsx.includes("PaperCutLandscape"), "SatsangGuidelinesModal renders paper-cut scene header");
assert.ok(guidelinesTsx.includes("pc-btn"), "SatsangGuidelinesModal uses tactile pc-btn CTA");

const panditServicesTsx = read("src/components/services/PanditServicesView.tsx");
assert.ok(panditServicesTsx.includes("PaperCutLandscape"), "PanditServicesView renders rose/dusk paper-cut hero");
assert.ok(panditServicesTsx.includes("pc-card"), "PanditServicesView uses pc-card filter container");
assert.ok(panditServicesTsx.includes("pc-chip"), "PanditServicesView uses pc-chip toggles");

const panditCardTsx = read("src/components/services/PanditProfileCard.tsx");
assert.ok(panditCardTsx.includes("pc-card"), "PanditProfileCard uses pc-card surface");
assert.ok(panditCardTsx.includes("pc-display"), "PanditProfileCard uses Fraunces pc-display heading");

const moreViewTsx = read("src/components/MoreView.tsx");
assert.ok(moreViewTsx.includes("PaperCutLandscape"), "MoreView renders paper-cut header banner");
assert.ok(moreViewTsx.includes("pc-card"), "MoreView uses pc-card sections");
assert.ok(moreViewTsx.includes("More & Sacred Settings"), "MoreView retains canonical heading");
assert.ok(moreViewTsx.includes("Parchment Dawn") && moreViewTsx.includes("Golden Hour"), "MoreView preserves canonical themes");

const sadhakaProfileTsx = read("src/components/SadhakaProfileModal.tsx");
assert.ok(sadhakaProfileTsx.includes("pc-unfold-arch"), "SadhakaProfileModal uses unfolding arch container");
assert.ok(sadhakaProfileTsx.includes("PaperCutLandscape"), "SadhakaProfileModal renders paper-cut sanctuary banner");
assert.ok(sadhakaProfileTsx.includes("Guest Sādhaka"), "SadhakaProfileModal preserves Guest Sādhaka identity");
assert.ok(sadhakaProfileTsx.includes("Parchment Dawn") && sadhakaProfileTsx.includes("Golden Hour"), "SadhakaProfileModal preserves canonical themes");

const authModalTsx = read("src/components/AuthModal.tsx");
assert.ok(authModalTsx.includes("pc-nav-indigo"), "AuthModal uses scalloped temple indigo header");
assert.ok(authModalTsx.includes("pc-btn"), "AuthModal uses tactile pc-btn CTA");

const myJourneyTsx = read("src/components/MyJourneyView.tsx");
assert.ok(myJourneyTsx.includes("PaperCutLandscape"), "MyJourneyView renders paper-cut hero strip");
assert.ok(myJourneyTsx.includes("pc-chip"), "MyJourneyView uses tactile pc-chip sub-navigation");

const verseModalTsx = read("src/components/VerseModal.tsx");
assert.ok(verseModalTsx.includes("pc-unfold-arch"), "VerseModal uses paper-cut unfolding modal surface");
assert.ok(verseModalTsx.includes("chip-glow-selected"), "VerseModal preserves chip-glow-selected");

const lookCloserTsx = read("src/features/wordExplorer/components/LookCloserBanner.tsx");
assert.ok(lookCloserTsx.includes("pc-card"), "LookCloserBanner uses pc-card container");
assert.ok(lookCloserTsx.includes("look-closer-feature-card"), "LookCloserBanner preserves look-closer-feature-card id");

// 12. Header Banner Icon Logo & Paper-Cut Scalloped Indigo Footer
assert.ok(
  headerTsx.includes("/assets/aistudio/icon_173da8aa.png"),
  "Header uses attached SutraSparsh icon.png as brand logo"
);
assert.ok(
  appTsx.includes('id="main-app-footer"') && appTsx.includes("pc-nav-scallop-top"),
  "App footer uses Paper-Cut scalloped temple-indigo trim"
);
assert.ok(
  appTsx.includes("/assets/aistudio/icon_173da8aa.png"),
  "App footer displays SutraSparsh icon crest"
);
assert.ok(
  appTsx.includes('id="footer-google-play-btn"'),
  "App footer preserves Google Play CTA"
);

// 13. Look Closer Modal & Word Explorer (पद-ज्ञान कोष्ठ) Paper-Cut Redesign
const lookCloserModalTsx = read("src/features/wordExplorer/components/LookCloserModal.tsx");
assert.ok(lookCloserModalTsx.includes("pc-unfold-arch"), "LookCloserModal uses unfolding paper arch container");
assert.ok(lookCloserModalTsx.includes("pc-nav-indigo") && lookCloserModalTsx.includes("pc-nav-scallop-bottom"), "LookCloserModal uses scalloped temple-indigo header");
assert.ok(lookCloserModalTsx.includes("PaperCutLandscape"), "LookCloserModal renders PaperCutLandscape horizon strip");
assert.ok(lookCloserModalTsx.includes("chip-glow-selected"), "LookCloserModal preserves chip-glow-selected on component chips");
assert.ok(lookCloserModalTsx.includes("SutraSparsh Discovery • Look Closer"), "LookCloserModal retains canonical heading");

const wordExplorerTsx = read("src/features/wordExplorer/components/WordExplorer.tsx");
assert.ok(wordExplorerTsx.includes("pc-unfold-arch"), "WordExplorer uses unfolding paper arch modal");
assert.ok(wordExplorerTsx.includes("pc-nav-indigo") && wordExplorerTsx.includes("pc-nav-scallop-bottom"), "WordExplorer uses scalloped temple-indigo header");
assert.ok(wordExplorerTsx.includes("SutraSparsh Word Explorer") && wordExplorerTsx.includes("पद-ज्ञान कोष्ठ"), "WordExplorer retains canonical Sanskrit/English headings");
assert.ok(wordExplorerTsx.includes("pc-chip"), "WordExplorer uses tactile pc-chip sub-navigation tabs");

for (const file of [
  "WordHeader.tsx",
  "WordBreakdown.tsx",
  "WordComponentView.tsx",
  "WordMeaning.tsx",
  "WordGrammar.tsx",
  "WordSandhi.tsx",
  "WordOccurrences.tsx",
  "WordSources.tsx",
]) {
  const content = read(`src/features/wordExplorer/components/${file}`);
  assert.ok(
    content.includes("var(--pc-paper)") && content.includes("var(--pc-edge)"),
    `${file} uses Paper-Cut CSS surface and edge variables`
  );
}

const interactiveVerseTsx = read("src/features/wordExplorer/components/InteractiveVerseText.tsx");
assert.ok(
  interactiveVerseTsx.includes("var(--pc-saf)") && interactiveVerseTsx.includes("var(--pc-ink)"),
  "InteractiveVerseText uses Paper-Cut ink and saffron tokens"
);

// 14. Bookmarked Quick-Filter Toggle (Explore & Search) & Stagger Animations
assert.ok(
  appTsx.includes('id="explore-bookmarked-filter-toggle"') && appTsx.includes("showBookmarkedOnly"),
  "App.tsx Explore view includes Bookmarked Only quick-filter toggle"
);
assert.ok(
  searchViewTsx.includes('id="search-bookmarked-filter-toggle"') && searchViewTsx.includes("showBookmarkedOnly"),
  "SearchView.tsx includes Bookmarked Only quick-filter toggle"
);
assert.ok(
  indexCss.includes("@keyframes sacredStaggerIn") && indexCss.includes(".animate-sacred-stagger"),
  "index.css defines sacredStaggerIn fade-in and scale-up stagger animation"
);
assert.ok(
  homeViewTsx.includes("animate-sacred-stagger") && homeViewTsx.includes("--stagger-index"),
  "PaperCutHomeView applies staggered fade/scale-up animation when switching daily shlokas"
);
const templeAppTsx = read("src/components/SutraSparshTempleApp.tsx");
assert.ok(
  templeAppTsx.includes("animate-sacred-stagger") && templeAppTsx.includes("scripture-chapters-"),
  "SutraSparshTempleApp applies staggered animation when navigating scripture chapters and verses"
);

console.log("✅ All Paper-Cut UI/UX prototype assertions passed (including Look Closer, Word Explorer, Bookmarked Quick-Filter & Stagger Animations)!");


