/**
 * WhatsApp Deep-Linking Utility for sutraSparsh Zero-Fee Pandit Directory
 * Generates pre-filled, URI-encoded message strings and deep-link URLs
 * for mobile (wa.me) and desktop (api.whatsapp.com/web.whatsapp.com).
 */

export interface WhatsAppDeepLinkOptions {
  phone: string;
  panditName: string;
  ritualName: string;
  platform?: "auto" | "mobile" | "desktop";
  panditId?: string;
  attributionRef?: string;
}

export interface WhatsAppDeepLinkResult {
  url: string;
  mobileUrl: string;
  desktopFallbackUrl: string;
  webWhatsappUrl: string;
  rawMessage: string;
  encodedMessage: string;
  formattedPhone: string;
}

/**
 * Generates a deterministic compact attribution code for a Pandit profile.
 * Example: "pandit-ramesh-shastri" -> "SS-RASHA1"
 */
export function getPanditShortCode(panditId: string, explicitShortCode?: string): string {
  if (explicitShortCode && explicitShortCode.trim()) {
    return explicitShortCode.trim().toUpperCase().startsWith("SS-")
      ? explicitShortCode.trim().toUpperCase()
      : `SS-${explicitShortCode.trim().toUpperCase()}`;
  }
  const clean = (panditId || "purohit")
    .toLowerCase()
    .replace(/^(pandit|acharya|pt|vidwan)-?/i, "")
    .replace(/[^a-z0-9]/g, "");
  let hash = 0;
  for (let i = 0; i < (panditId || "").length; i++) {
    hash = (hash * 31 + panditId.charCodeAt(i)) % 997;
  }
  const prefix = (clean.slice(0, 5) || "pandt").toUpperCase();
  return `SS-${prefix}${String(hash % 100).padStart(2, "0")}`;
}

/**
 * Validates that a normalized phone number has a plausible E.164 digit length (8–15 digits).
 */
export function isValidWhatsAppPhone(phone: string): boolean {
  const digits = formatWhatsAppPhoneNumber(phone);
  return digits.length >= 8 && digits.length <= 15;
}

/**
 * Checks whether the given timestamp falls within quiet hours in India Standard Time (Asia/Kolkata).
 * Defaults to 21:00–06:00 IST.
 */
export function isQuietHoursIST(
  date: Date = new Date(),
  quietHours: { start: string; end: string } = { start: "21:00", end: "06:00" }
): boolean {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date);
    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "12");
    const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
    const currentMins = (hour % 24) * 60 + minute;

    const parseHHMM = (val: string, fallback: number) => {
      const m = /^(\d{1,2}):(\d{2})$/.exec((val || "").trim());
      if (!m) return fallback;
      return Math.min(23, Number(m[1])) * 60 + Math.min(59, Number(m[2]));
    };

    const startMins = parseHHMM(quietHours.start, 21 * 60);
    const endMins = parseHHMM(quietHours.end, 6 * 60);

    if (startMins === endMins) return false;
    // Overnight window (e.g. 21:00 -> 06:00)
    if (startMins > endMins) {
      return currentMins >= startMins || currentMins < endMins;
    }
    return currentMins >= startMins && currentMins < endMins;
  } catch {
    return false;
  }
}

/**
 * Normalizes phone numbers to WhatsApp required format (E.164 without leading + or symbols).
 * If a 10-digit Indian mobile number is provided without country code, '91' is prefixed automatically.
 * International numbers with country codes (e.g. +1 415 555 0199) are preserved intact.
 */
export function formatWhatsAppPhoneNumber(phone: string): string {
  if (!phone) return "";

  // Strip all non-digit characters
  let digits = phone.replace(/\D/g, "");

  // If starts with 00 international exit prefix, strip 00
  if (digits.startsWith("00") && digits.length > 10) {
    digits = digits.slice(2);
  }

  // If starts with 0 and length is 11 (Indian trunk prefix e.g. 09876543210), strip 0
  if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }

  // If 10 digits (standard Indian mobile starting with 6, 7, 8, 9), prefix with 91
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    digits = "91" + digits;
  }

  return digits;
}

