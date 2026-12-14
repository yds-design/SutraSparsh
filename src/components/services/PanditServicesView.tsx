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
} from "lucide-react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../services/firebase.client";
import { panditService } from "../../services/pandit.service";
import type { PanditProfile } from "../../types/pandit";
import { PanditProfileCard } from "./PanditProfileCard";
import { PanditProfileModal } from "./PanditProfileModal";
import { PanditOnboardingModal } from "./PanditOnboardingModal";
import { PanditReviewsDrawer } from "./PanditReviewsDrawer";
import { PaperCutLandscape } from "../PaperCutLandscape";
import { ModalPortal } from "../ModalPortal";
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

  // Filter States
  const [selectedTradition, setSelectedTradition] = useState<string>("All");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("All");
  const [selectedRitualCategory, setSelectedRitualCategory] = useState<string>(
    initialRitualCategory || "All"
  );
  const [searchQuery, setSearchQuery] = useState<string>(initialSearchQuery || "");
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(false);
  const [peerEndorsedOnly, setPeerEndorsedOnly] = useState<boolean>(false);

  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setSearchQuery(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  useEffect(() => {
    if (initialRitualCategory) {
      setSelectedRitualCategory(initialRitualCategory);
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

  // Unique Traditions & Languages
  const traditions = useMemo(() => {
    const list = Array.from(new Set(pandits.map((p) => p.tradition)));
    return ["All", ...list];
  }, [pandits]);

  const languages = useMemo(() => {
    const set = new Set<string>();
    pandits.forEach((p) => p.languages.forEach((l) => set.add(l)));
    return ["All", ...Array.from(set)];
  }, [pandits]);

  const ritualCategories = ["All", "Samskara", "Puja", "Homa"];

  // Filtered List
  const filteredPandits = useMemo(() => {
    return pandits.filter((pandit) => {
      // 1. Tradition filter
      if (selectedTradition !== "All" && pandit.tradition !== selectedTradition) {
        return false;
      }
      // 2. Language filter
      if (selectedLanguage !== "All" && !pandit.languages.includes(selectedLanguage)) {
        return false;
      }
      // 3. Ritual category
      if (selectedRitualCategory !== "All") {
        const cat = selectedRitualCategory.toLowerCase();
        const hasRitualInCat = pandit.rituals.some((r) => r.category === cat);
        if (!hasRitualInCat) return false;
      }
      // 4. Verified Only
      if (verifiedOnly && !pandit.isVerified) {
        return false;
      }
      // 5. Peer Endorsed Only
      if (peerEndorsedOnly && (!pandit.peerEndorsements || pandit.peerEndorsements.length === 0)) {
        return false;
      }
      // 6. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = pandit.name.toLowerCase().includes(q);
        const matchesTitle = pandit.title.toLowerCase().includes(q);
        const matchesCity = pandit.location.city.toLowerCase().includes(q);
        const matchesState = pandit.location.state.toLowerCase().includes(q);
        const matchesRitual = pandit.rituals.some(
          (r) =>
            r.name.toLowerCase().includes(q) || (r.sanskritName && r.sanskritName.includes(q))
        );
        const matchesTradition = pandit.tradition.toLowerCase().includes(q);
        return (
          matchesName ||
          matchesTitle ||
          matchesCity ||
          matchesState ||
          matchesRitual ||
          matchesTradition
        );
      }
      return true;
    });
  }, [
    pandits,
    selectedTradition,
    selectedLanguage,
    selectedRitualCategory,
    verifiedOnly,
    peerEndorsedOnly,
    searchQuery,
  ]);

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
          telephone: p.phone,
          knowsAbout: p.rituals.map((r) => r.name),
          knowsLanguage: p.languages,
          priceRange: "0 (Zero Platform Fees - Direct Facilitator)",
        },
      })),
    };
  }, [filteredPandits]);

  return (
    <div className="pandit-services-container max-w-6xl mx-auto px-2 sm:px-4 py-4 sm:py-6 space-y-6 text-[var(--pc-ink)] animate-fadeIn">
      {/* Inject JSON-LD Schema into DOM */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* ════════════ 1. PAPER-CUT POOJA HERO BANNER: Zero-Fee Pure Facilitator Model ════════════ */}
      <section className="relative rounded-[28px] overflow-hidden shadow-[0_6px_0_var(--pc-edge),0_22px_32px_-16px_var(--pc-shadow-drop)] bg-[var(--pc-card)]">
        <div className="relative h-[220px] sm:h-[250px] overflow-hidden">
          <PaperCutLandscape
            edgeColor="var(--pc-card)"
            showBoat={true}
          />
          <div className="absolute inset-x-5 sm:inset-x-8 top-6 sm:top-8 z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <span className="pc-tag inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-[#a8341d]" />
                <span>Zero-Fee Sacred Seva Facilitator · पुरोहित सेवा</span>
              </span>
              <h1 className="pc-display text-2xl sm:text-4xl font-extrabold leading-tight text-[#2a1f3d] drop-shadow-[0_1px_0_rgba(255,250,240,0.65)]">
                Vedic Purohit Directory &amp; Services
              </h1>
            </div>

            <button
              type="button"
              onClick={() => setIsOnboardingModalOpen(true)}
              className="pc-btn px-4 py-2.5 text-xs flex items-center gap-1.5 cursor-pointer shrink-0 self-start"
            >
              <UserCheck className="w-4 h-4" />
              <span>Join as Verified Purohit • पुरोहित पंजीकरण</span>
            </button>
          </div>
        </div>

        <div className="px-6 sm:px-8 pb-6 pt-2 space-y-4">
          <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--pc-ink-soft)] max-w-3xl">
            Discover, filter, and directly connect with verified Panditjis via WhatsApp or Phone.
            sutraSparsh charges <strong className="text-[var(--pc-ink)]">0% platform fees or commissions</strong>—bridging devotees
            and authentic Vedic traditions with complete transparency and Maryada.
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 border-t-2 border-dashed border-[var(--pc-edge)] text-xs font-semibold text-[var(--pc-ink)]">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#d9472b] flex-shrink-0" />
              <span>Veda Pathashala Verified</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#2a8a8c] flex-shrink-0" />
              <span>Peer Purohit Endorsements</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#3f8f4a] flex-shrink-0" />
              <span>Direct WhatsApp &amp; Call Connect</span>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════ 2. 24-HOUR COMMITMENT & NO-SHOW MITIGATION NOTICE ════════════ */}
      <aside
        className="rounded-[20px] bg-[#27306b] text-[#fff6e6] p-4 sm:p-5 shadow-[0_5px_0_#161b45] flex items-start gap-3 text-xs leading-relaxed"
        aria-label="Mutual Commitment Protocol"
      >
        <div className="w-8 h-8 rounded-t-full rounded-b-lg bg-[#f2a33a] text-[#2a1305] flex items-center justify-center shrink-0 mt-0.5">
          <Info className="w-4 h-4" />
        </div>
        <div className="space-y-1">
          <span className="font-extrabold text-[#f6c453] block tracking-wide">
            Mutual Devotion &amp; 24h Confirmation Protocol
          </span>
          <p className="text-[#ffe8c2]/90">
            Because sutraSparsh operates on a sacred zero-deposit trust model, an automated WhatsApp
            double-confirmation loop is recommended 24 hours prior to your ritual to ensure full
            preparedness of samagri, muhurta alignment, and priest schedule.
          </p>
        </div>
      </aside>

      {/* ════════════ 3. PAPER-CUT FILTERING & SEARCH TOOLBAR ════════════ */}
      <section
        className="pc-card p-5 sm:p-6 space-y-4"
        aria-label="Directory Filters"
      >
        {/* Search Pill */}
        <div className="pc-pill px-4 py-1.5">
          <Search className="w-4 h-4 text-[var(--pc-ink-soft)] shrink-0" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Panditji name, ritual (Griha Pravesha, Satyanarayan, Rudrabhishek), or city..."
            aria-label="Search Pandit directory"
            className="flex-1 bg-transparent border-0 outline-none text-xs sm:text-sm py-2 text-[var(--pc-ink)] placeholder:text-[var(--pc-ink-soft)] min-w-0"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="w-7 h-7 rounded-full bg-[var(--pc-paper-deep)] text-[var(--pc-ink)] flex items-center justify-center cursor-pointer"
              aria-label="Clear search query"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Dropdown Selectors: Tradition, Language, Ritual */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Tradition Filter */}
          <div>
            <label className="block pc-eyebrow mb-1.5">
              Vedic Tradition
            </label>
            <select
              value={selectedTradition}
              onChange={(e) => setSelectedTradition(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] text-[var(--pc-ink)] cursor-pointer font-semibold focus:border-[#f2a33a] outline-none"
            >
              {traditions.map((t) => (
                <option key={t} value={t}>
                  {t === "All" ? "All Traditions" : t}
                </option>
              ))}
            </select>
          </div>

          {/* Language Filter */}
          <div>
            <label className="block pc-eyebrow mb-1.5">
              Language / Regional
            </label>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] text-[var(--pc-ink)] cursor-pointer font-semibold focus:border-[#f2a33a] outline-none"
            >
              {languages.map((l) => (
                <option key={l} value={l}>
                  {l === "All" ? "All Languages" : l}
                </option>
              ))}
            </select>
          </div>

          {/* Ritual Category Filter */}
          <div>
            <label className="block pc-eyebrow mb-1.5">
              Ritual Type
            </label>
            <select
              value={selectedRitualCategory}
              onChange={(e) => setSelectedRitualCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] text-[var(--pc-ink)] cursor-pointer font-semibold focus:border-[#f2a33a] outline-none"
            >
              {ritualCategories.map((rc) => (
                <option key={rc} value={rc}>
                  {rc === "All" ? "All Ritual Types" : rc}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Toggles: Verified Only & Peer Endorsed Only */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t-2 border-dashed border-[var(--pc-edge)]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setVerifiedOnly(!verifiedOnly)}
              aria-pressed={verifiedOnly}
              className={`pc-chip text-xs flex items-center gap-1.5 cursor-pointer ${
                verifiedOnly ? "pc-chip-active" : ""
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verified Only</span>
            </button>

            <button
              type="button"
              onClick={() => setPeerEndorsedOnly(!peerEndorsedOnly)}
              aria-pressed={peerEndorsedOnly}
              className={`pc-chip text-xs flex items-center gap-1.5 cursor-pointer ${
                peerEndorsedOnly ? "pc-chip-active" : ""
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Peer Endorsed Only</span>
            </button>
          </div>

          <div className="text-xs text-[var(--pc-ink-soft)] font-semibold tabular-nums">
            Showing <strong className="text-[var(--pc-ink)]">{filteredPandits.length}</strong> verified Vedic priest
            {filteredPandits.length === 1 ? "" : "s"}
          </div>
        </div>
      </section>

      {/* ════════════ 4. PANDIT DIRECTORY GRID (3-Sheet Fused Paper-Cut Stack) ════════════ */}
      {filteredPandits.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-9 sm:gap-10 px-1.5 sm:px-2 pb-4">
          {filteredPandits.map((pandit) => (
            <PanditProfileCard
              key={pandit.id}
              pandit={pandit}
              theme={theme}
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
            onClick={() => {
              setSelectedTradition("All");
              setSelectedLanguage("All");
              setSelectedRitualCategory("All");
              setSearchQuery("");
              setVerifiedOnly(false);
              setPeerEndorsedOnly(false);
            }}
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
