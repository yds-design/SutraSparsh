# SutraSparsh Security Specification & Hardening Blueprint

## 1. Zero-Trust Attribute-Based Access Control (ABAC) Invariants

1. **Default-Deny Catch-All**: All paths without an explicit `allow` block are categorically rejected.
2. **Canonical Content Integrity**: Canonical scripture documents (`/content/{contentId}`) can only be written, updated, or deleted by verified administrative identities (`isAdmin()`). Seeker accounts have read-only access to active canonical verses.
3. **Split Collection User Data Isolation**: User profiles, bookmarks, reading history, and UI preferences are segmented into user-owned subcollections (`/users/{userId}/*`). Cross-user read or write access is mathematically denied.
4. **Identity & Ownership Spoofing Guard**: Incoming payloads for user subcollections must strictly match `request.auth.uid`. No user can set or overwrite another user's UID or owner fields.
5. **Path Variable Hardening (Anti-Poisoning)**: All document IDs must satisfy `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, length <= 128) to reject payload injection and DoS resource exhaustion.
6. **Temporal & Audit Immutability**:
   - `audit_logs` are append-only. Updates and deletions are blocked (`allow update, delete: if false`).
   - `history` logs are append-only.
   - Timestamps must be validated against `request.time` on mutations.
7. **Action-Based Update Restriction**: Updates must declare explicit allowed field diffs using `.affectedKeys().hasOnly([...])` to prevent shadow field injection.
8. **Verified Admin Mandate**: Admin operations require verified email token status (`request.auth.token.email_verified == true`) or registration in the trusted `/admins` directory.

---

## 2. The "Dirty Dozen" Penetration Test Payloads

| ID | Attack Vector / Scenario | Invariant Tested | Expected Result |
|---|---|---|---|
| **D1** | **Ghost Field Injection**: Adding `{ "isAdmin": true }` to `/users/{userId}/profile` update payload | Action-based key restriction (`affectedKeys().hasOnly`) | **403 PERMISSION_DENIED** |
| **D2** | **Cross-User IDOR Write**: User `auth_A` writes to `/users/auth_B/bookmarks/bm-1` | Relational ownership check (`request.auth.uid == userId`) | **403 PERMISSION_DENIED** |
| **D3** | **Unauthenticated Content Tampering**: Anonymous `POST /api/admin/content` without API key | Admin API authentication (`adminAuthMiddleware`) | **401 UNAUTHORIZED** |
| **D4** | **Document ID Poisoning**: Path ID containing `../../etc/passwd` or null bytes `%00` | Regex identifier boundary (`isValidId`) | **400 / 403 REJECTED** |
| **D5** | **Audit Log Mutation / Tampering**: `UPDATE /audit_logs/log-123` attempt | Immutable audit rule (`allow update: if false`) | **403 PERMISSION_DENIED** |
| **D6** | **XSS & Script Injection**: Submitting `<script>alert(1)</script>` or `onload=` in note/verse body | Automated payload sanitization (`Sanitizer.sanitize`) | **HTML Stripped & Sanitized** |
| **D7** | **Rate Limiting Exhaustion**: Sending 200 rapid search queries in 10 seconds | Sliding-window rate limiter (`rateLimiterMiddleware`) | **429 TOO MANY REQUESTS** |
| **D8** | **Oversized Payload Flooding**: Sending a 20MB JSON body to `/api/*` | Bounded body parser limit (10MB) | **413 PAYLOAD TOO LARGE** |
| **D9** | **Unverified Email Spoofing**: Admin action with `email_verified: false` | Verified token constraint (`email_verified == true`) | **403 PERMISSION_DENIED** |
| **D10** | **Timing Attack on Admin Key**: Side-channel measurement on API keys | Constant-time string comparison (`crypto.timingSafeEqual`) | **Timing Resistance Verified** |
| **D11** | **History Mutation**: Attempting to alter timestamp or duration on past reading history | History immutability gate (`allow update: if false`) | **403 PERMISSION_DENIED** |
| **D12** | **Error Stack Trace Leakage**: Triggering unexpected server exceptions | Masked API error response (`errorMiddleware`) | **Safe Error Code / Zero Leakage** |

---

## 3. Web Production Launch Security, Privacy & Anti-Spam Hardening (v1.0.6)

1. **Zero Client-Exposed API Secrets**:
   - All `BHASHINI_*` and Google Cloud Text-to-Speech credentials reside strictly in server environment variables and are never prefixed with `VITE_` or shipped in client bundles.
   - `POST /api/tts/bhashini/config` restricts updates exclusively to non-secret playback preferences (`defaultLanguage`, `defaultGender`, `pace`, `sampleRate`), rejecting credential overwrites from clients.
2. **Transport & HTTP Header Hardening (`server.ts`, `security-headers.middleware.ts`, `firebase.json`)**:
   - Production HTTPS enforcement via `trust proxy` and `x-forwarded-proto` redirection for non-localhost traffic.
   - Enforces `Strict-Transport-Security`, `Permissions-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Content-Security-Policy` (`frame-ancestors *` for embedded sanctuary preview and opt-in `https://www.googletagmanager.com`).
3. **Form & Synthesis Anti-Spam Controls (`src/utils/spamProtection.ts` & `src/api/routes/tts.routes.ts`)**:
   - Interactive community post, Purohit onboarding, Purohit review, and report forms include `sr-only` honeypot fields, sliding-window submission rate limiting, URL-spam thresholds, and accessible `role="alert"` error banners.
   - `POST /api/tts/synthesize` enforces a hard **1,000-character** input ceiling per request.
4. **Privacy Consent & Telemetry Gating (`consent.service.ts` & `analytics.service.ts`)**:
   - DPDP Act 2023 and GDPR explicit opt-in consent gate blocks GA4 script injection and custom events until `consentService.hasAnalyticsConsent()` evaluates `true`.
   - Dedicated `/privacy-policy` and `/terms` routes clearly document transient TTS processing and zero biometric voiceprint retention.

---

## 4. Pooja Directory Privacy, Contact Safety & Runtime Resilience (v1.0.7)

1. **DPDP Phone Redaction in Share Payloads (`src/utils/panditShare.ts`)**:
   - `buildPanditSharePayload` strips raw phone numbers by default unless a Purohit explicitly opts in via `contactPrefs.includePhoneInShare === true`.
   - Shared links use `?pandit=<id>` attribution without exposing personal contact details in Open Graph previews or copied text.
2. **Structured Data Telephone Redaction (`PanditServicesView.tsx`)**:
   - Public Schema.org JSON-LD omits raw `telephone` fields unless `contactPrefs.allowPublicListing === true`.
3. **PII-Free Local Event Telemetry (`src/utils/panditTelemetry.ts`)**:
   - Stores only anonymized event counts, card identifiers, view states, and attribution codes in a bounded ring buffer (`ss_pandit_events_v1`) with a 3-second rapid-tap cooldown to curb accidental spam.
   - Zero phone numbers, emails, or seeker personal identifiers are written to telemetry or check-in records (`ss_pandit_checkin_v1`).
4. **Contact Safety & Quiet Hours Guardrails (`PanditProfileCard.tsx`, `src/utils/whatsapp-deep-link.ts`)**:
   - Validates international E.164 numbers (`isValidWhatsAppPhone`), flags missing/unavailable contact targets with `aria-disabled`, shows quiet-hours IST confirmation before direct calls, and displays zero-deposit safety guidance.
   - Semantic `<a>` anchors are used for `tel:` and `https://wa.me/` intents (avoiding `window.open` sandbox failures).
5. **Dynamic-Import Resilience (`src/utils/lazyWithRetry.ts`, `ErrorBoundary.tsx`)**:
   - Wraps all 12 lazy-loaded routes and modals with a 350ms retry plus a single 10-second `sessionStorage`-guarded reload so stale module hashes after deploys recover cleanly without reload loops.

---

## 5. Progressive Web App (PWA) Service Worker & Cache Security (v1.0.8)

1. **Explicit Update Prompt & No Uncontrolled Reloads**:
   - Production Workbox service worker uses `registerType: 'prompt'` with `skipWaiting: false`, requiring explicit user confirmation via `SWUpdateToast` before `SKIP_WAITING` and `controllerchange` reload.
2. **Cache Isolation & Header Hardening (`server.ts`, `firebase.json`, `vercel.json`, `public/_headers`)**:
   - Service worker scripts (`/sw.js`, `/sw-notifications.js`, `/sw-pwa-media.js`, `/dev-sw.js`) and manifests (`/manifest.json`, `/manifest.webmanifest`, `/site.webmanifest`) are served with `Cache-Control: no-cache, no-store, must-revalidate` so stale workers or manifests can never pin outdated security policies.
   - `navigateFallbackDenylist: [/^\/api\//]` ensures API endpoints are never intercepted by the SPA HTML fallback.
3. **Preview Runtime Hygiene**:
   - In non-production HMR-disabled preview sessions (`devOptions.enabled: false`), `useSWUpdate.ts` unregisters stale dev service workers and clears `workbox-precache*` / `sutrasparsh-pages*` caches; `server.ts` serves a self-unregistering `/dev-sw.js` stub in dev mode.
4. **Offline Audio & Storage Safety**:
   - User-downloaded packs live in the dedicated `sutrasparsh-audio-v1` bucket and structured state in `sutrasparsh-pwa-db` (IndexedDB), preserving zero secrets and zero PII.

---

## 6. Sandhya Aarti, Festival Overlay & Multi-Domain Hardening (v1.0.9)

1. **External Audio URL Validation (`src/utils/sandhyaAartiEngine.ts`)**:
   - `isSafeAudioUrl` permits only `https:`, same-origin relative paths (rejecting protocol-relative `//`), or empty strings (which safely trigger Guided Sacred Chanting). Rejects `http:`, `javascript:`, and malformed URLs.
2. **Static JSON CMS Integrity & Cache Hygiene**:
   - `/festival-config.json`, `/festivals-*.json`, and `/sandhya-aarti-catalog.json` are served with `Content-Type: application/json; charset=utf-8` and `Cache-Control: no-cache, no-store, must-revalidate` across `server.ts`, `firebase.json`, `vercel.json`, and `public/_headers`.
   - Missing `/festivals-<year>.json` files return HTTP `404` JSON instead of SPA `index.html`.
   - Imported CMS JSON payloads are schema-validated before preview or export (`validateAartiCatalog`, festival config/calendar validation).
3. **Domain & RBAC Isolation (`src/config/domains.ts`, `src/services/admin-auth.service.ts`)**:
   - Both `admin.sutrasparsh.in` and `admin.sutrasparsh.com` (plus `/admin`) enforce `noindex, nofollow`, Firebase Auth + allowlist checks, and 6-role RBAC covering `festivals` and `sandhya-aarti`.
4. **Root Security Policy**: See [`../SECURITY.md`](../SECURITY.md) for supported versions and vulnerability disclosure procedures.



