# Domains, SEO, GEO & Metadata Architecture

## Domain Topology
| Domain | Role | Indexing Policy |
| --- | --- | --- |
| `https://sutrasparsh.in` | Primary Indian public sanctuary | Indexed (`hreflang="en-IN"`, `hi-IN`, `sa-IN`) |
| `https://sutrasparsh.com` | Global canonical public sanctuary | Indexed (`x-default`, `en`, `hi`, `sa`) |
| `https://admin.sutrasparsh.in` | Protected Admin Console (India) | `noindex, nofollow`, disallowed in `robots.txt`, Firebase Auth + Allowlist |
| `https://admin.sutrasparsh.com` | Protected Admin Console (Global) | `noindex, nofollow`, disallowed in `robots.txt`, Firebase Auth + Allowlist |

All host routing is centralized in `src/config/domains.ts` (`isAdminHostname`, `isIndianDomain`, `getPublicBaseUrl`, `getAdminBaseUrl`, `buildPublicUrl`).

## SEO & Social Metadata
- **`index.html`**:
  - Branded `<title>`, `<meta name="description">`, Open Graph (`og:*`), and Twitter/X (`twitter:*`) cards.
  - `hreflang` alternates connecting `sutrasparsh.com` and `sutrasparsh.in` across English, Hindi, and Sanskrit.
  - Schema.org JSON-LD `@graph` (`WebSite`, `Organization` with `sameAs: ["https://sutrasparsh.in/"]` and `areaServed: ["IN", "Global"]`, `WebApplication` including Panchang-Driven Festival Overlay & Sandhya Aarti Evening Sanctuary, and `BreadcrumbList` including `/festivals` and `/sandhya-aarti`).
  - `<noscript>` navigation links include `/festivals` and `/sandhya-aarti`.
- **`src/components/DynamicMetadata.tsx`**:
  - Dynamically updates title, description, host-aware canonical URL (`sutrasparsh.in` on Indian hosts, `sutrasparsh.com` globally, preserving preview origins), OG/Twitter cards, JSON-LD, GEO tags, and bidirectional `hreflang` alternates (`x-default`, `en`, `hi`, `sa`, `en-IN`, `hi-IN`, `sa-IN`) per route.
  - Enforces `robots="noindex, nofollow"` on admin and 404 routes.
- **`server.ts`**:
  - Emits HTTP `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet` on `admin.sutrasparsh.in`, `admin.sutrasparsh.com`, `admin.*`, `/admin`, and `/admin/*`.

## GEO (Geographical & Generative Engine Optimization)
- **Regional Meta Tags** (present in both `index.html` and `DynamicMetadata.tsx`):
  - `geo.region`: `IN-DL`
  - `geo.placename`: `New Delhi, India`
  - `geo.position`: `28.6139;77.2090`
  - `ICBM`: `28.6139, 77.2090`
  - `language`: `en, hi, sa`
- **`public/llms.txt`**: Clean, structured overview for generative search engines listing public scripture pages, `/festivals`, `/festival-config.json`, `/festivals-2027.json`, `/sandhya-aarti`, all 4 Aarti slugs, and `/sandhya-aarti-catalog.json` (never exposing private admin endpoints).

## Hosting & Cache Policy
Configured identically across `server.ts`, `firebase.json`, `vercel.json`, `public/_headers`, and `vite.config.ts`:
- `/festival-config.json`, `/festivals-*.json`, and `/sandhya-aarti-catalog.json`: `Content-Type: application/json; charset=utf-8` and `Cache-Control: no-cache, no-store, must-revalidate`. Workbox uses `NetworkFirst` (`sutrasparsh-festivals-v1`, `sutrasparsh-aarti-v1`) and excludes them from precaching so uploaded edits apply immediately.
- Missing `/festivals-<year>.json` files return HTTP `404` JSON instead of SPA `index.html`.
- `/robots.txt` allows `/festivals`, `/festival-config.json`, `/festivals-*.json`, `/sandhya-aarti`, `/sandhya-aarti-catalog.json`, and `/llms.txt` while blocking `/admin` and `/api/`.
- `/sitemap.xml` includes `/festivals`, `/sandhya-aarti`, and all 4 `/sandhya-aarti/<slug>` routes with regional `.in` `hreflang` alternates.

## Verification
- `npm run test:aarti`: Validates Sandhya Aarti catalog, sync engine, reminders, KPIs, URLs, SEO/GEO entries, and docs.
- `npm run test:seo`: Validates `index.html`, `metadata.json`, JSON-LD, `robots.txt`, and `sitemap.xml`.
- `npm run test:festival`: Validates Festival Overlay engine, sacred-content rules, domain helpers, `llms.txt`, and JSON configs.
- `npm run test:admin-auth`: Validates `/admin` and `admin.sutrasparsh.*` protection.
- `npx tsx src/testing/mobile-footer-toolbar.test.ts`: Validates Mobile Footer & SSOT `VerseCardToolbar` BRD/FRD invariants, contrast, safe-area insets, and `sutrasparsh.in` / `admin.sutrasparsh.in` SEO protections.
- Mobile UI/UX blueprint: See [`docs/MOBILE_UI_FOOTER_OPTIMIZATION_BRD_FRD.md`](MOBILE_UI_FOOTER_OPTIMIZATION_BRD_FRD.md).
