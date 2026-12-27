# Security Policy

SutraSparsh takes the security, privacy, and sacred integrity of its platform and community seriously. For detailed architectural controls and penetration test vectors, see [`docs/security_spec.md`](docs/security_spec.md).

---

## Supported Versions

| Version | Supported |
| --- | :---: |
| `1.0.9` (current) | Yes |
| `1.0.8` | Security fixes only |
| `< 1.0.8` | No |

---

## Reporting a Vulnerability

**Do not open a public GitHub issue for security vulnerabilities.**

Please report security issues privately to the SutraSparsh maintainers with:
1. A clear description of the vulnerability and potential impact.
2. Steps to reproduce (or a minimal proof-of-concept).
3. Affected URL, route, or file path (e.g., `sutrasparsh.in`, `admin.sutrasparsh.in`, `/api/*`).
4. Any suggested remediation.

We aim to acknowledge reports within **48 hours** and provide an initial triage assessment within **5 business days**.

---

## Security Baselines Enforced

- **Zero Client Secrets**: `BHASHINI_*`, Google Cloud TTS, Firebase Admin credentials, and `ADMIN_SECRET_KEY` stay strictly server-side behind Express `/api/*` proxy routes.
- **Role-Based Admin Isolation**: Administrative views on `admin.sutrasparsh.in` / `/admin` require Firebase Authentication, verified email claims, allowlist membership, and `noindex, nofollow` crawler directives.
- **Strict Transport & Content Headers**: HSTS, CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` are enforced in Express (`server.ts`) and hosting configs (`firebase.json`, `vercel.json`, `public/_headers`).
- **Safe External Media**: Sandhya Aarti audio URLs are restricted to HTTPS (or same-origin relative paths) and validated via `isSafeAudioUrl`.
- **Privacy & Consent (DPDP Act 2023 / GDPR)**: Analytics scripts load only after explicit opt-in consent; Purohit phone numbers are redacted by default in shares and public JSON-LD; local telemetry stores zero PII.
- **Immutable Audit Logs & Input Sanitization**: Firestore rules enforce default-deny, owner-scoped subcollections, append-only audit logs, and script-tag stripping while preserving Devanagari and IAST diacritics.
