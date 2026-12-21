# SutraSparsh — Progressive Web App (PWA) Implementation
## Master Prompt, Business Requirements Document (BRD) & Functional Requirements Document (FRD)

> **Document Version:** 1.0.0  
> **Status:** Production-Ready Blueprint  
> **Target Audience:** AI Coding Assistants, Principal Frontend/Mobile Architects, DevOps Engineers, QA Engineers  
> **Product:** SutraSparsh (Cross-Platform Web & Mobile)  

---

## PART 1: THE MASTER PROMPT (Copy-Paste Ready for AI Coding Agents)

*Use the prompt block below verbatim with any AI coding assistant (e.g., Cursor, Claude Code, Copilot, Gemini Code Assist) inside your SutraSparsh repository to execute an end-to-end, production-grade PWA implementation.*

```text
Act as a Principal Web & Cross-Platform Architect (specializing in React, Expo Web, Vite/Metro, Service Workers, Workbox, IndexedDB, and Web Audio API).

Your task is to inspect the current SutraSparsh repository and implement a complete, 360-degree, production-ready Progressive Web App (PWA) architecture. Do not provide high-level placeholders; write complete, working code, build configs, and verification tests.

### Objectives & Requirements:
1. **Repository Audit First:** Inspect `package.json`, `app.json`/`app.config.js`, build output directories (`dist/` or `web-build/`), routing structure, static assets, and audio/verse data layers. Identify whether the project uses Expo Router / Metro Web / Webpack / Vite and adapt the integration accordingly.
2. **Web App Manifest & OS Integration:**
   - Generate a compliant `manifest.json` with `display: "standalone"`, proper `start_url`, `scope`, `theme_color`, `background_color`, `categories`, `orientation`, and `shortcuts` (e.g., Quick Chant / Resume Last Sutra / Daily Reflection).
   - Configure icons (`192x192`, `512x512`, `maskable` variants, and Apple Touch Icons `180x180`).
   - Inject all required `<meta>` tags into the HTML shell (`theme-color`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-mobile-web-app-title`, `viewport-fit=cover`).
3. **Service Worker & Workbox Strategy:**
   - Implement a versioned, zero-stale-shell Service Worker (`sw.js`) with automated precaching of the App Shell (HTML, JS bundles, CSS, core fonts, SVG/UI icons).
   - Implement Runtime Caching Strategies:
     - **Navigation/HTML:** Network-First with fast fallback to cached `index.html` (SPA fallback).
     - **Immutable Static Assets (JS/CSS/Fonts):** Cache-First with long-lived expiration.
     - **Verse/Text API & JSON Content:** Stale-While-Revalidate (SWR) so users get instant loads while fresh content updates silently in the background.
     - **Audio Files / Drones / Chants (`.mp3`, `.m4a`, `.wav`, `.ogg`):** Cache-First with **Range Request (`206 Partial Content`) support** (critical for Safari/iOS audio scrubbing) and explicit user-triggered "Download for Offline" cache buckets.
     - **External Fonts/Images:** Stale-While-Revalidate with max-entry caps and LRU eviction.
4. **Offline Persistence & Sync:**
   - Persist user progress, bookmarks, reading streaks, settings, and downloaded pack metadata in **IndexedDB** (using `idb` or clean wrapper) rather than relying solely on `localStorage`.
   - Implement a clean Background Sync / Queue pattern for any analytics or user-progress mutations made while offline, replaying them automatically on `online` events.
5. **Custom Installability & Update Lifecycle UX:**
   - Build a non-intrusive `usePWAInstall` hook capturing `beforeinstallprompt` (Chromium/Android/Desktop) and detecting iOS Safari standalone status to render a tailored "Share → Add to Home Screen" guide modal for iOS users.
   - Build a `useSWUpdate` hook that detects when a new Service Worker is in the `waiting` state and renders a clean, non-blocking toast: *"New version available — Refresh to update"* using `SKIP_WAITING` messaging.
6. **Edge Cases & Resilience:**
   - Implement a graceful Offline Fallback UI screen when uncached remote content is requested offline.
   - Handle `navigator.storage.estimate()` to display offline storage usage and allow users to clear cached audio packs.
   - Respect Safe Area Insets (`env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`) for notched devices in standalone mode.
