import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut, type User as FirebaseUser } from "firebase/auth";
import { doc, getDocFromServer } from "firebase/firestore";
import type { AdminRole, AdminDomain, AdminAction, AdminUser, AdminAuditEntry } from "../types/admin";
import { auth, db, googleAuthProvider, validateFirestoreConnection } from "./firebase.client";
import { getClientBootstrapAllowlist, normalizeAdminEmail } from "../config/admin-allowlist";

export const ROLE_PERMISSIONS: Record<AdminRole, Record<AdminDomain, AdminAction[]>> = {
  SUPER_ADMIN: {
    dashboard: ["view", "export"],
    content: ["view", "create", "edit", "delete", "publish", "export"],
    festivals: ["view", "create", "edit", "delete", "publish", "export"],
    "sandhya-aarti": ["view", "create", "edit", "delete", "publish", "export"],
    services: ["view", "create", "edit", "delete", "publish", "export"],
    journey: ["view", "create", "edit", "delete", "publish", "export"],
    imports: ["view", "create", "execute", "export"],
    users: ["view", "create", "edit", "delete", "export"],
    monetization: ["view", "create", "edit", "execute", "export"],
    operations: ["view", "execute", "export"],
    settings: ["view", "create", "edit", "delete"],
  },
  CONTENT_ADMIN: {
    dashboard: ["view"],
    content: ["view", "create", "edit", "delete", "publish", "export"],
    festivals: ["view", "create", "edit", "publish", "export"],
    "sandhya-aarti": ["view", "create", "edit", "publish", "export"],
    services: ["view", "create", "edit", "publish"],
    journey: ["view", "create", "edit", "export"],
    imports: ["view"],
    users: ["view"],
    monetization: [],
    operations: ["view"],
    settings: [],
  },
  IMPORT_ADMIN: {
    dashboard: ["view"],
    content: ["view"],
    festivals: ["view"],
    "sandhya-aarti": ["view"],
    services: ["view"],
    journey: ["view"],
    imports: ["view", "create", "execute", "export"],
    users: [],
    monetization: [],
    operations: ["view"],
    settings: [],
  },
  OPERATIONS_ADMIN: {
    dashboard: ["view", "export"],
    content: ["view"],
    festivals: ["view", "edit", "export"],
    "sandhya-aarti": ["view", "edit", "export"],
    services: ["view", "edit"],
    journey: ["view", "export"],
    imports: ["view", "execute"],
    users: ["view"],
    monetization: ["view"],
    operations: ["view", "execute", "export"],
    settings: ["view", "edit"],
  },
  MONETIZATION_ADMIN: {
    dashboard: ["view", "export"],
    content: ["view"],
    festivals: ["view"],
    "sandhya-aarti": ["view"],
    services: ["view"],
    journey: ["view"],
    imports: [],
    users: ["view", "edit"],
    monetization: ["view", "create", "edit", "execute", "export"],
    operations: ["view"],
    settings: [],
  },
  SUPPORT_ADMIN: {
    dashboard: ["view"],
    content: ["view"],
    festivals: ["view"],
    "sandhya-aarti": ["view"],
    services: ["view", "edit"],
    journey: ["view"],
    imports: [],
    users: ["view", "edit"],
    monetization: ["view"],
    operations: ["view"],
    settings: [],
  },
};

export type AdminAuthStatus =
  | "initializing"
  | "unauthenticated"
  | "verifying"
  | "authorized"
  | "unauthorized";

export interface AdminAuthSnapshot {
  status: AdminAuthStatus;
  currentUser: AdminUser;
  baseRole: AdminRole;
  firebaseUser: {
    uid: string;
    email: string;
    displayName: string;
    photoURL?: string;
    emailVerified: boolean;
  } | null;
  error: string | null;
  verificationMethod?: string;
}

const DEFAULT_FALLBACK_ADMIN: AdminUser = {
  id: "adm-pending",
  name: "Unauthenticated Operator",
  email: "",
  role: "SUPPORT_ADMIN",
  mfaEnabled: true,
  lastLoginAt: new Date().toISOString(),
};

