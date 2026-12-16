/**
 * Resilient Text-to-Speech Safety Wrapper for Sanskrit, Hindi, and English Pronunciation
 * Handles:
 * - Sanskrit ('sa') & Hindi ('hi') Indic voice preference ('sa-IN', 'hi-IN', 'hi')
 * - Automatic Devanagari-to-phonetic transliteration when the OS/browser lacks an Indic voice pack
 * - Safe lifecycle management & watchdog cleanup without hanging UI buttons
 */

export interface SpeakOptions {
  lang?: "en" | "hi" | "sa";
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (error?: unknown) => void;
}

const DEVA_VOWELS: Record<string, string> = {
  "अ": "a",
  "आ": "aa",
  "इ": "i",
  "ई": "ee",
  "उ": "u",
  "ऊ": "oo",
  "ऋ": "ri",
  "ॠ": "ree",
  "ऌ": "lri",
  "ए": "e",
  "ऐ": "ai",
  "ओ": "o",
  "औ": "au",
  "ऑ": "o",
  "ऍ": "e",
};

const DEVA_MATRAS: Record<string, string> = {
  "ा": "aa",
  "ि": "i",
  "ी": "ee",
  "ु": "u",
  "ू": "oo",
  "ृ": "ri",
  "ॄ": "ree",
  "े": "e",
  "ै": "ai",
  "ो": "o",
  "ौ": "au",
  "ॉ": "o",
  "ॅ": "e",
};

const DEVA_CONSONANTS: Record<string, string> = {
  "क": "k",
  "ख": "kh",
  "ग": "g",
  "घ": "gh",
  "ङ": "ng",
  "च": "ch",
  "छ": "chh",
  "ज": "j",
  "झ": "jh",
  "ञ": "ny",
  "ट": "t",
  "ठ": "th",
  "ड": "d",
  "ढ": "dh",
  "ण": "n",
  "त": "t",
  "थ": "th",
  "द": "d",
  "ध": "dh",
  "न": "n",
  "प": "p",
  "फ": "ph",
  "ब": "b",
  "भ": "bh",
  "म": "m",
  "य": "y",
  "र": "r",
  "ल": "l",
  "व": "v",
  "श": "sh",
  "ष": "sh",
  "स": "s",
  "ह": "h",
  "ळ": "l",
  "क्ष": "ksh",
  "त्र": "tr",
  "ज्ञ": "gya",
};

/**
 * Converts Devanagari Sanskrit/Hindi text into clean pronounceable phonetic syllables
 * so browsers without an OS Hindi/Sanskrit voice pack still speak audibly via an English voice.
 */
export function devanagariToPhonetic(input: string): string {
  const chars = Array.from(input);
  let out = "";
  const virama = "्";

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];

    if (ch === "ॐ") {
      out += "Om ";
      continue;
    }
    if (ch === "।" || ch === "॥") {
      out += ". ";
      continue;
    }
    if (ch === "ऽ") {
      out += "a";
      continue;
    }
    if (ch === "ं" || ch === "ँ") {
      out += "m";
      continue;
    }
    if (ch === "ः") {
      out += "ha";
      continue;
    }
    if (ch === "़") {
      continue;
    }

    if (DEVA_VOWELS[ch]) {
      out += DEVA_VOWELS[ch];
      continue;
    }

    if (DEVA_CONSONANTS[ch]) {
      const base = DEVA_CONSONANTS[ch];
      const next = chars[i + 1];
      if (next === virama) {
        out += base;
        i++; // consume virama
      } else if (next && DEVA_MATRAS[next]) {
        out += base + DEVA_MATRAS[next];
        i++; // consume matra
      } else {
        out += base + "a";
      }
      continue;
    }

    if (DEVA_MATRAS[ch]) {
      out += DEVA_MATRAS[ch];
      continue;
    }

    out += ch;
  }

  return out.replace(/\s+/g, " ").trim();
}

class SpeechSafetyEngine {
  private timeoutId: ReturnType<typeof setTimeout> | null = null;

  public isSupported(): boolean {
    if (typeof window === "undefined") return false;
    return Boolean(
      window.speechSynthesis &&
      typeof SpeechSynthesisUtterance !== "undefined"
    );
  }

  private getSynth(): SpeechSynthesis | null {
    if (!this.isSupported()) return null;
    try {
      return window.speechSynthesis;
    } catch {
      return null;
    }
  }

