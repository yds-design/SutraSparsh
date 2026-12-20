/**
 * Lightweight, Privacy-Safe Client Telemetry & Contact Check-in Store
 * for the SutraSparsh Pooja Directory.
 *
 * - Strictly excludes raw PII (no user or priest phone numbers).
 * - Resilient to offline/low-connectivity Indian mobile networks (localStorage ring buffer).
 * - Dispatches DOM CustomEvent ("ss:pandit-telemetry") so host analytics can subscribe without bloat.
 */

export type PanditTelemetryEventName =
  | "pandit_card_call_clicked"
  | "pandit_card_whatsapp_clicked"
  | "pandit_card_shared"
  | "pandit_card_shared_landing"
  | "pandit_contact_feedback_answered";

export interface PanditTelemetryEvent {
  event: PanditTelemetryEventName;
  timestamp: string;
  pandit_id: string;
  view_state?: "collapsed" | "detailed";
  source_section: "pooja_directory";
  attribution_id?: string;
  is_available?: boolean;
  is_quiet_hours_ist?: boolean;
  ritual_id?: string;
  active_filters_count?: number;
  platform_route?: "wa_me" | "api_whatsapp";
  share_method?: "web_share_api" | "clipboard" | "textarea_fallback";
  share_outcome?: "shared" | "copied" | "cancelled" | "error";
  referrer_channel?: string;
  channel?: "call" | "whatsapp";
  outcome?: "connected" | "no_response" | "booked" | "spam_issue";
  device_class?: "mobile" | "desktop";
}

export interface PendingContactCheckIn {
  panditId: string;
  panditName: string;
  channel: "call" | "whatsapp";
  attributionId: string;
  contactedAtMs: number;
  dismissed?: boolean;
}

const EVENTS_STORAGE_KEY = "ss_pandit_events_v1";
const CHECKIN_STORAGE_KEY = "ss_pandit_checkin_v1";
const MAX_STORED_EVENTS = 40;
const CHECKIN_DELAY_MS = 24 * 60 * 60 * 1000; // 24 hours

const cooldownMap = new Map<string, number>();

export function detectDeviceClass(): "mobile" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  return window.innerWidth < 768 ? "mobile" : "desktop";
}

/**
 * Simple client-side tap cooldown (default 3s) to prevent accidental double-dials or spam bursts.
 */
export function canTriggerContactCooldown(key: string, cooldownMs = 3000): boolean {
  const now = Date.now();
  const prev = cooldownMap.get(key) || 0;
  if (now - prev < cooldownMs) {
    return false;
  }
  cooldownMap.set(key, now);
  return true;
}

/**
 * Tracks a PII-free Pooja directory interaction event.
 * Persists to a bounded localStorage ring buffer and dispatches "ss:pandit-telemetry".
 */
export function trackPanditEvent(
  payload: Omit<PanditTelemetryEvent, "timestamp" | "source_section" | "device_class">
): PanditTelemetryEvent {
  const entry: PanditTelemetryEvent = {
    ...payload,
    source_section: "pooja_directory",
    device_class: detectDeviceClass(),
    timestamp: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(EVENTS_STORAGE_KEY);
      const parsed: PanditTelemetryEvent[] = raw ? JSON.parse(raw) : [];
      const next = [...(Array.isArray(parsed) ? parsed : []), entry].slice(-MAX_STORED_EVENTS);
      window.localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Safe fallback when storage is unavailable or full
    }

    try {
      window.dispatchEvent(new CustomEvent("ss:pandit-telemetry", { detail: entry }));
    } catch {
      // Ignore event dispatch errors in restricted environments
    }
  }

  return entry;
}

/**
 * Records a user-initiated outbound contact so a subtle, non-intrusive
 * follow-up check-in can be offered on return >=24h later.
 */
export function recordOutboundContact(
  panditId: string,
  panditName: string,
  channel: "call" | "whatsapp",
  attributionId: string
): void {
  if (typeof window === "undefined") return;
  try {
    const record: PendingContactCheckIn = {
      panditId,
      panditName,
      channel,
      attributionId,
      contactedAtMs: Date.now(),
      dismissed: false,
    };
    window.localStorage.setItem(CHECKIN_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // ignore storage errors
  }
}

/**
 * Returns a pending follow-up check-in if >=24 hours have passed and it wasn't dismissed.
 */
export function getPendingContactCheckIn(nowMs = Date.now()): PendingContactCheckIn | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CHECKIN_STORAGE_KEY);
    if (!raw) return null;
    const record: PendingContactCheckIn = JSON.parse(raw);
    if (!record || record.dismissed || !record.panditId) return null;
    if (nowMs - record.contactedAtMs < CHECKIN_DELAY_MS) return null;
    return record;
  } catch {
    return null;
  }
}

/**
 * Clears or dismisses the pending follow-up check-in.
 */
export function dismissPendingContactCheckIn(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CHECKIN_STORAGE_KEY);
  } catch {
    // ignore
  }
}