class AdminAuthService {
  private currentUser: AdminUser = { ...DEFAULT_FALLBACK_ADMIN };
  private baseRole: AdminRole = "SUPPORT_ADMIN";
  private adminKey: string = "sutrasparsh-admin-secret";
  private auditTrail: AdminAuditEntry[] = [];
  private authStatus: AdminAuthStatus = "initializing";
  private firebaseUserInfo: AdminAuthSnapshot["firebaseUser"] = null;
  private firebaseIdToken: string | null = null;
  private authError: string | null = null;
  private verificationMethod: string | undefined;
  private listeners: Set<(snapshot: AdminAuthSnapshot) => void> = new Set();
  private hasInitializedFirebaseAuth = false;

  constructor() {
    this.seedInitialAudits();
    if (typeof window === "undefined") {
      // Non-browser environment (e.g., Node/tsx test runners)
      this.authStatus = "unauthenticated";
    }
  }

  public ensureInitialized(): void {
    if (this.hasInitializedFirebaseAuth) return;
    if (typeof window === "undefined") {
      this.authStatus = "unauthenticated";
      return;
    }
    this.hasInitializedFirebaseAuth = true;
    this.initFirebaseAdminAuth();
  }

  private seedInitialAudits() {
    this.auditTrail = [
      {
        id: `aud-${Date.now() - 120000}`,
        timestamp: new Date(Date.now() - 120000).toISOString(),
        actorId: "adm-001",
        actorName: "Vishal Gupta",
        actorRole: "SUPER_ADMIN",
        domain: "content",
        action: "PUBLISH_VERSE",
        resourceId: "gita-2-47",
        details: { verse: "BG 2.47", language: "sa", status: "PUBLISHED" },
        status: "SUCCESS",
      },
      {
        id: `aud-${Date.now() - 80000}`,
        timestamp: new Date(Date.now() - 80000).toISOString(),
        actorId: "adm-004",
        actorName: "Monetization Lead",
        actorRole: "MONETIZATION_ADMIN",
        domain: "monetization",
        action: "GENERATE_80G_RECEIPT",
        resourceId: "don_seva_8819",
        details: { amount: 5100, exemptionCode: "80G-VEDA-2026" },
        status: "SUCCESS",
      },
      {
        id: `aud-${Date.now() - 30000}`,
        timestamp: new Date(Date.now() - 30000).toISOString(),
        actorId: "adm-003",
        actorName: "Platform SRE",
        actorRole: "OPERATIONS_ADMIN",
        domain: "operations",
        action: "RUN_E2E_SMOKE_TEST",
        resourceId: "test-run-m21",
        details: { passRate: "100%", latencyAvg: "38ms" },
        status: "SUCCESS",
      },
    ];
  }

  private initFirebaseAdminAuth(): void {
    void validateFirestoreConnection();
    try {
      onAuthStateChanged(auth, (fbUser) => {
        void this.handleFirebaseAuthChange(fbUser);
      });
    } catch (err) {
      console.warn("Could not attach Firebase Admin auth listener:", err);
      this.authStatus = "unauthenticated";
      this.notifyListeners();
    }
  }

  private async checkFirestoreAdminDirectory(uid: string): Promise<AdminRole | null> {
    try {
      const snap = await getDocFromServer(doc(db, "admins", uid));
      if (snap.exists()) {
        const data = snap.data();
        if (data?.enabled !== false && typeof data?.role === "string") {
          return data.role as AdminRole;
        }
        if (data?.enabled !== false) {
          return "SUPER_ADMIN";
        }
      }
    } catch {
      // Expected if user is not listed in /admins/{uid} or rules restrict read
    }
    return null;
  }

