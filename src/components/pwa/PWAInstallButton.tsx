import React from "react";
import { Download, Share, PlusSquare, X, Smartphone } from "lucide-react";
import { usePWAInstall } from "../../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  variant?: "banner" | "inline";
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = "banner",
}) => {
  const {
    isStandalone,
    isIosSafari,
    canPromptInstall,
    showAutoBanner,
    iosGuideOpen,
    openIosGuide,
    closeIosGuide,
    promptInstall,
    dismissBanner,
  } = usePWAInstall();

  // Never render install CTAs inside an already-installed standalone PWA
  if (isStandalone) return null;

  const handleInstallClick = () => {
    void promptInstall();
  };

  if (variant === "inline") {
    return (
      <>
        <button
          type="button"
          id="btn-pwa-install-settings"
          onClick={() => {
            if (canPromptInstall) {
              handleInstallClick();
            } else {
              openIosGuide();
            }
          }}
          className="pc-btn w-full sm:w-auto px-5 py-2.5 text-xs min-h-[44px]"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>{isIosSafari ? "Add to Home Screen Guide" : "Install SutraSparsh App"}</span>
        </button>

        {iosGuideOpen && (
          <IosInstallGuideModal
            isIosSafari={isIosSafari}
            onClose={closeIosGuide}
          />
        )}
      </>
    );
  }

  return (
    <>
      {showAutoBanner && (
        <div
          id="pwa-install-banner"
          role="region"
          aria-label="Install SutraSparsh app"
          className="pc-pwa-safe-bottom pc-pwa-toast-enter fixed left-3 right-3 sm:left-auto sm:right-5 sm:max-w-sm z-40"
        >
          <div className="pc-card pc-stack p-4 border-2 border-[var(--pc-edge)]">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl overflow-hidden bg-[#fff8ea] border-2 border-[var(--pc-edge)] shrink-0 shadow-[0_2px_0_var(--pc-edge)]">
                <img
                  src="/icon-192.png"
                  alt="SutraSparsh App Icon"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="pc-display text-sm font-bold text-[var(--pc-ink)] leading-tight">
                      Install SutraSparsh
                    </p>
                    <p className="text-[11px] text-[var(--pc-ink-soft)] mt-0.5 leading-snug">
                      Instant launch, calm full-screen reading, and offline shloka access.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={dismissBanner}
                    aria-label="Dismiss install prompt"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)] hover:bg-[var(--pc-p2)] transition-colors cursor-pointer shrink-0 border-0 bg-transparent"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-2 mt-3">
                  <button
                    type="button"
                    id="btn-pwa-install-banner"
                    onClick={handleInstallClick}
                    className="pc-btn flex-1 min-h-[40px] py-2 px-3 text-xs"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isIosSafari ? "How to Install" : "Install App"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={dismissBanner}
                    className="pc-btn pc-btn-secondary min-h-[40px] py-2 px-3 text-xs"
                  >
                    Not now
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {iosGuideOpen && (
        <IosInstallGuideModal
          isIosSafari={isIosSafari}
          onClose={closeIosGuide}
        />
      )}
    </>
  );
};

const IosInstallGuideModal: React.FC<{
  isIosSafari: boolean;
  onClose: () => void;
}> = ({ isIosSafari, onClose }) => (
  <div
    id="pwa-ios-install-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="pwa-ios-guide-title"
    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-[#17121f]/55 backdrop-blur-xs"
    onClick={onClose}
  >
    <div
      className="pc-card pc-stack max-w-md w-full p-5 sm:p-6 border-2 border-[var(--pc-edge)] pc-pwa-toast-enter"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-t-[18px] rounded-b-xl bg-[var(--pc-saf)] text-[#2a1305] flex items-center justify-center shadow-[0_3px_0_var(--pc-saf-edge)] shrink-0">
            <Smartphone className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <span className="pc-eyebrow text-[10px] block">Home Screen Setup</span>
            <h2
              id="pwa-ios-guide-title"
              className="pc-display text-lg font-bold text-[var(--pc-ink)] leading-tight"
            >
              Add SutraSparsh to Home Screen
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close installation guide"
          className="w-9 h-9 rounded-full bg-[var(--pc-p2)] text-[var(--pc-ink)] flex items-center justify-center cursor-pointer border-0 hover:opacity-85 shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <p className="text-xs sm:text-sm text-[var(--pc-ink-soft)] mt-3 leading-relaxed">
        {isIosSafari
          ? "Launch SutraSparsh like a calm native sanctuary with zero browser bar and offline scripture access:"
          : "Use your browser menu to install SutraSparsh as a standalone app on your device:"}
      </p>

      <ol className="mt-4 space-y-2.5">
        <li className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--pc-paper)] border border-[var(--pc-edge)]">
          <span className="w-7 h-7 rounded-full bg-[var(--pc-ind)] text-[#fffaf0] text-xs font-extrabold flex items-center justify-center shrink-0">
            1
          </span>
          <span className="text-xs font-semibold text-[var(--pc-ink)] flex items-center gap-1.5 flex-wrap">
            {isIosSafari ? (
              <>
                Tap the <Share className="w-4 h-4 inline text-[var(--pc-teal)]" aria-hidden="true" />{" "}
                <strong>Share</strong> button in Safari&apos;s toolbar.
              </>
            ) : (
              <>
                Open your browser&apos;s menu (<strong>⋮</strong> or <strong>⋯</strong>) in the address bar.
              </>
            )}
          </span>
        </li>
        <li className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--pc-paper)] border border-[var(--pc-edge)]">
          <span className="w-7 h-7 rounded-full bg-[var(--pc-ind)] text-[#fffaf0] text-xs font-extrabold flex items-center justify-center shrink-0">
            2
          </span>
          <span className="text-xs font-semibold text-[var(--pc-ink)] flex items-center gap-1.5 flex-wrap">
            {isIosSafari ? (
              <>
                Scroll down and select{" "}
                <PlusSquare className="w-4 h-4 inline text-[var(--pc-sin)]" aria-hidden="true" />{" "}
                <strong>Add to Home Screen</strong>.
              </>
            ) : (
              <>
                Choose <strong>Install SutraSparsh</strong> or <strong>Add to Home Screen</strong>.
              </>
            )}
          </span>
        </li>
        <li className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--pc-paper)] border border-[var(--pc-edge)]">
          <span className="w-7 h-7 rounded-full bg-[var(--pc-ind)] text-[#fffaf0] text-xs font-extrabold flex items-center justify-center shrink-0">
            3
          </span>
          <span className="text-xs font-semibold text-[var(--pc-ink)]">
            Confirm with <strong>Add</strong> and launch SutraSparsh anytime—even offline.
          </span>
        </li>
      </ol>

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="pc-btn min-h-[44px] px-6 text-xs"
        >
          Got it
        </button>
      </div>
    </div>
  </div>
);
