import { Router, type Request, type Response } from "express";
import crypto from "node:crypto";

const router = Router();

interface StoredPushSubscription {
  id: string;
  endpoint: string;
  keys?: {
    p256dh?: string;
    auth?: string;
  };
  schedule: {
    enabled: boolean;
    time: string;
    days: number[];
    timezoneOffsetMinutes: number;
    snoozeMinutes: number;
  };
  createdAt: string;
  updatedAt: string;
}

const MAX_SUBSCRIPTIONS = 500;
const subscriptionStore = new Map<string, StoredPushSubscription>();

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

function isValidEndpointUrl(raw: unknown): raw is string {
  if (typeof raw !== "string" || raw.length < 8 || raw.length > 1024) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "local:";
  } catch {
    return false;
  }
}

function sanitizeDays(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [0, 1, 2, 3, 4, 5, 6];
  const valid = Array.from(
    new Set(
      raw
        .map((n) => Number(n))
        .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
    )
  ).sort((a, b) => a - b);
  return valid.length > 0 ? valid : [0, 1, 2, 3, 4, 5, 6];
}

function getPushMode(): "web-push" | "local-sw-scheduler" {
  return process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
    ? "web-push"
    : "local-sw-scheduler";
}

function makeSubscriptionId(endpoint: string): string {
  return crypto.createHash("sha256").update(endpoint).digest("hex").slice(0, 16);
}

router.get("/notifications/vapid-public-key", (_req: Request, res: Response): void => {
  const publicKey = process.env.VAPID_PUBLIC_KEY || null;
  res.status(200).json({
    success: true,
    vapidPublicKey: publicKey,
    pushMode: getPushMode(),
  });
});

router.get("/notifications/status", (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    pushMode: getPushMode(),
    activeSubscriptions: subscriptionStore.size,
    timestamp: new Date().toISOString(),
  });
});

router.post("/notifications/subscribe", (req: Request, res: Response): void => {
  const body = (req.body || {}) as Record<string, unknown>;
  const rawEndpoint =
    typeof body.endpoint === "string" && body.endpoint.trim()
      ? body.endpoint.trim()
      : "local://browser-alarm-scheduler";

  if (!isValidEndpointUrl(rawEndpoint)) {
    res.status(400).json({
      success: false,
      error: "Invalid notification subscription endpoint.",
    });
    return;
  }

  const scheduleInput = (body.schedule || {}) as Record<string, unknown>;
  const timeStr =
    typeof scheduleInput.time === "string" && TIME_REGEX.test(scheduleInput.time)
      ? scheduleInput.time
      : "04:30";
  const snoozeRaw = Number(scheduleInput.snoozeMinutes);
  const snoozeMinutes =
    Number.isFinite(snoozeRaw) && snoozeRaw >= 1 && snoozeRaw <= 60
      ? Math.round(snoozeRaw)
      : 10;
  const tzRaw = Number(scheduleInput.timezoneOffsetMinutes);
  const timezoneOffsetMinutes =
    Number.isFinite(tzRaw) && tzRaw >= -840 && tzRaw <= 840 ? Math.round(tzRaw) : 0;

  const id = makeSubscriptionId(rawEndpoint);
  const nowIso = new Date().toISOString();

  // Bound in-memory store size safely
  if (!subscriptionStore.has(id) && subscriptionStore.size >= MAX_SUBSCRIPTIONS) {
    const oldestKey = subscriptionStore.keys().next().value;
    if (oldestKey) subscriptionStore.delete(oldestKey);
  }

  const existing = subscriptionStore.get(id);
  const keysInput =
    body.keys && typeof body.keys === "object"
      ? (body.keys as Record<string, unknown>)
      : undefined;

  const record: StoredPushSubscription = {
    id,
    endpoint: rawEndpoint,
    keys: keysInput
      ? {
          p256dh: typeof keysInput.p256dh === "string" ? keysInput.p256dh.slice(0, 256) : undefined,
          auth: typeof keysInput.auth === "string" ? keysInput.auth.slice(0, 128) : undefined,
        }
      : undefined,
    schedule: {
      enabled: scheduleInput.enabled !== false,
      time: timeStr,
      days: sanitizeDays(scheduleInput.days),
      timezoneOffsetMinutes,
      snoozeMinutes,
    },
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
  };

  subscriptionStore.set(id, record);

  res.status(200).json({
    success: true,
    subscriptionId: id,
    pushMode: getPushMode(),
    schedule: record.schedule,
  });
});

router.delete("/notifications/unsubscribe", (req: Request, res: Response): void => {
  const body = (req.body || {}) as Record<string, unknown>;
  const endpoint = typeof body.endpoint === "string" ? body.endpoint.trim() : "";
  const id =
    typeof body.subscriptionId === "string" && body.subscriptionId.trim()
      ? body.subscriptionId.trim()
      : endpoint
      ? makeSubscriptionId(endpoint)
      : "";

  const removed = id ? subscriptionStore.delete(id) : false;

  res.status(200).json({
    success: true,
    removed,
  });
});

router.post("/notifications/test-push", (req: Request, res: Response): void => {
  const body = (req.body || {}) as Record<string, unknown>;
  const rawTime = typeof body.time === "string" && TIME_REGEX.test(body.time) ? body.time : "04:30";
  const snoozeRaw = Number(body.snoozeMinutes);
  const snoozeMinutes =
    Number.isFinite(snoozeRaw) && snoozeRaw >= 1 && snoozeRaw <= 60
      ? Math.round(snoozeRaw)
      : 10;

  res.status(200).json({
    success: true,
    pushMode: getPushMode(),
    notification: {
      title: "SutraSparsh • ब्रह्म मुहूर्त",
      body: `Test dawn reminder (${rawTime}). Take a quiet 5-minute shloka pause.`,
      tag: "sutrasparsh-brahma-muhurta-test",
      url: "/?tab=today&alarm=1",
      snoozeMinutes,
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
