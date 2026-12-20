/**
 * Privacy-First Pandit Ji Card Sharing Utility
 *
 * Generates an identical canonical share payload across both collapsed and
 * detailed PanditProfileCard views, omits raw phone numbers by default
 * (DPDP Act 2023 compliance), and shares via Web Share API with iFrame-safe
 * clipboard fallback.
 */

import type { PanditProfile } from "../types/pandit";
import { getPanditShortCode } from "./whatsapp-deep-link";

export type ShareMethod = "web_share_api" | "clipboard" | "textarea_fallback";
export type ShareOutcome = "shared" | "copied" | "cancelled" | "error";

export interface PanditSharePayload {
  title: string;
  text: string;
  url: string;
  fullShareText: string;
  attributionId: string;
  phoneIncluded: boolean;
}

export interface PanditShareResult {
  method: ShareMethod;
  outcome: ShareOutcome;
  payload: PanditSharePayload;
}

/**
 * Resolves the canonical public base URL for share links.
 * Uses https://sutrasparsh.com in production builds and falls back cleanly on localhost/SSR.
 */
function resolveShareOrigin(explicitOrigin?: string): string {
  if (explicitOrigin && explicitOrigin.trim()) {
    return explicitOrigin.replace(/\/+$/, "");
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    const origin = window.location.origin;
    if (origin.includes("localhost") || origin.includes("127.0.0.1")) {
      return "https://sutrasparsh.com";
    }
    return origin.replace(/\/+$/, "");
  }
  return "https://sutrasparsh.com";
}

/**
 * Builds the canonical, state-independent share payload for a Pandit Ji card.
 * Collapsed and detailed views MUST call this single helper to guarantee parity.
 */
export function buildPanditSharePayload(
  pandit: PanditProfile,
  options?: { baseUrl?: string }
): PanditSharePayload {
  const attributionId = getPanditShortCode(pandit.id, pandit.shortCode);
  const origin = resolveShareOrigin(options?.baseUrl);

  const params = new URLSearchParams({
    tab: "services",
    pandit: pandit.id,
    utm_source: "card_share",
    utm_medium: "share",
    utm_campaign: "pooja_card",
    ref: attributionId,
  });

  const url = `${origin}/?${params.toString()}`;
  const includePhone = Boolean(pandit.contactPrefs?.includePhoneInShare && pandit.phone);
  const ratingText = (pandit.rating || 5.0).toFixed(1);
  const verifiedLabel = pandit.isVerified ? " · Verified" : "";
  const cityState = [pandit.location.city, pandit.location.state].filter(Boolean).join(", ");

  const lines = [
    `${pandit.name}${verifiedLabel}`,
    `${pandit.title}`,
    `${cityState} · ${pandit.tradition} · ${pandit.experienceYears} yrs exp · ★ ${ratingText}`,
  ];

  if (pandit.languages?.length) {
    lines.push(`Languages: ${pandit.languages.join(", ")}`);
  }

  if (includePhone) {
    lines.push(`Phone: ${pandit.phone}`);
  }

  lines.push(`View profile & connect (0% fee): sutrasparsh.com`);

  const text = lines.join("\n");
  const title = `${pandit.name} | SutraSparsh Purohit Directory`;
  const fullShareText = `${text}\n${url}`;

  return {
    title,
    text,
    url,
    fullShareText,
    attributionId,
    phoneIncluded: includePhone,
  };
}

/**
 * Copies text reliably using Clipboard API with an iFrame-safe hidden textarea fallback.
 */
async function copyTextFallback(text: string): Promise<ShareMethod | null> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return "clipboard";
    }
  } catch {
    // Proceed to textarea fallback below
  }

  if (typeof document === "undefined") {
    return null;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";
  document.body.appendChild(textarea);
  textarea.select();

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(textarea);
  }

  return copied ? "textarea_fallback" : null;
}

/**
 * Shares a Pandit Ji profile via Web Share API when supported, falling back to
 * clipboard copy for desktop and iFrame environments.
 */
export async function sharePanditProfile(
  pandit: PanditProfile,
  options?: { baseUrl?: string }
): Promise<PanditShareResult> {
  const payload = buildPanditSharePayload(pandit, options);

  // Prefer native Web Share API on capable mobile/desktop browsers
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: payload.title,
        text: payload.text,
        url: payload.url,
      });
      return {
        method: "web_share_api",
        outcome: "shared",
        payload,
      };
    } catch (err) {
      const errorName = (err as { name?: string })?.name;
      if (errorName === "AbortError") {
        return {
          method: "web_share_api",
          outcome: "cancelled",
          payload,
        };
      }
      // Fall through to clipboard fallback on unsupported/permission errors (e.g. iFrame)
    }
  }

  const method = await copyTextFallback(payload.fullShareText);
  if (method) {
    return {
      method,
      outcome: "copied",
      payload,
    };
  }

  return {
    method: "textarea_fallback",
    outcome: "error",
    payload,
  };
}