  private async handleFirebaseAuthChange(fbUser: FirebaseUser | null): Promise<void> {
    if (!fbUser) {
      this.authStatus = "unauthenticated";
      this.firebaseUserInfo = null;
      this.firebaseIdToken = null;
      this.authError = null;
      this.verificationMethod = undefined;
      this.currentUser = { ...DEFAULT_FALLBACK_ADMIN };
      this.baseRole = "SUPPORT_ADMIN";
      this.notifyListeners();
      return;
    }

    this.firebaseUserInfo = {
      uid: fbUser.uid,
      email: fbUser.email || "",
      displayName: fbUser.displayName || fbUser.email || "Sādhaka",
      photoURL: fbUser.photoURL || undefined,
      emailVerified: Boolean(fbUser.emailVerified),
    };
    this.authStatus = "verifying";
    this.authError = null;
    this.notifyListeners();

    try {
      const idToken = await fbUser.getIdToken();
      this.firebaseIdToken = idToken;

      const [serverRes, firestoreRole] = await Promise.all([
        fetch("/api/admin/auth/firebase-session", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ idToken }),
        }),
        this.checkFirestoreAdminDirectory(fbUser.uid),
      ]);

      const payload = await serverRes.json().catch(() => ({}));

      if (serverRes.ok && payload?.authorized) {
        const adminData = payload.admin || {};
        const resolvedRole: AdminRole = (adminData.role || firestoreRole || "SUPER_ADMIN") as AdminRole;
        this.currentUser = {
          id: adminData.uid || fbUser.uid,
          name: adminData.displayName || fbUser.displayName || fbUser.email || "Admin",
          email: adminData.email || fbUser.email || "",
          role: resolvedRole,
          avatarUrl: adminData.photoUrl || fbUser.photoURL || undefined,
          mfaEnabled: true,
          lastLoginAt: new Date().toISOString(),
        };
        this.baseRole = resolvedRole;
        this.verificationMethod = adminData.verificationMethod || "firebase";
        this.authStatus = "authorized";
        this.authError = null;
        this.logAudit(
          "settings",
          "ADMIN_FIREBASE_LOGIN",
          `Authenticated ${this.currentUser.email} via Firebase Auth (${resolvedRole})`,
          { uid: fbUser.uid, role: resolvedRole }
        );
        this.notifyListeners();
        return;
      }

      // If Firestore /admins/{uid} explicitly grants access even if server allowlist wasn't updated yet
      if (firestoreRole && fbUser.emailVerified) {
        this.currentUser = {
          id: fbUser.uid,
          name: fbUser.displayName || fbUser.email || "Admin",
          email: fbUser.email || "",
          role: firestoreRole,
          avatarUrl: fbUser.photoURL || undefined,
          mfaEnabled: true,
          lastLoginAt: new Date().toISOString(),
        };
        this.baseRole = firestoreRole;
        this.verificationMethod = "firestore-admins-registry";
        this.authStatus = "authorized";
        this.authError = null;
        this.notifyListeners();
        return;
      }

      // Authorized check failed (403 / 401)
      this.currentUser = { ...DEFAULT_FALLBACK_ADMIN };
      this.baseRole = "SUPPORT_ADMIN";
      this.authStatus = "unauthorized";
      this.authError =
        payload?.error ||
        `Access denied for '${fbUser.email || fbUser.uid}'. Only specific authorized SutraSparsh administrators may access this console.`;
      this.notifyListeners();
    } catch (err: any) {
      // Network failure fallback strictly limited to verified bootstrap owners
      const normEmail = normalizeAdminEmail(fbUser.email);
      const bootstrapMatch = fbUser.emailVerified
        ? getClientBootstrapAllowlist(import.meta.env.VITE_ADMIN_ALLOWED_EMAILS).find((e) => normalizeAdminEmail(e.email) === normEmail)
        : undefined;

      if (bootstrapMatch) {
        this.currentUser = {
          id: fbUser.uid,
          name: fbUser.displayName || bootstrapMatch.displayName || normEmail,
          email: normEmail,
          role: bootstrapMatch.role,
          avatarUrl: fbUser.photoURL || undefined,
          mfaEnabled: true,
          lastLoginAt: new Date().toISOString(),
        };
        this.baseRole = bootstrapMatch.role;
        this.verificationMethod = "firebase-bootstrap-offline-fallback";
        this.authStatus = "authorized";
        this.authError = null;
      } else {
        this.currentUser = { ...DEFAULT_FALLBACK_ADMIN };
        this.authStatus = "unauthorized";
        this.authError = err?.message || "Unable to verify admin authorization with server.";
      }
      this.notifyListeners();
    }
  }

  public async signInWithFirebaseGoogle(): Promise<void> {
    this.ensureInitialized();
    this.authError = null;
    this.notifyListeners();
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      await this.handleFirebaseAuthChange(result.user);
    } catch (err: any) {
      let friendly = err?.message || "Firebase Google Sign-In failed.";
      if (err?.code === "auth/popup-closed-by-user") {
        friendly =
          "Google sign-in popup was closed before completing. If you are inside an embedded preview frame, open /admin in a dedicated browser tab first.";
      } else if (err?.code === "auth/cancelled-popup-request") {
        friendly = "Sign-in request was superseded by another popup window.";
      } else if (err?.code === "auth/popup-blocked") {
        friendly =
          "Pop-up was blocked by your browser. Please allow pop-ups for this origin or open /admin in a dedicated tab.";
      } else if (err?.code === "auth/unauthorized-domain") {
        const host = typeof window !== "undefined" ? window.location.hostname : "current host";
        friendly = `Domain '${host}' is not listed under Firebase Console → Authentication → Settings → Authorized domains. Add '${host}' (e.g. admin.sutrasparsh.com or localhost) and retry.`;
      } else if (err?.code === "auth/operation-not-allowed") {
        friendly =
          "Google Sign-In is not enabled in Firebase Console → Authentication → Sign-in method.";
      }
      this.authError = friendly;
      this.authStatus = auth.currentUser ? "unauthorized" : "unauthenticated";
      this.notifyListeners();
      throw new Error(friendly);
    }
  }

  public async retryVerification(): Promise<void> {
    this.ensureInitialized();
    await this.handleFirebaseAuthChange(auth.currentUser);
  }

  public async signOutAdmin(): Promise<void> {
    this.ensureInitialized();
    try {
      await fbSignOut(auth);
    } catch (err) {
      console.warn("Admin sign out error:", err);
    }
    this.firebaseIdToken = null;
    this.firebaseUserInfo = null;
    this.authError = null;
    this.authStatus = "unauthenticated";
    this.currentUser = { ...DEFAULT_FALLBACK_ADMIN };
    this.baseRole = "SUPPORT_ADMIN";
    this.notifyListeners();
  }

  public getAuthSnapshot(): AdminAuthSnapshot {
    return {
      status: this.authStatus,
      currentUser: this.currentUser,
      baseRole: this.baseRole,
      firebaseUser: this.firebaseUserInfo,
      error: this.authError,
      verificationMethod: this.verificationMethod,
    };
  }

  public subscribe(listener: (snapshot: AdminAuthSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getAuthSnapshot());
    this.ensureInitialized();
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    const snap = this.getAuthSnapshot();
    this.listeners.forEach((listener) => listener(snap));
  }

  public getFirebaseIdToken(): string | null {
    return this.firebaseIdToken;
  }

  public async getFreshFirebaseIdToken(): Promise<string | null> {
    if (!auth.currentUser) return null;
    try {
      const token = await auth.currentUser.getIdToken();
      this.firebaseIdToken = token;
      return token;
    } catch {
      return this.firebaseIdToken;
    }
  }

  public getCurrentUser(): AdminUser {
    return this.currentUser;
  }

  public switchAdminRole(role: AdminRole) {
    if (this.authStatus !== "authorized") return;
    if (this.baseRole !== "SUPER_ADMIN") return;

    this.currentUser = {
      ...this.currentUser,
      role,
    };
    this.logAudit(
      "settings",
      "SWITCH_ROLE_PERSONA",
      `Switched active RBAC view persona to ${role}`,
      { role, actorEmail: this.currentUser.email }
    );
    this.notifyListeners();
  }

  public getAdminKey(): string {
    return this.adminKey;
  }

  public setAdminKey(key: string) {
    this.adminKey = key;
  }

  public hasPermission(domain: AdminDomain, action: AdminAction = "view"): boolean {
    const role = this.currentUser.role;
    const permissions = ROLE_PERMISSIONS[role]?.[domain] || [];
    return permissions.includes(action);
  }

  public canAccessDomain(domain: AdminDomain): boolean {
    return this.hasPermission(domain, "view");
  }

  public logAudit(
    domain: AdminDomain,
    action: string,
    description: string,
    details: Record<string, unknown> = {},
    status: "SUCCESS" | "DENIED" | "FAILED" = "SUCCESS"
  ): AdminAuditEntry {
    const entry: AdminAuditEntry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      actorId: this.currentUser.id,
      actorName: this.currentUser.name || this.currentUser.email || "Operator",
      actorRole: this.currentUser.role,
      domain,
      action,
      details: { description, ...details },
      status,
    };
    this.auditTrail = [entry, ...this.auditTrail.slice(0, 99)];
    return entry;
  }

  public getAuditTrail(): AdminAuditEntry[] {
    return this.auditTrail;
  }
}

export const adminAuthService = new AdminAuthService();
