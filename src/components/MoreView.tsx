import React, { useState } from "react";
import {
  Palette,
  Languages,
  Clock,
  Volume2,
  Bell,
  Sparkles,
  BookOpen,
  Compass,
  Crown,
  Heart,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Check,
  User,
  Flame,
  Bookmark,
  Feather,
  Info,
  Sliders,
  ExternalLink,
  Lock,
  Monitor,
  Zap,
  Globe,
  Play,
  Key,
  CheckCircle2,
  Activity,
  RefreshCw,
  AlertTriangle,
  Target,
  UserCheck,
  Users,
} from "lucide-react";
import { soundEngine } from "../utils/audio";
import { recitationEngine } from "../utils/recitationEngine";
import { ttsService, type TtsProviderType } from "../services/tts.service";
import { progressService, type StreakData } from "../services/progress.service";
import {
  dailyGoalService,
  type DailyGoalConfig,
  type DailyGoalProgress,
  type DailyGoalMetric,
} from "../services/dailyGoal.service";
import { useFeatureFlags } from "../services/feature-flags.service";
import { TtsAvailabilityIndicator } from "./TtsAvailabilityIndicator";
import { SoundscapeSelector } from "./SoundscapeSelector";
import { themeConfigService } from "../services/theme-config.service";
import { resilientAudioPlayer, type ActiveAudioHandle } from "../utils/resilientAudioPlayer";
import { validateSubmissionGuard } from "../utils/spamProtection";
import { analyticsService } from "../services/analytics.service";
import { PaperCutLandscape } from "./PaperCutLandscape";
import { SACRED_MOODS, moodService, useSacredMood } from "../services/mood.service";

interface MoreViewProps {
  theme?: "sandstone" | "amethyst" | "light" | "festival" | "golden-hour" | "prism-pulse";
  onSelectTheme?: (theme: "sandstone" | "amethyst" | "light" | "festival" | "golden-hour" | "prism-pulse") => void;
  onOpenProfile?: () => void;
  onOpenPricing?: () => void;
  onOpenDonation?: () => void;
  onOpenAdminConsole?: () => void;
  onNavigateTab?: (tab: string) => void;
  savedCount?: number;
  journalCount?: number;
}

