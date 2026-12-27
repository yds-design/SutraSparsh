# SutraSparsh — Phase-Wise Architecture & Status Report

**Document Version:** 2.3.0 (`v1.0.9`)  
**Status:** All Phases 1–36 Completed & Production-Certified ✅  
**Active Production Governance:** Phase 1 Lockdown Active (Free, Pure Sanctuary on all client devices including Sandhya Aarti; Phase 2 Monetization dynamically controllable via Admin Console)  
**Verification Level:** 5 GitHub Actions Workflows, 28 `npm test` Commands + Auxiliary Suites, 60/60 Sandhya Aarti, 55/55 Festival Overlay, 34/34 PWA Compliance, 92/92 Pandit Services, 39/39 19-Point Web Compliance Audit  

---

## 1. Executive Master Phase & Milestone Matrix

| Phase | Domain | Milestones | Primary Deliverables | Status | Gate Result |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **Phase 1** | Foundation & Project Setup | M0.1 – M0.7 | TypeScript, Express 5, React 19, Tailwind, Vite, Firebase setup | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 2** | Importer Core | M1.1 – M3.6 | Source collection, canonical normalization, schema validation | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 3** | Firestore Persistence | M4.1 – M5.7 | Firestore connection, document models, audit job persistence | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 4** | Reliability & Recovery | M6.1 – M7.7 | Exponential backoff, jitter retry, resume failed import jobs | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 5** | Production Importer | M8.1 – M8.8 | Hardened ingestion pipeline, idempotency, audit trail, 104+ test specs | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 6** | Backend API Integration | M9.1 – M9.5 | Express 5 REST API, rate limiter, security headers, 41 API tests | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 7** | Frontend & Core Experience | M10.1 – M11.4 | 4 Sacred themes, Devanagari reader, Paninian roots, Web Audio | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 8** | Search & Discovery | M12.1 – M12.6 | Sanskrit transliteration search (Devanagari/IAST/Eng), sub-15ms lookups | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 9** | User & Personalization | M13.1 – M14.6 | Seeker profiles, streaks, bookmarks, Wisdom Journal, Brahma Muhurta | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 10**| Administration & Operations | M15.1 – M16.6 | Scripture publisher, import manager, telemetry, health alerts | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 11**| Production Hardening | M17.1 – M18.7 | Security audit, RBAC, XSS sanitization, query caching, load testing | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 12**| Quality Assurance | M19.1 – M19.8 | Master E2E testing matrix, 5 mandatory release gates | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 13**| Deployment Infrastructure | M20.1 – M20.4 | Dev/Staging/Prod separation, CI/CD pipeline, smoke tests | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 14**| Release Candidate & Launch | M21.1 – M22.6 | Feature freeze, regression suite, backup/DR, Release Notes v1.0.0 | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 15**| Post-Launch Stabilization | M23.1 – M24.7 | Telemetry monitoring, data reconciliation, operational runbooks | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 16**| Monetization Foundation | M25.1 – M25.5 | Tier matrices (Seeker, Sādhaka, Rishi), Gurudakshina, Ashram waivers | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 17**| Billing & Payment Gateway | M26.1 – M27.3 | Unified billing service, Razorpay & Stripe adapters, webhooks, receipts | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 18**| Entitlements Architecture | M28.1 – M28.5 | Dynamic entitlements engine, quota tracking, paywall modals | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 19**| Monetization Frontend | M29.1 – M30.4 | PricingModal, DonationModal, 80G Seva receipts, PAN validation | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 20**| Monetization QA & Webhooks | M31.1 – M33.3 | 80G certificate generator, HMAC signature tests, payment E2E matrix | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 21**| Monetization Operations | M34.1 – M37.2 | MRR/ARR analytics, scholarship grants, live/test gateway toggles | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 22**| Admin Console Separation | M38.1 – M46.2 | Architectural split (`sutrasparsh.com` vs `admin.sutrasparsh.com`), RBAC | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 23**| Phase 1 Lockdown & Phase 2 Gate | M47.1 – M48.5 | Client-side gating of Sādhaka & Seva; dynamic toggles in Admin Settings | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 24**| Vedic Purohit Services & WhatsApp | M49.1 – M49.6 | Purohit directory, Veda Shakhas, transparent Dakshina, WhatsApp deep linking | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 25**| Sanctuary Consolidation & Testing | M50.1 – M50.6 | Journey relocation, Hook hardening, 15-Min goal, 10-suite system testing matrix | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 26**| Bhashini Voice & Audio Disposal | M51.1 – M52.5 | Bhashini ULCA Indic-TTS, Saraswati & Vyasa voices, Google failover, Blob disposal | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 27**| Parchment Dawn & Scroll Memo | M53.1 – M54.6 | Parchment Dawn WCAG 2.1 AAA contrast, React.memo & useMemo 60fps infinite scroll | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 28**| Daily Affirmations & Real-Time Sync | M55.1 – M55.4 | Daily Spiritual Affirmations, Firestore sync indicator, streak flame glow, journal search | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 29**| Parchment Dawn Theme & Runtime | M56.1 – M56.6 | Pure white card surfaces (#ffffff), React ErrorBoundary, rate limiter exemption for Vite, and CSP iframe embedding | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 30**| Dynamic Tithi Calendar & Admin Contrast | M57.1 – M57.6 | Dynamic rolling current month & next 30 days Tithis & Parvs, synodic lunar calculations, WordExplorer & Admin contrast | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 31**| Chip Glow, Shloka SSOT & Toolbar Cleanup | M58.1 – M58.4 | `<Chip />` selected subtle glow across themes & A11y, null-safe `.split()` hardening, `DailyWisdomService` SSOT & `/api/v1/wisdom/*`, `showLookCloserInToolbar={false}` | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 32**| 19-Point Web Production Compliance | M59.1 – M59.5 | Zero client secrets, HTTPS/HSTS/CSP/Permissions-Policy, honeypot/rate-limited forms, `/privacy-policy` & `/terms`, DPDP/GDPR Cookie Consent & gated GA4, `1200x630` `og-image.png`, clean routing & 404 `noindex`, `React.lazy`, A11y & Workbox fixes | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 33**| Paper-Cut UI, Toran, Pooja Sharing & Chunk Recovery | M60.1 – M60.5 | Paper-Cut UI/UX, festive toran wind + spring-physics hover & compact footer, Brahma Muhurta alarm & verse quick-actions, collapsible Pandit Ji cards & compact filters, WhatsApp/Call rail, single header Share button, DPDP/JSON-LD phone redaction, PII-free telemetry, `lazyWithRetry` & 5 `.github/workflows/` | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 34**| PWA Master Spec, Shloka Fade-In & Preview Stability | M65.1 – M65.4 | Icon matrix (`192/512/maskable`), aligned manifests, `viewport-fit=cover`, Workbox `dist/sw.js` (`registerType: 'prompt'`), Range-206 audio SW (`sutrasparsh-audio-v1`), IndexedDB & offline sync queue, Media Session API, Paper-Cut PWA UI, hosting headers (`server.ts`, `firebase.json`, `vercel.json`, `public/_headers`), smooth daily shloka fade-in, `devOptions: false` + `/dev-sw.js` self-cleaner + guarded `controllerchange` reload | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 35**| Panchang Festival Overlay, Domains & SEO/GEO | M66.1 – M66.4 | `src/config/domains.ts` (`sutrasparsh.in`/`.com`, `admin.sutrasparsh.in`/`.com`), `public/festival-config.json`, `public/festivals-2027.json` (11 New Delhi IST seed entries, `verified: false`), `/festivals` page, Admin CMS `FestivalsView.tsx`, `public/llms.txt`, `geo.*` tags, `hreflang` `.in` alternates, `NetworkFirst` `sutrasparsh-festivals-v1`, HTTP `404` JSON missing-year guard, `allowedHosts: true` preview fix | **COMPLETED** ✅ | **PASSED** ✅ |
| **Phase 36**| Sandhya Aarti Evening Sanctuary & Docs Standardization | M67.1 – M67.4 | Remediated home stub into free `/sandhya-aarti` & `/sandhya-aarti/:slug` sanctuary, 4 published Aartis, synchronized Devanagari/IAST/EN/HI lyrics, speed/loop/repeat, Tanpura & Bell, CDN→Guided Chant fallback, `MediaSession`, dusk reminders, IndexedDB mirror & `sutrasparsh-audio-v1` offline cache, Admin CMS `SandhyaAartiAdminView.tsx` + audio probe + KPIs, SEO/GEO/`sutrasparsh-aarti-v1`, plus root mandatory docs (`CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`) | **COMPLETED** ✅ | **PASSED** ✅ |

---

## 2. Comprehensive Phase-by-Phase Technical Specifications

### Phase 1 — Foundation & Project Setup
- **Milestones:** M0.1 – M0.7
- **Deliverables:**
  - Standardized modern workspace: React 19, TypeScript 6.0, Tailwind CSS 4.3, Express 5.2.
  - Development and production build scripts (`server.ts` bundled into single self-contained CJS bundle with sourcemaps).
  - Firebase and Firestore infrastructure configuration (`firebase-blueprint.json`, `firestore.rules`, `firestore.indexes.json`).
  - Runtime environment configuration handling (`src/config/env.ts`, `src/config/version.ts`).
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Clean builds, typecheck without warnings, dev server running smoothly on port 3000.

### Phase 2 — Importer Core
- **Milestones:** M1.1 – M3.6
- **Deliverables:**
  - Source collector interface supporting streaming and batch JSON scripture files.
  - Canonical content normalization: converts varied external formats into standard `ContentDocument` schemas.
  - Strict field validation rules ensuring complete Devanagari, English translations, chapters, and verse numbers.
  - Validation error models preventing malformed or incomplete scripture ingestion.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Zero corrupt or unvalidated records can reach persistence.

### Phase 3 — Firestore Persistence
- **Milestones:** M4.1 – M5.7
- **Deliverables:**
  - Robust Firestore document abstractions and connection pooling.
  - `ImportJob` state machine tracking job lifecycle: `QUEUED`, `RUNNING`, `COMPLETED`, `FAILED`, `CANCELLED`.
  - Granular import audit statistics: total verses processed, skipped, failed, and execution timings.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Every ingestion operation has full auditability and point-in-time traceability.

### Phase 4 — Reliability & Recovery
- **Milestones:** M6.1 – M7.7
- **Deliverables:**
  - Configurable exponential backoff and jitter retry system.
  - Resilient job resume: failed ingestion jobs resume from the exact last successful verse offset without duplicates.
  - Original failure context preservation for SRE debugging.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Transient network interruptions or database throttles auto-recover predictably.

### Phase 5 — Production Importer
- **Milestones:** M8.1 – M8.8
- **Deliverables:**
  - End-to-end production ingestion pipeline integrating collector, normalizer, validator, and Firestore writer.
  - Idempotent document hashing preventing duplicate entries upon repeated runs.
  - Comprehensive test suite: 14 test files, 104+ test specs.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Certified release-ready production ingestion engine.

### Phase 6 — Backend API Integration
- **Milestones:** M9.1 – M9.5
- **Deliverables:**
  - Express 5 REST API gateway (`/api/content`, `/api/content/:id`, `/api/content/tradition/:tradition`).
  - Administrative endpoints (`/api/import/run`, `/api/import/status`, `/api/import/statistics`, `/api/import/recover`).
  - Hardened security middleware: security headers (CSP, HSTS, X-Frame-Options), rate limiting, input sanitization, masked errors.
  - 41 backend API integration tests passed.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** High-throughput, secure REST APIs reliably consumed by clients.

### Phase 7 — Frontend & Core Product Experience
- **Milestones:** M10.1 – M11.4
- **Deliverables:**
  - 4 Sacred UI themes: **Sandstone** (Warm monastic earth), **Amethyst** (Dusk meditation), **Light** (High-contrast clarity), and **Festival** (Golden sacred celebration).
  - Sacred Scripture Reader: Devanagari typography, IAST Roman transliteration, Hindi/English translations, Paninian word-by-word morphological roots, and Shankara/Ramanuja comparative commentaries.
  - Sacred Audio & Chanting: Web Audio synthesizer with 432Hz temple chimes, Tanpura/Om drone, Sanskrit speech phonetic fallback engine, recitation engine with 0.5x–1.5x tempo control and repetition loops.
  - Mobile ergonomics: `MobileBottomNav`, touch gestures, responsive drawers, landscape and portrait optimization.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Primary seeker journey works seamlessly end-to-end across mobile and desktop.

### Phase 8 — Search & Discovery
- **Milestones:** M12.1 – M12.6
- **Deliverables:**
  - Custom Sanskrit Inverted Search Index (`src/services/search-engine.service.ts`, `src/utils/sanskritSearch.ts`).
  - Multi-script query support: search by Devanagari (कर्म), IAST (karma), or English meanings ("action").
  - Multi-faceted filtering by tradition, philosophical category, spiritual tags, and recitation duration.
  - Sub-15ms search response time with weighted relevance scoring.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Instantaneous search across the complete sacred corpus.

### Phase 9 — User & Personalization
- **Milestones:** M13.1 – M14.6
- **Deliverables:**
  - Seeker identity management (`auth.service.ts`, `AuthModal.tsx`): Guest mode and authenticated spiritual profiles.
  - Sādhana tracking (`progress.service.ts`): bookmarks, verse completions, and reading history.
  - Habit and streak tiers: *Prārambhik* (Day 1), *Daily Abhyāsi* (3 days), *Sādhana Seeker* (7 days), *Siddha Sādhaka* (21+ days).
  - Wisdom Journal (`WisdomJournal.tsx`) for contemplation notes and verse reflections.
  - Brahma Muhurta dawn timer and daily shloka push notification scheduler.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Persistent seeker journey with zero progress data loss.

### Phase 10 — Administration & Operations
- **Milestones:** M15.1 – M16.6
- **Deliverables:**
  - Admin Operations Console (`AdminOperationsConsole.tsx`, `SutraSparshAdminApp.tsx`).
  - Scripture publisher studio for creating, tagging, and verifying verses.
  - Ingestion job manager with live status polling and manual recovery triggers.
  - SRE telemetry: latency percentiles, error monitoring, and structured diagnostic endpoints (`/api/health`, `/api/health/detailed`).
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Real-time visibility and command-line-free operational governance.

### Phase 11 — Production Hardening & Performance
- **Milestones:** M17.1 – M18.7
- **Deliverables:**
  - Firestore security rules hardening with strict schema validation and RBAC.
  - Zero-vulnerability dependency audit and XSS input sanitization.
  - Performance optimization: in-memory API caching, virtualized verse lists, Web Audio node pooling.
  - Automated security and performance benchmarking suites (`security-hardening.test.ts`, `performance-benchmark.ts`).
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Sub-50ms API responses, 60fps animations, zero high-severity CVEs.

### Phase 12 — Quality Assurance & Release Gates
- **Milestones:** M19.1 – M19.8
- **Deliverables:**
  - Master E2E testing matrix (`src/testing/e2e-matrix.runner.ts`) covering all critical user flows.
  - Phase 12 Release Gate Evaluator (`src/testing/phase12-release-gate.ts`) enforcing 5 mandatory criteria:
    1. 100% P0 E2E test pass rate.
    2. Zero critical/high defects.
    3. Zero security blockers.
    4. Zero data integrity discrepancies.
    5. Zero performance regressions.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** All 5 criteria certified 100% green (`npm run test:gate`).

### Phase 13 — Production Deployment Infrastructure
- **Milestones:** M20.1 – M20.4
- **Deliverables:**
  - Infrastructure environment separation matrix (`docs/deployment/01_Environment_Matrix.md`).
  - Automated CI/CD verification pipeline (`src/testing/ci-cd-pipeline.runner.ts`, `scripts/ci-verify.ts`).
  - Database readiness validation (`docs/deployment/04_Database_Data_Readiness.md`).
  - Production smoke testing runner (`src/testing/production-smoke.runner.ts`).
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Zero-downtime, automated deployment and verification pipeline.

### Phase 14 — Release Candidate & Production Launch
- **Milestones:** M21.1 – M22.6
- **Deliverables:**
  - Release Candidate validation engine (`src/testing/release-candidate.runner.ts`).
  - Backup and Disaster Recovery verification (`src/services/backup-restore.service.ts`).
  - Production launch orchestrator (`src/services/production-launch.service.ts`).
  - Release Notes v1.0.0 (`docs/deployment/08_Release_Notes_v1.0.0.md`).
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Production Launch v1.0.0 certified and release-ready.

### Phase 15 — Post-Launch Stabilization & Reconciliation
- **Milestones:** M23.1 – M24.7
- **Deliverables:**
  - Telemetry anomaly detection and self-healing policies (`src/services/stabilization.service.ts`).
  - Data reconciliation engine (`src/services/data-reconciliation.service.ts`).
  - Operational runbooks for deployment, disaster recovery, and post-launch maintenance.
  - Final product v1 sign-off.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Self-healing, resilient production lifecycle operational.

### Phase 16 — Monetization Strategy & Foundation Configuration
- **Milestones:** M25.1 – M25.5
- **Deliverables:**
  - Tier definitions: Free Seeker, Sādhaka Monthly (₹199), Sādhaka Annual (₹1,499), Rishi Patron (₹4,999).
  - Sacred Gurudakshina model (₹101 – ₹51,000) with 80G tax exemption.
  - Multi-currency matrix (INR default with USD/EUR conversion).
  - Ashram scholarship and financial hardship fee waiver tiers.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Ethical, transparent monetization architecture established.

### Phase 17 — Billing Service & Payment Abstraction
- **Milestones:** M26.1 – M27.3
- **Deliverables:**
  - Multi-gateway billing abstraction (`src/services/billing.service.ts`) supporting Razorpay & Stripe.
  - Order creation, payment intent, and checkout session lifecycle.
  - REST endpoints (`/api/billing/plans`, `/api/billing/create-order`, `/api/billing/verify`).
  - Secure webhook handler (`/api/billing/webhook`) with HMAC signature validation.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Full payment processing and subscription lifecycle operational.

### Phase 18 — Entitlements & Premium Access Architecture
- **Milestones:** M28.1 – M28.5
- **Deliverables:**
  - Entitlements rule engine (`src/services/entitlements.service.ts`).
  - Feature permission mapping: offline scripture packs, commentary comparison, unlimited audio chanting.
  - Daily audio stream quota enforcement for free tier seekers.
  - Paywall interceptor (`PaywallModal.tsx`) with non-intrusive triggers.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Smooth, respectful upgrade pathways with ashram grant exemptions.

### Phase 19 — Monetization Frontend Experience & Modals
- **Milestones:** M29.1 – M30.4
- **Deliverables:**
  - Sacred Pricing Modal (`PricingModal.tsx`): monthly/annual toggles, savings badges, feature comparison.
  - Subscription management panel (`SubscriptionManagementPanel.tsx`) in seeker profile.
  - Sacred Gurudakshina modal (`DonationModal.tsx`): Vedic presets (₹501, ₹1001, ₹2100, ₹5100), cause selection.
  - PAN card validation and instant downloadable 80G tax receipt generator.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Spiritually resonant and friction-free user flows.

### Phase 20 — Monetization QA, Webhooks & Tax Exemption Engine
- **Milestones:** M31.1 – M33.3
- **Deliverables:**
  - 80G tax certificate engine (`donations.service.ts`) with cryptographic hash verification.
  - Webhook verification runner (`monetization-qa.service.ts`) and idempotency testing.
  - End-to-end payment test matrix: subscription purchase, renewal, cancellation, and refund.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** 100% test coverage across payments and tax compliance.

### Phase 21 — Monetization Operations & Admin Console
- **Milestones:** M34.1 – M37.2
- **Deliverables:**
  - Monetization telemetry and analytics dashboard (`MonetizationView.tsx`, `monetization-analytics.service.ts`).
  - Real-time subscriber metrics (MRR, ARR, churn, active subscribers).
  - Manual entitlement grants and scholarship issuance tools.
  - 80G compliance audit log export (CSV / JSON).
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Complete financial auditability and operational control.

### Phase 22 — Admin Console Separation Architecture
- **Milestones:** M38.1 – M46.2
- **Deliverables:**
  - Structural separation between consumer app (`sutrasparsh.com`) and admin console (`admin.sutrasparsh.com`).
  - Multi-app architecture specification (`docs/architecture/Phase22_Admin_Console_Separation_Spec.md`).
  - 6-tier Role-Based Access Control (RBAC): `SUPER_ADMIN`, `CONTENT_ADMIN`, `IMPORT_ADMIN`, `OPERATIONS_ADMIN`, `MONETIZATION_ADMIN`, `SUPPORT_ADMIN`.
  - 7 Dedicated operational domains:
    - Domain 1: Executive Dashboard & Subsystem Health Matrix (`DashboardView.tsx`).
    - Domain 2: Scripture Publisher & Content Management Studio (`ContentView.tsx`).
    - Domain 3: Ingestion Pipelines & Data Import Manager (`DataImportsView.tsx`).
    - Domain 4: Seeker Profiles, Sādhaka Tiers & Ashram Scholarships (`UsersView.tsx`, `JourneyView.tsx`).
    - Domain 5: Monetization, Billing & 80G Seva Console (`MonetizationView.tsx`).
    - Domain 6: SRE Observability, Threat Matrices & Telemetry (`OperationsView.tsx`).
    - Domain 7: Platform Configuration & System Settings (`SettingsView.tsx`).
  - Zero runtime code or UI bleed into consumer viewports.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Enterprise-grade separation between devotional user experience and back-office operations.

### Phase 23 — Phase 1 Governance & Phase 2 Monetization Release Gate
- **Milestones:** M47.1 – M48.5
- **Deliverables:**
  - Centralized Feature Flags Service (`src/services/feature-flags.service.ts`) with reactive state management (`useFeatureFlags`).
  - **Phase 1 Lockdown (Default on all client devices):**
    - `enableSadhakaAccess: false`: Sādhaka membership badges, upgrade buttons, corpus access gates, and pricing modals hidden.
    - `enableGurudakshina: false`: Sacred Gurudakshina donation portals, seva cards, 80G tax receipt actions, and donation modals hidden.
  - Fully gated across all consumer surfaces:
    - Quick Access Tiles (`SutraSparshTempleApp.tsx`).
    - Header Navigation buttons (`Header.tsx`).
    - More View membership banner and options (`MoreView.tsx`).
    - My Journey View membership sub-tab and plan cards (`MyJourneyView.tsx`).
    - Seeker Profile Modal upgrade banner and seva actions (`SadhakaProfileModal.tsx`).
    - Root Modals (`PricingModal`, `DonationModal`, `PaywallModal` in `App.tsx`).
  - **Phase 2 Dynamic Admin Controls:**
    - Feature Gateways management panel in Admin Settings (`SettingsView.tsx`).
    - One-click **"Activate Phase 2 Both (Monetization & Seva)"** bulk activation.
    - One-click **"Lock to Phase 1 Defaults (Disable Both)"** emergency rollback.
    - Granular individual switches for Sādhaka Access and Gurudakshina.
    - Real-time cross-tab and persistent local synchronization.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Pure, distraction-free Phase 1 spiritual sanctuary on all client devices, with instant admin readiness for Phase 2 monetization launch.

### Phase 24 — Vedic Purohit Services & Click-to-WhatsApp Booking
- **Milestones:** M49.1 – M49.6
- **Deliverables:**
  - Vedic Purohit Directory (`src/data/purohits.ts`, `PurohitServicesView.tsx`) with verified profiles, lineages (Rigveda Shakala, Shukla Yajurveda Madhyandina, Krishna Yajurveda Taittiriya, Samaveda Kauthuma), and credentials (*Vedalankar*, *Acharya*).
  - Ritual catalog: *Griha Pravesh Mahapuja*, *Maha Rudrabhishek*, *Satyanarayan Vrat Katha*, *Navagraha Shanti*, *Vivah Samskara*, *Shradh Pitru Tarpan*.
  - Transparent Dakshina price guidance separating Dakshina and Samagri requirements.
  - WhatsApp deep-link generation (`https://wa.me/{phone}?text=...`) adhering to E.164 phone formats with pre-composed seeker details.
  - 56 Pandit service assertions certified 100% green (`npm run test:services`).
- **Status:** **COMPLETED ✅**
- **Exit Gate:** 100% verified trust signals, accurate ritual pricing, and zero WhatsApp URL encoding errors.

### Phase 25 — Sanctuary Consolidation, Hook Safety & Comprehensive System Testing
- **Milestones:** M50.1 – M50.6
- **Deliverables:**
  - Journey consolidation: relocated seeker sadhana tracking directly into `MyJourneyView.tsx` within the unified sanctuary.
  - React hook lifecycle hardening: eliminated conditional hook calls and resolved "Rendered fewer hooks than expected" runtime errors across all sub-views.
  - 15-Minute daily sadhana milestone celebration modal with sacred Gita 6.35 benediction and confetti canvas burst.
  - Community Board Satsang (`CommunityBoardView.tsx`) with category filtering, shloka citations, and *Anumodana* spiritual upvoting.
  - Complete 10-Suite System Testing Matrix (`TEST_RESULTS.md`): 381 automated assertions certified 100% green.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Zero hook violations, 100% pass rate across all 10 test suites, clean build and lint.

### Phase 26 — Bhashini Voice Intelligence & Resilient Audio Engine
- **Milestones:** M51.1 – M52.5
- **Deliverables:**
  - Bhashini ULCA pipeline compute service (`bhashiniService.js`) with authentication headers (`userId`, `ulcaApiKey`, `Authorization: Bearer <inferenceKey>`).
  - Sacred voice archetypes: Devī Saraswatī (crystalline devotional female) and Sage Vyāsa (deep resonant Vedic male).
  - Shloka pacing calibration (0.70x, 0.80x default shloka pace, 0.90x, 1.00x).
  - Resilient audio lifecycle (`resilientAudioPlayer.js`): pre-flight audio source validation, RIFF/WAV packaging, and deterministic `URL.revokeObjectURL()` disposal on `ended` and `error` events.
  - Automatic dual-engine failover: instant switching to Google Cloud Neural2 on non-200 responses or malformed audio data, with non-blocking UI notifications.
  - 83 audio and failsafe assertions certified 100% green across Suites 11, 12, and 13.
- **Status:** **COMPLETED ✅**
- **Exit Gate:** Zero memory leaks, zero "no supported source found" errors, 100% successful failover.

### Phase 27 — Parchment Dawn Design Constitution & High-Performance Infinite Scroll
- **Milestones:** M53.1 – M54.6
- **Deliverables:**
  - Parchment Dawn (`theme === "light"`) design constitution: daylight manuscript canvas (`#FFFBF5` / `#FBF8EE`), rich sandalwood typography (`#261B12`), ochre accents (`#C65507` / `#D96500`), and warm gilded borders (`#E8DCC2`).
  - Universal WCAG 2.1 AAA contrast unification across all tabs, cards, drawers, modals, and bottom navigation.
  - `React.memo` custom equality comparator on `VerseCard` preventing unnecessary re-renders.
  - `useMemo` collection memoization (`bookmarkedIdsSet`, `memoizedVerseCards`) ensuring sustained 60 FPS scrolling over thousands of verses.
  - 45 Parchment Dawn and scroll assertions certified 100% green (`src/testing/parchment-dawn-contrast-and-memo.test.ts`).
- **Status:** **COMPLETED ✅**
- **Exit Gate:** 100% WCAG AAA contrast compliance, 60fps infinite scroll performance, zero visual jank.

### Phase 28 — Daily Affirmations, Real-Time Sync, Goal Pulse & Ambient Soundscapes
- **Milestones:** M55.1 – M55.6
- **Deliverables:**
  - `DailySpiritualAffirmation.tsx`: 10 rotating authentic Vedic and Upanishadic Sanskrit shlokas with day-of-year rotation, manual shuffle navigation, Web Speech pronunciation, clipboard copy, and seamless journal reflection links.
  - `Header.tsx`: Real-time visual Firestore sync status indicator (`synced`, `syncing`, `offline`, `error`), relative timestamp formatting (`Just now`, `Xs ago`, `Xm ago`), and click-to-reconcile trigger.
  - `StreakFireCounter.tsx`: Multi-layered flame ambient glow aura (`bg-gradient-to-t from-orange-600/40 via-amber-500/50 to-yellow-300/30 blur-md`) and rotational flicker and scale pulsing keyframe animations.
  - `StreakFireCounter.tsx` (M55.5): Subtle breathing pulse animation on the streak counter component when a user achieves their daily 15-minute goal for the first time in a day, with once-per-day date persistence gate (`DAILY_15MIN_GOAL_PULSE_STORAGE_KEY`), radiant golden-emerald halo wave (`data-testid="streak-first-time-goal-pulse"`), dynamic flame amplification, and "15m Met!" celebratory badge.
  - `SoundscapeSelector.tsx` (M55.6): Ambient soundscape selector in preferences view allowing users to choose between 'Temple Bell' (घण्टानाद), 'Himalayan Breeze' (हिमालय-पवन), or 'River Ganga' (गङ्गा-प्रवाह) background audio synthesized via Web Audio API to play alongside the 136.1Hz Om Tanpura drone. Features live audition preview, seamless real-time soundscape transitions, and Parchment Dawn token adherence.
  - `MyJourneyView.tsx`: Instant case-insensitive keyword search for reflections and journal notes with result count indicators and clear-filter quick recovery.
  - 129 total enhancement, pulse, and soundscape assertions certified 100% green across `user-features-enhancement.test.ts` (68), `streak-first-time-goal-pulse.test.ts` (21), and `soundscape-selector.test.ts` (40).
- **Status:** **COMPLETED ✅**
- **Exit Gate:** 100% WCAG AAA contrast compliance, real-time procedural Web Audio synthesis, and comprehensive test coverage.

---

## 3. Release Verification & SRE Readiness

```
================================================================================
                    SUTRASPARSH RELEASE READINESS MATRIX
================================================================================
  [✔] Phase 12 Release Gate:            100% PASS (5 of 5 Criteria Certified)
  [✔] System Testing Matrix:            100% PASS (54 of 54 Assertions, TC-SYS-01..09)
  [✔] Live Backend API Endpoints:       100% PASS (27 of 27 Assertions, API-01..27)
  [✔] Journey Relocation Suite:         100% PASS (23 of 23 Assertions)
  [✔] Vedic Purohit Services Suite:     100% PASS (92 of 92 Assertions)
  [✔] Theme Whitelist & Community:      100% PASS (66 of 66 Assertions)
  [✔] Community Board Satsang Suite:    100% PASS (49 of 49 Assertions)
  [✔] Daily Goal & Celebrations:        100% PASS (32 of 32 Assertions)
  [✔] SEO Compliance & OpenGraph:       100% PASS (41 of 41 Assertions)
  [✔] CI/CD 10-Stage Launch Gate:       100% PASS (All 10 Stages Green, 28 Assertions)
  [✔] Bhashini Voice Intelligence:      100% PASS (33 of 33 Assertions, TC-BHASHINI-01..05)
  [✔] Bhashini 500 & Google Failover:   100% PASS (21 of 21 Assertions, TC-FALLBACK-01..04)
  [✔] Resilient Audio & Memory Leak:    100% PASS (29 of 29 Assertions, TC-PLAYER-01..04)
  [✔] Parchment Dawn & 60fps Scroll:    100% PASS (45 of 45 Assertions, TC-PARCHMENT-01..04)
  [✔] User Features Enhancement Suite:  100% PASS (68 of 68 Assertions, TC-ENHANCE-01..04)
  [✔] Streak 15-Minute Goal Pulse Suite: 100% PASS (21 of 21 Assertions, TC-PULSE-01..03)
  [✔] Soundscape Selector & Drone Suite: 100% PASS (52 of 52 Assertions, TC-SOUNDSCAPE-01..05)
  [✔] Unified ThemeObserver Suite:      100% PASS (68 of 68 Assertions)
  [✔] Chip Selected Glow Suite:         100% PASS (35 of 35 Assertions)
  [✔] Split Null-Safety Suite:          100% PASS (6 of 6 Regression Groups)
  [✔] Shloka State Synchrony SSOT:      100% PASS (3 of 3 Integration Suites)
  [✔] Toolbar Look Closer Visibility:   100% PASS (4 of 4 Visibility Checks)
  [✔] 19-Point Web Compliance Audit:    100% PASS (39 of 39 Compliance Assertions)
  [✔] Security & Threat Hardening:      100% PASS (Zero High-Severity CVEs & Zero Client Secrets)
  [✔] Phase 1 Governance Lockdown:      100% ACTIVE (Client Devices Pure & Gated)
  [✔] Phase 2 Admin Gateways:           100% READY (Dynamic One-Click Activation)
  [✔] Master Test Verification:         100% GREEN (`npm test` 18 Suites + Build + Lint + Live Port 3000)
================================================================================
```

---

## 4. Runbook for Operational Transitions

### How to Transition from Phase 1 to Phase 2:
1. Navigate to the **Admin Operations Console** at `/admin` (or toggle Admin mode in Settings).
2. Go to **Settings & Governance** (`SettingsView.tsx`).
3. Under **Phase 2 Feature Gateways & Monetization**:
   - Click **"Activate Phase 2 Both (Monetization & Seva)"** to enable both Sādhaka Access and Gurudakshina simultaneously.
   - Alternatively, toggle individual switches to enable either Sādhaka Access or Gurudakshina independently.
4. Client devices immediately reflect the change across all tabs without requiring a redeployment.

### How to Roll Back to Phase 1:
1. In **Settings & Governance**, click **"Lock to Phase 1 (Disable Both)"**.
2. Both features are immediately suppressed across all client interfaces, restoring the pristine Phase 1 sanctuary experience.

---

## 5. Developer Ergonomics & Build Stabilization Hotfix (v1.0.1)

- **PostCSS @import Ordering Resolved**: Removed duplicate external Google Fonts `@import url(...)` lines from `src/index.css`. All sacred typography fonts (`Paytone One`, `Newsreader`, `Hanken Grotesk`, `Tiro Devanagari Hindi`) continue to load seamlessly via high-priority `<link rel="stylesheet">` preconnect tags in `index.html`. `npm run build` now compiles with 0 CSS optimization warnings.
- **Local Dev Server Rate Limiting**: Added `process.env.NODE_ENV !== "production"` bypass in `rateLimiterMiddleware` (`src/api/middleware/rate-limiter.middleware.ts`), completely eliminating `[HTTP 429] TOO_MANY_REQUESTS` in local development and rapid-iteration workflows. Production rate limiting remains strictly enforced.

---

## 6. Phase 30: Dynamic Rolling Tithi Calendar & UI Contrast Certification (v1.0.2)

- **Dynamic Rolling Tithi & Parv Engine (`src/utils/tithiCalendar.ts`)**:
  - Replaced hardcoded static September 2026 data with a dynamic sliding window: always calculates from Day 1 of the current calendar month up to the rolling next 30 days based on `new Date()`.
  - Implemented high-precision astronomical synodic lunar calculation (`getAstronomicalTithi`) relative to astronomical new moon epoch (JD 2451550.26, synodic lunation 29.530588853 days) yielding exact Paksha (`Shukla` / `Krishna`) and Tithi number (1–15).
  - Integrated 2025–2027 verified Vedic Parv catalog covering major Ekadashis, Purnimas, Amavasyas, Pradosh Vrats, and festivals (Diwali, Chhath Puja, Devuthani Ekadashi, Dev Deepawali, etc.) with automated deduplication preventing adjacent collisions.
  - Dynamically renders Hindu month names (e.g., *Kartika – Margashirsha (कार्तिक - मार्गशीर्ष)*), Gregorian month & year, date count, and an interactive "Today • अद्य" badge on the current day's card.
  - Backward compatibility: Preserves `CURRENT_MONTH_TITHIS` export for all existing callers.
- **Word Explorer UI Contrast & Parchment Dawn Theme Harmonization**:
  - Expanded `isLight` detection across `WordExplorer.tsx` to recognize `parchment-dawn`, `sandstone`, and `data-theme` attributes.
  - Explicitly styled Sanskrit surface text (`#1b1740` in Parchment Dawn, `#fef3c7` in Dark Mode) and transliteration (`#874606` / `#fde68a`) across `WordHeader.tsx` and `WordBreakdown.tsx`, eliminating low-contrast dark-blue-on-dark-brown text artifacts.
- **Admin System Typography & Contrast Harmonization**:
  - Fixed `.admin-layout` selector in `src/styles/admin.css` to prevent overriding explicit Tailwind color utilities (`text-slate-800`, `text-amber-900`, etc.).
  - Enhanced contrast and typography across `JourneyView.tsx` (70:30 Principle banner, 7-Day Sādhana Streaks, Contemplation Notes, Natural Upgrade Triggers) and `ProductionHardeningPanel.tsx` (Production Release & Operations Command, Phase 14 Release Candidate Certification banner).
- **Automated Verification**:
  - 100% test pass rate in `src/testing/tithi-calendar.test.ts`.
  - Full system testing matrix and 10-stage CI/CD pipeline certified green.

---

## 7. Phase 31: Chip Selected Glow UI, Null-Safety & Shloka State Synchrony (v1.0.3 – v1.0.5)

- **Subtle Glow Selected Chips (`src/components/ui/Chip.tsx`, `src/index.css`)**:
  - Global CSS tokens (`--chip-glow-active`, `--chip-border-active`, `--chip-bg-active`, `--chip-text-active`, `--chip-transition: 180ms cubic-bezier(0.4, 0, 0.2, 1)`) unified across Light (`Parchment Dawn`), Dark, Sandstone, Golden Hour, Amethyst, and Festival themes.
  - Applied `aria-pressed`, `@media (prefers-reduced-motion: reduce)`, `@media (prefers-contrast: more)`, and horizontal scroll overflow buffers (`py-1 px-0.5`, `py-2 px-1`). Verified 35/35 assertions in `src/testing/chip-glow.test.ts`.
- **Null-Safe `.split()` Hardening (`src/testing/split-null-safety.test.ts`)**:
  - Resolved `Cannot read properties of undefined (reading 'split')` crashes across `WordExplorerService`, `searchEngine`, `matchesSanskritQuery`, Tithi calendar formatting, `sharingService`, and `Header` email-only fallback display names.
- **Single Source of Truth Shloka Synchrony (`src/testing/shloka-state-synchrony.test.ts`)**:
  - Centralized active daily shloka state in `DailyWisdomService` (`useDailyWisdom`) and `/api/v1/wisdom/{daily,discovery,look-closer}`, removing hardcoded `bg_18_65` fallbacks in `LookCloserModal`.
- **Top Toolbar Decluttering (`src/testing/toolbar-look-closer-visibility.test.ts`)**:
  - Configured `showLookCloserInToolbar={false}` by default in `Header.tsx` and `App.tsx`, retaining Look Closer entry points on the Daily Wisdom card, Explore banner, and Sanskrit word chips.

---

## 8. Phase 32: 19-Point Web Production Launch & Compliance Remediation (v1.0.6)

- **Security (#5, #7, #18)**: Removed all `VITE_BHASHINI_*` references and redundant API key literals from client code; constrained `POST /api/tts/bhashini/config` to non-secret preferences; added Express `trust proxy` HTTPS redirect + `Strict-Transport-Security`, `Permissions-Policy`, `CSP`, `X-Content-Type-Options`, and `Referrer-Policy` headers; integrated `spamProtection.ts` honeypots, rate limiting, and 1,000-char TTS limit.
- **Legal, Privacy & Consent (#2, #3, #4, #19)**: Added `/privacy-policy` (`PrivacyPolicyPage.tsx`) and `/terms` (`TermsPage.tsx`) with DPDP Act 2023, GDPR, transient TTS processing, and audio IP disclosures; implemented explicit opt-in `consentService` + `CookieConsentBanner` gating GA4 script loading and `analyticsService` telemetry.
- **SEO, Routing, Accessibility & Performance (#1, #6, #8–#17)**: Added `1200x630` `og-image.png`, `apple-touch-icon.png`, `favicon.svg`, `site.webmanifest`, `robots.txt` & `sitemap.xml` updates, clean `/privacy-policy`, `/terms`, `/verse/:id` routing, `noindex` `NotFoundPage`, zoomable viewport, `aria-hidden="true"` SVGs, accessible `<noscript>` contrast, `role="alert"` form validation, Workbox `globIgnores`, and `React.lazy` + `<Suspense>` code splitting.
- **Automated Verification**: `src/testing/web-compliance-19pt.test.ts` passed **39/39** assertions alongside `npm test`, `vite build`, `esbuild`, `tsc --noEmit`, and live port 3000 HTTP checks.

---

## 9. Phase 33: Paper-Cut UI/UX, Festive Toran Physics, Pooja Blueprint & Chunk Recovery (v1.0.7)

- **Paper-Cut UI/UX & Toran Garlands**: Consistent Paper-Cut tokens, festive wind keyframe + interactive spring-physics hover animations on header/footer garlands, compact footer layout, Brahma Muhurta alarm banner/timer, verse quick-actions, and Devotee Feedback & Rating module.
- **Pooja Directory Modernization**: Collapsible-by-default Pandit Ji cards with smooth accordion, `Expand all / Collapse all`, compact filter bar (`#btn-toggle-purohit-filters`), dark-mode-safe chips, collapsed `WhatsApp` + `Call` quick-action rail (`tel:+` E.164, IST quiet-hours confirmation, zero-deposit note, Report trigger), and strictly **1** persistent header Share button (`#pandit-share-header-${id}`).
- **Privacy, Attribution & Resilience**: DPDP phone redaction in `panditShare.ts`, JSON-LD `telephone` opt-in redaction in `PanditServicesView.tsx`, `?pandit=` deep-link auto-expand, PII-free telemetry (`panditTelemetry.ts` + 24h check-in), and `lazyWithRetry.ts` wrapping all 12 lazy routes/modals + `ErrorBoundary.tsx`.
- **CI/CD Workflows**: Added 5 separate GitHub Actions workflow files under `.github/workflows/` covering CI quality, Pooja QA, security & compliance, docs/workflow linting, and release/label automation.

---

## 10. Phase 34: PWA Master Spec, Smooth Shloka Fade-In & Preview Stability (v1.0.8)

- **Installable PWA & Assets**: Generated `192×192`, `512×512`, and `512×512` maskable icons (`scripts/generate-pwa-icons.ts`), aligned `site.webmanifest` / `manifest.webmanifest` / `manifest.json`, and added `viewport-fit=cover` + `mobile-web-app-capable` to `index.html`.
- **Offline Architecture**: Production Workbox `dist/sw.js` (`registerType: 'prompt'`, `includeManifestIcons: false`, `importScripts: ['/sw-notifications.js', '/sw-pwa-media.js']`), Range-206 audio handler (`public/sw-pwa-media.js`, `sutrasparsh-audio-v1`), IndexedDB engine (`src/services/pwa-idb.service.ts`), offline pack manager & sync queue (`src/services/pwa-offline.service.ts`), Media Session API (`src/utils/recitationEngine.ts`), and safe-area insets (`src/styles/paper-cut.css`).
- **Paper-Cut PWA UI & Smooth Shloka Fade-In**: Mounted `PWAInstallButton`, `SWUpdateToast`, `OfflineIndicator`, `OfflineFallbackView`, and `OfflineStoragePanel` (in `MoreView.tsx`); added compositor-only `.pc-shloka-fade-in` daily verse transition.
- **Dev Preview Stability & Headers**: Set `devOptions: { enabled: false }` for HMR-disabled preview iframes, added a self-unregistering `/dev-sw.js` stub in `server.ts`, guarded `controllerchange` reloads behind explicit user Refresh in `useSWUpdate.ts` (cleaning stale dev SWs/caches in dev mode), and aligned strict SW/manifest headers across `server.ts`, `firebase.json`, `vercel.json`, and `public/_headers`.
- **Verification**: `src/testing/pwa-compliance.test.ts` (**34/34 PASSED**) added to `package.json` (`test:pwa` and `npm test`).

---

## 11. Phase 35: Panchang-Driven Festival Overlay, Domains & SEO/GEO (v1.0.9)

- **Domain Routing (`src/config/domains.ts`)**: Unified host handling for `sutrasparsh.in`, `sutrasparsh.com`, `admin.sutrasparsh.in`, and `admin.sutrasparsh.com`.
- **Static Versioned JSON CMS**: `public/festival-config.json` and `public/festivals-2027.json` (11 New Delhi IST seed entries, Purnimanta + Amanta labels, all `verified: false` until manually confirmed against Drik Panchang).
- **Seeker & Admin UI**: Root `<FestivalOverlay />` (`pointer-events: none`), `/festivals` public calendar, and Admin `FestivalsView.tsx` with JSON import/export and live preview.
- **SEO, GEO & Preview Stability**: Added `public/llms.txt`, `geo.*` tags, `.in` `hreflang` alternates, `NetworkFirst` `sutrasparsh-festivals-v1`, HTTP `404` JSON missing-year guard, and `allowedHosts: true` in `vite.config.ts` and `server.ts`.
- **Verification**: `npm run test:festival` (**55/55 PASSED**). See [`docs/FESTIVAL_OVERLAY.md`](FESTIVAL_OVERLAY.md) and [`docs/SEO_GEO_DOMAINS.md`](SEO_GEO_DOMAINS.md).

---

## 12. Phase 36: Sandhya Aarti Evening Sanctuary & Mandatory Docs (v1.0.9)

- **Root-Cause Remediation**: Replaced the stubbed home daily yatra card (Tanpura toggle only) with the free `/sandhya-aarti` sanctuary and `/sandhya-aarti/:slug` deep links (`om-jai-jagdish-hare`, `ganga-aarti`, `shiv-aarti`, `shanti-path-sandhya`).
- **Player, Sync & Reminders**: Synchronized Devanagari/IAST/EN/HI lyrics, font sizing (`A`/`A+`/`A++`), audio-only & focus modes, play/pause/seek/loop/repeat (`1x`/`3x`/`11x`)/speed (`0.75x`/`0.85x`/`1x`/`1.25x`), Tanpura drone, Temple Bell, CDN→Guided Sacred Chanting fallback + retry, `MediaSession`, dusk reminders via `SHOW_ALARM_NOTIFICATION`, IndexedDB catalog mirror, and `sutrasparsh-audio-v1` offline audio downloads.
- **Admin CMS & Governance**: Added `sandhya-aarti` RBAC permissions across all 6 roles, `SandhyaAartiAdminView.tsx` (editor, HTTPS audio probe, JSON import/export, playback KPIs), `sutrasparsh-aarti-v1` `NetworkFirst` cache, and `no-cache` JSON hosting rules.
- **Mandatory Docs**: Added `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `docs/SANDHYA_AARTI.md`, and `docs/deployment/13_Release_Notes_v1.0.9.md`.
- **Verification**: `npm run test:aarti` (**60/60 PASSED**), full build & lint green, and headless Chromium desktop/mobile (`375×812`) smoke checks green with 0 errors.



