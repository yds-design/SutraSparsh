# Panchang-Driven Festival Overlay

## Overview
SutraSparsh displays an optional, calm, sacred-content-compliant ambient overlay during verified Hindu festivals on `sutrasparsh.in` and `sutrasparsh.com`. All dates come from static, human-reviewed JSON files (`public/festivals-<year>.json`) and runtime settings (`public/festival-config.json`). No paid backend, database, or new runtime dependency is required.

## Non-Negotiable Calendar Rules
- Festivals follow the Hindu lunisolar (tithi) and solar (sankranti) calendars. Never derive a date from the previous Gregorian year and never compute tithis with homemade formulas.
- Reference convention: **New Delhi, India (IST, UTC+05:30)** verified manually against **Drik Panchang**.
- Both **Purnimanta** (`maas`) and **Amanta** (`maasAmanta`) month names are stored wherever they differ (e.g., Maha Shivaratri: `Phalguna Krishna Chaturdashi` / Amanta `Magha Krishna Chaturdashi`; Janmashtami: `Bhadrapada Krishna Ashtami` / Amanta `Shravana Krishna Ashtami`; Deepavali: `Kartika Amavasya` / Amanta `Ashwina Amavasya`).
- Every entry contains: `id`, `nameEn`, `nameHi`, `nameSa?`, `maas`, `maasAmanta?`, `paksha`, `tithi`, `festivalDate`, `startAt` (ISO `+05:30`), `endAt` (ISO `+05:30`), `theme`, `greeting { en, hi }`, `source`, `verified` (boolean), optional `calmObservance`, and optional `regionalNotes`.
- **Only `verified: true` entries display publicly.** All 11 seed entries in `public/festivals-2027.json` ship with `verified: false`.
- **A year with no file shows nothing.**
- **Overlap tie-breaker:** If two verified festival windows overlap, the entry with the **later `startAt`** wins.

## Sacred-Content Rules
- No deity faces, Om, swastika, or mantra text as falling particles.
- Only natural, gentle motifs are used: paper kites (minimalist diamond + ribbon), yellow mustard petals, soft moonlight motes, pastel gulal puffs, red hibiscus petals, saffron sparks, coloured threads, peacock-feather tones, marigold petals, marigold & red petals, and diya glow/sparks.
- Calm observances (e.g. `maha-shivaratri-2027`) automatically enforce **`low` density** with no celebratory confetti.
- Greetings are respectful and editable in English and Hindi; no invented shlokas.

## Architecture
| File | Responsibility |
| --- | --- |
| `src/types/festival.ts` | TypeScript types for calendar, config, overrides, and themes |
| `public/festival-config.json` | Runtime settings (`enabled`, `density`, `showBadge`, `defaultYear`, `overrides`) |
| `public/festivals-2027.json` | 2027 seed Panchang calendar (11 festivals, all `verified: false`) |
| `src/data/festivalDefaults.ts` | Safe bundled fallback defaults when JSON fetch fails |
| `src/utils/festivalEngine.ts` | Pure, SSR-safe engine: IST parsing, overlap resolution, dismissal keys, density, validation |
| `src/services/festival.service.ts` | Fetches `/festival-config.json` & `/festivals-<year>.json` with SPA-fallback guard |
| `src/hooks/useFestivalOverlay.ts` | Client-only hook (`?festivalPreview=<id>`, `prefers-reduced-motion`, tab pause, dismissal) |
| `src/components/festival/FestivalOverlay.tsx` | Single root-mounted `<FestivalOverlay />`, reusable `<FestivalCanvas />`, geometric `<FestivalEmblemSvg />`, bottom-left Paper-Cut `<FestivalBadge />` |
| `src/components/festival/FestivalsPage.tsx` | Public, SEO-indexable `/festivals` calendar page |
| `src/admin/views/FestivalsView.tsx` | Protected Admin UI inside `admin.sutrasparsh.in` / `/admin` |
| `src/testing/festival-overlay.test.ts` | Automated test suite covering IST, unverified, missing year, overlaps, dismissal, sacred rules & SEO |