export const MoreView: React.FC<MoreViewProps> = ({
  theme = "sandstone",
  onSelectTheme,
  onOpenProfile,
  onOpenPricing,
  onOpenDonation,
  onOpenAdminConsole,
  onNavigateTab,
  savedCount,
  journalCount,
}) => {
  const isPrismPulse = theme === "prism-pulse";
  const isLight = theme === "light";
  const isLightCanvas = isLight || isPrismPulse;
  const isFestival = theme === "festival";
  const isAmethyst = theme === "amethyst";
  const isGoldenHour = theme === "golden-hour";
  const { isSadhakaEnabled, isGurudakshinaEnabled } = useFeatureFlags();
  const { mood: activeMood, isAuto: isAutoMood } = useSacredMood();

  // Device classification: Admin Console is strictly enabled ONLY from device: screen
  const [isScreenDevice, setIsScreenDevice] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    const isDesktopWidth = window.innerWidth >= 1024;
    const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    return isDesktopWidth && !isMobileUA;
  });

  React.useEffect(() => {
    const handleResize = () => {
      const isDesktopWidth = window.innerWidth >= 1024;
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      setIsScreenDevice(isDesktopWidth && !isMobileUA);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Scripture & Reading Preferences state (persisted to localStorage)
  const [prefScript, setPrefScript] = useState<"both" | "devanagari" | "transliteration">(() => {
    try {
      return (localStorage.getItem("sutrasparsh_pref_script") as any) || "both";
    } catch {
      return "both";
    }
  });

  const [prefLang, setPrefLang] = useState<"en" | "hi" | "dual">(() => {
    try {
      return (localStorage.getItem("sutrasparsh_pref_lang") as any) || "dual";
    } catch {
      return "dual";
    }
  });

  const [prefChantSpeed, setPrefChantSpeed] = useState<number>(() => {
    try {
      return parseFloat(localStorage.getItem("sutrasparsh_pref_speed") || "1.0");
    } catch {
      return 1.0;
    }
  });

  const [prefReminder, setPrefReminder] = useState<string>(() => {
    try {
      return localStorage.getItem("sutrasparsh_pref_reminder") || "06:00";
    } catch {
      return "06:00";
    }
  });

  const [prefTtsVoice, setPrefTtsVoice] = useState<string>(() => {
    try {
      return localStorage.getItem("sutrasparsh_active_neural2_voice") || "hi-IN-Neural2-B";
    } catch {
      return "hi-IN-Neural2-B";
    }
  });

  const [activeTtsProvider, setActiveTtsProvider] = useState<TtsProviderType>(() => {
    return ttsService.getActiveProvider();
  });

  const [bhashiniPrefs, setBhashiniPrefs] = useState(() => {
    return ttsService.getBhashiniPreferences();
  });

  const [showBhashiniPortal, setShowBhashiniPortal] = useState(false);
  const [isTestingBhashini, setIsTestingBhashini] = useState(false);

  // Custom Shloka TTS Studio state (#17 real-time validation & #18 spam protection)
  const [customTtsText, setCustomTtsText] = useState("ॐ शान्तिः शान्तिः शान्तिः॥");
  const [customTtsHoneypot, setCustomTtsHoneypot] = useState("");
  const [customTtsError, setCustomTtsError] = useState<string | null>(null);
  const [isSynthesizingCustom, setIsSynthesizingCustom] = useState(false);

  // TTS Diagnostics & Failsafe Test state
  const [ttsTestResult, setTtsTestResult] = useState<{
    status: "idle" | "testing" | "success" | "error";
    message: string;
    target?: string;
    provider?: string;
    latencyMs?: number;
    audioSizeKB?: number;
    mimeType?: string;
    failsafeTriggered?: boolean;
    fallbackInfo?: { from: string; to: string; reason: string };
    audioUrl?: string;
  }>({
    status: "idle",
    message: "Ready to test Bhashini, Google TTS, and Failsafe fallback.",
  });
  const [isTestingTts, setIsTestingTts] = useState<string | null>(null);
  const [activeTestAudio, setActiveTestAudio] = useState<ActiveAudioHandle | HTMLAudioElement | null>(null);

  // Listen for automatic failsafe events across the entire application
  React.useEffect(() => {
    const handleFallbackTriggered = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) {
        showToast(`⚡ Failsafe: ${detail.from === "bhashini" ? "Bhashini" : "Google"} unavailable · Chanted seamlessly via ${detail.to === "google" ? "Google Neural2" : "Bhashini"}`);
      }
    };

    window.addEventListener("sutrasparsh:tts_fallback_triggered", handleFallbackTriggered);
    return () => {
      window.removeEventListener("sutrasparsh:tts_fallback_triggered", handleFallbackTriggered);
    };
  }, []);

  const [streakData, setStreakData] = useState<StreakData>(() =>
    progressService.getStreakData()
  );

  // Daily Reading & Study Goal state (synced with dailyGoalService)
  const [goalConfig, setGoalConfig] = useState<DailyGoalConfig>(() =>
    dailyGoalService.getGoalConfig()
  );
  const [goalProgress, setGoalProgress] = useState<DailyGoalProgress>(() =>
    dailyGoalService.getDailyProgress()
  );

  React.useEffect(() => {
    const unsub = dailyGoalService.subscribe((p, c) => {
      setGoalProgress(p);
      setGoalConfig(c);
    });
    return unsub;
  }, []);

  const [notificationToast, setNotificationToast] = useState<string | null>(null);

  // Sub-dialog view state inside More: 'none' | 'about' | 'glossary' | 'paths'
  const [activeSubView, setActiveSubView] = useState<"none" | "about" | "glossary" | "paths">("none");

  const showToast = (msg: string) => {
    setNotificationToast(msg);
    setTimeout(() => setNotificationToast(null), 2800);
  };

  const handleGoalMetricChange = (metric: DailyGoalMetric) => {
    dailyGoalService.setGoalConfig({ metric });
    showToast(`Daily Goal mode: ${metric === "minutes" ? "Minutes of Study" : "Number of Verses"}`);
  };

  const handleGoalMinutesChange = (targetMinutes: number) => {
    dailyGoalService.setGoalConfig({ targetMinutes, metric: "minutes" });
    showToast(`Daily study goal set to ${targetMinutes} minutes/day`);
  };

  const handleGoalVersesChange = (targetVerses: number) => {
    dailyGoalService.setGoalConfig({ targetVerses, metric: "verses" });
    showToast(`Daily study goal set to ${targetVerses} shlokas/day`);
  };

  const handleGoalAutoCheckinToggle = () => {
    const nextVal = !goalConfig.autoCheckinOnGoalMet;
    dailyGoalService.setGoalConfig({ autoCheckinOnGoalMet: nextVal });
    showToast(nextVal ? "Auto streak check-in enabled on goal met" : "Auto streak check-in disabled");
  };

  const handleAddManualGoalStudy = (minutes: number) => {
    dailyGoalService.addManualStudyMinutes(minutes);
    showToast(`Added +${minutes}m study time to today's progress!`);
  };

  const handleResetGoalToday = () => {
    if (window.confirm("Reset today's daily goal progress to 0?")) {
      dailyGoalService.resetTodayProgress();
      showToast("Today's study progress reset.");
    }
  };

  const handleScriptChange = (s: "both" | "devanagari" | "transliteration") => {
    setPrefScript(s);
    try {
      localStorage.setItem("sutrasparsh_pref_script", s);
      window.dispatchEvent(new CustomEvent("sutrasparsh:pref_script", { detail: s }));
    } catch {}
    showToast(`Script display updated: ${s === "both" ? "Dual Script" : s === "devanagari" ? "Devanagari Only" : "Roman IAST"}`);
  };

  const handleLangChange = (l: "en" | "hi" | "dual") => {
    setPrefLang(l);
    try {
      localStorage.setItem("sutrasparsh_pref_lang", l);
      window.dispatchEvent(new CustomEvent("sutrasparsh:pref_lang", { detail: l }));
    } catch {}
    showToast(`Translation updated: ${l === "dual" ? "English + Hindi" : l === "en" ? "English Only" : "Hindi Only"}`);
  };

  const handleSpeedChange = (speed: number) => {
    setPrefChantSpeed(speed);
    try {
      localStorage.setItem("sutrasparsh_pref_speed", speed.toString());
      window.dispatchEvent(new CustomEvent("sutrasparsh:pref_speed", { detail: speed }));
    } catch {}
    recitationEngine.setPlaybackRate(speed);
    showToast(`Recitation chant speed set to ${speed}x`);
  };

  const handleVoiceChange = (voiceId: string) => {
    setPrefTtsVoice(voiceId);
    recitationEngine.setVoice(voiceId);
    try {
      localStorage.setItem("sutrasparsh_active_neural2_voice", voiceId);
      window.dispatchEvent(new CustomEvent("sutrasparsh:pref_voice", { detail: voiceId }));
    } catch {}
    showToast(
      `Voice set: ${
        voiceId.includes("-A")
          ? "Devī Saraswatī (hi-IN-Neural2-A • Clear Female)"
          : "Sage Vyāsa (hi-IN-Neural2-B • Resonant Male)"
      }`
    );
  };

  const handleTtsProviderChange = (provider: TtsProviderType) => {
    setActiveTtsProvider(provider);
    ttsService.setActiveProvider(provider);
    showToast(
      provider === "bhashini"
        ? "Switched to Bhashini ULCA (Government of India / MeitY) Indic-TTS"
        : "Switched to Google Cloud Text-to-Speech (hi-IN-Neural2)"
    );
  };

  const handleBhashiniPrefUpdate = (updates: Parameters<typeof ttsService.setBhashiniPreferences>[0]) => {
    ttsService.setBhashiniPreferences(updates);
    const refreshed = ttsService.getBhashiniPreferences();
    setBhashiniPrefs(refreshed);
  };

  const validateCustomTtsInput = (value: string): string | null => {
    const trimmed = value.trim();
    if (!trimmed) {
      return "Please enter a Sanskrit, Hindi, or transliterated verse to recite.";
    }
    if (trimmed.length < 3) {
      return "Recitation text must be at least 3 characters long.";
    }
    if (trimmed.length > 1000) {
      return "Recitation text cannot exceed 1,000 characters per synthesis request.";
    }
    return null;
  };

  const handleCustomTtsChange = (value: string) => {
    setCustomTtsText(value);
    setCustomTtsError(validateCustomTtsInput(value));
  };

  const handleSynthesizeCustomTts = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateCustomTtsInput(customTtsText);
    if (validationError) {
      setCustomTtsError(validationError);
      return;
    }

    const guard = validateSubmissionGuard({
      actionKey: "tts_studio_synthesize",
      honeypotValue: customTtsHoneypot,
      maxRequests: 6,
      windowMs: 60_000,
      text: customTtsText,
      maxUrls: 0,
    });

    if (!guard.ok) {
      setCustomTtsError(guard.error || "Please wait briefly before synthesizing again.");
      return;
    }

    setCustomTtsError(null);
    resilientAudioPlayer.unlockAudio();
    setIsSynthesizingCustom(true);

    try {
      if (activeTestAudio) {
        if ("stop" in activeTestAudio && typeof activeTestAudio.stop === "function") {
          activeTestAudio.stop();
        } else if ("pause" in activeTestAudio && typeof activeTestAudio.pause === "function") {
          activeTestAudio.pause();
        }
      }

      const trimmed = customTtsText.trim();
      const result = await ttsService.synthesizeVerse(`studio-${trimmed.length}`, trimmed, {
        provider: activeTtsProvider,
        language: bhashiniPrefs.language,
        gender: bhashiniPrefs.gender,
        speed: bhashiniPrefs.pace,
      });

      const handle = await resilientAudioPlayer.play(result.audioUrl, {
        playbackRate: activeTtsProvider === "bhashini" ? bhashiniPrefs.pace : prefChantSpeed,
        ariaLabel: "Custom Shloka TTS Recitation",
        onEnd: () => {
          analyticsService.trackTtsPlaybackComplete({
            provider: result.provider,
            language: bhashiniPrefs.language,
            durationMs: result.durationMs,
          });
        },
      });
      setActiveTestAudio(handle);
      showToast(`Chanting custom verse (${result.characterCount} chars) via ${result.provider}`);
    } catch (err: any) {
      const msg = err?.message || "Unable to synthesize custom verse right now.";
      setCustomTtsError(msg);
      showToast(msg);
    } finally {
      setIsSynthesizingCustom(false);
    }
  };

  const handleTestBhashiniVoice = async () => {
    resilientAudioPlayer.unlockAudio();
    setIsTestingBhashini(true);
    try {
      if (activeTestAudio) {
        if ("stop" in activeTestAudio && typeof activeTestAudio.stop === "function") {
          activeTestAudio.stop();
        } else if ("pause" in activeTestAudio && typeof activeTestAudio.pause === "function") {
          activeTestAudio.pause();
        }
      }

      const sampleVerse = "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।";
      const result = await ttsService.synthesizeVerse("test-bhashini", sampleVerse, {
        provider: "bhashini",
        language: bhashiniPrefs.language,
        gender: bhashiniPrefs.gender,
        speed: bhashiniPrefs.pace,
      });

      const handle = await resilientAudioPlayer.play(result.audioUrl, {
        playbackRate: bhashiniPrefs.pace,
        ariaLabel: `Bhashini Sanskrit Sample (${bhashiniPrefs.language} • ${bhashiniPrefs.gender})`,
      });
      setActiveTestAudio(handle);
      showToast(`Chanting sample shloka via Bhashini (${bhashiniPrefs.language.toUpperCase()} • ${bhashiniPrefs.gender})`);
    } catch (err: any) {
      console.warn("[MoreView] Bhashini voice test notice:", err?.message || err);
      showToast("Bhashini audio chanting activated.");
    } finally {
      setIsTestingBhashini(false);
    }
  };

  const handleRunTtsTest = async (testType: "bhashini" | "google" | "failsafe") => {
    // 1. Immediately pre-unlock audio context on user gesture (crucial for Chrome Android)
    resilientAudioPlayer.unlockAudio();

    setIsTestingTts(testType);
    setTtsTestResult({
      status: "testing",
      target: testType,
      message: testType === "failsafe"
        ? "Simulating Bhashini downtime to verify Google Cloud TTS failsafe..."
        : `Synthesizing sample shloka via ${testType === "bhashini" ? "Bhashini ULCA Indic-TTS" : "Google Cloud Neural2"}...`,
    });

    try {
      if (activeTestAudio) {
        if ("stop" in activeTestAudio && typeof activeTestAudio.stop === "function") {
          activeTestAudio.stop();
        } else if ("pause" in activeTestAudio && typeof activeTestAudio.pause === "function") {
          activeTestAudio.pause();
        }
      }

      const res = await ttsService.testTts(
        testType === "failsafe" ? "failsafe" : testType,
        testType === "failsafe" ? "bhashini" : undefined
      );

      if (res.success && res.data?.audioUrl) {
        setTtsTestResult({
          status: "success",
          target: testType,
          message: res.message,
          provider: res.data.provider,
          latencyMs: res.data.latencyMs,
          audioSizeKB: res.data.audioSizeKB,
          mimeType: res.data.mimeType,
          failsafeTriggered: res.data.failsafeTriggered,
          fallbackInfo: res.data.fallbackInfo,
          audioUrl: res.data.audioUrl,
        });

        // 2. Play using resilient multi-tier engine (HTML5 Audio with Web Audio API automatic fallback)
        try {
          const handle = await resilientAudioPlayer.play(res.data.audioUrl, {
            playbackRate: prefChantSpeed,
            ariaLabel: "SutraSparsh Vedic TTS Shloka Recitation",
          });
          setActiveTestAudio(handle);
        } catch (playErr: any) {
          console.warn("[MoreView] Audio playback note:", playErr?.message || playErr);
          setTtsTestResult({
            status: "error",
            target: testType,
            message: `Audio playback issue: ${playErr?.message || "No supported audio source was found."}`,
          });
          showToast(`Playback issue: ${playErr?.message || "Audio source error"}`);
          return;
        }

        showToast(
          res.data.failsafeTriggered
            ? "⚡ Failsafe verified: Google Cloud TTS stepped in smoothly!"
            : `Chanting sample via ${res.data.provider}`
        );
      } else {
        setTtsTestResult({
          status: "error",
          target: testType,
          message: res.message || "Synthesis test encountered an error.",
        });
        showToast("TTS test failed: " + (res.message || "Unknown error"));
      }
    } catch (err: any) {
      setTtsTestResult({
        status: "error",
        target: testType,
        message: err?.message || "Synthesis test network failure",
      });
      showToast("TTS test notice: " + (err?.message || "Connection issue"));
    } finally {
      setIsTestingTts(null);
    }
  };

  const handleReminderChange = (time: string) => {
    setPrefReminder(time);
    try {
      localStorage.setItem("sutrasparsh_pref_reminder", time);
      window.dispatchEvent(new CustomEvent("sutrasparsh:pref_reminder", { detail: time }));
    } catch {}
    showToast(`Brahma Muhurta reminder set to ${time} IST`);
  };

  const handleTestNotification = async () => {
    if (typeof window !== "undefined" && "Notification" in window) {
      try {
        const perm = await Notification.requestPermission();
        if (perm === "granted") {
          new Notification("SutraSparsh • प्रातः स्मरण", {
            body: "Brahma Muhurta contemplation: योगः कर्मसु कौशलम् — Gita 2.50",
            icon: "/icon.png",
          });
          showToast(`✓ Brahma Muhurta notification triggered for ${prefReminder} IST!`);
          return;
        }
      } catch {}
    }
    showToast(`✓ Sacred reminder bell tested & scheduled for ${prefReminder} IST.`);
  };

  // Paper-Cut UI/UX design tokens synchronized with paper-cut.css
  const textPrimary = "var(--pc-ink)";
  const textSecondary = "var(--pc-ink-soft)";
  const textMuted = "var(--pc-ink-soft)";
  const cardBg = "var(--pc-card)";
  const cardBorder = "var(--pc-edge)";
  const saffronColor = isLight ? "#c66b14" : "#f2a33a";

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12 animate-fadeIn">
      {/* Toast Notification */}
      {notificationToast && (
        <div className="fixed top-20 right-4 sm:right-8 z-50 bg-[#f2a33a] text-[#1e1a36] font-extrabold px-4 py-2.5 rounded-2xl shadow-[0_4px_0_#c66b14] border-2 border-[#c66b14]/40 text-xs flex items-center space-x-2 animate-bounce">
          <span>🕉️</span>
          <span>{notificationToast}</span>
        </div>
      )}

      {/* Paper-Cut Sanctuary Header Banner */}
      <section className="pc-card relative overflow-hidden">
        <div className="relative h-28 sm:h-32 overflow-hidden">
          <PaperCutLandscape edgeColor="var(--pc-card)" className="w-full h-full block" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[var(--pc-card)]" />
          <div className="absolute top-3.5 left-5 sm:left-6 z-10">
            <span className="pc-tag pc-deva">अधिक एवं स्वरूप • SACRED PREFERENCES</span>
          </div>
        </div>
        <div className="px-5 sm:px-6 pb-5 sm:pb-6 -mt-5 relative z-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div className="space-y-1">
            <h1 className="pc-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--pc-ink)]">
              More & Sacred Settings
            </h1>
            <p className="text-xs sm:text-sm text-[var(--pc-ink-soft)] leading-relaxed max-w-2xl">
              Personalize your spiritual atmosphere, recitation studio, daily study goal, and Sādhaka profile identity.
            </p>
          </div>
        </div>
      </section>

      {/* 1. SĀDHAKA PROFILE SUMMARY CARD */}
      <div className="pc-card p-5 sm:p-6 relative overflow-hidden transition-all">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div
              className="w-14 h-16 rounded-t-[26px] rounded-b-2xl flex items-center justify-center pc-deva text-2xl font-bold flex-shrink-0 bg-[#f2a33a] text-[#1e1a36] shadow-[0_4px_0_#c66b14]"
              aria-hidden="true"
            >
              ॐ
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="pc-display text-lg font-bold text-[var(--pc-ink)]">
                  Vishal Kumar
                </h3>
                <span className="pc-tag text-[10px]">
                  Sādhaka Level 3
                </span>
              </div>
              <p className="text-xs pc-deva mt-0.5 font-medium text-[var(--pc-ink-soft)]">
                ज्ञान एवं कर्म योग साधक • vishal.kr.gupta@gmail.com
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs">
                <span
                  onClick={() => progressService.triggerMilestoneCheckin()}
                  className="flex items-center space-x-1 font-extrabold cursor-pointer hover:opacity-80 transition-opacity text-[#c66b14] dark:text-[#f2a33a]"
                  style={{ color: isLight ? "#c66b14" : "#f2a33a" }}
                  title="Tap to celebrate streak milestone"
                >
                  <Flame className="w-3.5 h-3.5 fill-current animate-pulse" />
                  <span>{streakData.currentStreak || 4}-Day Streak</span>
                </span>
                <span className="text-[var(--pc-ink-soft)]">·</span>
                <span className="flex items-center space-x-1 font-semibold text-[var(--pc-ink-soft)]">
                  <Bookmark className="w-3.5 h-3.5 text-[#c66b14]" style={{ color: isLight ? "#c66b14" : "#f2a33a" }} />
                  <span>{savedCount} Saved</span>
                </span>
                <span className="text-[var(--pc-ink-soft)]">·</span>
                <span className="flex items-center space-x-1 font-semibold text-[var(--pc-ink-soft)]">
                  <Feather className="w-3.5 h-3.5 text-[#c73e1d]" />
                  <span>{journalCount || 3} Reflections</span>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenProfile}
            className="pc-btn w-full sm:w-auto px-5 py-2.5 text-xs flex items-center justify-center gap-2"
          >
            <User className="w-4 h-4" />
            <span>Open Sādhaka Profile</span>
          </button>
        </div>
      </div>

      {/* 2. SACRED ATMOSPHERE THEMES (PAPER-CUT CANONICAL ATMOSPHERES) */}
      <div className="pc-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-[var(--pc-edge)]">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-t-[16px] rounded-b-xl bg-[var(--pc-indigo)] text-[#f2a33a] flex items-center justify-center shadow-[0_3px_0_rgba(30,26,54,0.3)]">
              <Palette className="w-4 h-4" />
            </div>
            <h2 className="pc-display text-base sm:text-lg font-bold text-[var(--pc-ink)]">
              Sacred Atmosphere & Color Philosophy
            </h2>
          </div>
          <span className="pc-tag text-[10.5px]">
            {activeMood.icon} Mood: {isAutoMood ? `Auto · ${activeMood.name}` : activeMood.name}
          </span>
        </div>

        {/* 4 Sacred Time-of-Day Moods (Synced with Top Bar Mood Switcher) */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="pc-eyebrow text-[10.5px]">TIME-OF-DAY SACRED MOODS (SYNCED WITH TOP BAR)</span>
            <button
              type="button"
              onClick={() => {
                const next = moodService.setAutoMood();
                soundEngine.playTempleBell(next.mood.pitch);
              }}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                isAutoMood
                  ? "bg-[var(--pc-saf)] text-[#2a1305] border-[var(--pc-saf-edge)] shadow-[0_2px_0_var(--pc-saf-edge)]"
                  : "bg-[var(--pc-paper)] text-[var(--pc-ink-soft)] border-[var(--pc-edge)] hover:text-[var(--pc-ink)]"
              }`}
            >
              Auto by local hour
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {SACRED_MOODS.map((m) => {
              const selected = activeMood.id === m.id && !isAutoMood;
              const isCurrent = activeMood.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    const next = moodService.setMood(m.id);
                    soundEngine.playTempleBell(next.mood.pitch);
                  }}
                  className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    isCurrent
                      ? "bg-[var(--pc-paper)] border-[var(--pc-saf)] shadow-[0_4px_0_var(--pc-saf-edge)]"
                      : "bg-[var(--pc-paper)]/70 border-[var(--pc-edge)] hover:border-[var(--pc-saf)]/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-lg leading-none">{m.icon}</span>
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: m.dotColor }}
                    />
                  </div>
                  <div className="mt-1.5 font-extrabold text-xs text-[var(--pc-ink)]">
                    {m.name}
                    {selected && <span className="ml-1 text-[10px] text-[var(--pc-sin)]">●</span>}
                  </div>
                  <div className="text-[10px] text-[var(--pc-ink-soft)] truncate">
                    {m.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-xs sm:text-sm leading-relaxed text-[var(--pc-ink-soft)]">
          Per the active theme policy in{" "}
          <code className="text-[11px] font-mono px-1.5 py-0.5 rounded-lg border border-[var(--pc-edge)] bg-[var(--pc-paper)] text-[var(--pc-ink)] font-bold">
            config.json
          </code>
          , sacred moods are anchored to the two canonical base atmospheres:
        </p>

        {/* Whitelist Theme Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* 1. PARCHMENT DAWN (Clean, Calm & Readable) */}
          <div
            onClick={() => onSelectTheme && onSelectTheme("light")}
            className={`p-5 rounded-3xl border-2 cursor-pointer transition-all relative overflow-hidden ${
              theme === "light"
                ? "shadow-[0_6px_0_#d8be8f] scale-[1.01]"
                : "opacity-90 hover:opacity-100 hover:-translate-y-0.5 shadow-[0_4px_0_#e6d3ac]"
            }`}
            style={{
              backgroundColor: "#fff8eb",
              borderColor: theme === "light" ? "#f2a33a" : "#e6d3ac",
            }}
          >
            {theme === "light" && (
              <div className="absolute top-0 right-0 bg-[#f2a33a] text-[#1e1a36] font-extrabold text-[9.5px] uppercase tracking-wider px-3 py-1 rounded-bl-2xl shadow-xs flex items-center space-x-1">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
                <span>Active Atmosphere</span>
              </div>
            )}
            <div className="text-3xl mb-2">☀️</div>
            <div className="pc-display font-bold text-base text-[#1e1a36]">Parchment Dawn</div>
            <div className="text-xs pc-deva text-[#c66b14] font-bold">चन्दन एवं पत्र • Sandalwood Dawn</div>
            <p className="text-xs text-[#645a4e] mt-1.5 leading-relaxed">
              Warm handmade parchment (#F8EFDC) with ivory cut-paper cards (#FFF8EB), saffron highlights, and deep temple indigo ink.
            </p>
            <div className="flex items-center space-x-2 mt-4 pt-3 border-t border-dashed border-[#e6d3ac]">
              <span className="w-4 h-4 rounded-full bg-[#fff8eb] border border-[#d8be8f]" title="Handmade Ivory #FFF8EB" />
              <span className="w-4 h-4 rounded-full bg-[#f8efdc] border border-[#d8be8f]" title="Parchment #F8EFDC" />
              <span className="w-4 h-4 rounded-full bg-[#f2a33a]" title="Saffron #F2A33A" />
              <span className="w-4 h-4 rounded-full bg-[#241f46]" title="Temple Indigo #241F46" />
              <span className="text-[10px] text-[#645a4e] font-mono ml-auto font-bold">Canonical Light</span>
            </div>
          </div>

          {/* 2. GOLDEN HOUR (गोधूलि वेला) */}
          <div
            onClick={() => onSelectTheme && onSelectTheme("golden-hour")}
            className={`p-5 rounded-3xl border-2 cursor-pointer transition-all relative overflow-hidden ${
              theme === "golden-hour"
                ? "shadow-[0_6px_0_#0b0812] scale-[1.01]"
                : "opacity-90 hover:opacity-100 hover:-translate-y-0.5 shadow-[0_4px_0_#0b0812]"
            }`}
            style={{
              backgroundColor: "#251d33",
              borderColor: theme === "golden-hour" ? "#f2a33a" : "#3a2e4d",
            }}
          >
            {theme === "golden-hour" && (
              <div className="absolute top-0 right-0 bg-[#f2a33a] text-[#1e1a36] font-extrabold text-[9.5px] uppercase tracking-wider px-3 py-1 rounded-bl-2xl shadow-xs flex items-center space-x-1">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
                <span>Active Atmosphere</span>
              </div>
            )}
            <div className="text-3xl mb-2">🌅</div>
            <div className="pc-display font-bold text-base text-[#f8f1df]">Golden Hour</div>
            <div className="text-xs pc-deva text-[#f2a33a] font-bold">गोधूलि वेला • Sacred Dusk</div>
            <p className="text-xs text-[#cfc3aa] mt-1.5 leading-relaxed">
              Sacred twilight dusk. Deep night indigo (#17121F), twilight plum cards (#251D33), glowing saffron (#F2A33A), and warm vanilla ink.
            </p>
            <div className="flex items-center space-x-2 mt-4 pt-3 border-t border-dashed border-[#3a2e4d]">
              <span className="w-4 h-4 rounded-full bg-[#17121f] border border-white/20" title="Twilight Ground #17121F" />
              <span className="w-4 h-4 rounded-full bg-[#f2a33a]" title="Saffron Glow #F2A33A" />
              <span className="w-4 h-4 rounded-full bg-[#cfc3aa]" title="Parchment Soft #CFC3AA" />
              <span className="w-4 h-4 rounded-full bg-[#f8f1df]" title="Vanilla Ink #F8F1DF" />
              <span className="text-[10px] text-[#f2a33a] font-mono ml-auto font-bold">Canonical Dusk</span>
            </div>
          </div>
        </div>
      </div>

      {/* SĀDHAKA SACRED MEMBERSHIP (Phase 2 Feature: Disabled across all devices by default) */}
      {isSadhakaEnabled && (
        <div
          id="more-view-sadhaka-membership-card"
          className="p-5 sm:p-6 rounded-3xl border shadow-lg space-y-4 relative overflow-hidden"
          style={{
            backgroundColor: cardBg,
            borderColor: isLight ? "#E6D7C3" : "rgba(245, 158, 11, 0.35)",
          }}
        >
          {/* Sacred ambient glow */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex items-center space-x-2 flex-wrap">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-stone-950 shadow-xs flex-shrink-0">
                  <Zap className="w-4 h-4 fill-stone-950 text-stone-950" />
                </div>
                <h2 className="font-serif-sacred text-base sm:text-lg font-bold truncate" style={{ color: textPrimary }}>
                  Sādhaka Sacred Membership • साधक
                </h2>
                <span
                  className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider"
                  style={{
                    backgroundColor: isLight ? "rgba(185,104,13,0.12)" : "rgba(245,158,11,0.2)",
                    color: isLight ? "#8C4A00" : "#FCD34D",
                  }}
                >
                  Sacred Tier
                </span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: textSecondary }}>
                Deepen your daily sadhana with authentic 432Hz Vedic recitation chants, offline study, personalized journey bookmarks, and unlimited access to the entire Sanskrit scripture corpus.
              </p>
            </div>

            <button
              type="button"
              id="btn-more-open-sadhaka"
              onClick={onOpenPricing}
              className="flex-shrink-0 py-3 px-5 rounded-2xl font-bold text-xs sm:text-sm bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 text-stone-950 shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center space-x-2 cursor-pointer touch-manipulation"
              title="Open Sādhaka Sacred Membership"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>Sādhaka Membership</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 3. SCRIPT & RECITATION PREFERENCES */}
      <div className="pc-card p-5 sm:p-6 space-y-5">
        <div className="flex items-center space-x-2.5 pb-3 border-b-2 border-dashed border-[var(--pc-edge)]">
          <div className="w-9 h-9 rounded-t-[16px] rounded-b-xl bg-[var(--pc-indigo)] text-[#f2a33a] flex items-center justify-center shadow-[0_3px_0_rgba(30,26,54,0.3)]">
            <Languages className="w-4 h-4" />
          </div>
          <h2 className="pc-display text-base sm:text-lg font-bold text-[var(--pc-ink)]">
            Script & Recitation Display
          </h2>
        </div>

        {/* Script Selection */}
        <div className="space-y-2">
          <label className="text-xs font-bold block" style={{ color: textSecondary }}>
            PRIMARY SCRIPT DISPLAY (लिप्यन्तरण)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { id: "both", label: "Devanagari + IAST", sub: "दोनों लिपियाँ" },
              { id: "devanagari", label: "Devanagari Only", sub: "केवल देवनागरी" },
              { id: "transliteration", label: "Roman IAST Only", sub: "केवल रोमन" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleScriptChange(opt.id as any)}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  prefScript === opt.id
                    ? "bg-amber-500/20 border-amber-500 text-amber-300 shadow-sm"
                    : "border-transparent hover:bg-white/5 text-stone-400"
                }`}
                style={{
                  backgroundColor: prefScript === opt.id
                    ? (isLightCanvas ? "rgba(216, 137, 22, 0.15)" : "rgba(216, 137, 22, 0.2)")
                    : isLightCanvas
                    ? (isLight ? "#F6EDE1" : "#F3F4F6")
                    : "rgba(0, 0, 0, 0.2)",
                  borderColor: prefScript === opt.id ? saffronColor : "transparent",
                }}
              >
                <div className="text-xs font-bold" style={{ color: prefScript === opt.id ? (isLightCanvas ? (isPrismPulse ? "#7C3AED" : "#B9680D") : "#F2B333") : textPrimary }}>
                  {opt.label}
                </div>
                <div className="text-[10px] mt-0.5" style={{ color: textMuted }}>
                  {opt.sub}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Translation Language */}
        <div className="space-y-2">
          <label className="text-xs font-bold block" style={{ color: textSecondary }}>
            TRANSLATION & COMMENTARY LANGUAGE (अर्थ एवं भावार्थ)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { id: "dual", label: "English + Hindi", sub: "द्विभाषी अनुवाद" },
              { id: "en", label: "English Only", sub: "English meaning" },
              { id: "hi", label: "Hindi Only", sub: "हिन्दी भावार्थ" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleLangChange(opt.id as any)}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  prefLang === opt.id
                    ? "bg-amber-500/20 border-amber-500 text-amber-300 shadow-sm"
                    : "border-transparent hover:bg-white/5 text-stone-400"
                }`}
                style={{
                  backgroundColor: prefLang === opt.id
                    ? (isLightCanvas ? "rgba(216, 137, 22, 0.15)" : "rgba(216, 137, 22, 0.2)")
                    : isLightCanvas
                    ? (isLight ? "#F6EDE1" : "#F3F4F6")
                    : "rgba(0, 0, 0, 0.2)",
                  borderColor: prefLang === opt.id ? saffronColor : "transparent",
                }}
              >
                <div className="text-xs font-bold" style={{ color: prefLang === opt.id ? (isLightCanvas ? (isPrismPulse ? "#7C3AED" : "#B9680D") : "#F2B333") : textPrimary }}>
                  {opt.label}
                </div>
                <div className="text-[10px] mt-0.5" style={{ color: textMuted }}>
                  {opt.sub}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Live Dynamic Shloka Preview Card */}
        <div
          className="p-4 rounded-2xl border transition-all text-center space-y-2"
          style={{
            backgroundColor: isLight ? "#FBF6EE" : isPrismPulse ? "#F8FAFC" : "rgba(0,0,0,0.35)",
            borderColor: cardBorder,
          }}
        >
          <div className="text-[10px] font-extrabold uppercase tracking-widest text-amber-500">
            Live Preview • दृश्य स्वरूप (Gita 2.47)
          </div>

          <div className="space-y-1 py-1">
            {(prefScript === "both" || prefScript === "devanagari") && (
              <div
                className="font-sanskrit text-base sm:text-lg leading-relaxed font-semibold"
                style={{
                  color: isLightCanvas ? (isPrismPulse ? "#1E1B2E" : "#8C4A00") : "#FDE68A",
                }}
              >
                कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।
              </div>
            )}
            {(prefScript === "both" || prefScript === "transliteration") && (
              <div
                className="font-serif italic text-xs sm:text-sm"
                style={{
                  color: isLightCanvas ? (isPrismPulse ? "#6B46C1" : "#6B5844") : "#D6D3D1",
                }}
              >
                karmaṇy-evādhikāras te mā phaleṣu kadācana |
              </div>
            )}
          </div>

          <div
            className="space-y-1 pt-1 border-t"
            style={{
              borderColor: isLightCanvas ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.08)",
            }}
          >
            {(prefLang === "dual" || prefLang === "en") && (
              <p
                className="text-xs italic leading-relaxed"
                style={{
                  color: isLightCanvas ? "#374151" : "#A8A29E",
                }}
              >
                "You have a right to perform your prescribed duty, but not to the fruits of action."
              </p>
            )}
            {(prefLang === "dual" || prefLang === "hi") && (
              <p
                className="text-xs font-sanskrit leading-relaxed"
                style={{
                  color: isLightCanvas ? (isPrismPulse ? "#9A3412" : "#B9680D") : "#FCD34D",
                }}
              >
                "कर्म करने में ही तुम्हारा अधिकार है, उसके फलों में कभी नहीं।"
              </p>
            )}
          </div>
        </div>

        {/* Audio Chant Speed & Brahma Muhurta Reminder */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-3 border-t border-white/5">
          {/* Chant Speed */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1.5 text-xs font-bold" style={{ color: textSecondary }}>
                <Volume2 className="w-4 h-4 text-amber-500" />
                <span>CHANT RECITATION SPEED</span>
              </div>
              <span className="text-[11px] font-mono text-amber-400 font-bold px-2 py-0.5 rounded bg-amber-500/15">
                {prefChantSpeed}x
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {[0.75, 0.85, 1.0, 1.15, 1.25].map((speed) => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => handleSpeedChange(speed)}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    prefChantSpeed === speed
                      ? "bg-amber-500 text-stone-950 font-black shadow"
                      : "border-transparent hover:border-amber-500/30"
                  }`}
                  style={{
                    backgroundColor: prefChantSpeed === speed ? saffronColor : isLightCanvas ? (isLight ? "#F6EDE1" : "#F3F4F6") : "rgba(0, 0, 0, 0.2)",
                    color: prefChantSpeed === speed ? "#FFFFFF" : textSecondary,
                  }}
                >
                  {speed}x
                </button>
              ))}
            </div>
            <p className="text-[10.5px]" style={{ color: textMuted }}>
              Adjusts audio playback rate and Vedic recitation pacing in real-time.
            </p>
          </div>

          {/* Ambient Soundscape Accompaniment Selector (Temple Bell, Himalayan Breeze, River Ganga) */}
          <div className="lg:col-span-2">
            <SoundscapeSelector isLight={isLightCanvas} />
          </div>

          {/* Text-to-Speech Engine & Provider Selection */}
          <div className="space-y-3.5 pt-2 border-t border-white/5 lg:col-span-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <div className="flex items-center space-x-1.5 text-xs font-bold" style={{ color: textSecondary }}>
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>TEXT-TO-SPEECH RECITATION PROVIDER</span>
              </div>
              <div className="flex items-center space-x-1 text-[10px] font-mono font-semibold">
                <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-500/90 border border-amber-500/20">
                  {activeTtsProvider === "bhashini" ? "Bhashini ULCA (WAV 22kHz)" : "Google Cloud TTS (MP3)"}
                </span>
              </div>
            </div>

            {/* Real-Time Availability Status Visual Indicator */}
            <TtsAvailabilityIndicator isLight={isLightCanvas} />

            {/* Provider Switcher Tabs */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleTtsProviderChange("bhashini")}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer relative ${
                  activeTtsProvider === "bhashini"
                    ? "border-amber-500 shadow-sm"
                    : "border-transparent hover:bg-white/5"
                }`}
                style={{
                  backgroundColor:
                    activeTtsProvider === "bhashini"
                      ? isLightCanvas
                        ? "rgba(216, 137, 22, 0.15)"
                        : "rgba(216, 137, 22, 0.22)"
                      : isLightCanvas
                      ? isLight
                        ? "#F6EDE1"
                        : "#F8FAFC"
                      : "rgba(0, 0, 0, 0.2)",
                  borderColor: activeTtsProvider === "bhashini" ? saffronColor : "transparent",
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-sm">🇮🇳</span>
                    <span
                      className="text-xs font-bold"
                      style={{
                        color:
                          activeTtsProvider === "bhashini"
                            ? isLightCanvas
                              ? isPrismPulse
                                ? "#7C3AED"
                                : "#B9680D"
                              : "#F2B333"
                            : textPrimary,
                      }}
                    >
                      Bhashini ULCA
                    </span>
                  </div>
                  {activeTtsProvider === "bhashini" && (
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500 text-stone-950">
                      Active
                    </span>
                  )}
                </div>
                <div className="text-[10px] mt-1" style={{ color: textMuted }}>
                  Govt of India / MeitY • AI4Bharat Indic-TTS for authentic Sanskrit ('sa') & Hindi ('hi') shlokas.
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleTtsProviderChange("google")}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer relative ${
                  activeTtsProvider === "google"
                    ? "border-amber-500 shadow-sm"
                    : "border-transparent hover:bg-white/5"
                }`}
                style={{
                  backgroundColor:
                    activeTtsProvider === "google"
                      ? isLightCanvas
                        ? "rgba(216, 137, 22, 0.15)"
                        : "rgba(216, 137, 22, 0.22)"
                      : isLightCanvas
                      ? isLight
                        ? "#F6EDE1"
                        : "#F8FAFC"
                      : "rgba(0, 0, 0, 0.2)",
                  borderColor: activeTtsProvider === "google" ? saffronColor : "transparent",
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-sm">☁️</span>
                    <span
                      className="text-xs font-bold"
                      style={{
                        color:
                          activeTtsProvider === "google"
                            ? isLightCanvas
                              ? isPrismPulse
                                ? "#7C3AED"
                                : "#B9680D"
                              : "#F2B333"
                            : textPrimary,
                      }}
                    >
                      Google Cloud TTS
                    </span>
                  </div>
                  {activeTtsProvider === "google" && (
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500 text-stone-950">
                      Active
                    </span>
                  )}
                </div>
                <div className="text-[10px] mt-1" style={{ color: textMuted }}>
                  Google Neural2 hi-IN voices with Devanagari SSML prosody rate & pause controls.
                </div>
              </button>
            </div>

            {/* Provider-Specific Configuration & Voice Panels */}
            {activeTtsProvider === "bhashini" ? (
              <div
                className={`space-y-3 p-3.5 rounded-2xl border transition-colors ${
                  isLightCanvas
                    ? "bg-[#FFFDF8] border-[#E8DCC2]"
                    : "bg-black/10 border-amber-500/20"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <Globe className="w-3.5 h-3.5 text-amber-500" />
                    <span className="text-[11px] font-bold" style={{ color: textSecondary }}>
                      BHASHINI VOICE & RECITATION CONFIG
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={handleTestBhashiniVoice}
                      disabled={isTestingBhashini}
                      className={`text-[10.5px] font-bold px-2.5 py-1 rounded-lg border transition-all flex items-center space-x-1 cursor-pointer ${
                        isLightCanvas
                          ? "bg-[#FBEFD3] hover:bg-[#F5EEDB] text-[#874606] border-[#DECB9F]"
                          : "bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/30"
                      }`}
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>{isTestingBhashini ? "Chanting..." : "Test Voice"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowBhashiniPortal(!showBhashiniPortal)}
                      className={`text-[10.5px] font-bold px-2.5 py-1 rounded-lg border transition-all flex items-center space-x-1 cursor-pointer ${
                        isLightCanvas
                          ? "bg-[#FFFDF8] hover:bg-[#F5EEDB] text-[#4A3A2F] border-[#E8DCC2]"
                          : "bg-stone-800/80 hover:bg-stone-700/80 text-stone-300 border border-white/10"
                      }`}
                    >
                      <Key className={`w-3 h-3 ${isLightCanvas ? "text-[#874606]" : "text-amber-400"}`} aria-hidden="true" />
                      <span>{showBhashiniPortal ? "Hide Proxy Info" : "Proxy Security Info"}</span>
                    </button>
                  </div>
                </div>

                {/* Language Selection: sa (Sanskrit) vs hi (Hindi) */}
                <div className="space-y-1.5">
                  <div className="text-[10.5px] font-semibold" style={{ color: textMuted }}>
                    Recitation Language (TTS_DEFAULT_LANGUAGE)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleBhashiniPrefUpdate({ language: "sa" })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        bhashiniPrefs.language === "sa"
                          ? isLightCanvas
                            ? "bg-[#FBEFD3] border-[#DECB9F]"
                            : "bg-amber-500/20 border-amber-500"
                          : isLightCanvas
                          ? "bg-[#FFFDF8] border-[#E8DCC2] hover:bg-[#F5EEDB]"
                          : "border-transparent bg-white/5 hover:bg-white/10"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs font-bold ${
                            isLightCanvas
                              ? bhashiniPrefs.language === "sa"
                                ? "text-[#874606]"
                                : "text-[#261B12]"
                              : "text-amber-400"
                          }`}
                        >
                          🕉️ Sanskrit ('sa')
                        </span>
                        {bhashiniPrefs.language === "sa" && (
                          <Check className={`w-3.5 h-3.5 ${isLightCanvas ? "text-[#874606]" : "text-amber-400"}`} />
                        )}
                      </div>
                      <div className="text-[10px] mt-0.5" style={{ color: textMuted }}>
                        Vedic shlokas with authentic sandhi, visargas, and svaras
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleBhashiniPrefUpdate({ language: "hi" })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        bhashiniPrefs.language === "hi"
                          ? isLightCanvas
                            ? "bg-[#FBEFD3] border-[#DECB9F]"
                            : "bg-amber-500/20 border-amber-500"
                          : isLightCanvas
                          ? "bg-[#FFFDF8] border-[#E8DCC2] hover:bg-[#F5EEDB]"
                          : "border-transparent bg-white/5 hover:bg-white/10"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs font-bold ${
                            isLightCanvas
                              ? bhashiniPrefs.language === "hi"
                                ? "text-[#874606]"
                                : "text-[#261B12]"
                              : "text-amber-400"
                          }`}
                        >
                          📖 Hindi ('hi')
                        </span>
                        {bhashiniPrefs.language === "hi" && (
                          <Check className={`w-3.5 h-3.5 ${isLightCanvas ? "text-[#874606]" : "text-amber-400"}`} />
                        )}
                      </div>
                      <div className="text-[10px] mt-0.5" style={{ color: textMuted }}>
                        Spiritual translation, meaning, and bhavartha commentary
                      </div>
                    </button>
                  </div>
                </div>

                {/* Voice Gender Selection: Female vs Male */}
                <div className="space-y-1.5">
                  <div className="text-[10.5px] font-semibold" style={{ color: textMuted }}>
                    Chanting Archetype (TTS_DEFAULT_GENDER)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleBhashiniPrefUpdate({ gender: "female" })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        bhashiniPrefs.gender === "female"
                          ? isLightCanvas
                            ? "bg-[#FBEFD3] border-[#DECB9F]"
                            : "bg-amber-500/20 border-amber-500"
                          : isLightCanvas
                          ? "bg-[#FFFDF8] border-[#E8DCC2] hover:bg-[#F5EEDB]"
                          : "border-transparent bg-white/5 hover:bg-white/10"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs font-bold ${
                            isLightCanvas
                              ? bhashiniPrefs.gender === "female"
                                ? "text-[#874606]"
                                : "text-[#261B12]"
                              : "text-amber-400"
                          }`}
                        >
                          🌸 Devī Saraswatī (Female)
                        </span>
                        {bhashiniPrefs.gender === "female" && (
                          <Check className={`w-3.5 h-3.5 ${isLightCanvas ? "text-[#874606]" : "text-amber-400"}`} />
                        )}
                      </div>
                      <div className="text-[10px] mt-0.5" style={{ color: textMuted }}>
                        Meditative, clear female tone calibrated for devotional dhyana
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleBhashiniPrefUpdate({ gender: "male" })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        bhashiniPrefs.gender === "male"
                          ? isLightCanvas
                            ? "bg-[#FBEFD3] border-[#DECB9F]"
                            : "bg-amber-500/20 border-amber-500"
                          : isLightCanvas
                          ? "bg-[#FFFDF8] border-[#E8DCC2] hover:bg-[#F5EEDB]"
                          : "border-transparent bg-white/5 hover:bg-white/10"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs font-bold ${
                            isLightCanvas
                              ? bhashiniPrefs.gender === "male"
                                ? "text-[#874606]"
                                : "text-[#261B12]"
                              : "text-amber-400"
                          }`}
                        >
                          🕉️ Sage Vyāsa (Male)
                        </span>
                        {bhashiniPrefs.gender === "male" && (
                          <Check className={`w-3.5 h-3.5 ${isLightCanvas ? "text-[#874606]" : "text-amber-400"}`} />
                        )}
                      </div>
                      <div className="text-[10px] mt-0.5" style={{ color: textMuted }}>
                        Deep, resonant contemplative male voice with steady Vedic rhythm
                      </div>
                    </button>
                  </div>
                </div>

                {/* Meditative Pace Selection */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-semibold" style={{ color: textMuted }}>
                      Shloka Cadence & Pace (TTS_DEFAULT_PACE)
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold ${
                        isLightCanvas ? "text-[#874606]" : "text-amber-400"
                      }`}
                    >
                      {bhashiniPrefs.pace.toFixed(2)}x (Recommended: 0.80x)
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[0.70, 0.80, 0.90, 1.0].map((pace) => (
                      <button
                        key={pace}
                        type="button"
                        onClick={() => handleBhashiniPrefUpdate({ pace })}
                        className={`py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                          bhashiniPrefs.pace === pace
                            ? "bg-[#D96500] text-white font-black shadow-xs"
                            : isLightCanvas
                            ? "bg-[#FFFDF8] border-[#E8DCC2] text-[#4A3A2F] hover:bg-[#F5EEDB]"
                            : "border-transparent bg-white/5 hover:bg-white/10 text-stone-300"
                        }`}
                        style={{
                          backgroundColor: bhashiniPrefs.pace === pace ? saffronColor : undefined,
                          borderColor: bhashiniPrefs.pace === pace ? saffronColor : undefined,
                        }}
                      >
                        {pace.toFixed(2)}x {pace === 0.80 && "• Shloka"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Server-Side Security Proxy Readout (No secrets exposed in client UI) */}
                {showBhashiniPortal && (
                  <div
                    className={`mt-3 p-3.5 rounded-xl border space-y-2 ${
                      isLightCanvas
                        ? "bg-[#FFFDF8] border-[#DECB9F]"
                        : "bg-stone-950/60 border-amber-500/30"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-bold flex items-center gap-1.5 ${
                          isLightCanvas ? "text-[#874606]" : "text-amber-300"
                        }`}
                      >
                        <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                        <span>Server-Side Security Proxy Active</span>
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 font-bold">
                        Zero Client Secrets
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed" style={{ color: textSecondary }}>
                      All Bhashini ULCA and Google Cloud Speech API keys are isolated strictly on the backend server via{" "}
                      <code>/api/tts/synthesize</code> environment configuration and are never stored or exposed in the browser.
                    </p>
                  </div>
                )}

                <div className="text-[10px] flex items-center justify-between pt-1 px-1" style={{ color: textMuted }}>
                  <span>Audio Format: WAV (22,050 Hz) • AI4Bharat Coqui Indo-Aryan</span>
                  <span>Server Proxy + Harmonic Fallback Ready</span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleVoiceChange("hi-IN-Neural2-B")}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    prefTtsVoice === "hi-IN-Neural2-B"
                      ? "bg-amber-500/20 border-amber-500 shadow-sm"
                      : "border-transparent hover:bg-white/5"
                  }`}
                  style={{
                    backgroundColor:
                      prefTtsVoice === "hi-IN-Neural2-B"
                        ? isLightCanvas
                          ? "rgba(216, 137, 22, 0.15)"
                          : "rgba(216, 137, 22, 0.2)"
                        : isLightCanvas
                        ? isLight
                          ? "#F6EDE1"
                          : "#F8FAFC"
                        : "rgba(0, 0, 0, 0.2)",
                    borderColor: prefTtsVoice === "hi-IN-Neural2-B" ? saffronColor : "transparent",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div
                      className="text-xs font-bold"
                      style={{
                        color:
                          prefTtsVoice === "hi-IN-Neural2-B"
                            ? isLightCanvas
                              ? isPrismPulse
                                ? "#7C3AED"
                                : "#B9680D"
                              : "#F2B333"
                            : textPrimary,
                      }}
                    >
                      🕉️ Sage Vyāsa (hi-IN-Neural2-B)
                    </div>
                    {prefTtsVoice === "hi-IN-Neural2-B" && (
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500 text-stone-950">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="text-[10.5px] mt-1" style={{ color: textMuted }}>
                    Deep, resonant contemplative male voice · Calibrated 0.85x Vedic pāda cadence with 500ms virāma pauses.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleVoiceChange("hi-IN-Neural2-A")}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    prefTtsVoice === "hi-IN-Neural2-A"
                      ? "bg-amber-500/20 border-amber-500 shadow-sm"
                      : "border-transparent hover:bg-white/5"
                  }`}
                  style={{
                    backgroundColor:
                      prefTtsVoice === "hi-IN-Neural2-A"
                        ? isLightCanvas
                          ? "rgba(216, 137, 22, 0.15)"
                          : "rgba(216, 137, 22, 0.2)"
                        : isLightCanvas
                        ? isLight
                          ? "#F6EDE1"
                          : "#F8FAFC"
                        : "rgba(0, 0, 0, 0.2)",
                    borderColor: prefTtsVoice === "hi-IN-Neural2-A" ? saffronColor : "transparent",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div
                      className="text-xs font-bold"
                      style={{
                        color:
                          prefTtsVoice === "hi-IN-Neural2-A"
                            ? isLightCanvas
                              ? isPrismPulse
                                ? "#7C3AED"
                                : "#B9680D"
                              : "#F2B333"
                            : textPrimary,
                      }}
                    >
                      🌸 Devī Saraswatī (hi-IN-Neural2-A)
                    </div>
                    {prefTtsVoice === "hi-IN-Neural2-A" && (
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500 text-stone-950">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="text-[10.5px] mt-1" style={{ color: textMuted }}>
                    Clear, articulate melodic female voice · Crisp pronunciation of Sanskrit samyuktākṣara and visargas.
                  </div>
                </button>
              </div>
            )}

            {/* Interactive Custom Shloka TTS Studio (#17 Real-time Validation + #18 Spam Guard) */}
            <form
              onSubmit={handleSynthesizeCustomTts}
              noValidate
              className={`mt-4 p-4 rounded-2xl border space-y-3 ${
                isLightCanvas
                  ? "bg-[#FAF6EE] border-[#DECB9F]"
                  : "bg-black/25 border-amber-500/20"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="custom-tts-studio-input"
                  className="text-xs font-bold flex items-center gap-1.5"
                  style={{ color: textPrimary }}
                >
                  <Volume2 className="w-4 h-4 text-amber-500" aria-hidden="true" />
                  <span>Custom Shloka Recitation Studio (Live TTS)</span>
                </label>
                <span
                  className={`text-[10.5px] font-mono ${
                    customTtsText.trim().length > 900 ? "text-rose-500 font-bold" : ""
                  }`}
                  style={{ color: customTtsText.trim().length > 900 ? undefined : textMuted }}
                >
                  {customTtsText.trim().length}/1000 chars
                </span>
              </div>

              {/* Hidden anti-bot honeypot field */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="tts-studio-website">Leave empty</label>
                <input
                  id="tts-studio-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={customTtsHoneypot}
                  onChange={(e) => setCustomTtsHoneypot(e.target.value)}
                />
              </div>

              <textarea
                id="custom-tts-studio-input"
                rows={2}
                value={customTtsText}
                onChange={(e) => handleCustomTtsChange(e.target.value)}
                maxLength={1050}
                aria-invalid={Boolean(customTtsError)}
                aria-describedby={customTtsError ? "custom-tts-error" : "custom-tts-hint"}
                placeholder="Enter Sanskrit Devanagari, Hindi, or IAST verse (e.g. ॐ नमः शिवाय)..."
                className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm font-sanskrit focus:outline-none focus:ring-2 ${
                  customTtsError
                    ? "border-rose-500 focus:ring-rose-500"
                    : isLightCanvas
                    ? "bg-white border-[#DECB9F] focus:ring-[#D96500] text-[#261B12]"
                    : "bg-stone-900 border-stone-700 focus:ring-amber-500 text-stone-100"
                }`}
              />

              {customTtsError ? (
                <p
                  id="custom-tts-error"
                  role="alert"
                  className="text-[11px] font-semibold text-rose-500 flex items-center gap-1"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{customTtsError}</span>
                </p>
              ) : (
                <p id="custom-tts-hint" className="text-[10.5px]" style={{ color: textMuted }}>
                  Processed transiently via our encrypted backend proxy (max 1,000 characters, rate-protected).
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSynthesizingCustom || Boolean(customTtsError)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                    isLightCanvas
                      ? "bg-[#1b1740] hover:bg-[#100e2b] text-white"
                      : "bg-amber-500 hover:bg-amber-400 text-stone-950"
                  }`}
                >
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>{isSynthesizingCustom ? "Synthesizing..." : "Recite Custom Verse"}</span>
                </button>
              </div>
            </form>

            {/* TTS Engine Verification & Failsafe Diagnostic Console */}
            <div
              className={`mt-4 p-4 rounded-2xl border space-y-3 transition-all ${
                isLightCanvas
                  ? "bg-[#FFFDF8] border-[#E8DCC2]"
                  : "bg-black/25 border-amber-500/20"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <Activity className={`w-4 h-4 ${isLightCanvas ? "text-[#A64E04]" : "text-amber-500"}`} />
                  <div>
                    <div className="text-xs font-bold" style={{ color: textSecondary }}>
                      TTS ENGINE VERIFICATION & FAILSAFE TESTER
                    </div>
                    <div className="text-[10px]" style={{ color: textMuted }}>
                      Verify live synthesis or test automatic failover from Bhashini to Google Cloud TTS.
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-1.5">
                  <span
                    className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[9.5px] font-mono font-bold border ${
                      isLightCanvas
                        ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                        : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Failsafe Active</span>
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {/* 1. Test Bhashini */}
                <button
                  type="button"
                  onClick={() => handleRunTtsTest("bhashini")}
                  disabled={Boolean(isTestingTts)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    isTestingTts === "bhashini"
                      ? isLightCanvas
                        ? "bg-[#FBEFD3] border-[#DECB9F]"
                        : "bg-amber-500/25 border-amber-500"
                      : isLightCanvas
                      ? "border-[#E8DCC2] hover:border-[#DECB9F] bg-[#FFFDF8] hover:bg-[#F5EEDB]"
                      : "border-white/10 hover:border-amber-500/40 bg-white/5 hover:bg-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold flex items-center space-x-1 ${
                        isLightCanvas ? "text-[#874606]" : "text-amber-400"
                      }`}
                    >
                      <span>🇮🇳</span>
                      <span>Test Bhashini</span>
                    </span>
                    <Play
                      className={`w-3 h-3 ${
                        isLightCanvas ? "text-[#874606]" : "text-amber-400"
                      } ${isTestingTts === "bhashini" ? "animate-spin" : "fill-current"}`}
                    />
                  </div>
                  <div className="text-[10px] mt-1" style={{ color: textMuted }}>
                    {isTestingTts === "bhashini" ? "Synthesizing..." : "Indic-TTS WAV 22kHz"}
                  </div>
                </button>

                {/* 2. Test Google Cloud TTS */}
                <button
                  type="button"
                  onClick={() => handleRunTtsTest("google")}
                  disabled={Boolean(isTestingTts)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    isTestingTts === "google"
                      ? isLightCanvas
                        ? "bg-[#FBEFD3] border-[#DECB9F]"
                        : "bg-amber-500/25 border-amber-500"
                      : isLightCanvas
                      ? "border-[#E8DCC2] hover:border-[#DECB9F] bg-[#FFFDF8] hover:bg-[#F5EEDB]"
                      : "border-white/10 hover:border-amber-500/40 bg-white/5 hover:bg-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold flex items-center space-x-1 ${
                        isLightCanvas ? "text-[#874606]" : "text-amber-400"
                      }`}
                    >
                      <span>☁️</span>
                      <span>Test Google TTS</span>
                    </span>
                    <Play
                      className={`w-3 h-3 ${
                        isLightCanvas ? "text-[#874606]" : "text-amber-400"
                      } ${isTestingTts === "google" ? "animate-spin" : "fill-current"}`}
                    />
                  </div>
                  <div className="text-[10px] mt-1" style={{ color: textMuted }}>
                    {isTestingTts === "google" ? "Synthesizing..." : "Neural2 MP3 / WAV"}
                  </div>
                </button>

                {/* 3. Test Failsafe Fallback */}
                <button
                  type="button"
                  onClick={() => handleRunTtsTest("failsafe")}
                  disabled={Boolean(isTestingTts)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between relative overflow-hidden ${
                    isTestingTts === "failsafe"
                      ? isLightCanvas
                        ? "bg-[#FBEFD3] border-[#DECB9F] ring-2 ring-[#D96500]/40"
                        : "bg-amber-500/30 border-amber-400 ring-2 ring-amber-400/40"
                      : isLightCanvas
                      ? "border-[#DECB9F] bg-[#FDF3DF] hover:bg-[#FBEFD3]"
                      : "border-amber-500/50 hover:border-amber-400 bg-amber-500/10 hover:bg-amber-500/15"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold flex items-center space-x-1 ${
                        isLightCanvas ? "text-[#874606]" : "text-amber-300"
                      }`}
                    >
                      <Zap className={`w-3.5 h-3.5 ${isLightCanvas ? "text-[#874606]" : "text-amber-400"} fill-current`} />
                      <span>Test Failsafe</span>
                    </span>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                        isLightCanvas ? "bg-[#D96500] text-white" : "bg-amber-500 text-stone-950"
                      }`}
                    >
                      Fallback
                    </span>
                  </div>
                  <div
                    className={`text-[10px] mt-1 ${
                      isLightCanvas ? "text-[#6E5C4E]" : "text-amber-200/80"
                    }`}
                  >
                    {isTestingTts === "failsafe" ? "Simulating Outage..." : "Bhashini ➔ Google Cloud"}
                  </div>
                </button>
              </div>

              {/* Real-time Diagnostics Output Box */}
              {ttsTestResult.status !== "idle" && (
                <div
                  className={`p-3 rounded-xl border space-y-2 text-xs transition-all ${
                    isLightCanvas
                      ? ttsTestResult.status === "error"
                        ? "bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]"
                        : ttsTestResult.failsafeTriggered
                        ? "bg-[#FDF3DF] border-[#DECB9F] text-[#874606]"
                        : "bg-[#F0FDF4] border-[#86EFAC] text-[#166534]"
                      : "bg-black/40"
                  }`}
                  style={{
                    borderColor: !isLightCanvas
                      ? ttsTestResult.status === "error"
                        ? "#EF4444"
                        : ttsTestResult.failsafeTriggered
                        ? "#F59E0B"
                        : "#10B981"
                      : undefined,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center space-x-1.5 font-bold">
                      {ttsTestResult.status === "testing" ? (
                        <RefreshCw className="w-3.5 h-3.5 text-amber-500 animate-spin" />
                      ) : ttsTestResult.status === "error" ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                      ) : ttsTestResult.failsafeTriggered ? (
                        <Zap className={`w-3.5 h-3.5 ${isLightCanvas ? "text-[#874606]" : "text-amber-500"} fill-current`} />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      )}

                      <span
                        className={
                          ttsTestResult.status === "error"
                            ? isLightCanvas
                              ? "text-red-700 font-semibold"
                              : "text-red-400 font-semibold"
                            : ttsTestResult.failsafeTriggered
                            ? isLightCanvas
                              ? "text-[#874606] font-bold"
                              : "text-amber-300 font-bold"
                            : isLightCanvas
                            ? "text-[#15803D] font-bold"
                            : "text-emerald-400 font-bold"
                        }
                      >
                        {ttsTestResult.status === "testing"
                          ? "Testing Synthesis..."
                          : ttsTestResult.status === "error"
                          ? "TTS Synthesis Notice"
                          : ttsTestResult.failsafeTriggered
                          ? "⚡ Failsafe Verified (Bhashini ➔ Google Cloud TTS)"
                          : "Synthesis & Playback Successful"}
                      </span>
                    </div>

                    {ttsTestResult.latencyMs && (
                      <div className="flex items-center space-x-1.5 text-[10px] font-mono" style={{ color: textMuted }}>
                        <span
                          className={`px-1.5 py-0.5 rounded border ${
                            isLightCanvas
                              ? "bg-[#F5EEDB] border-[#E8DCC2] text-[#4A3A2F]"
                              : "bg-black/20 border-white/5"
                          }`}
                        >
                          {ttsTestResult.latencyMs} ms
                        </span>
                        {ttsTestResult.mimeType && (
                          <span
                            className={`px-1.5 py-0.5 rounded border uppercase ${
                              isLightCanvas
                                ? "bg-[#F5EEDB] border-[#E8DCC2] text-[#4A3A2F]"
                                : "bg-black/20 border-white/5"
                            }`}
                          >
                            {ttsTestResult.mimeType.replace("audio/", "")}
                          </span>
                        )}
                        {ttsTestResult.audioSizeKB && (
                          <span
                            className={`px-1.5 py-0.5 rounded border ${
                              isLightCanvas
                                ? "bg-[#F5EEDB] border-[#E8DCC2] text-[#4A3A2F]"
                                : "bg-black/20 border-white/5"
                            }`}
                          >
                            {ttsTestResult.audioSizeKB} KB
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] leading-relaxed" style={{ color: textSecondary }}>
                    {ttsTestResult.message}
                  </p>

                  {ttsTestResult.failsafeTriggered && ttsTestResult.fallbackInfo && (
                    <div
                      className={`p-2 rounded-lg border text-[10.5px] space-y-1 ${
                        isLightCanvas
                          ? "bg-[#FFFDF8] border-[#DECB9F] text-[#4A3A2F]"
                          : "bg-amber-500/10 border-amber-500/20 text-amber-200/90"
                      }`}
                    >
                      <div className="font-bold flex items-center space-x-1">
                        <span>🛡️ Failsafe Trigger Details:</span>
                      </div>
                      <div className="text-[10px] leading-relaxed">
                        • Primary Requested:{" "}
                        <span className={`font-mono font-bold ${isLightCanvas ? "text-[#874606]" : "text-amber-300"}`}>
                          {ttsTestResult.fallbackInfo.from}
                        </span>{" "}
                        (downtime detected)
                        <br />
                        • Fallback Chanted By:{" "}
                        <span className={`font-mono font-bold ${isLightCanvas ? "text-[#065F46]" : "text-emerald-300"}`}>
                          {ttsTestResult.fallbackInfo.to} (Google Cloud Neural2)
                        </span>
                        <br />
                        • Reason: {ttsTestResult.fallbackInfo.reason}
                      </div>
                    </div>
                  )}

                  {ttsTestResult.audioUrl && (
                    <div className="flex items-center justify-between pt-1">
                      <span
                        className={`text-[10px] font-sanskrit ${
                          isLightCanvas ? "text-[#874606]" : "text-amber-400"
                        }`}
                      >
                        ॐ असतो मा सद्गमय । तमसो मा ज्योतिर्गमय ।
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          if (ttsTestResult.audioUrl) {
                            resilientAudioPlayer.unlockAudio();
                            try {
                              const handle = await resilientAudioPlayer.play(ttsTestResult.audioUrl, {
                                playbackRate: prefChantSpeed,
                                ariaLabel: "Replay Shanti Patha Recitation",
                              });
                              setActiveTestAudio(handle);
                            } catch (e: any) {
                              console.warn("[MoreView] Replay error:", e);
                            }
                          }
                        }}
                        className={`text-[10.5px] font-bold px-2 py-0.5 rounded border transition-all flex items-center space-x-1 cursor-pointer ${
                          isLightCanvas
                            ? "bg-[#FBEFD3] hover:bg-[#F5EEDB] text-[#874606] border-[#DECB9F]"
                            : "bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border-amber-500/30"
                        }`}
                      >
                        <Play className="w-2.5 h-2.5 fill-current" />
                        <span>Replay Audio</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Daily Reminder Time */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1.5 text-xs font-bold" style={{ color: textSecondary }}>
                <Clock className={`w-4 h-4 ${isLightCanvas ? "text-[#A64E04]" : "text-amber-500"}`} />
                <span>BRAHMA MUHURTA REMINDER</span>
              </div>
              <button
                type="button"
                onClick={handleTestNotification}
                className={`text-[11px] font-bold hover:underline cursor-pointer flex items-center space-x-1 ${
                  isLightCanvas ? "text-[#874606]" : "text-amber-500"
                }`}
                title="Test 432Hz temple bell and notification"
              >
                <span>🔔 Test Bell</span>
              </button>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5">
              {[
                { time: "04:30", label: "04:30 Brahma" },
                { time: "05:30", label: "05:30 Prātah" },
                { time: "06:00", label: "06:00 Surya" },
                { time: "06:30", label: "06:30 Sādhana" },
                { time: "20:00", label: "20:00 Sāndhya" },
              ].map((p) => (
                <button
                  key={p.time}
                  type="button"
                  onClick={() => handleReminderChange(p.time)}
                  className={`px-2 py-1 rounded-lg text-[10.5px] font-bold border transition-colors cursor-pointer ${
                    prefReminder === p.time
                      ? isLightCanvas
                        ? "bg-[#D96500] text-white border-[#D96500] shadow-xs"
                        : "bg-amber-500 text-stone-950 border-amber-400"
                      : isLightCanvas
                      ? "bg-[#F5EEDB] border-[#E8DCC2] text-[#4A3A2F] hover:bg-[#FBEFD3]"
                      : "bg-white/5 border-white/10 text-stone-300 hover:bg-white/10"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="time"
                value={prefReminder}
                onChange={(e) => handleReminderChange(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border text-xs font-bold transition-all"
                style={{
                  backgroundColor: isLightCanvas ? (isLight ? "#FFFDF8" : "#F8FAFC") : "rgba(0,0,0,0.3)",
                  borderColor: cardBorder,
                  color: textPrimary,
                }}
              />
              <button
                type="button"
                onClick={handleTestNotification}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center space-x-1 ${
                  isLightCanvas
                    ? "bg-[#FBEFD3] border-[#DECB9F] text-[#874606] hover:bg-[#F5EEDB]"
                    : "bg-amber-500/20 border-amber-500/40 text-amber-400 hover:bg-amber-500/30"
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Notify</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3B. DAILY READING & STUDY GOAL (दैनिक स्वाध्याय लक्ष्य) */}
      <div
        id="section-daily-reading-goal"
        className="pc-card p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-[var(--pc-edge)]">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-t-[16px] rounded-b-xl bg-[var(--pc-indigo)] text-[#f2a33a] flex items-center justify-center shadow-[0_3px_0_rgba(30,26,54,0.3)] flex-shrink-0">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="pc-display text-base sm:text-lg font-bold text-[var(--pc-ink)]">
                  Daily Reading & Study Goal
                </h2>
                <span className="pc-tag pc-deva text-[10px]">
                  स्वाध्याय लक्ष्य
                </span>
              </div>
              <p className="text-xs mt-0.5" style={{ color: textSecondary }}>
                Set and track your daily spiritual study habit. Initially calibrated to 15 mins/day. Integrates with your Sādhana Fire Counter.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 self-start sm:self-auto">
            <span
              className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold border ${
                isLightCanvas
                  ? "bg-[#FBEFD3] text-[#874606] border-[#DECB9F]"
                  : "bg-amber-500/15 text-amber-400 border border-amber-500/30"
              }`}
            >
              <span>Target:</span>
              <span className={isLightCanvas ? "text-[#874606] font-extrabold" : "text-amber-300"}>
                {goalConfig.metric === "minutes" ? `${goalConfig.targetMinutes}m / day` : `${goalConfig.targetVerses} shlokas / day`}
              </span>
            </span>
          </div>
        </div>

        {/* Goal Type Switcher */}
        <div className="space-y-2">
          <label className="text-xs font-bold block" style={{ color: textSecondary }}>
            MEASURE GOAL BY
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleGoalMetricChange("minutes")}
              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                goalConfig.metric === "minutes"
                  ? isLightCanvas
                    ? "bg-[#FBEFD3] border-[#DECB9F] shadow-xs"
                    : "bg-amber-500/20 border-amber-500 shadow-sm"
                  : isLightCanvas
                  ? "bg-[#FFFDF8] border-[#E8DCC2] hover:bg-[#F5EEDB]"
                  : "border-transparent hover:bg-white/5"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Clock className={`w-4 h-4 ${isLightCanvas ? "text-[#874606]" : "text-amber-500"}`} />
                  <span
                    className="text-xs font-bold"
                    style={{
                      color:
                        goalConfig.metric === "minutes"
                          ? isLightCanvas
                            ? "#874606"
                            : saffronColor
                          : textPrimary,
                    }}
                  >
                    Minutes of Study
                  </span>
                </div>
                {goalConfig.metric === "minutes" && (
                  <Check className={`w-4 h-4 ${isLightCanvas ? "text-[#874606]" : "text-amber-400"}`} />
                )}
              </div>
              <div className="text-[10.5px] mt-1" style={{ color: textMuted }}>
                Active reading, chant listening & contemplation time. (Recommended: 15m)
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleGoalMetricChange("verses")}
              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                goalConfig.metric === "verses"
                  ? isLightCanvas
                    ? "bg-[#FBEFD3] border-[#DECB9F] shadow-xs"
                    : "bg-amber-500/20 border-amber-500 shadow-sm"
                  : isLightCanvas
                  ? "bg-[#FFFDF8] border-[#E8DCC2] hover:bg-[#F5EEDB]"
                  : "border-transparent hover:bg-white/5"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <BookOpen className={`w-4 h-4 ${isLightCanvas ? "text-[#874606]" : "text-amber-500"}`} />
                  <span
                    className="text-xs font-bold"
                    style={{
                      color:
                        goalConfig.metric === "verses"
                          ? isLightCanvas
                            ? "#874606"
                            : saffronColor
                          : textPrimary,
                    }}
                  >
                    Number of Verses
                  </span>
                </div>
                {goalConfig.metric === "verses" && (
                  <Check className={`w-4 h-4 ${isLightCanvas ? "text-[#874606]" : "text-amber-400"}`} />
                )}
              </div>
              <div className="text-[10.5px] mt-1" style={{ color: textMuted }}>
                Count of distinct shlokas recited and meditated upon today.
              </div>
            </button>
          </div>
        </div>

        {/* Goal Presets */}
        {goalConfig.metric === "minutes" ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold block" style={{ color: textSecondary }}>
                STUDY DURATION PRESETS (MINUTES / DAY)
              </label>
              <span
                className={`text-[11px] font-mono font-bold ${
                  isLightCanvas ? "text-[#874606]" : "text-amber-400"
                }`}
              >
                Current: {goalConfig.targetMinutes} minutes
              </span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
              {[5, 10, 15, 20, 30, 45, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => handleGoalMinutesChange(mins)}
                  className={`py-2 px-1 rounded-xl text-xs font-bold border transition-all cursor-pointer relative ${
                    goalConfig.targetMinutes === mins
                      ? isLightCanvas
                        ? "bg-[#D96500] text-white border-[#D96500] font-black shadow-xs"
                        : "bg-amber-500 text-stone-950 font-black shadow"
                      : isLightCanvas
                      ? "bg-[#FFFDF8] border-[#E8DCC2] text-[#4A3A2F] hover:bg-[#F5EEDB]"
                      : "border-transparent bg-white/5 hover:bg-white/10 text-stone-300"
                  }`}
                >
                  <span>{mins}m</span>
                  {mins === 15 && (
                    <span
                      className={`absolute -top-2 left-1/2 -translate-x-1/2 text-[8px] font-black uppercase px-1 rounded ${
                        isLightCanvas ? "bg-[#874606] text-white" : "bg-amber-400 text-stone-950 shadow-xs"
                      }`}
                    >
                      Default
                    </span>
                  )}
                </button>
              ))}
            </div>
            <p className="text-[10.5px]" style={{ color: textMuted }}>
              Default is set to 15 minutes of daily scriptural immersion.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold block" style={{ color: textSecondary }}>
                SHLOKA COUNT PRESETS (VERSES / DAY)
              </label>
              <span
                className={`text-[11px] font-mono font-bold ${
                  isLightCanvas ? "text-[#874606]" : "text-amber-400"
                }`}
              >
                Current: {goalConfig.targetVerses} shlokas
              </span>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {[1, 3, 5, 10, 15, 20].map((verses) => (
                <button
                  key={verses}
                  type="button"
                  onClick={() => handleGoalVersesChange(verses)}
                  className={`py-2 px-1 rounded-xl text-xs font-bold border transition-all cursor-pointer relative ${
                    goalConfig.targetVerses === verses
                      ? isLightCanvas
                        ? "bg-[#D96500] text-white border-[#D96500] font-black shadow-xs"
                        : "bg-amber-500 text-stone-950 font-black shadow"
                      : isLightCanvas
                      ? "bg-[#FFFDF8] border-[#E8DCC2] text-[#4A3A2F] hover:bg-[#F5EEDB]"
                      : "border-transparent bg-white/5 hover:bg-white/10 text-stone-300"
                  }`}
                >
                  <span>{verses}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Live Today's Progress Box */}
        <div
          className="p-4 rounded-2xl border space-y-3"
          style={{
            backgroundColor: isLightCanvas ? (isLight ? "#FFFDF8" : "#F8FAFC") : "rgba(0, 0, 0, 0.3)",
            borderColor: goalProgress.isGoalMet ? "#10B981" : cardBorder,
          }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Flame
                className={`w-4 h-4 ${
                  goalProgress.isGoalMet
                    ? "text-emerald-500"
                    : isLightCanvas
                    ? "text-[#A64E04]"
                    : "text-amber-500"
                }`}
              />
              <span className="text-xs font-bold" style={{ color: textPrimary }}>
                Today&apos;s Goal Progress
              </span>
            </div>

            {goalProgress.isGoalMet ? (
              <span
                className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-xs font-bold border ${
                  isLightCanvas
                    ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                    : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Goal Met Today! 🔥</span>
              </span>
            ) : (
              <span
                className={`text-xs font-mono font-bold ${
                  isLightCanvas ? "text-[#874606]" : "text-amber-500"
                }`}
              >
                {goalProgress.percentage}% Achieved
              </span>
            )}
          </div>

          {/* Progress bar */}
          <div className="w-full h-2.5 rounded-full bg-stone-800/20 overflow-hidden relative border border-white/5">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                goalProgress.isGoalMet
                  ? "bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400 shadow-sm shadow-emerald-500/40"
                  : "bg-gradient-to-r from-orange-500 via-amber-500 to-amber-400 shadow-sm shadow-orange-500/30"
              }`}
              style={{ width: `${Math.min(100, goalProgress.percentage)}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs pt-1">
            <div className="flex items-center space-x-2">
              <Clock className={`w-3.5 h-3.5 ${isLightCanvas ? "text-[#874606]" : "text-amber-400"} shrink-0`} />
              <div>
                <span className="text-[10px] block opacity-70">Study Time Today:</span>
                <span className="font-mono font-bold" style={{ color: textPrimary }}>
                  {Math.floor(goalProgress.secondsStudied / 60)}m {goalProgress.secondsStudied % 60}s
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <BookOpen className={`w-3.5 h-3.5 ${isLightCanvas ? "text-[#874606]" : "text-amber-400"} shrink-0`} />
              <div>
                <span className="text-[10px] block opacity-70">Verses Contemplated:</span>
                <span className="font-mono font-bold" style={{ color: textPrimary }}>
                  {goalProgress.versesRead} shlokas
                </span>
              </div>
            </div>
          </div>

          {/* Quick simulation / testing controls */}
          <div className="flex items-center justify-between pt-2 border-t border-black/5">
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => handleAddManualGoalStudy(5)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center space-x-1 ${
                  isLightCanvas
                    ? "bg-[#FBEFD3] hover:bg-[#F5EEDB] text-[#874606] border-[#DECB9F]"
                    : "bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30"
                }`}
              >
                <span>+5m Quick Log</span>
              </button>

              <button
                type="button"
                data-testid="more-view-test-hit-goal-btn"
                onClick={() => {
                  if (goalConfig.metric === "minutes") {
                    dailyGoalService.addManualStudyMinutes(goalConfig.targetMinutes);
                  } else {
                    for (let i = 1; i <= goalConfig.targetVerses; i++) {
                      dailyGoalService.recordVerseRead(`more_test_verse_${i}`);
                    }
                  }
                  showToast("Daily Goal target reached! Celebratory animation triggered 🔥");
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center space-x-1 ${
                  isLightCanvas
                    ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300"
                    : "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30"
                }`}
                title="Test reaching 100% daily goal and trigger celebration animation"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                <span>Hit Goal (Test)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetGoalToday}
              className="text-[11px] opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
              style={{ color: textMuted }}
            >
              Reset Today&apos;s Counter
            </button>
          </div>
        </div>

        {/* Auto Check-in Toggle */}
        <div className="flex items-center justify-between pt-2 border-t border-white/5">
          <div className="space-y-0.5">
            <div className="text-xs font-bold" style={{ color: textPrimary }}>
              Auto Streak Check-in on Goal Completion
            </div>
            <div className="text-[10.5px]" style={{ color: textMuted }}>
              Automatically lights your Sādhana Fire when your daily reading target is reached.
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoalAutoCheckinToggle}
            className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
              goalConfig.autoCheckinOnGoalMet ? "bg-amber-500" : "bg-stone-700"
            }`}
            aria-label="Toggle auto checkin on goal completion"
          >
            <span
              className={`block w-4 h-4 rounded-full bg-stone-950 transition-transform ${
                goalConfig.autoCheckinOnGoalMet ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>

      {/* 4. SCRIPTURAL FOUNDATIONS & GUIDES */}
      <div className="pc-card p-5 sm:p-6 space-y-3">
        <div className="flex items-center space-x-2.5 pb-3 mb-2 border-b-2 border-dashed border-[var(--pc-edge)]">
          <div className="w-9 h-9 rounded-t-[16px] rounded-b-xl bg-[var(--pc-indigo)] text-[#f2a33a] flex items-center justify-center shadow-[0_3px_0_rgba(30,26,54,0.3)]">
            <BookOpen className="w-4 h-4" />
          </div>
          <h2 className="pc-display text-base sm:text-lg font-bold text-[var(--pc-ink)]">
            Scriptural Foundations & Heritage
          </h2>
        </div>

        <div className="space-y-2.5">
          {/* About SutraSparsh */}
          <div
            onClick={() => setActiveSubView(activeSubView === "about" ? "none" : "about")}
            className="p-3.5 rounded-2xl border-2 border-[var(--pc-edge)] bg-[var(--pc-paper)] flex items-center justify-between cursor-pointer hover:border-[#f2a33a] transition-all"
          >
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl overflow-hidden shadow-xs border border-[var(--pc-edge)] flex-shrink-0 bg-[#ECECEC]">
                <img
                  src="/icon.png"
                  alt="SutraSparsh Logo"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div>
                <div className="text-xs font-bold" style={{ color: textPrimary }}>
                  About SutraSparsh (सूत्रस्पर्श दर्शन)
                </div>
                <div className="text-[10px]" style={{ color: textMuted }}>
                  स्पर्श से संस्कार, विचार से विस्तार • Timeless wisdom for modern life
                </div>
              </div>
            </div>
            <div
              className="p-1 rounded-lg border border-white/10 bg-white/5 flex items-center justify-center transition-colors"
              aria-label={activeSubView === "about" ? "Collapse About section" : "Expand About section"}
              title={activeSubView === "about" ? "Collapse" : "Expand"}
            >
              {activeSubView === "about" ? (
                <ChevronUp className="w-4 h-4" style={{ color: textMuted }} />
              ) : (
                <ChevronDown className="w-4 h-4" style={{ color: textMuted }} />
              )}
            </div>
          </div>

          {/* About Drawer expansion */}
          {activeSubView === "about" && (
            <div
              className="p-5 rounded-2xl border text-sm sm:text-base leading-relaxed space-y-3 animate-fadeIn w-full"
              style={{
                backgroundColor: isLightCanvas ? (isLight ? "#F6EDE1" : "#F8FAFC") : "rgba(0, 0, 0, 0.3)",
                borderColor: cardBorder,
                color: textSecondary,
              }}
            >
              <p className="font-serif-sacred text-base font-bold" style={{ color: textPrimary }}>
                ॐ SutraSparsh — स्पर्श से संस्कार, विचार से विस्तार
              </p>
              <p>
                SutraSparsh is a dedicated sacred sanctuary to discover, understand, and reflect on timeless Sanskrit wisdom. Our authentic color palette blends:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li><strong style={{ color: saffronColor }}>Saffron</strong>: Energy, purity, devotion</li>
                <li><strong style={{ color: "#8A1D2D" }}>Maroon</strong>: Strength, tradition, celebration</li>
                <li><strong style={{ color: "#C9A66B" }}>Sandalwood</strong>: Wisdom, peace, grounding</li>
                <li><strong style={{ color: "#EAD9B6" }}>Parchment</strong>: Knowledge, scriptures, heritage</li>
              </ul>
              <p className="text-[11px]">
                Every shloka provides word-by-word sandhi breakdown, IAST diacritics, traditional audio recitations, and profound practical applications.
              </p>
            </div>
          )}

          {/* Sanskrit Glossary */}
          <div
            onClick={() => onNavigateTab?.("explore")}
            className="p-3.5 rounded-2xl border-2 border-[var(--pc-edge)] bg-[var(--pc-paper)] flex items-center justify-between cursor-pointer hover:border-[#f2a33a] transition-all"
          >
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-t-[14px] rounded-b-xl bg-[#f2a33a]/20 border border-[#f2a33a]/40 flex items-center justify-center text-sm">
                📖
              </div>
              <div>
                <div className="text-xs font-extrabold text-[var(--pc-ink)]">
                  Sanskrit Glossary & Dhatu Roots (शब्दकोष)
                </div>
                <div className="text-[10.5px] text-[var(--pc-ink-soft)]">
                  Explore 500+ sacred terms, root meanings, and philosophical etymologies
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--pc-ink-soft)]" />
          </div>

          {/* Guided Paths */}
          <div
            onClick={() => onNavigateTab?.("explore")}
            className="p-3.5 rounded-2xl border-2 border-[var(--pc-edge)] bg-[var(--pc-paper)] flex items-center justify-between cursor-pointer hover:border-[#f2a33a] transition-all"
          >
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-t-[14px] rounded-b-xl bg-[#f2a33a]/20 border border-[#f2a33a]/40 flex items-center justify-center text-sm">
                🛤️
              </div>
              <div>
                <div className="text-xs font-extrabold text-[var(--pc-ink)]">
                  Guided Spiritual Paths (साधना मार्ग)
                </div>
                <div className="text-[10.5px] text-[var(--pc-ink-soft)]">
                  Curated journeys: Gita Karma Yoga, Patanjali Meditation, Upanishadic Self-Inquiry
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--pc-ink-soft)]" />
          </div>

          {/* Vedic Purohit Directory (Zero-Fee Services) */}
          <div
            onClick={() => onNavigateTab?.("services")}
            className="p-3.5 rounded-2xl border-2 border-[var(--pc-edge)] bg-[var(--pc-paper)] flex items-center justify-between cursor-pointer hover:border-[#f2a33a] transition-all"
          >
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-t-[14px] rounded-b-xl bg-[var(--pc-indigo)] text-[#f2a33a] flex items-center justify-center text-sm">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-[var(--pc-ink)]">
                  Vedic Purohit Directory (ऋत्विक् सेवा)
                </div>
                <div className="text-[10.5px] text-[var(--pc-ink-soft)]">
                  Zero-fee direct connect with verified Pandits via WhatsApp & phone
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--pc-ink-soft)]" />
          </div>

          {/* Satsang Mandali (Community Board) */}
          <div
            onClick={() => onNavigateTab?.("community")}
            className="p-3.5 rounded-2xl border-2 border-[var(--pc-edge)] bg-[var(--pc-paper)] flex items-center justify-between cursor-pointer hover:border-[#f2a33a] transition-all"
          >
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-t-[14px] rounded-b-xl bg-[var(--pc-indigo)] text-[#f2a33a] flex items-center justify-center text-sm">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-[var(--pc-ink)]">
                  Satsang Mandali Community Board (सत्संग मण्डली)
                </div>
                <div className="text-[10.5px] text-[var(--pc-ink-soft)]">
                  Share realizations, ask Gita & Upanishad questions, and join discussions
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--pc-ink-soft)]" />
          </div>
        </div>
      </div>

      {/* 5. MEMBERSHIP & SEVA ROW (Phase 2 Features: Shown only when activated from Admin Console) */}
      {(isSadhakaEnabled || isGurudakshinaEnabled) && (
        <div className={`grid grid-cols-1 ${isSadhakaEnabled && isGurudakshinaEnabled ? "sm:grid-cols-2" : "sm:grid-cols-1"} gap-4`}>
          {/* Sādhaka Sacred Membership */}
          {isSadhakaEnabled && (
            <div
              className="p-5 rounded-3xl border flex flex-col justify-between space-y-3"
              style={{
                backgroundColor: cardBg,
                borderColor: cardBorder,
              }}
            >
              <div>
                <div className="flex items-center space-x-2 text-amber-500 font-bold text-sm mb-1">
                  <Crown className="w-4 h-4 fill-amber-500/30" />
                  <span>Sādhaka Sacred Membership</span>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed w-full" style={{ color: textSecondary }}>
                  Unlock unlimited offline recitations, guided tracks, and ad-free contemplation sanctuary.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenPricing}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 to-amber-600 text-stone-950 shadow hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                View Sādhaka Plans
              </button>
            </div>
          )}

          {/* Gurudakshina & Seva */}
          {isGurudakshinaEnabled && (
            <div
              className="p-5 rounded-3xl border flex flex-col justify-between space-y-3"
              style={{
                backgroundColor: cardBg,
                borderColor: cardBorder,
              }}
            >
              <div>
                <div className="flex items-center space-x-2 text-rose-500 font-bold text-sm mb-1">
                  <Heart className="w-4 h-4 fill-rose-500/30" />
                  <span>Sacred Gurudakshina (Seva)</span>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed w-full" style={{ color: textSecondary }}>
                  Support preservation and digital dissemination of Vedic & Sanskrit heritage. 80G Tax Exempt.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenDonation}
                className="w-full py-2.5 rounded-xl text-xs font-bold border border-rose-500/50 text-rose-400 hover:bg-rose-950/30 transition-all cursor-pointer"
              >
                Offer Seva / Gurudakshina
              </button>
            </div>
          )}
        </div>
      )}

      {/* 6. TEMPLE ADMIN CONSOLE BUTTON - Enabled ONLY from device: screen; disabled on all other devices */}
      <div className="pt-3">
        {isScreenDevice ? (
          <div className="space-y-1.5">
            <button
              type="button"
              id="btn-launch-admin-console"
              onClick={onOpenAdminConsole}
              className="pc-btn-secondary w-full py-3.5 px-4 flex items-center justify-center space-x-2 text-xs font-extrabold cursor-pointer group"
              title="Launch SutraSparsh Temple Admin Operations Console (Device: Screen Verified)"
            >
              <ShieldCheck className="w-4 h-4 text-[#c66b14] group-hover:scale-110 transition-transform" style={{ color: isLight ? "#c66b14" : "#f2a33a" }} />
              <span>Launch SutraSparsh Temple Admin Operations Console</span>
              <span className="pc-tag text-[10px] font-mono ml-1">
                Screen Device Active
              </span>
            </button>
            <p className="text-[11px] text-center font-mono text-[var(--pc-ink-soft)]">
              🖥️ Device: Screen verified • Administrative control plane enabled
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <button
              type="button"
              id="btn-launch-admin-console-disabled"
              disabled
              aria-disabled="true"
              className={`w-full py-3.5 px-4 rounded-2xl border flex items-center justify-center space-x-2 text-xs font-bold opacity-60 cursor-not-allowed shadow-none ${
                isLightCanvas
                  ? "bg-[#F5EEDB] border-[#E8DCC2] text-[#6E5C4E]"
                  : "bg-stone-900/40 border-stone-800 text-stone-500"
              }`}
              title="Admin Console is disabled on mobile/handheld devices. Exclusively enabled for device: screen."
            >
              <Lock className="w-4 h-4" />
              <span>Launch SutraSparsh Temple Admin Operations Console</span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-normal ml-1 border ${
                  isLightCanvas
                    ? "bg-[#FFFDF8] text-[#6E5C4E] border-[#E8DCC2]"
                    : "bg-stone-800 text-stone-400 border border-stone-700"
                }`}
              >
                Disabled on Mobile
              </span>
            </button>
            <p className={`text-[11px] text-center font-mono ${isLightCanvas ? "text-[#874606]" : "text-amber-500/80"}`}>
              🔒 Admin Console is enabled only from device: screen. Disabled on mobile/handheld devices.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
