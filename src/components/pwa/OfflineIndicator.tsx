import React from "react";
import { WifiOff, RefreshCw } from "lucide-react";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";

export const OfflineIndicator: React.FC = () => {
  const { isOnline, pendingSyncCount, justReconnected } = useOnlineStatus();

  if (isOnline && pendingSyncCount === 0 && !justReconnected) {
    return null;
  }

  if (isOnline && justReconnected) {
    return (
      <div
        id="pwa-online-restored-pill"
        role="status"
        aria-live="polite"
        className="pc-pwa-safe-top fixed left-1/2 -translate-x-1/2 z-40 pointer-events-none pc-pwa-toast-enter"
      >
        <div
          className="pc-pill px-4 py-1.5 text-xs font-extrabold border-2"
          style={{ borderColor: "var(--pc-teal)", color: "var(--pc-ink)" }}
        >
          <RefreshCw
            className="w-3.5 h-3.5"
            style={{ color: "var(--pc-teal)" }}
            aria-hidden="true"
          />
          <span>Back online · Synced</span>
        </div>
      </div>
    );
  }

  return (
    <div
      id="pwa-offline-indicator"
      role="status"
      aria-live="polite"
      className="pc-pwa-safe-top fixed left-1/2 -translate-x-1/2 z-40 pointer-events-none pc-pwa-toast-enter"
    >
      <div className="pc-pill px-4 py-1.5 text-xs font-extrabold border-2 border-[var(--pc-saf)]">
        <WifiOff
          className="w-3.5 h-3.5 text-[var(--pc-sin)] shrink-0"
          aria-hidden="true"
        />
        <span>
          {isOnline
            ? `Syncing ${pendingSyncCount} offline update${pendingSyncCount === 1 ? "" : "s"}`
            : "Offline Mode · Sanctuary Cache"}
        </span>
        {!isOnline && pendingSyncCount > 0 && (
          <span className="pc-tag text-[10px] !py-0.5 !px-2 !pl-2.5">
            {pendingSyncCount} queued
          </span>
        )}
      </div>
    </div>
  );
};
