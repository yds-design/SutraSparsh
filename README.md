# SutraSparsh (सूत्रस्पर्श) — Sacred Sanskrit Wisdom Platform

> *तमेव शरणं गच्छ सर्वभावेन भारत।*  
> *"Take refuge in Him alone with all your being."* — Bhagavad Gita 18.62

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.0.9--sandhya--aarti--festival--seo-gold.svg)](docs/deployment/13_Release_Notes_v1.0.9.md)
[![Status](https://img.shields.io/badge/status-PRODUCTION_LAUNCH_CERTIFIED-success.svg)](TEST_RESULTS.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-blue.svg)](tsconfig.json)
[![React](https://img.shields.io/badge/React-19.2-cyan.svg)](package.json)
[![Express](https://img.shields.io/badge/Express-5.2-lightgrey.svg)](server.ts)
[![Vite](https://img.shields.io/badge/Vite-8.2-purple.svg)](vite.config.ts)

SutraSparsh is a digital sanctuary engineered for the study, contemplation, and sadhana of sacred Sanskrit literature. It unites authentic canonical texts (Bhagavad Gita, Patanjali Yoga Sutras, Principal Upanishads, and Vedic Chants) with modern Paninian linguistic tools, high-fidelity neural audio synthesis, structured spiritual habit tracking, community satsang, verified Vedic Purohit services, a free Sandhya Aarti evening sanctuary, a Panchang-driven Festival Overlay, and a unified Parchment Dawn design system.

- **Domains:** Public sanctuary on `sutrasparsh.in` / `sutrasparsh.com` · Protected Admin Console on `admin.sutrasparsh.in` / `admin.sutrasparsh.com`
- **Docs:** [`Design System (Stitch)`](DESIGN.md) · [`Responsive Header & GEO`](docs/RESPONSIVE_HEADER_AND_GEO_BRD.md) · [`Mobile UI & Footer BRD/FRD`](docs/MOBILE_UI_FOOTER_OPTIMIZATION_BRD_FRD.md) · [`Tooltips & Shloka Transitions`](docs/TOOLTIP_STACKING_AND_SHLOKA_TRANSITIONS.md) · [`Sandhya Aarti`](docs/SANDHYA_AARTI.md) · [`Festival Overlay & 2028 Guide`](docs/FESTIVAL_OVERLAY.md) · [`SEO, GEO & Domains`](docs/SEO_GEO_DOMAINS.md) · [`Changelog`](CHANGELOG.md) · [`Contributing`](CONTRIBUTING.md) · [`Security`](SECURITY.md) · [`Code of Conduct`](CODE_OF_CONDUCT.md)

---

## 🌟 Key Features

### 1. Sacred Canonical Scripture Reader & Multi-Tradition Library
- **Four Foundational Streams**: Full canonical texts for *Bhagavad Gita* (18 Chapters), *Patanjali Yoga Sutras* (4 Padas), *Principal Upanishads* (Isha, Kena, Katha, Mandukya, etc.), and *Vedic Chants*.
- **Four Paths of Sadhana Taxonomy**: Organization across *Karma Yoga* (Action), *Raja Yoga* (Meditation), *Jnana Yoga* (Wisdom), and *Bhakti Yoga* (Devotion).
- **High-Fidelity Sanskrit Typography**: Bespoke Devanagari typography (`Noto Serif Devanagari`, `Tiro Devanagari Sanskrit`, `Cinzel`), IAST Roman transliteration with diacritics, and modern English translations.
- **Comparative Lineage Commentaries**: Multi-commentary drawer comparing classical traditions (*Advaita Vedanta* / Adi Shankara, *Vishishtadvaita* / Ramanuja, and contemporary modern commentary).

### 2. Dynamic Pāṇinian Morphological Engine & "Look Closer" Studio
- **Aṣṭādhyāyī Root Tracing**: Identifies primary Sanskrit verbal roots (*Dhātu*) with class markers (*Gaṇa*), semantic glosses (*Artha*), and classical grammatical citations.
- **Morphological Dissection**: Analyzes verbal and nominal affixes (*Pratyaya*), grammatical case (*Vibhakti*), number (*Vacana*), tense/mood (*Lakāra*), and voice (*Prayoga*).
- **Compound Decomposition (*Samāsa-Vigraha*)**: Breaks compound Sanskrit words into components (*Tatpuruṣa*, *Karmadhāraya*, *Bahuvrīhi*, *Dvandva*).
- **Phonetic Junction Resolution (*Sandhi-Viccheda*)**: Explains euphonic sound combinations.
- **5-Stage "Look Closer" Contemplative Modal**:
  1. *Verse Architecture & Metre* (Chhandas, rhythm)
  2. *Etymological Anatomy* (Word-by-word Paninian roots)
  3. *Philosophical Essence* (Core spiritual takeaway)
  4. *Lineage Perspectives* (Comparative commentary insights)
  5. *Contemplative Application* (Practical daily sadhana integration)

### 3. Sacred Vedic Audio Engine, Bhashini ULCA & Chants Player
- **Bhashini ULCA Dual-Engine Integration**: Government of India MeitY Bhashini Indic-TTS pipeline (`bhashiniService.js`) providing sacred Sanskrit (`sa`) and Hindi (`hi`) voice synthesis with archetypes: *Devī Saraswatī (Female)* and *Sage Vyāsa (Male)*.
- **Automatic Multi-Tier Failsafe**: Seamless automated retry mechanism falling back to Google Cloud Neural2 (`hi-IN-Neural2-A/B`) upon Bhashini 500 error or network outage, with browser `SpeechSynthesis` offline contingency.
- **Resilient Audio Lifecycle & Memory Disposal**: Deterministic byte-level pre-validation (`validateAudioSource`), RIFF/WAV header packaging, and automatic `URL.revokeObjectURL()` upon playback completion or error to eliminate memory leaks during long contemplative sessions.
- **432Hz Ambient Synthesizer**: Continuous 432 Hz frequency resonance engine tuned for deep meditative listening.
- **Temple Acoustic Drone**: Continuous Tanpura and sacred *Om* acoustic loops creating an immersive sanctum atmosphere.
- **Recitation Highlighting & Controls**: Synchronized verse highlighting, repetition loops, playback speed scaling (0.70x–1.00x with 0.80x default shloka pace), and independent drone volume faders.

### 4. Instant Sanskrit Search & Transliteration Discovery Engine
- **Multi-Script Inverted Index**: Sub-15ms search across Devanagari script (e.g. `कर्म`), IAST transliteration (`karma`), and English semantic meanings (`duty`).
- **Phonetic Matching**: Tolerates common phonetic spelling variations (`moksha` vs `mokṣa`, `dhyana` vs `dhyāna`).
- **Faceted Filtering**: Narrow by tradition, chapter, sadhana path, tags, and difficulty tier.

### 5. Seeker Identity, Sādhana Tracking & 15-Minute Daily Goal
- **Seeker Profiles & Guest Mode**: Zero-friction guest access with local storage persistence and optional authenticated cloud synchronization.
- **Streak Fire Counter & Tiers**: Dynamic streak tracking with spiritual progression tiers (*Prārambhik*, *Daily Abhyāsi*, *Sādhana Seeker*, *Siddha Sādhaka*).
- **15-Minute Daily Sadhana Goal**: Dedicated progress ring tracking daily recitation and reading time; triggers a celebratory milestone with Sanskrit blessings (*अभ्यासेन तु कौन्तेय*) and confetti animation upon completion.
- **Wisdom Journal & Bookmarks**: Contemplative reflections notebook with JSON/text export capabilities and one-tap scripture bookmarks.
- **Brahma Muhurta Dawn Calculator**: Astrological dawn calculation based on local time and coordinates with meditation notifications.

### 6. Vedic Purohit Directory & Click-to-WhatsApp Booking
- **Verified Vedic Purohits**: Authentic profiles detailing Veda Shakha lineage, certifications, experience (10+ to 25+ years), and languages spoken.
- **Ceremonial Catalog**: Complete ritual breakdowns for *Griha Pravesh*, *Maha Rudrabhishek*, *Satyanarayan Katha*, *Navagraha Shanti*, *Vivah Samskara*, and *Shradh Pitru Tarpan*.
- **Transparent Dakshina**: Clear pricing guidance differentiating Purohit Dakshina from Samagri requirements without hidden fees.
- **One-Tap WhatsApp Booking**: Deep link protocol (`https://wa.me/...`) pre-populating seeker details, ritual choice, preferred date, and location.

### 7. Community Board Satsang
- **Satsang Contemplation Topics**: Community discussions organized by sadhana paths (*Karma Yoga*, *Raja Yoga*, *Jnana Yoga*, *Bhakti*).
- **Verse-Linked Dialogues**: Seekers can anchor contemplative insights directly to specific shlokas.
- **Anumodana (Spiritual Upvoting)**: Uplifting community feedback mechanism supporting respectful discussion.

### 8. Universal Theme Sanctuary & Parchment Dawn Constitution
- **Parchment Dawn (Light Mode)**: 100% unified manuscript aesthetic featuring pure white Restro-style card surfaces (`#ffffff`, border `#cfcbe0`) over a subtle ash canvas (`#f7f6fb`). Typography strictly adheres to Night Indigo titles (`#1b1740`), Soft Ink body copy (`#55526b`), and sacred Diya Gold eyebrow badges (`#b8801f`). Fully unified across:
  - **Today**: *Daily Shloka Rotation* featured card and contemplation controls.
  - **Explore**: *Timeless Sanskrit Wisdom & Philosophical Heritage* hero and scripture browser.
  - **Search**: *Intent-Driven Discovery • ज्ञान खोज* hero and inverted index query console.
  - **Community**: *Satsang Mandali • सत्संग मण्डली* community board and philosophical discussion threads.
  - **Personal Sanctuary**: *Personal Sanctuary • मेरी साधना* daily streak and study goal tracker.
- **Golden Hour Atmosphere**: Warm monastic earth, butter cream, burnt honey, and deep ink accents.
- **Unified ThemeObserver Pattern**: Guarantees theme classes (`parchment-dawn`, `theme-light`, `golden-hour`) are applied globally to `<html>` and `<body>` on any navigation event (`pushState`, `replaceState`, `popstate`, `hashchange`).
- **ModalPortal Theme Observer**: Active `MutationObserver` synchronizing theme tokens into detached DOM portals, guaranteeing zero theme leakage or contrast inversion.
- **Fail-Safe React ErrorBoundary**: Top-level error boundary in `src/main.tsx` providing a soothing SutraSparsh recovery interface with one-tap reload and session cache reset.

### 9. High-Performance Infinite Scroll & Memoization
- **React.memo Custom Comparison**: `VerseCard` memoization with custom predicate evaluating `id`, `isBookmarked`, and active recitation state, preventing unnecessary re-renders.
- **O(1) Bookmark Lookups & useMemo Architecture**: Instant lookup via `bookmarkedIdsSet` and memoized verse list collections, guaranteeing smooth 60fps rendering during infinite scroll operations.

### 10. Operational Governance: Phase 1 Sanctuary & Phase 2 Gateways
- **Phase 1 Sanctuary Mode (Active by Default)**: Client devices operate in a pure, distraction-free spiritual sanctuary with all monetization and donation features hidden.
- **Phase 2 Dynamic Admin Controls**: Centralized feature flags service in Admin Console (`/admin`) allowing instant one-click activation of Sādhaka Patrons, Gurudakshina, and 80G tax receipt issuance.

### 11. Progressive Web App (PWA) Master Spec & Complete SEO Architecture
- **Installable Standalone PWA**: Aligned manifests (`site.webmanifest`, `manifest.webmanifest`, `manifest.json`), `192×192`, `512×512`, `512×512` maskable (≥20% safe zone), and `180×180` Apple touch icons, `viewport-fit=cover`, shortcuts, and in-app install prompts (`PWAInstallButton` with iOS Safari guide).
- **Offline Caching & Range-206 Audio**: Production Workbox `dist/sw.js` (`registerType: 'prompt'`, `includeManifestIcons: false`, `importScripts: ['/sw-notifications.js', '/sw-pwa-media.js']`) with NetworkFirst/SWR/CacheFirst strategies, `sutrasparsh-audio-v1` byte-range (`206 Partial Content`) playback, IndexedDB storage (`sutrasparsh-pwa-db`), offline mutation sync queue, and Media Session lock-screen controls.
- **Complete SEO**: Dynamic head metadata injection, canonical URLs, multilingual hreflang (`en`, `sa`, `hi`), OpenGraph social cards, Twitter cards, Schema.org JSON-LD `@graph`, `/robots.txt`, and `/sitemap.xml`.

### 12. Dynamic Rolling Tithi Calendar & Panchang (महत्वपूर्ण तिथियाँ एवं पर्व)
- **Dynamic 30-Day Sliding Window**: Computes all sacred tithis from day 1 of the current calendar month and rolls forward through the next 30 days based on `new Date()`.
- **Astronomical Synodic Moon Calculations**: Deterministic calculation of lunar phase, Paksha (*Shukla* / *Krishna*), and Tithi index ($1$ to $15$) using astronomical epoch JD $2451550.26$.
- **Vedic Festival Catalog (2025–2027)**: Complete coverage of Ekadashis, Purnimas, Amavasyas, Pradosh Vrats, and major festivals (Diwali, Chhath Puja, Devuthani, Dev Deepawali).
- **Interactive Reminders & Today Badge**: Sound-engine integrated bell reminder with persistent storage, and an animated "Today • अद्य" indicator for the current date.

### 13. Subtle Glow Selected Chips, Shloka State Synchrony & Web Production Compliance (v1.0.6)
- **Chip Selected Subtle Glow (`<Chip />`)**: Global design tokens (`--chip-glow-active`, `--chip-transition: 180ms cubic-bezier(0.4, 0, 0.2, 1)`) applying soft multi-layer luminescence across light and dark modes, with `@media (prefers-reduced-motion: reduce)`, `@media (prefers-contrast: more)`, and overflow-safe horizontal scroll buffers (`py-1 px-0.5`).
- **Single Source of Truth Shloka Synchrony**: `DailyWisdomService` + `/api/v1/wisdom/*` synchronize daily shlokas across Today, Explore banner, and Look Closer studio, while keeping top-toolbar `Look Closer` hidden (`showLookCloserInToolbar={false}`) and safeguarding all `.split()` string operations against null/undefined fields.
- **19-Point Web Production Launch & Compliance**:
  - **Zero Client Secrets**: Bhashini ULCA & Google Cloud TTS credentials remain strictly server-side behind `/api/tts/synthesize` (1,000-character limit) and non-secret voice preference endpoints.
  - **Legal, Privacy & Consent**: Clean pathname routes `/privacy-policy`, `/terms`, `/verse/:id`, and a `noindex` 404 page; DPDP Act 2023 & GDPR disclosures for transient TTS processing; explicit opt-in Cookie Consent banner gating Google Analytics telemetry.
  - **SEO, Accessibility & Performance**: `1200x630` `og-image.png`, `apple-touch-icon.png`, `favicon.svg`, `site.webmanifest`, pinch-to-zoom viewport, `aria-hidden="true"` decorative SVGs, `role="alert"` validation with anti-spam honeypot/rate-limiting, `React.lazy` code splitting, and Workbox precache exclusions.

### 14. Paper-Cut UI/UX, Festive Toran Animations, Brahma Muhurta & Pooja Sharing Blueprint (v1.0.7)
- **Paper-Cut UI/UX & Festive Toran Garlands**: Consistent Paper-Cut tokens across cards, modals, and popovers; gentle wind keyframe sway animations on header and footer garlands with interactive spring-physics hover reactions; compact vertical footer preserving essential links.
- **Brahma Muhurta Alarm & Verse Quick-Actions**: Integrated `BrahmaMuhurtaAlarmBanner` / `BrahmaMuhurtaTimer`, verse copy/share/hover/bookmark quick-actions, and Devotee Feedback & Rating module.
- **Collapsible Pandit Ji Cards & Compact Filters**: All cards default to collapsed (`Expand all / Collapse all` toggle), smooth accordion transitions, compact filter bar with collapsible advanced filters drawer, and dark-mode-safe chips.
- **Pooja Quick-Action Rail, Single Share Button & Privacy**: Collapsed card `WhatsApp` (`Ref: SS-…` attribution) + `Call` (`tel:+` E.164, quiet-hours IST confirmation, zero-deposit note, Report trigger); single persistent header **Share** button (duplicate bottom Share buttons removed) with DPDP phone redaction (`src/utils/panditShare.ts`); `?pandit=` deep-link auto-expand; JSON-LD `telephone` redaction; and PII-free telemetry (`src/utils/panditTelemetry.ts`).
- **Dynamic-Import Resilience (`lazyWithRetry`)**: All 12 lazy-loaded routes and modals in `src/App.tsx` plus `ErrorBoundary.tsx` recover automatically from stale ES module chunks with a 350ms retry and guarded single reload.

### 15. PWA Master Spec, Smooth Daily Shloka Fade-In & Preview Stability (v1.0.8)
- **Smooth Shloka Transitions**: Compositor-only `pcShlokaFadeIn` / `.pc-shloka-fade-in` fade-in and gentler slide transitions when switching daily shloka verses (respecting `prefers-reduced-motion`).
- **Paper-Cut PWA Suite**: `useOnlineStatus`, `usePWAInstall`, `useSWUpdate`, `PWAInstallButton`, `SWUpdateToast`, `OfflineIndicator`, `OfflineFallbackView`, and `OfflineStoragePanel` (in `MoreView.tsx`) with safe-area insets.
- **Dev Preview Stability & Strict Hosting Headers**: `devOptions.enabled: false` in HMR-less preview iframes, self-unregistering `/dev-sw.js` stub in `server.ts`, guarded `controllerchange` reload in `useSWUpdate.ts` (explicit user refresh only), and `no-cache` SW + `application/manifest+json` headers across `server.ts`, `firebase.json`, `vercel.json`, and `public/_headers`.

---

## 🏗️ Technical Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT VIEWPORT                                │
│                                                                             │
│  ┌─────────────────────────┐             ┌───────────────────────────────┐  │
│  │   Seeker Sanctuary      │             │   Admin Operations Console    │  │
│  │   (sutrasparsh.com)     │             │   (admin.sutrasparsh.com)     │  │
│  │                         │             │                               │  │
│  │  • Scripture Reader     │             │  • Executive Dashboard        │  │
│  │  • Paninian Look Closer │             │  • Scripture Publisher CMS    │  │
│  │  • 432Hz Audio Engine   │             │  • Ingestion Pipelines        │  │
│  │  • Purohit Directory    │             │  • Seeker Profiles & Seva     │  │
│  │  • Sadhana Journey      │             │  • SRE Observability Matrix   │  │
│  │  • Community Board      │             │  • Phase 1/Phase 2 Gateways   │  │
│  └───────────┬─────────────┘             └───────────────┬───────────────┘  │
│              │                                           │                  │
└──────────────┼───────────────────────────────────────────┼──────────────────┘
               │                                           │
               ▼                                           ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          EXPRESS 5 BACKEND PROXY                            │
│                                                                             │
│  • REST API Gateway (/api/content, /api/health, /api/metrics)               │
│  • Security Middleware (CSP, HSTS, Rate Limiting, XSS Sanitization)         │
│  • Inverted Search Index (Sub-15ms Devanagari/IAST Lookups)                │
│  • Google Cloud TTS Integration & Phonetic SSML Proxy                       │
│  • Robots.txt & Sitemap.xml SEO Cache Handlers                              │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      PERSISTENCE & INFRASTRUCTURE                           │
│                                                                             │
│  • Google Cloud Firestore (Canonical scriptures, seekers, audit trails)     │
│  • Resilient In-Memory Fallback Repository (Zero-credential local mode)     │
│  • Web Audio API Synthesizer (432Hz carrier wave, Tanpura/Om drone)        │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 📂 Repository Directory Layout

```
/
├── .github/
│   └── workflows/                 # Separate CI, Pooja QA, security, docs & release workflows
├── backend/
│   └── importer/                  # Ingestion pipeline, collectors, and TTS benchmark
│       ├── src/audio/             # Google TTS providers and latency runners
│       ├── src/collectors/        # Source scripture collectors
│       └── src/normalizers/       # Paninian and Devanagari normalizers
├── docs/                          # Architectural specifications and phase reports
│   ├── architecture/              # Separation specifications
│   ├── deployment/                # Environment matrices, release notes, runbooks
│   └── PHASE_STATUS_REPORT.md     # Phase-by-phase deliverables matrix
├── public/                        # Static assets, PWA manifest, and brand marks
│   ├── logo.svg                   # Official sunrise brand crest
│   ├── icon-1024.png              # High-resolution 1024x1024 master icon
│   ├── manifest.webmanifest       # PWA configuration (synced w/ site.webmanifest & manifest.json)
│   ├── sw-pwa-media.js            # Range-206 offline audio & cache cleanup worker
│   ├── sw-notifications.js        # Brahma Muhurta push & notification handler
│   ├── _headers                   # Netlify/Cloudflare SW & manifest cache headers
│   ├── robots.txt                 # Search crawler rules
│   └── sitemap.xml                # Canonical URL XML index
├── scripts/
│   ├── ci-verify.ts               # CI/CD 10-Stage verification pipeline runner
│   ├── generate-pwa-icons.ts      # 192/512/512-maskable PWA icon generator
│   └── generate-brand-icons.ts    # Resvg-powered automated asset generator
├── src/
│   ├── admin/                     # Admin Operations Console application shell
│   ├── components/                # Reusable UI components (Modals, Headers, Nav)
│   ├── config/                    # Environment, versioning, and feature configurations
│   ├── data/                      # Canonical scriptures, purohits, and commentaries
│   ├── db/                        # Database repository and fallback layers
│   ├── features/                  # Domain modules (WordExplorer, Audio, Journey)
│   ├── routes/                    # Express backend REST route handlers
│   ├── services/                  # Business logic (Auth, Audio, Search, Billing)
│   ├── styles/                    # Global CSS and high-contrast theme overrides
│   ├── testing/                   # Automated test suites and release gates
│   │   ├── system-testing-matrix.test.ts  # System Testing Matrix (TC-SYS-01 to 09)
│   │   ├── api-endpoints.test.ts          # Express API route verification
│   │   ├── pandit-services.test.ts        # Purohit directory & WhatsApp tests
│   │   ├── journey-relocation.test.ts     # Sanctuary consolidation tests
│   │   ├── theme-restriction-and-community.test.ts # Theme and community tests
│   │   ├── daily-goal-celebration.test.ts # 15-min daily goal & confetti tests
│   │   ├── seo-compliance.test.ts         # Dynamic head tags & schema tests
│   │   └── phase12-release-gate.ts        # 5 Mandatory exit criteria
│   ├── App.tsx                    # Root routing shell & modal providers
│   ├── main.tsx                   # React 19 entry point
│   └── SutraSparshTempleApp.tsx   # Sanctuary primary shell
├── index.html                     # HTML5 entry with SEO tags and noscript fallback
├── package.json                   # Dependencies, build scripts, and test triggers
├── server.ts                      # Express 5 backend server entry point
├── TEST_RESULTS.md                # Full test results documentation
└── tsconfig.json                  # Strict TypeScript 6 configuration
```

---

## 🚀 Complete Guide: GitHub Pull, Push, Build & Run Commands

### 1. Prerequisites
- **Node.js**: v20.x or v22.x LTS (`node -v`)
- **npm**: v10.x or higher (`npm -v`)
- **Git**: v2.30+ (`git --version`)

---

### 2. GitHub Repository Setup & Remote Commands

#### Check Existing Remote Configuration
```bash
git remote -v
```

#### Set Up or Update Remote Origin
```bash
# Using HTTPS
git remote add origin https://github.com/<your-username>/<your-repo-name>.git

# Or if origin already exists, update URL:
git remote set-url origin https://github.com/<your-username>/<your-repo-name>.git

# Using SSH (recommended if SSH keys configured)
git remote set-url origin git@github.com:<your-username>/<your-repo-name>.git
```

#### Configure Git Identity
```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

---

### 3. Pulling Changes from GitHub

#### Standard Pull (Main Branch)
```bash
# Fetch latest remote references and tags
git fetch origin --tags

# Pull with rebase to keep clean, linear commit history
git pull origin main --rebase
```

#### Pulling with Uncommitted Local Work (Stash & Restore)
```bash
# 1. Stash uncommitted changes
git stash save "wip-local-changes"

# 2. Pull latest upstream commits
git pull origin main --rebase

# 3. Re-apply stashed changes
git stash pop
```

#### Discard Local Working Directory & Match Remote Exactly (Hard Reset)
```bash
# CAUTION: Permanently discards local uncommitted changes
git fetch origin
git reset --hard origin/main
```

---

### 4. Committing Changes & Applying Release Labels / Tags

#### Stage & Commit Code
```bash
# Check working tree status
git status

# Stage all modified, created, and deleted files
git add .

# Create semantic commit with release labels
git commit -m "feat(sutrasparsh): v1.0.7 paper-cut ui, toran physics, pooja sharing/privacy, lazyWithRetry, docs & workflows

- Unify Paper-Cut UI/UX, festive toran wind + spring-physics hover garlands, and compact footer
- Wire Brahma Muhurta alarm banner/timer, verse quick-actions, and devotee feedback & rating module
- Collapse Pandit Ji cards by default with compact filter bar, WhatsApp/Call quick-action rail & quiet-hours IST confirmation
- Keep single persistent header Share button with DPDP phone redaction, ?pandit= deep-link auto-expand, JSON-LD telephone redaction & PII-free telemetry
- Add lazyWithRetry dynamic-import recovery across all 12 lazy routes/modals and ErrorBoundary
- Update all documentation and add 5 separate GitHub Actions workflows under .github/workflows/

Labels:
- release:v1.0.7
- ui:paper-cut-toran
- feature:pooja-share-whatsapp-call
- privacy:dpdp-phone-redaction
- fix:lazy-import-recovery
- ci:github-workflows
- docs:sync-v1.0.7
- status:verified-ready"
```

#### Apply Semantic Git Tags & GitHub Labels
```bash
# Create annotated release tag
git tag -a v1.0.7-papercut-pooja-resilience -m "Release v1.0.7: Paper-Cut UI, Toran Physics, Pooja Share/Privacy, lazyWithRetry, Docs & Workflows"

# Optional: create matching repository labels via GitHub CLI (requires authenticated gh & remote)
gh label create "release:v1.0.7" --color "B8801F" --description "v1.0.7 release scope" --force
gh label create "ui:paper-cut-toran" --color "D96500" --description "Paper-Cut UI/UX & festive toran animations" --force
gh label create "feature:pooja-share-whatsapp-call" --color "0E8A16" --description "Pooja collapsible cards, Share, WhatsApp & Call" --force
gh label create "privacy:dpdp-phone-redaction" --color "5319E7" --description "DPDP phone & JSON-LD redaction + PII-free telemetry" --force
gh label create "fix:lazy-import-recovery" --color "D73A4A" --description "Dynamic import retry & ErrorBoundary recovery" --force
gh label create "ci:github-workflows" --color "1D76DB" --description "GitHub Actions CI/QA/security/docs/release workflows" --force
gh label create "docs:sync-v1.0.7" --color "0075CA" --description "Documentation synchronized to v1.0.7" --force
gh label create "status:verified-ready" --color "2CBE4E" --description "Build, lint & deterministic tests passing" --force

# Verify tags
git tag -l -n2
```

---

### 5. Pushing Changes & Labels to GitHub

```bash
# Push commits to main branch
git push origin main

# Push all tags and labels to remote
git push origin --tags

# Push both branch and tags in a single operation
git push origin main --follow-tags
```

---

### 6. Installing Dependencies

```bash
# Standard dependency installation
npm install

# Or clean, deterministic install from package-lock.json (CI environments)
npm ci
```

---

### 7. Building the Application

```bash
# 1. Typecheck & Lint analysis (Zero TypeScript errors)
npm run lint

# 2. Compile full-stack production bundle:
#    - Builds Vite client assets to dist/
#    - Bundles Express backend into self-contained dist/server.cjs
npm run build
```

---

### 8. Running the Application

#### Development Mode (Express 5 + Vite Dev Middleware)
```bash
# Starts the full-stack server on http://localhost:3000
# (Rate limiting is bypassed in development mode to allow rapid local testing)
npm run dev
```

#### Production Mode
```bash
# Starts the compiled production bundle from dist/server.cjs on port 3000
npm start
```

---

### 9. Testing & Quality Assurance Verification

SutraSparsh features a comprehensive automated test suite covering **28 verification commands in `npm test`** plus dedicated audio, UI, feedback, and fallback suites running headlessly in Node.js via `tsx`, orchestrated by **5 separate GitHub Actions workflows** under `.github/workflows/`:
- `ci-quality.yml` (core lint, build & deterministic suites)
- `pooja-services-qa.yml` (path-filtered Pooja & Pandit Ji 92-assertion suite)
- `security-and-compliance.yml` (19-point compliance 39/39, secret scan & `npm audit`)
- `docs-and-workflows-lint.yml` (YAML & Markdown link validation)
- `release-and-labels.yml` (tag/manual build artifacts, release notes & label sync)

```bash
# Execute master test verification suite (28 commands + CI/CD release gate)
npm test

# Run individual test suites
npm run test:aarti              # Sandhya Aarti Catalog, Sync, Reminders & SEO/GEO (60/60)
npm run test:festival           # Festival Overlay, Panchang JSON & Domains (55/55)
npm run test:pwa                # PWA Master Spec Compliance Audit (34/34)
npm run test:admin-auth         # Admin Console Route & RBAC Protection (16/16)
npm run test:system             # System Testing Matrix (TC-SYS-01 to TC-SYS-09)
npm run test:api                # Live Express 5 REST API Endpoints
npm run test:compliance         # 19-Point Web Production Launch & Compliance Audit (39/39)
npm run test:chip-glow          # Selected Chip Subtle Glow Tokens & A11y Audit (35/35)
npm run test:shloka-sync        # Shloka State Synchrony SSOT & /api/v1/wisdom/*
npm run test:split-safety       # Null-Safe .split() Regression Suite
npm run test:toolbar-visibility # Top Toolbar Look Closer Visibility (= false) Check
npm run test:bhashini           # Bhashini Server-Proxy & Indic-TTS Unit Tests (27/27)
npm run test:soundscape         # Ambient Soundscape Selector & Tanpura Drone (53/53)
npm run test:theme-observer     # Unified ThemeObserver Root Synchronization (68/68)
npm run test:relocation         # Sanctuary Journey Consolidation & Hook Safety (23/23)
npm run test:services           # Vedic Purohit Directory, Share, Privacy & WhatsApp (92/92)
npm run test:themes             # Theme Whitelist & Contrast Guards (66/66)
npm run test:community          # Community Board Satsang Discussions (49/49)
npm run test:goal               # 15-Minute Daily Sadhana Goal & Celebrations (38/38)
npm run test:seo                # Dynamic Head Metadata & Schema.org JSON-LD (51/51)
npm run test:gate               # Phase 12 Production Release Gate (5 Criteria)
npm run ci:verify               # 10-Stage Pipeline, Smoke Tests & Launch Gate

# Additional standalone suites via tsx
npx tsx src/testing/paper-cut-ui-ux.test.ts
npx tsx src/testing/verse-quick-actions.test.ts
npx tsx src/testing/brahma-muhurta-and-transitions.test.ts
npx tsx src/testing/devotee-feedback-module.test.ts
```

---

## 🔒 Security & Data Integrity

- **Strict Role-Based Access Control (RBAC)**: Fine-grained permissions isolating administrative endpoints (`/admin`) from the public sanctuary.
- **Zero Client Secrets**: Bhashini ULCA and Google Cloud TTS API credentials remain strictly server-side behind `/api/tts/synthesize` (bounded to 1,000 characters), with zero `VITE_BHASHINI_*` exposure in client bundles.
- **Timing-Safe Token Verification**: Cryptographic constant-time comparison on administrative headers to defend against side-channel timing attacks.
- **HTTP Security Headers & HTTPS Enforcement**: Express `trust proxy` HTTPS redirect in production plus automated injection of Content Security Policy (`CSP` with `frame-ancestors *` and opt-in GA4 `googletagmanager.com`), `Strict-Transport-Security` (HSTS), `Permissions-Policy`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy`.
- **Anti-Spam & Rate Limiting**: Token-bucket rate limiting on API routes alongside client/server honeypots, sliding-window throttling, and URL-spam guards on interactive forms.
- **Consent-Gated Privacy & Sanitized Inputs**: DPDP Act 2023 & GDPR opt-in cookie consent gating analytics scripts, paired with input sanitization preserving sacred Sanskrit diacritics while neutralizing XSS vectors.

---

## 📄 License & Attribution

This project is licensed under the [MIT License](LICENSE).  
Canonical Sanskrit scriptures are preserved in the public domain for universal seeker contemplation.

*Dedicated to the timeless wisdom of the Rishis and the seeker within every human heart.*
