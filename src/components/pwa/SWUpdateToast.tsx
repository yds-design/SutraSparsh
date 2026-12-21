import React from "react";
import { RefreshCw, Sparkles, X, CheckCircle2 } from "lucide-react";

interface SWUpdateToastProps {
  needRefresh: boolean;
  offlineReady: boolean;
  onRefresh: () => void;
  onDismissUpdate: () => void;
  onDismissOfflineReady: () => void;
}

export const SWUpdateToast: React.FC<SWUpdateToastProps> = ({
  needRefresh,
  offlineReady,
  onRefresh,
  onDismissUpdate,
  onDismissOfflineReady,
}) => {
  if (!needRefresh && !offlineReady) return null;

  if (needRefresh) {
    return (
      <div
        id="pwa-sw-update-toast"
        role="status"
        aria-live="polite"
        className="pc-pwa-safe-bottom pc-pwa-toast-enter fixed left-3 right-3 sm:left-5 sm:right-auto sm:max-w-sm z-50"
      >
        <div className="pc-card p-3.5 border-2 border-[var(--pc-saf)] flex items-center gap-3">
          <div className="w-9 h-9 rounded-t-[14px] rounded-b-lg bg-[var(--pc-saf)] text-[#2a1305] flex items-center justify-center shrink-0 shadow-[0_2px_0_var(--pc-saf-edge)]">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-[var(--pc-ink)] leading-snug">
              A new version of SutraSparsh is ready.
            </p>
            <p className="text-[11px] text-[var(--pc-ink-soft)] leading-tight mt-0.5">
              Refresh when you pause your reading or chant.
            </p>
          </div>
          <button
            type="button"
            id="btn-pwa-sw-refresh"
            onClick={onRefresh}
            className="pc-btn min-h-[38px] py-1.5 px-3 text-xs shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={onDismissUpdate}
            aria-label="Dismiss update notification"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)] hover:bg-[var(--pc-p2)] transition-colors cursor-pointer border-0 bg-transparent shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      id="pwa-offline-ready-toast"
      role="status"
      aria-live="polite"
      className="pc-pwa-safe-bottom pc-pwa-toast-enter fixed left-3 right-3 sm:left-5 sm:right-auto sm:max-w-sm z-50"
    >
      <div className="pc-card p-3 border-2 border-[var(--pc-teal)] flex items-center gap-2.5">
        <CheckCircle2
          className="w-5 h-5 shrink-0"
          style={{ color: "var(--pc-teal)" }}
          aria-hidden="true"
        />
        <p className="text-xs font-bold text-[var(--pc-ink)] flex-1 leading-snug">
          Ready for offline sadhana — app shell saved.
        </p>
        <button
          type="button"
          onClick={onDismissOfflineReady}
          aria-label="Dismiss offline ready notice"
          className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)] cursor-pointer border-0 bg-transparent shrink-0"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
