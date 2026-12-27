# SutraSparsh Responsive Header Fix & SEO/GEO Optimization — Implementation Doc

**Domains:** `sutrasparsh.in` (India), `sutrasparsh.com` (Global Canonical), `admin.sutrasparsh.in` / `admin.sutrasparsh.com` (Protected Admin Console)  
**Version:** `1.0.12`  
**Date:** December 27, 2026

---

## 1. Root Cause Analysis

Visual audit of the mobile/tablet header (e.g., *Madhyahna* mood state) showed horizontal overflow caused by:

1. **Consumer Header (`src/components/Header.tsx`)**:
   - `#btn-header-mood` rendered a full text label (`Madhyahna` on mobile, `Auto · Madhyahna` on `sm+`), consuming ~125–145px.
   - `#btn-drone-soundscape` rendered `Tanpura` / `Tanpura On` starting at `sm:` (`640px`), consuming ~100px on tablet.
   - All 6 center navigation buttons (`Home`, `Explore`, `Jap`, `Search`, `Satsang`, `Pooja`) rendered full Devanagari + English text labels starting at `md:` (`768px`), pushing total width to ~964px on a `768px` tablet.
   - Together, these pushed `#btn-header-signin` / `#btn-open-sadhaka-profile` under the right viewport edge / scrollbar.

2. **Admin Header (`src/admin/components/AdminHeader.tsx`)**:
   - Fixed `1.5rem` horizontal padding with wide non-collapsing badges (`Platform Gateway • FIREBASE SECURED`, email + role pill, `Command Palette ⌘K`, `Switch Role`, `Audit`, `Sign Out`, `sutrasparsh.com`).
   - Hardcoded `sutrasparsh.com` instead of resolving `sutrasparsh.in` on `admin.sutrasparsh.in`.

---

## 2. Implemented Breakpoint Matrix

### Consumer Portal (`Header.tsx` — `sutrasparsh.in` / `sutrasparsh.com`)

| Element | `< 640px` (Mobile) | `640px – 767px` (Large Mobile) | `768px – 1023px` (Tablet) | `1024px – 1279px` (Laptop) | `>= 1280px` (Desktop) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Brand (`SutraSparsh`) | Visible (`32px` logo) | Visible (`40px` logo) | Visible (`40px` logo) | Visible (`40px` logo) | Visible (`44px` logo) |
| Center `<nav>` Devanagari Glyphs (`अ ग ॐ ख स प`) | Bottom nav | Bottom nav | **Visible (glyphs only, `lang="sa"`)** | Visible (glyph + label) | Visible (glyph + label) |
| Mood Button (`#btn-header-mood`) | **Icon Only** (dot + sun/moon) | **Icon Only** | **Icon Only** | Dot + icon + mood name | Dot + icon + `Mood: Auto · <name>` |
| Tanpura Button (`#btn-drone-soundscape`) | **Icon Only** | **Icon Only** | **Icon Only** | Icon + `Tanpura` | Icon + `Tanpura` / `Tanpura On` |
| Settings (`#tab-preferences`) | Bottom nav | Bottom nav | Icon only | Icon only | Icon only |
| Sign In (`#btn-header-signin`) | **Icon Pill (100% visible)** | **Full `Sign In` Pill** | **Full `Sign In` Pill** | **Full `Sign In` Pill** | **Full `Sign In` Pill** |
| Signed-in Profile (`#btn-open-sadhaka-profile`) | **Avatar Pill (100% visible)** | **Avatar Pill** | **Avatar Pill** | Avatar + first name | Avatar + first name |
| Sync Refresh (`#firestore-sync-indicator`) | Hidden | Hidden | Hidden | Visible | Visible |
| Sādhaka Flag Pill | Hidden | Hidden | Hidden | Hidden | Visible |
| Admin Console Shortcut | Hidden | Hidden | Hidden | Hidden | Visible |

- Outer `<header>` uses `overflow-x-clip max-w-full` (safe since `Header.tsx` has no dropdown menus or upward tooltips).
- Every icon-only control carries descriptive `aria-label`, `title`, and `.pc-touch-target` (`>= 44×44px` WCAG 2.1 AA hit area).

### Admin Console (`AdminHeader.tsx` — `admin.sutrasparsh.in` / `admin.sutrasparsh.com`)

- Mobile `< 640px`: compact `Admin` + emerald status dot, icon-only Command Palette, Switch Role, Audit, Sign Out, and host-aware external link (no `overflow-hidden` so the RBAC dropdown never clips).
- Tablet `640px – 1023px`: `Platform Gateway`, role badge pill, icon-only utility buttons, and host-aware `sutrasparsh.in` / `sutrasparsh.com` switch button.
- Desktop `>= 1024px`: full `FIREBASE SECURED` badge, email (`xl:`), role pill, labeled `Command Palette` (`⌘K` on `xl:`), `Switch Role`, `Audit`, `Sign Out`, and host-aware domain link.

---

## 3. Technical SEO, GEO & Multi-Domain Protection

| File | Update |
| :--- | :--- |
| `src/admin/SutraSparshAdminApp.tsx` | Renders `<DynamicMetadata robots="noindex, nofollow, noarchive, nosnippet" />` on both auth gate and authenticated console views. |
| `src/components/DynamicMetadata.tsx` | Sets host-aware `og:locale` (`en_IN` on `.in`, `en_US` on `.com`) and skips emitting public `hreflang` alternates when `robots` includes `noindex`. Preserves `geo.region`, `geo.placename`, `geo.position`, `ICBM`. |
| `server.ts` | Serves strict `User-agent: *\nDisallow: /` + `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet` on `/robots.txt` for `admin.sutrasparsh.*` hosts; serves `.in`-rewritten `Host:` & `Sitemap:` directives on `sutrasparsh.in`. |
| `index.html` | Added `og:locale:alternate` `en_IN` and Schema.org `Organization.contactPoint` (`your.daily.shloka@gmail.com`, `areaServed: ["IN","US","GB","CA","AU"]`, `availableLanguage: ["en","hi","sa"]`). |
| `public/sitemap.xml` | Added bidirectional `en-IN`/`hi-IN`/`sa-IN` alternates and `2026-12-27` `lastmod` on `explore`, `yoga-sutras`, `upanishads`, `vedic-chants`, `my-journey`, `privacy-policy`, and `terms`. |
| `public/llms.txt` | Documented responsive header architecture across public and admin hosts and strict host-aware `robots.txt` exclusion. |

---

## 4. Verification

Automated contract checks live in `src/testing/responsive-header-geo.test.ts` and are executed alongside all existing suites, `tsc --noEmit`, and production Vite compilation.
