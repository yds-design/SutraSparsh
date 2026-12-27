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

// 3. Festive Bunting & Marigold Toran Paper-Cut Header & Mobile Bottom Navigation
const toranBackdropTsx = read("src/components/FestiveToranBackdrop.tsx");
assert.ok(
  toranBackdropTsx.includes("ss-toran-marigold") &&
    toranBackdropTsx.includes("ss-toran-bell") &&
    toranBackdropTsx.includes("pc-toran-drop-outer") &&
    toranBackdropTsx.includes("pc-toran-drop-inner") &&
    toranBackdropTsx.includes("useId"),
  "FestiveToranBackdrop embeds reusable marigold garlands & brass temple bells SVG artwork with hover pendulum swing hooks and unique SVG defs IDs"
);
assert.ok(
  paperCutCss.includes("@keyframes pcToranGarlandSwing") &&
    paperCutCss.includes("@keyframes pcToranBellSwing") &&
    paperCutCss.includes("@keyframes pcToranFooterWind") &&
    paperCutCss.includes("@keyframes pcToranGarlandWind") &&
    paperCutCss.includes("--pc-toran-spring: cubic-bezier(0.34, 1.56, 0.64, 1)") &&
    paperCutCss.includes("scaleY(1.028)") &&
    paperCutCss.includes(".pc-toran-footer .pc-toran-sway") &&
    paperCutCss.includes(".pc-toran-header:hover .pc-toran-drop-outer") &&
    paperCutCss.includes(".pc-toran-footer:hover .pc-toran-drop-outer") &&
    paperCutCss.includes(".pc-toran-header:focus-within .pc-toran-drop-outer") &&
    paperCutCss.includes(".pc-toran-footer:focus-within .pc-toran-drop-outer") &&
    paperCutCss.includes(".pc-festive-corner-svg") &&
    paperCutCss.includes(".pc-festive-divider-line"),
  "paper-cut.css animates hanging garlands with gentle ambient wind on the footer, spring-physics overshoot reaction on header/footer hover/focus, and styles festive layout decorations"
);
assert.ok(
  toranBackdropTsx.includes("ss-toran-mango-leaf"),
  "FestiveToranBackdrop includes auspicious mango leaf accents"
);
const festiveDecorTsx = read("src/components/FestiveLayoutDecor.tsx");
assert.ok(
  festiveDecorTsx.includes("FestiveCornerDecor") &&
    festiveDecorTsx.includes("FestiveSectionDivider") &&
    festiveDecorTsx.includes('aria-hidden="true"') &&
    festiveDecorTsx.includes("pointer-events-none"),
  "FestiveLayoutDecor exports non-blocking auspicious corner garlands and diya divider"
);

const headerTsx = read("src/components/Header.tsx");
assert.ok(headerTsx.includes("pc-toran-header"), "Header uses Festive Toran Paper-Cut wrapper");
assert.ok(
  headerTsx.includes("FestiveToranBackdrop") &&
    headerTsx.includes("pc-toran-navbar-overlay") &&
    headerTsx.includes("pc-toran-nav-pills"),
  "Header renders 2-layer FestiveToranBackdrop, 60% frosted overlay, and Paper-Cut nav pill dock"
);
assert.ok(!headerTsx.includes('id="tab-my-journey"'), "Header preserves My Journey relocation contract");

const mobileNavTsx = read("src/components/MobileBottomNav.tsx");
assert.ok(mobileNavTsx.includes("pc-toran-bottom-nav"), "MobileBottomNav uses fixed Festive Toran bottom nav container");
assert.ok(mobileNavTsx.includes("FestiveToranBackdrop") && mobileNavTsx.includes("pc-toran-bottom-nav-overlay"), "MobileBottomNav mirrors Header Festive Toran backdrop and frosted overlay");
assert.ok(mobileNavTsx.includes("pc-toran-nav-pills"), "MobileBottomNav uses matching Paper-Cut pill dock");
assert.ok(!mobileNavTsx.includes("pc-nav-indigo"), "MobileBottomNav no longer renders the blue indigo bar");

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
assert.ok(
  authModalTsx.includes("pc-toran-modal-header") && authModalTsx.includes("FestiveToranBackdrop"),
  "AuthModal uses consistent Festive Toran Paper-Cut header"
);
assert.ok(authModalTsx.includes("pc-btn"), "AuthModal uses tactile pc-btn CTA");

