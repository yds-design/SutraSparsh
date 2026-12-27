# SutraSparsh (सूत्रस्पर्श) — Design System (`DESIGN.md`)

> Formatted for direct import into **Google Stitch** (`https://stitch.google.com/`). Every color, font, radius, shadow, and layout token below reflects the live SutraSparsh Paper-Cut Sanctuary codebase.

---

## 1. Visual Aesthetic & Brand Essence

**Product:** SutraSparsh (सूत्रस्पर्श) — Calm, ad-free 5-minute spiritual micro-break sanctuary for daily Sanskrit shlokas, bilingual English/Hindi meanings, Paninian word exploration, 108 Naam Jap, free Sandhya Aarti evening chanting, Panchang festivals, and verified Vedic Purohit connections.

**Design Metaphor:** **Tactile Handmade Paper-Cut Sanctuary** — layered warm cotton-rag paper sheets with crisp cut edges, scalloped indigo temple arches/banners, marigold-and-mango-leaf toran accents, ribbon tags, and gentle physical press-down depth.

**Emotional Tone:** Serene, warm, scholarly, dignified, devotional, and unhurried — never noisy, gamified, neon, or corporate SaaS.

**Key Visual Signatures:**
- Thick bottom-edge "paper thickness" shadows instead of blurry generic drop shadows (`0 4px 0 var(--pc-edge)`).
- Subtle handmade paper grain overlay (`fractalNoise` SVG texture at low opacity).
- Occasional double-stacked sheet rotation (`1.75deg`) beneath hero/featured cards.
- Scalloped Deep Indigo top/bottom navigation edges inspired by Kashi ghat temple bunting.
- Arch/dome glyph containers (`border-radius: 50% 50% 8px 8px`) for Devanagari anchors (`ॐ`, `अ`, `ग`, `स`).

---

## 2. Color Palette & Roles

### Primary Mode — Parchment Dawn (`light`, default)

| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Canvas Background | `--pc-paper` | `#F8EFDC` | App viewport background (warm handmade parchment) |
| Stacked Sheet / Recessed | `--pc-p2` | `#F1E2C2` | Secondary paper sheet behind cards, muted badges |
| Card Surface | `--pc-card` | `#FFFAF0` | Elevated cards, pills, drawers, lyric sheets, dialogs |
| Paper Cut Edge | `--pc-edge` | `#E6D3AC` | Thick `4px` bottom card/button edge, dashed dividers |
| Deep Paper Edge | `--pc-edge-deep` | `#D6BE8C` | Shadow edge for stacked under-sheets |
| Primary Ink | `--pc-ink` | `#2A1F3D` | Headlines, Devanagari shlokas, high-contrast body text |
| Secondary Ink | `--pc-soft` | `#66584D` | Transliteration captions, metadata, subtitles |
| Saffron Primary | `--pc-saf` | `#F2A33A` | Primary CTA buttons, active bookmarks, highlights |
| Saffron Edge | `--pc-saf-edge` | `#C47A14` | Pressed 3D edge for Saffron buttons |
| Vermilion / Sindoor | `--pc-sin` | `#D9472B` | Eyebrow labels, Sanskrit mottoes, active accents |
| Vermilion Edge | `--pc-sin-edge` | `#A8341D` | Pressed 3D edge for Vermilion elements |
| Deep Indigo | `--pc-ind` | `#27306B` | Scalloped top/bottom nav bars, secondary strong CTAs |
| Indigo Edge | `--pc-ind-edge` | `#161B45` | Pressed 3D edge for Indigo buttons |
| Gold Ribbon | `--pc-gold` | `#F6C453` | Clipped ribbon tags (`#3A2306` text) |
| Peacock Teal | `--pc-teal` | `#2A8A8C` | Success/copied states, calming accent tiles (`#1F6F78` edge) |
| Tulsi Leaf Green | `--pc-leaf` | `#3F8F4A` | Verified badges, streaks, online/offline ready (`#2B6E35` edge) |
| Lotus Rose | `--pc-rose` | `#E98A7A` | Soft devotional accents & dawn warmth |
| Royal Plum | `--pc-plum` | `#7A4FA3` | Evening/dusk accents & contemplative tiles (`#5D3A85` edge) |
| Drop Shadow Tint | `--pc-shadow-drop` | `rgba(80, 40, 20, 0.36)` | Warm umber ambient shadow under cards |

