import fs from "node:fs";
import path from "node:path";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { getFirestore as getAdminFirestore } from "firebase-admin/firestore";
import { initializeFirebase } from "../../config/firebase.js";

export interface VerifiedFirebaseIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName?: string;
  photoUrl?: string;
  firestoreAdminRole?: string;
  verificationMethod: "firebase-admin-sdk" | "identity-toolkit-rest";
}

interface FirebaseAppletConfig {
  projectId?: string;
  apiKey?: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  try {
    const cfgPath = path.resolve(process.cwd(), "firebase-applet-config.json");
    if (fs.existsSync(cfgPath)) {
      return JSON.parse(fs.readFileSync(cfgPath, "utf8")) as FirebaseAppletConfig;
    }
  } catch {
    // Ignore parse error
  }
  return {};
}

function decodeJwtPayload(token: string): Record<string, any> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = Buffer.from(padded, "base64").toString("utf8");
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * Verifies a Firebase ID Token using firebase-admin when credentials exist,
 * or Firebase Auth Identity Toolkit accounts:lookup REST verification for local/Zero-SA environments.
 */
export async function verifyFirebaseIdToken(
  idToken: string
): Promise<VerifiedFirebaseIdentity> {
  if (!idToken || typeof idToken !== "string" || idToken.split(".").length !== 3) {
    throw new Error("Invalid Firebase ID token format.");
  }

  const appletCfg = loadFirebaseAppletConfig();
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID || appletCfg.projectId || "sutrasparsh-17a55";
  const apiKey = process.env.VITE_FIREBASE_API_KEY || appletCfg.apiKey || "";

  // Validate basic JWT claims upfront
  const payload = decodeJwtPayload(idToken);
  if (!payload) {
    throw new Error("Malformed Firebase ID token payload.");
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp === "number" && payload.exp < nowSec) {
    throw new Error("Firebase ID token has expired. Please sign in again.");
  }
  if (payload.aud && payload.aud !== projectId) {
    throw new Error(`Firebase token project mismatch (expected ${projectId}).`);
  }
  if (payload.iss && payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error("Invalid Firebase token issuer.");
  }

  // 1. Prefer firebase-admin SDK when service account credentials are available
  const adminApp = initializeFirebase();
  if (adminApp) {
    try {
      const decoded = await getAdminAuth(adminApp).verifyIdToken(idToken, true);
      let firestoreAdminRole: string | undefined;
      try {
        const dbId = appletCfg.firestoreDatabaseId;
        const db = dbId && dbId !== "(default)"
          ? getAdminFirestore(adminApp, dbId)
          : getAdminFirestore(adminApp);
        const adminDoc = await db.collection("admins").doc(decoded.uid).get();
        if (adminDoc.exists && adminDoc.data()?.enabled !== false) {
          firestoreAdminRole = adminDoc.data()?.role || "SUPER_ADMIN";
        }
      } catch {
        // Optional Firestore lookup failed; fall back to allowlist
      }

      return {
        uid: decoded.uid,
        email: (decoded.email || "").toLowerCase(),
        emailVerified: Boolean(decoded.email_verified),
        displayName: decoded.name || decoded.email,
        photoUrl: decoded.picture,
        firestoreAdminRole,
        verificationMethod: "firebase-admin-sdk",
      };
    } catch (err: any) {
      // Only rethrow if verification explicitly rejected the token
      if (err?.code?.startsWith("auth/")) {
        throw new Error(err.message || "Firebase token verification failed.");
      }
    }
  }

  // 2. Fallback: Live cryptographic verification via Google Identity Toolkit accounts:lookup
  if (!apiKey) {
    throw new Error("Firebase Web API Key is missing for server-side token verification.");
  }

  const lookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    }
  );

  if (!lookupRes.ok) {
    const errText = await lookupRes.text().catch(() => "");
    throw new Error(`Firebase token rejected by Identity Toolkit (${lookupRes.status}): ${errText}`);
  }

  const data = (await lookupRes.json()) as {
    users?: Array<{
      localId: string;
      email?: string;
      emailVerified?: boolean;
      displayName?: string;
      photoUrl?: string;
      disabled?: boolean;
    }>;
  };

  const userRecord = data.users?.[0];
  if (!userRecord || !userRecord.localId) {
    throw new Error("Firebase user record not found for provided token.");
  }
  if (userRecord.disabled) {
    throw new Error("This Firebase user account has been disabled.");
  }

  return {
    uid: userRecord.localId,
    email: (userRecord.email || payload.email || "").toLowerCase(),
    emailVerified: Boolean(userRecord.emailVerified ?? payload.email_verified),
    displayName: userRecord.displayName || payload.name || userRecord.email,
    photoUrl: userRecord.photoUrl || payload.picture,
    verificationMethod: "identity-toolkit-rest",
  };
}
