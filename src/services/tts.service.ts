/**
 * Client-Side Text-to-Speech Service
 *
 * Supports Bhashini ULCA Indic-TTS (Government of India / MeitY - Sanskrit & Hindi)
 * and Google Cloud Text-to-Speech (Neural2 / Devanagari SSML).
 *
 * Implements client-side persistent audio caching (localStorage/memory),
 * automatic base64-to-blob audio URL generation, and export/download support.
 */

import { resilientAudioPlayer } from "../utils/resilientAudioPlayer.js";
import { analyticsService } from "./analytics.service.js";

export type TtsProviderType = "bhashini" | "google";

export interface SynthesizeAudioResult {
  audioUrl: string;
  durationMs: number;
  voiceName: string;
  ssml?: string;
  characterCount: number;
  cached: boolean;
  provider: string;
  mimeType: "audio/wav" | "audio/mp3";
  isSyntheticDrone?: boolean;
  failsafeActive?: boolean;
  failsafeFrom?: string;
  failsafeTo?: string;
  failsafeReason?: string;
}

export interface TtsVoiceOption {
  id: string;
  name: string;
  provider: TtsProviderType;
  gender: "MALE" | "FEMALE";
  languageCode: string;
  chantingTone: string;
  description: string;
  isRecommended: boolean;
}

export interface ProviderAvailabilityInfo {
  providerId: "bhashini" | "google";
  name: string;
  displayName: string;
  status: "operational" | "degraded" | "offline";
  statusLabel: string;
  statusDescription: string;
  color: "emerald" | "amber" | "rose";
  avgLatencyMs: number;
  successRate: number; // 0 - 100
  totalRequests: number;
  consecutiveSuccesses: number;
  consecutiveFailures: number;
  lastChecked: number;
  lastResponseStatus: number;
  recentPatterns: Array<{
    timestamp: number;
    success: boolean;
    latencyMs: number;
    isFallback: boolean;
  }>;
}

export interface TtsAvailabilityData {
  timestamp: number;
  overallStatus: "operational" | "degraded" | "offline";
  providers: {
    bhashini: ProviderAvailabilityInfo;
    google: ProviderAvailabilityInfo;
  };
}

const STORAGE_CACHE_PREFIX = "sutrasparsh_tts_audio_v3_";
const LEGACY_CACHE_PREFIX = "sutrasparsh_tts_audio_v2_";
const ACTIVE_PROVIDER_STORAGE_KEY = "sutrasparsh_active_tts_provider";
const ACTIVE_VOICE_STORAGE_KEY = "sutrasparsh_active_neural2_voice";
const BHASHINI_LANGUAGE_KEY = "sutrasparsh_bhashini_language";
const BHASHINI_GENDER_KEY = "sutrasparsh_bhashini_gender";
const BHASHINI_PACE_KEY = "sutrasparsh_bhashini_pace";

const AUDIO_IDB_NAME = "sutrasparsh_audio_idb";
const AUDIO_IDB_VERSION = 1;
const AUDIO_IDB_STORE = "audio_cache";
const AUDIO_IDB_MAX_BYTES = 40 * 1024 * 1024; // 40 MB LRU budget

interface CachedAudioEntry {
  key: string;
  audioBase64: string;
  mimeType: "audio/wav" | "audio/mp3";
  durationMs: number;
  voiceName: string;
  ssml?: string;
  characterCount: number;
  provider: string;
  isSyntheticDrone?: boolean;
  failsafeActive?: boolean;
  byteSize: number;
  lastAccessed: number;
}

export class TtsService {
  private static instance: TtsService;
  private blobUrlCache: Map<string, string> = new Map();
  private blobMetaCache: Map<string, Omit<SynthesizeAudioResult, "audioUrl">> = new Map();
  private idbPromise: Promise<IDBDatabase | null> | null = null;

  private constructor() {
    this.purgeLegacyLocalStorageAudio();
  }

  public static getInstance(): TtsService {
    if (!TtsService.instance) {
      TtsService.instance = new TtsService();
    }
    return TtsService.instance;
  }

