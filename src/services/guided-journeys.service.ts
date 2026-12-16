import { VERSES_DATABASE, type DetailedVerse } from "../data/scriptureCorpus";

export interface GuidedJourneyDefinition {
  id: string;
  title: string;
  titleHindi: string;
  subtitle: string;
  durationDays: number;
  dailyMinutes: number;
  accentColor: string;
  accentEdge: string;
  devaEmblem: string;
  verseSequence: string[];
  description: string;
}

export interface GuidedJourneyProgress {
  journeyId: string;
  startedAt: string;
  completedDays: number[]; // 1-indexed days completed
  lastCompletedDate: string | null; // YYYY-MM-DD
}

const STORAGE_KEY = "sutrasparsh_guided_journeys_v1";

export const GUIDED_JOURNEYS: GuidedJourneyDefinition[] = [
  {
    id: "gita-clarity-21",
    title: "21-Day Gita Clarity",
    titleHindi: "२१-दिवसीय गीता स्पष्टता",
    subtitle: "1 shloka + 5-min pause daily across Bhagavad Gita essentials",
    durationDays: 21,
    dailyMinutes: 5,
    accentColor: "#f2a33a",
    accentEdge: "#c47a14",
    devaEmblem: "गी",
    description:
      "Build steady inner clarity over 3 weeks with Bhagavad Gita's core teachings on equanimity, fearless duty, and surrender.",
    verseSequence: [
      "bg_2_47", "bg_2_50", "bg_2_14", "bg_2_20", "bg_2_70", "bg_3_19", "bg_3_21",
      "bg_4_7", "bg_4_8", "bg_4_18", "bg_5_18", "bg_6_5", "bg_6_26", "bg_7_7",
      "bg_9_22", "bg_9_27", "bg_12_13", "bg_13_2", "bg_15_15", "bg_18_65", "bg_18_66",
    ],
  },
  {
    id: "upanishad-peace-30",
    title: "30-Day Upanishadic Peace",
    titleHindi: "३०-दिवसीय उपनिषद् शांति",
    subtitle: "Silent contemplations from Isha, Mandukya, Ashtavakra & Patanjali",
    durationDays: 30,
    dailyMinutes: 5,
    accentColor: "#2a8a8c",
    accentEdge: "#1f6f78",
    devaEmblem: "ॐ",
    description:
      "A unhurried 30-day sanctuary rhythm for parents, elders, and seekers resting in witness stillness.",
    verseSequence: [
      "isha_1", "isha_2", "mandukya_1", "mandukya_7", "ys_1_2", "ys_1_3",
      "ys_1_12", "ys_1_33", "vc_1", "vc_31", "ag_1_1", "ag_2_1",
      "bg_2_70", "bg_5_18", "bg_6_26", "isha_1", "mandukya_7", "ys_2_1",
      "ys_2_46", "ys_3_3", "ys_4_34", "vc_31", "ag_2_1", "bg_7_7",
      "bg_12_13", "bg_15_15", "bg_17_23", "isha_2", "mandukya_1", "bg_18_66",
    ],
  },
  {
    id: "karma-work-14",
    title: "14-Day Karma Yoga at Work",
    titleHindi: "१४-दिवसीय कर्मयोग साधना",
    subtitle: "Busy-week 5-min reset between meetings and commutes",
    durationDays: 14,
    dailyMinutes: 5,
    accentColor: "#d9472b",
    accentEdge: "#a8341d",
    devaEmblem: "क",
    description:
      "Designed for working professionals: one concise shloka and 1-line Office Mirror practice before your toughest work block.",
    verseSequence: [
      "bg_2_47", "bg_2_50", "ys_1_2", "bg_3_19", "bg_3_21", "ys_1_33", "bg_6_5",
      "bg_2_14", "bg_4_18", "ys_2_46", "bg_9_27", "bg_12_13", "isha_2", "bg_18_66",
    ],
  },
];

export interface PassportMilestone {
  days: number;
  badge: string;
  sanskrit: string;
}

