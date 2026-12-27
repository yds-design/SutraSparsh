# SutraSparsh Mobile UI/UX & Footer Optimization — 360° BRD, FRD & Implementation Blueprint

**Version:** 1.0.0  
**Release:** `v1.0.10`  
**Date:** 2026-12-27  
**Domains:** `https://sutrasparsh.in` (India) · `https://sutrasparsh.com` (Global Canonical) · `admin.sutrasparsh.in` / `admin.sutrasparsh.com` (Protected Admin, `noindex`)

---

## 1. Executive Summary & Architectural Mandate

Audits across mobile Android and web viewports (`320px–412px`) identified two high-impact regressions:

1. **Global Footer & Bottom Navigation Stacking (`#main-app-footer`)**: Single-column mobile link stacking under *DISCOVER & RITUALS*, stacked CTA buttons, multi-row legal metadata, and generous bottom padding pushed total footer height beyond `420px`, crowding the floating bottom dock (`Today`, `Explore`, `Jap`, `Pooja`, `Saved`).
2. **Verse Card Header & Action Toolbar Collapse (`PaperCutHomeView.tsx`)**: The discourse title truncated mid-word while duplicating `Copy` and `Bookmark`/`Save` icon buttons across the header, toolbar, and bottom action row. On `320px–390px` screens, rigid inline widths risked horizontal clipping on the font scaler and day stepper.

### Mandate ("Unslop UI")
- Enforce `document.documentElement.scrollWidth <= window.innerWidth` across `320px ≤ W ≤ 430px`.
- Establish a **Single Source of Truth (SSOT)** for contextual `Copy` and `Save`/`Bookmark` actions inside `src/components/VerseCardToolbar.tsx`.
- Reduce mobile footer height (excluding `env(safe-area-inset-bottom)`) to **≤ 240px** (>40% reduction vs. legacy ~420px+ baseline).
- Maintain **WCAG 2.1 AA** touch target envelopes (`≥ 44×44px` via `.pc-touch-target` / `.pc-touch-target-y` hit-area expansion) and high contrast on warm parchment (`#fffaf0` / `#f8efdc`) and dark (`#17121f` / `#241c33`) surfaces.

---

## 2. Visual Diagnostic Audit & Remediation

| Component | Prior Defect | Implemented Fix | File(s) |
| --- | --- | --- | --- |
| **Footer Brand & CTAs** | Stacked full-width CTAs, oversized logo/padding | `32px` logo + `SutraSparsh` + `सूत्रस्पर्श` single flex row; prayer tagline immediately beneath; 2-col balanced CTA grid (`grid-cols-2 max-[359px]:grid-cols-1`) | `src/App.tsx` |
| **Footer Discover & Rituals** | 5 links stacked in 1 tall column (`220px+`) | `contents md:block` / `grid grid-cols-2 gap-x-3 gap-y-0.5` flows all 5 mobile links into 3 tight rows (`~80px` total) while keeping 3 semantic `<nav>` columns on desktop | `src/App.tsx` |
| **Footer Legal & Contact** | 4–5 loose centered rows | Consolidated 2 centered dot-separated lines (`text-[11px] leading-tight`): `© 2026–2027 SutraSparsh · All rights reserved.` and `Privacy Policy · Terms · Cookies · your.daily.shloka@gmail.com` | `src/App.tsx` |
| **Footer Safe-Area Inset** | Hardcoded `pb-[calc(88px+...)]` excess dead space | `pb-[calc(74px+env(safe-area-inset-bottom,16px))]` + compact `16px` mobile `.pc-toran-footer-strip` (`44px` on `sm+`) | `src/App.tsx`, `src/styles/paper-cut.css`, `src/components/MobileBottomNav.tsx` |
| **Verse Card Header** | Mid-word truncation + duplicate mobile Copy/Bookmark icons | Eyebrow header exclusively renders metadata with `flex-1 min-w-0 line-clamp-2 sm:line-clamp-1 break-words` | `src/components/PaperCutHomeView.tsx` |
| **Verse Card Action Toolbar** | Duplicate Copy/Save buttons + tight single-row clipping on 360px | Extracted `VerseCardToolbar.tsx`: Row 1 `[Copy][Save]` (`flex-1 min-w-0 h-9`), Row 2 `[- A/A+/A++ +]` left + `[< Today/+3d >]` (`font-mono tabular-nums`) right on `< 640px`; single unified row on `sm+`. Removed duplicate bottom `Heart/Save` button | `src/components/VerseCardToolbar.tsx`, `src/components/PaperCutHomeView.tsx` |
| **Grid `VerseCard.tsx`** | Metadata/title could push card width on small viewports | Added `w-full max-w-full overflow-hidden`, `min-w-0 flex-1`, `break-words`, and `.pc-touch-target` | `src/components/VerseCard.tsx` |

---

## 3. Business & Functional Requirements Coverage

- **BR-01 (Content-to-Chrome Ratio):** Mobile footer chrome height compressed to `≤ 240px` above the dynamic nav inset; `py-1.5` tightened dock overlay.
- **BR-02 (Zero Horizontal Overflow):** `w-full max-w-full`, `overflow-x-clip` / `overflow-hidden`, `flex-wrap` on primary audio row, zero rigid button widths (`w-28`/`min-w-[120px]`).
- **BR-03 (De-duplicated Actions / SSOT):** Exactly **one** `Copy` (`#hero-shloka-copy-share-btn`) and **one** `Save`/`Bookmark` (`#hero-shloka-bookmark-btn`) button inside `PaperCutHomeView` via `VerseCardToolbar`.
- **BR-04 (Brand Identity & Trust Signals):** Preserves SutraSparsh logo, Devanagari badge (`सूत्रस्पर्श`), Sanskrit blessing (`सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः`), Google Play link, Account CTA, and `your.daily.shloka@gmail.com`.
- **BR-05 (Accessibility & Touch Ergonomics):** `.pc-touch-target` / `.pc-touch-target-y` maintain `≥ 44×44px` hit envelopes without bloating visual row heights; `--pc-soft` darkened from `#66584d` to `#4a3f37` (`9.81:1` on `#fffaf0`, `8.93:1` on `#f8efdc`).
- **FR-F01..FR-F04:** Implemented verbatim in `src/App.tsx` and `src/styles/paper-cut.css`.
- **FR-V01..FR-V04:** Implemented verbatim in `src/components/VerseCardToolbar.tsx`, `src/components/PaperCutHomeView.tsx`, and `src/components/VerseCard.tsx`.

