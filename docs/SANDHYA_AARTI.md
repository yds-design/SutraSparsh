# Sandhya Aarti Evening Sanctuary (`sutrasparsh.in/sandhya-aarti`)

> Free-for-all evening devotional sanctuary with synchronized Devanagari lyrics, IAST transliteration, EN/HI meanings, Tanpura drone, smart dusk reminders, offline caching, and CMS publishing on `admin.sutrasparsh.in`.

---

## 1. Root-Cause Remediation
Previously, the home daily yatra card (`sandhya_aarti` in `src/components/PaperCutHomeView.tsx`) only toggled the ambient Tanpura drone and did not link to a dedicated Sandhya Aarti route, player, lyric sheet, reminder scheduler, offline cache, or Admin CMS editor.

This implementation replaces the stub with a complete free-access sanctuary at:
- Public Hub: `https://sutrasparsh.in/sandhya-aarti` (`sutrasparsh.com/sandhya-aarti`)
- Individual Aarti Deep Links: `/sandhya-aarti/<slug>` (`om-jai-jagdish-hare`, `ganga-aarti`, `shiv-aarti`, `shanti-path-sandhya`)
- Public Catalog JSON: `/sandhya-aarti-catalog.json` (served `no-cache, no-store, must-revalidate`)
- Admin CMS: `https://admin.sutrasparsh.in` → **Sandhya Aarti (आरती)**

---

## 2. Core Capabilities & Architecture

| Module | File | Purpose |
| --- | --- | --- |
| Types & Schema | `src/types/sandhyaAarti.ts` | Aarti catalog, stanza timestamps, reminders, playback telemetry, KPI snapshot |
| Published Catalog | `public/sandhya-aarti-catalog.json` | 4 verified starter Aartis with synchronized stanzas, Devanagari, IAST, EN/HI meanings |
| Offline Seed Fallback | `src/data/sandhyaAartiDefaults.ts` | Embedded catalog fallback & evening dusk reminder presets (`5:45`, `6:00`, `6:30`, `7:00 PM`) |
| Pure Engine Helpers | `src/utils/sandhyaAartiEngine.ts` | Duration formatting, speed clamp, active stanza sync, IST dusk window, KPI math, next reminder calculation, URL/schema validation |
| Runtime Service | `src/services/sandhya-aarti.service.ts` | Network fetch + IndexedDB mirror (`PWA_STORES.KV_STATE`), Cache Storage audio downloads (`sutrasparsh-audio-v1`), reminder notifications (`SHOW_ALARM_NOTIFICATION`), playback KPIs & evening streak, audio URL health probe |
| Seeker UI | `src/components/sandhya/SandhyaAartiView.tsx` | Paper-Cut sanctuary UI: play/pause, seek, loop, repeat (`1x`/`3x`/`11x`), speed (`0.75x`/`0.85x`/`1x`/`1.25x`), Tanpura drone, Temple Bell, CDN→Guided Chant fallback + retry, `MediaSession` controls, synchronized lyrics (`Devanagari`/`IAST`/`EN`/`HI`), font sizes (`A`/`A+`/`A++`), audio-only & distraction-free focus mode, offline save, copy/share, smart dusk reminders |
| Admin CMS | `src/admin/views/SandhyaAartiAdminView.tsx` | Role-gated catalog editor, title/audioUrl/version/status/stanza editing, HTTPS audio probe, JSON import/export, playback KPI summary |

### Phase 1 Governance & Scope
- **Free Access**: No paywall, subscription gate, or monetization prompt applies to Sandhya Aarti.
- **Out of Scope (Phase 1)**: Live video streams and community audio uploads.

---

