/**
 * Admin Firebase Login & Authorized Users Allowlist Test Suite
 * Verifies:
 * 1. Route gating (/admin & admin.sutrasparsh.com) + AdminLoginGate enforcement
 * 2. Allowlist bootstrap & dynamic grant/revoke workflows
 * 3. Server-side Firebase ID token rejection for missing/malformed/expired JWTs
 * 4. Admin API allowlist CRUD endpoints & RBAC safeguards
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createApiApp } from "../api/app";
import { adminAllowlistService } from "../api/services/admin-allowlist.service";

let passed = 0;
let failed = 0;

function assert(condition: boolean, id: string, message: string): void {
  if (condition) {
    console.log(`  ✓ [PASS] [${id}] ${message}`);
    passed++;
  } else {
    console.error(`  ✗ [FAIL] [${id}] ${message}`);
    failed++;
  }
}

async function runTests() {
  console.log("================================================================================");
  console.log("🔐 SUTRASPARSH ADMIN FIREBASE LOGIN & ALLOWLIST VERIFICATION SUITE");
  console.log("================================================================================");

  // 1. Static architecture assertions
  const appTsx = fs.readFileSync(path.resolve("src/App.tsx"), "utf8");
  const adminAppTsx = fs.readFileSync(path.resolve("src/admin/SutraSparshAdminApp.tsx"), "utf8");
  const loginGateTsx = fs.readFileSync(path.resolve("src/admin/components/AdminLoginGate.tsx"), "utf8");

  assert(
    appTsx.includes('path.startsWith("/admin")') && appTsx.includes('host.includes("admin.sutrasparsh")'),
    "ADM-01",
    "App.tsx routes both /admin path and admin.sutrasparsh.com host into Admin Console mode"
  );
  assert(
    adminAppTsx.includes('authSnapshot.status !== "authorized"') && adminAppTsx.includes("<AdminLoginGate"),
    "ADM-02",
    "SutraSparshAdminApp strictly gates console UI behind AdminLoginGate until Firebase user is authorized"
  );
  assert(
    loginGateTsx.includes("signInWithFirebaseGoogle") && loginGateTsx.includes("Switch Google Account"),
    "ADM-03",
    "AdminLoginGate provides Firebase Google Sign-In and account switching for unauthorized users"
  );

  // 2. Allowlist Service Unit Tests
  assert(
    adminAllowlistService.isAuthorized("vishal.kr.gupta@gmail.com"),
    "ADM-04",
    "Primary owner vishal.kr.gupta@gmail.com is bootstrapped in admin allowlist"
  );
  assert(
    adminAllowlistService.isAuthorized("Vishal.Kr.Gupta@Gmail.COM"),
    "ADM-05",
    "Allowlist email matching is safely case-insensitive"
  );
  assert(
    !adminAllowlistService.isAuthorized("random.stranger@gmail.com"),
    "ADM-06",
    "Unlisted users are denied access by default"
  );

  const testEmail = "vedic.reviewer.test@sutrasparsh.com";
  const added = adminAllowlistService.addAuthorizedAdmin({
    email: testEmail,
    role: "CONTENT_ADMIN",
    displayName: "Vedic Reviewer",
    addedBy: "vishal.kr.gupta@gmail.com",
  });
  assert(
    added.role === "CONTENT_ADMIN" && adminAllowlistService.isAuthorized(testEmail),
    "ADM-07",
    "Dynamic allowlist addition grants specified role to specific email"
  );

  const primaryDelete = adminAllowlistService.removeAuthorizedAdmin("vishal.kr.gupta@gmail.com");
  assert(
    !primaryDelete.removed && adminAllowlistService.isAuthorized("vishal.kr.gupta@gmail.com"),
    "ADM-08",
    "Primary bootstrapped owner accounts are protected against accidental removal"
  );

  const revoked = adminAllowlistService.removeAuthorizedAdmin(testEmail);
  assert(
    revoked.removed && !adminAllowlistService.isAuthorized(testEmail),
    "ADM-09",
    "Revoking a dynamic admin user immediately removes authorization"
  );

  // 3. Live HTTP API Integration Tests
  const app = createApiApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  const req = async (route: string, init?: RequestInit) => {
    const res = await fetch(`${baseUrl}${route}`, init);
    const body = await res.json().catch(() => ({}));
    return { status: res.status, body };
  };

  try {
    // Missing token
    const noToken = await req("/api/admin/auth/firebase-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert(noToken.status === 401 && noToken.body?.authorized === false, "ADM-10", "POST /api/admin/auth/firebase-session rejects missing token with HTTP 401");

    // Malformed token
    const badToken = await req("/api/admin/auth/firebase-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: "not-a-valid-jwt" }),
    });
    assert(badToken.status === 401, "ADM-11", "POST /api/admin/auth/firebase-session rejects malformed token with HTTP 401");

    // Wrong-project forged JWT payload
    const headerB64 = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
    const payloadB64 = Buffer.from(
      JSON.stringify({
        aud: "wrong-project-id",
        iss: "https://securetoken.google.com/wrong-project-id",
        exp: Math.floor(Date.now() / 1000) + 3600,
        email: "vishal.kr.gupta@gmail.com",
        email_verified: true,
      })
    ).toString("base64url");
    const forgedJwt = `${headerB64}.${payloadB64}.fakesig`;

    const wrongProj = await req("/api/admin/auth/firebase-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: forgedJwt }),
    });
    assert(wrongProj.status === 401, "ADM-12", "Rejects forged JWT with mismatched Firebase project audience");

    // Unauthenticated allowlist access blocked
    const unauthList = await req("/api/admin/auth/allowlist");
    assert(unauthList.status === 401, "ADM-13", "GET /api/admin/auth/allowlist blocks unauthenticated callers with HTTP 401");

    // Authenticated allowlist read/write/delete
    const authHeaders = {
      "Content-Type": "application/json",
      "x-admin-key": "sutrasparsh-admin-secret",
    };

    const listRes = await req("/api/admin/auth/allowlist", { headers: authHeaders });
    assert(
      listRes.status === 200 &&
        Array.isArray(listRes.body?.data) &&
        listRes.body.data.some((u: any) => u.email === "vishal.kr.gupta@gmail.com"),
      "ADM-14",
      "GET /api/admin/auth/allowlist returns authorized admins including primary owners"
    );

    const apiTestEmail = "api.operator.test@sutrasparsh.com";
    const addRes = await req("/api/admin/auth/allowlist", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ email: apiTestEmail, role: "OPERATIONS_ADMIN", displayName: "API Tester" }),
    });
    assert(addRes.status === 201 && addRes.body?.data?.email === apiTestEmail, "ADM-15", "POST /api/admin/auth/allowlist authorizes specific operator email");

    const delRes = await req(`/api/admin/auth/allowlist/${encodeURIComponent(apiTestEmail)}`, {
      method: "DELETE",
      headers: authHeaders,
    });
    assert(delRes.status === 200 && delRes.body?.success === true, "ADM-16", "DELETE /api/admin/auth/allowlist/:email revokes specific operator email");
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  console.log("================================================================================");
  console.log(`📊 ADMIN FIREBASE AUTH SUITE: ${passed}/${passed + failed} PASSED`);
  console.log("================================================================================");
  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Test runner crashed:", err);
  process.exit(1);
});
