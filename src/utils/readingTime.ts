/**
 * Verse Reading & Contemplation Time Estimator
 * Computes a calm, realistic estimate of time required to read, chant,
 * and contemplate a sacred verse based on standard reading speed (~190 WPM)
 * plus a Sanskrit chanting/contemplation factor.
 */

export interface ReadingTimeEstimate {
  minutes: number;
  seconds: number;
  wordCount: number;
  label: string;
  detailedLabel: string;
}

export interface ReadingTimeInput {
  body?: string;
  transliteration?: string;
  meaning?: string;
  commentary?: string;
  subtitle?: string;
}

function countWords(text?: string): number {
  if (!text || typeof text !== "string") return 0;
  const cleaned = text.replace(/[\|\।॥\n\r\t]+/g, " ").trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

/**
 * Standard prose reading speed: 190 words per minute.
 * Sanskrit verse chanting / Devanagari reading speed: ~65 words per minute.
 * Contemplation pause buffer: 25 seconds for absorbing the verse meaning.
 */
export function estimateVerseReadingTime(input: ReadingTimeInput): ReadingTimeEstimate {
  const sanskritWords = countWords(input.body);
  const proseWords =
    countWords(input.transliteration) +
    countWords(input.meaning) +
    countWords(input.commentary) +
    countWords(input.subtitle);

  const totalWords = sanskritWords + proseWords;

  const sanskritSeconds = (sanskritWords / 65) * 60;
  const proseSeconds = (proseWords / 190) * 60;
  const contemplationBufferSeconds = totalWords > 0 ? 25 : 0;

  const totalSeconds = Math.max(45, Math.round(sanskritSeconds + proseSeconds + contemplationBufferSeconds));
  const minutes = Math.max(1, Math.round(totalSeconds / 60));

  const label = `${minutes} min read`;
  const detailedLabel =
    minutes === 1
      ? "~1 min to read & contemplate"
      : `~${minutes} min to read & contemplate`;

  return {
    minutes,
    seconds: totalSeconds,
    wordCount: totalWords,
    label,
    detailedLabel,
  };
}