  /**
   * One-time cleanup: removes legacy base64 audio payloads from localStorage so
   * the 5MB localStorage quota stays free for bookmarks, streaks, and reading history.
   */
  private purgeLegacyLocalStorageAudio(): void {
    if (typeof window === "undefined") return;
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith(STORAGE_CACHE_PREFIX) || k.startsWith(LEGACY_CACHE_PREFIX))) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => {
        try {
          localStorage.removeItem(k);
        } catch {
          // ignore
        }
      });
    } catch {
      // ignore storage errors
    }
  }

  private openAudioDb(): Promise<IDBDatabase | null> {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      return Promise.resolve(null);
    }
    if (this.idbPromise) return this.idbPromise;

    this.idbPromise = new Promise((resolve) => {
      try {
        const req = window.indexedDB.open(AUDIO_IDB_NAME, AUDIO_IDB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(AUDIO_IDB_STORE)) {
            const store = db.createObjectStore(AUDIO_IDB_STORE, { keyPath: "key" });
            store.createIndex("lastAccessed", "lastAccessed", { unique: false });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return this.idbPromise;
  }

  private async getCachedAudio(key: string): Promise<CachedAudioEntry | null> {
    const db = await this.openAudioDb();
    if (!db) return null;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(AUDIO_IDB_STORE, "readwrite");
        const store = tx.objectStore(AUDIO_IDB_STORE);
        const req = store.get(key);
        req.onsuccess = () => {
          const entry = req.result as CachedAudioEntry | undefined;
          if (entry && entry.audioBase64) {
            entry.lastAccessed = Date.now();
            try {
              store.put(entry);
            } catch {
              // ignore touch errors
            }
            resolve(entry);
          } else {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  private async putCachedAudio(entry: CachedAudioEntry): Promise<void> {
    const db = await this.openAudioDb();
    if (!db) return;

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(AUDIO_IDB_STORE, "readwrite");
        const store = tx.objectStore(AUDIO_IDB_STORE);
        store.put(entry);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });

    await this.evictLruIfNeeded(db);
  }

  private async evictLruIfNeeded(db: IDBDatabase): Promise<void> {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(AUDIO_IDB_STORE, "readwrite");
        const store = tx.objectStore(AUDIO_IDB_STORE);
        const req = store.getAll();
        req.onsuccess = () => {
          const items = (req.result as CachedAudioEntry[]) || [];
          let totalBytes = items.reduce((sum, it) => sum + (it.byteSize || it.audioBase64?.length || 0), 0);
          if (totalBytes <= AUDIO_IDB_MAX_BYTES) {
            resolve();
            return;
          }
          // Sort oldest accessed first
          items.sort((a, b) => (a.lastAccessed || 0) - (b.lastAccessed || 0));
          for (const item of items) {
            if (totalBytes <= AUDIO_IDB_MAX_BYTES * 0.85) break;
            store.delete(item.key);
            totalBytes -= item.byteSize || item.audioBase64?.length || 0;
          }
          resolve();
        };
        req.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  /**
   * Gets the active TTS provider.
   * Default: "bhashini" as requested, or user's saved preference.
   */
  public getActiveProvider(): TtsProviderType {
    if (typeof window === "undefined") return "bhashini";
    try {
      const stored = localStorage.getItem(ACTIVE_PROVIDER_STORAGE_KEY);
      if (stored === "google" || stored === "bhashini") {
        return stored;
      }
      return "bhashini";
    } catch {
      return "bhashini";
    }
  }

  /**
   * Sets the active TTS provider.
   */
  public setActiveProvider(provider: TtsProviderType): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(ACTIVE_PROVIDER_STORAGE_KEY, provider);
      window.dispatchEvent(new CustomEvent("sutrasparsh:tts_provider_changed", { detail: provider }));
    } catch {
      // Ignore storage errors
    }
  }

  /**
   * Gets user's preferred Neural2 voice for Google Cloud TTS.
   */
  public getPreferredVoice(): string {
    if (typeof window === "undefined") return "hi-IN-Neural2-B";
    try {
      return localStorage.getItem(ACTIVE_VOICE_STORAGE_KEY) || "hi-IN-Neural2-B";
    } catch {
      return "hi-IN-Neural2-B";
    }
  }

  /**
   * Saves user's preferred Neural2 voice.
   */
  public setPreferredVoice(voiceId: string): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(ACTIVE_VOICE_STORAGE_KEY, voiceId);
    } catch {
      // Ignore storage errors
    }
  }

  /**
   * Gets Bhashini recitation preferences (non-secret settings only; keys stay strictly server-side).
   */
  public getBhashiniPreferences() {
    if (typeof window === "undefined") {
      return {
        language: "sa" as "sa" | "hi",
        gender: "female" as "female" | "male",
        pace: 0.80,
      };
    }

    try {
      return {
        language: (localStorage.getItem(BHASHINI_LANGUAGE_KEY) as "sa" | "hi") || "sa",
        gender: (localStorage.getItem(BHASHINI_GENDER_KEY) as "female" | "male") || "female",
        pace: parseFloat(localStorage.getItem(BHASHINI_PACE_KEY) || "0.80"),
      };
    } catch {
      return {
        language: "sa" as "sa" | "hi",
        gender: "female" as "female" | "male",
        pace: 0.80,
      };
    }
  }

  /**
   * Sets non-secret Bhashini recitation preferences.
   */
  public setBhashiniPreferences(prefs: {
    language?: "sa" | "hi";
    gender?: "female" | "male";
    pace?: number;
  }): void {
    if (typeof window === "undefined") return;
    try {
      if (prefs.language) localStorage.setItem(BHASHINI_LANGUAGE_KEY, prefs.language);
      if (prefs.gender) localStorage.setItem(BHASHINI_GENDER_KEY, prefs.gender);
      if (typeof prefs.pace === "number") localStorage.setItem(BHASHINI_PACE_KEY, prefs.pace.toString());

      window.dispatchEvent(new CustomEvent("sutrasparsh:bhashini_prefs_changed"));
    } catch {
      // Ignore
    }
  }

  /**
   * Fetches synthesized audio for a Sanskrit verse via the active provider.
   * Leverages client-side storage cache to eliminate duplicate API requests.
   */
  public async synthesizeVerse(
    verseId: string,
    sanskritText: string,
    options: {
      provider?: TtsProviderType;
      voiceName?: string;
      speed?: number;
      pitch?: string;
      language?: "sa" | "hi" | "en";
      gender?: "female" | "male";
    } = {}
  ): Promise<SynthesizeAudioResult> {
    const activeProvider = options.provider || this.getActiveProvider();
    const bhashiniPrefs = this.getBhashiniPreferences();

    const speed = options.speed ?? (activeProvider === "bhashini" ? bhashiniPrefs.pace : 0.85);
    const language = options.language || bhashiniPrefs.language;
    const gender = options.gender || bhashiniPrefs.gender;
    const voiceName = options.voiceName || (
      activeProvider === "bhashini"
        ? `${language === "en" ? "hi" : language}-IN-Bhashini-${gender === "female" ? "Female" : "Male"}`
        : this.getPreferredVoice()
    );

    const cacheKey = `${STORAGE_CACHE_PREFIX}${activeProvider}_${language}_${verseId}_${voiceName}_${speed.toFixed(2)}`;

    // Check memory blob cache first
    const existingBlobUrl = this.blobUrlCache.get(cacheKey);
    if (existingBlobUrl) {
      const meta = this.blobMetaCache.get(cacheKey);
      return {
        audioUrl: existingBlobUrl,
        durationMs: meta?.durationMs || 4000,
        voiceName: meta?.voiceName || voiceName,
        ssml: meta?.ssml,
        characterCount: meta?.characterCount || sanskritText.length,
        cached: true,
        provider: meta?.provider || `${activeProvider}-blob-cache`,
        mimeType: meta?.mimeType || "audio/wav",
        isSyntheticDrone: Boolean(meta?.isSyntheticDrone),
      };
    }

    // Check IndexedDB cache (skip stale synthetic drone entries if any exist)
    if (typeof window !== "undefined") {
      try {
        const cachedEntry = await this.getCachedAudio(cacheKey);
        if (
          cachedEntry &&
          cachedEntry.audioBase64 &&
          !cachedEntry.isSyntheticDrone &&
          !cachedEntry.provider?.includes("deterministic")
        ) {
          const cachedMime = cachedEntry.mimeType || (activeProvider === "bhashini" ? "audio/wav" : "audio/mp3");
          const blobUrl = this.base64ToBlobUrl(cachedEntry.audioBase64, cachedMime);
          this.blobUrlCache.set(cacheKey, blobUrl);
          this.blobMetaCache.set(cacheKey, {
            durationMs: cachedEntry.durationMs || 4000,
            voiceName: cachedEntry.voiceName || voiceName,
            ssml: cachedEntry.ssml,
            characterCount: cachedEntry.characterCount || sanskritText.length,
            cached: true,
            provider: cachedEntry.provider || `${activeProvider}-idb-cache`,
            mimeType: cachedMime,
            isSyntheticDrone: false,
          });
          return {
            audioUrl: blobUrl,
            durationMs: cachedEntry.durationMs || 4000,
            voiceName: cachedEntry.voiceName || voiceName,
            ssml: cachedEntry.ssml,
            characterCount: cachedEntry.characterCount || sanskritText.length,
            cached: true,
            provider: cachedEntry.provider || `${activeProvider}-idb-cache`,
            mimeType: cachedMime,
            isSyntheticDrone: false,
          };
        }
      } catch {
        // Fall through to API
      }
    }

    // Call backend API /api/tts/synthesize with automatic client-side failsafe
    let payload: any = null;
    let bhashiniFailureReason: string | null = null;

    try {
      const response = await fetch("/api/tts/synthesize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: sanskritText,
          verseId,
          provider: activeProvider,
          voiceName,
          speed,
          pitch: options.pitch,
          language,
          gender,
        }),
      });

      if (response.ok) {
        payload = await response.json();
        // Robust payload validation: verify success flag, audio payload presence, and byte integrity
        if (!payload?.success || !payload?.data?.audioBase64 || payload.data.audioBase64.length < 50) {
          throw new Error("Bhashini returned empty or incomplete audio payload");
        }

        // Validate audio source structure before attempting playback
        const validation = await resilientAudioPlayer.validateAudioSource(payload.data.audioBase64);
        if (!validation.isValid) {
          throw new Error(`Bhashini audio data is malformed: ${validation.error || "unrecognized audio structure"}`);
        }
      } else {
        throw new Error(`Bhashini endpoint returned HTTP ${response.status}`);
      }
    } catch (primaryErr: any) {
      bhashiniFailureReason = primaryErr?.message || "Bhashini synthesis unavailable";

      // If primary provider was Bhashini and request failed, trigger formal fallback mechanism to Google TTS
      if (activeProvider === "bhashini") {
        console.warn(`[TtsService] Bhashini request failed (${bhashiniFailureReason}). Retrying recitation via Google Cloud TTS failsafe.`);
        try {
          const fallbackVoice = gender === "female" ? "hi-IN-Neural2-A" : "hi-IN-Neural2-B";
          const fallbackResponse = await fetch("/api/tts/synthesize", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: sanskritText,
              verseId,
              provider: "google",
              voiceName: fallbackVoice,
              speed,
            }),
          });

          if (fallbackResponse.ok) {
            const fallbackJson = await fallbackResponse.json();
            if (fallbackJson?.success && fallbackJson?.data?.audioBase64) {
              payload = fallbackJson;
              payload.data.failsafeActive = true;
              payload.data.failsafeFrom = "bhashini";
              payload.data.failsafeTo = "google";
              payload.data.failsafeReason = bhashiniFailureReason;

              // Notify UI toast that Google Cloud TTS stepped in seamlessly
              if (typeof window !== "undefined") {
                window.dispatchEvent(
                  new CustomEvent("sutrasparsh:toast", {
                    detail: "⚡ Failsafe: Bhashini unavailable · Chanted seamlessly via Google Cloud Neural2",
                  })
                );
              }
            }
          }
        } catch (fallbackErr: any) {
          console.error("[TtsService] Both TTS endpoints failed:", fallbackErr);
        }
      }

      if (!payload) {
        throw primaryErr;
      }
    }

    if (!payload?.success || !payload?.data?.audioBase64) {
      throw new Error("Invalid TTS synthesis response from server.");
    }

    const data = payload.data;
    const isSyntheticDrone = Boolean(data.isSyntheticDrone || data.provider?.includes("deterministic"));
    const mimeType = (data.mimeType as "audio/wav" | "audio/mp3") || (data.provider?.includes("bhashini") || data.provider?.includes("gemini") ? "audio/wav" : "audio/mp3");
    const blobUrl = this.base64ToBlobUrl(data.audioBase64, mimeType);
    this.blobUrlCache.set(cacheKey, blobUrl);
    this.blobMetaCache.set(cacheKey, {
      durationMs: data.durationMs || 4000,
      voiceName: data.voiceName || voiceName,
      ssml: data.ssml,
      characterCount: data.characterCount || sanskritText.length,
      cached: Boolean(data.cached),
      provider: data.provider || activeProvider,
      mimeType,
      isSyntheticDrone,
      failsafeActive: Boolean(data.failsafeActive),
      failsafeFrom: data.failsafeFrom,
      failsafeTo: data.failsafeTo,
      failsafeReason: data.failsafeReason,
    });

    // If failsafe was activated, dispatch formal event for UI notifications
    if (data.failsafeActive && typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("sutrasparsh:tts_fallback_triggered", {
          detail: {
            from: data.failsafeFrom || "bhashini",
            to: data.failsafeTo || "google",
            reason: data.failsafeReason || "Synthesis engine fallback",
            verseId,
          },
        })
      );
    }

    // Save genuine speech audio to IndexedDB cache (40MB LRU) asynchronously so localStorage stays clean
    if (typeof window !== "undefined" && !isSyntheticDrone) {
      void this.putCachedAudio({
        key: cacheKey,
        audioBase64: data.audioBase64,
        mimeType,
        durationMs: data.durationMs || 15000,
        voiceName: data.voiceName || voiceName,
        ssml: data.ssml,
        characterCount: data.characterCount || sanskritText.length,
        provider: data.provider || activeProvider,
        isSyntheticDrone: false,
        failsafeActive: Boolean(data.failsafeActive),
        byteSize: data.audioBase64.length,
        lastAccessed: Date.now(),
      });
    }

    analyticsService.trackTtsSynthesize({
      provider: data.provider || activeProvider,
      language: language === "en" ? "hi" : language,
      characterCount: data.characterCount || sanskritText.length,
      cached: Boolean(data.cached),
    });

    return {
      audioUrl: blobUrl,
      durationMs: data.durationMs,
      voiceName: data.voiceName,
      ssml: data.ssml,
      characterCount: data.characterCount,
      cached: Boolean(data.cached),
      provider: data.provider,
      mimeType,
      isSyntheticDrone,
      failsafeActive: Boolean(data.failsafeActive),
      failsafeFrom: data.failsafeFrom,
      failsafeTo: data.failsafeTo,
      failsafeReason: data.failsafeReason,
    };
  }

  /**
   * Performs an end-to-end diagnostic test on the TTS service with automatic fallback recovery.
   */
  public async testTts(
    provider: TtsProviderType | "failsafe" = "bhashini",
    simulateFailure?: "bhashini" | "google"
  ): Promise<{
    success: boolean;
    message: string;
    data?: {
      latencyMs: number;
      audioSizeKB: number;
      mimeType: string;
      durationMs: number;
      provider: string;
      failsafeTriggered: boolean;
      fallbackInfo?: { from: string; to: string; reason: string };
      audioUrl?: string;
    };
  }> {
    let res: Response;
    try {
      res = await fetch("/api/tts/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, simulateFailure }),
      });
    } catch (networkErr: any) {
      // If network fails and provider was bhashini or failsafe, retry directly via google endpoint
      if (provider === "bhashini" || provider === "failsafe") {
        return this.retryTestViaGoogleCloud("Bhashini network request timed out");
      }
      return {
        success: false,
        message: `TTS test network failure: ${networkErr?.message || networkErr}`,
      };
    }

    // Handle non-200 HTTP response with automatic Google Cloud TTS failover
    if (!res.ok) {
      if (provider === "bhashini" || provider === "failsafe") {
        return this.retryTestViaGoogleCloud(`Bhashini endpoint HTTP status ${res.status}`);
      }
      return {
        success: false,
        message: `TTS server error (status ${res.status})`,
      };
    }

    const json = await res.json();

    // If Bhashini returned failure or malformed payload, execute formal fallback
    if (!json.success || !json.data?.audioBase64 || json.data.audioBase64.length < 50) {
      if (provider === "bhashini" || provider === "failsafe") {
        return this.retryTestViaGoogleCloud(json.message || "Bhashini returned malformed or empty audio data");
      }
      return {
        success: false,
        message: json.message || "TTS test failed",
      };
    }

    // Validate audio source structure before passing to audio element
    const validation = await resilientAudioPlayer.validateAudioSource(json.data.audioBase64);
    if (!validation.isValid) {
      if (provider === "bhashini" || provider === "failsafe") {
        return this.retryTestViaGoogleCloud("Bhashini returned unplayable/corrupt audio data");
      }
      return {
        success: false,
        message: `Malformed audio payload: ${validation.error}`,
      };
    }

    const audioUrl = this.base64ToBlobUrl(json.data.audioBase64, json.data.mimeType || "audio/wav");
    return {
      success: true,
      message: json.message,
      data: {
        ...json.data,
        audioUrl,
      },
    };
  }

  /**
   * Formal fallback retry mechanism for diagnostic tester: retries via Google Cloud TTS.
   */
  private async retryTestViaGoogleCloud(reason: string): Promise<{
    success: boolean;
    message: string;
    data?: any;
  }> {
    console.warn(`[TtsService] Executing formal failsafe retry via Google Cloud TTS (${reason}).`);
    try {
      const fallbackRes = await fetch("/api/tts/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: "google" }),
      });

      if (fallbackRes.ok) {
        const fallbackJson = await fallbackRes.json();
        if (fallbackJson.success && fallbackJson.data?.audioBase64) {
          const audioUrl = this.base64ToBlobUrl(fallbackJson.data.audioBase64, fallbackJson.data.mimeType || "audio/mp3");

          // Dispatch toast notification informing user that Google Cloud TTS stepped in seamlessly
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("sutrasparsh:toast", {
                detail: "⚡ Failsafe: Bhashini unavailable · Chanted seamlessly via Google Cloud Neural2",
              })
            );
            window.dispatchEvent(
              new CustomEvent("sutrasparsh:tts_fallback_triggered", {
                detail: {
                  from: "bhashini",
                  to: "google",
                  reason,
                },
              })
            );
          }

          return {
            success: true,
            message: "⚡ Failsafe Active: Bhashini was unavailable, recitation chanted seamlessly via Google Cloud TTS.",
            data: {
              ...fallbackJson.data,
              failsafeTriggered: true,
              fallbackInfo: {
                from: "bhashini",
                to: "google",
                reason,
              },
              audioUrl,
            },
          };
        }
      }
    } catch (fbErr: any) {
      console.error("[TtsService] Google Cloud fallback retry also failed:", fbErr);
    }

    return {
      success: false,
      message: `TTS test failed (${reason}) and fallback was unable to complete.`,
    };
  }

  /**
   * Fetches real-time availability status for both Bhashini and Google Cloud TTS
   * based on recent API response patterns and latencies.
   */
  public async getAvailability(): Promise<TtsAvailabilityData | null> {
    try {
      const res = await fetch("/api/tts/availability");
      if (res.ok) {
        const json = await res.json();
        return json.data as TtsAvailabilityData;
      }
    } catch {
      // Fallback
    }
    return null;
  }

  /**
   * Triggers an active health probe on both TTS engines and notifies listeners.
   */
  public async probeProviders(): Promise<TtsAvailabilityData | null> {
    try {
      const res = await fetch("/api/tts/probe", { method: "POST" });
      if (res.ok) {
        const json = await res.json();
        const availability = json.data?.availability as TtsAvailabilityData;
        if (availability) {
          window.dispatchEvent(
            new CustomEvent("sutrasparsh:tts_availability_updated", {
              detail: availability,
            })
          );
        }
        return availability;
      }
    } catch {
      // Ignore
    }
    return null;
  }

  /**
   * Fetches current health and configuration status of both TTS engines.
   */
  public async getHealth(): Promise<any> {
    try {
      const res = await fetch("/api/tts/health");
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Fallback
    }
    return {
      status: "degraded",
      activeProvider: this.getActiveProvider(),
      failsafeReady: true,
    };
  }

  /**
   * Triggers browser download of the synthesized Sanskrit audio buffer.
   */
  public async downloadVerseAudio(
    verseId: string,
    sanskritText: string,
    filename?: string,
    voiceName?: string
  ): Promise<void> {
    const result = await this.synthesizeVerse(verseId, sanskritText, { voiceName });
    const ext = result.mimeType === "audio/wav" ? "wav" : "mp3";
    const link = document.createElement("a");
    link.href = result.audioUrl;
    link.download = filename || `SutraSparsh_${verseId}_${result.voiceName}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Helper: converts base64 string to a persistent browser Blob Object URL.
   * Leverages resilientAudioPlayer to guarantee 44-byte RIFF WAV framing and tracked disposal.
   */
  private base64ToBlobUrl(base64: string, mimeType = "audio/wav"): string {
    if (mimeType.includes("wav")) {
      return resilientAudioPlayer.pcmBase64ToRiffWavBlobUrl(base64, 22050);
    }
    return resilientAudioPlayer.base64ToBlobUrl(base64, mimeType);
  }
}

export const ttsService = TtsService.getInstance();
