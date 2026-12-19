import React from "react";
import { Lock, Sparkles, Zap, ArrowRight, ShieldCheck } from "lucide-react";
import { ModalPortal } from "./ModalPortal";

interface PaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPricing: () => void;
  featureTitle?: string;
  featureDescription?: string;
  lang?: "en" | "hi";
}

export function PaywallModal({
  isOpen,
  onClose,
  onOpenPricing,
  featureTitle = "Authentic Multi-Tradition Commentaries",
  featureDescription = "Unlock word-by-word Sanskrit etymology, high-definition master audio chants, and scholarly commentary from Shankaracharya, Ramanuja, and Sri Aurobindo.",
  lang = "en",
}: PaywallModalProps) {
  if (!isOpen) return null;

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-[110] flex items-start sm:items-center justify-center overflow-y-auto overscroll-contain animate-fadeIn backdrop-blur-sm bg-[#1e1a36]/55 p-0 sm:p-4 md:p-6 pt-0 sm:pt-4 pb-24 sm:pb-6">
        <div
          className="pc-card pc-stack pc-unfold-arch w-full max-w-full sm:max-w-md min-h-dvh sm:min-h-0 sm:my-auto rounded-none sm:rounded-[26px] border-2 border-[var(--pc-edge)] p-6 relative overflow-hidden flex flex-col justify-between sm:justify-start"
          style={{ backgroundColor: "var(--pc-card)", color: "var(--pc-ink)" }}
          onClick={(e) => e.stopPropagation()}
        >
        <div className="absolute top-0 right-0 left-0 h-1.5" style={{ backgroundColor: "var(--pc-saf)" }} />

        <div
          className="w-12 h-12 rounded-t-[20px] rounded-b-xl border-2 flex items-center justify-center mx-auto mb-4 shadow-[0_3px_0_rgba(30,26,54,0.2)]"
          style={{
            backgroundColor: "var(--pc-p2)",
            borderColor: "var(--pc-edge)",
            color: "var(--pc-saf)",
          }}
        >
          <Lock className="w-6 h-6" />
        </div>

        <div className="text-center space-y-2 mb-6">
          <span className="pc-tag text-[11px] font-bold uppercase tracking-wider">
            {lang === "hi" ? "साधक सुविधा" : "Sādhaka Premium Feature"}
          </span>
          <h3 className="pc-display text-xl font-bold mt-1 text-[var(--pc-ink)]">{featureTitle}</h3>
          <p className="text-xs leading-relaxed text-[var(--pc-ink-soft)]">{featureDescription}</p>
        </div>

        <div
          className="p-3.5 rounded-2xl border-2 border-dashed space-y-2 mb-6 text-xs"
          style={{ backgroundColor: "var(--pc-p2)", borderColor: "var(--pc-edge)", color: "var(--pc-ink)" }}
        >
          <div className="flex items-center space-x-2 font-bold text-[var(--pc-saf)]">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Includes 7-Day Risk-Free Trial</span>
          </div>
          <p className="text-[11px] text-[var(--pc-ink-soft)]">
            Cancel anytime with 1 click. Zero ads, pure sacred scholarship.
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            onClick={() => {
              onClose();
              onOpenPricing();
            }}
            className="pc-btn w-full py-3 px-4 text-xs sm:text-sm font-bold flex items-center justify-center space-x-2 cursor-pointer"
          >
            <Zap className="w-4 h-4" />
            <span>{lang === "hi" ? "सदस्यता देखें एवं अनलॉक करें" : "Unlock with 7-Day Free Trial"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={onClose}
            className="pc-chip w-full py-2.5 text-xs font-bold cursor-pointer justify-center"
          >
            {lang === "hi" ? "बाद में" : "Maybe Later"}
          </button>
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}

export function PremiumBadge({
  text = "PRO",
  onClick,
}: {
  text?: string;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="pc-tag inline-flex items-center space-x-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider cursor-pointer"
      title="SutraSparsh Premium Feature"
    >
      <Sparkles className="w-2.5 h-2.5 text-[var(--pc-saf)]" />
      <span>{text}</span>
    </button>
  );
}
