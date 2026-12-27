/**
 * Gemini Speech Synthesis Service (Server-Side)
 *
 * Synthesizes authentic spoken Sanskrit, Hindi, and English audio using
 * gemini-3.8-flash-lite-tts via the @google/genai Interactions API (v1beta).
 * Returns standard 24kHz 16-bit mono RIFF WAV audio buffers with exact duration calculation
 * and in-memory LRU caching so repeat word & shloka plays are instantaneous.
 */

import crypto from "node:crypto";
import type { GoogleGenAI } from "@google/genai";

// Lazily initialized v1beta client as required by gemini-3.8-flash-lite-tts
export let audioAi: GoogleGenAI | null = null;

export interface GeminiTtsSynthesizeParams {
  text: string;
  verseId?: string;
  language?: "sa" | "hi" | "en";
  gender?: "female" | "male";
  voiceName?: string;
  speed?: number;
}

export interface GeminiTtsResult {
  audioBase64: string;
  mimeType: "audio/wav";
  durationMs: number;
  verseId?: string;
  voiceName: string;
  language: "sa" | "hi" | "en";
  gender: "female" | "male";
  characterCount: number;
  cached: boolean;
  provider: "gemini-3.8-flash-lite-tts";
  pace: number;
  isSyntheticDrone: false;
}

interface CachedGeminiAudio {
  audioBase64: string;
  durationMs: number;
  voiceName: string;
  language: "sa" | "hi" | "en";
  gender: "female" | "male";
  characterCount: number;
  createdAt: number;
}

const MAX_CACHE_ENTRIES = 350;
const REQUEST_TIMEOUT_MS = 12000;

/**
 * Inspects a RIFF WAV buffer to compute its true duration in milliseconds.
 */
function extractWavDurationMs(wavBuf: Buffer, fallbackTextLen: number, pace: number): number {
  try {
    if (
      wavBuf.length >= 44 &&
      wavBuf.subarray(0, 4).toString("ascii") === "RIFF" &&
      wavBuf.subarray(8, 12).toString("ascii") === "WAVE"
    ) {
      const byteRate = wavBuf.readUInt32LE(28);
      if (byteRate > 0) {
        // Scan chunks for 'data' in case extra metadata chunks precede 'data'
        let offset = 12;
        while (offset + 8 <= wavBuf.length) {
          const chunkId = wavBuf.subarray(offset, offset + 4).toString("ascii");
          const chunkSize = wavBuf.readUInt32LE(offset + 4);
          if (chunkId === "data") {
            const actualBytes = Math.min(chunkSize, wavBuf.length - (offset + 8));
            return Math.max(400, Math.round((actualBytes / byteRate) * 1000));
          }
          offset += 8 + chunkSize + (chunkSize % 2);
        }
        return Math.max(400, Math.round(((wavBuf.length - 44) / byteRate) * 1000));
      }
    }
  } catch {
    // Use text-length estimate below
  }
  return Math.max(900, Math.round((fallbackTextLen / 9.5) * (1 / Math.max(0.5, pace)) * 1000));
}

class GeminiTtsService {
  private static instance: GeminiTtsService;
  private cache: Map<string, CachedGeminiAudio> = new Map();
  private inFlight: Map<string, Promise<GeminiTtsResult>> = new Map();
  private sdkLoadFailed = false;

  public static getInstance(): GeminiTtsService {
    if (!GeminiTtsService.instance) {
      GeminiTtsService.instance = new GeminiTtsService();
    }
    return GeminiTtsService.instance;
  }