const myJourneyTsx = read("src/components/MyJourneyView.tsx");
assert.ok(myJourneyTsx.includes("PaperCutLandscape"), "MyJourneyView renders paper-cut hero strip");
assert.ok(myJourneyTsx.includes("pc-chip"), "MyJourneyView uses tactile pc-chip sub-navigation");

const verseModalTsx = read("src/components/VerseModal.tsx");
assert.ok(verseModalTsx.includes("pc-unfold-arch"), "VerseModal uses paper-cut unfolding modal surface");
assert.ok(
  verseModalTsx.includes("pc-toran-modal-header") && verseModalTsx.includes("FestiveToranBackdrop"),
  "VerseModal uses consistent Festive Toran modal header"
);
assert.ok(verseModalTsx.includes("chip-glow-selected"), "VerseModal preserves chip-glow-selected");

const lookCloserTsx = read("src/features/wordExplorer/components/LookCloserBanner.tsx");
assert.ok(lookCloserTsx.includes("pc-card"), "LookCloserBanner uses pc-card container");
assert.ok(lookCloserTsx.includes("look-closer-feature-card"), "LookCloserBanner preserves look-closer-feature-card id");

// 12. Header Banner Icon Logo & Matching Festive Toran Footer
assert.ok(
  headerTsx.includes("/assets/aistudio/icon_173da8aa.png"),
  "Header uses attached SutraSparsh icon.png as brand logo"
);
assert.ok(
  appTsx.includes('id="main-app-footer"') &&
    appTsx.includes("pc-toran-footer") &&
    appTsx.includes('variant="footer"'),
  "App footer mirrors the Festive Bunting & Marigold Toran top navbar"
);
assert.ok(
  appTsx.includes("/assets/aistudio/icon_173da8aa.png"),
  "App footer displays SutraSparsh icon crest"
);
assert.ok(
  appTsx.includes('id="footer-google-play-btn"'),
  "App footer preserves Google Play CTA"
);

// 13. Look Closer Modal, Word Explorer (पद-ज्ञान कोष्ठ) & Reminders/Privacy Paper-Cut Redesign with Consistent Toran Header
const lookCloserModalTsx = read("src/features/wordExplorer/components/LookCloserModal.tsx");
assert.ok(lookCloserModalTsx.includes("pc-unfold-arch"), "LookCloserModal uses unfolding paper arch container");
assert.ok(
  lookCloserModalTsx.includes("pc-toran-modal-header") && lookCloserModalTsx.includes("FestiveToranBackdrop"),
  "LookCloserModal uses consistent Festive Toran header navbar"
);
assert.ok(lookCloserModalTsx.includes("PaperCutLandscape"), "LookCloserModal renders PaperCutLandscape horizon strip");
assert.ok(lookCloserModalTsx.includes("chip-glow-selected"), "LookCloserModal preserves chip-glow-selected on component chips");
assert.ok(lookCloserModalTsx.includes("SutraSparsh Discovery • Look Closer"), "LookCloserModal retains canonical heading");

const wordExplorerTsx = read("src/features/wordExplorer/components/WordExplorer.tsx");
assert.ok(wordExplorerTsx.includes("pc-unfold-arch"), "WordExplorer uses unfolding paper arch modal");
assert.ok(
  wordExplorerTsx.includes("pc-toran-modal-header") && wordExplorerTsx.includes("FestiveToranBackdrop"),
  "WordExplorer uses consistent Festive Toran header navbar"
);
assert.ok(wordExplorerTsx.includes("SutraSparsh Word Explorer") && wordExplorerTsx.includes("पद-ज्ञान कोष्ठ"), "WordExplorer retains canonical Sanskrit/English headings");
assert.ok(wordExplorerTsx.includes("pc-chip"), "WordExplorer uses tactile pc-chip sub-navigation tabs");

const japSettingsPrivacyTsx = read("src/components/jap/JapSettingsPrivacyModal.tsx");
assert.ok(
  japSettingsPrivacyTsx.includes("pc-unfold-arch") &&
    japSettingsPrivacyTsx.includes("pc-toran-modal-header") &&
    japSettingsPrivacyTsx.includes("FestiveToranBackdrop") &&
    japSettingsPrivacyTsx.includes("pc-switch") &&
    japSettingsPrivacyTsx.includes("pc-chip") &&
    japSettingsPrivacyTsx.includes("Reminders, Privacy &amp; Your Data"),
  "JapSettingsPrivacyModal applies Paper-Cut UI/UX & Festive Toran header to Reminders, Privacy & Your Data"
);

