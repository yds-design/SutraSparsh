# SUTRASPARSH RELEASE NOTES — v1.0.8

**Version:** `v1.0.8` (PWA Master Spec, Smooth Shloka Fade-In & Preview Stability)  
**Release Date:** 2026-12-21  
**Release Tag:** `v1.0.8-pwa-shloka-fade-fix`  
**Status:** `VERIFIED_READY` ✅

---

## 1. Executive Summary

SutraSparsh `v1.0.8` implements the **SutraSparsh PWA Master Specification** end-to-end with Paper-Cut UI/UX surfaces, adds a smooth compositor-only **daily shloka fade-in animation**, and resolves a critical **dev/preview loading issue** caused by `vite-plugin-pwa`'s dev service worker (`dev-sw.js`) interacting with HMR-disabled preview iframes and an unguarded `controllerchange` auto-reload handler.

---

## 2. Key Additions & Improvements

### A. Progressive Web App (PWA) Master Spec
- **Brand Icon Matrix (`scripts/generate-pwa-icons.ts`)**: Generated `public/icon-192.png` (`192×192`), `public/icon-512.png` (`512×512`), and `public/icon-512-maskable.png` (`512×512` with solid `#fff8ea` full-bleed background and ≥20% safe-zone padding), preserving `public/apple-touch-icon.png` (`180×180`).
- **Aligned Web App Manifests**: Synchronized `public/site.webmanifest`, `public/manifest.webmanifest`, and `public/manifest.json` with `id: "/"`, `short_name: "SutraSparsh"`, `display: "standalone"`, `orientation: "portrait-primary"`, `start_url: "/?source=pwa"`, `theme_color: "#ead9b8"`, `background_color: "#fff8ea"`, `categories`, `shortcuts`, and separate `any` / `maskable` icon entries.
- **Mobile Meta Tags (`index.html`)**: Added `viewport-fit=cover` (preserving pinch-to-zoom) and `<meta name="mobile-web-app-capable" content="yes" />`.
- **Production Workbox Service Worker (`vite.config.ts`)**: Configured `registerType: 'prompt'`, `includeManifestIcons: false` (eliminates duplicate icon precache entries), `importScripts: ['/sw-notifications.js', '/sw-pwa-media.js']`, `cleanupOutdatedCaches: true`, `skipWaiting: false`, `clientsClaim: true`, `navigateFallback: '/index.html'`, `navigateFallbackDenylist: [/^\/api\//]`, and NetworkFirst / StaleWhileRevalidate / CacheFirst runtime caching rules.
- **Range-206 Offline Audio Handler (`public/sw-pwa-media.js`)**: Serves cached `.mp3/.m4a/.wav/.ogg` tracks from `sutrasparsh-audio-v1` (fallback `sanskrit-audio-cache`) with full HTTP `206 Partial Content` byte-range support (`Content-Range`, `Accept-Ranges: bytes`, `416` on invalid ranges), preserves user downloads during cache cleanup, and handles `SKIP_WAITING` and `CLEAR_AUDIO_PACK`.
- **Offline Storage, Sync Queue & Media Session**:
  - `src/services/pwa-idb.service.ts`: Zero-dependency Promise IndexedDB wrapper (`sutrasparsh-pwa-db` v1) with in-memory fallback.
  - `src/services/pwa-offline.service.ts`: Curated downloadable packs (`OFFLINE_AUDIO_PACKS`), `navigator.storage.estimate()` quota reporting, IndexedDB mirroring for bookmarks & journal notes, and offline mutation queueing with auto-flush on `online`.
  - `src/utils/recitationEngine.ts`: Lock-screen Media Session API (`MediaMetadata`, `playbackState`, `play`/`pause`/`stop`/`seekto`, `setPositionState`).
- **Paper-Cut PWA UI & Safe-Area Insets**:
  - Hooks: `useOnlineStatus.ts`, `usePWAInstall.ts`, `useSWUpdate.ts`.
  - Components: `PWAInstallButton.tsx` (banner, inline, iOS Safari guide modal; hidden in standalone), `SWUpdateToast.tsx`, `OfflineIndicator.tsx`, `OfflineFallbackView.tsx`, `OfflineStoragePanel.tsx` (mounted in `MoreView.tsx`).
  - CSS: Safe-area insets (`env(safe-area-inset-*)`), `.pc-pwa-meter`, `.pc-pwa-meter-fill`, `.pc-pwa-toast-enter` in `src/styles/paper-cut.css`.
- **Strict Hosting Headers**: Configured `Cache-Control: no-cache, no-store, must-revalidate` + `Service-Worker-Allowed: /` for service workers and `Content-Type: application/manifest+json; charset=utf-8` for manifests across `server.ts`, `firebase.json`, `vercel.json`, and `public/_headers`.

### B. Smooth Daily Shloka Fade-In Animation
- Added compositor-only `pcShlokaFadeIn` / `.pc-shloka-fade-in` and gentler `.pc-slide-next` / `.pc-slide-prev` transitions in `src/styles/paper-cut.css` (honoring `prefers-reduced-motion`).
- Wired across `PaperCutHomeView.tsx`, `SutraSparshTempleApp.tsx`, `DailySutra.tsx`, and `DailySpiritualAffirmation.tsx`.

### C. Dev Preview Loading & Service Worker Fix
- **Root Cause**:
  1. `vite-plugin-pwa`'s `devOptions.enabled: true` injected `registerDevSW()` (`import.meta.hot.send('vite-pwa-plugin:dev-ready')`) into an HMR-disabled preview iframe (`hmr: false, ws: false`) and served `/dev-sw.js?dev-sw` calling `self.skipWaiting()`, `workbox.clientsClaim()`, and caching `/index.html` via `NavigationRoute`.
  2. `useSWUpdate.ts` unconditionally called `window.location.reload()` on `controllerchange` (even on initial SW claim) and did not clear its hourly `setInterval` on unmount.
- **Resolution**:
  - Set `devOptions: { enabled: false }` and `includeManifestIcons: false` in `vite.config.ts` while keeping full production `dist/sw.js` generation intact.
  - Updated `src/hooks/useSWUpdate.ts` to register the SW only in `import.meta.env.PROD`, unregister stale dev SWs/caches in dev mode, guard `controllerchange` reload behind an explicit user Refresh click (`userRequestedUpdateRef`), and clear the update interval on unmount.
  - Added a self-unregistering `/dev-sw.js` stub in `server.ts` (dev mode only) so browsers carrying a previously cached dev service worker automatically recover without reload loops.
  - Retained the dev-only `/@vite/client` patch in `server.ts` preventing WebSocket / `SendBeforeConnectError` noise in HMR-less preview frames.

---

## 3. Verification Summary

- `src/testing/pwa-compliance.test.ts`: **34/34 PASSED**
- `src/testing/web-compliance-19pt.test.ts`: **39/39 PASSED**
- `src/testing/system-testing-matrix.test.ts`: **54/54 PASSED**
- `src/testing/pandit-services.test.ts`: **92/92 PASSED**
- `src/testing/brahma-muhurta-and-transitions.test.ts`: **13/13 PASSED**
- All 25 automated test scripts passed with zero failures; `compile_applet` and `lint_applet` clean.
