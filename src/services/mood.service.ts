import { useEffect, useState } from "react";
import type { LandscapePaletteKey } from "../components/PaperCutLandscape";
import type { AppTheme } from "../types";
import { themeConfigService } from "./theme-config.service";

export type SacredMoodId = "pratah" | "madhyahna" | "sandhya" | "ratri";

export interface SacredMoodConfig {
  id: SacredMoodId;
  name: string;
  sanskrit: string;
  greetingLabel: string;
  subtitle: string;
  about: string;
  icon: string;
  dotColor: string;
  palette: LandscapePaletteKey;
  baseTheme: "light" | "golden-hour";
  darkGreeting: boolean;
  pitch: number;
  bgBase: string;
  bgGradient: string;
  auraGradient: string;
  accentColor: string;
  pillBorder: string;
  pillBg: string;
  textColor: string;
  subtextColor: string;
}

export const SACRED_MOODS: SacredMoodConfig[] = [
  {
    id: "pratah",
    name: "Pratah",
    sanskrit: "प्रातःकाल • Parchment Dawn",
    greetingLabel: "SHUBH PRATAH",
    subtitle: "Sunrise saffron & warm handmade parchment",
    about: "Warm handmade parchment paper, marigold dawn & deep temple indigo ink",
    icon: "🌅",
    dotColor: "#f2a33a",
    palette: "dawn",
    baseTheme: "light",
    darkGreeting: false,
    pitch: 528,
    bgBase: "#f8efdc",
    bgGradient:
      "radial-gradient(ellipse 80% 45% at 50% -10%, rgba(246, 196, 83, 0.24) 0%, transparent 70%), radial-gradient(ellipse 60% 40% at 100% 100%, rgba(230, 211, 172, 0.32) 0%, transparent 60%), #f8efdc",
    auraGradient:
      "radial-gradient(circle at 50% 35%, rgba(246, 196, 83, 0.45) 0%, rgba(242, 163, 58, 0.16) 45%, transparent 75%)",
    accentColor: "#f2a33a",
    pillBorder: "rgba(230, 211, 172, 0.9)",
    pillBg: "rgba(255, 250, 240, 0.97)",
    textColor: "#2a1f3d",
    subtextColor: "#d9472b",
  },
  {
    id: "madhyahna",
    name: "Madhyahna",
    sanskrit: "मध्याह्न • Verdant Grove",
    greetingLabel: "SHUBH MADHYAHNA",
    subtitle: "Midday ashram grove, teal river & sunlit ivory",
    about: "Calm midday sage-parchment, deep river teal & sunlit leaf accents",
    icon: "☀️",
    dotColor: "#3f8f4a",
    palette: "forest",
    baseTheme: "light",
    darkGreeting: false,
    pitch: 432,
    bgBase: "#f2f5ea",
    bgGradient:
      "radial-gradient(ellipse 80% 45% at 50% -10%, rgba(146, 199, 140, 0.25) 0%, transparent 70%), radial-gradient(ellipse 60% 40% at 100% 100%, rgba(42, 138, 140, 0.14) 0%, transparent 60%), #f2f5ea",
    auraGradient:
      "radial-gradient(circle at 50% 35%, rgba(146, 199, 140, 0.36) 0%, rgba(42, 138, 140, 0.15) 45%, transparent 75%)",
    accentColor: "#2a8a8c",
    pillBorder: "rgba(213, 224, 198, 0.95)",
    pillBg: "rgba(252, 254, 247, 0.97)",
    textColor: "#1f3329",
    subtextColor: "#1f6f78",
  },
  {
    id: "sandhya",
    name: "Sandhya",
    sanskrit: "सन्ध्या वेला • Lotus Twilight",
    greetingLabel: "SHUBH SANDHYA",
    subtitle: "Rose-coral dusk sky, plum river & aarti warmth",
    about: "Soft lotus-rose parchment, twilight plum ink & warm coral glow",
    icon: "🌇",
    dotColor: "#e98a7a",
    palette: "rose",
    baseTheme: "light",
    darkGreeting: false,
    pitch: 396,
    bgBase: "#faf0ec",
    bgGradient:
      "radial-gradient(ellipse 80% 45% at 50% -10%, rgba(234, 143, 157, 0.24) 0%, transparent 70%), radial-gradient(ellipse 60% 40% at 100% 100%, rgba(122, 79, 163, 0.14) 0%, transparent 60%), #faf0ec",
    auraGradient:
      "radial-gradient(circle at 50% 35%, rgba(234, 143, 157, 0.38) 0%, rgba(122, 79, 163, 0.16) 45%, transparent 75%)",
    accentColor: "#c9506a",
    pillBorder: "rgba(232, 205, 196, 0.95)",
    pillBg: "rgba(255, 248, 245, 0.97)",
    textColor: "#321d3e",
    subtextColor: "#c9506a",
  },
  {
    id: "ratri",
    name: "Ratri",
    sanskrit: "रात्रि एवं गोधूलि • Golden Hour",
    greetingLabel: "SHUBH RATRI",
    subtitle: "Nocturnal indigo sanctum & glowing golden diya",
    about: "Deep indigo dusk paper with marigold warmth and lantern glow",
    icon: "🌙",
    dotColor: "#f6c453",
    palette: "dusk",
    baseTheme: "golden-hour",
    darkGreeting: true,
    pitch: 340,
    bgBase: "#17121f",
    bgGradient:
      "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(242, 163, 58, 0.20) 0%, transparent 70%), radial-gradient(ellipse 60% 40% at 100% 100%, rgba(42, 138, 140, 0.14) 0%, transparent 60%), #17121f",
    auraGradient:
      "radial-gradient(circle at 50% 35%, rgba(242, 163, 58, 0.36) 0%, rgba(246, 196, 83, 0.16) 45%, transparent 75%)",
    accentColor: "#f6c453",
    pillBorder: "rgba(242, 163, 58, 0.42)",
    pillBg: "rgba(36, 28, 51, 0.95)",
    textColor: "#f6efe2",
    subtextColor: "#f2a33a",
  },
];

