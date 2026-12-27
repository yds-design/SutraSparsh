# Changelog

All notable changes to **SutraSparsh (सूत्रस्पर्श)** are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and Semantic Versioning.

## [1.0.12] - 2026-12-27
### Fixed
- **Responsive Header Overflow & Clipped Login Button (`sutrasparsh.in` / `sutrasparsh.com`)**: Refactored `src/components/Header.tsx` so Sacred Mood (`#btn-header-mood`) and Tanpura (`#btn-drone-soundscape`) collapse to accessible icon-only buttons below `1024px` (`hidden lg:inline`), center `<nav>` preserves Devanagari alphabet glyphs (`अ`, `ग`, `ॐ`, `ख`, `स`, `प` with `lang="sa"`) on tablet while hiding English labels below `1024px`, Sign In (`#btn-header-signin`) and Profile (`#btn-open-sadhaka-profile`) stay 100% visible across `320px–1024px+`, and `overflow-x-clip max-w-full` prevents horizontal overflow.
- **Responsive Admin Header (`admin.sutrasparsh.in` / `admin.sutrasparsh.com`)**: Refactored `src/admin/components/AdminHeader.tsx` and `src/styles/admin.css` with compact `< 1024px` icon-only actions, accessible `aria-label`/`title` attributes, host-aware `sutrasparsh.in`/`sutrasparsh.com` switch label, and no clipping on the RBAC dropdown.

### Changed
- **SEO, GEO & Multi-Domain Hardening**: Added client-side `noindex, nofollow, noarchive, nosnippet` `<DynamicMetadata>` on `SutraSparshAdminApp`, host-aware `og:locale` (`en_IN` on `.in`) and `noindex` `hreflang` guard in `DynamicMetadata.tsx`, host-aware `/robots.txt` (`Disallow: /` on `admin.*`, `.in` `Host:`/`Sitemap:` on `sutrasparsh.in`) in `server.ts`, `en_IN` alternate & Schema.org `Organization.contactPoint` in `index.html`, bidirectional `.in` alternates across core discovery/legal pages in `public/sitemap.xml`, and updated `public/llms.txt`.

### Added
- `docs/RESPONSIVE_HEADER_AND_GEO_BRD.md`: Breakpoint matrix, width budgets, and SEO/GEO verification summary.
- `src/testing/responsive-header-geo.test.ts`: Automated verification suite.

## [1.0.11] - 2026-12-27
### Fixed
- **Hidden/Clipped Hover Tooltips Across Application**: Fixed stacking-context trapping where `.pc-mobile-tip::after` tooltips (such as **Look closer**) rendered behind the saffron **Listen** button (`z-10`) and **Timer** button. Widened `.pc-mobile-tip` to `@media (max-width: 1023px)` (matching `hidden lg:inline`), elevated `:hover`/`:focus-visible` hosts to `z-index: 60 !important` with `::after` at `z-index: 70`, switched the shloka card inner wrapper to `overflow-x-clip`, added `hover:z-40 focus-within:z-40` on both bottom action rows, lowered Listen's resting z-index to `z-[1]`, added `hover:z-50` on `VerseCardToolbar`, and fixed `TtsAvailabilityIndicator` latency bar tooltips (`hover:z-50`, `z-50`).

### Changed
- **2D Paper-Cut Daily Shloka Fade-In & Scale Transitions**: Enhanced `pcShlokaFadeIn` (`520ms`, `scale(0.955) → 1`, `translate3d(0, 10px, 0) → 0`), `pcSlideNextIn`, and `pcSlidePrevIn` (`480ms`, subtle `scale(0.965)` + `±0.55deg` tilt settle) in `src/styles/paper-cut.css`, keeping `prefers-reduced-motion` fallback (`pcReducedFadeIn`).

### Added
- `docs/TOOLTIP_STACKING_AND_SHLOKA_TRANSITIONS.md`: Root-cause audit, cross-app fixes, and paper-cut transition specification.
- `src/testing/tooltip-and-shloka-animation.test.ts`: Automated verification suite.

