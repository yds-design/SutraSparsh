import type { AdminRole } from "../types/admin";

export interface AuthorizedAdminEntry {
  email: string;
  role: AdminRole;
  displayName?: string;
  uid?: string;
  primary?: boolean;
  source: "bootstrap" | "env" | "runtime" | "firestore";
  addedAt: string;
  addedBy?: string;
  notes?: string;
}

/**
 * Bootstrapped verified owner emails (synchronized with firestore.rules isAdmin()).
 * These primary owners always retain access to /admin and admin.sutrasparsh.com
 * to prevent accidental lockout.
 */
export const BOOTSTRAP_ADMIN_ALLOWLIST: AuthorizedAdminEntry[] = [
  {
    email: "vishal.kr.gupta@gmail.com",
    role: "SUPER_ADMIN",
    displayName: "Vishal Gupta (Platform Owner)",
    primary: true,
    source: "bootstrap",
    addedAt: "2026-01-01T00:00:00.000Z",
    notes: "Primary SutraSparsh project owner (sutrasparsh-17a55)",
  },
  {
    email: "your.daily.shloka@gmail.com",
    role: "SUPER_ADMIN",
    displayName: "SutraSparsh Editorial Owner",
    primary: true,
    source: "bootstrap",
    addedAt: "2026-01-01T00:00:00.000Z",
    notes: "Canonical Sanskrit curation owner",
  },
];

export function normalizeAdminEmail(email?: string | null): string {
  return (email || "").trim().toLowerCase();
}

export function parseAllowedEmailsCsv(csv?: string | null): string[] {
  if (!csv || typeof csv !== "string") return [];
  return csv
    .split(",")
    .map((item) => normalizeAdminEmail(item))
    .filter((item) => item.includes("@"));
}

/**
 * Resolves static client-visible allowlisted emails from bootstrap + VITE_ADMIN_ALLOWED_EMAILS.
 * Server-side authorization remains authoritative via /api/admin/auth/firebase-session.
 */
export function getClientBootstrapAllowlist(envCsvOverride?: string): AuthorizedAdminEntry[] {
  const entries = [...BOOTSTRAP_ADMIN_ALLOWLIST];
  const seen = new Set(entries.map((e) => normalizeAdminEmail(e.email)));

  const envCsv =
    envCsvOverride ??
    (typeof process !== "undefined" && process.env ? process.env.VITE_ADMIN_ALLOWED_EMAILS || "" : "");
  for (const email of parseAllowedEmailsCsv(envCsv)) {
    if (!seen.has(email)) {
      seen.add(email);
      entries.push({
        email,
        role: "OPERATIONS_ADMIN",
        source: "env",
        addedAt: new Date().toISOString(),
        notes: "Configured via VITE_ADMIN_ALLOWED_EMAILS",
      });
    }
  }

  return entries;
}