## Overlay Behavior
- Mounted once at the root of `src/App.tsx`.
- Canvas is `position: fixed; inset: 0; pointer-events: none;`, pauses on hidden tabs (`visibilitychange`), skips animation for `prefers-reduced-motion: reduce`, and introduces zero layout shift.
- Particle counts: `low: 15`, `medium: 30`, `high: 50`; halved below `640px` viewport width.
- Bottom-left Paper-Cut badge uses existing `--pc-*` design tokens, clears `MobileBottomNav` on mobile and avoids bottom-right `CookieConsentBanner`, `PWAInstallButton`, and community FAB.
- Dismissal is stored in `localStorage` under `sutrasparsh:festival-dismissed:<id>:<endAt>`. Updating `endAt` re-surfaces the badge.
- Local preview: visit `https://sutrasparsh.in/?festivalPreview=deepavali` (or any festival `id` / slug prefix) to preview without publishing.

## Admin Publishing Workflow (`admin.sutrasparsh.in`)
1. Open `https://admin.sutrasparsh.in` (or `/admin` on desktop). Access is gated by Firebase Auth + Admin Allowlist (`AdminLoginGate`).
2. Select **Festivals (पर्व)** in the sidebar (or press `Ctrl+K` → *Panchang Festival Overlay*).
3. Review every date/tithi against Drik Panchang (New Delhi, IST).
4. Tick **Verified** for confirmed entries and adjust optional window/greeting/enable overrides.
5. Inspect the live preview stage or click **Open local preview URL**.
6. Click **Download `festival-config.json`** and **Download `festivals-2027.json`**.
7. Upload both downloaded JSON files to `/public/` (or your hosting root) and deploy. Settings are **never** shared via `localStorage` between domains or visitors.

## Manual Test Checklist
- [ ] Open `/` normally: with all 2027 entries `verified: false`, **no** overlay or badge renders.
- [ ] Open `/?festivalPreview=deepavali`: warm diya glow particles rise, bottom-left badge shows **Deepavali**, English & Hindi greetings, `Kartika Amavasya`, and a `Preview` tag.
- [ ] Click buttons, tabs, and verse text directly behind the canvas: all clicks pass through cleanly (`pointer-events: none`).
- [ ] Click the dismiss (`×`) button on the badge: overlay hides cleanly.
- [ ] Resize viewport below `640px`: badge clears `MobileBottomNav`, particle count halves.
- [ ] Switch browser tab away and back: animation pauses when hidden and resumes cleanly.
- [ ] Enable `Reduce motion` in OS/DevTools: canvas skips rendering while respectful badge stays readable.
- [ ] Open `/?festivalPreview=maha-shivaratri`: calm moonlight motes appear at low density (15 desktop / 8 mobile).
- [ ] Open `/festivals`: all 11 2027 festivals display with Purnimanta & Amanta tithis and preview links.
- [ ] Open `/admin` → **Festivals**: toggle Verified, edit a greeting override, inspect live preview, and verify both Download JSON buttons produce valid formatted JSON.
- [ ] Request `/festivals-2099.json`: returns HTTP `404` (not `index.html`).

## How to Add `festivals-2028.json`
1. Create a new file `public/festivals-2028.json` following the exact structure of `public/festivals-2027.json` (with `"year": 2028`).
2. Look up **every single 2028 festival date and tithi** directly on **Drik Panchang** for New Delhi (`Asia/Kolkata`, `+05:30`). **Do not** add 354/365 days to 2027 dates.
3. Fill in both `maas` (Purnimanta) and `maasAmanta` (Amanta) where month names differ.
4. Set `"startAt"` and `"endAt"` as full ISO-8601 strings ending in `+05:30` (e.g., `"2028-10-17T00:00:00+05:30"`).
5. Keep `"verified": false` while drafting; mark `"verified": true` only after double-checking each entry (or use the **Festivals** screen in `admin.sutrasparsh.in` → **Import Year JSON** → tick Verified → Download JSON).
6. Run `npm run test:festival` to validate schema, IST offsets, duplicates, and sacred-content compliance.
7. Optional regional addition: for Maharashtra-focused audiences, add Gudi Padwa (Chaitra Shukla Pratipada) with Amanta note.
8. Deploy the new `public/festivals-2028.json` file; the app automatically selects it as soon as IST crosses into `2028-01-01T00:00:00+05:30`.
