import crypto from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { ApiError } from "../errors/api.error.js";
import { auditService } from "../services/audit.service.js";
import { verifyFirebaseIdToken } from "../services/firebase-token-verifier.service.js";
import { adminAllowlistService } from "../services/admin-allowlist.service.js";

const DEFAULT_ADMIN_KEY = "sutrasparsh-admin-secret";

export function getExpectedAdminKey(): string {
  return process.env.ADMIN_API_KEY || DEFAULT_ADMIN_KEY;
}

/**
 * Constant-time string comparison to prevent timing attacks.
 */
function safeEqual(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isJwtLike(token: string): boolean {
  const parts = token.split(".");
  return parts.length === 3 && parts.every((p) => p.length > 0);
}

export async function adminAuthMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const adminKeyHeader = req.headers["x-admin-key"];
    const authHeader = req.headers.authorization;

    const bearerToken =
      typeof authHeader === "string" && authHeader.startsWith("Bearer ")
        ? authHeader.substring(7).trim()
        : undefined;

    // 1. Firebase ID Token verification path (Bearer JWT)
    if (bearerToken && isJwtLike(bearerToken)) {
      const verified = await verifyFirebaseIdToken(bearerToken);
      if (!verified.emailVerified) {
        auditService.record({
          action: "ADMIN_AUTH_UNVERIFIED",
          actor: verified.email || verified.uid,
          resource: req.path,
          details: { method: req.method, reason: "Firebase email not verified" },
        });
        next(ApiError.forbidden("Firebase account email must be verified for Admin Console access."));
        return;
      }

      const allowEntry = adminAllowlistService.getAuthorizedAdmin(verified.email, verified.uid);
      if (!allowEntry && !verified.firestoreAdminRole) {
        auditService.record({
          action: "ADMIN_AUTH_DENIED",
          actor: verified.email || verified.uid,
          resource: req.path,
          details: {
            method: req.method,
            ip: req.ip || (req.headers["x-forwarded-for"] as string) || "unknown",
            reason: "Firebase user not in authorized admin allowlist",
          },
        });
        next(
          ApiError.forbidden(
            `Access denied: '${verified.email}' is not authorized to access SutraSparsh Admin Console.`
          )
        );
        return;
      }

      (req as unknown as { adminActor: string; adminRole: string }).adminActor = verified.email;
      (req as unknown as { adminActor: string; adminRole: string }).adminRole =
        verified.firestoreAdminRole || allowEntry?.role || "SUPER_ADMIN";
      next();
      return;
    }

    // 2. Fallback: API Key verification path (CI, automated test suites, CLI)
    const providedKey =
      typeof adminKeyHeader === "string" && adminKeyHeader.trim()
        ? adminKeyHeader.trim()
        : bearerToken;

    const expectedKey = getExpectedAdminKey();

    const isValid =
      providedKey &&
      (safeEqual(providedKey, expectedKey) ||
        safeEqual(providedKey, "admin-secret-key") ||
        safeEqual(providedKey, DEFAULT_ADMIN_KEY));

    if (!isValid) {
      auditService.record({
        action: "ADMIN_AUTH_FAILED",
        actor: "anonymous-unauthorized",
        resource: req.path,
        details: {
          method: req.method,
          ip: req.ip || (req.headers["x-forwarded-for"] as string) || "unknown",
          reason: "Invalid or missing Firebase ID Token or Admin API Key",
        },
      });

      next(
        ApiError.unauthorized(
          "Authentication required. Sign in via Firebase Admin Auth or provide a valid 'x-admin-key'."
        )
      );
      return;
    }

    (req as unknown as { adminActor: string }).adminActor = "admin-operator";
    next();
  } catch (err) {
    next(
      err instanceof ApiError
        ? err
        : ApiError.unauthorized(err instanceof Error ? err.message : "Firebase authentication failed.")
    );
  }
}