  private hasApiKey(): boolean {
    return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);
  }

  public isAvailable(): boolean {
    return !this.sdkLoadFailed && this.hasApiKey();
  }

  private async getClient(): Promise<GoogleGenAI | null> {
    if (!this.hasApiKey() || this.sdkLoadFailed) {
      return null;
    }
    if (audioAi) {
      return audioAi;
    }
    try {
      const { GoogleGenAI } = await import("@google/genai");
      audioAi = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        apiVersion: "v1beta",
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
      return audioAi;
    } catch (err: any) {
      this.sdkLoadFailed = true;
      console.warn(
        `[GeminiTTS] Optional package '@google/genai' could not be loaded (${err?.code || err?.message || err}). Run 'npm install' to enable Gemini TTS; continuing with fallback providers.`
      );
      return null;
    }
  }

  private getSpeechStyle(language: "sa" | "hi" | "en", isSingleWord: boolean, pace: number): string {
    const slowCue = pace <= 0.78 ? "very unhurried, deliberate, meditative pace" : "calm, steady, unhurried pace";
    if (language === "hi") {
      return isSingleWord
        ? `Clear, serene, accurate Hindi pronunciation of a single spiritual word at a ${slowCue}.`
        : `Warm, calm, reverent Hindi spiritual narration at a ${slowCue}, with gentle natural pauses.`;
    }
    if (language === "en") {
      return isSingleWord
        ? `Clear, warm, unhurried Indian-English pronunciation at a ${slowCue}.`
        : `Calm, thoughtful, unhurried Indian-English voice for a brief spiritual reflection at a ${slowCue}.`;
    }
    return isSingleWord
      ? `Authentic classical Sanskrit pronunciation of this single Devanagari word at a ${slowCue}. Articulate every vowel, visarga, anusvara, and consonant cleanly.`
      : `Authentic, serene, devotional classical Sanskrit Vedic shloka recitation at a ${slowCue}. Articulate every syllable, visarga, and danda pause clearly without background music.`;
  }

  public async synthesize(params: GeminiTtsSynthesizeParams): Promise<GeminiTtsResult> {
    if (!this.isAvailable()) {
      throw new Error("GEMINI_API_KEY is not configured for server-side TTS.");
    }
    const client = await this.getClient();
    if (!client) {
      throw new Error("Gemini TTS SDK (@google/genai) is unavailable. Run 'npm install' to enable it.");
    }

    const cleanedText = params.text
      .replace(/।/g, "। ")
      .replace(/॥/g, "॥ ")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleanedText) {
      throw new Error("Empty text cannot be synthesized.");
    }

    const language: "sa" | "hi" | "en" = params.language || "sa";
    const gender: "female" | "male" =
      params.gender === "male" ||
      params.voiceName?.endsWith("-B") ||
      params.voiceName?.endsWith("-C") ||
      params.voiceName?.includes("Male")
        ? "male"
        : "female";
    const pace = typeof params.speed === "number" ? Math.min(1.2, Math.max(0.55, params.speed)) : 0.85;
    const geminiVoice = gender === "male" ? "Charon" : "Kore";
    const voiceLabel =
      params.voiceName || `${language}-IN-SutraSparsh-${gender === "female" ? "Female" : "Male"}`;
    const isSingleWord = cleanedText.split(/\s+/).length <= 2 && cleanedText.length <= 36;
    const paceBucket = pace <= 0.78 ? "slow" : "normal";

    const cacheKey = crypto
      .createHash("sha256")
      .update(`gemini-tts:${cleanedText}:${language}:${geminiVoice}:${paceBucket}`)
      .digest("hex");

    // 1. Check LRU memory cache
    const hit = this.cache.get(cacheKey);
    if (hit) {
      // Refresh LRU insertion order
      this.cache.delete(cacheKey);
      this.cache.set(cacheKey, hit);
      return {
        audioBase64: hit.audioBase64,
        mimeType: "audio/wav",
        durationMs: hit.durationMs,
        verseId: params.verseId,
        voiceName: voiceLabel,
        language: hit.language,
        gender: hit.gender,
        characterCount: hit.characterCount,
        cached: true,
        provider: "gemini-3.8-flash-lite-tts",
        pace,
        isSyntheticDrone: false,
      };
    }

    // 2. Coalesce identical concurrent requests
    const pending = this.inFlight.get(cacheKey);
    if (pending) {
      return pending;
    }

    const style = this.getSpeechStyle(language, isSingleWord, pace);

    const task = (async (): Promise<GeminiTtsResult> => {
      let timeoutHandle: ReturnType<typeof setTimeout> | null = null;
      try {
        const callPromise = client.interactions.create({
          model: "gemini-3.8-flash-lite-tts",
          input: [
            {
              type: "text",
              text: cleanedText,
              annotations: [
                {
                  type: "speech_metadata",
                  style,
                },
              ],
            },
          ],
          response_format: { type: "audio" },
          generation_config: {
            speech_config: [
              {
                voice: geminiVoice,
              },
            ],
          },
          store: false,
        });

        const timeoutPromise = new Promise<never>((_, reject) => {
          timeoutHandle = setTimeout(() => {
            reject(new Error("Gemini TTS synthesis timed out"));
          }, REQUEST_TIMEOUT_MS);
        });

        const interaction = await Promise.race([callPromise, timeoutPromise]);
        const audio = interaction?.output_audio;

        if (!audio?.data || audio.data.length < 64) {
          throw new Error("Gemini TTS returned empty audio payload.");
        }

        const wavBuf = Buffer.from(audio.data, "base64");
        const durationMs = extractWavDurationMs(wavBuf, cleanedText.length, pace);

        if (this.cache.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = this.cache.keys().next().value;
          if (oldestKey) this.cache.delete(oldestKey);
        }

        this.cache.set(cacheKey, {
          audioBase64: audio.data,
          durationMs,
          voiceName: voiceLabel,
          language,
          gender,
          characterCount: cleanedText.length,
          createdAt: Date.now(),
        });

        return {
          audioBase64: audio.data,
          mimeType: "audio/wav",
          durationMs,
          verseId: params.verseId,
          voiceName: voiceLabel,
          language,
          gender,
          characterCount: cleanedText.length,
          cached: false,
          provider: "gemini-3.8-flash-lite-tts",
          pace,
          isSyntheticDrone: false,
        };
      } finally {
        if (timeoutHandle) clearTimeout(timeoutHandle);
        this.inFlight.delete(cacheKey);
      }
    })();

    this.inFlight.set(cacheKey, task);
    return task;
  }
}

export const geminiTtsService = GeminiTtsService.getInstance();
