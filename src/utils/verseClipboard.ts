/**
 * Shared utility for formatting and copying sacred verse text to the clipboard
 * with a resilient fallback for sandboxed iframes and older browsers.
 */

export interface VerseClipboardInput {
  id?: string;
  title?: string;
  sanskrit?: string;
  transliteration?: string;
  meaning?: string;
  source?: string;
  chapterName?: string;
  url?: string;
}

/**
 * Formats a shloka cleanly for clipboard sharing (WhatsApp, Notes, Email, Messages).
 */
export function formatVerseForClipboard(verse: VerseClipboardInput): string {
  const sections: string[] = [];

  const titleLine = (verse.title || "").trim();
  const refParts = [verse.source, verse.chapterName]
    .map((part) => (part || "").trim())
    .filter((part, idx, arr) => part.length > 0 && part !== titleLine && arr.indexOf(part) === idx);

  if (titleLine && refParts.length > 0) {
    sections.push(`${titleLine} · ${refParts.join(" · ")}`);
  } else if (titleLine) {
    sections.push(titleLine);
  } else if (refParts.length > 0) {
    sections.push(refParts.join(" · "));
  }

  const sanskrit = (verse.sanskrit || "").trim();
  if (sanskrit) {
    sections.push(sanskrit);
  }

  const transliteration = (verse.transliteration || "").trim();
  if (transliteration) {
    sections.push(transliteration);
  }

  const meaning = (verse.meaning || "").trim();
  if (meaning) {
    sections.push(`Meaning: ${meaning}`);
  }

  const shareUrl =
    verse.url ||
    (typeof window !== "undefined" && verse.id
      ? `${window.location.origin}/verse/${encodeURIComponent(verse.id)}`
      : "");

  if (shareUrl) {
    sections.push(`Read on SutraSparsh: ${shareUrl}`);
  } else {
    sections.push("— SutraSparsh");
  }

  return sections.join("\n\n");
}

/**
 * Copies the formatted verse text to the clipboard.
 * Falls back to a hidden textarea + `document.execCommand("copy")` if `navigator.clipboard`
 * is unavailable or denied (common inside preview iframes).
 */
export async function copyVerseToClipboard(
  verse: VerseClipboardInput
): Promise<{ ok: boolean; text: string }> {
  const text = formatVerseForClipboard(verse);

  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true, text };
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (typeof document !== "undefined") {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.top = "-9999px";
      textarea.style.left = "-9999px";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(textarea);
      return { ok: copied, text };
    } catch {
      return { ok: false, text };
    }
  }

  return { ok: false, text };
}
