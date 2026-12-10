import React, { useMemo, useState } from "react";
import { X, ShieldCheck, ArrowRight, MessageCircle, MapPin, Award } from "lucide-react";
import { ModalPortal } from "../ModalPortal";
import type {
  AdminFunnelCopyConfig,
  NaamEntry,
  PanditFunnelPrompt,
  SankalpEntry,
} from "../../types/naamJap";
import type { AppTheme } from "../../types";
import { panditService } from "../../services/pandit.service";
import { naamJapService } from "../../services/naam-jap.service";

interface PanditFunnelSheetProps {
  prompt: PanditFunnelPrompt | null;
  activeNaam: NaamEntry;
  activeSankalp: SankalpEntry | null;
  adminCopy: AdminFunnelCopyConfig;
  theme?: AppTheme;
  onDismiss: () => void;
  onExplorePanditServices: (filter: {
    searchQuery?: string;
    ritualCategory?: string;
  }) => void;
}

export const PanditFunnelSheet: React.FC<PanditFunnelSheetProps> = ({
  prompt,
  activeNaam,
  activeSankalp,
  adminCopy,
  theme = "light",
  onDismiss,
  onExplorePanditServices,
}) => {
  const [optInShareSankalpNote, setOptInShareSankalpNote] = useState(false);

  const isLight = theme === "light" || theme === "prism-pulse";

  const matchedPandits = useMemo(() => {
    if (!prompt) return [];
    const all = panditService.getAllPandits().filter((p) => p.isVerified);
    const kw = prompt.panditSearchKeyword.toLowerCase();
    const cat = prompt.panditRitualCategory.toLowerCase();

    const scored = all
      .map((p) => {
        let score = 0;
        if (p.rituals.some((r) => r.name.toLowerCase().includes(kw))) score += 3;
        if (cat !== "all" && p.rituals.some((r) => r.category === cat)) score += 2;
        if (p.tradition.toLowerCase().includes(kw)) score += 2;
        if (p.peerEndorsements && p.peerEndorsements.length > 0) score += 1;
        return { pandit: p, score };
      })
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 2).map((s) => s.pandit);
  }, [prompt]);

  if (!prompt) return null;

  const hasPrivateNote = Boolean(activeSankalp?.privateNote?.trim());

  const handleBrowseDirectory = () => {
    naamJapService.recordFunnelClicked(prompt.trigger);
    onExplorePanditServices({
      searchQuery: prompt.panditSearchKeyword,
      ritualCategory: prompt.panditRitualCategory,
    });
    onDismiss();
  };

  const handleDirectWhatsApp = (panditId: string, panditName: string, whatsapp?: string) => {
    naamJapService.recordFunnelClicked(prompt.trigger);
    naamJapService.recordPanditEnquiryStarted(panditId, `jap_${prompt.trigger}`);

    const msg = naamJapService.buildPanditEnquiryMessage({
      panditName,
      purpose: activeSankalp?.purpose,
      naamTitle: activeNaam.title,
      sankalpPrivateNote: activeSankalp?.privateNote,
      explicitUserOptInToShareSankalp: optInShareSankalpNote,
    });

    const cleanNum = (whatsapp || "").replace(/[^0-9]/g, "");
    if (cleanNum) {
      naamJapService.recordPanditEnquirySubmitted(panditId, "whatsapp");
      const link = document.createElement("a");
      link.href = `https://wa.me/${cleanNum}?text=${encodeURIComponent(msg)}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.click();
    } else {
      handleBrowseDirectory();
    }
  };

  const handleDismiss = () => {
    naamJapService.recordFunnelDismissed(prompt.trigger);
    onDismiss();
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4">
        <div
          data-testid="pandit-funnel-sheet"
          className={`w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border p-6 space-y-4 shadow-2xl animate-slideUpFadeIn ${
            isLight
              ? "bg-white border-stone-200 text-stone-900"
              : "bg-stone-900 border-amber-500/30 text-stone-100"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-500">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verified Panditji Facilitator · Zero Fee</span>
              </span>
              <h3 className="font-serif-sacred text-xl font-bold leading-snug">
                {prompt.headline}
              </h3>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              className="p-2 rounded-xl opacity-65 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss Panditji suggestion"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <p className="text-xs sm:text-sm opacity-80 leading-relaxed">{prompt.body}</p>

          {/* Optional Explicit Sankalp Opt-In (Strict AC-7 Privacy) */}
          {hasPrivateNote && (
            <label
              className={`flex items-start gap-2.5 p-3 rounded-2xl border text-xs cursor-pointer ${
                isLight
                  ? "bg-stone-50 border-stone-200 text-stone-700"
                  : "bg-stone-950/60 border-stone-800 text-stone-300"
              }`}
            >
              <input
                type="checkbox"
                checked={optInShareSankalpNote}
                onChange={(e) => setOptInShareSankalpNote(e.target.checked)}
                className="mt-0.5 accent-amber-500"
              />
              <span>
                Include my private Sankalp intention note in my direct message (off by default —
                stays private unless checked).
              </span>
            </label>
          )}

          {/* Contextual Verified Panditji Matches */}
          {matchedPandits.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider opacity-60">
                Verified Acharyas for this Tradition
              </div>
              {matchedPandits.map((pandit) => (
                <div
                  key={pandit.id}
                  className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${
                    isLight
                      ? "bg-stone-50/80 border-stone-200"
                      : "bg-stone-950/60 border-stone-800"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-sm truncate">{pandit.name}</span>
                      <Award className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    </div>
                    <p className="text-[11px] opacity-75 truncate">{pandit.tradition}</p>
                    <p className="text-[11px] opacity-60 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3" />
                      <span>
                        {pandit.location.city}, {pandit.location.state}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleDirectWhatsApp(pandit.id, pandit.name, pandit.phone)
                    }
                    className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Contact</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          <p className="text-[11px] opacity-65">{adminCopy.facilitatorDisclaimer}</p>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleDismiss}
              className={`min-h-[44px] px-4 rounded-2xl border text-xs font-semibold cursor-pointer ${
                isLight
                  ? "border-stone-200 text-stone-600 hover:bg-stone-100"
                  : "border-stone-700 text-stone-300 hover:bg-white/5"
              }`}
            >
              Not right now
            </button>
            <button
              type="button"
              onClick={handleBrowseDirectory}
              className="min-h-[44px] px-5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{prompt.ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