## [1.0.10] - 2026-12-27
### Changed
- **Mobile Footer Optimization (`FR-F01`–`FR-F04`)**: Compacted `#main-app-footer` in `src/App.tsx` for mobile viewports (`<= 240px` above dynamic safe-area inset) with a `32px` brand lockup row, 2-column Google Play / Account CTA grid, 2-column *Discover & Rituals* CSS Grid (`contents md:block` preserving 3 desktop `<nav>` columns), consolidated 2-row dot-separated legal & contact block (`your.daily.shloka@gmail.com`), `16px` mobile toran crown, and `pb-[calc(74px+env(safe-area-inset-bottom,16px))]`.
- **Single Source of Truth Verse Card Toolbar (`FR-V01`–`FR-V04`)**: Extracted `src/components/VerseCardToolbar.tsx` and wired it into `PaperCutHomeView.tsx`. Eliminated duplicate mobile header `Copy`/`Bookmark` buttons and duplicate bottom-row `Heart/Save` button; added `line-clamp-2 sm:line-clamp-1` adaptive eyebrow wrapping, `overflow-hidden` / `flex-wrap` anti-clipping safeguards, and `font-mono tabular-nums` day stepper.
- **Anti-Clipping & WCAG 2.1 AA Hardening**: Added `w-full max-w-full overflow-hidden` and `min-w-0` wrapping to `VerseCard.tsx`, tightened `MobileBottomNav.tsx` padding, darkened `--pc-soft` to `#4a3f37` (`9.81:1` on card), and added `.pc-touch-target` / `.pc-touch-target-y` `>= 44×44px` hit-area expansion utilities in `src/styles/paper-cut.css`.
- **SEO, GEO & Domain Protection**: Added `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet` middleware in `server.ts` for `admin.sutrasparsh.*` & `/admin*`, host-aware canonical URLs + bidirectional `hreflang` in `src/components/DynamicMetadata.tsx`, `Disallow: /admin/` in `public/robots.txt`, regional `en-IN`/`hi-IN`/`sa-IN` alternates in `public/sitemap.xml`, and mobile architecture notes in `public/llms.txt`.

### Added
- `src/components/VerseCardToolbar.tsx`: Reusable anti-clipping action toolbar.
- `docs/MOBILE_UI_FOOTER_OPTIMIZATION_BRD_FRD.md`: Complete 360° BRD, FRD, responsive Tailwind breakdown, and QA verification plan.
- `src/testing/mobile-footer-toolbar.test.ts`: Automated verification suite covering FR-F01..FR-V04 and domain SEO rules.

## [1.0.9] - 2026-12-26
### Added
- **Sandhya Aarti Evening Sanctuary (`/sandhya-aarti`, `/sandhya-aarti/:slug`)**: Free-for-all evening devotional sanctuary replacing the stubbed home Tanpura-only card (`docs/SANDHYA_AARTI.md`).
  - 4 published Aartis in `public/sandhya-aarti-catalog.json` (`om-jai-jagdish-hare`, `ganga-aarti`, `shiv-aarti`, `shanti-path-sandhya`) with synchronized Devanagari lyrics, IAST transliteration, and EN/HI meanings.
  - Resilient audio player with play/pause, seek, loop, repeat (`1x`/`3x`/`11x`), speed (`0.75x`/`0.85x`/`1x`/`1.25x`), Tanpura drone, Temple Bell, CDN→Guided Sacred Chanting fallback + retry, and `MediaSession` lock-screen controls.
  - Font size controls (`A`/`A+`/`A++`), audio-only mode, distraction-free focus mode, smart dusk reminders (`5:45`/`6:00`/`6:30`/`7:00 PM` + custom time + weekday mask), IndexedDB catalog mirror (`PWA_STORES.KV_STATE`), Cache Storage audio downloads (`sutrasparsh-audio-v1`), and local privacy-preserving playback KPIs.
  - Admin CMS (`src/admin/views/SandhyaAartiAdminView.tsx`) under `admin.sutrasparsh.in` with role-gated editing, HTTPS audio probe, JSON import/export, and KPI summary.
  - Automated test suite: `npm run test:aarti` (**60/60 assertions**).
