/**
 * Phase 25 — Shloka Sharing & Social Distribution Service
 * Implements M37–M52: Share URLs, channels, cards, Web Share API, attribution & telemetry.
 */

import type {
  ShareableContent,
  ShareChannel,
  ShareCardTemplate,
  ShareCardDimension,
  ShareCardDimensionConfig,
  ShareEvent,
  ShareAnalyticsSummary,
} from "../types/sharing";

import { getTodayPanchang } from "./panchang.service";

const SHARE_EVENTS_KEY = "sutrasparsh_share_events_v1";

export const CARD_DIMENSIONS: Record<ShareCardDimension, ShareCardDimensionConfig> = {
  square: {
    id: "square",
    label: "Square",
    subLabel: "Instagram / Feed (1:1)",
    width: 1080,
    height: 1080,
    aspectRatio: "1 / 1",
  },
  story: {
    id: "story",
    label: "Story",
    subLabel: "WhatsApp & Insta Story (9:16)",
    width: 1080,
    height: 1920,
    aspectRatio: "9 / 16",
  },
  landscape: {
    id: "landscape",
    label: "Banner",
    subLabel: "X / FB / WhatsApp Web (16:9)",
    width: 1200,
    height: 630,
    aspectRatio: "1.91 / 1",
  },
};

export const TEMPLATE_STYLES: Record<
  ShareCardTemplate,
  {
    name: string;
    bgGradient: [string, string, string];
    borderColor: string;
    textColor: string;
    sanskritColor: string;
    meaningColor: string;
    goldAccent: string;
    themeBadge: string;
  }
> = {
  traditional_gold: {
    name: "Sandstone Gold",
    bgGradient: ["#1C1008", "#281608", "#120A04"],
    borderColor: "#E8921A",
    textColor: "#F7EDDB",
    sanskritColor: "#F4B84A",
    meaningColor: "#C4A882",
    goldAccent: "#E8921A",
    themeBadge: "✨ Traditional",
  },
  meditation_indigo: {
    name: "Amethyst Twilight",
    bgGradient: ["#170F26", "#241540", "#0F0A1A"],
    borderColor: "#E8A93E",
    textColor: "#F8F2E8",
    sanskritColor: "#F4CB7A",
    meaningColor: "#C5B5D4",
    goldAccent: "#E8A93E",
    themeBadge: "🧘 Meditation",
  },
  sunrise_saffron: {
    name: "Surya Saffron",
    bgGradient: ["#3A1208", "#5A1E0C", "#200A04"],
    borderColor: "#F49D37",
    textColor: "#FFF2E2",
    sanskritColor: "#FFC27A",
    meaningColor: "#DDB892",
    goldAccent: "#F49D37",
    themeBadge: "🌅 Sunrise",
  },
  vedic_parchment: {
    name: "Sacred Ivory",
    bgGradient: ["#F7EDDB", "#EEDDBB", "#E4D0A8"],
    borderColor: "#B86C0E",
    textColor: "#2B1A08",
    sanskritColor: "#7A2E12",
    meaningColor: "#5A4428",
    goldAccent: "#B86C0E",
    themeBadge: "📜 Parchment",
  },
  minimal: {
    name: "Deep Stillness",
    bgGradient: ["#0C0804", "#150D08", "#080502"],
    borderColor: "#665038",
    textColor: "#EDE2CA",
    sanskritColor: "#F7EDDB",
    meaningColor: "#9E8A72",
    goldAccent: "#C4A882",
    themeBadge: "🌑 Minimal",
  },
};

export class SharingService {
  private static instance: SharingService;

  public static getInstance(): SharingService {
    if (!SharingService.instance) {
      SharingService.instance = new SharingService();
    }
    return SharingService.instance;
  }

