import React, { useState, useRef, useEffect, useCallback } from "react";
import { ShieldCheck, Award, CheckCircle2, Building2, Calendar, UserCheck, X } from "lucide-react";
import type { VerificationDetails, PeerEndorsement } from "../../types/pandit";
import { type AppTheme } from "../../types";
import { FloatingPopoverPortal } from "../FloatingPopoverPortal";

export interface PanditTrustBadgesProps {
  isVerified: boolean;
  verificationDetails?: VerificationDetails;
  peerEndorsements?: PeerEndorsement[];
  panditName: string;
  theme?: AppTheme;
  compact?: boolean;
}

export const PanditTrustBadges: React.FC<PanditTrustBadgesProps> = ({
  isVerified,
  verificationDetails,
  peerEndorsements = [],
  panditName,
  theme = "light",
  compact = false,
}) => {
  const isLight = theme === "light";
  const [activeFlyout, setActiveFlyout] = useState<"verified" | "endorsed" | null>(null);
  const [pinnedByClick, setPinnedByClick] = useState(false);

  const verifiedBtnRef = useRef<HTMLButtonElement | null>(null);
  const endorsedBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelScheduledClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closeFlyout = useCallback(() => {
    cancelScheduledClose();
    setActiveFlyout(null);
    setPinnedByClick(false);
  }, [cancelScheduledClose]);

  const scheduleHoverClose = useCallback(() => {
    if (pinnedByClick) return;
    cancelScheduledClose();
    closeTimerRef.current = setTimeout(() => {
      setActiveFlyout(null);
    }, 180);
  }, [pinnedByClick, cancelScheduledClose]);

  // Close flyout on Escape key and clean up timers on unmount
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeFlyout();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      cancelScheduledClose();
    };
  }, [closeFlyout, cancelScheduledClose]);

  const hasEndorsements = peerEndorsements && peerEndorsements.length > 0;
  if (!isVerified && !hasEndorsements) {
    return null;
  }

  // Format date helper
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "";
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div
      className="pandit-trust-badges inline-flex flex-wrap items-center gap-1.5 relative select-none"
      role="group"
      aria-label={`Verification and trust credentials for ${panditName}`}
    >
      {/* ════════════ 1. VERIFIED STATUS BADGE (Saffron/Gold Accent) ════════════ */}
      {isVerified && (
        <div className="relative inline-block">
          <button
            ref={verifiedBtnRef}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              cancelScheduledClose();
              if (activeFlyout === "verified" && pinnedByClick) {
                closeFlyout();
              } else {
                setActiveFlyout("verified");
                setPinnedByClick(true);
              }
            }}
            onMouseEnter={() => {
              cancelScheduledClose();
              if (!pinnedByClick) setActiveFlyout("verified");
            }}
            onMouseLeave={scheduleHoverClose}
            onFocus={() => {
              cancelScheduledClose();
              setActiveFlyout("verified");
            }}
            aria-expanded={activeFlyout === "verified"}
            aria-haspopup="dialog"
            aria-label={`Verified Pandit status for ${panditName}. Tap or hover for Pathashala credentials.`}
            className={`vc-paper-pill vc-pill-parishad group cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2a2150]/50 ${
              compact ? "!px-2 !py-0.5 !text-[11px]" : ""
            } ${
              !isLight ? "!bg-[#4a3918] !text-[#ffe6a3] border border-amber-400/35" : ""
            }`}
          >
            <ShieldCheck
              className={`flex-shrink-0 transition-transform group-hover:scale-110 ${
                compact ? "w-3 h-3" : "w-3.5 h-3.5"
              }`}
              aria-hidden="true"
            />
            <span className="tracking-tight">
              {verificationDetails?.verificationBadgeTitle || "Verified"}
            </span>
          </button>

          {/* Verification Details Tooltip / Flyout Card (Portaled & Viewport-Clamped) */}
          <FloatingPopoverPortal
            isOpen={activeFlyout === "verified"}
            anchorEl={verifiedBtnRef.current}
            onClose={closeFlyout}
            preferredWidth={320}
            align="start"
            role="tooltip"
            ariaLabel={`Vedic lineage verification details for ${panditName}`}
            onMouseEnter={cancelScheduledClose}
            onMouseLeave={scheduleHoverClose}
            className={`p-3.5 rounded-2xl border-2 shadow-2xl backdrop-blur-md text-left ${
              isLight
                ? "bg-[#fffdf8] text-stone-900 border-amber-300 shadow-[0_6px_0_rgba(217,171,86,0.35),0_20px_40px_rgba(30,26,54,0.22)]"
                : "bg-stone-900/98 text-stone-100 border-amber-500/40 shadow-black/70"
            }`}
          >
            <div className="flex items-start justify-between border-b pb-2 mb-2.5 border-amber-500/20">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-500/15 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold leading-tight text-amber-800 dark:text-amber-300">
                    Vedic Lineage Verified
                  </h4>
                  <p className="text-[10px] text-stone-700 dark:text-stone-300">
                    Zero-Fee Pure Facilitator Protocol
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  closeFlyout();
                }}
                className="p-1 text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-100 rounded-md cursor-pointer"
                aria-label="Close details"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2 text-[11px] leading-relaxed">
              {verificationDetails?.institution && (
                <div className="flex items-start gap-2">
                  <Building2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-stone-900 dark:text-stone-200">
                      Endorsing Authority:
                    </span>{" "}
                    <span className="text-stone-700 dark:text-stone-300 font-medium">
                      {verificationDetails.institution}
                    </span>
                  </div>
                </div>
              )}

              {verificationDetails?.lineageOrGuru && (
                <div className="flex items-start gap-2">
                  <UserCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-stone-900 dark:text-stone-200">
                      Parampara / Guru:
                    </span>{" "}
                    <span className="text-stone-700 dark:text-stone-300">
                      {verificationDetails.lineageOrGuru}
                    </span>
                  </div>
                </div>
              )}

              {verificationDetails?.credentialId && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                    ID: {verificationDetails.credentialId}
                  </span>
                  {verificationDetails.verifiedDate && (
                    <span className="text-[10px] text-stone-600 dark:text-stone-300 flex items-center gap-1">
                      <Calendar className="w-3 h-3 inline" />
                      Verified: {formatDate(verificationDetails.verifiedDate)}
                    </span>
                  )}
                </div>
              )}

              <div className="mt-2.5 pt-2 border-t border-amber-500/15 flex items-center gap-1.5 text-[10px] text-emerald-800 dark:text-emerald-300 font-medium">
                <CheckCircle2 className="w-3 h-3 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                <span>Verified credentials on file with sutraSparsh Seva Parishad</span>
              </div>
            </div>
          </FloatingPopoverPortal>
        </div>
      )}

      {/* ════════════ 2. PEER ENDORSED STATUS BADGE (Temple-Blue Accent) ════════════ */}
      {hasEndorsements && (
        <div className="relative inline-block">
          <button
            ref={endorsedBtnRef}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              cancelScheduledClose();
              if (activeFlyout === "endorsed" && pinnedByClick) {
                closeFlyout();
              } else {
                setActiveFlyout("endorsed");
                setPinnedByClick(true);
              }
            }}
            onMouseEnter={() => {
              cancelScheduledClose();
              if (!pinnedByClick) setActiveFlyout("endorsed");
            }}
            onMouseLeave={scheduleHoverClose}
            onFocus={() => {
              cancelScheduledClose();
              setActiveFlyout("endorsed");
            }}
            aria-expanded={activeFlyout === "endorsed"}
            aria-haspopup="dialog"
            aria-label={`${peerEndorsements.length} peer endorsements for ${panditName}. Tap or hover for testimonials.`}
            className={`vc-paper-pill vc-pill-endorsed group cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2a2150]/50 ${
              compact ? "!px-2 !py-0.5 !text-[11px]" : ""
            } ${
              !isLight ? "!bg-[#1b3352] !text-[#cde5ff] border border-sky-400/35" : ""
            }`}
          >
            <Award
              className={`flex-shrink-0 transition-transform group-hover:scale-110 ${
                compact ? "w-3 h-3" : "w-3.5 h-3.5"
              }`}
              aria-hidden="true"
            />
            <span className="tracking-tight">
              {peerEndorsements.length}{" "}
              {peerEndorsements.length === 1 ? "Peer Endorsement" : "Peer Endorsed"}
            </span>
          </button>

          {/* Peer Endorsements Details Tooltip / Flyout Card (Portaled & Viewport-Clamped) */}
          <FloatingPopoverPortal
            isOpen={activeFlyout === "endorsed"}
            anchorEl={endorsedBtnRef.current}
            onClose={closeFlyout}
            preferredWidth={352}
            align="end"
            role="tooltip"
            ariaLabel={`Peer endorsements for ${panditName}`}
            onMouseEnter={cancelScheduledClose}
            onMouseLeave={scheduleHoverClose}
            className={`p-3.5 rounded-2xl border-2 shadow-2xl backdrop-blur-md text-left ${
              isLight
                ? "bg-[#f8fcff] text-stone-900 border-sky-300 shadow-[0_6px_0_rgba(125,211,252,0.45),0_20px_40px_rgba(30,26,54,0.22)]"
                : "bg-stone-900/98 text-stone-100 border-sky-500/40 shadow-black/70"
            }`}
          >
            <div className="flex items-start justify-between gap-2 border-b pb-2 mb-2.5 border-sky-500/20">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-sky-500/15 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
                  <Award className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold leading-tight text-sky-900 dark:text-sky-300">
                    Peer Endorsements ({peerEndorsements.length})
                  </h4>
                  <p className="text-[10px] text-stone-700 dark:text-stone-300">
                    Recognized by Fellow Purohits &amp; Temple Acharyas
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  closeFlyout();
                }}
                className="p-1 text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-100 rounded-md cursor-pointer shrink-0"
                aria-label="Close endorsements"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {peerEndorsements.map((pe) => (
                <div
                  key={pe.id}
                  className={`p-2.5 rounded-xl border text-[11px] leading-relaxed ${
                    isLight
                      ? "bg-white/95 border-sky-200/80 shadow-xs"
                      : "bg-stone-800/60 border-sky-500/20"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-semibold text-stone-900 dark:text-stone-200">
                    <span>{pe.endorserName}</span>
                    <span className="text-[9.5px] font-normal text-stone-600 dark:text-stone-300 shrink-0">
                      {formatDate(pe.date)}
                    </span>
                  </div>
                  <div className="text-[10px] text-sky-700 dark:text-sky-400 font-medium">
                    {pe.endorserTitle}
                    {pe.institution && ` • ${pe.institution}`}
                  </div>
                  <p className="mt-1 text-stone-600 dark:text-stone-300 italic text-[10.5px]">
                    &ldquo;{pe.comment}&rdquo;
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-2.5 pt-2 border-t border-sky-500/15 text-[10px] text-stone-700 dark:text-stone-300">
              Peer reviews are submitted by verified temple priests and verified Pathashala alumni.
            </div>
          </FloatingPopoverPortal>
        </div>
      )}
    </div>
  );
};
