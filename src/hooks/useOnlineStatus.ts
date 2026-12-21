import { useEffect, useState } from "react";
import {
  OFFLINE_QUEUE_EVENT,
  flushOfflineQueue,
  getPendingQueueCount,
} from "../services/pwa-offline.service";

export interface OnlineStatusState {
  isOnline: boolean;
  pendingSyncCount: number;
  justReconnected: boolean;
}

export function useOnlineStatus(): OnlineStatusState {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    if (typeof navigator === "undefined") return true;
    return navigator.onLine !== false;
  });
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [justReconnected, setJustReconnected] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    void getPendingQueueCount().then(setPendingSyncCount);

    const handleOnline = () => {
      setIsOnline(true);
      setJustReconnected(true);
      void flushOfflineQueue().then(({ remaining }) => {
        setPendingSyncCount(remaining);
      });
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(() => setJustReconnected(false), 3200);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setJustReconnected(false);
    };

    const handleQueueChange = (event: Event) => {
      const detail = (event as CustomEvent<{ count?: number }>).detail;
      if (typeof detail?.count === "number") {
        setPendingSyncCount(detail.count);
      } else {
        void getPendingQueueCount().then(setPendingSyncCount);
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener(OFFLINE_QUEUE_EVENT, handleQueueChange);

    return () => {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener(OFFLINE_QUEUE_EVENT, handleQueueChange);
    };
  }, []);

  return { isOnline, pendingSyncCount, justReconnected };
}
