/**
 * Unified Shloka Recitation & Word Pronunciation Engine
 * Provides:
 * 1. Synchronous AudioContext user-gesture unlocking so mobile/desktop browsers never mute playback
 * 2. Live neural spoken recitation (Bhashini ULCA / Google Cloud Neural2 / Gemini 3.8 Flash Lite TTS)
 *    with IndexedDB caching for instant repeat loops (1x / 3x / 11x)
 * 3. Direct Web Audio API (`decodeAudioData`) fallback when HTML5 `<audio>` is restricted
 * 4. Resilient Web Speech API fallback (including Devanagari-to-phonetic fallback) when offline
 */

import { AUTHENTIC_AUDIO_TRACKS } from "../data/audioTracks";
import { speechSafetyEngine } from "./speech";
import { soundEngine } from "./audio";
import { ttsService } from "../services/tts.service";
import { resilientAudioPlayer } from "./resilientAudioPlayer";

export type RepeatLoopCount = 1 | 3 | 11;

export interface RecitationState {
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  verseId: string | null;
  mode: "audio" | "neural2" | "bhashini" | "traditional" | "speech" | "idle";
  repeatTarget: RepeatLoopCount;
  repeatCurrent: number;
  trackInfo?: {
    chanterName?: string;
    tradition?: string;
    voiceName?: string;
    engine?: string;
    isNeural2?: boolean;
  };
}

export type RecitationListener = (state: RecitationState) => void;

class ShlokaRecitationEngine {
  private audioEl: HTMLAudioElement | null = null;
  private wordAudioEl: HTMLAudioElement | null = null;
  private meaningAudioEl: HTMLAudioElement | null = null;
  private meaningResolve: (() => void) | null = null;
  private wordResolve: (() => void) | null = null;
  private wordSafetyTimer: ReturnType<typeof setTimeout> | null = null;
  private wordRequestSeq = 0;
  private playRequestSeq = 0;
  private currentVerseId: string | null = null;
  private currentSanskritText: string | null = null;
  private currentSpeed = 0.85;
  private repeatTarget: RepeatLoopCount = 1;
  private onSequenceCompleteCb: (() => void) | null = null;
  private selectedVoiceName: string = "hi-IN-Neural2-B";
  private listeners: Set<RecitationListener> = new Set();
  private state: RecitationState = {
    isPlaying: false,
    isLoading: false,
    currentTime: 0,
    duration: 35,
    verseId: null,
    mode: "idle",
    repeatTarget: 1,
    repeatCurrent: 0,
  };

  private speechTimer: ReturnType<typeof setInterval> | null = null;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private freqBuffer: Uint8Array<ArrayBuffer> | null = null;

  constructor() {
    if (typeof window !== "undefined") {
      this.selectedVoiceName = ttsService.getPreferredVoice();
      this.initAudioElement();
    }
  }

