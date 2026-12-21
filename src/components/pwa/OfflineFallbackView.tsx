import React from "react";
import { WifiOff, RefreshCw, BookOpen } from "lucide-react";

interface OfflineFallbackViewProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  onGoHome?: () => void;
}

export const OfflineFallbackView: React.FC<OfflineFallbackViewProps> = ({
  title = "You are resting offline",
  message = "This remote scripture view isn’t cached on your device yet. You can still read your downloaded packs, bookmarks, and daily shloka.",
  onRetry,
  onGoHome,
}) => (
  <div
    id="pwa-offline-fallback"
    className="pc-card pc-stack max-w-lg mx-auto my-8 p-6 sm:p-8 text-center border-2 border-[var(--pc-edge)]"
  >
    <div className="w-16 h-16 rounded-t-[28px] rounded-b-2xl bg-[var(--pc-p2)] border-2 border-[var(--pc-edge)] flex items-center justify-center mx-auto shadow-[0_3px_0_var(--pc-edge)]">
      <WifiOff className="w-7 h-7 text-[var(--pc-sin)]" aria-hidden="true" />
    </div>
    <span className="pc-eyebrow text-[10px] block mt-4">
      Offline Sanctuary Fallback
    </span>
    <h2 className="pc-display text-2xl font-bold text-[var(--pc-ink)] mt-1">
      {title}
    </h2>
    <p className="text-xs sm:text-sm text-[var(--pc-ink-soft)] leading-relaxed mt-2">
      {message}
    </p>
    <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="pc-btn min-h-[44px] px-5 text-xs"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          <span>Try Again</span>
        </button>
      )}
      {onGoHome && (
        <button
          type="button"
          onClick={onGoHome}
          className="pc-btn pc-btn-secondary min-h-[44px] px-5 text-xs"
        >
          <BookOpen className="w-4 h-4" aria-hidden="true" />
          <span>Open Daily Shloka</span>
        </button>
      )}
    </div>
  </div>
);
