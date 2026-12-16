/**
 * Audio & Recitation Engine Verification Suite
 * Verifies:
 * 1. Devanagari -> phonetic fallback transliteration for Web Speech when Indic OS voices are absent
 * 2. /api/tts/synthesize returns real spoken WAV (gemini-3.8-flash-lite-tts) with RIFF/WAVE header
 *    and isSyntheticDrone === false when GEMINI_API_KEY is available
 * 3. resilientAudioPlayer validates 24kHz WAV buffers cleanly
 */

import assert from "node:assert/strict";
import http from "node:http";
import { createApiApp } from "../api/app.js";
import { devanagariToPhonetic } from "../utils/speech.js";
import { resilientAudioPlayer } from "../utils/resilientAudioPlayer.js";

async function run() {
  console.log("=================================================================");
  console.log("🔊 Running Word Audio & Shloka Audio Verification Tests");
  console.log("=================================================================\n");

  // 1. Phonetic transliteration fallback tests
  const singleWordPhonetic = devanagariToPhonetic("योगः");
  assert.ok(
    singleWordPhonetic.toLowerCase().includes("yog") && singleWordPhonetic.length >= 4,
    `Devanagari single word transliterates cleanly: "${singleWordPhonetic}"`
  );

  const phrasePhonetic = devanagariToPhonetic("कर्मण्येवाधिकारस्ते");
  assert.ok(
    phrasePhonetic.toLowerCase().includes("karm") && !/[\u0900-\u097F]/.test(phrasePhonetic),
    `Devanagari compound phrase strips all Devanagari chars for English fallback: "${phrasePhonetic}"`
  );

  // 2. Live Express TTS endpoint verification (Word Audio & Shloka Audio)
  const app = createApiApp();
  const server = http.createServer(app);

  await new Promise((resolve) => server.listen(0, resolve));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 3000;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // Health check reports Gemini TTS availability cleanly
    const healthRes = await fetch(`${baseUrl}/api/tts/health`);
    assert.equal(healthRes.status, 200, "GET /api/tts/health returns 200");
    const healthJson = await healthRes.json();
    assert.equal(healthJson.success, true, "/api/tts/health succeeds");
    assert.ok(healthJson.data?.providers?.geminiTts, "/api/tts/health includes geminiTts status");

    // Word synthesis
    const wordRes = await fetch(`${baseUrl}/api/tts/synthesize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "कर्मणि",
        verseId: "word_test",
        language: "sa",
        speed: 0.85,
      }),
    });
    assert.equal(wordRes.status, 200, "Word Audio synthesis returns HTTP 200");
    const wordJson = await wordRes.json();
    assert.equal(wordJson.success, true, "Word Audio response marked success");
    assert.ok(wordJson.data?.audioBase64?.length > 500, "Word Audio returned playable audio payload");

    if (process.env.GEMINI_API_KEY) {
      assert.equal(
        wordJson.data?.isSyntheticDrone,
        false,
        "Word Audio synthesized real neural speech (not deterministic drone)"
      );
      const validation = await resilientAudioPlayer.validateAudioSource(wordJson.data.audioBase64);
      assert.equal(validation.isValid, true, "Word Audio WAV passes resilientAudioPlayer validation");
      assert.equal(validation.format, "wav", "Word Audio container is RIFF WAV");
    }

    // Shloka synthesis
    const shlokaRes = await fetch(`${baseUrl}/api/tts/synthesize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "योगः कर्मसु कौशलम्",
        verseId: "shloka_test",
        language: "sa",
        speed: 0.85,
      }),
    });
    assert.equal(shlokaRes.status, 200, "Shloka Audio synthesis returns HTTP 200");
    const shlokaJson = await shlokaRes.json();
    assert.equal(shlokaJson.success, true, "Shloka Audio response marked success");
    if (process.env.GEMINI_API_KEY) {
      assert.equal(
        shlokaJson.data?.isSyntheticDrone,
        false,
        "Shloka Audio synthesized real neural speech (not deterministic drone)"
      );
      const shlokaVal = await resilientAudioPlayer.validateAudioSource(shlokaJson.data.audioBase64);
      assert.equal(shlokaVal.isValid, true, "Shloka Audio WAV passes resilientAudioPlayer validation");
    }

    console.log("✅ All Word Audio & Shloka Audio backend + phonetic tests passed!");
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((err) => {
  console.error("❌ audio-playback.test failed:", err);
  process.exit(1);
});
