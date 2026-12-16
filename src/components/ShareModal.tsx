import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  Share2,
  Copy,
  Download,
  Check,
  Sparkles,
  Smartphone,
  Square,
  RectangleHorizontal,
  MessageCircle,
} from "lucide-react";
import type {
  ShareableContent,
  ShareCardTemplate,
  ShareCardDimension,
} from "../types/sharing";
import { sharingService } from "../services/sharing.service";
import { getTodayPanchang } from "../services/panchang.service";
import { ModalPortal } from "./ModalPortal";

export interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  content: ShareableContent | null;
  appTheme?: string;
  initialLang?: "en" | "hi";
}

interface FormatOption {
  id: ShareCardDimension;
  label: string;
  ratio: string;
  tooltip: string;
  icon: React.ReactNode;
}

const FORMAT_OPTIONS: FormatOption[] = [
  {
    id: "story",
    label: "Story",
    ratio: "9:16",
    tooltip: "Vertical Story · 1080 × 1920",
    icon: <Smartphone className="w-3.5 h-3.5" />,
  },
  {
    id: "square",
    label: "Square",
    ratio: "1:1",
    tooltip: "Square Feed · 1080 × 1080",
    icon: <Square className="w-3.5 h-3.5" />,
  },
  {
    id: "landscape",
    label: "Banner",
    ratio: "16:9",
    tooltip: "Landscape Banner · 1200 × 630",
    icon: <RectangleHorizontal className="w-3.5 h-3.5" />,
  },
];

interface ThemeOption {
  id: ShareCardTemplate;
  name: string;
  gradient: string;
  borderColor: string;
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    id: "vedic_parchment",
    name: "Sacred Ivory",
    gradient: "linear-gradient(135deg, #F7EDDB, #E4D0A8)",
    borderColor: "#B86C0E",
  },
  {
    id: "sunrise_saffron",
    name: "Surya Saffron",
    gradient: "linear-gradient(135deg, #F49D37, #5A1E0C)",
    borderColor: "#F49D37",
  },
  {
    id: "meditation_indigo",
    name: "Amethyst Twilight",
    gradient: "linear-gradient(135deg, #7A5AF8, #170F26)",
    borderColor: "#E8A93E",
  },
  {
    id: "minimal",
    name: "Deep Stillness",
    gradient: "linear-gradient(135deg, #2D2D2D, #080502)",
    borderColor: "#D4AF37",
  },
  {
    id: "traditional_gold",
    name: "Sandstone Gold",
    gradient: "linear-gradient(135deg, #E8921A, #1C1008)",
    borderColor: "#E8921A",
  },
];

const getInitialTemplate = (appTheme?: string): ShareCardTemplate => {
  try {
    const saved = localStorage.getItem("sutrasparsh_share_theme");
    if (saved && THEME_OPTIONS.some((t) => t.id === saved)) {
      return saved as ShareCardTemplate;
    }
  } catch {}

  switch (appTheme) {
    case "golden-hour":
    case "festival":
      return "sunrise_saffron";
    case "amethyst":
      return "meditation_indigo";
    case "light":
    case "parchment-dawn":
    default:
      return "vedic_parchment";
  }
};