export const PASSPORT_MILESTONES: PassportMilestone[] = [
  { days: 3, badge: "Seed", sanskrit: "आरम्भ" },
  { days: 7, badge: "Saptaha", sanskrit: "सप्ताह" },
  { days: 14, badge: "Nishtha", sanskrit: "निष्ठा" },
  { days: 21, badge: "Siddhi", sanskrit: "सिद्धि" },
  { days: 30, badge: "Purna", sanskrit: "पूर्णता" },
];

type JourneyListener = () => void;

class GuidedJourneysService {
  private static instance: GuidedJourneysService;
  private progressMap: Record<string, GuidedJourneyProgress> = {};
  private listeners: Set<JourneyListener> = new Set();

  private constructor() {
    this.load();
  }

  public static getInstance(): GuidedJourneysService {
    if (!GuidedJourneysService.instance) {
      GuidedJourneysService.instance = new GuidedJourneysService();
    }
    return GuidedJourneysService.instance;
  }

  private todayStr(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private load(): void {
    if (typeof localStorage === "undefined") return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.progressMap = JSON.parse(raw) || {};
      }
    } catch {
      this.progressMap = {};
    }
  }

  private save(): void {
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progressMap));
      } catch {}
    }
    this.listeners.forEach((cb) => {
      try {
        cb();
      } catch {}
    });
  }

  public subscribe(listener: JourneyListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getProgress(journeyId: string): GuidedJourneyProgress | null {
    return this.progressMap[journeyId] || null;
  }

  public getAllProgress(): Record<string, GuidedJourneyProgress> {
    return { ...this.progressMap };
  }

  public enroll(journeyId: string): GuidedJourneyProgress {
    if (!this.progressMap[journeyId]) {
      this.progressMap[journeyId] = {
        journeyId,
        startedAt: new Date().toISOString(),
        completedDays: [],
        lastCompletedDate: null,
      };
      this.save();
    }
    return this.progressMap[journeyId];
  }

  public getCurrentDayNumber(journey: GuidedJourneyDefinition): number {
    const prog = this.progressMap[journey.id];
    if (!prog || prog.completedDays.length === 0) return 1;
    const maxDone = Math.max(...prog.completedDays);
    return Math.min(journey.durationDays, maxDone + (prog.lastCompletedDate === this.todayStr() ? 0 : 1));
  }

  public getVerseForDay(journey: GuidedJourneyDefinition, dayNumber: number): DetailedVerse {
    const idx = Math.max(0, dayNumber - 1) % journey.verseSequence.length;
    const verseId = journey.verseSequence[idx];
    return VERSES_DATABASE[verseId] || VERSES_DATABASE["bg_2_47"];
  }

  public markDayComplete(journeyId: string, dayNumber?: number): GuidedJourneyProgress {
    const journey = GUIDED_JOURNEYS.find((j) => j.id === journeyId) || GUIDED_JOURNEYS[0];
    const current = this.enroll(journeyId);
    const targetDay = Math.max(1, Math.min(journey.durationDays, dayNumber ?? this.getCurrentDayNumber(journey)));
    if (!current.completedDays.includes(targetDay)) {
      current.completedDays = [...current.completedDays, targetDay].sort((a, b) => a - b);
    }
    current.lastCompletedDate = this.todayStr();
    this.save();
    return current;
  }

  public getTotalStampedDays(): number {
    const days = Object.values(this.progressMap).reduce(
      (sum, item) => sum + (item.completedDays?.length || 0),
      0
    );
    return days;
  }

  /**
   * Generates a crisp Paper-Cut Yatra Passport card PNG for WhatsApp accountability sharing.
   */
  public generatePassportCardDataUrl(
    journey: GuidedJourneyDefinition,
    completedCount: number
  ): string {
    if (typeof document === "undefined") return "";
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    // Parchment surface background
    ctx.fillStyle = "#fbf2e3";
    ctx.fillRect(0, 0, 1080, 1080);

    // Outer scalloped-feel card frame
    ctx.strokeStyle = "#162238";
    ctx.lineWidth = 10;
    ctx.strokeRect(42, 42, 996, 996);

    ctx.strokeStyle = journey.accentColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(64, 64, 952, 952);

    // Header badge
    ctx.fillStyle = "#162238";
    ctx.textAlign = "center";
    ctx.font = "bold 36px 'Manrope', sans-serif";
    ctx.fillText("SUTRASPARSH · YATRA PASSPORT", 540, 148);

    ctx.fillStyle = journey.accentColor;
    ctx.font = "bold 62px 'Fraunces', serif";
    ctx.fillText(journey.title, 540, 236);

    ctx.fillStyle = "#4d5568";
    ctx.font = "bold 38px 'Noto Serif Devanagari', serif";
    ctx.fillText(journey.titleHindi, 540, 298);

    // Day Progress Seal
    ctx.beginPath();
    ctx.arc(540, 470, 128, 0, Math.PI * 2);
    ctx.fillStyle = journey.accentColor;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#162238";
    ctx.stroke();

    ctx.fillStyle = "#fffaf0";
    ctx.font = "bold 88px 'Fraunces', serif";
    ctx.fillText(`${completedCount}`, 540, 480);
    ctx.font = "bold 28px 'Manrope', sans-serif";
    ctx.fillText(`OF ${journey.durationDays} DAYS`, 540, 534);

    // Stamp row
    const stampStartX = 200;
    const stampGap = 170;
    PASSPORT_MILESTONES.forEach((ms, i) => {
      const cx = stampStartX + i * stampGap;
      const cy = 720;
      const unlocked = completedCount >= ms.days;

      ctx.beginPath();
      ctx.arc(cx, cy, 52, 0, Math.PI * 2);
      ctx.fillStyle = unlocked ? "#3d9150" : "#e5d5bc";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = unlocked ? "#162238" : "#bfa989";
      ctx.stroke();

      ctx.fillStyle = unlocked ? "#fffaf0" : "#6b5a47";
      ctx.font = "bold 26px 'Manrope', sans-serif";
      ctx.fillText(`D${ms.days}`, cx, cy + 8);

      ctx.fillStyle = "#162238";
      ctx.font = "bold 22px 'Noto Serif Devanagari', sans-serif";
      ctx.fillText(ms.sanskrit, cx, cy + 84);
    });

    // Footer pledge & URL
    ctx.fillStyle = "#162238";
    ctx.font = "italic 32px 'Fraunces', serif";
    ctx.fillText("One quiet Sanskrit verse & 5-minute pause daily.", 540, 898);

    ctx.fillStyle = "#d9472b";
    ctx.font = "bold 28px 'Manrope', sans-serif";
    ctx.fillText("sutrasparsh.in · Ad-free Spiritual Micro-Break", 540, 962);

    return canvas.toDataURL("image/png");
  }

  public async sharePassportToWhatsApp(
    journey: GuidedJourneyDefinition,
    completedCount: number
  ): Promise<void> {
    const shareText = `🪔 My Yatra Passport on SutraSparsh\n${journey.title} (${journey.titleHindi}): Day ${completedCount} of ${journey.durationDays} completed!\n\nOne quiet Sanskrit shloka + 5-minute pause a day.\nJoin me free: https://sutrasparsh.in/?tab=my-journey`;
    const dataUrl = this.generatePassportCardDataUrl(journey, completedCount);

    try {
      if (dataUrl && typeof navigator !== "undefined" && navigator.canShare && navigator.share) {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], `SutraSparsh_Passport_${journey.id}.png`, {
          type: "image/png",
        });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `${journey.title} — Yatra Passport`,
            text: shareText,
            files: [file],
          });
          return;
        }
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
    }

    if (typeof document !== "undefined") {
      const link = document.createElement("a");
      link.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }
}

export const guidedJourneysService = GuidedJourneysService.getInstance();