/**
 * Normalizes Pandit name to fit the "[Pandit Name]" placeholder in the template.
 * Avoids duplicate honorifics such as "Panditji Pandit Ramesh".
 */
export function formatPanditDisplayName(name: string): string {
  if (!name) return "";
  const trimmed = name.trim();
  // Strip leading "Panditji ", "Pandit ", "Acharya " to cleanly fit "Namaste Panditji [Name]"
  const cleaned = trimmed
    .replace(/^panditji\s+/i, "")
    .replace(/^pandit\s+/i, "")
    .replace(/^acharya\s+/i, "")
    .trim();
  return cleaned || trimmed;
}

/**
 * Generates the standardized pre-filled message string as specified by the business case:
 * "Namaste Panditji [Pandit Name], I found your profile on sutraSparsh and would like to connect regarding the [Selected Ritual] ritual. Please let me know your availability."
 * When attributionRef is provided, appends a compact reference line for lead attribution without exposing PII.
 */
export function buildWhatsAppRitualMessage(
  panditName: string,
  ritualName: string,
  attributionRef?: string,
  panditId?: string
): string {
  const cleanName = formatPanditDisplayName(panditName);
  const cleanRitual = (ritualName || "Vedic puja consultation").trim();
  const base = `Namaste Panditji ${cleanName}, I found your profile on sutraSparsh and would like to connect regarding the ${cleanRitual} ritual. Please let me know your availability.`;
  if (!attributionRef) return base;
  const linkSuffix = panditId
    ? ` · sutrasparsh.com/?tab=services&pandit=${encodeURIComponent(panditId)}`
    : "";
  return `${base}\nRef: ${attributionRef}${linkSuffix}`;
}

/**
 * Detects whether the current browser environment is desktop or mobile.
 */
export function isMobileDevice(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

/**
 * Constructs the deep-link URL and fallback URLs with complete URI encoding.
 * Correctly encodes special characters, spaces, punctuation, and Sanskrit Unicode diacritics.
 */
export function createWhatsAppDeepLink(options: WhatsAppDeepLinkOptions): WhatsAppDeepLinkResult {
  const formattedPhone = formatWhatsAppPhoneNumber(options.phone);
  const rawMessage = buildWhatsAppRitualMessage(
    options.panditName,
    options.ritualName,
    options.attributionRef,
    options.panditId
  );
  const encodedMessage = encodeURIComponent(rawMessage);

  const mobileUrl = `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
  const desktopFallbackUrl = `https://api.whatsapp.com/send?phone=${formattedPhone}&text=${encodedMessage}`;
  const webWhatsappUrl = `https://web.whatsapp.com/send?phone=${formattedPhone}&text=${encodedMessage}`;

  let url = mobileUrl;
  const targetPlatform = options.platform || "auto";

  if (targetPlatform === "desktop") {
    url = desktopFallbackUrl;
  } else if (targetPlatform === "auto") {
    url = isMobileDevice() ? mobileUrl : desktopFallbackUrl;
  }

  return {
    url,
    mobileUrl,
    desktopFallbackUrl,
    webWhatsappUrl,
    rawMessage,
    encodedMessage,
    formattedPhone,
  };
}

/**
 * Initiates the WhatsApp connection directly in a safe cross-platform manner.
 */
export function triggerWhatsAppConnect(options: WhatsAppDeepLinkOptions): { success: boolean; url: string } {
  if (typeof window === "undefined") {
    const res = createWhatsAppDeepLink(options);
    return { success: false, url: res.url };
  }

  const { url } = createWhatsAppDeepLink(options);

  try {
    const newWindow = window.open(url, "_blank", "noopener,noreferrer");
    if (!newWindow || newWindow.closed || typeof newWindow.closed === "undefined") {
      // Fallback navigation in case popup was blocked
      window.location.href = url;
    }
    return { success: true, url };
  } catch {
    window.location.href = url;
    return { success: true, url };
  }
}