### Alternate Mode — Golden Hour (`golden-hour`, dusk/dark)

| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Canvas Background | `--pc-paper` | `#17121F` | Deep twilight sanctuary backdrop |
| Stacked Sheet / Recessed | `--pc-p2` | `#221B30` | Secondary layered surface |
| Card Surface | `--pc-card` | `#241C33` | Elevated dusk cards & sheets |
| Paper Cut Edge | `--pc-edge` | `#110C1A` | Crisp dark cut-edge thickness |
| Primary Ink | `--pc-ink` | `#F6EFE2` | Warm ivory text & Devanagari verses |
| Secondary Ink | `--pc-soft` | `#BFB4CF` | Soft lavender-gray secondary copy |
| Saffron Primary | `--pc-saf` | `#F2A33A` | Primary CTA buttons (dark `#2A1305` label) |
| Vermilion Accent | `--pc-sin` | `#E05A3E` | Eyebrows, active glyphs, highlights |
| Deep Indigo Nav | `--pc-ind` | `#1D2454` | Scalloped top/bottom bars |
| Gold Accent | `--pc-gold` | `#F6C453` | Highlights, ribbons, deep-link badges |

*(Supplementary warm dusk palette in `golden-hour.css`: Butter Cream `#F6DFA6`, Soft Vanilla `#FFF4D8`, Burnt Honey `#C9822B`, Terracotta `#E15A2E`, Sanctum `#140E08`.)*

### Time-of-Day Subtle Canvas Tints (Light Mode)
- **Prātaḥ (Dawn — default):** Parchment `#F8EFDC`, Vermilion `#D9472B`
- **Madhyāhna (Midday):** Soft Sage `#F2F5EA`, Deep Teal `#1F6F78`, Ink `#1F3329`
- **Sandhyā (Evening / Aarti):** Blush Dusk `#FAF0EC`, Dusty Rose-Vermilion `#C9506A`, Ink `#321D3E`

---

## 3. Typography & Script Hierarchy

Always preserve crisp multilingual legibility across **Devanagari (Sanskrit/Hindi)**, **IAST diacritics**, and **English**.

| Role | Font Family | Weight | Size & Tracking | Notes |
| :--- | :--- | :--- | :--- | :--- |
| Display Headlines | `Fraunces`, Georgia, serif | `800` | `24–40px`, `-0.015em` | `text-wrap: balance`; friendly classical warmth |
| Sacred Verses (Devanagari) | `Noto Serif Devanagari`, `Tiro Devanagari Sanskrit`, serif | `600–700` | `20–32px`, `line-height: 1.65–1.85` | Never break conjuncts; generous vertical breathing room |
| UI Body & Controls | `Plus Jakarta Sans`, `Hanken Grotesk`, system-ui | `400–700` | `13.5–16px`, `line-height: 1.5` | Clean, warm geometric sans |
| Eyebrow / Section Kicker | `Plus Jakarta Sans` | `700` | `11px`, uppercase, `letter-spacing: 0.12em` | Colored with `--pc-sin` (Vermilion) |
| Ribbon Tag / Badge | `Plus Jakarta Sans` | `700` | `10.5px`, `line-height: 1.25` | Gold `#F6C453` fill with `#3A2306` text |
| Traditional Display Accent | `Cinzel`, `Newsreader`, serif | `600–800` | Sparingly for canonical references | e.g., *Bhagavad Gītā 2.47* |

**User-Controlled Text Scale (Required on Shloka & Sandhya Aarti views):**
- `A` (Normal): `1×`
- `A+` (Large): `1.15×`
- `A++` (Extra Large — senior-friendly): `1.3×`

---

## 4. Elevation, Borders & Radii