7. **Build, Headers & Verification:**
   - Provide hosting header configurations (`vercel.json` / `netlify.toml` / `_headers` / `nginx`) ensuring `sw.js` and `manifest.json` are served with `Cache-Control: no-cache, no-store, must-revalidate` and correct MIME types.
   - Provide a verification checklist covering Lighthouse PWA criteria, Chrome DevTools Application checks, iOS Safari standalone testing, and offline audio playback verification.

Begin by summarizing your repository findings, then execute step-by-step with exact file diffs and terminal commands.
```

---

## PART 2: BUSINESS REQUIREMENTS DOCUMENT (BRD)

### 2.1 Executive Summary
**SutraSparsh** is a spiritual/learning/contemplative cross-platform experience where uninterrupted focus, instant access, and offline availability are core to user retention. Converting the web build into a full **Progressive Web App (PWA)** removes app-store friction, lowers customer acquisition cost (CAC), enables native-like home-screen launch, and guarantees uninterrupted verse/audio access even during commutes, flights, or low-connectivity environments.

### 2.2 Business Objectives & KPIs

| Objective ID | Business Goal | Target KPI / Success Metric |
| :--- | :--- | :--- |
| **BO-1** | Reduce onboarding & install friction | $\ge 15\%$ conversion from eligible repeat web visitors to Home Screen installs within 60 days. |
| **BO-2** | Enable distraction-free, offline continuity | $100\%$ of core App Shell + user-downloaded verse/audio packs accessible offline. |
| **BO-3** | Improve session retention & engagement | $\ge 25\%$ increase in 30-day retention and session duration among installed PWA users vs. standard mobile web users. |
| **BO-4** | Achieve top-tier performance & discoverability | Lighthouse Performance $\ge 90$, Accessibility $\ge 95$, Best Practices $\ge 95$, SEO $\ge 95$, PWA checks $100\%$ pass. |
| **BO-5** | Lower distribution & update overhead | Zero app-store review delay for web updates; users receive updates within $1$ session of deployment. |

### 2.3 Target Personas & User Journeys
1. **Daily Practitioner (Mobile-First, Commuter):** Installs SutraSparsh on Android/iOS home screen; expects instant cold start ($< 1.5\text{s}$), offline audio chanting without buffering, and persistent streaks.
2. **Casual Web Visitor (Discovery):** Arrives via shared link/WhatsApp/search; experiences the app immediately in the browser without forced install gates; sees a subtle install prompt only after meaningful engagement (e.g., 2nd visit or completing 1 reading/session).
3. **Desktop Focused Reader:** Installs via Chrome/Edge desktop PWA; uses SutraSparsh in a standalone chromeless window alongside study notes.

### 2.4 Scope Boundaries
- **In Scope:** Web App Manifest, Service Worker & Workbox caching, Offline Audio & Data Storage, Installability prompts (Android/Desktop/iOS), Update notifications, Offline indicator & sync queue, HTTPS/Cache-Control hosting headers.
- **Out of Scope (Phase 1):** Native iOS/Android App Store binaries (managed separately via Expo EAS), Web Bluetooth/NFC hardware integrations, full background audio playlist scraping outside browser media-session limits.

---

## PART 3: FUNCTIONAL REQUIREMENTS DOCUMENT (FRD)

### 3.1 System Architecture Overview

```text
┌─────────────────────────────────────────────────────────────┐
│                    User Device / Browser                    │
│  ┌────────────────────┐      ┌───────────────────────────┐  │
│  │  SutraSparsh UI    │◄────►│  PWA Lifecycle Hooks      │  │
│  │  (React / Expo)    │      │  usePWAInstall/useSWUpdate│  │
│  └─────────┬──────────┘      └─────────────┬─────────────┘  │
│            │                               │                │
│            ▼                               ▼                │
│  ┌────────────────────┐      ┌───────────────────────────┐  │
│  │    IndexedDB       │      │     Service Worker        │  │
│  │ (State/Bookmarks/  │      │  (Workbox / sw.js)        │  │
│  │  Offline Queue)    │      │  + Range Request Handler  │  │
│  └────────────────────┘      └──────┬─────────────┬──────┘  │
└─────────────────────────────────────┼─────────────┼─────────┘
                                      │             │
                          ┌───────────▼──┐    ┌─────▼──────────┐
                          │ CacheStorage │    │  HTTPS Origin  │
                          │ Shell/Audio/ │    │  (CDN / API)   │
                          │ Verses/Fonts │    │                │
                          └──────────────┘    └────────────────┘
