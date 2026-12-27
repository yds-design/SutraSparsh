import type { FestivalCalendarFile, FestivalConfigFile } from "../types/festival";

/**
 * Bundled safe defaults used ONLY when /festival-config.json fails to load.
 * Does NOT force any unverified festival to display on the public site.
 */
export const DEFAULT_FESTIVAL_CONFIG: FestivalConfigFile = {
  version: "1.0.0",
  enabled: true,
  density: "medium",
  showBadge: true,
  defaultYear: 2027,
  overrides: {},
};

/**
 * Empty fallback when a requested year has no festivals-<year>.json file.
 * Rule: "A year with no file shows nothing."
 */
export function createEmptyCalendarForYear(year: number): FestivalCalendarFile {
  return {
    year,
    region: "New Delhi, India",
    timezone: "Asia/Kolkata",
    calendarSystem: "Purnimanta (with Amanta cross-reference)",
    note: `No verified festival calendar file (/festivals-${year}.json) is published for ${year}.`,
    festivals: [],
  };
}
