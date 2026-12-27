/**
 * Canonical Domain & Host Routing Configuration for SutraSparsh.
 * Supports:
 *   - sutrasparsh.in       (Primary Indian domain)
 *   - sutrasparsh.com      (Global canonical domain)
 *   - admin.sutrasparsh.in (Protected Admin Console - India)
 *   - admin.sutrasparsh.com (Protected Admin Console - Global)
 */

export const SUTRASPARSH_DOMAINS = {
  publicIndia: "sutrasparsh.in",
  publicGlobal: "sutrasparsh.com",
  adminIndia: "admin.sutrasparsh.in",
  adminGlobal: "admin.sutrasparsh.com",
} as const;

export const PUBLIC_ORIGIN_INDIA = `https://${SUTRASPARSH_DOMAINS.publicIndia}`;
export const PUBLIC_ORIGIN_GLOBAL = `https://${SUTRASPARSH_DOMAINS.publicGlobal}`;
export const ADMIN_ORIGIN_INDIA = `https://${SUTRASPARSH_DOMAINS.adminIndia}`;
export const ADMIN_ORIGIN_GLOBAL = `https://${SUTRASPARSH_DOMAINS.adminGlobal}`;

export function normalizeHostname(rawHostname?: string): string {
  return (rawHostname || "").trim().toLowerCase().replace(/:\d+$/, "");
}

/**
 * Returns true if the hostname represents the dedicated admin subdomain.
 */
export function isAdminHostname(rawHostname?: string): boolean {
  const host = normalizeHostname(rawHostname);
  if (!host) return false;
  return (
    host === SUTRASPARSH_DOMAINS.adminIndia ||
    host === SUTRASPARSH_DOMAINS.adminGlobal ||
    host.startsWith("admin.") ||
    host.includes("admin.sutrasparsh")
  );
}

/**
 * Returns true if the hostname belongs to the Indian `.in` domain family.
 */
export function isIndianDomain(rawHostname?: string): boolean {
  const host = normalizeHostname(rawHostname);
  return (
    host === SUTRASPARSH_DOMAINS.publicIndia ||
    host === `www.${SUTRASPARSH_DOMAINS.publicIndia}` ||
    host === SUTRASPARSH_DOMAINS.adminIndia ||
    host.endsWith(".sutrasparsh.in")
  );
}

/**
 * Resolves the canonical public website origin matching the active domain family.
 * Defaults to https://sutrasparsh.com for global/SSR consistency.
 */
export function getPublicBaseUrl(rawHostname?: string): string {
  if (isIndianDomain(rawHostname)) {
    return PUBLIC_ORIGIN_INDIA;
  }
  return PUBLIC_ORIGIN_GLOBAL;
}

/**
 * Resolves the corresponding admin console URL for the active domain family.
 */
export function getAdminBaseUrl(rawHostname?: string): string {
  if (isIndianDomain(rawHostname)) {
    return ADMIN_ORIGIN_INDIA;
  }
  return ADMIN_ORIGIN_GLOBAL;
}

/**
 * Builds a canonical share URL for a scripture verse or page on the active public origin.
 */
export function buildPublicUrl(pathAndQuery: string, rawHostname?: string): string {
  const base = getPublicBaseUrl(rawHostname);
  const normalizedPath = pathAndQuery.startsWith("/") ? pathAndQuery : `/${pathAndQuery}`;
  return `${base}${normalizedPath}`;
}