  /**
   * Unlocks Web Audio contexts synchronously inside user click/touch handlers BEFORE any async await.
   */
  public unlockAudio(): void {
    if (typeof window === "undefined") return;
    resilientAudioPlayer.unlockAudio();
    try {
      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxCtor) return;
      if (!this.audioCtx || this.audioCtx.state === "closed") {
        this.audioCtx = new AudioCtxCtor();
      }
      if (this.audioCtx.state === "suspended") {
        this.audioCtx.resume().catch(() => {});
      }
    } catch {
      // Ignore AudioContext unlock restriction
    }
  }

  /**
   * Attaches AnalyserNode ONLY when AudioContext is already actively running and source is same-origin/blob.
   * Never hijacks an <audio> element into a suspended AudioContext (which mutes HTML5 audio to 0 dB).
   */
  private ensureAnalyser(): void {
    if (typeof window === "undefined" || !this.audioEl) return;
    try {
      if (!this.audioCtx || this.audioCtx.state !== "running") {
        return;
      }
      const src = this.audioEl.currentSrc || this.audioEl.src || "";
      if (!src.startsWith("blob:") && !src.startsWith("data:") && !src.startsWith(window.location.origin)) {
        return;
      }
      if (!this.analyser) {
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 128;
        this.analyser.smoothingTimeConstant = 0.78;
        this.freqBuffer = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      }
      if (!this.mediaSource) {
        this.mediaSource = this.audioCtx.createMediaElementSource(this.audioEl);
        this.mediaSource.connect(this.analyser);
        this.analyser.connect(this.audioCtx.destination);
      }
    } catch {
      // Gracefully degrade to harmonic waveform synthesis if AudioContext blocks node creation
    }
  }

  public getWaveformSamples(barCount = 28): number[] {
    const count = Math.max(8, Math.min(64, barCount));
    const samples = new Array<number>(count).fill(0.1);

    if (!this.state.isPlaying) {
      for (let i = 0; i < count; i++) {
        const edge = 1 - Math.abs((i / (count - 1)) * 2 - 1);
        samples[i] = 0.08 + edge * 0.08;
      }
      return samples;
    }

    if (
      this.analyser &&
      this.freqBuffer &&
      (this.state.mode === "audio" ||
        this.state.mode === "neural2" ||
        this.state.mode === "traditional" ||
        this.state.mode === "bhashini")
    ) {
      try {
        this.analyser.getByteFrequencyData(this.freqBuffer);
        const usableBins = Math.min(this.freqBuffer.length - 1, 44);
        let energySum = 0;
        for (let i = 0; i < count; i++) {
          const binIndex = 1 + Math.floor((i / count) * usableBins);
          const raw = this.freqBuffer[binIndex] / 255;
          energySum += raw;
          samples[i] = Math.max(0.1, Math.min(1, raw * 1.18));
        }
        if (energySum > 0.35) {
          return samples;
        }
      } catch {
        // Fallback below
      }
    }

    const t = typeof performance !== "undefined" ? performance.now() / 1000 : Date.now() / 1000;
    const cadence = 0.65 + 0.35 * Math.sin(t * 2.1);
    for (let i = 0; i < count; i++) {
      const norm = i / Math.max(1, count - 1);
      const envelope = Math.sin(norm * Math.PI);
      const wave1 = Math.sin(t * 6.4 + i * 0.55);
      const wave2 = Math.cos(t * 3.9 - i * 0.35);
      const wave3 = Math.sin(t * 11.2 + i * 0.9) * 0.35;
      const combined = (wave1 * 0.45 + wave2 * 0.35 + wave3 + 1.15) / 2.3;
      samples[i] = Math.max(0.12, Math.min(0.96, 0.14 + envelope * cadence * combined * 0.86));
    }
    return samples;
  }

  public setVoice(voiceName: string): void {
    this.selectedVoiceName = voiceName;
    ttsService.setPreferredVoice(voiceName);
  }

  public getVoice(): string {
    return this.selectedVoiceName;
  }

  public setRepeatCount(count: RepeatLoopCount): void {
    this.repeatTarget = count;
    this.updateState({ repeatTarget: count });
  }

  public getRepeatCount(): RepeatLoopCount {
    return this.repeatTarget;
  }

  private isHtmlAudioMode(): boolean {
    return (
      this.state.mode === "audio" ||
      this.state.mode === "neural2" ||
      this.state.mode === "traditional" ||
      this.state.mode === "bhashini"
    );
  }

  private handleTrackCycleEnded(): void {
    if (this.state.repeatCurrent < this.repeatTarget && this.currentVerseId && this.currentSanskritText) {
      const nextRep = this.state.repeatCurrent + 1;
      if (this.isHtmlAudioMode() && this.audioEl && this.audioEl.src) {
        this.audioEl.currentTime = 0;
        this.audioEl.playbackRate = this.currentSpeed;
        this.updateState({
          currentTime: 0,
          repeatCurrent: nextRep,
          repeatTarget: this.repeatTarget,
        });
        this.audioEl.play().catch(() => {
          this.stop();
        });
        return;
      }
      if (this.state.mode === "speech") {
        this.updateState({ repeatCurrent: nextRep, repeatTarget: this.repeatTarget });
        this.playWithSpeechFallback(this.currentSanskritText, this.currentSpeed, this.state.duration, nextRep);
        return;
      }
    }

    const cb = this.onSequenceCompleteCb;
    this.onSequenceCompleteCb = null;
    this.stop();
    if (cb) {
      try {
        cb();
      } catch {
        // ignore callback error
      }
    }
  }

  private initAudioElement() {
    if (this.audioEl || typeof Audio === "undefined") return;
    this.audioEl = new Audio();
    this.audioEl.preload = "auto";

    this.audioEl.addEventListener("play", () => {
      this.ensureAnalyser();
    });

    this.audioEl.addEventListener("timeupdate", () => {
      if (this.isHtmlAudioMode() && this.audioEl) {
        this.updateState({
          currentTime: Math.floor(this.audioEl.currentTime),
          duration: Math.max(1, Math.floor(this.audioEl.duration || this.state.duration)),
        });
      }
    });

    this.audioEl.addEventListener("loadedmetadata", () => {
      if (this.audioEl && !isNaN(this.audioEl.duration) && isFinite(this.audioEl.duration)) {
        this.updateState({
          duration: Math.max(1, Math.floor(this.audioEl.duration)),
        });
      }
    });

    this.audioEl.addEventListener("ended", () => {
      this.handleTrackCycleEnded();
    });

    this.audioEl.addEventListener("error", () => {
      // Only handle error if actively playing an audio stream (ignore errors from cleared/stopped src)
      if (
        this.isHtmlAudioMode() &&
        Boolean(this.audioEl?.getAttribute("src")) &&
        this.currentVerseId &&
        this.currentSanskritText
      ) {
        console.warn("[RecitationEngine] Audio stream unavailable, falling back to Web Speech engine.");
        this.playWithSpeechFallback(
          this.currentSanskritText,
          this.currentSpeed,
          undefined,
          Math.max(1, this.state.repeatCurrent)
        );
      }
    });
  }

  public subscribe(listener: RecitationListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private syncMediaSession(): void {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    try {
      const ms = navigator.mediaSession;
      if (this.state.mode === "idle" || !this.state.verseId) {
        ms.playbackState = "none";
        return;
      }

      const trackTitle = this.state.verseId
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

      if (typeof MediaMetadata !== "undefined") {
        ms.metadata = new MediaMetadata({
          title: `SutraSparsh • ${trackTitle}`,
          artist: this.state.trackInfo?.chanterName || "Traditional Vedic Acharya",
          album: this.state.trackInfo?.tradition || "SutraSparsh Sacred Recitations",
          artwork: [
            { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          ],
        });
      }

      ms.playbackState = this.state.isPlaying ? "playing" : "paused";

      ms.setActionHandler("play", () => {
        this.resume(this.currentSanskritText || undefined, this.currentSpeed);
      });
      ms.setActionHandler("pause", () => {
        this.pause();
      });
      ms.setActionHandler("stop", () => {
        this.stop();
      });
      ms.setActionHandler("seekto", (details) => {
        if (typeof details.seekTime === "number") {
          this.seek(details.seekTime);
        }
      });

      if (
        typeof ms.setPositionState === "function" &&
        this.state.duration > 0 &&
        Number.isFinite(this.state.currentTime)
      ) {
        ms.setPositionState({
          duration: Math.max(1, this.state.duration),
          playbackRate: Math.max(0.5, Math.min(2, this.currentSpeed || 1)),
          position: Math.max(0, Math.min(this.state.duration, this.state.currentTime)),
        });
      }
    } catch {
      // Ignore unsupported Media Session action handlers on older browsers
    }
  }

  private updateState(partial: Partial<RecitationState>) {
    const prevPlaying = this.state.isPlaying;
    this.state = { ...this.state, ...partial };
    if (prevPlaying !== this.state.isPlaying) {
      soundEngine.setDucking(this.state.isPlaying);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("sutrasparsh:recitation_state", {
            detail: { isPlaying: this.state.isPlaying, verseId: this.state.verseId },
          })
        );
      }
    }
    this.syncMediaSession();
    this.listeners.forEach((l) => l(this.state));
  }

  public getState(): RecitationState {
    return this.state;
  }

  public setPlaybackRate(speed: number): void {
    const clamped = Math.max(0.5, Math.min(1.5, speed));
    this.currentSpeed = clamped;
    if (this.audioEl) {
      this.audioEl.playbackRate = clamped;
    }
    if (this.wordAudioEl) {
      this.wordAudioEl.playbackRate = clamped;
    }
    if (this.meaningAudioEl) {
      this.meaningAudioEl.playbackRate = clamped;
    }
  }

  public getPlaybackRate(): number {
    return this.currentSpeed;
  }

  /**
   * Play Shloka recitation:
   * 1. Pre-recorded studio track if present and reachable.
   * 2. Server-side spoken neural TTS (Bhashini / Google Cloud / Gemini 3.8 Flash Lite TTS) cached in IndexedDB.
   * 3. Web Audio buffer playback if HTML5 Audio element is blocked.
   * 4. Resilient Web Speech API fallback (never plays a non-speech humming drone pretending to be speech).
   */
  public async play(
    verseId: string,
    sanskritText: string,
    speed = 0.85,
    options?: {
      voiceName?: string;
      repeatCount?: RepeatLoopCount;
      onSequenceComplete?: () => void;
      onProgressUpdate?: (time: number, duration: number) => void;
    }
  ): Promise<void> {
    this.unlockAudio();
    this.initAudioElement();
    this.stop();

    const requestSeq = ++this.playRequestSeq;
    this.currentVerseId = verseId;
    this.currentSanskritText = sanskritText;
    this.currentSpeed = speed;
    if (options?.repeatCount) {
      this.repeatTarget = options.repeatCount;
    }
    this.onSequenceCompleteCb = options?.onSequenceComplete || null;
    if (options?.voiceName) {
      this.selectedVoiceName = options.voiceName;
    }

    this.updateState({
      isPlaying: false,
      isLoading: true,
      verseId,
      currentTime: 0,
      repeatTarget: this.repeatTarget,
      repeatCurrent: 1,
    });

    const track = AUTHENTIC_AUDIO_TRACKS[verseId];

    // Priority 1: Pre-recorded studio audio track (if explicitly defined)
    if (track && track.audioUrl && this.audioEl) {
      try {
        this.audioEl.src = track.audioUrl;
        this.audioEl.playbackRate = speed;
        this.audioEl.currentTime = 0;

        const playPromise = this.audioEl.play();
        if (playPromise !== undefined) {
          await playPromise;
          if (requestSeq !== this.playRequestSeq) {
            this.audioEl.pause();
            return;
          }
          this.updateState({
            isPlaying: true,
            isLoading: false,
            currentTime: 0,
            duration: track.durationSeconds || 35,
            verseId,
            mode: "audio",
            repeatTarget: this.repeatTarget,
            repeatCurrent: 1,
            trackInfo: {
              chanterName: track.chanterName,
              tradition: track.tradition,
              engine: "Studio Recording",
              isNeural2: false,
            },
          });
          return;
        }
      } catch {
        // Fall through cleanly to neural TTS synthesis
      }
    }

    if (requestSeq !== this.playRequestSeq) return;

    // Priority 2: Server-side spoken neural TTS (Bhashini / Google Cloud / Gemini 3.8 TTS)
    try {
      const ttsResult = await ttsService.synthesizeVerse(verseId, sanskritText, {
        voiceName: this.selectedVoiceName,
        speed,
        language: "sa",
      });

      if (requestSeq !== this.playRequestSeq) return;

      // Never play a non-speech synthetic drone pretending to be a spoken recitation
      if (!ttsResult.isSyntheticDrone && ttsResult.audioUrl && this.audioEl) {
        const isGeminiResult = ttsResult.provider.includes("gemini");
        const isBhashiniResult = ttsResult.provider.includes("bhashini") || isGeminiResult;
        const failsafeActive = Boolean(ttsResult.failsafeActive);

        const bhashiniPrefs = ttsService.getBhashiniPreferences();
        const isFemale =
          bhashiniPrefs.gender === "female" ||
          this.selectedVoiceName.includes("Female") ||
          this.selectedVoiceName.endsWith("-A") ||
          this.selectedVoiceName.endsWith("-D");

        const chanterLabel = isGeminiResult
          ? isFemale
            ? "Devī Saraswatī (Sanskrit Voice)"
            : "Sage Vyāsa (Sanskrit Voice)"
          : isBhashiniResult
          ? isFemale
            ? "Devī Saraswatī (Bhashini Sanskrit)"
            : "Sage Vyāsa (Bhashini Sanskrit)"
          : isFemale
          ? "Devī Saraswatī (hi-IN-Neural2-A)"
          : "Sage Vyāsa (hi-IN-Neural2-B)";

        const traditionLabel =
          track?.tradition ||
          (failsafeActive
            ? "Google Cloud Neural2 (Failsafe)"
            : isGeminiResult
            ? "Classical Sanskrit Recitation"
            : "Bhashini ULCA Indic-TTS");

        const engineLabel = isGeminiResult
          ? "Neural Sanskrit Voice (24kHz WAV)"
          : isBhashiniResult
          ? "Bhashini Indic-TTS (WAV)"
          : "Google Cloud TTS (hi-IN-Neural2)";

        try {
          this.audioEl.src = ttsResult.audioUrl;
          this.audioEl.playbackRate = speed;
          this.audioEl.currentTime = 0;
          await this.audioEl.play();
        } catch {
          // HTML5 Audio blocked (e.g., strict mobile codec/gesture) -> play decoded buffer via Web Audio API
          if (requestSeq !== this.playRequestSeq) return;
          await resilientAudioPlayer.play(ttsResult.audioUrl, {
            playbackRate: speed,
            revokeOnEnd: false,
            onEnd: () => {
              if (requestSeq === this.playRequestSeq) {
                this.handleTrackCycleEnded();
              }
            },
            onError: () => {
              if (requestSeq === this.playRequestSeq) {
                this.playWithSpeechFallback(sanskritText, speed, track?.durationSeconds, 1);
              }
            },
          });
        }

        if (requestSeq !== this.playRequestSeq) {
          this.audioEl.pause();
          return;
        }

        this.updateState({
          isPlaying: true,
          isLoading: false,
          currentTime: 0,
          duration: Math.max(4, Math.round((ttsResult.durationMs || 15000) / 1000)),
          verseId,
          mode: isBhashiniResult ? "traditional" : "neural2",
          repeatTarget: this.repeatTarget,
          repeatCurrent: 1,
          trackInfo: {
            chanterName: chanterLabel,
            tradition: traditionLabel,
            voiceName: this.selectedVoiceName,
            engine: engineLabel,
            isNeural2: !isBhashiniResult,
          },
        });
        return;
      }
    } catch (err) {
      console.warn("[RecitationEngine] TTS play notice, using Web Speech fallback:", err);
    }

    if (requestSeq !== this.playRequestSeq) return;

    // Priority 3: Resilient Web Speech fallback
    this.playWithSpeechFallback(sanskritText, speed, track?.durationSeconds, 1);
  }

  private playWithSpeechFallback(
    sanskritText?: string,
    speed = 0.9,
    estimatedDuration = 30,
    repeatCycle = 1
  ) {
    if (!sanskritText) {
      this.updateState({ isLoading: false, isPlaying: false });
      return;
    }

    this.stopSpeechTimer();
    const duration = estimatedDuration || Math.max(10, Math.ceil(sanskritText.length / 5));

    this.updateState({
      isPlaying: true,
      isLoading: false,
      currentTime: 0,
      duration,
      verseId: this.currentVerseId,
      mode: "speech",
      repeatTarget: this.repeatTarget,
      repeatCurrent: repeatCycle,
      trackInfo: {
        chanterName: "Sanskrit Voice Synthesizer",
        tradition: "Classical Vedic Chanting",
        engine: "Browser Speech Voice",
      },
    });

    this.speechTimer = setInterval(() => {
      const nextTime = this.state.currentTime + 1;
      if (nextTime >= this.state.duration) {
        this.handleTrackCycleEnded();
      } else {
        this.updateState({ currentTime: nextTime });
      }
    }, 1000);

    speechSafetyEngine.speak(sanskritText, {
      lang: "sa",
      rate: speed,
      pitch: 0.95,
      onStart: () => {
        this.updateState({ isPlaying: true });
      },
      onEnd: () => {
        this.handleTrackCycleEnded();
      },
      onError: () => {
        this.stop();
      },
    });
  }

  public pause(): void {
    this.playRequestSeq++;
    if (this.isHtmlAudioMode() && this.audioEl) {
      this.audioEl.pause();
    }
    resilientAudioPlayer.stopCurrent();
    if (this.state.mode === "speech") {
      speechSafetyEngine.cancel();
      this.stopSpeechTimer();
    }
    this.updateState({ isPlaying: false, isLoading: false });
  }

  public resume(sanskritText?: string, speed?: number): void {
    this.unlockAudio();
    const targetSpeed = speed ?? this.currentSpeed;
    this.currentSpeed = targetSpeed;
    if (this.isHtmlAudioMode() && this.audioEl && this.audioEl.getAttribute("src")) {
      this.audioEl.playbackRate = targetSpeed;
      this.audioEl.play().catch(() => {
        if (sanskritText) {
          this.playWithSpeechFallback(sanskritText, targetSpeed, undefined, Math.max(1, this.state.repeatCurrent));
        }
      });
      this.updateState({ isPlaying: true, isLoading: false });
    } else if (this.currentVerseId && (sanskritText || this.currentSanskritText)) {
      this.play(this.currentVerseId, sanskritText || this.currentSanskritText || "", targetSpeed);
    }
  }

  public toggle(verseId: string, sanskritText: string, speed = 0.85): void {
    this.unlockAudio();
    if ((this.state.isPlaying || this.state.isLoading) && this.state.verseId === verseId) {
      this.pause();
    } else if (!this.state.isPlaying && this.state.verseId === verseId && this.state.mode !== "idle") {
      this.resume(sanskritText, speed);
    } else {
      this.play(verseId, sanskritText, speed);
    }
  }

  public seek(seconds: number): void {
    const clamped = Math.max(0, Math.min(this.state.duration, seconds));
    if (this.isHtmlAudioMode() && this.audioEl) {
      this.audioEl.currentTime = clamped;
    }
    this.updateState({ currentTime: clamped });
  }

  public stop(): void {
    this.playRequestSeq++;
    this.onSequenceCompleteCb = null;
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
        this.audioEl.removeAttribute("src");
        this.audioEl.load();
      } catch {}
    }
    resilientAudioPlayer.stopCurrent();
    speechSafetyEngine.cancel();
    this.stopSpeechTimer();
    this.updateState({
      isPlaying: false,
      isLoading: false,
      currentTime: 0,
      mode: "idle",
      repeatCurrent: 0,
    });
  }

  /**
   * Calmly read a bilingual verse meaning aloud (used in Between-Meetings Mode).
   */
  public async speakMeaningAloud(
    verseId: string,
    meaningText: string,
    lang: "en" | "hi" = "en",
    speed = 0.92
  ): Promise<void> {
    this.unlockAudio();
    this.stopMeaningAloud();
    const cleaned = meaningText.trim();
    if (!cleaned) return;

    soundEngine.setDucking(true);

    return new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        this.meaningResolve = null;
        if (!this.state.isPlaying) {
          soundEngine.setDucking(false);
        }
        resolve();
      };
      this.meaningResolve = done;

      void (async () => {
        try {
          const res = await ttsService.synthesizeVerse(`meaning_${lang}_${verseId}`, cleaned, {
            language: lang,
            voiceName: lang === "hi" ? "hi-IN-Neural2-A" : "en-IN-Neural2-A",
            speed,
          });
          if (settled) return;
          if (!res.isSyntheticDrone && res.audioUrl && typeof Audio !== "undefined") {
            if (!this.meaningAudioEl) {
              this.meaningAudioEl = new Audio();
            }
            this.meaningAudioEl.onended = done;
            this.meaningAudioEl.onerror = done;
            this.meaningAudioEl.src = res.audioUrl;
            this.meaningAudioEl.playbackRate = speed;
            await this.meaningAudioEl.play();
            return;
          }
        } catch {
          // Fallback to Web Speech API
        }

        if (settled) return;
        speechSafetyEngine.speak(cleaned, {
          lang: lang === "hi" ? "hi" : "en",
          rate: speed,
          pitch: 0.96,
          onEnd: done,
          onError: done,
        });
      })();
    });
  }

  public stopMeaningAloud(): void {
    if (this.meaningAudioEl) {
      try {
        this.meaningAudioEl.onended = null;
        this.meaningAudioEl.onerror = null;
        this.meaningAudioEl.pause();
        this.meaningAudioEl.currentTime = 0;
      } catch {}
    }
    speechSafetyEngine.cancel();
    if (this.meaningResolve) {
      const r = this.meaningResolve;
      this.meaningResolve = null;
      r();
    }
  }

  public stopWord(): void {
    this.wordRequestSeq++;
    if (this.wordSafetyTimer) {
      clearTimeout(this.wordSafetyTimer);
      this.wordSafetyTimer = null;
    }
    if (this.wordAudioEl) {
      try {
        this.wordAudioEl.onended = null;
        this.wordAudioEl.onerror = null;
        this.wordAudioEl.pause();
        this.wordAudioEl.currentTime = 0;
      } catch {}
    }
    if (!this.state.isPlaying) {
      soundEngine.setDucking(false);
    }
    if (this.wordResolve) {
      const resolvePrev = this.wordResolve;
      this.wordResolve = null;
      resolvePrev();
    }
  }

  /**
   * Pronounce a single Sanskrit word via server neural TTS (with Web Audio & Web Speech fallback)
   * without interrupting shloka progress state, and resolve ONLY once speaking finishes.
   */
  public async speakWord(wordText: string, speed = 0.82): Promise<void> {
    this.unlockAudio();
    this.stopWord();

    const cleaned = wordText.trim();
    if (!cleaned) return;

    const seq = ++this.wordRequestSeq;
    soundEngine.setDucking(true);

    return new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (this.wordSafetyTimer) {
          clearTimeout(this.wordSafetyTimer);
          this.wordSafetyTimer = null;
        }
        this.wordResolve = null;
        if (!this.state.isPlaying) {
          soundEngine.setDucking(false);
        }
        resolve();
      };
      this.wordResolve = finish;

      // Hard safety ceiling so UI "Speaking..." never stays stuck forever
      this.wordSafetyTimer = setTimeout(finish, 12000);

      void (async () => {
        try {
          const key = `word_${Array.from(cleaned)
            .map((c) => c.codePointAt(0)?.toString(16) || "")
            .join("")
            .slice(0, 32)}`;

          const res = await ttsService.synthesizeVerse(key, cleaned, {
            voiceName: this.selectedVoiceName,
            speed,
            language: "sa",
          });

          if (settled || seq !== this.wordRequestSeq) {
            finish();
            return;
          }

          if (!res.isSyntheticDrone && res.audioUrl) {
            // Try HTML5 Audio first
            if (typeof Audio !== "undefined") {
              try {
                if (!this.wordAudioEl) {
                  this.wordAudioEl = new Audio();
                }
                this.wordAudioEl.onended = finish;
                this.wordAudioEl.onerror = () => {
                  if (settled || seq !== this.wordRequestSeq) {
                    finish();
                    return;
                  }
                  speechSafetyEngine.speak(cleaned, {
                    lang: "sa",
                    rate: speed,
                    onEnd: finish,
                    onError: finish,
                  });
                };
                this.wordAudioEl.src = res.audioUrl;
                this.wordAudioEl.playbackRate = speed;
                await this.wordAudioEl.play();
                return;
              } catch {
                // HTML5 Audio blocked -> try Web Audio decodeAudioData before Web Speech
              }
            }

            if (settled || seq !== this.wordRequestSeq) {
              finish();
              return;
            }

            try {
              await resilientAudioPlayer.play(res.audioUrl, {
                playbackRate: speed,
                revokeOnEnd: false,
                onEnd: finish,
                onError: () => {
                  if (settled || seq !== this.wordRequestSeq) {
                    finish();
                    return;
                  }
                  speechSafetyEngine.speak(cleaned, {
                    lang: "sa",
                    rate: speed,
                    onEnd: finish,
                    onError: finish,
                  });
                },
              });
              return;
            } catch {
              // Fall through to Web Speech API
            }
          }
        } catch {
          // Fall through to Web Speech API
        }

        if (settled || seq !== this.wordRequestSeq) {
          finish();
          return;
        }

        speechSafetyEngine.speak(cleaned, {
          lang: "sa",
          rate: speed,
          onEnd: finish,
          onError: finish,
        });
      })();
    });
  }

  private stopSpeechTimer() {
    if (this.speechTimer) {
      clearInterval(this.speechTimer);
      this.speechTimer = null;
    }
  }
}

export const recitationEngine = new ShlokaRecitationEngine();