```

### 3.2 Detailed Functional Requirements

#### FR-1: Web App Manifest & Branding
- **FR-1.1:** Serve `manifest.json` from the root path (`/manifest.json`) with `Content-Type: application/manifest+json`.
- **FR-1.2:** Required manifest fields:
  - `name`: `"SutraSparsh"`
  - `short_name`: `"SutraSparsh"`
  - `description`: Concise app value proposition.
  - `start_url`: `"/?source=pwa"` (enables analytics attribution for installed launches).
  - `scope`: `"/"`
  - `display`: `"standalone"` (fallback: `minimal-ui`).
  - `orientation`: `"portrait-primary"`.
  - `theme_color` & `background_color`: Matched exactly to the app's primary header and splash canvas to prevent white flashes on launch.
- **FR-1.3:** Icon matrix:
  - `icon-192.png` (`192x192`, `purpose: "any"`)
  - `icon-512.png` (`512x512`, `purpose: "any"`)
  - `icon-512-maskable.png` (`512x512`, `purpose: "maskable"` with $\ge 20\%$ safe-zone padding)
  - `apple-touch-icon.png` (`180x180`, solid non-transparent background)
- **FR-1.4:** App Shortcuts (`shortcuts` array) providing deep links to core views (e.g., *Daily Sutra*, *Audio Chant*, *Bookmarks*).

#### FR-2: Service Worker & Caching Matrix
- **FR-2.1 (App Shell Precaching):** Precache critical boot assets (`index.html`, primary JS/CSS bundles, core fonts, `manifest.json`, offline fallback asset) during the `install` event.
- **FR-2.2 (Runtime Caching Rules):**

| Resource Type | URL / Pattern | Strategy | Max Age / Max Entries | Notes |
| :--- | :--- | :--- | :--- | :--- |
| App Navigation | `request.mode === 'navigate'` | Network-First | Fallback to cached `index.html` | Ensures users always get newest HTML when online. |
| Hashed JS / CSS | `*.js`, `*.css` (with content hash) | Cache-First | 30 days / 60 entries | Immutable assets. |
| Fonts | `*.woff2`, Google Fonts | Cache-First | 1 year / 30 entries | Prevents FOUT/FOIT offline. |
| Verse / Sutra JSON | `/api/verses/*`, `*.json` | Stale-While-Revalidate | 7 days / 100 entries | Instant render + silent background refresh. |
| Images / Artwork | `*.png`, `*.webp`, `*.svg` | Stale-While-Revalidate | 30 days / 80 entries | Purge on quota error. |
| Audio / Chants | `*.mp3`, `*.m4a`, `*.wav`, `*.ogg` | Cache-First + Range Support | User-managed / Explicit bucket | Supports `206 Partial Content` for iOS Safari scrubbing. |

- **FR-2.3 (Cache Versioning & Cleanup):** On the `activate` event, delete all outdated cache buckets whose names do not match the current build version.
- **FR-2.4 (Critical Hosting Headers):** `sw.js` and `manifest.json` MUST be served with `Cache-Control: no-cache, no-store, must-revalidate` so browsers never pin an obsolete service worker.

#### FR-3: Offline Audio & Data Persistence
- **FR-3.1:** Store structured user data (bookmarks, reading positions, streak logs, audio download manifests, user preferences) in **IndexedDB**.
- **FR-3.2:** Provide a manual **"Download for Offline"** toggle on audio/sutra packs that fetches and writes full assets into a dedicated CacheStorage bucket (`sutrasparsh-audio-v1`).
- **FR-3.3:** Display live storage usage using `navigator.storage.estimate()` (`used MB / quota MB`) and provide a **"Clear Offline Downloads"** action.
- **FR-3.4:** Queue offline state mutations (e.g., completing a daily reading while offline) in IndexedDB and flush automatically when `window.addEventListener('online', ...)` fires.

#### FR-4: Installability & Engagement UX
- **FR-4.1 (Chromium / Android / Desktop):** Capture the `beforeinstallprompt` event, suppress the default premature mini-infobar, and surface a branded, dismissible Install banner/button inside Settings and after positive user engagement (e.g., session #2 or completing a sutra).
- **FR-4.2 (iOS Safari):** Detect iOS WebKit devices where `navigator.standalone !== true` and `matchMedia('(display-mode: standalone)').matches === false`. Display a clean step-by-step instructional sheet: *Tap Share icon → "Add to Home Screen"*.
- **FR-4.3 (Standalone Detection):** Hide all install banners immediately when launched inside standalone mode.

#### FR-5: Update Lifecycle Management
- **FR-5.1:** Never force-reload a user's active reading or chanting session without consent.
- **FR-5.2:** When a new Service Worker finishes installing and enters the `waiting` state, display a non-blocking toast/banner: *"A new version of SutraSparsh is ready."* with a **"Refresh"** button.
- **FR-5.3:** Clicking **Refresh** posts `{ type: 'SKIP_WAITING' }` to the waiting Service Worker and triggers a clean `window.location.reload()` on the `controllerchange` event.

#### FR-6: Media Session & Standalone UI Polish
- **FR-6.1 (Media Session API):** Expose currently playing sutra/chant title, artist/narrator, artwork, and play/pause/seek handlers via `navigator.mediaSession` so lock-screen and notification controls work natively.
- **FR-6.2 (Safe Area Insets):** Apply `viewport-fit=cover` and CSS `env(safe-area-inset-*)` padding so headers and bottom navigation bars never collide with iOS notches or home indicators.

---

## PART 4: NON-FUNCTIONAL REQUIREMENTS (NFRs)

| Category | Requirement | Target Standard |
| :--- | :--- | :--- |
| **Performance** | First Contentful Paint (FCP) on 4G | $< 1.5\text{s}$ |
| **Performance** | Largest Contentful Paint (LCP) | $< 2.5\text{s}$ |
| **Performance** | Repeat visit App Shell load (cached) | $< 300\text{ms}$ |
| **Security** | Transport layer | Strict HTTPS (`HSTS` enabled) everywhere except `localhost`. |
| **Reliability** | Offline boot reliability | $100\%$ success rate after first successful visit. |
| **Accessibility** | Screen reader & keyboard support | WCAG 2.1 AA compliance; minimum $44\times44\text{px}$ touch targets. |
| **Browser Support** | Evergreen browsers | Chrome/Edge (Android/Desktop), Safari 15.4+ (iOS/macOS), Firefox. |

---

## PART 5: DEPLOYMENT & HOSTING HEADERS

Add the appropriate configuration below to your hosting provider so updates propagate immediately:

### Option A: `vercel.json`
```json
{
  "headers": [
    {
      "source": "/sw.js",
      "headers": [
        { "key": "Cache-Control", "value": "no-cache, no-store, must-revalidate" },
        { "key": "Service-Worker-Allowed", "value": "/" }
      ]
    },
    {
      "source": "/manifest.json",
      "headers": [
        { "key": "Content-Type", "value": "application/manifest+json" },
        { "key": "Cache-Control", "value": "no-cache, no-store, must-revalidate" }
      ]
    }
  ],
  "rewrites": [
    { "source": "/((?!api/|assets/|icons/|sw.js|manifest.json).*)", "destination": "/index.html" }
  ]
}
```

### Option B: Netlify / Cloudflare Pages (`public/_headers`)
```text
/sw.js
  Cache-Control: no-cache, no-store, must-revalidate
  Service-Worker-Allowed: /

/manifest.json
  Content-Type: application/manifest+json
  Cache-Control: no-cache, no-store, must-revalidate
```

---

## PART 6: QA & VERIFICATION MATRIX

1. **Manifest Audit:** DevTools → *Application* → *Manifest* shows zero errors, valid maskable icon, and correct `start_url`.
2. **Service Worker Lifecycle:** DevTools → *Application* → *Service Workers* shows `activated and running`; update simulation triggers the toast cleanly.
3. **Offline Airplane Mode Test:** Load app online once → toggle Offline in DevTools (or Airplane Mode on device) → hard refresh → App Shell, fonts, and cached verses load with zero unhandled console errors.
4. **iOS Safari Audio Scrubbing Test:** Download an audio track → enable Airplane Mode → play and scrub the progress bar forward/backward to confirm `206 Partial Content` range responses work properly.
5. **Install Flow Test:**
   - Android Chrome: Install prompt appears, icon renders cleanly without white borders, opens full-screen without address bar.
   - iOS Safari: Custom A2HS instruction modal appears, launching from Home Screen hides Safari browser chrome.
6. **Lighthouse Audit:** Run Lighthouse in Incognito mode (Mobile) and confirm zero failing PWA installability or caching assertions.