  public cancel(): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    const synth = this.getSynth();
    if (!synth) return;
    try {
      synth.cancel();
    } catch {
      // Silent degradation
    }
  }

  public speak(text: string, options: SpeakOptions = {}): boolean {
    this.cancel();

    if (!text || !text.trim() || !this.isSupported()) {
      options.onError?.();
      return false;
    }

    const synth = this.getSynth();
    if (!synth) {
      options.onError?.();
      return false;
    }

    try {
      if (synth.paused) {
        try {
          synth.resume();
        } catch {
          // Ignore
        }
      }

      const isIndicLang = options.lang === "hi" || options.lang === "sa";
      const voices = synth.getVoices ? synth.getVoices() || [] : [];

      const indicPrefs = options.lang === "sa"
        ? ["sa-IN", "sa", "hi-IN", "hi", "hi_IN"]
        : ["hi-IN", "hi", "hi_IN", "sa-IN", "sa"];
      const englishPrefs = ["en-IN", "en_IN", "en-GB", "en-US", "en"];

      let selectedVoice: SpeechSynthesisVoice | null = null;
      if (isIndicLang) {
        for (const prefix of indicPrefs) {
          const found = voices.find((v) => v?.lang?.toLowerCase().startsWith(prefix.toLowerCase()));
          if (found) {
            selectedVoice = found;
            break;
          }
        }
      }

      // If no Indic voice exists on this device and text contains Devanagari, transliterate to phonetic ASCII
      // so an English voice speaks it cleanly instead of skipping Devanagari characters silently.
      const hasDevanagari = /[\u0900-\u097F]/.test(text);
      let spokenText = text.trim();
      let targetLang = options.lang === "sa" ? "hi-IN" : options.lang === "hi" ? "hi-IN" : "en-IN";

      if (isIndicLang && !selectedVoice) {
        for (const prefix of englishPrefs) {
          const found = voices.find((v) => v?.lang?.toLowerCase().startsWith(prefix.toLowerCase()));
          if (found) {
            selectedVoice = found;
            break;
          }
        }
        if (hasDevanagari) {
          spokenText = devanagariToPhonetic(spokenText);
          targetLang = selectedVoice?.lang || "en-IN";
        }
      } else if (!isIndicLang) {
        for (const prefix of englishPrefs) {
          const found = voices.find((v) => v?.lang?.toLowerCase().startsWith(prefix.toLowerCase()));
          if (found) {
            selectedVoice = found;
            break;
          }
        }
      }

      const utterance = new SpeechSynthesisUtterance(spokenText);
      if (selectedVoice) {
        utterance.voice = selectedVoice;
        utterance.lang = selectedVoice.lang || targetLang;
      } else {
        utterance.lang = targetLang;
      }

      const rate = options.rate ?? 0.88;
      utterance.rate = rate;
      utterance.pitch = options.pitch ?? 1.0;

      let finished = false;

      const cleanup = (isError = false, errObj?: unknown) => {
        if (finished) return;
        finished = true;
        if (this.timeoutId) {
          clearTimeout(this.timeoutId);
          this.timeoutId = null;
        }
        if (isError) {
          options.onError?.(errObj);
        } else {
          options.onEnd?.();
        }
      };

      utterance.onstart = () => {
        options.onStart?.();
      };

      utterance.onend = () => {
        cleanup(false);
      };

      utterance.onerror = (e) => {
        // Ignore 'canceled' / 'interrupted' from intentional user cancel, treat real errors cleanly
        const errCode = (e as SpeechSynthesisErrorEvent | undefined)?.error;
        if (errCode === "canceled" || errCode === "interrupted") {
          cleanup(false);
        } else {
          cleanup(true, e);
        }
      };

      // Watchdog timer scaled to text length and speed
      const estimatedDurationMs = Math.max(2500, Math.ceil((spokenText.length * 165) / Math.max(0.5, rate)));
      this.timeoutId = setTimeout(() => {
        if (!finished) {
          this.cancel();
          cleanup(false);
        }
      }, estimatedDurationMs);

      options.onStart?.();
      synth.speak(utterance);
      return true;
    } catch (err) {
      if (this.timeoutId) {
        clearTimeout(this.timeoutId);
        this.timeoutId = null;
      }
      options.onError?.(err);
      return false;
    }
  }
}

export const speechSafetyEngine = new SpeechSafetyEngine();
