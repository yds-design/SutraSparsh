# SUTRASPARSH RELEASE NOTES — v1.0.7

**Version:** `v1.0.7` (Documentation & Workflow Release on top of `package.json` `1.0.6`)  
**Release Date:** `2026-12-19`  
**Release Tag:** `v1.0.7-papercut-pooja-resilience`  
**Release Status:** `VERIFIED_READY` ✅  
**Target Platform:** Web / PWA / Express 5 Full-Stack Container

---

## 1. Executive Summary

SutraSparsh `v1.0.7` unifies the **Paper-Cut UI/UX** design language across the sanctuary, introduces interactive **Festive Toran spring-physics swaying garlands** with a compact footer, adds the **Brahma Muhurta alarm banner & transition polish**, expands **verse quick-actions**, transforms the **Pooja / Pandit Ji directory** with collapsible-by-default cards, compact filters, a collapsed **WhatsApp & Call** quick-action rail, a single persistent **Share** button with **DPDP phone redaction**, `?pandit=` deep-link auto-expansion, PII-free telemetry, and **dynamic-import recovery (`lazyWithRetry`)** across all lazy routes and modals.

---

## 2. Major Features Delivered

### 2.1 Paper-Cut UI/UX, Festive Toran Spring Physics & Compact Footer
- Gentle wind keyframe sway animations on both header and footer festive toran garlands with interactive spring-physics hover reactions.
- Compact footer layout reducing vertical height while preserving essential navigation links and auspicious garland decorations.
- Consistent Paper-Cut tokens across user-facing cards, popovers, modals, and filters (`paper-cut-ui-ux.test.ts` passed).

### 2.2 Brahma Muhurta Alarm & Verse Quick-Actions
- Wired `BrahmaMuhurtaAlarmBanner` and `BrahmaMuhurtaTimer` across `App.tsx` and `MoreView.tsx` (`brahma-muhurta-and-transitions.test.ts` — 13/13 passed).
- Added verse quick-actions (copy/share/hover scale/bookmark header) verified by `verse-quick-actions.test.ts`.
- Added Devotee Feedback & Rating module (`devotee-feedback-module.test.ts` passed).

### 2.3 Collapsible Pandit Ji Cards & Compact Pooja Filter Bar
- `PanditProfileCard.tsx` now defaults to **collapsed** (`defaultExpanded = false`) using a smooth CSS grid-row accordion (`.vc-card-collapse-body`), `aria-expanded`/`aria-controls`, compact collapsed avatar (`52×58`), and `items-start` grid layout so neighboring cards never stretch.
- Added global **Expand all / Collapse all** toggle (`#btn-toggle-all-pandits`).
- Streamlined Pooja filter bar (`121px` desktop / `194px` mobile) with collapsible advanced filters drawer (`#btn-toggle-purohit-filters`, `#purohit-advanced-filters-panel`) and dark-mode-safe `var(--pc-card)` chips.

### 2.4 Collapsed Quick-Action Rail, Single Share Button & Privacy Blueprint
- **Types (`src/types/pandit.ts`)**: Added `PanditContactPreferences`, `contactPrefs?`, and `shortCode?`.
- **Deep-Link & Safety (`src/utils/whatsapp-deep-link.ts`)**: Preserved international E.164 codes, added `getPanditShortCode`, `isValidWhatsAppPhone`, `isQuietHoursIST`, and optional `Ref: SS-…` attribution codes (backward-compatible with `buildWhatsAppRitualMessage(name, ritual)`).
- **Unified Sharing (`src/utils/panditShare.ts`)**: Single-source-of-truth `buildPanditSharePayload` (DPDP-redacting raw phone numbers unless `contactPrefs.includePhoneInShare === true`) and `sharePanditProfile` (Web Share API → Clipboard → iFrame-safe textarea fallback).
- **PII-Free Telemetry (`src/utils/panditTelemetry.ts`)**: Bounded event ring-buffer (`ss_pandit_events_v1`), `CustomEvent("ss:pandit-telemetry")`, 3-second tap cooldown, and 24-hour post-contact check-in tracker (`ss_pandit_checkin_v1`).
- **Card UI (`PanditProfileCard.tsx`)**: Collapsed quick-action rail with `WhatsApp` consultation + `Call` (`tel:+` E.164, quiet-hours IST confirmation strip, 44px+ tap targets, `aria-disabled` for missing phones), semantic `<a>` anchors (no `window.open`), zero-deposit safety note, and Report trigger.
- **Duplicate Share Removed**: Removed bottom Share buttons (`pandit-quick-share-` and `pandit-share-footer-`), retaining strictly **1** persistent header Share button (`#pandit-share-header-${id}`) visible on all viewports in both collapsed and expanded states.
- **Deep-Linking & JSON-LD Redaction (`PanditServicesView.tsx`)**: Added `?pandit=` auto-expand + scroll + `pandit_card_shared_landing` tracking, optional 24h check-in banner, and Schema.org JSON-LD `telephone` redaction unless `contactPrefs.allowPublicListing === true`.