  /**
   * Generates a stable canonical URL for a shloka or collection with attribution tags
   */
  public generateCanonicalUrl(
    content: ShareableContent,
    channel?: ShareChannel,
    options?: { lang?: "en" | "hi"; seniorMode?: boolean; listen?: boolean }
  ): string {
    const origin =
      typeof window !== "undefined" && !window.location.hostname.includes("localhost")
        ? window.location.origin
        : "https://sutrasparsh.in";
    const refCode = "sh_" + Math.random().toString(36).substring(2, 7);
    const cleanId = encodeURIComponent(content.id || "gita-2-47");
    const params = new URLSearchParams({
      ref: "share",
      src: "sutrasparsh",
      k: refCode,
    });
    if (channel) params.set("channel", channel);
    if (options?.lang) params.set("lang", options.lang);
    if (options?.seniorMode) {
      params.set("large", "1");
      params.set("listen", "1");
    } else if (options?.listen) {
      params.set("listen", "1");
    }
    return `${origin}/verse/${cleanId}?${params.toString()}`;
  }

  /**
   * Generates formatted text for messaging apps (WhatsApp, Telegram, etc.)
   */
  public formatShareMessage(
    content: ShareableContent,
    channel: ShareChannel,
    userPersonalNote?: string,
    lang: "en" | "hi" = "en",
    seniorMode = false,
    suprabhatMode = false
  ): { text: string; url: string } {
    const effectiveLang = seniorMode ? "hi" : lang;
    const url = this.generateCanonicalUrl(content, channel, {
      lang: effectiveLang,
      seniorMode,
    });
    const parts: string[] = [];

    if (suprabhatMode) {
      const panchang = getTodayPanchang();
      parts.push(`🌞 सुप्रभात · Good Morning (${panchang.suprabhatStamp})\n`);
    }

    if (userPersonalNote && userPersonalNote.trim()) {
      parts.push(`"${userPersonalNote.trim()}"\n`);
    }

    // Sacred Sanskrit snippet
    if (content.sanskritText) {
      const formattedSnippet = content.sanskritText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 4)
        .join("\n");
      parts.push(`✨ ${formattedSnippet}`);
    }

    // Bilingual translation (respects EN / हिन्दी toggle)
    const activeMeaning =
      effectiveLang === "hi" && content.hindiMeaning ? content.hindiMeaning : content.meaning;
    if (activeMeaning) {
      parts.push(`\n"${activeMeaning}"`);
    }

    // Attribution
    parts.push(`\n— ${content.title} (${content.source})`);
    parts.push(
      seniorMode
        ? `\nListen in large Hindi print on SutraSparsh:\n${url}`
        : `\nRead & listen on SutraSparsh:\n${url}`
    );

