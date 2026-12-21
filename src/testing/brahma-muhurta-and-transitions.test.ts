/**
 * Comprehensive verification test suite for:
 * 1. Brahma Muhurta local alarm scheduler pure math & state guards
 * 2. Service Worker push & notification handler wiring (`public/sw-notifications.js` + `vite.config.ts`)
 * 3. Express `/api/notifications/*` subscription & test-push routes
 * 4. Smooth directional slide & fade animations for consecutive shlokas, chapters, and Explore deck
 * 5. Consistent Paper-Cut UI/UX across updated user-facing components
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { createApiApp } from "../api/app";
import {
  parseAlarmTime,
  formatTime12h,
  getLocalDateKey,
  computeBrahmaMuhurtaFromSunrise,
  computeNextAlarmDate,
  formatCountdown,
  shouldFireNow,
  DEFAULT_BRAHMA_MUHURTA_ALARM_CONFIG,
} from "../services/brahma-muhurta-alarm.service";

let passed = 0;
let failed = 0;

function check(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  PASS: ${name}`);
  } catch (err) {
    failed++;
    console.error(`  FAIL: ${name}`);
    console.error(`    ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function checkAsync(name: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
    passed++;
    console.log(`  PASS: ${name}`);
  } catch (err) {
    failed++;
    console.error(`  FAIL: ${name}`);
    console.error(`    ${err instanceof Error ? err.message : String(err)}`);
  }
}

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), "utf8");
}

async function main() {
  console.log("\n=== Brahma Muhurta Alarm, Transitions & Paper-Cut Consistency Tests ===\n");

  // 1. Pure alarm math
  check("parseAlarmTime parses valid HH:MM and falls back safely on invalid input", () => {
    assert.deepEqual(parseAlarmTime("04:30"), { hour: 4, minute: 30 });
    assert.deepEqual(parseAlarmTime("0:05"), { hour: 0, minute: 5 });
    assert.deepEqual(parseAlarmTime("23:59"), { hour: 23, minute: 59 });
    assert.deepEqual(parseAlarmTime("25:00"), { hour: 4, minute: 30 });
    assert.deepEqual(parseAlarmTime("bad"), { hour: 4, minute: 30 });
  });

  check("formatTime12h formats midnight, dawn, noon, and evening cleanly", () => {
    assert.equal(formatTime12h("00:00"), "12:00 AM");
    assert.equal(formatTime12h("04:30"), "4:30 AM");
    assert.equal(formatTime12h("12:00"), "12:00 PM");
    assert.equal(formatTime12h("18:45"), "6:45 PM");
  });

  check("computeBrahmaMuhurtaFromSunrise computes 96-to-48 min pre-sunrise window", () => {
    const window6am = computeBrahmaMuhurtaFromSunrise("06:00");
    assert.equal(window6am.startTime, "04:24");
    assert.equal(window6am.endTime, "05:12");
    assert.equal(window6am.recommendedTime, "04:24");

    const windowEarly = computeBrahmaMuhurtaFromSunrise("05:30");
    assert.equal(windowEarly.startTime, "03:54");
    assert.equal(windowEarly.endTime, "04:42");
  });

  check("computeNextAlarmDate returns null when disabled and respects weekday mask", () => {
    const now = new Date(2026, 11, 18, 10, 0, 0, 0); // Friday Dec 18, 2026
    assert.equal(
      computeNextAlarmDate({ ...DEFAULT_BRAHMA_MUHURTA_ALARM_CONFIG, enabled: false }, now),
      null
    );

    // Next enabled day is Sunday (0)
    const nextSun = computeNextAlarmDate(
      {
        enabled: true,
        time: "04:30",
        days: [0],
        lastTriggeredDateKey: null,
        snoozeUntilIso: null,
      },
      now
    );
    assert.ok(nextSun !== null);
    assert.equal(nextSun!.getDay(), 0);
    assert.equal(nextSun!.getDate(), 20);
    assert.equal(nextSun!.getHours(), 4);
    assert.equal(nextSun!.getMinutes(), 30);
  });

  check("computeNextAlarmDate skips today if already triggered and honors snooze first", () => {
    const beforeAlarm = new Date(2026, 11, 18, 4, 0, 0, 0);
    const todayKey = getLocalDateKey(beforeAlarm);
    const skipped = computeNextAlarmDate(
      {
        enabled: true,
        time: "04:30",
        days: [0, 1, 2, 3, 4, 5, 6],
        lastTriggeredDateKey: todayKey,
        snoozeUntilIso: null,
      },
      beforeAlarm
    );
    assert.ok(skipped !== null);
    assert.equal(skipped!.getDate(), 19);

    const snoozeTarget = new Date(2026, 11, 18, 4, 40, 0, 0);
    const snoozed = computeNextAlarmDate(
      {
        enabled: false,
        time: "04:30",
        days: [5],
        lastTriggeredDateKey: todayKey,
        snoozeUntilIso: snoozeTarget.toISOString(),
      },
      beforeAlarm
    );
    assert.ok(snoozed !== null);
    assert.equal(snoozed!.toISOString(), snoozeTarget.toISOString());
  });

  check("shouldFireNow enforces grace window and prevents duplicate daily triggers", () => {
    const exact = new Date(2026, 11, 18, 4, 30, 5, 0);
    assert.equal(
      shouldFireNow(
        { ...DEFAULT_BRAHMA_MUHURTA_ALARM_CONFIG, enabled: true, time: "04:30" },
        exact
      ),
      "scheduled"
    );

    // Already rang today -> must not ring again
    assert.equal(
      shouldFireNow(
        {
          ...DEFAULT_BRAHMA_MUHURTA_ALARM_CONFIG,
          enabled: true,
          time: "04:30",
          lastTriggeredDateKey: getLocalDateKey(exact),
        },
        exact
      ),
      null
    );

    // Past 15-min grace window -> wait until tomorrow
    const tooLate = new Date(2026, 11, 18, 5, 0, 0, 0);
    assert.equal(
      shouldFireNow(
        { ...DEFAULT_BRAHMA_MUHURTA_ALARM_CONFIG, enabled: true, time: "04:30" },
        tooLate
      ),
      null
    );

    // Snooze fires even if scheduled already rang
    const snoozeDue = new Date(2026, 11, 18, 4, 40, 0, 0);
    assert.equal(
      shouldFireNow(
        {
          ...DEFAULT_BRAHMA_MUHURTA_ALARM_CONFIG,
          enabled: true,
          time: "04:30",
          lastTriggeredDateKey: getLocalDateKey(exact),
          snoozeUntilIso: new Date(2026, 11, 18, 4, 39, 30, 0).toISOString(),
        },
        snoozeDue
      ),
      "snooze"
    );
  });

  check("formatCountdown outputs readable HH:MM:SS and day-prefixed strings", () => {
    const now = new Date(2026, 11, 18, 4, 0, 0, 0);
    assert.equal(formatCountdown(null, now), "Off");
    assert.equal(formatCountdown(new Date(now.getTime() + 90_000), now), "00h 01m 30s");
    assert.equal(formatCountdown(new Date(now.getTime() + 26 * 3600_000 + 5 * 60_000), now), "1d 2h 05m");
  });

  // 2. Service Worker & VitePWA integration
  check("public/sw-notifications.js handles push, notificationclick, and alarm messages", () => {
    const sw = readRepoFile("public/sw-notifications.js");
    assert.match(sw, /addEventListener\(["']push["']/);
    assert.match(sw, /addEventListener\(["']notificationclick["']/);
    assert.match(sw, /SHOW_ALARM_NOTIFICATION/);
    assert.match(sw, /OPEN_BRAHMA_MUHURTA/);
    assert.match(sw, /SNOOZE_BRAHMA_MUHURTA/);

    const viteCfg = readRepoFile("vite.config.ts");
    assert.match(viteCfg, /importScripts:\s*\[[^\]]*['"]\/sw-notifications\.js['"][^\]]*\]/);
  });

  // 3. Backend /api/notifications/* routes
  await checkAsync("Backend /api/notifications/* endpoints validate and manage subscriptions", async () => {
    const app = createApiApp();
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
    const address = server.address();
    if (!address || typeof address === "string") {
      server.close();
      throw new Error("Could not bind ephemeral test server");
    }
    const baseUrl = `http://127.0.0.1:${address.port}`;

    try {
      const statusRes = await fetch(`${baseUrl}/api/notifications/status`);
      assert.equal(statusRes.status, 200);
      const statusJson = await statusRes.json();
      assert.ok(statusJson.pushMode === "web-push" || statusJson.pushMode === "local-sw-scheduler");

      const keyRes = await fetch(`${baseUrl}/api/notifications/vapid-public-key`);
      assert.equal(keyRes.status, 200);
      const keyJson = await keyRes.json();
      assert.ok("vapidPublicKey" in keyJson);

      const badSub = await fetch(`${baseUrl}/api/notifications/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: "ftp://invalid-endpoint" }),
      });
      assert.equal(badSub.status, 400);

      const endpoint = "local://browser-alarm-scheduler/test-suite";
      const goodSub = await fetch(`${baseUrl}/api/notifications/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint,
          schedule: {
            enabled: true,
            time: "04:30",
            days: [0, 1, 2, 3, 4, 5, 6],
            snoozeMinutes: 10,
            timezoneOffsetMinutes: 330,
          },
        }),
      });
      assert.equal(goodSub.status, 200);
      const subJson = await goodSub.json();
      assert.equal(subJson.success, true);

      const testPush = await fetch(`${baseUrl}/api/notifications/test-push`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint }),
      });
      assert.equal(testPush.status, 200);

      const unsub = await fetch(`${baseUrl}/api/notifications/unsubscribe`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint }),
      });
      assert.equal(unsub.status, 200);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  // 4. Smooth directional slide & fade CSS + reduced-motion
  check("paper-cut.css defines GPU-composited directional slide-fade transitions & reduced motion", () => {
    const css = readRepoFile("src/styles/paper-cut.css");
    for (const cls of [
      ".pc-slide-next",
      ".pc-slide-prev",
      ".pc-chapter-next",
      ".pc-chapter-prev",
      ".pc-deck-fly-prev",
      "pcReducedFadeIn",
    ]) {
      assert.ok(css.includes(cls), `Missing ${cls} in src/styles/paper-cut.css`);
    }
  });

  // 5. Component wiring checks
  check("Home, VerseModal, TempleApp, and ExploreShowcase wire directional slide-fade transitions", () => {
    const home = readRepoFile("src/components/PaperCutHomeView.tsx");
    assert.ok(home.includes("pc-slide-next"));
    assert.ok(home.includes("pc-slide-prev"));
    assert.ok(home.includes("handleStepOffset"));
    assert.ok(home.includes("home-open-bm-alarm-btn"));

    const modal = readRepoFile("src/components/VerseModal.tsx");
    assert.ok(modal.includes("pc-slide-next"));
    assert.ok(modal.includes("pc-slide-prev"));
    assert.ok(modal.includes("verse-modal-prev-btn"));
    assert.ok(modal.includes("verse-modal-next-btn"));

    const temple = readRepoFile("src/components/SutraSparshTempleApp.tsx");
    assert.ok(temple.includes("pc-chapter-next"));
    assert.ok(temple.includes("pc-chapter-prev"));
    assert.ok(temple.includes("pc-slide-next"));
    assert.ok(temple.includes("pc-slide-prev"));

    const showcase = readRepoFile("src/components/PaperCutExploreShowcase.tsx");
    assert.ok(showcase.includes("pc-deck-fly-prev"));
    assert.ok(showcase.includes("handlePrevCard"));
    assert.ok(showcase.includes("‹ Prev"));
  });

  check("App.tsx & MoreView.tsx wire BrahmaMuhurtaAlarmBanner and BrahmaMuhurtaTimer", () => {
    const app = readRepoFile("src/App.tsx");
    assert.ok(app.includes("brahmaMuhurtaAlarmService.start()"));
    assert.ok(app.includes("<BrahmaMuhurtaAlarmBanner"));
    assert.ok(app.includes("verses={activeVerses}"));
    assert.ok(app.includes("onSelectVerse={handleOpenVerse}"));

    const more = readRepoFile("src/components/MoreView.tsx");
    assert.ok(more.includes("<BrahmaMuhurtaTimer"));
  });

  // 6. Paper-Cut consistency regression guard across refactored components
  check("Updated user-facing components use Paper-Cut tokens without legacy dark stone/border-l-4/pulse clutter", () => {
    const files = [
      "src/components/BrahmaMuhurtaTimer.tsx",
      "src/components/BrahmaMuhurtaAlarmBanner.tsx",
      "src/components/PaywallModal.tsx",
      "src/components/CookieConsentBanner.tsx",
      "src/components/DailyGoalModal.tsx",
      "src/components/SoundscapeSelector.tsx",
      "src/components/VerseModal.tsx",
    ];
    for (const rel of files) {
      const content = readRepoFile(rel);
      assert.ok(!/bg-stone-9/.test(content), `${rel} still contains legacy bg-stone-9*`);
      assert.ok(!/border-l-4/.test(content), `${rel} still contains legacy border-l-4`);
      assert.ok(!/animate-pulse/.test(content), `${rel} still contains decorative animate-pulse`);
    }
  });

  console.log(`\nResults: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