## 3. Audio Playback & Resilient Fallback
1. When an Aarti specifies a valid HTTPS `audioUrl`, playback streams via HTMLAudioElement.
2. If `audioUrl` is empty or fails to load/play, playback gracefully falls back to **Guided Sacred Chanting** (synchronized stanza timer + Web Speech recitation + retry button) so the evening ritual is never blocked.
3. Optional offline audio downloads store verified tracks inside `sutrasparsh-audio-v1` (Cache Storage), while catalog metadata mirrors into IndexedDB (`PWA_STORES.KV_STATE`).
4. Workbox caches `/sandhya-aarti-catalog.json` via `NetworkFirst` (`sutrasparsh-aarti-v1`) and excludes it from precaching and SPA navigation fallback so CMS edits propagate quickly.

---

## 4. Smart Evening Reminders
- Dusk presets: `17:45` (`5:45 PM`), `18:00` (`6:00 PM`), `18:30` (`6:30 PM`), `19:00` (`7:00 PM`), plus custom time input.
- Weekday selector mask (Sun–Sat).
- Uses browser Notification permission and dispatches via the existing service worker `SHOW_ALARM_NOTIFICATION` handler in `public/sw-notifications.js` when granted (with in-app fallback).

---

## 5. Admin CMS Publishing Workflow (`admin.sutrasparsh.in`)
1. Sign in on `admin.sutrasparsh.in` (or `/admin` on desktop workstations) with an authorized role (`SUPER_ADMIN` or `CONTENT_ADMIN` can edit/publish; `OPERATIONS_ADMIN` can view/edit/export; other roles are read-only).
2. Open **Sandhya Aarti (आरती)** in the sidebar.
3. Select an Aarti to update title, HTTPS `audioUrl`, version, publish status, or individual stanzas.
4. Click **Probe Audio URL** to verify HTTPS accessibility before publishing.
5. Click **Download JSON** to export the updated `sandhya-aarti-catalog.json`, replace `public/sandhya-aarti-catalog.json`, and deploy.
6. Use **Import JSON** to load an edited draft catalog back into the CMS for validation.

---

## 6. KPI Telemetry (Local Privacy-Preserving Snapshot)
Tracks aggregate local playback metrics (no PII):
- Total starts
- Completion rate (`>= 80%` threshold)
- Fallback activations (CDN → Guided Sacred Chanting)
- Playback errors
- Evening sadhana streak (IST local date key)

---

## 7. SEO, GEO & Domains
- Canonical & `hreflang` alternates configured for `sutrasparsh.in` (`en-IN`, `hi-IN`, `sa-IN`) and `sutrasparsh.com` (`en`, `x-default`).
- Listed in `public/robots.txt`, `public/sitemap.xml` (hub + all 4 Aarti slugs), `public/llms.txt`, and `index.html` (`featureList`, `BreadcrumbList`, `<noscript>` nav).
- No-cache JSON headers synchronized across `server.ts`, `firebase.json`, `vercel.json`, and `public/_headers`.

---

## 8. Manual QA Checklist
- [ ] Home `/` daily yatra card shows **Sandhya aarti** with **Open Aarti** and navigates to `/sandhya-aarti`.
- [ ] Footer link **Sandhya Aarti** (`#footer-sandhya-aarti-link`) navigates to `/sandhya-aarti`.
- [ ] All 4 Aarti selector tabs load cleanly and update the URL (`/sandhya-aarti/<slug>`).
- [ ] Play/pause, seek, loop, repeat (`1x`/`3x`/`11x`), speed (`0.75x`/`0.85x`/`1x`/`1.25x`), Tanpura drone, and Temple Bell work without console errors.
- [ ] Active stanza highlights in sync during playback; Devanagari/IAST/EN/HI toggles and `A`/`A+`/`A++` sizing update immediately.
- [ ] Audio-only and focus modes reduce visual clutter without stopping playback.
- [ ] Reminder preset, custom time, and weekday toggles persist across reloads.
- [ ] Admin Console (`admin.sutrasparsh.in` / `/admin`) lists all 4 Aartis, runs URL probe, and exports valid `sandhya-aarti-catalog.json`.
- [ ] Mobile viewport (`375×812`) renders cleanly with zero horizontal overflow or runtime errors.
