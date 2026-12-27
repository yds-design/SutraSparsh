# Tooltip Stacking Audit & Paper-Cut Daily Shloka Transitions

**Release:** `v1.0.11`  
**Date:** 2026-12-27  
**Domains:** `https://sutrasparsh.in` (India) · `https://sutrasparsh.com` (Global Canonical) · `admin.sutrasparsh.in` / `admin.sutrasparsh.com` (Protected Admin, `noindex`)

---

## 1. Hidden Hover Tooltip Bug — Root Cause & Global Audit

### Root Cause
On the Daily Shloka card (`src/components/PaperCutHomeView.tsx`), hovering the **Look closer** (`Sparkles`) button popped its `.pc-mobile-tip::after` tooltip (`z-index: 30`) directly behind the saffron **Listen** button and **Timer** button on the row above:
1. `.pc-chip:hover` applies `transform: translateY(-1px)`, creating a stacking context at `z-index: auto` (`0`) that trapped `::after`'s `z-index: 30`.
2. The **Listen** button carried a resting `relative z-10`, painting it strictly above the **Look closer** tooltip.
3. The shloka card inner wrapper used `overflow-hidden`, risking vertical clipping of tooltips along card edges.
4. `.pc-mobile-tip` was scoped to `@media (max-width: 639px)`, leaving `640px–1023px` viewports (where `hidden lg:inline` hides button text) without hover tooltips.

### Application-Wide Audit & Fixes

| Component / File | Finding | Fix Applied |
| --- | --- | --- |
| `src/styles/paper-cut.css` | `.pc-mobile-tip` lacked host `z-index` on hover/focus and stopped at `639px` | Widened to `@media (max-width: 1023px)`, added `z-index: 60 !important` on `:hover` / `:focus-visible`, raised `::after` to `z-index: 70`, bumped font size to `12px` with subtle scale pop-in |
| `src/components/PaperCutHomeView.tsx` | Inner card wrapper used `overflow-hidden`; Listen button used static `z-10`; rows lacked hover elevation | Changed wrapper to `overflow-x-clip`, lowered Listen button resting z-index to `z-[1]`, added `relative hover:z-40 focus-within:z-40` on both bottom action rows |
| `src/components/VerseCardToolbar.tsx` | `Smaller` / `Larger` `.pc-mobile-tip` buttons sat inside a flat toolbar | Added `relative hover:z-50 focus-within:z-50` on `#hero-shloka-toolbar` |
| `src/components/TtsAvailabilityIndicator.tsx` | Latency bar hover tooltip used `z-20` with no host elevation on hover | Added `hover:z-50` on the bar wrapper and `z-50` on the tooltip |
| `src/components/services/PanditTrustBadges.tsx` | Uses `FloatingPopoverPortal` (portaled to `document.body`) | Verified immune to `overflow-hidden` and sibling stacking contexts |

---

## 2. 2D Paper-Cut Daily Shloka Fade-In & Scale Transitions

Enhanced GPU-composited (`transform`, `opacity` only) transitions in `src/styles/paper-cut.css` triggered whenever `dailyWisdom.id` or `dateOffset` changes:

| Class | Keyframes | Motion Spec | Purpose |
| --- | --- | --- | --- |
| `.pc-shloka-fade-in` | `pcShlokaFadeIn` | `opacity: 0 → 1`, `translate3d(0, 10px, 0) scale(0.955) → 0 scale(1)`, `520ms cubic-bezier(0.22, 1, 0.36, 1)` | Contemplative vertical paper-sheet settle |
| `.pc-slide-next` | `pcSlideNextIn` | `opacity: 0 → 1`, `translate3d(20px, 6px, 0) scale(0.965) rotate(0.55deg) → rest`, `480ms cubic-bezier(0.22, 1, 0.36, 1)` | Tactile next-shloka cut-paper slide + subtle tilt settle |
| `.pc-slide-prev` | `pcSlidePrevIn` | `opacity: 0 → 1`, `translate3d(-20px, 6px, 0) scale(0.965) rotate(-0.55deg) → rest`, `480ms cubic-bezier(0.22, 1, 0.36, 1)` | Tactile previous-shloka cut-paper slide + subtle tilt settle |
| `@media (prefers-reduced-motion: reduce)` | `pcReducedFadeIn` | `opacity: 0 → 1` (`150ms`), `transform: none !important` | Accessible fallback for motion-sensitive readers |

---

## 3. Automated Verification & SEO/Domain Coverage

- Automated suite: `npx tsx src/testing/tooltip-and-shloka-animation.test.ts`
- All existing suites remain green, including `mobile-footer-toolbar.test.ts`, `paper-cut-ui-ux.test.ts`, `brahma-muhurta-and-transitions.test.ts`, `seo-compliance.test.ts`, `admin-firebase-auth.test.ts`, and `web-compliance-19pt.test.ts`.
- Public/Admin domain protections (`sutrasparsh.in`, `sutrasparsh.com`, `admin.sutrasparsh.in` / `admin.sutrasparsh.com` HTTP `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`, host-aware canonicals, `hreflang`, `robots.txt`, `sitemap.xml`, `llms.txt`) remain enforced; see [`docs/SEO_GEO_DOMAINS.md`](SEO_GEO_DOMAINS.md).