### 2.5 Dynamic-Import Resilience (`lazyWithRetry`)
- Added `src/utils/lazyWithRetry.ts` (`isDynamicImportError`, `tryOnceChunkReload` with 10s `sessionStorage` guard, `lazyWithRetry` with 350ms retry).
- Wrapped all 12 lazy-loaded routes and modals in `src/App.tsx` (including `PanditServicesView`).
- Updated `src/components/ErrorBoundary.tsx` to perform guarded single-shot auto-recovery on dynamic-import failures.
- Updated `src/testing/web-compliance-19pt.test.ts` assertion `#13` to accept `lazyWithRetry` delegating to `React.lazy`.

---

## 3. Separate CI/CD Workflows Added (`.github/workflows/`)

- `.github/workflows/ci-quality.yml` — Core lint, build, and deterministic unit/UI/SEO/compliance suites.
- `.github/workflows/pooja-services-qa.yml` — Path-filtered Pooja & Pandit Ji regression suite (`92/92`).
- `.github/workflows/security-and-compliance.yml` — 19-point compliance audit, client-secret leak scan, and `npm audit`.
- `.github/workflows/docs-and-workflows-lint.yml` — YAML syntax validation and relative Markdown link/doc checks.
- `.github/workflows/release-and-labels.yml` — Tag/manual release build, artifact upload, GitHub Release creation, and label sync.

---

## 4. Verification Summary

- `src/testing/pandit-services.test.ts`: **92/92 passed**
- `src/testing/web-compliance-19pt.test.ts`: **39/39 passed** (after `#13` `lazyWithRetry` check update)
- `src/testing/brahma-muhurta-and-transitions.test.ts`: **13/13 passed**
- `src/testing/seo-compliance.test.ts`: **51/51 passed**
- `src/testing/chip-glow.test.ts`: **35/35 passed**
- `src/testing/product-differentiators.test.ts`: **59/59 passed**
- `src/testing/daily-goal-celebration.test.ts`: **38/38 passed**
- `src/testing/soundscape-selector.test.ts`: **53/53 passed**
- `src/testing/theme-observer.test.ts`: **68/68 passed**
- `src/testing/theme-restriction-and-community.test.ts`: **66/66 passed**
- `src/testing/community-board.test.ts`: **49/49 passed**
- `src/testing/journey-relocation.test.ts`: **23/23 passed**
- `src/testing/admin-firebase-auth.test.ts`: **16/16 passed**
- `src/testing/bhashini-service.test.ts`: **27/27 passed**
- `paper-cut-ui-ux.test.ts`, `verse-quick-actions.test.ts`, `devotee-feedback-module.test.ts`, `naam-jap-and-enhancements.test.ts`, `split-null-safety.test.ts`, `shloka-state-synchrony.test.ts`, `toolbar-look-closer-visibility.test.ts`: **All passed**
- Live desktop & mobile check (`/` → `#tab-services`): 6 Pandit Ji cards, strictly 1 Share button per card, 0 console errors.