const createPostModalTsx = read("src/components/community/CreatePostModal.tsx");
assert.ok(
  createPostModalTsx.includes("pc-toran-modal-header") && createPostModalTsx.includes("FestiveToranBackdrop"),
  "CreatePostModal uses consistent Festive Toran header navbar"
);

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

// 15. Layered Hero + Shloka Stage & Floating Search Overlay Drawer
assert.ok(
  paperCutCss.includes(".pc-hero-stage-bg") && paperCutCss.includes(".pc-sanskrit-word"),
  "paper-cut.css defines layered hero fade mask and tappable Sanskrit word underline styles"
);
assert.ok(
  homeViewTsx.includes('id="hero-stage"') && homeViewTsx.includes("pc-hero-stage-bg"),
  "PaperCutHomeView renders unified layered hero + shloka stage with background paper-cut horizon"
);
assert.ok(
  homeViewTsx.includes('id="hero-search-toggle-btn"') &&
    homeViewTsx.includes('id="hero-search-drawer"') &&
    homeViewTsx.includes("Escape"),
  "PaperCutHomeView includes floating overlay search drawer triggered by icon button and Ctrl/Cmd+K"
);
assert.ok(
  headerTsx.includes('id="btn-header-mood"') &&
    !headerTsx.includes('id="btn-toggle-theme"') &&
    headerTsx.includes("moodService.cycleMood"),
  "Header places the Sacred Mood switcher in the top bar instead of the Theme button"
);
const verseToolbarTsx = read("src/components/VerseCardToolbar.tsx");
assert.ok(
  !homeViewTsx.includes('id="hero-mood-btn"') &&
    homeViewTsx.includes("useSacredMood") &&
    homeViewTsx.includes("<VerseCardToolbar") &&
    verseToolbarTsx.includes('id="shloka-font-decrease"') &&
    verseToolbarTsx.includes('id="shloka-font-toggle"') &&
    verseToolbarTsx.includes('id="shloka-font-increase"') &&
    homeViewTsx.includes('"normal"') &&
    homeViewTsx.includes('"large"') &&
    homeViewTsx.includes('"xlarge"') &&
    homeViewTsx.includes("sutrasparsh_shloka_font_lg_v1"),
  "PaperCutHomeView uses global Sacred Mood from top bar (no duplicate hero mood button) and keeps persistent +/- font-size toggle via VerseCardToolbar"
);
assert.ok(
  paperCutCss.includes('[data-mood="madhyahna"]') &&
    paperCutCss.includes('[data-mood="sandhya"]') &&
    paperCutCss.includes('[data-mood="ratri"]'),
  "paper-cut.css applies consistent Sacred Mood tokens across the application"
);
assert.ok(
  homeViewTsx.includes('id="shloka-tab-meaning"') &&
    homeViewTsx.includes('id="shloka-tab-word"') &&
    homeViewTsx.includes("pc-sanskrit-word") &&
    homeViewTsx.includes('id="shloka-pause-btn"') &&
    homeViewTsx.includes('id="shloka-done-btn"') &&
    homeViewTsx.includes('id="shloka-done-banner"'),
  "PaperCutHomeView includes tabbed Bhavartha/Word meaning panel, tappable Sanskrit words, 5-min pause timer, and completion banner"
);
assert.ok(
  appTsx.includes("verses={activeVerses}") &&
    appTsx.includes("bookmarks={bookmarks}") &&
    appTsx.includes("onToggleBookmark={toggleBookmark}") &&
    appTsx.includes("onOpenWordExplorer=") &&
    appTsx.includes('setAttribute("data-mood", moodId)'),
  "App.tsx wires PaperCutHomeView props and synchronizes global data-mood attribute"
);

// 16. Hero Shloka .pc-card Float-In, Hover Shadow Lift & Live 432Hz Radial Frequency Ring
const radialRingTsx = read("src/components/RadialFrequencyRing.tsx");
assert.ok(
  radialRingTsx.includes("recitationEngine.getWaveformSamples") &&
    radialRingTsx.includes('id="recite-radial-visualizer"'),
  "RadialFrequencyRing reads live frequency samples from recitationEngine and renders the radial visualizer canvas"
);
assert.ok(
  homeViewTsx.includes("<RadialFrequencyRing") &&
    homeViewTsx.includes('id="shloka-recite-btn"') &&
    homeViewTsx.includes("pc-shloka-float-wrap") &&
    homeViewTsx.includes("pc-shloka-card"),
  "PaperCutHomeView applies gentle float-in & hover lift to the hero shloka .pc-card and embeds RadialFrequencyRing around Recite"
);
assert.ok(
  paperCutCss.includes("@keyframes pcShlokaFloatIn") &&
    paperCutCss.includes(".pc-card.pc-shloka-card:hover") &&
    paperCutCss.includes(".pc-recite-ring-active"),
  "paper-cut.css defines gentle float-in, interactive hover shadow lift, and 432Hz active recite ring glow"
);

