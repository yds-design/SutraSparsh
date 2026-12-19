import React, { useEffect, useState } from "react";
import { ShieldCheck, Sliders, X, Check } from "lucide-react";
import { consentService } from "../services/consent.service";
import type { AppTheme } from "../types";

interface CookieConsentBannerProps {
  theme?: AppTheme;
  onNavigateRoute?: (path: string) => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  theme = "light",
  onNavigateRoute,
}) => {
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState<boolean>(
    () => consentService.getPreferences().analytics
  );

  // Respect arrival calm: never hijack the first 10 seconds above the fold on mobile
  useEffect(() => {
    if (consentService.hasResponded()) return;
    const timer = window.setTimeout(() => {
      if (!consentService.hasResponded()) {
        setIsVisible(true);
      }
    }, 10000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleOpen = () => {
      const prefs = consentService.getPreferences();
      setAnalyticsEnabled(prefs.analytics);
      setShowCustomize(true);
      setIsVisible(true);
    };
    window.addEventListener("sutrasparsh:open_cookie_preferences", handleOpen);
    return () => {
      window.removeEventListener("sutrasparsh:open_cookie_preferences", handleOpen);
    };
  }, []);

  if (!isVisible) return null;

  const isLight = theme === "light";

  const handleAcceptAll = () => {
    consentService.acceptAll();
    setAnalyticsEnabled(true);
    setShowCustomize(false);
    setIsVisible(false);
  };

  const handleEssentialOnly = () => {
    consentService.rejectNonEssential();
    setAnalyticsEnabled(false);
    setShowCustomize(false);
    setIsVisible(false);
  };

  const handleSaveCustom = () => {
    consentService.savePreferences(analyticsEnabled);
    setShowCustomize(false);
    setIsVisible(false);
  };

  return (
    <aside
      id="cookie-consent-banner"
      role="dialog"
      aria-live="polite"
      aria-label="Privacy and Cookie Consent"
      className="fixed bottom-16 md:bottom-4 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-md z-50 animate-fadeIn"
    >
      <div
        className="pc-card p-4 sm:p-5 border-2 border-[var(--pc-edge)] transition-colors"
        style={{ backgroundColor: "var(--pc-card)", color: "var(--pc-ink)" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-t-[14px] rounded-b-lg border flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: "var(--pc-p2)", borderColor: "var(--pc-edge)", color: "var(--pc-saf)" }}
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="pc-display text-xs sm:text-sm font-bold text-[var(--pc-ink)]">
                Privacy &amp; Cookie Preferences
              </h2>
              <p className="text-[10.5px] text-[var(--pc-ink-soft)]">
                DPDP Act 2023 &amp; GDPR Compliant
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleEssentialOnly}
            aria-label="Continue with essential cookies only"
            className="pc-chip p-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-[var(--pc-ink-soft)]">
          SutraSparsh uses essential storage for your reading progress, themes, and offline audio cache. Optional privacy-friendly telemetry helps improve TTS recitation reliability and stays{" "}
          <strong className="text-[var(--pc-ink)]">strictly disabled</strong> unless you opt in.{" "}
          <a
            href="/privacy-policy"
            onClick={(e) => {
              if (onNavigateRoute) {
                e.preventDefault();
                onNavigateRoute("/privacy-policy");
              }
            }}
            className="underline font-bold text-[var(--pc-saf)] hover:opacity-80"
          >
            Privacy Policy
          </a>
        </p>

        {showCustomize && (
          <div
            className="mt-3 p-3 rounded-xl border-2 border-dashed space-y-2.5 text-xs"
            style={{ backgroundColor: "var(--pc-p2)", borderColor: "var(--pc-edge)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-[var(--pc-ink)]">Strictly Essential Storage</div>
                <div className="text-[11px] text-[var(--pc-ink-soft)]">
                  Theme, bookmarks, journal, and cached recitation audio.
                </div>
              </div>
              <span
                className="pc-tag text-[10px] font-bold"
                style={{ color: "var(--pc-leaf)", borderColor: "var(--pc-leaf)" }}
              >
                Always Active
              </span>
            </div>

            <label className="flex items-center justify-between gap-2 pt-2 border-t border-dashed border-[var(--pc-edge)] cursor-pointer">
              <div>
                <div className="font-bold text-[var(--pc-ink)]">Privacy-Friendly Analytics &amp; TTS Telemetry</div>
                <div className="text-[11px] text-[var(--pc-ink-soft)]">
                  Aggregated synthesis speed &amp; page usage (zero ad tracking).
                </div>
              </div>
              <input
                type="checkbox"
                checked={analyticsEnabled}
                onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                aria-label="Enable privacy-friendly analytics telemetry"
                className="w-4 h-4 accent-[var(--pc-saf)] cursor-pointer"
              />
            </label>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAcceptAll}
            className="pc-btn flex-1 min-w-[110px] min-h-[42px] py-2 px-3 text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Accept All</span>
          </button>

          <button
            type="button"
            onClick={handleEssentialOnly}
            className="pc-chip flex-1 min-w-[110px] min-h-[42px] py-2 px-3 text-xs font-bold cursor-pointer justify-center"
          >
            Essential Only
          </button>

          {showCustomize ? (
            <button
              type="button"
              onClick={handleSaveCustom}
              className="pc-btn-secondary w-full min-h-[42px] py-2 px-3 text-xs font-bold cursor-pointer"
            >
              Save Preferences
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowCustomize(true)}
              aria-label="Customize cookie preferences"
              className="pc-chip min-h-[42px] py-2 px-3 text-xs font-bold cursor-pointer flex items-center gap-1"
            >
              <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Options</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
