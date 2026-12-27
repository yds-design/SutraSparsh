# Changelog

All notable changes to **SutraSparsh (सूत्रस्पर्श)** are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and Semantic Versioning.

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
