import { useCallback, useEffect, useRef, useState } from "react";
import { registerSW } from "virtual:pwa-register";

export interface SWUpdateState {
  needRefresh: boolean;
  offlineReady: boolean;
  updateApp: () => void;
  dismissUpdate: () => void;
  dismissOfflineReady: () => void;
}

export function useSWUpdate(): SWUpdateState {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const updateFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const hasReloadedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    const handleControllerChange = () => {
      if (hasReloadedRef.current) return;
      hasReloadedRef.current = true;
      window.location.reload();
    };

    try {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          setNeedRefresh(true);
        },
        onOfflineReady() {
          setOfflineReady(true);
        },
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            // Check periodically for new deployments while open (hourly)
            setInterval(() => {
              if (navigator.onLine) {
                void registration.update().catch(() => {});
              }
            }, 60 * 60 * 1000);
          }
        },
        onRegisterError(error) {
          console.warn("[SutraSparsh PWA] Service worker registration skipped:", error);
        },
      });
      updateFnRef.current = updateSW;
    } catch {
      // Gracefully ignore SW registration failures in restricted sandboxes
    }

    navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);
    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
    };
  }, []);

  const updateApp = useCallback(() => {
    setNeedRefresh(false);
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.getRegistration().then((reg) => {
        if (reg?.waiting) {
          reg.waiting.postMessage({ type: "SKIP_WAITING" });
          return;
        }
        if (updateFnRef.current) {
          void updateFnRef.current(true);
        } else {
          window.location.reload();
        }
      });
    } else if (updateFnRef.current) {
      void updateFnRef.current(true);
    }
  }, []);

  return {
    needRefresh,
    offlineReady,
    updateApp,
    dismissUpdate: () => setNeedRefresh(false),
    dismissOfflineReady: () => setOfflineReady(false),
  };
}