---

## 4. Responsive Tailwind Overflow-Protection Breakdown

| Utility Pattern | Mechanism | Prevents |
| --- | --- | --- |
| `w-full max-w-full overflow-x-clip` on `<footer>` | Caps footer at viewport width without breaking decorative drop shadows | Horizontal scrollbar triggers on `320px` |
| `w-full max-w-full overflow-hidden` on shloka card inner wrapper & `VerseCard` | Contains child rows strictly inside the rounded card frame (while preserving `.pc-stack::before` behind the outer frame) | Child button clipping or card border tearing |
| `flex-1 min-w-0` + `line-clamp-2 sm:line-clamp-1 break-words` | Lets flexbox shrink title wrapper below its intrinsic content width | Mid-word forced ellipsis & pushing sibling controls off-screen |
| `contents md:block` / `contents md:flex` inside `grid-cols-2 md:grid-cols-3` | Flattens 3 semantic desktop `<nav>` groups into a single 2-column mobile CSS Grid | Single-column 5-row vertical stack bloat |
| `max-[359px]:w-6 max-[359px]:px-1` & `max-[359px]:grid-cols-1` | Extra-small mobile safety valve below `360px` | Overflow on `320px` iPhone SE v1 viewports |
| `font-mono tabular-nums` on day stepper | Fixed digit widths during `Today` → `+3d` → `-12d` updates | Horizontal layout shift (CLS) |
| `padding-bottom: calc(74px + env(safe-area-inset-bottom, 16px))` | Clears floating bottom dock + Android gesture bar / iOS Home indicator dynamically | Dead parchment band or obscured legal links |

---

## 5. Responsive Breakpoint Matrix

| Viewport Tier | Width | Footer Layout | Verse Card Toolbar (`VerseCardToolbar`) | Font Scaler |
| --- | --- | --- | --- | --- |
| Extra Small | `320px–359px` | 1-col stacked CTAs, 2-col links, 2-row centered legal | 2 rows: `[Copy][Save]` then `[- A +]` & `[< +3d >]` (compact widths) | `34px` container / `28px` buttons |
| Standard Mobile | `360px–479px` | 2-col CTAs, 2-col links, 2-row centered legal | 2 rows: `[Copy][Save]` then `[- A +]` & `[< +3d >]` | `34px` container / `28px` buttons |
| Large Mobile | `480px–639px` | 2-col CTAs, 2-col links, 2-row centered legal | 2 balanced rows spanning `100%` inner width | `34px` container / `28px` buttons |
| Tablet / Desktop | `≥ 640px` | 3-col semantic `<nav>` directory, inline CTAs & legal (`lg:`) | Single unified row (`flex-row justify-between`) | `38px` container / `32px` buttons |

---

## 6. Verification Test Plan (`320px`, `360px`, `375px`, `390px`, `412px`)

1. **Zero Horizontal Overflow Invariant:** At each width (`320px`, `360px`, `375px`, `390px`, `412px`), assert `document.documentElement.scrollWidth <= window.innerWidth === true`. Test both idle and active-audio states (with the `Stop` button visible).
2. **Footer Height Measurement:** At `360px` width (with `env(safe-area-inset-bottom)` mocked to `0px` and excluding the floating dock overlay), measure `#main-app-footer` visual content height (`≤ 240px` target).
3. **SSOT Duplicate Action Check:** Confirm `#hero-shloka-copy-share-btn` and `#hero-shloka-bookmark-btn` each appear **exactly once** inside `#hero-shloka-card`. Verify tapping `Copy` shows `"Copied"` + toast and tapping `Save` toggles `aria-pressed`, `localStorage`, and the `MobileBottomNav` `Saved` badge counter.
4. **Touch Target Ergonomics:** Confirm `.pc-touch-target` / `.pc-touch-target-y` produce `≥ 44×44px` interactive hit boxes on every toolbar button, footer link, and CTA via Chrome DevTools Accessibility tree / Lighthouse.
5. **Safe-Area Inset Check:** Verify on Android Chrome (gesture pill & 3-button nav), TWA, and iOS Safari standalone PWA that footer links clear `#mobile-bottom-navigation`.
6. **Contrast Check:** Confirm parchment light mode (`#fffaf0` / `#f8efdc`) body text `--pc-ink` (`#2a1f3d`) ≈ `14.8:1`, `--pc-soft` (`#4a3f37`) ≈ `9.8:1` (`8.9:1` on paper), and dark mode `#f6efe2` on `#241c33` exceeds `12:1`.
7. **Automated Suites:**
   - `npx tsx src/testing/mobile-footer-toolbar.test.ts`
   - `npx tsx src/testing/paper-cut-ui-ux.test.ts`
   - `npx tsx src/testing/verse-quick-actions.test.ts`
   - `npx tsx src/testing/seo-compliance.test.ts`
   - `npx tsx src/testing/admin-firebase-auth.test.ts`
   - `npx tsx src/testing/web-compliance-19pt.test.ts`
