import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import {
  Search,
  Filter,
  ShieldCheck,
  Award,
  Sparkles,
  Heart,
  Phone,
  MessageSquare,
  CheckCircle2,
  Calendar,
  X,
  Compass,
  Building2,
  BookOpen,
  Info,
  UserCheck,
  SlidersHorizontal,
  Languages,
  Clock,
  Flame,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
} from "lucide-react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../services/firebase.client";
import { panditService } from "../../services/pandit.service";
import type { AvailabilityFilter, PanditProfile } from "../../types/pandit";
import {
  AVAILABILITY_FILTER_OPTIONS,
  countActiveAdvancedFilters,
  extractLanguagesWithCounts,
  extractSpecificRitualTypes,
  filterPandits,
} from "../../utils/panditFilters";
import { PanditProfileCard } from "./PanditProfileCard";
import { PanditProfileModal } from "./PanditProfileModal";
import { PanditOnboardingModal } from "./PanditOnboardingModal";
import { PanditReviewsDrawer } from "./PanditReviewsDrawer";
import { PaperCutLandscape } from "../PaperCutLandscape";
import { ModalPortal } from "../ModalPortal";
import {
  dismissPendingContactCheckIn,
  getPendingContactCheckIn,
  trackPanditEvent,
  type PendingContactCheckIn,
} from "../../utils/panditTelemetry";
import { type AppTheme } from "../../types";

export interface PanditServicesViewProps {
  theme?: AppTheme;
  onNavigateTab?: (tab: string) => void;
  initialSearchQuery?: string;
  initialRitualCategory?: string;
}

