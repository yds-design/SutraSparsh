# Contributing to SutraSparsh (सूत्रस्पर्श)

Thank you for helping preserve and share classical Sanskrit wisdom through a calm, ad-free digital sanctuary.

---

## 1. Local Setup

- **Prerequisites:** Node.js `>= 20`, npm `>= 10`
- **Install dependencies:** `npm install`
- **Environment:** Copy `.env.example` to `.env` if needed. Do **not** commit secrets or service account JSON files.
- **Run dev server:** `npm run dev` (starts Express 5 + Vite middleware on `http://localhost:3000`)

---

## 2. Core Engineering Rules

1. **Respect Sacred Content**:
   - Never fabricate Sanskrit shlokas, translations, or festival dates.
   - Festival dates (`public/festivals-<year>.json`) must be verified against Drik Panchang (New Delhi, IST) before setting `verified: true` (see [`docs/FESTIVAL_OVERLAY.md`](docs/FESTIVAL_OVERLAY.md)).
   - Keep **Sandhya Aarti** free for all seekers without paywalls (see [`docs/SANDHYA_AARTI.md`](docs/SANDHYA_AARTI.md)).
2. **Domain Separation**:
   - Public sanctuary routes belong on `sutrasparsh.in` / `sutrasparsh.com`.
   - Administrative routes belong under `/admin` and `admin.sutrasparsh.in` / `admin.sutrasparsh.com`, gated by Firebase Auth and RBAC (`src/services/admin-auth.service.ts`).
3. **Security & Privacy**:
   - Never expose API keys or private credentials in client code or `VITE_*` variables. Route synthesis calls through `/api/*`.
   - Preserve DPDP Act 2023 & GDPR redaction rules (no raw phone numbers or PII in share payloads or telemetry).
   - Follow [`SECURITY.md`](SECURITY.md) and [`docs/security_spec.md`](docs/security_spec.md).
4. **Styling & Accessibility**:
   - Use Tailwind CSS and existing Paper-Cut design tokens.
   - Maintain WCAG AA/AAA contrast, keyboard navigation, `aria-label`s, and `prefers-reduced-motion` support.
   - Support mobile (`375×812`) with zero horizontal overflow.

---

## 3. Required Checks Before Opening a PR

```bash
npm run lint    # Strict TypeScript check (tsc --noEmit)
npm run build   # Vite client bundle + esbuild server bundle
npm test        # Full 28-command automated test suite + CI release gate
```

Targeted suites for common areas:
- `npm run test:aarti` — Sandhya Aarti catalog, sync engine, reminders, SEO/GEO & wiring (`60/60`)
- `npm run test:festival` — Festival Overlay engine, sacred-content rules & JSON schemas (`55/55`)
- `npm run test:seo` — Meta tags, JSON-LD, `robots.txt` & `sitemap.xml` (`51/51`)
- `npm run test:pwa` — Manifests, icons, Workbox SW, Range-206 audio & offline storage (`34/34`)
- `npm run test:admin-auth` — Admin console route & RBAC protection (`16/16`)
- `npm run test:compliance` — 19-point web production compliance (`39/39`)

---

## 4. Documentation & Pull Request Standards

- Update relevant `.md` files (including `CHANGELOG.md`, `features.md`, `docs/*.md`, and `TEST_RESULTS.md`) whenever adding or changing routes, schemas, headers, or user-facing features.
- Keep pull requests focused, small, and linked to an issue or BRD requirement.
- Ensure all checks in `.github/workflows/` pass before requesting review.
- By contributing, you agree to abide by our [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
