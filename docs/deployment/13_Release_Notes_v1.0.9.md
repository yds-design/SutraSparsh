# Release Notes — v1.0.9 (`Sandhya Aarti, Festival Overlay, Domains & SEO/GEO`)

**Release Date:** 2026-12-26  
**Release Tag:** `v1.0.9-sandhya-aarti-festival-seo`  
**Status:** `VERIFIED_READY`

---

## 1. Highlights

### A. Sandhya Aarti Evening Sanctuary (`/sandhya-aarti`)
- Remediated the previous home daily yatra stub (which only toggled the Tanpura drone) with a dedicated, free-for-all sanctuary at `/sandhya-aarti` and individual deep links (`/sandhya-aarti/om-jai-jagdish-hare`, `/sandhya-aarti/ganga-aarti`, `/sandhya-aarti/shiv-aarti`, `/sandhya-aarti/shanti-path-sandhya`).
- Synchronized Devanagari lyrics, IAST transliteration, EN/HI meanings, font sizing (`A`/`A+`/`A++`), audio-only mode, focus mode, Tanpura drone, Temple Bell, `MediaSession` controls, and resilient CDN → Guided Sacred Chanting fallback with retry.
- Dusk reminders (`5:45`/`6:00`/`6:30`/`7:00 PM` + custom time + weekday mask) wired to the existing service worker `SHOW_ALARM_NOTIFICATION` handler.
- Offline catalog mirror in IndexedDB (`PWA_STORES.KV_STATE`) and optional audio caching in `sutrasparsh-audio-v1`.
- Admin CMS view (`src/admin/views/SandhyaAartiAdminView.tsx`) under `admin.sutrasparsh.in` with role-gated editing, HTTPS audio probe, JSON import/export, and local KPI snapshot.
- Complete guide: [`docs/SANDHYA_AARTI.md`](../SANDHYA_AARTI.md).

### B. Panchang-Driven Festival Overlay & Calendar (`/festivals`)
- Static versioned JSON architecture (`public/festival-config.json`, `public/festivals-2027.json` with 11 New Delhi IST seed entries gated behind `verified: false`).
- Respectful ambient overlays mounted at root with `pointer-events: none` and reduced-motion support.
- Admin CMS (`src/admin/views/FestivalsView.tsx`) with JSON import/export and live preview.
- Complete guide: [`docs/FESTIVAL_OVERLAY.md`](../FESTIVAL_OVERLAY.md).

### C. Domains, SEO, GEO & Preview Reliability
- Centralized host helpers in `src/config/domains.ts` supporting `sutrasparsh.in`, `sutrasparsh.com`, `admin.sutrasparsh.in`, and `admin.sutrasparsh.com`.
- Added `public/llms.txt`, regional `geo.*` meta tags, `.in` `hreflang` alternates, and updated `robots.txt`, `sitemap.xml`, `index.html`, and `DynamicMetadata.tsx`.
- Synchronized `no-cache, no-store, must-revalidate` JSON headers and Workbox `NetworkFirst` caches (`sutrasparsh-festivals-v1`, `sutrasparsh-aarti-v1`) across `server.ts`, `firebase.json`, `vercel.json`, `public/_headers`, and `vite.config.ts`.
- Added `allowedHosts: true` in `vite.config.ts` and `server.ts` resolving preview iframe `403 Forbidden` responses.
- Complete guide: [`docs/SEO_GEO_DOMAINS.md`](../SEO_GEO_DOMAINS.md).

---

## 2. Verification Summary

- `npm run lint` (`tsc --noEmit`): **0 errors**
- `npm run build` (Vite + Workbox + esbuild): **Succeeded** (`dist/sw.js` contains `sutrasparsh-aarti-v1` and `sutrasparsh-festivals-v1`)
- `npm run test:aarti`: **60/60 passed**
- `npm run test:festival`: **55/55 passed**
- `npm run test:seo`: **51/51 passed**
- `npm run test:admin-auth`: **16/16 passed**
- `npm run test:pwa`: **34/34 passed**
- `npm run test:themes`, `test:system`, `test:compliance`, `ci:verify`: **All passed**
- Headless Chromium desktop & mobile (`375×812`) smoke checks: **0 console/runtime errors**, zero horizontal overflow.

---

## 3. Rollback & Operations
- Revert static JSON edits by redeploying the previous `public/sandhya-aarti-catalog.json`, `public/festival-config.json`, or `public/festivals-2027.json`.
- Missing `/festivals-<year>.json` files return HTTP `404` JSON safely without serving `index.html`.
- No breaking Firestore schema changes or new runtime npm dependencies were introduced.