export const PanditServicesView: React.FC<PanditServicesViewProps> = ({
  theme = "light",
  onNavigateTab,
  initialSearchQuery = "",
  initialRitualCategory = "All",
}) => {
  const isLight = theme === "light";

  // Reactive Pandits state from panditService
  const [pandits, setPandits] = useState<PanditProfile[]>(() => panditService.getAllPandits());
  const [isOnboardingModalOpen, setIsOnboardingModalOpen] = useState<boolean>(false);

  useEffect(() => {
    const unsub = panditService.subscribe(() => {
      setPandits(panditService.getAllPandits());
    });
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        panditService.syncReviewsFromFirestore().catch(() => {
          // Offline-first fallback already active
        });
      }
    });
    return () => {
      unsub();
      unsubAuth();
    };
  }, []);

  // Filter States (Core + Advanced)
  const [selectedTradition, setSelectedTradition] = useState<string>("All");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("All");
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [selectedRitualCategory, setSelectedRitualCategory] = useState<string>(
    initialRitualCategory || "All"
  );
  const [selectedSpecificRitual, setSelectedSpecificRitual] = useState<string>("All");
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>("all");
  const [searchQuery, setSearchQuery] = useState<string>(initialSearchQuery || "");
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(false);
  const [peerEndorsedOnly, setPeerEndorsedOnly] = useState<boolean>(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(false);

  // Collapsed by default: tracks explicitly expanded Pandit ji cards
  const [expandedPanditIds, setExpandedPanditIds] = useState<Set<string>>(() => new Set());
  const [pendingCheckIn, setPendingCheckIn] = useState<PendingContactCheckIn | null>(null);
  const handledDeepLinkRef = useRef<string | null>(null);

  // Auto-expand & scroll to shared Pandit Ji deep-link (?tab=services&pandit={id}&utm_source=card_share)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const targetPanditId = params.get("pandit");
    if (!targetPanditId || handledDeepLinkRef.current === targetPanditId) return;

    const match = pandits.find((p) => p.id === targetPanditId);
    if (!match) return;

    handledDeepLinkRef.current = targetPanditId;
    setExpandedPanditIds(new Set([match.id]));

    trackPanditEvent({
      event: "pandit_card_shared_landing",
      pandit_id: match.id,
      attribution_id: params.get("ref") || undefined,
      referrer_channel: params.get("utm_source") || "direct",
    });

    const scrollTimer = setTimeout(() => {
      const el = document.getElementById(`pandit-card-${match.id}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 180);

    return () => clearTimeout(scrollTimer);
  }, [pandits]);

  // Subtle post-contact check-in prompt (>=24h after user clicked Call or WhatsApp)
  useEffect(() => {
    const checkIn = getPendingContactCheckIn();
    if (checkIn) {
      setPendingCheckIn(checkIn);
    }
  }, []);

  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setSearchQuery(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  useEffect(() => {
    if (initialRitualCategory) {
      setSelectedRitualCategory(initialRitualCategory);
      setSelectedSpecificRitual("All");
    }
  }, [initialRitualCategory]);

  // Selected Pandit IDs (live derived so ratings & review counts update instantaneously)
  const [selectedPanditForModalId, setSelectedPanditForModalId] = useState<string | null>(null);
  const [selectedPanditForReviewsId, setSelectedPanditForReviewsId] = useState<string | null>(null);
  const [reviewsInitialView, setReviewsInitialView] = useState<"list" | "write">("list");

  // Portaled Paper-Cut Toast Notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const selectedPanditForModal = useMemo(
    () =>
      selectedPanditForModalId
        ? pandits.find((p) => p.id === selectedPanditForModalId) || null
        : null,
    [pandits, selectedPanditForModalId]
  );

  const selectedPanditForReviews = useMemo(
    () =>
      selectedPanditForReviewsId
        ? pandits.find((p) => p.id === selectedPanditForReviewsId) || null
        : null,
    [pandits, selectedPanditForReviewsId]
  );

  // Unique Traditions, Languages & Specific Ritual Types
  const traditions = useMemo(() => {
    const list = Array.from(new Set(pandits.map((p) => p.tradition)));
    return ["All", ...list];
  }, [pandits]);

  const languagesWithCounts = useMemo(
    () => extractLanguagesWithCounts(pandits),
    [pandits]
  );

  const languages = useMemo(
    () => ["All", ...languagesWithCounts.map((l) => l.language)],
    [languagesWithCounts]
  );

  const specificRituals = useMemo(
    () => extractSpecificRitualTypes(pandits, selectedRitualCategory),
    [pandits, selectedRitualCategory]
  );

  const ritualCategories = ["All", "Samskara", "Puja", "Homa"];

  const filterCriteria = useMemo(
    () => ({
      searchQuery,
      tradition: selectedTradition,
      selectedLanguage,
      selectedLanguages,
      ritualCategory: selectedRitualCategory,
      specificRitual: selectedSpecificRitual,
      availability: availabilityFilter,
      verifiedOnly,
      peerEndorsedOnly,
    }),
    [
      searchQuery,
      selectedTradition,
      selectedLanguage,
      selectedLanguages,
      selectedRitualCategory,
      selectedSpecificRitual,
      availabilityFilter,
      verifiedOnly,
      peerEndorsedOnly,
    ]
  );

  const activeFilterCount = useMemo(
    () => countActiveAdvancedFilters(filterCriteria),
    [filterCriteria]
  );

  const toggleLanguageFilter = (lang: string) => {
    setSelectedLanguages((prev) =>
      prev.includes(lang) ? prev.filter((item) => item !== lang) : [...prev, lang]
    );
  };

  const resetAllFilters = () => {
    setSelectedTradition("All");
    setSelectedLanguage("All");
    setSelectedLanguages([]);
    setSelectedRitualCategory("All");
    setSelectedSpecificRitual("All");
    setAvailabilityFilter("all");
    setSearchQuery("");
    setVerifiedOnly(false);
    setPeerEndorsedOnly(false);
  };

  // Filtered List
  const filteredPandits = useMemo(
    () => filterPandits(pandits, filterCriteria),
    [pandits, filterCriteria]
  );

  const togglePanditExpanded = useCallback((id: string) => {
    setExpandedPanditIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const allVisibleExpanded = useMemo(
    () =>
      filteredPandits.length > 0 &&
      filteredPandits.every((p) => expandedPanditIds.has(p.id)),
    [filteredPandits, expandedPanditIds]
  );

  const handleToggleAllPandits = useCallback(() => {
    setExpandedPanditIds((prev) => {
      if (filteredPandits.length > 0 && filteredPandits.every((p) => prev.has(p.id))) {
        const next = new Set(prev);
        filteredPandits.forEach((p) => next.delete(p.id));
        return next;
      }
      const next = new Set(prev);
      filteredPandits.forEach((p) => next.add(p.id));
      return next;
    });
  }, [filteredPandits]);

  // Schema.org Structured Data for SEO (ProfessionalService / LocalBusiness schema)
  const structuredData = useMemo(() => {
    return {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Verified Vedic Pandit Directory & Ritual Services - sutraSparsh",
      description:
        "Direct connection with verified Vedic Purohits, Acharyas, and Ghanapaathis for authentic home and temple rituals with zero platform fees.",
      itemListElement: filteredPandits.map((p, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        item: {
          "@type": "ProfessionalService",
          name: p.name,
          description: `${p.title} with ${p.experienceYears} years experience. Specializing in ${p.rituals.map((r) => r.name).join(", ")}.`,
          address: {
            "@type": "PostalAddress",
            addressLocality: p.location.city,
            addressRegion: p.location.state,
            addressCountry: "IN",
          },
          ...(p.contactPrefs?.allowPublicListing ? { telephone: p.phone } : {}),
          knowsAbout: p.rituals.map((r) => r.name),
          knowsLanguage: p.languages,
          priceRange: "0 (Zero Platform Fees - Direct Facilitator)",
        },
      })),
    };
  }, [filteredPandits]);

  return (
    <div className="pandit-services-container max-w-6xl mx-auto px-2 sm:px-4 py-3 sm:py-4 space-y-4 text-[var(--pc-ink)] animate-fadeIn">
      {/* Inject JSON-LD Schema into DOM */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* ════════════ 1. PAPER-CUT POOJA HERO BANNER: Zero-Fee Pure Facilitator Model ════════════ */}
      <section className="relative rounded-[24px] overflow-hidden shadow-[0_5px_0_var(--pc-edge),0_16px_26px_-14px_var(--pc-shadow-drop)] bg-[var(--pc-card)]">
        <div className="relative h-[156px] sm:h-[178px] overflow-hidden">
          <PaperCutLandscape
            edgeColor="var(--pc-card)"
            showBoat={true}
          />
          <div className="absolute inset-x-4 sm:inset-x-6 top-4 sm:top-5 z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-4">
            <div className="max-w-2xl space-y-1.5">
              <span className="pc-tag inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
                <Sparkles className="w-3 h-3 text-[#a8341d]" />
                <span>Zero-Fee Sacred Seva · पुरोहित सेवा</span>
              </span>
              <h1 className="pc-display text-xl sm:text-3xl font-extrabold leading-tight text-[#2a1f3d] drop-shadow-[0_1px_0_rgba(255,250,240,0.65)]">
                Vedic Purohit Directory &amp; Services
              </h1>
            </div>

            <button
              type="button"
              onClick={() => setIsOnboardingModalOpen(true)}
              className="pc-btn px-3.5 py-2 text-[11.5px] flex items-center gap-1.5 cursor-pointer shrink-0 self-start"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Join as Verified Purohit</span>
            </button>
          </div>
        </div>

        <div className="px-5 sm:px-6 pb-4 pt-1 space-y-2.5">
          <p className="text-xs sm:text-[13.5px] leading-snug text-[var(--pc-ink-soft)] max-w-3xl">
            Discover, filter, and directly connect with verified Panditjis via WhatsApp or Phone.
            sutraSparsh charges <strong className="text-[var(--pc-ink)]">0% platform fees</strong>—bridging devotees
            and authentic Vedic traditions with complete transparency and Maryada.
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t-2 border-dashed border-[var(--pc-edge)] text-[11.5px] font-semibold text-[var(--pc-ink)]">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#d9472b] flex-shrink-0" />
              <span>Veda Pathashala Verified</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#2a8a8c] flex-shrink-0" />
              <span>Peer Purohit Endorsements</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#3f8f4a] flex-shrink-0" />
              <span>Direct WhatsApp &amp; Call Connect</span>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════ 2. 24-HOUR COMMITMENT & NO-SHOW MITIGATION NOTICE ════════════ */}
      <aside
        className="rounded-[18px] bg-[#27306b] text-[#fff6e6] px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-[0_4px_0_#161b45] flex items-start gap-2.5 text-[11.5px] sm:text-xs leading-snug"
        aria-label="Mutual Commitment Protocol"
      >
        <div className="w-7 h-7 rounded-t-full rounded-b-md bg-[#f2a33a] text-[#2a1305] flex items-center justify-center shrink-0 mt-0.5">
          <Info className="w-3.5 h-3.5" />
        </div>
        <p className="text-[#ffe8c2]/90">
          <strong className="font-extrabold text-[#f6c453] tracking-wide mr-1.5">
            24h Confirmation Protocol:
          </strong>
          Because sutraSparsh is a zero-deposit trust model, a quick WhatsApp double-confirmation
          24 hours prior helps align samagri, muhurta, and priest schedule.
        </p>
      </aside>

      {/* ════════════ 3. COMPACT PAPER-CUT FILTER & SEARCH TOOLBAR ════════════ */}
      <section
        className="pc-card p-3 sm:p-3.5 space-y-2.5"
        aria-label="Directory Filters"
      >
        {/* Row 1: Compact Search Bar + Collapsible Filters Button */}
        <div className="flex items-center gap-2">
          <div className="pc-pill px-3 py-0.5 flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-[var(--pc-ink-soft)] shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Panditji, ritual, language, or city..."
              aria-label="Search Pandit directory"
              className="flex-1 bg-transparent border-0 outline-none text-xs sm:text-[13px] py-1.5 text-[var(--pc-ink)] placeholder:text-[var(--pc-ink-soft)] min-w-0"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="w-6 h-6 rounded-full bg-[var(--pc-paper-deep)] text-[var(--pc-ink)] flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Clear search query"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <button
            id="btn-toggle-purohit-filters"
            type="button"
            onClick={() => setShowAdvancedFilters((prev) => !prev)}
            aria-expanded={showAdvancedFilters}
            aria-controls="purohit-advanced-filters-panel"
            className={`px-3 py-2 rounded-2xl border-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
              showAdvancedFilters ||
              selectedTradition !== "All" ||
              selectedLanguage !== "All" ||
              selectedRitualCategory !== "All" ||
              selectedLanguages.length > 0 ||
              selectedSpecificRitual !== "All" ||
              availabilityFilter !== "all"
                ? "bg-[#2a2150] text-[#fff8ea] border-[#2a2150] shadow-[0_2px_0_#15102b]"
                : "bg-[var(--pc-paper)] text-[var(--pc-ink)] border-[var(--pc-edge)] hover:border-[#f2a33a]"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-[#f2a33a] text-[#2a1305] text-[10px] font-black tabular-nums leading-none">
                {activeFilterCount}
              </span>
            )}
            {showAdvancedFilters ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Row 2: Compact Quick Toggles + Live Count + Expand/Collapse All */}
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 pt-2 border-t border-dashed border-[var(--pc-edge)]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setAvailabilityFilter((prev) =>
                  prev === "available_now" ? "all" : "available_now"
                )
              }
              aria-pressed={availabilityFilter === "available_now"}
              className={`pc-chip !py-1 !px-2.5 !text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                availabilityFilter === "available_now" ? "pc-chip-active" : ""
              }`}
            >
              <Clock className="w-3 h-3" aria-hidden="true" />
              <span>Available Now</span>
            </button>

            <button
              type="button"
              onClick={() => setVerifiedOnly(!verifiedOnly)}
              aria-pressed={verifiedOnly}
              className={`pc-chip !py-1 !px-2.5 !text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                verifiedOnly ? "pc-chip-active" : ""
              }`}
            >
              <ShieldCheck className="w-3 h-3" aria-hidden="true" />
              <span>Verified</span>
            </button>

            <button
              type="button"
              onClick={() => setPeerEndorsedOnly(!peerEndorsedOnly)}
              aria-pressed={peerEndorsedOnly}
              className={`pc-chip !py-1 !px-2.5 !text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                peerEndorsedOnly ? "pc-chip-active" : ""
              }`}
            >
              <Award className="w-3 h-3" aria-hidden="true" />
              <span>Peer Endorsed</span>
            </button>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-extrabold text-[#d9472b] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset ({activeFilterCount})</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <span className="text-[11px] text-[var(--pc-ink-soft)] font-bold tabular-nums whitespace-nowrap">
              <strong className="text-[var(--pc-ink)]">{filteredPandits.length}</strong>/{pandits.length}{" "}
              priest{filteredPandits.length === 1 ? "" : "s"}
            </span>
            {filteredPandits.length > 0 && (
              <button
                id="btn-toggle-all-pandits"
                type="button"
                onClick={handleToggleAllPandits}
                aria-pressed={allVisibleExpanded}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--pc-paper)] border border-[var(--pc-edge)] hover:border-[#f2a33a] text-[11px] font-extrabold text-[var(--pc-ink)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ChevronsUpDown className="w-3 h-3 text-[#d9472b]" aria-hidden="true" />
                <span>{allVisibleExpanded ? "Collapse all" : "Expand all"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Full Filters Panel (Dropdowns + Category + Multi-Language + Quick Rituals) */}
        {showAdvancedFilters && (
          <div
            id="purohit-advanced-filters-panel"
            className="rounded-2xl bg-[var(--pc-paper)] border-2 border-dashed border-[var(--pc-edge)] p-3 sm:p-3.5 space-y-3 animate-fadeIn"
          >
            {/* Compact 4-Column Filter Selectors */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              <div>
                <label
                  htmlFor="filter-specific-ritual"
                  className="block text-[10px] font-extrabold uppercase tracking-wider text-[var(--pc-ink-soft)] mb-1"
                >
                  Specific Ritual
                </label>
                <select
                  id="filter-specific-ritual"
                  value={selectedSpecificRitual}
                  onChange={(e) => setSelectedSpecificRitual(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-[var(--pc-card)] border border-[var(--pc-edge)] text-[var(--pc-ink)] cursor-pointer font-semibold focus:border-[#f2a33a] outline-none"
                >
                  <option value="All">All Rituals ({specificRituals.length})</option>
                  {specificRituals.map((ritual) => (
                    <option key={ritual.name} value={ritual.name}>
                      {ritual.name} ({ritual.count})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-language-spoken"
                  className="block text-[10px] font-extrabold uppercase tracking-wider text-[var(--pc-ink-soft)] mb-1"
                >
                  Language
                </label>
                <select
                  id="filter-language-spoken"
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-[var(--pc-card)] border border-[var(--pc-edge)] text-[var(--pc-ink)] cursor-pointer font-semibold focus:border-[#f2a33a] outline-none"
                >
                  {languages.map((l) => (
                    <option key={l} value={l}>
                      {l === "All" ? "All Languages" : l}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-availability"
                  className="block text-[10px] font-extrabold uppercase tracking-wider text-[var(--pc-ink-soft)] mb-1"
                >
                  Availability
                </label>
                <select
                  id="filter-availability"
                  value={availabilityFilter}
                  onChange={(e) => setAvailabilityFilter(e.target.value as AvailabilityFilter)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-[var(--pc-card)] border border-[var(--pc-edge)] text-[var(--pc-ink)] cursor-pointer font-semibold focus:border-[#f2a33a] outline-none"
                >
                  {AVAILABILITY_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-tradition"
                  className="block text-[10px] font-extrabold uppercase tracking-wider text-[var(--pc-ink-soft)] mb-1"
                >
                  Vedic Tradition
                </label>
                <select
                  id="filter-tradition"
                  value={selectedTradition}
                  onChange={(e) => setSelectedTradition(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-[var(--pc-card)] border border-[var(--pc-edge)] text-[var(--pc-ink)] cursor-pointer font-semibold focus:border-[#f2a33a] outline-none"
                >
                  {traditions.map((t) => (
                    <option key={t} value={t}>
                      {t === "All" ? "All Traditions" : t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Ritual Category Segmented Selector */}
            <div className="space-y-1.5 pt-2.5 border-t border-dashed border-[var(--pc-edge)]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-[var(--pc-ink)] inline-flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-[#d9472b]" aria-hidden="true" />
                  <span>Ritual Category</span>
                </span>
                {selectedRitualCategory !== "All" && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRitualCategory("All");
                      setSelectedSpecificRitual("All");
                    }}
                    className="text-[11px] font-bold text-[#d9472b] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div
                role="group"
                aria-label="Filter by ritual category"
                className="flex flex-wrap gap-1.5"
              >
                {ritualCategories.map((rc) => {
                  const active = selectedRitualCategory === rc;
                  return (
                    <button
                      key={rc}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedRitualCategory(rc);
                        setSelectedSpecificRitual("All");
                      }}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                        active
                          ? "bg-[#2a2150] text-[#fff8ea] border-[#2a2150] shadow-[0_2px_0_#15102b]"
                          : "bg-[var(--pc-card)] text-[var(--pc-ink)] border-[var(--pc-edge)] hover:border-[#f2a33a]"
                      }`}
                    >
                      {rc === "All" ? "All Categories" : rc}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Multi-Select Languages Spoken */}
            <div className="space-y-1.5 pt-2.5 border-t border-dashed border-[var(--pc-edge)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-[var(--pc-ink)] inline-flex items-center gap-1.5">
                  <Languages className="w-3.5 h-3.5 text-[#2a8a8c]" aria-hidden="true" />
                  <span>Languages (Multi-Select)</span>
                </span>
                {selectedLanguages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedLanguages([])}
                    className="text-[11px] font-bold text-[#d9472b] hover:underline cursor-pointer"
                  >
                    Clear ({selectedLanguages.length})
                  </button>
                )}
              </div>
              <div
                role="group"
                aria-label="Filter by multiple languages spoken"
                className="flex flex-wrap gap-1.5"
              >
                {languagesWithCounts.map(({ language, count }) => {
                  const active = selectedLanguages.includes(language);
                  return (
                    <button
                      key={language}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleLanguageFilter(language)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer inline-flex items-center gap-1 ${
                        active
                          ? "bg-[#ffd98a] text-[#4a2600] border-[#c9861f] shadow-[0_2px_0_rgba(140,80,15,0.25)]"
                          : "bg-[var(--pc-card)] text-[var(--pc-ink)] border-[var(--pc-edge)] hover:border-[#f2a33a]"
                      }`}
                    >
                      <span>{language}</span>
                      <span className="text-[10px] opacity-70 tabular-nums">({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Specific Ritual Quick Selectors */}
            <div className="space-y-1.5 pt-2.5 border-t border-dashed border-[var(--pc-edge)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-[var(--pc-ink)] inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#d9472b]" aria-hidden="true" />
                  <span>Quick Rituals</span>
                </span>
                {selectedSpecificRitual !== "All" && (
                  <button
                    type="button"
                    onClick={() => setSelectedSpecificRitual("All")}
                    className="text-[11px] font-bold text-[#d9472b] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div
                role="group"
                aria-label="Quick select specific Vedic ritual"
                className="flex flex-wrap gap-1.5"
              >
                {specificRituals.slice(0, 8).map((ritual) => {
                  const active = selectedSpecificRitual === ritual.name;
                  return (
                    <button
                      key={ritual.name}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setSelectedSpecificRitual(active ? "All" : ritual.name)
                      }
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                        active
                          ? "bg-[#ffd98a] text-[#4a2600] border-[#c9861f] shadow-[0_2px_0_rgba(140,80,15,0.25)]"
                          : "bg-[var(--pc-card)] text-[var(--pc-ink)] border-[var(--pc-edge)] hover:border-[#f2a33a]"
                      }`}
                    >
                      {ritual.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Optional subtle post-contact check-in prompt (>=24h after outbound inquiry) */}
      {pendingCheckIn && (
        <aside
          aria-label="Post-inquiry check-in"
          className="pc-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <span className="font-semibold text-[var(--pc-ink)]">
            Did you connect with <strong>{pendingCheckIn.panditName}</strong>?
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => {
                trackPanditEvent({
                  event: "pandit_contact_feedback_answered",
                  pandit_id: pendingCheckIn.panditId,
                  channel: pendingCheckIn.channel,
                  outcome: "connected",
                  attribution_id: pendingCheckIn.attributionId,
                });
                dismissPendingContactCheckIn();
                const match = pandits.find((p) => p.id === pendingCheckIn.panditId);
                setPendingCheckIn(null);
                if (match) {
                  setReviewsInitialView("write");
                  setSelectedPanditForReviewsId(match.id);
                }
              }}
              className="pc-chip pc-chip-active !py-1 !px-2.5 !text-[11px] cursor-pointer"
            >
              Connected · Share review
            </button>
            <button
              type="button"
              onClick={() => {
                trackPanditEvent({
                  event: "pandit_contact_feedback_answered",
                  pandit_id: pendingCheckIn.panditId,
                  channel: pendingCheckIn.channel,
                  outcome: "no_response",
                  attribution_id: pendingCheckIn.attributionId,
                });
                dismissPendingContactCheckIn();
                setPendingCheckIn(null);
              }}
              className="text-[11px] font-bold text-[var(--pc-ink-soft)] hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </aside>
      )}

      {/* ════════════ 4. PANDIT DIRECTORY GRID (Collapsible Paper-Cut Stack, Collapsed by Default) ════════════ */}
      {filteredPandits.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-start px-1 sm:px-1.5 pb-4">
          {filteredPandits.map((pandit) => (
            <PanditProfileCard
              key={pandit.id}
              pandit={pandit}
              theme={theme}
              isExpanded={expandedPanditIds.has(pandit.id)}
              onToggleExpand={() => togglePanditExpanded(pandit.id)}
              activeFiltersCount={activeFilterCount}
              onOpenDetails={(p) => setSelectedPanditForModalId(p.id)}
              onOpenReviews={(p) => {
                setReviewsInitialView("list");
                setSelectedPanditForReviewsId(p.id);
              }}
              onOpenWriteReview={(p) => {
                setReviewsInitialView("write");
                setSelectedPanditForReviewsId(p.id);
              }}
              onNotify={showToast}
            />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="pc-card p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-t-full rounded-b-xl bg-[var(--pc-paper-deep)] border-2 border-[var(--pc-edge)] flex items-center justify-center text-2xl mx-auto">
            🔍
          </div>
          <h3 className="pc-display text-lg font-bold text-[var(--pc-ink)]">
            No Purohits Found Matching Criteria
          </h3>
          <p className="text-xs text-[var(--pc-ink-soft)] max-w-md mx-auto">
            Try resetting your search query or selecting &ldquo;All Traditions&rdquo; to explore all
            available verified Vedic scholars.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="pc-btn px-5 py-2.5 text-xs cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      )}

      {/* ════════════ 5. MODAL FOR FULL PROFILE CREDENTIALS & EMBEDDED REVIEWS ════════════ */}
      <PanditProfileModal
        pandit={selectedPanditForModal}
        isOpen={Boolean(selectedPanditForModal)}
        onClose={() => setSelectedPanditForModalId(null)}
        theme={theme}
        onFeedbackSubmitted={showToast}
      />

      {/* ════════════ 6. DRAWER FOR DEVOTEE REVIEWS & FEEDBACK ════════════ */}
      <PanditReviewsDrawer
        pandit={selectedPanditForReviews}
        isOpen={Boolean(selectedPanditForReviews)}
        onClose={() => setSelectedPanditForReviewsId(null)}
        theme={theme}
        initialView={reviewsInitialView}
        onFeedbackSubmitted={showToast}
      />

      {/* ════════════ 7. MODAL FOR PUROHIT ONBOARDING ════════════ */}
      <PanditOnboardingModal
        isOpen={isOnboardingModalOpen}
        onClose={() => setIsOnboardingModalOpen(false)}
        theme={theme}
      />

      {/* ════════════ 8. PORTALED PAPER-CUT TOAST NOTIFICATION ════════════ */}
      {toastMessage && (
        <ModalPortal>
          <div
            role="status"
            aria-live="polite"
            className="fixed left-1/2 -translate-x-1/2 bottom-5 z-[1300] max-w-[92vw] px-5 py-3 rounded-2xl bg-[#2a2150] text-[#fff6e5] border-2 border-[#f0a24a]/60 shadow-[0_4px_0_#15102b,0_12px_28px_rgba(20,15,40,0.38)] text-xs sm:text-sm font-extrabold text-center animate-fadeIn pointer-events-none"
          >
            {toastMessage}
          </div>
        </ModalPortal>
      )}
    </div>
  );
};