const getInitialDimension = (): ShareCardDimension => {
  try {
    const saved = localStorage.getItem("sutrasparsh_share_format");
    if (saved && FORMAT_OPTIONS.some((f) => f.id === saved)) {
      return saved as ShareCardDimension;
    }
  } catch {}
  return "story";
};

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  content,
  appTheme,
  initialLang = "en",
}) => {
  const [selectedFormat, setSelectedFormat] = useState<ShareCardDimension>(getInitialDimension);
  const [selectedTheme, setSelectedTheme] = useState<ShareCardTemplate>(() => getInitialTemplate(appTheme));
  const [cardLang, setCardLang] = useState<"en" | "hi">(initialLang);
  const [suprabhatMode, setSuprabhatMode] = useState<boolean>(false);
  const [seniorLinkMode, setSeniorLinkMode] = useState<boolean>(false);
  const [previewCardUrl, setPreviewCardUrl] = useState<string>("");
  const [isSharing, setIsSharing] = useState<boolean>(false);
  const [isWhatsAppSharing, setIsWhatsAppSharing] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);

  // Sync initial template & language when opened
  useEffect(() => {
    if (isOpen) {
      previousActiveElementRef.current = document.activeElement as HTMLElement | null;
      setSelectedTheme(getInitialTemplate(appTheme));
      setSelectedFormat(getInitialDimension());
      setCardLang(initialLang);
      setErrorMessage(null);
      setToastMessage(null);
    } else {
      if (previousActiveElementRef.current) {
        previousActiveElementRef.current.focus?.();
      }
    }
  }, [isOpen, appTheme, initialLang]);

  // Persist selections in localStorage
  const handleFormatChange = (fmt: ShareCardDimension) => {
    setSelectedFormat(fmt);
    setErrorMessage(null);
    try {
      localStorage.setItem("sutrasparsh_share_format", fmt);
    } catch {}
  };

  const handleThemeChange = (tpl: ShareCardTemplate) => {
    setSelectedTheme(tpl);
    setErrorMessage(null);
    try {
      localStorage.setItem("sutrasparsh_share_theme", tpl);
    } catch {}
  };

  // Live lightweight card render on format/theme/language/suprabhat changes
  useEffect(() => {
    if (content && isOpen) {
      try {
        const panchang = getTodayPanchang();
        const url = sharingService.generateCardDataUrl(
          content,
          selectedTheme,
          selectedFormat,
          cardLang,
          { isSuprabhat: suprabhatMode, panchangLabel: panchang.suprabhatStamp }
        );
        setPreviewCardUrl(url);
      } catch {
        setErrorMessage("Couldn't create the image. Try again.");
      }
    }
  }, [content, selectedTheme, selectedFormat, cardLang, suprabhatMode, isOpen]);

  // Keyboard accessibility: Escape to close, focus trap
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Show temporary toast helper
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Primary Action: 1-Tap WhatsApp Share (native image share on mobile, WhatsApp deep link on desktop)
  const handleWhatsAppShare = async () => {
    if (!content) return;
    setIsWhatsAppSharing(true);
    setErrorMessage(null);
    try {
      const panchang = getTodayPanchang();
      const dataUrl =
        previewCardUrl ||
        sharingService.generateCardDataUrl(content, selectedTheme, selectedFormat, cardLang, {
          isSuprabhat: suprabhatMode,
          panchangLabel: panchang.suprabhatStamp,
        });
      const mode = await sharingService.shareCardToWhatsApp(
        content,
        dataUrl,
        cardLang,
        selectedTheme,
        selectedFormat,
        seniorLinkMode,
        suprabhatMode
      );
      if (mode === "whatsapp_link") {
        showToast(
          suprabhatMode
            ? "Opened WhatsApp with today's Suprabhat Panchang greeting."
            : seniorLinkMode
            ? "Opened WhatsApp with Senior Large-Text Hindi listen link."
            : "Opened WhatsApp with formatted verse & link."
        );
      }
    } catch {
      setErrorMessage("Couldn't open WhatsApp. Try saving the card instead.");
    } finally {
      setIsWhatsAppSharing(false);
    }
  };

  // Share image (native Web Share API with fallback to save + copy link)
  const handleShareImage = async () => {
    if (!content) return;
    setIsSharing(true);
    setErrorMessage(null);

    try {
      const dataUrl =
        previewCardUrl ||
        sharingService.generateCardDataUrl(content, selectedTheme, selectedFormat, cardLang);
      if (!dataUrl) {
        throw new Error("Failed to generate image");
      }

      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const safeTitle = (content.title || "Shloka").replace(/[^a-zA-Z0-9_\u0900-\u097F]/g, "_");
      const fileName = `SutraSparsh_${safeTitle}.png`;
      const file = new File([blob], fileName, { type: "image/png" });
      const canonicalUrl = sharingService.generateCanonicalUrl(content, "native", {
        lang: seniorLinkMode ? "hi" : cardLang,
        seniorMode: seniorLinkMode,
      });
      const shareText = `${content.title}${content.source ? ` — ${content.source}` : ""}`;

      if (
        typeof navigator !== "undefined" &&
        navigator.canShare &&
        navigator.canShare({ files: [file] }) &&
        navigator.share
      ) {
        await navigator.share({
          files: [file],
          title: content.title,
          text: shareText,
          url: canonicalUrl,
        });
        sharingService.trackShareEvent(content, "native", selectedTheme, selectedFormat);
      } else {
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        await navigator.clipboard.writeText(canonicalUrl);
        showToast("Image saved. Link copied.");
        sharingService.trackShareEvent(content, "card_download", selectedTheme, selectedFormat);
      }
    } catch (err: unknown) {
      if ((err as Error)?.name !== "AbortError") {
        setErrorMessage("Couldn't create the image. Try again.");
      }
    } finally {
      setIsSharing(false);
    }
  };

  // Secondary Action: Save image (download PNG at target dimension)
  const handleSave = () => {
    if (!content) return;
    setIsSaving(true);
    setErrorMessage(null);

    try {
      const dataUrl =
        previewCardUrl ||
        sharingService.generateCardDataUrl(content, selectedTheme, selectedFormat, cardLang);
      if (!dataUrl) throw new Error("Image missing");

      const safeTitle = (content.title || "Shloka").replace(/[^a-zA-Z0-9_\u0900-\u097F]/g, "_");
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `SutraSparsh_${safeTitle}_${selectedFormat}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      showToast("Card image downloaded.");
      sharingService.trackShareEvent(content, "card_download", selectedTheme, selectedFormat);
    } catch {
      setErrorMessage("Couldn't create the image. Try again.");
    } finally {
      setIsSaving(false);
    }
  };

  // Secondary Action: Copy canonical shloka deep link
  const handleCopyLink = async () => {
    if (!content) return;
    try {
      const link = sharingService.generateCanonicalUrl(content, "copy_link", {
        lang: seniorLinkMode ? "hi" : cardLang,
        seniorMode: seniorLinkMode,
      });
      await navigator.clipboard.writeText(link);
      setCopiedLink(true);
      sharingService.trackShareEvent(content, "copy_link");
      if (seniorLinkMode) {
        showToast("Senior Large-Text Hindi link copied.");
      }
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  if (!isOpen || !content) return null;

  const currentThemeObj = THEME_OPTIONS.find((t) => t.id === selectedTheme) || THEME_OPTIONS[0];
  const shlokaReference = content.source
    ? `${content.title} · ${content.source}`
    : content.subtitle
    ? `${content.title} · ${content.subtitle}`
    : content.title;

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm transition-opacity animate-fadeIn"
        role="presentation"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-dialog-title"
          aria-describedby="share-dialog-ref"
          className="relative w-full sm:max-w-[560px] max-h-[92vh] sm:max-h-none rounded-t-3xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden bg-[#FAF7F0] dark:bg-[#181411] border border-[#E8DCC2] dark:border-stone-800 text-stone-900 dark:text-stone-100 transition-all"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E8DCC2]/80 dark:border-stone-800 bg-[#F5EEDB]/60 dark:bg-stone-900/60">
            <div className="min-w-0 pr-3">
              <h2
                id="share-dialog-title"
                className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 tracking-tight"
              >
                Share this shloka
              </h2>
              <p
                id="share-dialog-ref"
                className="text-xs text-stone-600 dark:text-stone-400 truncate mt-0.5"
                title={shlokaReference}
              >
                {shlokaReference}
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close dialog"
              className="w-11 h-11 rounded-full flex items-center justify-center text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body: Two columns on desktop (preview left, controls right), stacked on mobile */}
          <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center overflow-y-auto">
            {/* Left Column: Live Card Preview in neutral surface container */}
            <div className="flex flex-col items-center justify-center">
              <div
                className="w-full h-[220px] sm:h-[270px] rounded-xl bg-stone-100 dark:bg-stone-900/80 border border-[#E8DCC2]/70 dark:border-stone-800 p-2.5 flex items-center justify-center relative overflow-hidden"
              >
                {previewCardUrl ? (
                  <img
                    src={previewCardUrl}
                    alt={`Preview card for ${content.title}`}
                    className="max-h-[200px] sm:max-h-[250px] max-w-full object-contain rounded-md shadow-xs border border-black/5 transition-transform"
                  />
                ) : (
                  <div className="flex items-center space-x-1.5 text-xs text-stone-400 animate-pulse">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Rendering preview...</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Language, Format, Theme, and Action Controls */}
            <div className="flex flex-col space-y-3 justify-center">
              {/* Optional Card Meaning Language Toggle (EN / हिन्दी) */}
              {content.hindiMeaning && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
                    Card Meaning
                  </span>
                  <div className="inline-flex p-0.5 rounded-full bg-stone-200/70 dark:bg-stone-900 border border-stone-300/70 dark:border-stone-800">
                    <button
                      type="button"
                      onClick={() => setCardLang("en")}
                      className={`min-h-[34px] px-3 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                        cardLang === "en"
                          ? "bg-[#2a8a8c] text-white shadow-2xs"
                          : "text-stone-600 dark:text-stone-400 hover:text-stone-900"
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => setCardLang("hi")}
                      className={`min-h-[34px] px-3 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                        cardLang === "hi"
                          ? "bg-[#2a8a8c] text-white shadow-2xs"
                          : "text-stone-600 dark:text-stone-400 hover:text-stone-900"
                      }`}
                    >
                      हिन्दी
                    </button>
                  </div>
                </div>
              )}

              {/* 1. Format Control: 3-option segmented radio group */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
                  Format
                </span>
                <div
                  role="radiogroup"
                  aria-label="Card format"
                  className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-stone-200/60 dark:bg-stone-900/80 border border-stone-300/60 dark:border-stone-800"
                >
                  {FORMAT_OPTIONS.map((fmt) => {
                    const isSelected = selectedFormat === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        title={fmt.tooltip}
                        onClick={() => handleFormatChange(fmt.id)}
                        className={`min-h-[38px] py-1.5 px-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center space-x-1 cursor-pointer ${
                          isSelected
                            ? "bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 font-bold shadow-xs border border-stone-200/80 dark:border-stone-700"
                            : "text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200"
                        }`}
                      >
                        {fmt.icon}
                        <span>{fmt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Theme Control: Row of circular swatches with name label */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-stone-600 dark:text-stone-400">
                    Theme: <span className="text-stone-900 dark:text-stone-100 font-bold">{currentThemeObj.name}</span>
                  </span>
                </div>
                <div
                  role="radiogroup"
                  aria-label="Card theme"
                  className="flex items-center space-x-2.5 pt-0.5"
                >
                  {THEME_OPTIONS.map((theme) => {
                    const isSelected = selectedTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={theme.name}
                        title={theme.name}
                        onClick={() => handleThemeChange(theme.id)}
                        style={{ background: theme.gradient }}
                        className={`w-8 h-8 rounded-full transition-all cursor-pointer relative shrink-0 ${
                          isSelected
                            ? "ring-2 ring-amber-600 ring-offset-2 ring-offset-[#FAF7F0] dark:ring-offset-[#181411] scale-110 shadow-xs"
                            : "border border-stone-300 dark:border-stone-700 hover:scale-105 opacity-90 hover:opacity-100"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Suprabhat Morning Family Forward Toggle (Today's Panchang Stamp) */}
              <button
                type="button"
                id="btn-toggle-suprabhat-card"
                role="switch"
                aria-checked={suprabhatMode}
                onClick={() => {
                  setSuprabhatMode((prev) => {
                    const next = !prev;
                    if (next) {
                      setSelectedTheme("sunrise_saffron");
                      if (content.hindiMeaning) setCardLang("hi");
                    }
                    return next;
                  });
                }}
                className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                  suprabhatMode
                    ? "bg-[#fff2e2] dark:bg-orange-950/40 border-[#d9472b] text-stone-900 dark:text-orange-100"
                    : "bg-white/80 dark:bg-stone-900/60 border-stone-300/80 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:border-amber-500/50"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold leading-tight">
                    Suprabhat Card (सुप्रभात · Tithi Stamp)
                  </div>
                  <div className="text-[11px] opacity-75 truncate">
                    Stamps {getTodayPanchang().suprabhatStamp} for family groups
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`pc-switch ${suprabhatMode ? "pc-switch-on" : ""}`}
                />
              </button>

              {/* Senior-Friendly Share Link Toggle (?large=1&lang=hi&listen=1) */}
              <button
                type="button"
                id="btn-toggle-senior-link"
                role="switch"
                aria-checked={seniorLinkMode}
                onClick={() => {
                  setSeniorLinkMode((prev) => {
                    const next = !prev;
                    if (next && content.hindiMeaning) {
                      setCardLang("hi");
                    }
                    return next;
                  });
                }}
                className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                  seniorLinkMode
                    ? "bg-[#fff4dc] dark:bg-amber-950/40 border-[#c47a14] text-stone-900 dark:text-amber-100"
                    : "bg-white/80 dark:bg-stone-900/60 border-stone-300/80 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:border-amber-500/50"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold leading-tight">
                    Send for Parents / Elders (A+ &amp; हिन्दी)
                  </div>
                  <div className="text-[11px] opacity-75 truncate">
                    Opens in large font, Hindi &amp; 1-tap audio listen mode
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`pc-switch ${seniorLinkMode ? "pc-switch-on" : ""}`}
                />
              </button>

              {/* Error feedback if card generation fails */}
              {errorMessage && (
                <div className="text-[11px] text-red-600 dark:text-red-400 font-medium">
                  {errorMessage}
                </div>
              )}

              {/* 3. Action Buttons Stack (44px accessible targets) */}
              <div className="space-y-2 pt-1">
                {/* Primary Button: 1-Tap WhatsApp Share */}
                <button
                  type="button"
                  id="btn-share-whatsapp"
                  onClick={handleWhatsAppShare}
                  disabled={isWhatsAppSharing}
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm bg-[#3d9150] hover:bg-[#347f45] active:translate-y-0.5 text-white transition-all shadow-[0_3px_0_#25693a] flex items-center justify-center space-x-2 disabled:opacity-60 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{isWhatsAppSharing ? "Opening WhatsApp..." : "Share on WhatsApp"}</span>
                </button>

                {/* Secondary Buttons Row: Share Image, Save & Copy link */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={handleShareImage}
                    disabled={isSharing}
                    className="min-h-[42px] py-2 px-2 rounded-xl font-semibold text-xs border border-amber-500/40 bg-amber-600/10 hover:bg-amber-600/20 text-amber-800 dark:text-amber-300 transition-colors flex items-center justify-center space-x-1 disabled:opacity-60 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{isSharing ? "..." : "Share"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={isSaving}
                    className="min-h-[42px] py-2 px-2 rounded-xl font-medium text-xs border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-850 text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors flex items-center justify-center space-x-1 disabled:opacity-60 cursor-pointer shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5 text-stone-500" />
                    <span>{isSaving ? "..." : "Save"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="min-h-[42px] py-2 px-2 rounded-xl font-medium text-xs border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-850 text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors flex items-center justify-center space-x-1 cursor-pointer shadow-2xs"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700 dark:text-emerald-400 font-bold">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-stone-500" />
                        <span>Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Toast Feedback */}
              {toastMessage && (
                <div className="text-center text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 py-0.5 animate-fadeIn">
                  {toastMessage}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
