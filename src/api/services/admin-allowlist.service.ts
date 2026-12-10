import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { AdminRole } from "../../types/admin.js";
import {
  BOOTSTRAP_ADMIN_ALLOWLIST,
  normalizeAdminEmail,
  parseAllowedEmailsCsv,
  type AuthorizedAdminEntry,
} from "../../config/admin-allowlist.js";

const RUNTIME_ALLOWLIST_FILE = path.join(os.tmpdir(), "sutrasparsh-admin-allowlist.json");

const VALID_ROLES: AdminRole[] = [
  "SUPER_ADMIN",
  "CONTENT_ADMIN",
  "IMPORT_ADMIN",
  "OPERATIONS_ADMIN",
  "MONETIZATION_ADMIN",
  "SUPPORT_ADMIN",
];

class AdminAllowlistService {
  private runtimeEntries: Map<string, AuthorizedAdminEntry> = new Map();

  constructor() {
    this.loadRuntimeEntries();
  }

  private loadRuntimeEntries(): void {
    try {
      if (!fs.existsSync(RUNTIME_ALLOWLIST_FILE)) return;
      const raw = fs.readFileSync(RUNTIME_ALLOWLIST_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          const email = normalizeAdminEmail(item?.email);
          if (email && email.includes("@")) {
            this.runtimeEntries.set(email, {
              email,
              role: VALID_ROLES.includes(item.role) ? item.role : "OPERATIONS_ADMIN",
              displayName: item.displayName || undefined,
              uid: item.uid || undefined,
              primary: false,
              source: "runtime",
              addedAt: item.addedAt || new Date().toISOString(),
              addedBy: item.addedBy || undefined,
              notes: item.notes || undefined,
            });
          }
        }
      }
    } catch {
      // Ignore corrupt or missing runtime cache
    }
  }

  private persistRuntimeEntries(): void {
    try {
      const list = Array.from(this.runtimeEntries.values());
      fs.writeFileSync(RUNTIME_ALLOWLIST_FILE, JSON.stringify(list, null, 2), "utf8");
    } catch {
      // Best-effort runtime persistence
    }
  }

  public listAuthorizedAdmins(): AuthorizedAdminEntry[] {
    const merged = new Map<string, AuthorizedAdminEntry>();

    // 1. Bootstrap owners
    for (const entry of BOOTSTRAP_ADMIN_ALLOWLIST) {
      merged.set(normalizeAdminEmail(entry.email), { ...entry });
    }

    // 2. Environment variables (ADMIN_ALLOWED_EMAILS / VITE_ADMIN_ALLOWED_EMAILS)
    const envCsv =
      process.env.ADMIN_ALLOWED_EMAILS ||
      process.env.VITE_ADMIN_ALLOWED_EMAILS ||
      "";
    for (const email of parseAllowedEmailsCsv(envCsv)) {
      if (!merged.has(email)) {
        merged.set(email, {
          email,
          role: "SUPER_ADMIN",
          source: "env",
          addedAt: new Date().toISOString(),
          notes: "Configured via ADMIN_ALLOWED_EMAILS",
        });
      }
    }

    // 3. Dynamically added admin users
    for (const [email, entry] of this.runtimeEntries.entries()) {
      if (!merged.has(email)) {
        merged.set(email, { ...entry });
      }
    }

    return Array.from(merged.values());
  }

  public getAuthorizedAdmin(email?: string | null, uid?: string | null): AuthorizedAdminEntry | null {
    const normEmail = normalizeAdminEmail(email);
    const all = this.listAuthorizedAdmins();

    if (normEmail) {
      const byEmail = all.find((entry) => normalizeAdminEmail(entry.email) === normEmail);
      if (byEmail) return byEmail;
    }

    if (uid) {
      const byUid = all.find((entry) => entry.uid && entry.uid === uid);
      if (byUid) return byUid;
    }

    return null;
  }

  public isAuthorized(email?: string | null, uid?: string | null): boolean {
    return this.getAuthorizedAdmin(email, uid) !== null;
  }

  public addAuthorizedAdmin(params: {
    email: string;
    role?: AdminRole;
    displayName?: string;
    uid?: string;
    addedBy?: string;
    notes?: string;
  }): AuthorizedAdminEntry {
    const email = normalizeAdminEmail(params.email);
    if (!email || !email.includes("@")) {
      throw new Error("A valid email address is required to grant admin access.");
    }

    const existingPrimary = BOOTSTRAP_ADMIN_ALLOWLIST.find(
      (e) => normalizeAdminEmail(e.email) === email
    );
    if (existingPrimary) {
      return existingPrimary;
    }

    const role: AdminRole =
      params.role && VALID_ROLES.includes(params.role) ? params.role : "CONTENT_ADMIN";

    const entry: AuthorizedAdminEntry = {
      email,
      role,
      displayName: params.displayName?.trim() || undefined,
      uid: params.uid?.trim() || undefined,
      primary: false,
      source: "runtime",
      addedAt: new Date().toISOString(),
      addedBy: params.addedBy || "admin-operator",
      notes: params.notes?.trim() || undefined,
    };

    this.runtimeEntries.set(email, entry);
    this.persistRuntimeEntries();
    return entry;
  }

  public removeAuthorizedAdmin(email: string): { removed: boolean; reason?: string } {
    const norm = normalizeAdminEmail(email);
    const isBootstrap = BOOTSTRAP_ADMIN_ALLOWLIST.some(
      (e) => normalizeAdminEmail(e.email) === norm
    );
    if (isBootstrap) {
      return {
        removed: false,
        reason: "Primary bootstrapped owner accounts cannot be removed from runtime UI.",
      };
    }

    const deleted = this.runtimeEntries.delete(norm);
    if (deleted) {
      this.persistRuntimeEntries();
      return { removed: true };
    }

    return {
      removed: false,
      reason: "User was not found in runtime allowlist (or is set via environment variable).",
    };
  }
}

export const adminAllowlistService = new AdminAllowlistService();