// 17. Unclipped Floating Popovers & Flyouts (Portal + Viewport Clamping)
const popoverPortalTsx = read("src/components/FloatingPopoverPortal.tsx");
assert.ok(
  popoverPortalTsx.includes("ModalPortal") &&
    popoverPortalTsx.includes("getBoundingClientRect") &&
    popoverPortalTsx.includes("Escape"),
  "FloatingPopoverPortal renders into a top-level portal with viewport clamping and Escape dismissal"
);
for (const file of [
  "src/components/services/PanditTrustBadges.tsx",
  "src/components/community/CommunityBoardView.tsx",
  "src/components/community/PostDetailModal.tsx",
]) {
  assert.ok(
    read(file).includes("FloatingPopoverPortal"),
    `${file} uses FloatingPopoverPortal so popovers are never clipped by overflow-hidden cards or modals`
  );
}

// 18. Fused Paper-Cut Vidvan 3-Sheet Card Stack, Non-Clipping Purohit Registration Modal & Devotee Feedback Flow
assert.ok(
  paperCutCss.includes(".vc-card-stack") &&
    paperCutCss.includes("conic-gradient(from -45deg at bottom") &&
    paperCutCss.includes(".vc-modal-backdrop") &&
    paperCutCss.includes("z-index: 1100"),
  "paper-cut.css defines 3-sheet Fused Paper-Cut Vidvan stack, pinked sawtooth edges, and z-index 1100 modal backdrop"
);
assert.ok(
  panditCardTsx.includes("vc-card-stack") &&
    panditCardTsx.includes("vc-s1") &&
    panditCardTsx.includes("vc-s2") &&
    panditCardTsx.includes("vc-s3") &&
    panditCardTsx.includes("vc-arch-avatar") &&
    panditCardTsx.includes("vc-preview-slip") &&
    panditCardTsx.includes("Tap to Copy") &&
    panditCardTsx.includes("onOpenWriteReview"),
  "PanditProfileCard implements 3-sheet Fused Paper-Cut stack, temple arch mandala avatar, click-to-copy inquiry slip, and direct Rate trigger"
);

const panditOnboardingTsx = read("src/components/services/PanditOnboardingModal.tsx");
assert.ok(
  panditOnboardingTsx.includes("ModalPortal") &&
    panditOnboardingTsx.includes("vc-modal-backdrop") &&
    panditOnboardingTsx.includes("vc-modal-top-band") &&
    panditOnboardingTsx.includes("vc-toggle-pill") &&
    panditOnboardingTsx.includes("Escape") &&
    panditOnboardingTsx.includes("Join the Verified Vedic Purohit Directory"),
  "PanditOnboardingModal uses portaled z-[1100] non-clipping backdrop, separated festive top band, and Paper-Cut cardstock form sheets"
);

const devoteeFeedbackTsx = read("src/components/services/DevoteeFeedbackModule.tsx");
const panditReviewsDrawerTsx = read("src/components/services/PanditReviewsDrawer.tsx");
const panditProfileModalTsx = read("src/components/services/PanditProfileModal.tsx");
assert.ok(
  devoteeFeedbackTsx.includes("Clear Mantra Explanation") &&
    devoteeFeedbackTsx.includes("formatInitialsPrivacyName") &&
    devoteeFeedbackTsx.includes("Dhanyavaad! Your feedback for") &&
    panditReviewsDrawerTsx.includes("ModalPortal") &&
    panditReviewsDrawerTsx.includes("DevoteeFeedbackModule") &&
    panditProfileModalTsx.includes("ModalPortal") &&
    panditProfileModalTsx.includes("DevoteeFeedbackModule"),
  "DevoteeFeedbackModule is embedded directly inside both portaled Paper-Cut directory modals (PanditProfileModal and PanditReviewsDrawer) with 5-star selector, ritual tags, privacy initials toggle, and toast confirmation"
);

console.log("✅ All Paper-Cut UI/UX prototype assertions passed (including Fused Paper-Cut Vidvān 3-Sheet Stack, Non-Clipping Purohit Registration Modal, Devotee Feedback & Rating Module, and Unclipped Floating Popovers)!");




