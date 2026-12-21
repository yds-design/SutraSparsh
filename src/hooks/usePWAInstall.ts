import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt: () => Promise<void>;
}

const DISMISS_KEY = "sutrasparsh_pwa_install_dismissed_at";
const VISIT_COUNT_KEY = "sutrasparsh_pwa_visit_count";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const displayStandalone = window.matchMedia?.("(display-mode: standalone)").matches;
  const iosStandalone = Boolean((window.navigator as { standalone?: boolean }).standalone);
  return Boolean(displayStandalone || iosStandalone);
}

function detectIosSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent || "";
  const isIos = /iPad|iPhone|iPod/.test(ua) || (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
  const isOtherIosBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return isIos && !isOtherIosBrowser;
}

function readIsDismissedRecently(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

function bumpAndReadVisitCount(): number {
  try {
    const prev = Number(localStorage.getItem(VISIT_COUNT_KEY) || "0");
    const next = Number.isFinite(prev) ? prev + 1 : 1;
    localStorage.setItem(VISIT_COUNT_KEY, String(next));
    return next;
  } catch {
    return 1;
  }
}

export interface PWAInstallState {
  isStandalone: boolean;
  isIosSafari: boolean;
  canPromptInstall: boolean;
  showAutoBanner: boolean;
  iosGuideOpen: boolean;
  openIosGuide: () => void;
  closeIosGuide: () => void;
  promptInstall: () => Promise<"accepted" | "dismissed" | "ios-guide" | "unavailable">;
  dismissBanner: () => void;
}

export function usePWAInstall(): PWAInstallState {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(() => detectStandalone());
  const [isIosSafari] = useState<boolean>(() => detectIosSafari());
  const [dismissed, setDismissed] = useState<boolean>(() => readIsDismissedRecently());
  const [visitCount, setVisitCount] = useState<number>(1);
  const [iosGuideOpen, setIosGuideOpen] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    setVisitCount(bumpAndReadVisitCount());

    const mq = window.matchMedia?.("(display-mode: standalone)");
    const handleDisplayChange = () => setIsStandalone(detectStandalone());
    mq?.addEventListener?.("change", handleDisplayChange);

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setIosGuideOpen(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      mq?.removeEventListener?.("change", handleDisplayChange);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (isStandalone) return "unavailable";

    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === "dismissed") {
        try {
          localStorage.setItem(DISMISS_KEY, String(Date.now()));
        } catch {}
        setDismissed(true);
      }
      return choice.outcome;
    }

    if (isIosSafari) {
      setIosGuideOpen(true);
      return "ios-guide";
    }

    return "unavailable";
  }, [deferredPrompt, isIosSafari, isStandalone]);

  const dismissBanner = useCallback(() => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
  }, []);

  const canPromptInstall = !isStandalone && (Boolean(deferredPrompt) || isIosSafari);
  const showAutoBanner = canPromptInstall && !dismissed && visitCount >= 2;

  return {
    isStandalone,
    isIosSafari,
    canPromptInstall,
    showAutoBanner,
    iosGuideOpen,
    openIosGuide: () => setIosGuideOpen(true),
    closeIosGuide: () => setIosGuideOpen(false),
    promptInstall,
    dismissBanner,
  };
}
