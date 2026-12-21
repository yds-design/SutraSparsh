# SutraSparsh — CI/CD Build & Test Pipeline Specification (Phase 13 / M20.2)

This specification defines the multi-phase Continuous Integration and Continuous Deployment (CI/CD) pipeline for SutraSparsh.

---

## 1. Build Pipeline Architecture

```text
┌──────────────┐
│  Git Commit  │
└──────┬───────┘
       ▼
┌──────────────┐
│   Install    │  (Deterministic npm clean install)
└──────┬───────┘
       ▼
┌──────────────┐
│     Lint     │  (ESLint syntax, import cleanliness, security rules)
└──────┬───────┘
       ▼
┌──────────────┐
│  Type Check  │  (TypeScript strict compiler verification - tsc --noEmit)
└──────┬───────┘
       ▼
┌──────────────┐
│  Unit Tests  │  (Schema validation, normalizers, math & audio synthesizer)
└──────┬───────┘
       ▼
┌──────────────┐
│  Prod Build  │  (Vite bundle + esbuild server.cjs with external packages)
└──────────────┘
```

---

## 2. Test Pipeline & Quality Gates

```text
┌─────────────────┐
│ Production Build│
└────────┬────────┘
         ▼
┌─────────────────┐
│   Unit Tests    │  (Content schemas, Sanitizers, Cache eviction logic)
└────────┬────────┘
         ▼
┌─────────────────┐
│Integration Tests│  (Content repository, Firestore fallback, Importer pipelines)
└────────┬────────┘
         ▼
┌─────────────────┐
│ Security Tests  │  (Dirty Dozen threat suite, timing-safe auth, ReDoS, XSS)
└────────┬────────┘
         ▼
┌─────────────────┐
│  E2E Test Matrix│  (Master 15-Workflow certification E2E-001 - E2E-015)
└────────┬────────┘
         ▼
┌─────────────────┐
│Performance Gates│  (P95 Search < 50ms, P95 Read < 30ms, Cache hit > 75%)
└────────┬────────┘
         ▼
┌─────────────────┐
│ Release Sign-Off│  (Phase 12 Exit Gate -> Ready for Production Deployment)
└─────────────────┘
```

---

## 3. Automated Stage Gates

| Stage | Command / Evaluator | Exit Criteria | Blocking Action |
| :--- | :--- | :--- | :--- |
| **Lint & Syntax** | `npm run lint` | 0 TypeScript/syntax errors, 0 unresolved imports | Fails build |
| **Production Build** | `npm run build` | Clean Vite client + esbuild `dist/server.cjs` compilation | Fails build |
| **Master Test Matrix** | `npm test` | All 26 verification commands (`pwa-compliance`, `verse-quick-actions`, `brahma-muhurta-and-transitions`, `paper-cut-ui-ux`, `pandit-services`, `web-compliance-19pt`, `chip-glow`, `shloka-state-synchrony`, `split-null-safety`, `toolbar-look-closer-visibility`, `seo-compliance`, `phase12-release-gate`, `ci-verify`, etc.) PASSED | Blocks deployment |
| **PWA Compliance Suite** | `npm run test:pwa` | **34/34** assertions (manifests, PNG icons, Workbox `prompt` & `devOptions: false`, Range-206 audio VM check, IndexedDB & sync queue, hosting headers, Media Session API, safe-area insets) PASSED | Blocks deployment |
| **Pandit Services Suite** | `npm run test:services` | **92/92** assertions (collapsed cards, WhatsApp E.164, quiet hours IST, single share button, DPDP redaction, JSON-LD, telemetry, deep-link auto-expand) PASSED | Blocks deployment |
| **19-Pt Compliance** | `npm run test:compliance` | **39/39** assertions (zero client secrets, HSTS/CSP, DPDP/GDPR consent, SEO, A11y, `lazyWithRetry`) PASSED | Blocks deployment |
| **Security Suite** | `POST /api/tests/security` | 10/10 threat vectors PASSED | Blocks deployment |
| **E2E Matrix** | `POST /api/tests/e2e` | 15/15 workflows PASSED | Blocks deployment |
| **Performance SLA** | `POST /api/tests/performance` | Search P95 < 50ms, Read P95 < 30ms | Blocks deployment |
| **Phase 12 Gate** | `npm run test:gate` | All 5 criteria certified green | Release blocked |

---

## 4. GitHub Actions Workflow Catalog (`.github/workflows/`)

| Workflow File | Trigger | Purpose |
| :--- | :--- | :--- |
| `.github/workflows/ci-quality.yml` | `push`, `pull_request` on `main` | Core CI: `npm ci`, `npm run lint`, `npm run build`, and deterministic unit/UI/SEO/compliance suites |
| `.github/workflows/pooja-services-qa.yml` | Path-filtered (`src/components/services/**`, `src/utils/pandit*`, `src/utils/whatsapp-deep-link.ts`, `src/testing/pandit-services.test.ts`) + manual | Dedicated Pooja & Pandit Ji regression check (92 assertions) and type/build gate |
| `.github/workflows/security-and-compliance.yml` | `push`, `pull_request`, weekly schedule, manual | 19-point web compliance (`39/39`), security secret-leak scan (`VITE_BHASHINI_`, private keys), and `npm audit --omit=dev --audit-level=high` |
| `.github/workflows/docs-and-workflows-lint.yml` | Changes to `**/*.md` or `.github/workflows/**` | YAML syntax validation for workflows and relative Markdown link/required-doc integrity checks |
| `.github/workflows/release-and-labels.yml` | Tag push `v*` or manual `workflow_dispatch` | Full verification, `dist/` artifact upload, GitHub Release generation, and optional repository label sync via `gh` CLI |

> **Note:** External live-TTS audio tests (`audio-playback.test.ts`) are intentionally isolated from blocking core CI to avoid flaky failures caused by upstream TTS timeouts.