| Element | Radius | Border / Cut Edge | Shadow Formula |
| :--- | :--- | :--- | :--- |
| Primary Card (`.pc-card`) | `22px` | None or subtle warm border | `0 4px 0 var(--pc-edge), 0 16px 22px -12px var(--pc-shadow-drop)` |
| Stacked Sheet (`.pc-stack::before`) | `22px` | Rotated `1.75deg` behind card | `0 3px 0 var(--pc-edge-deep)` |
| Pill / Search Bar (`.pc-pill`) | `9999px` | Optional `1px solid var(--pc-edge)` | `0 4px 0 var(--pc-edge), 0 14px 18px -10px var(--pc-shadow-drop)` |
| Primary / Secondary Button | `9999px` | `border: 0`, `min-height: 42px` | `0 4px 0 <edge-color>` (presses down `translateY(3px)` with `0 1px 0`) |
| Filter Chip (`.pc-chip`) | `9999px` | `min-height: 38px` | `0 3px 0 var(--pc-edge)`; active flips to `--pc-ink` fill & `--pc-paper` text |
| Destination Tile (`.pc-tile`) | `22px` | Solid saturated hue fill | `0 6px 0 <dark-edge>, 0 16px 20px -12px rgba(30,15,10,0.55)` |
| Arch Glyph Badge | `50% 50% 8px 8px` | Translucent white `22%` fill | Houses single Devanagari glyph (`ॐ`, `अ`, `स`, `प`) |
| Ribbon Tag (`.pc-tag`) | Clipped chevron | `clip-path: polygon(8px 0, 100% 0, 100% 100%, 8px 100%, 0 50%)` | Flat layered paper sticker |

---

## 5. Layout System & Responsiveness

- **Container Max Width:** `1280px` (`max-w-7xl`) centered with `16px` mobile / `24px` tablet / `32px` desktop horizontal padding. Reading/Aarti sanctuaries constrain to `max-w-5xl` (`1024px`) for comfortable line length.
- **Spacing Rhythm:** Base `4px` grid; section gaps `24–32px` (`space-y-6` / `space-y-8`); card internal padding `20–24px` (`p-5 sm:p-6`).
- **Safe Areas:** All sticky headers, mobile bottom nav, and floating PWA toasts honor `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`.
- **Navigation Pattern:**
  - **Desktop:** Compact top indigo scalloped header with Festive Toran bunting crown, primary sanctuary links, theme/mood switcher, and utility icons.
  - **Mobile (`375×812`):** Fixed bottom scalloped indigo navigation bar with 5 primary destinations (`44px+` touch targets, Devanagari glyph + short English label), zero horizontal overflow.
  - **Compact Footer:** Mirrors toran motif, brand mark, single-row sanctuary pills, Google Play badge, and legal/utility links (`Sign In · Festivals · Sandhya Aarti · Privacy · Terms · Cookies`).

---

## 6. Core Component Patterns (for Stitch Screen Generation)

1. **Daily Shloka Card (Home Hero):**
   - Stacked parchment sheet (`pc-stack`) with eyebrow kicker (`आज का श्लोक`), verse quick-actions in header (`Copy`, `Share`, `Bookmark`), centered Devanagari verse, toggleable IAST transliteration, EN/HI meaning switcher, `A`/`A+`/`A++` scale, `0.75x`/`1.0x` audio speed, `1x`/`3x`/`11x` repeat loop, and `Look Closer` button.
   - Smooth compositor-only fade-in transition when switching daily verses.
2. **Daily Yatra Timeline Strip (Home):**
   - Three serene stops with time badge: `5:00 am` (*Brahma Muhurta jap* → **Open Jap**), `7:30 am` (*Verse of the day* → **Look closer**), `6:30 pm` (*Sandhya aarti* → **Open Aarti**).
3. **Sandhya Aarti Sanctuary (`/sandhya-aarti`):**
   - Free-access evening sanctuary (never show paywall/lock icons).
   - Horizontal Aarti selector cards (*Om Jai Jagdish Hare*, *Om Jai Gange Mata*, *Om Jai Shiv Omkara*, *Sandhya Shanti Path*).
   - Audio player card with Saffron Play/Pause button, scrubber, `1x`/`3x`/`11x` repeat, `0.75x–1.25x` speed, Tanpura drone toggle, Temple Bell button, Audio-Only & Focus mode toggles, and Offline Save button.
   - Synchronized stanza list highlighting the currently chanted stanza softly with warm saffron edge and Devanagari / IAST / EN / HI toggles.
   - Smart Dusk Reminder card (`5:45`, `6:00`, `6:30`, `7:00 PM` presets, custom time picker, weekday pills).
