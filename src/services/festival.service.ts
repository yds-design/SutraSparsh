import type { FestivalCalendarFile, FestivalConfigFile } from "../types/festival";
import { DEFAULT_FESTIVAL_CONFIG } from "../data/festivalDefaults";
import { getIstYear, validateFestivalCalendar } from "../utils/festivalEngine";

/**
 * Fetches runtime /festival-config.json.
 * Falls back cleanly to bundled DEFAULT_FESTIVAL_CONFIG if unavailable or malformed.
 */
export async function fetchFestivalConfig(): Promise<FestivalConfigFile> {
  if (typeof fetch === "undefined") {
    return { ...DEFAULT_FESTIVAL_CONFIG, overrides: {} };
  }
  try {
    const res = await fetch("/festival-config.json", { cache: "no-store" });
    if (!res.ok) {
      return { ...DEFAULT_FESTIVAL_CONFIG, overrides: {} };
    }
    const json = (await res.json()) as Partial<FestivalConfigFile>;
    if (!json || typeof json !== "object") {
      return { ...DEFAULT_FESTIVAL_CONFIG, overrides: {} };
    }
    const density =
      json.density === "low" || json.density === "medium" || json.density === "high"
        ? json.density
        : DEFAULT_FESTIVAL_CONFIG.density;

    return {
      version: typeof json.version === "string" ? json.version : DEFAULT_FESTIVAL_CONFIG.version,
      enabled: typeof json.enabled === "boolean" ? json.enabled : true,
      density,
      showBadge: typeof json.showBadge === "boolean" ? json.showBadge : true,
      defaultYear: typeof json.defaultYear === "number" ? json.defaultYear : DEFAULT_FESTIVAL_CONFIG.defaultYear,
      overrides: json.overrides && typeof json.overrides === "object" ? json.overrides : {},
    };
  } catch {
    return { ...DEFAULT_FESTIVAL_CONFIG, overrides: {} };
  }
}

/**
 * Fetches /festivals-<year>.json.
 * Returns null if the year file does not exist or fails validation so nothing is shown.
 */
export async function fetchFestivalCalendarForYear(
  year: number
): Promise<FestivalCalendarFile | null> {
  if (typeof fetch === "undefined") return null;
  if (!Number.isInteger(year) || year < 2024 || year > 2100) return null;

  try {
    const res = await fetch(`/festivals-${year}.json`, { cache: "no-store" });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("json") && contentType.includes("text/html")) {
      // SPA fallback returned index.html for a missing year JSON file
      return null;
    }
    const data = (await res.json()) as FestivalCalendarFile;
    const validation = validateFestivalCalendar(data);
    if (!validation.valid) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

/**
 * Loads active config and the matching IST year's calendar file.
 * When `previewMode` is true and the current year has no file, checks `config.defaultYear`
 * so `?festivalPreview=<id>` works locally even before 2027 begins.
 */
export async function loadFestivalRuntimeState(options?: {
  nowMs?: number;
  previewMode?: boolean;
}): Promise<{
  config: FestivalConfigFile;
  calendar: FestivalCalendarFile | null;
  year: number;
}> {
  const nowMs = options?.nowMs ?? Date.now();
  const config = await fetchFestivalConfig();
  const istYear = getIstYear(nowMs);

  let calendar = await fetchFestivalCalendarForYear(istYear);
  if (!calendar && options?.previewMode && config.defaultYear && config.defaultYear !== istYear) {
    calendar = await fetchFestivalCalendarForYear(config.defaultYear);
    return { config, calendar, year: config.defaultYear };
  }

  return { config, calendar, year: istYear };
}