    return {
      text: parts.join("\n"),
      url,
    };
  }

  /**
   * Triggers native Web Share API if supported, or returns false for fallback
   */
  public async triggerNativeShare(
    content: ShareableContent,
    userNote?: string
  ): Promise<boolean> {
    const { text, url } = this.formatShareMessage(content, "native", userNote);
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${content.title} — SutraSparsh`,
          text,
          url,
        });
        this.trackShareEvent(content, "native");
        return true;
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.warn("Native share error", err);
        }
        return false;
      }
    }
    return false;
  }

  /**
   * Get direct share links for third-party platforms
   */
  public getShareLink(
    content: ShareableContent,
    channel: ShareChannel,
    userNote?: string,
    lang: "en" | "hi" = "en",
    seniorMode = false,
    suprabhatMode = false
  ): string {
    const { text, url } = this.formatShareMessage(
      content,
      channel,
      userNote,
      lang,
      seniorMode,
      suprabhatMode
    );
    const encodedText = encodeURIComponent(text);
    const encodedUrl = encodeURIComponent(url);

    switch (channel) {
      case "whatsapp":
        return `https://api.whatsapp.com/send?text=${encodedText}`;
      case "telegram":
        return `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(
          `✨ ${(content.sanskritText || "").split("\n")[0] || ""}\n"${content.meaning || ""}" — ${content.title || ""}`
        )}`;
      case "x": {
        const xText = encodeURIComponent(
          `✨ ${(content.sanskritText || "").split("\n")[0] || ""}\n\n"${content.meaning?.slice(0, 140) || ""}"\n\n— ${content.title || ""}\n`
        );
        return `https://twitter.com/intent/tweet?text=${xText}&url=${encodedUrl}&hashtags=SutraSparsh,Gita,SanatanaDharma`;
      }
      case "facebook":
        return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
      case "email": {
        const subject = encodeURIComponent(`Timeless Wisdom: ${content.title} — SutraSparsh`);
        const body = encodeURIComponent(
          `Namaste,\n\nI thought you would find this sacred wisdom meaningful:\n\n${text}\n\nWarm regards`
        );
        return `mailto:?subject=${subject}&body=${body}`;
      }
      default:
        return url;
    }
  }

  /**
   * Copy link to clipboard with analytics
   */
  public async copyToClipboard(
    content: ShareableContent,
    userNote?: string,
    lang: "en" | "hi" = "en",
    seniorMode = false
  ): Promise<string> {
    const { url } = this.formatShareMessage(content, "copy_link", userNote, lang, seniorMode);
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(url);
    }
    this.trackShareEvent(content, "copy_link");
    return url;
  }

  /**
   * Share generated card image to WhatsApp (native file share on mobile, wa.me deep link fallback on desktop)
   */
  public async shareCardToWhatsApp(
    content: ShareableContent,
    dataUrl: string,
    lang: "en" | "hi" = "en",
    template?: ShareCardTemplate,
    dimension?: ShareCardDimension,
    seniorMode = false,
    suprabhatMode = false
  ): Promise<"native_file" | "whatsapp_link"> {
    const { text } = this.formatShareMessage(
      content,
      "whatsapp",
      undefined,
      lang,
      seniorMode,
      suprabhatMode
    );
    try {
      if (dataUrl && typeof navigator !== "undefined" && navigator.canShare && navigator.share) {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const safeTitle = (content.title || "Shloka").replace(/[^a-zA-Z0-9_\u0900-\u097F]/g, "_");
        const prefix = suprabhatMode ? "Suprabhat_" : "SutraSparsh_";
        const file = new File([blob], `${prefix}${safeTitle}.png`, { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: suprabhatMode
              ? `सुप्रभात · ${content.title} — SutraSparsh`
              : `${content.title} — SutraSparsh`,
            text,
            files: [file],
          });
          this.trackShareEvent(content, "whatsapp", template, dimension);
          return "native_file";
        }
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        return "native_file";
      }
    }

    const waHref = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    const link = document.createElement("a");
    link.href = waHref;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    this.trackShareEvent(content, "whatsapp", template, dimension);
    return "whatsapp_link";
  }

  /**
   * Renders a beautiful visual card onto an HTML5 canvas and returns a Data URL.
   * Supports Suprabhat (Morning Family Forward) Panchang Tithi stamp overlay.
   */
  public generateCardDataUrl(
    content: ShareableContent,
    template: ShareCardTemplate = "traditional_gold",
    dimension: ShareCardDimension = "story",
    lang: "en" | "hi" = "en",
    cardOptions?: { isSuprabhat?: boolean; panchangLabel?: string }
  ): string {
    if (typeof document === "undefined") return "";

    const isSuprabhat = Boolean(cardOptions?.isSuprabhat);
    const panchang = isSuprabhat ? getTodayPanchang() : null;
    const suprabhatStamp = cardOptions?.panchangLabel || panchang?.suprabhatStamp || "";

    const dim = CARD_DIMENSIONS[dimension] || CARD_DIMENSIONS.story;
    const style = TEMPLATE_STYLES[template] || TEMPLATE_STYLES.traditional_gold;
    const canvas = document.createElement("canvas");
    canvas.width = dim.width;
    canvas.height = dim.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    // 1. Background Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, dim.width, dim.height);
    bgGrad.addColorStop(0, style.bgGradient[0]);
    bgGrad.addColorStop(0.5, style.bgGradient[1]);
    bgGrad.addColorStop(1, style.bgGradient[2]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, dim.width, dim.height);

    // 2. Subtle Radial Aura
    const aura = ctx.createRadialGradient(
      dim.width / 2,
      dim.height * 0.38,
      10,
      dim.width / 2,
      dim.height * 0.38,
      dim.width * 0.65
    );
    aura.addColorStop(0, style.borderColor + "25");
    aura.addColorStop(1, "transparent");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, dim.width, dim.height);

    // Responsive scaling based on width and height
    const baseW = dim.width;
    const baseH = dim.height;
    const inset = Math.max(24, Math.round(baseW * 0.04));
    const borderWidth = Math.max(1.5, Math.round(baseW * 0.0025));

    // 3. Ornate Double Border & Corner Accents
    ctx.strokeStyle = style.borderColor + "50";
    ctx.lineWidth = borderWidth;
    ctx.strokeRect(inset, inset, baseW - inset * 2, baseH - inset * 2);

    const innerGap = Math.max(8, Math.round(baseW * 0.012));
    ctx.strokeStyle = style.borderColor + "30";
    ctx.lineWidth = Math.max(1, Math.round(borderWidth * 0.7));
    ctx.strokeRect(
      inset + innerGap,
      inset + innerGap,
      baseW - (inset + innerGap) * 2,
      baseH - (inset + innerGap) * 2
    );

    // Corner Accents / Dots
    ctx.fillStyle = style.goldAccent;
    const dotRad = Math.max(3, Math.round(baseW * 0.005));
    const dotOffset = Math.round(innerGap * 0.5);
    [
      [inset + dotOffset, inset + dotOffset],
      [baseW - inset - dotOffset, inset + dotOffset],
      [inset + dotOffset, baseH - inset - dotOffset],
      [baseW - inset - dotOffset, baseH - inset - dotOffset],
    ].forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, dotRad, 0, Math.PI * 2);
      ctx.fill();
    });

    // 4. Header: Logo & Om (or Suprabhat Panchang Stamp)
    ctx.textAlign = "center";
    ctx.fillStyle = style.goldAccent;
    const omFontSize = Math.round(baseW * 0.06);
    ctx.font = `bold ${omFontSize}px 'Tiro Devanagari Sanskrit', serif`;
    const omY = inset + Math.round(baseH * 0.048);
    ctx.fillText(isSuprabhat ? "🌞 ॐ" : "ॐ", baseW / 2, omY);

    const brandFontSize = Math.round(baseW * 0.038);
    ctx.font = `bold ${brandFontSize}px 'Fraunces', 'Cinzel', serif`;
    ctx.fillStyle = style.textColor;
    const brandY = omY + Math.round(baseH * 0.032);
    ctx.fillText(isSuprabhat ? "सुप्रभात · Good Morning" : "SutraSparsh", baseW / 2, brandY);

    const subTitleFontSize = Math.round(baseW * 0.02);
    ctx.font = `bold ${subTitleFontSize}px 'Noto Serif Devanagari', 'Manrope', sans-serif`;
    ctx.fillStyle = isSuprabhat ? style.goldAccent : style.meaningColor;
    const subTitleY = brandY + Math.round(baseH * 0.022);
    ctx.fillText(
      isSuprabhat ? `${suprabhatStamp} · ${panchang?.dateFormatted || ""}` : "TIMELESS WISDOM • सूत्रस्पर्श",
      baseW / 2,
      subTitleY
    );

    // Sacred Lotus Rule Line
    const ruleY = subTitleY + Math.round(baseH * 0.02);
    const ruleHalfWidth = Math.round(baseW * 0.22);
    const ruleGap = Math.round(baseW * 0.025);
    ctx.strokeStyle = style.borderColor + "40";
    ctx.lineWidth = Math.max(1, Math.round(borderWidth * 0.6));
    ctx.beginPath();
    ctx.moveTo(baseW / 2 - ruleHalfWidth, ruleY);
    ctx.lineTo(baseW / 2 - ruleGap, ruleY);
    ctx.moveTo(baseW / 2 + ruleGap, ruleY);
    ctx.lineTo(baseW / 2 + ruleHalfWidth, ruleY);
    ctx.stroke();

    ctx.fillStyle = style.goldAccent;
    ctx.beginPath();
    ctx.arc(baseW / 2, ruleY, Math.max(3, Math.round(baseW * 0.005)), 0, Math.PI * 2);
    ctx.fill();

    // 5. Sanskrit Shloka Block
    const verseLines = (content.sanskritText || "").split("\n").filter(Boolean).slice(0, 6);
    ctx.fillStyle = style.sanskritColor;

    const isStory = dimension === "story";
    const isLandscape = dimension === "landscape";
    const minDim = Math.min(baseW, baseH);

    const rawSanskritSize = Math.round(
      minDim *
        (verseLines.length > 3
          ? isStory
            ? 0.048
            : isLandscape
            ? 0.052
            : 0.044
          : isStory
          ? 0.056
          : isLandscape
          ? 0.06
          : 0.05)
    );
    const sanskritFontSize = Math.min(Math.max(rawSanskritSize, isLandscape ? 20 : 24), 64);
    ctx.font = `bold ${sanskritFontSize}px 'Tiro Devanagari Sanskrit', serif`;

    const sanskritLineHeight = Math.round(sanskritFontSize * (isLandscape ? 1.45 : 1.6));

    let textY = isStory
      ? Math.max(ruleY + Math.round(baseH * 0.06) + sanskritFontSize, baseH * 0.26)
      : isLandscape
      ? Math.max(ruleY + Math.round(baseH * 0.035) + sanskritFontSize, baseH * 0.22)
      : Math.max(ruleY + Math.round(baseH * 0.04) + sanskritFontSize, baseH * 0.27);

    verseLines.forEach((line) => {
      ctx.fillText(line.trim(), baseW / 2, textY);
      textY += sanskritLineHeight;
    });

    // 6. Decorative separator between Sanskrit and Meaning
    const sepY = textY + Math.round(baseH * (isStory ? 0.024 : isLandscape ? 0.012 : 0.016));
    ctx.strokeStyle = style.borderColor + "40";
    ctx.lineWidth = Math.max(1, Math.round(borderWidth * 0.7));
    ctx.beginPath();
    ctx.moveTo(baseW / 2 - Math.round(baseW * 0.16), sepY);
    ctx.lineTo(baseW / 2 + Math.round(baseW * 0.16), sepY);
    ctx.stroke();

    // 7. Bilingual Meaning (EN / हिन्दी) with Word Wrapping
    textY = sepY + Math.round(baseH * (isStory ? 0.045 : isLandscape ? 0.028 : 0.035));
    const displayMeaning =
      lang === "hi" && content.hindiMeaning ? content.hindiMeaning : content.meaning;
    if (displayMeaning) {
      ctx.fillStyle = style.meaningColor;
      const rawMeaningSize = Math.round(minDim * (isStory ? 0.034 : isLandscape ? 0.036 : 0.03));
      const meaningFontSize = Math.min(Math.max(rawMeaningSize, isLandscape ? 16 : 20), 40);
      ctx.font =
        lang === "hi"
          ? `${meaningFontSize}px 'Hind', 'Noto Serif Devanagari', sans-serif`
          : `italic ${meaningFontSize}px 'Manrope', sans-serif`;

      const meaningLineHeight = Math.round(meaningFontSize * (isLandscape ? 1.45 : 1.6));
      const words = `"${displayMeaning}"`.split(" ");
      let currentLine = "";
      const maxLineWidth = baseW - inset * 2 - Math.round(baseW * 0.12);

      for (let i = 0; i < words.length; i++) {
        const testLine = currentLine + words[i] + " ";
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxLineWidth && i > 0) {
          ctx.fillText(currentLine.trim(), baseW / 2, textY);
          currentLine = words[i] + " ";
          textY += meaningLineHeight;
        } else {
          currentLine = testLine;
        }
      }
      ctx.fillText(currentLine.trim(), baseW / 2, textY);
    }

    // 8. Footer: Scripture Reference & compact URL
    const footerY = baseH - inset - Math.round(baseH * 0.045);
    ctx.fillStyle = style.goldAccent;
    const titleFontSize = Math.min(Math.max(Math.round(baseW * 0.026), 16), 28);
    ctx.font = `bold ${titleFontSize}px 'Manrope', sans-serif`;
    ctx.fillText(`${content.title} · ${content.source}`, baseW / 2, footerY);

    ctx.fillStyle = style.textColor + "90";
    const urlFontSize = Math.min(Math.max(Math.round(baseW * 0.019), 13), 22);
    ctx.font = `${urlFontSize}px 'Manrope', sans-serif`;
    ctx.fillText(
      `sutrasparsh.in/verse/${content.id || "bg_2_47"}`,
      baseW / 2,
      footerY + Math.round(titleFontSize * 1.5)
    );

    return canvas.toDataURL("image/png");
  }

  /**
   * Tracks a share event for analytics
   */
  public trackShareEvent(
    content: ShareableContent,
    channel: ShareChannel,
    template?: ShareCardTemplate,
    dimension?: ShareCardDimension
  ): void {
    try {
      const raw = localStorage.getItem(SHARE_EVENTS_KEY);
      const events: ShareEvent[] = raw ? JSON.parse(raw) : [];
      const newEvent: ShareEvent = {
        id: "ev_" + Math.random().toString(36).substring(2, 9),
        contentId: content.id || "bg_2_47",
        contentTitle: content.title,
        channel,
        timestamp: new Date().toISOString(),
        refCode: "sh_" + Math.random().toString(36).substring(2, 7),
        cardTemplate: template,
        cardDimension: dimension,
      };
      events.push(newEvent);
      if (events.length > 500) events.shift();
      localStorage.setItem(SHARE_EVENTS_KEY, JSON.stringify(events));
    } catch {
      // ignore
    }
  }

  /**
   * Aggregates share analytics strictly from real persisted local share events.
   */
  public getAnalyticsSummary(): ShareAnalyticsSummary {
    const emptyBreakdown: Record<ShareChannel, number> = {
      whatsapp: 0,
      telegram: 0,
      x: 0,
      facebook: 0,
      email: 0,
      native: 0,
      copy_link: 0,
      card_download: 0,
    };

    try {
      const raw = localStorage.getItem(SHARE_EVENTS_KEY);
      const events: ShareEvent[] = raw ? JSON.parse(raw) : [];

      const channelBreakdown: Record<ShareChannel, number> = { ...emptyBreakdown };
      const verseMap = new Map<string, { contentId: string; title: string; source: string; shareCount: number; clickCount: number }>();
      const dayMap = new Map<string, { date: string; shares: number; clicks: number }>();

      events.forEach((ev) => {
        channelBreakdown[ev.channel] = (channelBreakdown[ev.channel] || 0) + 1;

        const existingVerse = verseMap.get(ev.contentId);
        if (existingVerse) {
          existingVerse.shareCount += 1;
        } else {
          verseMap.set(ev.contentId, {
            contentId: ev.contentId,
            title: ev.contentTitle || ev.contentId,
            source: "SutraSparsh",
            shareCount: 1,
            clickCount: 0,
          });
        }

        const dayKey = (ev.timestamp || "").slice(0, 10) || "Today";
        const existingDay = dayMap.get(dayKey);
        if (existingDay) {
          existingDay.shares += 1;
        } else {
          dayMap.set(dayKey, { date: dayKey, shares: 1, clicks: 0 });
        }
      });

      const totalShares = events.length;
      const topSharedVerses = Array.from(verseMap.values())
        .sort((a, b) => b.shareCount - a.shareCount)
        .slice(0, 5);
      const sharesByDay = Array.from(dayMap.values()).slice(-7);

      return {
        totalShares,
        totalRecipientClicks: 0,
        viralCoefficient: 0,
        topSharedVerses,
        channelBreakdown,
        sharesByDay,
      };
    } catch {
      return {
        totalShares: 0,
        totalRecipientClicks: 0,
        viralCoefficient: 0,
        topSharedVerses: [],
        channelBreakdown: emptyBreakdown,
        sharesByDay: [],
      };
    }
  }
}

export const sharingService = SharingService.getInstance();
