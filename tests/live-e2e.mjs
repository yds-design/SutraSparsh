import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("/usr/local/share/bun-global/node_modules/playwright-core");

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3000";
const EXECUTABLE_PATH =
  "/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell";

async function run() {
  const browser = await chromium.launch({
    executablePath: EXECUTABLE_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const server500s = [];

  try {
    // ═══════════════════════════════════════════════════════════════════
    // 1. DESKTOP VIEWPORT (1280×800) FULL FLOW
    // ═══════════════════════════════════════════════════════════════════
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const page = await context.newPage();

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        // Ignore HMR WebSocket messages or non-blocking TTS offline hints
        if (!text.includes("WebSocket") && !text.includes("HMR")) {
          consoleErrors.push(`[desktop] ${text}`);
        }
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(`[desktop] ${err.message}`);
    });
    page.on("response", (res) => {
      if (res.status() >= 500) {
        server500s.push(`[${res.status()}] ${res.url()}`);
      }
    });

    console.log("1. Opening desktop Home Sanctuary...");
    await page.goto(BASE_URL, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForSelector("#hero-shloka-card", { timeout: 15000 });

    const heroOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    assert.equal(heroOverflow, false, "Desktop has no horizontal overflow");

    // Check Panchang Festival Cue & activation
    const panchangCue = page.locator("#panchang-festival-cue-btn");
    await panchangCue.waitFor({ state: "visible" });
    await panchangCue.click();
    await page.waitForTimeout(200);

    // Check Hero Verse Header Bookmark Toggle active state & Quick Copy/Share clipboard button
    console.log("1a. Testing Hero verse header Bookmark toggle & Quick Copy/Share clipboard...");
    const heroBookmarkBtn = page.locator("#hero-shloka-bookmark-btn");
    await heroBookmarkBtn.waitFor({ state: "visible" });
    const initialBookmarked = (await heroBookmarkBtn.getAttribute("aria-pressed")) === "true";
    await heroBookmarkBtn.click();
    const afterToggle = await heroBookmarkBtn.getAttribute("aria-pressed");
    assert.equal(afterToggle, initialBookmarked ? "false" : "true", "Hero bookmark toggles aria-pressed");
    assert.equal(
      await heroBookmarkBtn.getAttribute("data-bookmarked"),
      afterToggle,
      "Hero bookmark updates data-bookmarked attribute"
    );
    const toggledClass = (await heroBookmarkBtn.getAttribute("class")) || "";
    assert.equal(
      toggledClass.includes("pc-bookmark-active"),
      afterToggle === "true",
      "Hero bookmark applies .pc-bookmark-active class only when saved"
    );
    // Toggle back to restore initial state
    await heroBookmarkBtn.click();
    assert.equal(
      await heroBookmarkBtn.getAttribute("aria-pressed"),
      initialBookmarked ? "true" : "false",
      "Hero bookmark restores original state cleanly"
    );

    const heroCopyBtn = page.locator("#hero-shloka-copy-share-btn");
    await heroCopyBtn.waitFor({ state: "visible" });
    await heroCopyBtn.click();
    await page.waitForFunction(
      () => document.querySelector("#hero-shloka-copy-share-btn")?.getAttribute("aria-pressed") === "true",
      { timeout: 3000 }
    );
    const copiedClipText = await page.evaluate(() => navigator.clipboard.readText()).catch(() => "");
    if (copiedClipText) {
      assert.ok(copiedClipText.includes("Meaning:"), "Copied verse text includes labeled Meaning");
      assert.ok(copiedClipText.length > 20, "Copied verse text is non-empty formatted string");
    }
    assert.ok(
      ((await heroCopyBtn.getAttribute("class")) || "").includes("pc-copied-active"),
      "Hero copy button displays .pc-copied-active feedback state"
    );

    // Check Modern Office Mirror ("For Your Day") vs Commentary toggle
    await page.locator("#shloka-subview-commentary").click();
    await page.locator("#shloka-subview-office").click();

    // Check Text Scaler A / A+ / A++
    await page.locator("#shloka-font-large").click();
    assert.equal(
      await page.evaluate(() => document.documentElement.getAttribute("data-text-scale")),
      "large"
    );
    await page.locator("#shloka-font-xlarge").click();
    assert.equal(
      await page.evaluate(() => document.documentElement.getAttribute("data-text-scale")),
      "xlarge"
    );
    await page.locator("#shloka-font-normal").click();

    // Check Chant-Along Repeat Loop (1x / 3x / 11x) & Speed (0.75x / 1.0x)
    await page.locator("#shloka-speed-slow").click();
    await page.locator("#shloka-repeat-3").click();
    assert.equal(
      await page.locator("#shloka-repeat-3").getAttribute("aria-pressed"),
      "true"
    );
    await page.locator("#shloka-repeat-1").click();

    // Check Tapping an underlined Sanskrit word switches to Word Meaning tab + triggers Word Audio cleanly
    const firstWord = page.locator("#hero-shloka-card .pc-sanskrit-word").first();
    await firstWord.click();
    assert.equal(
      await page.locator("#shloka-tab-word").getAttribute("aria-selected"),
      "true"
    );

    console.log("1b. Testing Word Audio pronunciation...");
    const wordTtsPromise = page.waitForResponse(
      (res) => res.url().includes("/api/tts/synthesize") && res.request().method() === "POST",
      { timeout: 20000 }
    );
    await page.locator("button[aria-label='Listen to pronunciation of this word only']").click();
    const wordTtsRes = await wordTtsPromise;
    assert.equal(wordTtsRes.status(), 200, "Word TTS synthesis returns HTTP 200");
    const wordTtsJson = await wordTtsRes.json();
    assert.equal(wordTtsJson.success, true, "Word TTS response succeeded");
    assert.equal(wordTtsJson.data?.isSyntheticDrone, false, "Word TTS uses real spoken voice, not drone hum");
    assert.ok(wordTtsJson.data?.audioBase64?.length > 1000, "Word TTS returned valid WAV audio");

    console.log("1c. Testing Shloka Recitation (Play -> Pause -> Resume -> Stop)...");
    const shlokaTtsPromise = page.waitForResponse(
      (res) => res.url().includes("/api/tts/synthesize") && res.request().method() === "POST",
      { timeout: 20000 }
    );
    await page.locator("#shloka-recite-btn").click();
    const shlokaTtsRes = await shlokaTtsPromise;
    assert.equal(shlokaTtsRes.status(), 200, "Shloka TTS synthesis returns HTTP 200");
    const shlokaTtsJson = await shlokaTtsRes.json();
    assert.equal(shlokaTtsJson.data?.isSyntheticDrone, false, "Shloka TTS uses real spoken voice, not drone hum");
    await page.waitForFunction(
      () => {
        const btn = document.querySelector("#shloka-recite-btn");
        return btn && /Pause|Stop/i.test(btn.textContent || "");
      },
      { timeout: 10000 }
    );
    // Toggle Pause
    await page.locator("#shloka-recite-btn").click();
    await page.waitForFunction(
      () => {
        const btn = document.querySelector("#shloka-recite-btn");
        return btn && /Resume|Listen/i.test(btn.textContent || "");
      },
      { timeout: 5000 }
    );
    // Stop cleanly
    const stopReciteBtn = page.locator("button[aria-label='Stop recitation']");
    if (await stopReciteBtn.isVisible()) {
      await stopReciteBtn.click();
    }

    await page.locator("#shloka-tab-meaning").click();

    // Check 5-min pause timer + extend
    await page.locator("#shloka-pause-btn").click();
    await page.waitForSelector("#shloka-pause-strip");
    await page.locator("#shloka-pause-extend-btn").click();
    await page.locator("#shloka-pause-strip button[aria-label='Reset timer']").click();

    // Check Between-Meetings Mode Modal
    console.log("2. Testing Between-Meetings 5-min guided audio modal...");
    await page.locator("#shloka-between-meetings-btn").click();
    const bmDialog = page.locator("[role='dialog'][aria-labelledby='between-meetings-title']");
    await bmDialog.waitFor({ state: "visible", timeout: 5000 });
    await bmDialog.getByRole("button", { name: "5m" }).click();
    await bmDialog.getByRole("button", { name: /Next Step/i }).click();
    await bmDialog.locator("button[aria-label='Exit guided pause']").click();
    await bmDialog.waitFor({ state: "detached" });

    // Check Share Modal + Suprabhat Card (सुप्रभात) + Senior Family Link
    console.log("3. Testing Share Modal (Suprabhat Card + Senior Link)...");
    await page.locator("#shloka-share-btn").click();
    const shareDialog = page.locator("[role='dialog'][aria-labelledby='share-dialog-title']");
    await shareDialog.waitFor({ state: "visible", timeout: 5000 });
    await page.locator("#btn-toggle-suprabhat-card").click();
    await page.waitForTimeout(300);
    // Verify PNG card preview generated
    const imgSrc = await shareDialog.locator("img").first().getAttribute("src");
    assert.ok(imgSrc && imgSrc.startsWith("data:image/png"), "Share card canvas PNG generated cleanly");
    await shareDialog.locator("button[aria-label='Close dialog']").click();
    await shareDialog.waitFor({ state: "detached" });

    // Check Smooth Directional Slide & Fade Animation when switching consecutive shlokas
    console.log("1d. Testing smooth slide & fade transitions on Home shloka switcher...");
    await page.locator("button[aria-label='Next day verse']").click();
    await page.waitForSelector("#hero-shloka-card [data-slide-direction='next'].pc-slide-next", { timeout: 5000 });
    await page.waitForTimeout(180);
    await page.locator("button[aria-label='Previous day verse']").click();
    await page.waitForSelector("#hero-shloka-card [data-slide-direction='prev'].pc-slide-prev", { timeout: 5000 });
    await page.waitForTimeout(180);

    // Check Brahma Muhurta Alarm & Push Notification Scheduler modal from Home
    console.log("1e. Testing Brahma Muhurta Alarm Scheduler (enable, preset, test alarm, snooze, dismiss)...");
    const bmOpenBtn = page.locator("#home-open-bm-alarm-btn");
    await bmOpenBtn.scrollIntoViewIfNeeded();
    await bmOpenBtn.click();
    await page.waitForSelector("#brahma-muhurta-timer-card", { timeout: 5000 });
    await page.locator("#bm-alarm-master-toggle").click();
    await page.locator("#bm-preset-0424").click();
    await page.locator("#bm-test-alarm-btn").click();
    await page.waitForSelector("#brahma-muhurta-alarm-card", { timeout: 5000 });
    await page.locator("#bm-alarm-snooze-btn").click();
    await page.waitForSelector("#brahma-muhurta-alarm-card", { state: "detached", timeout: 5000 });
    // Trigger again and dismiss
    await page.locator("#bm-test-alarm-btn").click();
    await page.waitForSelector("#brahma-muhurta-alarm-card", { timeout: 5000 });
    await page.locator("#bm-alarm-dismiss-btn").click();
    await page.waitForSelector("#brahma-muhurta-alarm-card", { state: "detached", timeout: 5000 });
    await page.locator("button[aria-label='Close Brahma Muhurta alarm scheduler']").click();
    await page.waitForSelector("#brahma-muhurta-timer-card", { state: "detached", timeout: 5000 });

    // Check Hero Search Drawer
    await page.locator("#hero-search-toggle-btn").click();
    await page.waitForSelector("#hero-search-drawer");
    await page.fill("#hero-search-drawer input", "karma");
    await page.waitForTimeout(200);
    await page.keyboard.press("Escape");
    await page.waitForSelector("#hero-search-drawer", { state: "detached" });

    // 2. NAVIGATION TABS: JAP, EXPLORE, SERVICES (POOJAS), COMMUNITY, MY JOURNEY
    console.log("4. Testing Naam Jap, Explore, Services, Satsang, and Guided Journeys...");
    await page.locator("#tab-jap").click();
    await page.waitForSelector("[data-testid='jap-tap-button']", { timeout: 10000 });
    const countBefore = await page.locator("[data-testid='jap-count-display']").textContent();
    await page.locator("[data-testid='jap-tap-button']").click();
    await page.waitForTimeout(150);
    const countAfter = await page.locator("[data-testid='jap-count-display']").textContent();
    assert.notEqual(countBefore, countAfter, "Jap counter increments on tap");

    await page.locator("#tab-explore").click();
    await page.waitForSelector("#explore-scripture-results", { timeout: 10000 });
    // Test Explore deck Prev/Next directional animation
    await page.locator("button[aria-label='Next scripture card']").click();
    await page.waitForTimeout(200);
    await page.locator("button[aria-label='Previous scripture card']").click();
    await page.waitForTimeout(200);
    await page.locator("#explore-bookmarked-filter-toggle").click();
    await page.locator("#explore-bookmarked-filter-toggle").click();

    // Verify VerseCard tactile hover class, quick copy, bookmark toggle, and VerseModal header actions
    console.log("4a. Testing Explore VerseCard hover/copy/bookmark & VerseModal header actions...");
    const firstCard = page.locator("#explore-scripture-results .pc-card.pc-card-hover").first();
    await firstCard.waitFor({ state: "visible", timeout: 8000 });
    await firstCard.hover();
    await page.waitForTimeout(220);

    const cardCopyBtn = firstCard.locator("[id^='btn-copy-verse-']");
    await cardCopyBtn.click();
    await page.waitForTimeout(150);
    assert.equal(await cardCopyBtn.getAttribute("aria-pressed"), "true", "VerseCard copy button flips aria-pressed to true");

    const cardBookmarkBtn = firstCard.locator("[id^='btn-bookmark-verse-']");
    const cardInitialBm = (await cardBookmarkBtn.getAttribute("aria-pressed")) === "true";
    await cardBookmarkBtn.click();
    assert.equal(
      await cardBookmarkBtn.getAttribute("aria-pressed"),
      cardInitialBm ? "false" : "true",
      "VerseCard bookmark button toggles aria-pressed"
    );
    await cardBookmarkBtn.click();

    // Open VerseModal from card click and check modal header quick copy + bookmark toggle
    await firstCard.click();
    await page.waitForSelector("#verse-detail-modal", { timeout: 6000 });
    const modalCopyBtn = page.locator("#verse-modal-copy-btn");
    await modalCopyBtn.waitFor({ state: "visible" });
    await modalCopyBtn.click();
    await page.waitForTimeout(150);
    assert.equal(await modalCopyBtn.getAttribute("aria-pressed"), "true", "VerseModal copy button flips aria-pressed to true");

    const modalBookmarkBtn = page.locator("#verse-modal-bookmark-btn");
    const modalInitialBm = (await modalBookmarkBtn.getAttribute("aria-pressed")) === "true";
    await modalBookmarkBtn.click();
    assert.equal(
      await modalBookmarkBtn.getAttribute("aria-pressed"),
      modalInitialBm ? "false" : "true",
      "VerseModal bookmark button toggles active state"
    );
    await modalBookmarkBtn.click();
    await page.locator("#verse-detail-modal button[aria-label='Close verse details']").click();
    await page.waitForSelector("#verse-detail-modal", { state: "detached", timeout: 5000 });

    await page.locator("#tab-services").click();
    await page.waitForTimeout(600);
    const servicesText = await page.locator("main").innerText();
    assert.ok(
      servicesText.includes("Purohit") || servicesText.includes("Pandit") || servicesText.includes("Ritual"),
      "Vedic Purohit directory renders"
    );

    await page.locator("#tab-community").click();
    await page.waitForSelector("#satsang-live-banner", { timeout: 10000 });

    // Open My Journey via URL ?tab=my-journey&open=journeys
    await page.goto(`${BASE_URL}/?tab=my-journey&open=journeys`, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await page.waitForSelector("#journey-tab-tracks", { timeout: 10000 });
    const journeyText = await page.locator("main").innerText();
    assert.ok(
      journeyText.includes("21-Day") && journeyText.includes("Yatra Passport"),
      "Guided Micro-Journeys & Yatra Passport render via deep link"
    );

    // Stamp Day 1 in 21-Day Gita Clarity
    const stampBtn = page.locator("#btn-stamp-journey-day");
    if (await stampBtn.isVisible()) {
      await stampBtn.click();
      await page.waitForTimeout(250);
    }

    await context.close();

    // ═══════════════════════════════════════════════════════════════════
    // 2. MOBILE VIEWPORT (375×812) + SENIOR DEEP LINK (?large=1&lang=hi&listen=1)
    // ═══════════════════════════════════════════════════════════════════
    console.log("5. Testing Mobile 375x812 + Senior Family Share deep link...");
    const mobileCtx = await browser.newContext({
      viewport: { width: 375, height: 812 },
    });
    const mPage = await mobileCtx.newPage();

    mPage.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        if (!text.includes("WebSocket") && !text.includes("HMR")) {
          consoleErrors.push(`[mobile] ${text}`);
        }
      }
    });
    mPage.on("pageerror", (err) => {
      pageErrors.push(`[mobile] ${err.message}`);
    });
    mPage.on("response", (res) => {
      if (res.status() >= 500) {
        server500s.push(`[${res.status()}] ${res.url()}`);
      }
    });

    await mPage.goto(`${BASE_URL}/verse/gita-2-47?large=1&lang=hi&listen=1`, {
      waitUntil: "networkidle",
      timeout: 30000,
    });
    await mPage.waitForSelector("#senior-family-arrival-banner", { timeout: 10000 });
    assert.equal(
      await mPage.evaluate(() => document.documentElement.getAttribute("data-text-scale")),
      "xlarge",
      "Senior deep link auto-sets xlarge scale"
    );

    const mobileOverflow = await mPage.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    assert.equal(mobileOverflow, false, "Mobile 375px has zero horizontal overflow");

    // Check MobileBottomNav height <= 15% of 812px, fixed at bottom, after footer, and matching header Toran theme (not blue)
    const navCheck = await mPage.evaluate(() => {
      const nav = document.querySelector("#mobile-bottom-navigation");
      const footer = document.querySelector("#main-app-footer");
      if (!nav || !footer) return null;
      const rect = nav.getBoundingClientRect();
      const cs = getComputedStyle(nav);
      const overlay = nav.querySelector(".pc-toran-bottom-nav-overlay");
      const overlayBg = overlay ? getComputedStyle(overlay).backgroundColor : "";
      const footerPrecedesNav = Boolean(footer.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING);
      return {
        height: rect.height,
        bottom: rect.bottom,
        viewportHeight: window.innerHeight,
        position: cs.position,
        hasOverlay: Boolean(overlay),
        hasPillDock: Boolean(nav.querySelector(".pc-toran-nav-pills")),
        hasIndigoClass: nav.classList.contains("pc-nav-indigo"),
        overlayBg,
        footerPrecedesNav,
      };
    });
    assert.ok(navCheck, "MobileBottomNav and footer both exist on mobile");
    assert.equal(navCheck.position, "fixed", `MobileBottomNav must be position:fixed (got ${navCheck.position})`);
    assert.ok(Math.abs(navCheck.bottom - navCheck.viewportHeight) <= 2, `MobileBottomNav bottom (${navCheck.bottom}) must be pinned to viewport bottom (${navCheck.viewportHeight})`);
    assert.equal(navCheck.footerPrecedesNav, true, "Footer must appear before MobileBottomNav in DOM order");
    assert.equal(navCheck.hasOverlay, true, "MobileBottomNav renders header-matching frosted Toran overlay");
    assert.equal(navCheck.hasPillDock, true, "MobileBottomNav renders header-matching pill dock");
    assert.equal(navCheck.hasIndigoClass, false, "MobileBottomNav must not use blue .pc-nav-indigo class");
    assert.ok(navCheck.height > 0 && navCheck.height <= 125, `MobileBottomNav height ${navCheck.height}px is compact (<= 15% viewport)`);

    // Tap word on mobile -> Mobile Soft-Touch Bottom Sheet opens cleanly -> trigger Word Audio
    const mobileWord = mPage.locator("#hero-shloka-card .pc-sanskrit-word").first();
    await mobileWord.click();
    await mPage.waitForSelector("div[aria-label='Sanskrit Word Meaning']", { timeout: 5000 });
    const mobileWordTtsPromise = mPage.waitForResponse(
      (res) => res.url().includes("/api/tts/synthesize") && res.request().method() === "POST",
      { timeout: 20000 }
    );
    await mPage.locator("button[aria-label='Listen to pronunciation of this word']").click();
    const mobileWordTtsRes = await mobileWordTtsPromise;
    assert.equal(mobileWordTtsRes.status(), 200, "Mobile Word Audio TTS returns HTTP 200");
    await mPage.locator("button[aria-label='Close word sheet']").click();

    await mobileCtx.close();

    assert.deepEqual(pageErrors, [], `No uncaught page errors: ${pageErrors.join("; ")}`);
    assert.deepEqual(server500s, [], `No HTTP 5xx server errors: ${server500s.join("; ")}`);
    assert.deepEqual(consoleErrors, [], `No console errors: ${consoleErrors.join("; ")}`);

    console.log("✅ LIVE BROWSER E2E VERIFICATION PASSED (Desktop 1280x800 + Mobile 375x812 + Senior Deep Link)!");
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error("❌ LIVE E2E FAILED:", err);
  process.exit(1);
});