4. **Vedic Purohit Directory Cards:**
   - Collapsible-by-default cards with `Expand all / Collapse all`, verified Veda Pathashala badge, collapsed `WhatsApp` + `Call` quick-action rail, and strictly **1** persistent header Share button per card (phone numbers redacted by default in shares).
5. **Festival Calendar & Overlay (`/festivals`):**
   - Clean Panchang table/card view showing New Delhi (IST) dates, Purnimanta + Amanta month labels, and a `Draft / Unverified` vs `Verified` status tag.
   - Ambient root overlay uses only gentle natural motifs (petals, soft light, pastel tint, minimalist kites) at `pointer-events: none` — never blocking taps or covering text.
6. **Admin Console (`admin.sutrasparsh.in` / `/admin`):**
   - Desktop-only calm operational dashboard with left sidebar, RBAC role indicator, KPI tiles, JSON CMS editors (Festivals & Sandhya Aarti), HTTPS audio probe status, and Import/Download JSON controls.

---

## 7. Motion & Micro-Interactions

- **Tactile Press Curve:** `cubic-bezier(0.22, 1, 0.36, 1)` (`200–260ms`) for card lift/press and modal entrance.
- **Button Press:** `translateY(3px)` with shadow thickness collapsing from `4px` to `1px` (`140ms ease`).
- **Shloka Switch:** Soft compositor-only opacity fade-in (`220–320ms`).
- **Toran Garlands:** Subtle wind sway animation with spring-like hover shift.
- **Accessibility Rule (Mandatory):** Always wrap motion under `@media (prefers-reduced-motion: reduce)` falling back to instant or gentle opacity fade (`0.15s`).

---

## 8. Accessibility, Sacred Etiquette & Anti-Patterns

### Always Do
- Maintain `>= 4.5:1` contrast (`>= 7:1` preferred on primary Devanagari verses and body copy).
- Keep all interactive targets `>= 42–44px` tall on touch screens.
- Support pinch-to-zoom (`width=device-width, initial-scale=1.0, viewport-fit=cover`).
- Use `lang="sa"` / `lang="hi"` attributes for Sanskrit and Hindi blocks.
- Mark decorative SVGs and garlands `aria-hidden="true"`.
- Show respectful, authentic Sanskrit/Hindi copy paired with clear English.

### Never Do
- **No neon gradients, dark glassmorphism blurs, or cold blue SaaS styling.**
- **No deity faces, sacred syllables (`ॐ`), or mantra text used as floating particle overlays.**
- **No paywalls, ads, popups, or upsells inside Sandhya Aarti or on initial Home arrival.**
- **No fabricated shlokas, unverified Panchang dates marked as final, or raw phone numbers leaked in public cards/shares.**
- **No cluttered toolbars** — keep top bar minimal and `Look Closer` inside the verse card/banner rather than crowding the global header.

---

## 9. Quick Prompt Template for Google Stitch

Paste this alongside `DESIGN.md` when generating new screens in Stitch:

> Design a responsive mobile + desktop screen for **SutraSparsh (सूत्रस्पर्श)** strictly following the attached `DESIGN.md`: warm Parchment Dawn handmade paper-cut aesthetic (`#F8EFDC` canvas, `#FFFAF0` cards with `22px` radius and crisp `4px` `#E6D3AC` cut edges), Deep Indigo scalloped header/bottom nav (`#27306B`), Saffron (`#F2A33A`) press-down CTAs, Vermilion (`#D9472B`) eyebrows, `Fraunces` display headings, `Noto Serif Devanagari` for Sanskrit verses, and `Plus Jakarta Sans` UI copy. Keep the screen calm, spacious, uncluttered, accessible, and free of neon gradients or generic SaaS boxes.