export const SACRED_MOOD_MAP: Record<SacredMoodId, SacredMoodConfig> = {
  pratah: SACRED_MOODS[0],
  madhyahna: SACRED_MOODS[1],
  sandhya: SACRED_MOODS[2],
  ratri: SACRED_MOODS[3],
};

const STORAGE_KEY = "sutrasparsh_sacred_mood_v1";

export interface SacredMoodState {
  moodId: SacredMoodId;
  isAuto: boolean;
  mood: SacredMoodConfig;
}

export function getAutoMoodIdForHour(hour = new Date().getHours()): SacredMoodId {
  if (hour >= 5 && hour < 11) return "pratah";
  if (hour >= 11 && hour < 16) return "madhyahna";
  if (hour >= 16 && hour < 20) return "sandhya";
  return "ratri";
}

function isValidMoodId(value: unknown): value is SacredMoodId {
  return value === "pratah" || value === "madhyahna" || value === "sandhya" || value === "ratri";
}

type MoodListener = (state: SacredMoodState) => void;

class MoodService {
  private moodId: SacredMoodId;
  private isAuto: boolean;
  private listeners = new Set<MoodListener>();

  constructor() {
    const initial = this.loadInitialState();
    this.moodId = initial.moodId;
    this.isAuto = initial.isAuto;
    this.applyDomAttribute(this.moodId);
  }

  private loadInitialState(): { moodId: SacredMoodId; isAuto: boolean } {
    try {
      if (typeof window !== "undefined") {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.mode === "manual" && isValidMoodId(parsed?.moodId)) {
            return { moodId: parsed.moodId, isAuto: false };
          }
          if (parsed?.mode === "auto") {
            return { moodId: getAutoMoodIdForHour(), isAuto: true };
          }
        }
      }
    } catch {
      // ignore storage errors
    }

    // Align cleanly with persisted base theme when no explicit mood pref exists yet
    const activeTheme = themeConfigService.getActiveTheme();
    if (activeTheme === "golden-hour") {
      return { moodId: "ratri", isAuto: false };
    }
    const autoId = getAutoMoodIdForHour();
    // Respect default light theme if auto hour happens to be ratri on fresh Parchment Dawn boot
    return {
      moodId: autoId === "ratri" ? "pratah" : autoId,
      isAuto: autoId !== "ratri",
    };
  }

  private applyDomAttribute(id: SacredMoodId): void {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("data-mood", id);
    if (document.body) {
      document.body.setAttribute("data-mood", id);
    }
  }

  private persist(): void {
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            mode: this.isAuto ? "auto" : "manual",
            moodId: this.moodId,
          })
        );
      }
    } catch {
      // ignore storage errors
    }
  }

  private emit(): void {
    const snapshot = this.getState();
    this.listeners.forEach((fn) => fn(snapshot));
  }

  public getState(): SacredMoodState {
    return {
      moodId: this.moodId,
      isAuto: this.isAuto,
      mood: SACRED_MOOD_MAP[this.moodId] || SACRED_MOODS[0],
    };
  }

  public setMood(moodId: SacredMoodId, syncTheme = true): SacredMoodState {
    if (!isValidMoodId(moodId)) return this.getState();
    this.moodId = moodId;
    this.isAuto = false;
    this.applyDomAttribute(moodId);
    this.persist();

    const targetTheme = SACRED_MOOD_MAP[moodId].baseTheme;
    if (syncTheme && themeConfigService.getActiveTheme() !== targetTheme) {
      themeConfigService.setActiveTheme(targetTheme);
    }

    this.emit();
    return this.getState();
  }

  public setAutoMood(syncTheme = true): SacredMoodState {
    const autoId = getAutoMoodIdForHour();
    this.moodId = autoId;
    this.isAuto = true;
    this.applyDomAttribute(autoId);
    this.persist();

    const targetTheme = SACRED_MOOD_MAP[autoId].baseTheme;
    if (syncTheme && themeConfigService.getActiveTheme() !== targetTheme) {
      themeConfigService.setActiveTheme(targetTheme);
    }

    this.emit();
    return this.getState();
  }

  public cycleMood(): SacredMoodState {
    const idx = SACRED_MOODS.findIndex((m) => m.id === this.moodId);
    const nextMood = SACRED_MOODS[(idx + 1) % SACRED_MOODS.length];
    return this.setMood(nextMood.id, true);
  }

  /**
   * Synchronize mood whenever an explicit theme selection (light / golden-hour) occurs.
   */
  public syncFromTheme(theme: AppTheme): SacredMoodState {
    const sanitized = themeConfigService.sanitizeTheme(theme);
    if (sanitized === "golden-hour") {
      if (this.moodId !== "ratri") {
        return this.setMood("ratri", false);
      }
      return this.getState();
    }
    // Switching to light theme from ratri -> move to Pratah (Parchment Dawn)
    if (this.moodId === "ratri") {
      return this.setMood("pratah", false);
    }
    this.applyDomAttribute(this.moodId);
    return this.getState();
  }

  public subscribe(listener: MoodListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const moodService = new MoodService();

export function useSacredMood(): SacredMoodState {
  const [state, setState] = useState<SacredMoodState>(() => moodService.getState());

  useEffect(() => {
    setState(moodService.getState());
    return moodService.subscribe((next) => setState(next));
  }, []);

  return state;
}
