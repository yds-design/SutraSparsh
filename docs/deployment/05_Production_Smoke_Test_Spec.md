# 05. Production Smoke Test Specification (M20.4)

## 1. Overview
Production Smoke Tests execute immediately after container deployment and CDN cache warming to verify that all live infrastructure components respond accurately.

---

## 2. Test Matrix

| Subsystem | Target Endpoint / Action | Success Criteria | Threshold |
| :--- | :--- | :--- | :--- |
| **API** | `GET /api/health/ready` & `/api/version` | Returns `200 OK`, current deployed version (`v1.0.9` release line), zero downtime | < 50ms |
| **Authentication** | Timing-Safe Secret Key Validation | Valid key accepted, bad key returns 401 in constant time | < 10ms |
| **Search** | `GET /api/content/search?q=dharma` | Inverted index match with autocomplete prefix support | < 50ms (P95) |
| **Content** | `GET /api/content/BG_02_47` | 100% Devanagari Unicode preservation & audio metadata | < 30ms (P95) |
| **Importer** | Ingestion pipeline dry-run probe | Schema normalizers active; batch workers ready | < 100ms |
| **Admin** | `GET /api/admin/audit-logs` | Immutable audit trail queryable; operational telemetry 200 OK | < 50ms |
| **Pooja Deep-Link** | `GET /?tab=services&pandit=<id>` | Returns `200 OK`, auto-expands target Pandit Ji card, renders exactly 1 header Share button per card, zero console errors | < 1500ms LCP |
| **Privacy & Legal** | `GET /privacy-policy` & `/terms` | Returns `200 OK` with HSTS/CSP/Permissions-Policy headers and DPDP/GDPR disclosures | < 200ms |
| **Lazy Route Load** | Navigate Home → Pooja (`#tab-services`) | All 6 Pandit Ji cards render via `lazyWithRetry` with zero dynamic-import failures | < 1000ms |
| **PWA Service Worker** | `GET /sw.js`, `/sw-pwa-media.js`, `/sw-notifications.js` | Returns `200 OK` with `Cache-Control: no-cache, no-store, must-revalidate` and `Service-Worker-Allowed: /` | < 100ms |
| **PWA Manifests** | `GET /site.webmanifest`, `/manifest.webmanifest`, `/manifest.json` | Returns `200 OK`, `Content-Type: application/manifest+json; charset=utf-8`, `no-cache`, valid `192/512/maskable` icons | < 100ms |
| **Sandhya Aarti** | `GET /sandhya-aarti` & `/sandhya-aarti/ganga-aarti` | Returns `200 OK`, renders all 4 published Aartis, Play advances guided chanting, `375×812` zero overflow | < 1500ms LCP |
| **Aarti Catalog JSON** | `GET /sandhya-aarti-catalog.json` | Returns `200 OK`, `application/json`, `no-cache, no-store, must-revalidate`, valid schema | < 100ms |
| **Festivals & JSON** | `GET /festivals`, `/festival-config.json`, `/festivals-2027.json` | `200 OK` (`no-cache` JSON); missing `/festivals-2099.json` returns HTTP `404` JSON | < 200ms |
| **GEO & Crawlers** | `GET /llms.txt`, `/robots.txt`, `/sitemap.xml` | `200 OK`, lists `/sandhya-aarti` and `/festivals` with `sutrasparsh.in` `hreflang` alternates | < 100ms |
| **Domain Separation** | `Host: sutrasparsh.in` & `Host: admin.sutrasparsh.in` | Both return `200 OK`; admin host renders `noindex, nofollow` and Firebase Auth gate | < 200ms |