- **Panchang-Driven Festival Overlay & Calendar (`/festivals`)**: Verified-only ambient overlays and 2027 New Delhi (IST) Purnimanta/Amanta calendar (`docs/FESTIVAL_OVERLAY.md`).
  - Static versioned JSON CMS (`public/festival-config.json`, `public/festivals-2027.json`) with Admin manager (`src/admin/views/FestivalsView.tsx`), live preview, and JSON import/export.
  - Automated test suite: `npm run test:festival` (**55/55 assertions**).
- **Domain, SEO & GEO Architecture (`docs/SEO_GEO_DOMAINS.md`)**:
  - Centralized domain routing in `src/config/domains.ts` supporting `sutrasparsh.in`, `sutrasparsh.com`, `admin.sutrasparsh.in`, and `admin.sutrasparsh.com`.
  - Added `public/llms.txt`, regional `geo.*` meta tags, `hreflang` alternates (`en-IN`, `hi-IN`, `sa-IN`), updated `robots.txt`, `sitemap.xml`, `index.html` JSON-LD `featureList` / `BreadcrumbList` / `<noscript>` nav, and synchronized `no-cache` JSON headers across `server.ts`, `firebase.json`, `vercel.json`, `public/_headers`, and `vite.config.ts`.
  - Workbox runtime caches `sutrasparsh-festivals-v1` and `sutrasparsh-aarti-v1` (`NetworkFirst`).
- **Mandatory Repository Documentation**: Added `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, and `docs/deployment/13_Release_Notes_v1.0.9.md`.

### Fixed
- **Preview Host Allowlist (`403 Forbidden`)**: Added `allowedHosts: true` in `vite.config.ts` and `server.ts` so proxied preview hostnames load reliably.
- **Sandhya Aarti Runtime Wiring**: Fixed `idbPut` import alias, `onOpenSandhyaAarti` prop destructuring in `PaperCutHomeView`, missing `e` parameter in `onEnded` handler, and `MONETIZATION_ADMIN` role entry in `admin-auth.service.ts`.
- **Missing Festival Year Handling**: `server.ts` now returns HTTP `404` JSON instead of SPA `index.html` for missing `/festivals-YYYY.json` requests.

## [1.0.8] - 2026-12-21
### Added
- **PWA Master Spec Compliance**: Aligned manifests (`site.webmanifest`, `manifest.webmanifest`, `manifest.json`), `192×192`, `512×512`, and maskable icons, production Workbox `dist/sw.js` (`registerType: 'prompt'`), Range-206 audio handler (`public/sw-pwa-media.js`), IndexedDB (`sutrasparsh-pwa-db`), offline sync queue, Media Session API, and Paper-Cut PWA UI components (`docs/deployment/12_Release_Notes_v1.0.8.md`).
- **Smooth Shloka Fade-In**: Added compositor-only `.pc-shloka-fade-in` transition respecting `prefers-reduced-motion`.
- **Preview Stability**: Set `devOptions.enabled: false`, added self-unregistering `/dev-sw.js` stub in dev mode, and guarded `controllerchange` reloads in `useSWUpdate.ts`.

## [1.0.7] - 2026-12-10
### Added
- Paper-Cut UI/UX polish, festive toran spring-physics garlands, compact footer, Brahma Muhurta alarm banner/timer, verse quick-actions, collapsible Pandit Ji cards, WhatsApp/Call quick-action rail, single header Share button with DPDP phone redaction, PII-free telemetry, `lazyWithRetry`, and 5 GitHub Actions workflows (`docs/deployment/11_Release_Notes_v1.0.7.md`).

## [1.0.6] - 2026-11-12
### Added
- 19-point web production compliance (`npm run test:compliance`), zero client secrets behind `/api/tts/synthesize`, `/privacy-policy`, `/terms`, Cookie Consent banner gating GA4, `1200×630` `og-image.png`, and `noindex` 404 route.

## [1.0.0] - 2026-08-30
### Added
- Initial production-certified release of SutraSparsh with canonical scripture reader, Paninian word explorer, 432Hz audio engine, multi-script search, sadhana journey tracker, community satsang, Purohit directory, and separated Admin Console (`docs/deployment/08_Release_Notes_v1.0.0.md`).
