import type { AvailabilityFilter, PanditProfile } from "../types/pandit";

export interface SpecificRitualOption {
  name: string;
  category: string;
  count: number;
}

export interface LanguageOption {
  language: string;
  count: number;
}

export interface AdvancedPanditFilterCriteria {
  searchQuery: string;
  tradition: string;
  selectedLanguage: string;
  selectedLanguages: string[];
  ritualCategory: string;
  specificRitual: string;
  availability: AvailabilityFilter;
  verifiedOnly: boolean;
  peerEndorsedOnly: boolean;
}

export const AVAILABILITY_FILTER_OPTIONS: readonly {
  value: AvailabilityFilter;
  label: string;
}[] = [
  { value: "all", label: "All Availability" },
  { value: "available_now", label: "Available Now" },
  { value: "willing_to_travel", label: "Available & Outstation Travel" },
  { value: "local_only", label: "Local City Only" },
  { value: "by_appointment", label: "By Appointment / Waitlist" },
];

/**
 * Extracts distinct specific ritual types across all Purohit profiles,
 * optionally scoped to a selected ritual category, sorted by frequency then name.
 */
export function extractSpecificRitualTypes(
  pandits: PanditProfile[],
  ritualCategory = "All"
): SpecificRitualOption[] {
  const catLower = ritualCategory.toLowerCase();
  const map = new Map<string, { name: string; category: string; panditIds: Set<string> }>();

  for (const pandit of pandits) {
    for (const ritual of pandit.rituals) {
      if (ritualCategory !== "All" && ritual.category.toLowerCase() !== catLower) {
        continue;
      }
      const key = ritual.name.trim().toLowerCase();
      if (!key) continue;
      const existing = map.get(key);
      if (existing) {
        existing.panditIds.add(pandit.id);
      } else {
        map.set(key, {
          name: ritual.name.trim(),
          category: ritual.category,
          panditIds: new Set([pandit.id]),
        });
      }
    }
  }

  return Array.from(map.values())
    .map((entry) => ({
      name: entry.name,
      category: entry.category,
      count: entry.panditIds.size,
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.name.localeCompare(b.name);
    });
}

/**
 * Extracts distinct languages spoken across all Purohit profiles with scholar counts.
 */
export function extractLanguagesWithCounts(pandits: PanditProfile[]): LanguageOption[] {
  const counts = new Map<string, number>();
  for (const pandit of pandits) {
    const uniqueLangs = new Set(pandit.languages.map((l) => l.trim()).filter(Boolean));
    for (const lang of uniqueLangs) {
      counts.set(lang, (counts.get(lang) || 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([language, count]) => ({ language, count }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.language.localeCompare(b.language);
    });
}

/**
 * Filters Vedic Purohits across tradition, specific ritual types, ritual category,
 * languages spoken (dropdown + multi-select), availability, trust signals, and search query.
 */
export function filterPandits(
  pandits: PanditProfile[],
  criteria: AdvancedPanditFilterCriteria
): PanditProfile[] {
  const queryText = criteria.searchQuery.trim().toLowerCase();
  const specificRitualLower =
    criteria.specificRitual && criteria.specificRitual !== "All"
      ? criteria.specificRitual.trim().toLowerCase()
      : "";
  const catLower =
    criteria.ritualCategory && criteria.ritualCategory !== "All"
      ? criteria.ritualCategory.trim().toLowerCase()
      : "";

  const requiredLanguages = new Set<string>();
  if (criteria.selectedLanguage && criteria.selectedLanguage !== "All") {
    requiredLanguages.add(criteria.selectedLanguage.trim().toLowerCase());
  }
  for (const lang of criteria.selectedLanguages || []) {
    const clean = lang.trim().toLowerCase();
    if (clean && clean !== "all") {
      requiredLanguages.add(clean);
    }
  }

  return pandits.filter((pandit) => {
    // 1. Tradition filter
    if (criteria.tradition !== "All" && pandit.tradition !== criteria.tradition) {
      return false;
    }

    // 2. Languages spoken (supports both single dropdown and multi-language selection)
    if (requiredLanguages.size > 0) {
      const panditLangs = new Set(pandit.languages.map((l) => l.trim().toLowerCase()));
      for (const reqLang of requiredLanguages) {
        if (!panditLangs.has(reqLang)) {
          return false;
        }
      }
    }

    // 3. Broad ritual category filter
    if (catLower) {
      const hasRitualInCat = pandit.rituals.some((r) => r.category.toLowerCase() === catLower);
      if (!hasRitualInCat) return false;
    }

    // 4. Specific ritual type filter
    if (specificRitualLower) {
      const hasSpecificRitual = pandit.rituals.some(
        (r) =>
          r.name.trim().toLowerCase() === specificRitualLower ||
          r.name.trim().toLowerCase().includes(specificRitualLower)
      );
      if (!hasSpecificRitual) return false;
    }

    // 5. Availability filter
    if (criteria.availability === "available_now" && !pandit.isAvailable) {
      return false;
    }
    if (
      criteria.availability === "willing_to_travel" &&
      (!pandit.isAvailable || !pandit.location.willingToTravel)
    ) {
      return false;
    }
    if (criteria.availability === "local_only" && pandit.location.willingToTravel) {
      return false;
    }
    if (criteria.availability === "by_appointment" && pandit.isAvailable) {
      return false;
    }

    // 6. Verified Only
    if (criteria.verifiedOnly && !pandit.isVerified) {
      return false;
    }

    // 7. Peer Endorsed Only
    if (
      criteria.peerEndorsedOnly &&
      (!pandit.peerEndorsements || pandit.peerEndorsements.length === 0)
    ) {
      return false;
    }

    // 8. Free-text Search query (name, title, city, state, ritual, language, tradition)
    if (queryText) {
      const matchesName = pandit.name.toLowerCase().includes(queryText);
      const matchesTitle = pandit.title.toLowerCase().includes(queryText);
      const matchesCity = pandit.location.city.toLowerCase().includes(queryText);
      const matchesState = pandit.location.state.toLowerCase().includes(queryText);
      const matchesLanguage = pandit.languages.some((l) => l.toLowerCase().includes(queryText));
      const matchesRitual = pandit.rituals.some(
        (r) =>
          r.name.toLowerCase().includes(queryText) ||
          (r.sanskritName && r.sanskritName.includes(criteria.searchQuery.trim()))
      );
      const matchesTradition = pandit.tradition.toLowerCase().includes(queryText);
      return (
        matchesName ||
        matchesTitle ||
        matchesCity ||
        matchesState ||
        matchesLanguage ||
        matchesRitual ||
        matchesTradition
      );
    }

    return true;
  });
}

export function countActiveAdvancedFilters(criteria: AdvancedPanditFilterCriteria): number {
  let count = 0;
  if (criteria.searchQuery.trim()) count++;
  if (criteria.tradition !== "All") count++;
  if (criteria.selectedLanguage !== "All") count++;
  count += criteria.selectedLanguages.length;
  if (criteria.ritualCategory !== "All") count++;
  if (criteria.specificRitual !== "All") count++;
  if (criteria.availability !== "all") count++;
  if (criteria.verifiedOnly) count++;
  if (criteria.peerEndorsedOnly) count++;
  return count;
}
