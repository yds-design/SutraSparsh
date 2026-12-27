import React, { useState, useEffect, useRef, Suspense } from "react";
import { Search, Filter, Sparkles, BookOpen, Sun, Activity, Bookmark, BookmarkCheck, Flame, RefreshCw, Smartphone, Crown, Heart, Zap, ShieldCheck, Compass, Play, ArrowRight, AlertCircle, LogIn, User, Mail } from "lucide-react";
import type { ContentItem, ContentResponse, JournalEntry } from "./types";
import { Header, type NavTab } from "./components/Header";
import { FestiveToranBackdrop } from "./components/FestiveToranBackdrop";
import { FestiveCornerDecor, FestiveSectionDivider } from "./components/FestiveLayoutDecor";
import { VerseCard } from "./components/VerseCard";
import { VerseCardSkeletonGrid } from "./components/VerseCardSkeleton";
import { VerseModal } from "./components/VerseModal";
import { MyJourneyView } from "./components/MyJourneyView";
import { SearchView } from "./components/SearchView";
import { MobileBottomNav } from "./components/MobileBottomNav";
import { PaywallModal } from "./components/PaywallModal";
import { SadhakaProfileModal } from "./components/SadhakaProfileModal";
import { AuthModal } from "./components/AuthModal";
import { DailyPromoPopup } from "./components/DailyPromoPopup";
import { PaperCutHomeView } from "./components/PaperCutHomeView";
import { PaperCutExploreShowcase } from "./components/PaperCutExploreShowcase";
import { AtmosphereCrossfadeBackdrop, ATMOSPHERE_CONFIGS } from "./components/AtmosphereCrossfadeBackdrop";
import { CookieConsentBanner } from "./components/CookieConsentBanner";
import { soundEngine } from "./utils/audio";
import { recitationEngine } from "./utils/recitationEngine";
import type { AppTheme } from "./types";
import { themeConfigService, themeObserver } from "./services/theme-config.service";
import { moodService, useSacredMood } from "./services/mood.service";
import { useFeatureFlags } from "./services/feature-flags.service";
import { firestoreSyncService } from "./services/firestore-sync.service";
import { authService, type SeekerUser } from "./services/auth.service";
import { DynamicMetadata } from "./components/DynamicMetadata";
import {
  VERSES_DATABASE,
  getDailyShlokaForDate,
  type DetailedVerse,
} from "./data/scriptureCorpus";
import {
  WordExplorer,
  LookCloserModal,
  LookCloserBanner,
  useWordExplorer,
  WordExplorerService,
} from "./features/wordExplorer";
import { dailyWisdomService, useDailyWisdom } from "./services/daily-wisdom.service";
import { Chip } from "./components/Chip";
import { analyticsService } from "./services/analytics.service";
import { consentService } from "./services/consent.service";
import { BrahmaMuhurtaAlarmBanner } from "./components/BrahmaMuhurtaAlarmBanner";
import { brahmaMuhurtaAlarmService } from "./services/brahma-muhurta-alarm.service";
import { lazyWithRetry } from "./utils/lazyWithRetry";
import { useSWUpdate } from "./hooks/useSWUpdate";
import { PWAInstallButton } from "./components/pwa/PWAInstallButton";
import { SWUpdateToast } from "./components/pwa/SWUpdateToast";
import { OfflineIndicator } from "./components/pwa/OfflineIndicator";
import { OfflineFallbackView } from "./components/pwa/OfflineFallbackView";
import { PWA_STORES } from "./services/pwa-idb.service";
import {
  enqueueOfflineMutation,
  mirrorStateToIdb,
  registerOfflineQueueAutoFlush,
} from "./services/pwa-offline.service";
import { FestivalOverlay } from "./components/festival/FestivalOverlay";
import { isAdminHostname } from "./config/domains";

// Code-split secondary routes, community/directory views, and heavy modals (#13)
const SutraSparshAdminApp = lazyWithRetry(() =>
  import("./admin/SutraSparshAdminApp").then((m) => ({ default: m.SutraSparshAdminApp }))
);
const PrivacyPolicyPage = lazyWithRetry(() =>
  import("./components/legal/PrivacyPolicyPage").then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsPage = lazyWithRetry(() =>
  import("./components/legal/TermsPage").then((m) => ({ default: m.TermsPage }))
);
const NotFoundPage = lazyWithRetry(() =>
  import("./components/NotFoundPage").then((m) => ({ default: m.NotFoundPage }))
);
const StoreAssetsViewer = lazyWithRetry(() =>
  import("./components/StoreAssetsViewer").then((m) => ({ default: m.StoreAssetsViewer }))
);
const PrivacyPolicyModal = lazyWithRetry(() =>
  import("./components/PrivacyPolicyModal").then((m) => ({ default: m.PrivacyPolicyModal }))
);
const PricingModal = lazyWithRetry(() =>
  import("./components/PricingModal").then((m) => ({ default: m.PricingModal }))
);
const DonationModal = lazyWithRetry(() =>
  import("./components/DonationModal").then((m) => ({ default: m.DonationModal }))
);
const MoreView = lazyWithRetry(() =>
  import("./components/MoreView").then((m) => ({ default: m.MoreView }))
);
const CommunityBoardView = lazyWithRetry(() =>
  import("./components/community/CommunityBoardView").then((m) => ({ default: m.CommunityBoardView }))
);
const PanditServicesView = lazyWithRetry(() =>
  import("./components/services/PanditServicesView").then((m) => ({ default: m.PanditServicesView }))
);
const NaamJapHub = lazyWithRetry(() =>
  import("./components/jap/NaamJapHub").then((m) => ({ default: m.NaamJapHub }))
);
const FestivalsPage = lazyWithRetry(() =>
  import("./components/festival/FestivalsPage").then((m) => ({ default: m.FestivalsPage }))
);
const SandhyaAartiView = lazyWithRetry(() =>
  import("./components/sandhya/SandhyaAartiView").then((m) => ({ default: m.SandhyaAartiView }))
);

const TRADITIONS = ["All", "Bhagavad Gita", "Patanjali", "Upanishads", "Vedas"];
const INITIAL_VERSES: ContentItem[] = [
  {
    id: "gita-2-47",
    title: "Bhagavad Gita 2.47",
    subtitle: "The Law of Selfless Action (Nishkama Karma)",
    body: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि॥",
    transliteration: "karmaṇy-evādhikāras te mā phaleṣu kadācana |\nmā karma-phala-hetur bhūr mā te saṅgo 'stvakarmaṇi ||",
    meaning: "You have a right only to perform your prescribed duties, but you are never entitled to the fruits of your actions. Never consider yourself the cause of the results of your activities, and never be attached to inaction.",
    commentary: "Lord Krishna counsels Arjuna that true freedom and peace of mind arise from dedicating oneself wholeheartedly to righteous duty without anxiety or craving for outcomes.",
    metadata: {
      language: "sa",
      source: "Bhagavad Gita",
      author: "Bhagavad Gita",
      category: "Karma Yoga",
      chapter: 2,
      verse: 47,
      tags: ["Gita", "Yoga", "Karma", "Wisdom", "Duty"],
    },
  },
  {
    id: "gita-2-48",
    title: "Bhagavad Gita 2.48",
    subtitle: "Equanimity is Yoga (Samatvam Yoga Ucyate)",
    body: "योगस्थः कुरु कर्माणि सङ्गं त्यक्त्वा धनञ्जय।\nसिद्ध्यसिद्ध्योः समो भूत्वा समत्वं योग उच्यते॥",
    transliteration: "yoga-sthaḥ kuru karmāṇi saṅgaṁ tyaktvā dhanañjaya |\nsiddhy-asiddhyoḥ samo bhūtvā samatvaṁ yoga ucyate ||",
    meaning: "Perform your duty with an even mind, O Arjuna, abandoning all attachment to success or failure. Such equanimity of mind is called Yoga.",
    commentary: "Yoga is not merely physical posture; it is an unshakeable poise in the midst of life's dualities — joy and sorrow, triumph and defeat.",
    metadata: {
      language: "sa",
      source: "Bhagavad Gita",
      author: "Bhagavad Gita",
      category: "Karma Yoga",
      chapter: 2,
      verse: 48,
      tags: ["Gita", "Yoga", "Equanimity", "Peace"],
    },
  },
  {
    id: "yoga-sutra-1-1",
    title: "Yoga Sutra 1.1",
    subtitle: "The Auspicious Commencement",
    body: "अथ योगानुशासनम्॥",
    transliteration: "atha yogānuśāsanam ||",
    meaning: "Now, the sacred exposition and discipline of Yoga commences.",
    commentary: "Patanjali begins the monumental Yoga Sutras with the word 'Atha' (Now), signaling readiness for supreme inner transformation.",
    metadata: {
      language: "sa",
      source: "Patanjali Yoga Sutras",
      author: "Patanjali",
      category: "Raja Yoga",
      chapter: 1,
      verse: 1,
      tags: ["Patanjali", "Yoga", "Sutra", "Discipline"],
    },
  },
];

const CATEGORIES = ["All", "Karma Yoga", "Raja Yoga", "Mind & Meditation", "Jnana / Vedanta", "Vedic Chants"];

const normalizeRoutePath = (rawPath: string): string => {
  if (!rawPath || rawPath === "/") return "/";
  const trimmed = rawPath.replace(/\/+$/, "");
  return trimmed || "/";
};

export default function App() {
  const [routePath, setRoutePath] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return normalizeRoutePath(window.location.pathname);
    }
    return "/";
  });
  const [verseNotFound, setVerseNotFound] = useState(false);
  const [panditServicesFilter, setPanditServicesFilter] = useState<{
    searchQuery?: string;
    ritualCategory?: string;
  }>({});
  const swUpdate = useSWUpdate();

  // App Mode Separation (Phase 22, M38-M46): 'user' (sutrasparsh.in) vs 'admin' (admin.sutrasparsh.in)
  const [appMode, setAppMode] = useState<"user" | "admin">(() => {
    if (typeof window !== "undefined") {
      const search = new URLSearchParams(window.location.search);
      const path = window.location.pathname;
      const host = window.location.hostname;
      if (
        search.get("mode") === "admin" ||
        search.get("view") === "admin" ||
        search.get("admin") === "true" ||
        path.startsWith("/admin") ||
        host.startsWith("admin.") ||
        host.includes("admin.sutrasparsh") ||
        isAdminHostname(host)
      ) {
        return "admin";
      }
    }
    return "user";
  });
  const { isSadhakaEnabled, isGurudakshinaEnabled } = useFeatureFlags();
  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    if (typeof window !== "undefined") {
      const search = new URLSearchParams(window.location.search);
      const tabParam = search.get("tab") as NavTab;
      if (
        tabParam &&
        ["today", "jap", "explore", "explorer", "search", "services", "community", "my-journey", "journal", "preferences", "membership"].includes(
          tabParam
        )
      ) {
        return tabParam === "explorer"
          ? "explore"
          : tabParam === "journal"
          ? "my-journey"
          : tabParam;
      }
    }
    return "today";
  });
  const [verses, setVerses] = useState<ContentItem[]>(INITIAL_VERSES);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTradition, setSelectedTradition] = useState("All");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedVerse, setSelectedVerse] = useState<ContentItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [backendOnline, setBackendOnline] = useState(true);

  // SutraSparsh Word Explorer & Look Closer Discovery State (SSOT synchronized)
  const { dailyWisdom } = useDailyWisdom();
  const wordExplorer = useWordExplorer();
  const [isLookCloserOpen, setIsLookCloserOpen] = useState(false);
  const [lookCloserVerseOverride, setLookCloserVerseOverride] = useState<DetailedVerse | ContentItem | null>(null);

  // Profile Modal State (Restored for user profile & sacred streak tracking)
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Persistent Theme Atmosphere strictly restricted to 'light' (Parchment Dawn) & 'golden-hour' (Golden Hour)
  const [theme, setTheme] = useState<AppTheme>(() => themeConfigService.getActiveTheme());

  // Listen to global theme updates (including Admin override changes)
  useEffect(() => {
    const unsub = themeConfigService.subscribe((updatedTheme) => {
      setTheme(updatedTheme);
    });
    return unsub;
  }, []);

  // Start daily Brahma Muhurta local alarm & push notification scheduler
  useEffect(() => {
    brahmaMuhurtaAlarmService.start();
    const unsubOpen = brahmaMuhurtaAlarmService.onOpenShloka(() => {
      setActiveTab("today");
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
    return () => {
      unsubOpen();
    };
  }, []);

  // Atmospheric cross-fade animation state
  const [isThemeCrossfading, setIsThemeCrossfading] = useState(false);
  const crossfadeTimerRef = useRef<NodeJS.Timeout | null>(null);

  const triggerThemeTransition = (newTheme: AppTheme) => {
    const sanitized = themeConfigService.sanitizeTheme(newTheme);
    if (sanitized === theme) return;
    setTheme(sanitized);
    themeConfigService.setActiveTheme(sanitized);
    setIsThemeCrossfading(true);

    // Harmonically tuned temple chime for sacred atmospheric feedback
    const cfg = ATMOSPHERE_CONFIGS[sanitized];
    if (cfg) {
      soundEngine.playTempleBell(cfg.pitch);
    }

    if (crossfadeTimerRef.current) {
      clearTimeout(crossfadeTimerRef.current);
    }
    crossfadeTimerRef.current = setTimeout(() => {
      setIsThemeCrossfading(false);
    }, 750);
  };

  const handleToggleTheme = () => {
    // Whitelist policy: cycles exclusively between Parchment Dawn and Golden Hour
    const next = themeConfigService.getNextPermittedTheme(theme);
    triggerThemeTransition(next);
  };

  const { moodId, mood: activeMood } = useSacredMood();
  const isFooterDarkMood = theme !== "light" || activeMood.baseTheme === "golden-hour";

  const handleSelectTheme = (newTheme: AppTheme) => {
    const sanitized = themeConfigService.sanitizeTheme(newTheme);
    moodService.syncFromTheme(sanitized);
    triggerThemeTransition(sanitized);
  };

  // Synchronize documentElement and body attributes and theme classes via unified ThemeObserver pattern
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("data-theme", theme);
    document.body.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("data-mood", moodId);
    document.body.setAttribute("data-mood", moodId);
    // Guarantees Parchment Dawn and Golden Hour classes are applied globally and instantly to document root
    themeObserver.applyTheme(theme, "manual");
  }, [theme, moodId]);

  // Welcome tour popup is strictly opt-in ("What's new") — never interrupts first-load arrival at today's shloka
  const [isDailyPromoOpen, setIsDailyPromoOpen] = useState(false);

  // Extract first meaningful Devanagari word from the currently active daily shloka
  const openActiveVerseFirstWord = React.useCallback(() => {
    const tokens = WordExplorerService.tokenizeVerse(dailyWisdom?.sanskrit || "");
    const firstWord = tokens.find((t) => t.isWord && t.cleaned.length > 1)?.cleaned || "धर्म";
    wordExplorer.openWord(firstWord, dailyWisdom);
  }, [dailyWisdom, wordExplorer]);

  // Respect senior-friendly share query parameters (?large=1&lang=hi&listen=1) and persisted 3-step text scale on initial arrival
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("large") === "1") {
        const scale = params.get("listen") === "1" ? "xlarge" : "large";
        localStorage.setItem("sutrasparsh_text_scale_v2", scale);
        localStorage.setItem("sutrasparsh_shloka_font_lg_v1", "1");
        document.documentElement.setAttribute("data-text-scale", scale);
      } else {
        const savedScale = localStorage.getItem("sutrasparsh_text_scale_v2");
        if (savedScale === "large" || savedScale === "xlarge" || savedScale === "normal") {
          document.documentElement.setAttribute("data-text-scale", savedScale);
        } else if (localStorage.getItem("sutrasparsh_shloka_font_lg_v1") === "1") {
          document.documentElement.setAttribute("data-text-scale", "large");
        }
      }
      const langParam = params.get("lang");
      if (langParam === "hi" || langParam === "en") {
        localStorage.setItem("sutrasparsh_meaning_lang_v1", langParam);
      }
    } catch {}
  }, []);

  // Monetization Modals & State (Phases 16–21)
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  const [isDonationOpen, setIsDonationOpen] = useState(false);
  const [isPaywallOpen, setIsPaywallOpen] = useState(false);
  const [paywallFeature, setPaywallFeature] = useState({ title: "", description: "" });

  // Auth, Privacy Policy & Store Assets Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isAssetsOpen, setIsAssetsOpen] = useState(false);

  // Explore screen virtualization, lazy loading & bookmarked quick-filter
  const [visibleVerseLimit, setVisibleVerseLimit] = useState(12);
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);
  const loadMoreSentinelRef = React.useRef<HTMLDivElement | null>(null);

  // Local storage & Cloud Sync for Bookmarks and Journal
  const [currentUser, setCurrentUser] = useState<SeekerUser | null>(() => authService.getCurrentUser());

  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("sutrasparsh_bookmarks");
      return saved ? JSON.parse(saved) : ["gita-2-47", "yoga-sutra-1-2"];
    } catch {
      return ["gita-2-47", "yoga-sutra-1-2"];
    }
  });

  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() => {
    try {
      const saved = localStorage.getItem("sutrasparsh_journal");
      return saved ? JSON.parse(saved) : [
        {
          id: "journal-initial-1",
          verseId: "gita-2-47",
          verseTitle: "Bhagavad Gita 2.47",
          note: "Today I will focus on performing my work diligently with pure intent, letting go of obsessive worry about recognition or outcomes.",
          createdAt: new Date().toISOString(),
        }
      ];
    } catch {
      return [];
    }
  });

  // Track auth user changes
  useEffect(() => {
    const unsub = authService.subscribe((user) => {
      setCurrentUser(user);
    });
    return unsub;
  }, []);

  // Multi-device Cloud Sync (Firestore) listeners & reconciliation
  useEffect(() => {
    if (!currentUser || !authService.isFirebaseAuthenticated()) return;

    // 1. Reconcile on initial mount/login
    firestoreSyncService
      .reconcileData(currentUser.uid, bookmarks, journalEntries)
      .then((reconciled) => {
        setBookmarks(reconciled.bookmarks);
        setJournalEntries(reconciled.journals);
      })
      .catch((err) => {
        console.warn("Initial Firestore sync reconciliation note:", err);
      });

    // 2. Real-time Bookmarks listener
    const unsubBm = firestoreSyncService.subscribeBookmarks(
      currentUser.uid,
      (cloudBookmarks) => {
        if (cloudBookmarks && cloudBookmarks.length > 0) {
          setBookmarks((prev) => {
            const merged = Array.from(new Set([...cloudBookmarks, ...prev]));
            return merged;
          });
        }
      }
    );

    // 3. Real-time Journal Reflections listener
    const unsubJn = firestoreSyncService.subscribeJournals(
      currentUser.uid,
      (cloudJournals) => {
        if (cloudJournals && cloudJournals.length > 0) {
          setJournalEntries((prev) => {
            const map = new Map<string, JournalEntry>();
            cloudJournals.forEach((j) => map.set(j.id, j));
            prev.forEach((j) => {
              if (!map.has(j.id)) map.set(j.id, j);
            });
            return Array.from(map.values()).sort(
              (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
          });
        }
      }
    );

    return () => {
      unsubBm();
      unsubJn();
    };
  }, [currentUser?.uid]);

  useEffect(() => {
    registerOfflineQueueAutoFlush();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("sutrasparsh_bookmarks", JSON.stringify(bookmarks));
    } catch (e) {}
    void mirrorStateToIdb(PWA_STORES.BOOKMARKS, "user_bookmarks", bookmarks);
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem("sutrasparsh_journal", JSON.stringify(journalEntries));
    } catch (e) {}
    void mirrorStateToIdb(PWA_STORES.KV_STATE, "user_journal_entries", journalEntries);
  }, [journalEntries]);

  // Fetch content from backend API
  const fetchContent = async () => {
    setLoading(true);
    try {
      let url = "/api/content?limit=50";
      if (selectedCategory !== "All") {
        url += `&category=${encodeURIComponent(selectedCategory)}`;
      }
      if (searchTerm.trim()) {
        url += `&q=${encodeURIComponent(searchTerm.trim())}`;
      }

      const res = await fetch(url);
      if (res.status === 429) {
        // Spiritual pace rate limit active: gracefully fallback to current/cached corpus
        console.warn("Spiritual pace rate limit active; using current scripture corpus.");
        setBackendOnline(true);
        return;
      }

      if (res.ok) {
        const json: ContentResponse = await res.json();
        if (json.data && json.data.length > 0) {
          setVerses(json.data);
        } else if (!searchTerm.trim() && selectedCategory === "All") {
          setVerses(INITIAL_VERSES);
        } else {
          setVerses(json.data || []);
        }
        setBackendOnline(true);
      } else {
        setBackendOnline(false);
        setVerses((prev) => (prev && prev.length > 0 ? prev : INITIAL_VERSES));
      }
    } catch (err) {
      console.warn("Backend API fetch error:", err);
      setBackendOnline(false);
      setVerses((prev) => (prev && prev.length > 0 ? prev : INITIAL_VERSES));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // 300ms debounce to prevent rapid keystrokes from spamming the backend
    const timer = setTimeout(() => {
      fetchContent();
    }, 300);

    return () => clearTimeout(timer);
  }, [selectedCategory, searchTerm]);

  const toggleBookmark = React.useCallback((id: string, verseTitle?: string) => {
    setBookmarks((prev) => {
      const willBookmark = !prev.includes(id);
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        void enqueueOfflineMutation("bookmark_toggle", {
          verseId: id,
          verseTitle: verseTitle || id,
          bookmarked: willBookmark,
        });
      }
      // Sync to Firestore if authenticated with Firebase Auth
      if (currentUser && authService.isFirebaseAuthenticated()) {
        if (willBookmark) {
          firestoreSyncService.setBookmark(currentUser.uid, id, verseTitle || id).catch((err) => {
            console.warn("Could not sync bookmark to cloud:", err);
          });
        } else {
          firestoreSyncService.removeBookmark(currentUser.uid, id).catch((err) => {
            console.warn("Could not remove bookmark from cloud:", err);
          });
        }
      }
      return willBookmark ? [...prev, id] : prev.filter((item) => item !== id);
    });
  }, [currentUser]);

  const handleSaveJournalNote = (verseId: string, verseTitle: string, note: string) => {
    const newEntry: JournalEntry = {
      id: `note-${Date.now()}`,
      verseId,
      verseTitle,
      note,
      createdAt: new Date().toISOString(),
    };
    setJournalEntries((prev) => [newEntry, ...prev]);

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      void enqueueOfflineMutation("journal_save", {
        entryId: newEntry.id,
        verseId,
        verseTitle,
      });
    }

    // Sync to Firestore
    if (currentUser && authService.isFirebaseAuthenticated()) {
      firestoreSyncService.saveJournalEntry(currentUser.uid, newEntry).catch((err) => {
        console.warn("Could not sync reflection to cloud:", err);
      });
    }
  };

  const handleEditJournalEntry = (id: string, newNote: string) => {
    setJournalEntries((prev) =>
      prev.map((entry) => {
        if (entry.id === id) {
          const updated: JournalEntry = {
            ...entry,
            note: newNote,
            updatedAt: new Date().toISOString(),
          };
          if (currentUser && authService.isFirebaseAuthenticated()) {
            firestoreSyncService.saveJournalEntry(currentUser.uid, updated).catch((err) => {
              console.warn("Could not update reflection in cloud:", err);
            });
          }
          return updated;
        }
        return entry;
      })
    );
  };

  const handleDeleteJournalEntry = (id: string) => {
    setJournalEntries((prev) => prev.filter((entry) => entry.id !== id));

    // Remove from Firestore
    if (currentUser && authService.isFirebaseAuthenticated()) {
      firestoreSyncService.deleteJournalEntry(currentUser.uid, id).catch((err) => {
        console.warn("Could not delete reflection from cloud:", err);
      });
    }
  };

  const handleManualSync = async () => {
    if (currentUser && authService.isFirebaseAuthenticated()) {
      const reconciled = await firestoreSyncService.reconcileData(
        currentUser.uid,
        bookmarks,
        journalEntries
      );
      setBookmarks(reconciled.bookmarks);
      setJournalEntries(reconciled.journals);
      await firestoreSyncService.createCloudBackupSnapshot(
        currentUser.uid,
        reconciled.bookmarks,
        reconciled.journals
      );
    }
  };

  const handleOpenVerse = React.useCallback((verse: ContentItem) => {
    setSelectedVerse(verse);
    setIsModalOpen(true);
  }, []);

  const handleOpenJourneyFromCard = React.useCallback((item?: ContentItem) => {
    setActiveTab("my-journey");
  }, []);

  const triggerPaywall = (title: string, description: string) => {
    setPaywallFeature({ title, description });
    setIsPaywallOpen(true);
  };

  const bookmarkedIdsSet = React.useMemo(() => new Set(bookmarks), [bookmarks]);

  // Filter by tradition, category, and bookmarked quick-filter client side
  const activeVerses = verses && verses.length > 0 ? verses : INITIAL_VERSES;
  const filteredVerses = activeVerses.filter((v) => {
    if (!v) return false;
    const authorStr = (v.metadata?.author || (v as any).source || "").toLowerCase();
    const titleStr = (v.title || "").toLowerCase();
    const matchesTradition =
      selectedTradition === "All" ||
      authorStr.includes(selectedTradition.toLowerCase()) ||
      titleStr.includes(selectedTradition.toLowerCase());

    const categoryStr = (v.metadata?.category || (v as any).category || "").toLowerCase();
    const matchesCategory =
      selectedCategory === "All" ||
      categoryStr === selectedCategory.toLowerCase();

    const matchesBookmarked = !showBookmarkedOnly || bookmarkedIdsSet.has(v.id);

    return matchesTradition && matchesCategory && matchesBookmarked;
  });

  // Reset lazy load limit when filters change
  useEffect(() => {
    setVisibleVerseLimit(12);
  }, [selectedTradition, selectedCategory, searchTerm, showBookmarkedOnly]);

  const displayedVerses = filteredVerses.slice(0, visibleVerseLimit);
  const hasMoreVerses = visibleVerseLimit < filteredVerses.length;

  // High-performance memoization for infinite scroll rendering
  const memoizedVerseCards = React.useMemo(() => {
    return displayedVerses.map((item, idx) => (
      <VerseCard
        key={item.id}
        item={item}
        isBookmarked={bookmarkedIdsSet.has(item.id)}
        onToggleBookmark={toggleBookmark}
        onSelect={handleOpenVerse}
        onOpenJourney={() => setActiveTab("my-journey")}
        theme={theme}
        staggerIndex={idx}
      />
    ));
  }, [displayedVerses, bookmarkedIdsSet, toggleBookmark, handleOpenVerse, theme]);

  // IntersectionObserver for seamless infinite scrolling & lazy loading
  useEffect(() => {
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMoreVerses) {
          setVisibleVerseLimit((prev) => Math.min(prev + 12, filteredVerses.length));
        }
      },
      { rootMargin: "300px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMoreVerses, filteredVerses.length]);

  const dailyVerse = verses.length > 0 ? verses[0] : null;

  // Device detection: Admin console functionality is strictly restricted to device: screen
  const [isScreenDevice, setIsScreenDevice] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    const isDesktopWidth = window.innerWidth >= 1024;
    const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    return isDesktopWidth && !isMobileUA;
  });

  useEffect(() => {
    const handleDeviceCheck = () => {
      const isDesktopWidth = window.innerWidth >= 1024;
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      setIsScreenDevice(isDesktopWidth && !isMobileUA);
    };
    window.addEventListener("resize", handleDeviceCheck);
    return () => window.removeEventListener("resize", handleDeviceCheck);
  }, []);

  const handleOpenAdminConsole = () => {
    if (!isScreenDevice) return;
    setAppMode("admin");
    if (typeof window !== "undefined" && window.history) {
      const url = new URL(window.location.href);
      url.searchParams.set("mode", "admin");
      window.history.pushState({}, "", url.toString());
    }
  };

  const handleSwitchToUserApp = () => {
    setAppMode("user");
    if (typeof window !== "undefined" && window.history) {
      const url = new URL(window.location.href);
      url.searchParams.delete("mode");
      url.searchParams.delete("view");
      url.searchParams.delete("admin");
      if (url.pathname.startsWith("/admin")) {
        url.pathname = "/";
        setRoutePath("/");
      }
      window.history.pushState({}, "", url.toString());
    }
  };

  const navigateToRoute = React.useCallback((targetPath: string, nextTab?: NavTab) => {
    const normalized = normalizeRoutePath(targetPath);
    setVerseNotFound(false);
    setRoutePath(normalized);
    if (nextTab) {
      setActiveTab(nextTab);
    }
    if (typeof window !== "undefined") {
      try {
        const dest = nextTab && nextTab !== "today" && normalized === "/" ? `/?tab=${nextTab}` : normalized;
        window.history.pushState({}, "", dest);
      } catch {
        // Ignore iframe restrictions
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const handleSelectTab = React.useCallback((tab: NavTab) => {
    recitationEngine.stop();
    setVerseNotFound(false);
    if (routePath !== "/" && routePath !== "/index.html") {
      setRoutePath("/");
      if (typeof window !== "undefined") {
        try {
          const dest = tab === "today" ? "/" : `/?tab=${tab}`;
          window.history.pushState({}, "", dest);
        } catch {
          // Ignore
        }
      }
    }
    setActiveTab(tab);
  }, [routePath]);

  // Sync popstate for browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const search = new URLSearchParams(window.location.search);
      const path = normalizeRoutePath(window.location.pathname);
      const host = window.location.hostname;
      setRoutePath(path);
      setVerseNotFound(false);
      if (
        search.get("mode") === "admin" ||
        search.get("view") === "admin" ||
        search.get("admin") === "true" ||
        path.startsWith("/admin") ||
        host.startsWith("admin.") ||
        host.includes("admin.sutrasparsh")
      ) {
        setAppMode("admin");
      } else {
        setAppMode("user");
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Resolve /verse/:id and normalize legacy /content/:id direct routes (#16)
  const verseRouteMatch = routePath.match(/^\/(verse|content)\/([^/]+)$/);
  const requestedVerseId = verseRouteMatch ? decodeURIComponent(verseRouteMatch[2]) : null;

  useEffect(() => {
    if (verseRouteMatch && verseRouteMatch[1] === "content" && requestedVerseId && typeof window !== "undefined") {
      try {
        const canonicalPath = `/verse/${encodeURIComponent(requestedVerseId)}${window.location.search}${window.location.hash}`;
        window.history.replaceState(null, "", canonicalPath);
        setRoutePath(`/verse/${encodeURIComponent(requestedVerseId)}`);
      } catch {
        // ignore iframe history restrictions
      }
    }
  }, [verseRouteMatch, requestedVerseId]);

  useEffect(() => {
    if (!requestedVerseId) {
      setVerseNotFound(false);
      return;
    }

    const isSeniorDeepLink =
      typeof window !== "undefined" &&
      (new URLSearchParams(window.location.search).get("large") === "1" ||
        new URLSearchParams(window.location.search).get("listen") === "1");

    const normalizedReq = requestedVerseId.toLowerCase().replace(/_/g, "-");
    const dbKeyCandidate = normalizedReq
      .replace(/^gita-/, "bg_")
      .replace(/^yoga-sutra-/, "ys_")
      .replace(/-/g, "_");
    const matchedDetailed =
      VERSES_DATABASE[requestedVerseId] || VERSES_DATABASE[dbKeyCandidate];

    if (isSeniorDeepLink && matchedDetailed) {
      dailyWisdomService.setActiveWisdom(matchedDetailed, 0);
      setIsModalOpen(false);
      setActiveTab("today");
      setVerseNotFound(false);
      return;
    }

    const foundLocal = activeVerses.find(
      (v) =>
        v.id === requestedVerseId ||
        v.id.toLowerCase().replace(/_/g, "-") === normalizedReq ||
        (normalizedReq.startsWith("bg-") &&
          v.id.toLowerCase() === normalizedReq.replace(/^bg-/, "gita-"))
    );
    if (foundLocal) {
      if (isSeniorDeepLink) {
        dailyWisdomService.setActiveWisdom(
          {
            id: foundLocal.id,
            title: foundLocal.title,
            scriptureId: foundLocal.metadata?.source || "scripture",
            chapterName: foundLocal.subtitle || foundLocal.metadata?.source || "",
            chapterNum: foundLocal.metadata?.chapter || 1,
            verseNum: foundLocal.metadata?.verse || 1,
            sanskrit: foundLocal.body,
            transliteration: foundLocal.transliteration || "",
            meaning: foundLocal.meaning || "",
            commentary: foundLocal.commentary || "",
            source: foundLocal.metadata?.source || "Sacred Scripture",
          },
          0
        );
        setIsModalOpen(false);
        setActiveTab("today");
      } else {
        setSelectedVerse(foundLocal);
        setIsModalOpen(true);
      }
      setVerseNotFound(false);
      return;
    }

    let cancelled = false;
    fetch(`/api/content/${encodeURIComponent(requestedVerseId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (cancelled) return;
        const item = payload?.data || (payload?.id ? payload : null);
        if (item && item.id) {
          setSelectedVerse(item);
          setIsModalOpen(true);
          setVerseNotFound(false);
        } else {
          setVerseNotFound(true);
        }
      })
      .catch(() => {
        if (!cancelled) setVerseNotFound(true);
      });

    return () => {
      cancelled = true;
    };
  }, [requestedVerseId, activeVerses]);

  const isPrivacyRoute = routePath === "/privacy-policy";
  const isTermsRoute = routePath === "/terms";
  const isFestivalsRoute = routePath === "/festivals";
  const sandhyaRouteMatch = routePath.match(/^\/sandhya-aarti(?:\/([^/]+))?$/);
  const isSandhyaAartiRoute = Boolean(sandhyaRouteMatch);
  const sandhyaAartiSlug = sandhyaRouteMatch?.[1]
    ? decodeURIComponent(sandhyaRouteMatch[1])
    : undefined;
  const isKnownRoute =
    routePath === "/" ||
    routePath === "/index.html" ||
    routePath.startsWith("/admin") ||
    isPrivacyRoute ||
    isTermsRoute ||
    isFestivalsRoute ||
    isSandhyaAartiRoute ||
    (Boolean(verseRouteMatch) && !verseNotFound);
  const isNotFoundRoute = appMode === "user" && !isKnownRoute;

  // Sync activeTab with URL query parameter only on root '/'
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      appMode === "user" &&
      (routePath === "/" || routePath === "/index.html")
    ) {
      const search = new URLSearchParams(window.location.search);
      try {
        if (activeTab === "today") {
          if (search.has("tab")) {
            search.delete("tab");
            const query = search.toString();
            const newUrl = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
            window.history.replaceState(null, "", newUrl);
          }
        } else {
          if (search.get("tab") !== activeTab) {
            search.set("tab", activeTab);
            const newUrl = `${window.location.pathname}?${search.toString()}${window.location.hash}`;
            window.history.replaceState(null, "", newUrl);
          }
        }
      } catch (err) {
        // Silently handle iframes with restricted History API permissions
      }
    }
  }, [activeTab, appMode, routePath]);

  // Dynamic Route-Specific SEO Metadata (Titles 50-60 chars, Descriptions 140-160 chars) (#9, #10)
  const routeMetadata = React.useMemo(() => {
    if (isNotFoundRoute) {
      return {
        title: "Page Not Found (404) – Sanctuary Path | SutraSparsh",
        description:
          "The requested SutraSparsh page could not be found. Return to the daily Sanskrit shloka, explore scriptures, or launch our sacred TTS audio studio.",
        keywords: "SutraSparsh 404, page not found, Sanskrit sanctuary",
        canonicalUrl: "https://sutrasparsh.in/",
        robots: "noindex, nofollow",
        ogType: "website" as const,
      };
    }
    if (isPrivacyRoute) {
      return {
        title: "Privacy Policy & TTS Data Protection | SutraSparsh",
        description:
          "Read SutraSparsh's DPDP Act 2023 and GDPR privacy policy covering transient Bhashini and Google Cloud TTS audio processing and data sovereignty.",
        keywords: "SutraSparsh privacy policy, Bhashini TTS privacy, DPDP Act 2023, GDPR, voice data safety",
        canonicalUrl: "https://sutrasparsh.in/privacy-policy",
        ogType: "website" as const,
      };
    }
    if (isTermsRoute) {
      return {
        title: "Terms of Service & TTS Acceptable Use | SutraSparsh",
        description:
          "Review SutraSparsh Terms of Service, acceptable use guidelines for Sanskrit Text-to-Speech synthesis, and intellectual property rights for audio.",
        keywords: "SutraSparsh terms of service, TTS acceptable use, Sanskrit audio rights, EULA",
        canonicalUrl: "https://sutrasparsh.in/terms",
        ogType: "website" as const,
      };
    }
    if (isFestivalsRoute) {
      return {
        title: "Hindu Festivals 2027 & Panchang Calendar | SutraSparsh",
        description:
          "Explore 2027 Hindu festival dates, Purnimanta and Amanta tithi references for New Delhi (IST), and respectful festival overlay previews on SutraSparsh.",
        keywords: "Hindu festivals 2027, Panchang calendar, Deepavali 2027, Holi 2027, Maha Shivaratri 2027, Drik Panchang, Purnimanta, Amanta, SutraSparsh",
        canonicalUrl: "https://sutrasparsh.in/festivals",
        ogType: "website" as const,
      };
    }
    if (isSandhyaAartiRoute) {
      const prettySlug = sandhyaAartiSlug
        ? sandhyaAartiSlug
            .split("-")
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join(" ")
        : "";
      return {
        title: prettySlug
          ? `${prettySlug} – Sandhya Aarti & Lyrics | SutraSparsh`.slice(0, 60)
          : "Sandhya Aarti – Evening Lyrics & Audio | SutraSparsh",
        description: prettySlug
          ? `Listen to and read ${prettySlug} with synchronized Devanagari lyrics, IAST transliteration, EN/HI meanings, Tanpura drone, and offline caching.`
          : "Evening Sandhya Aarti sanctuary with synchronized Devanagari lyrics, IAST transliteration, meanings, Tanpura drone, smart dusk reminders, and offline audio.",
        keywords:
          "Sandhya Aarti, Om Jai Jagdish Hare, Ganga Aarti, Shiv Aarti, Shanti Path, evening aarti lyrics, Devanagari, Tanpura drone, SutraSparsh",
        canonicalUrl: sandhyaAartiSlug
          ? `https://sutrasparsh.in/sandhya-aarti/${encodeURIComponent(sandhyaAartiSlug)}`
          : "https://sutrasparsh.in/sandhya-aarti",
        ogType: sandhyaAartiSlug ? ("article" as const) : ("website" as const),
      };
    }
    if (requestedVerseId && selectedVerse?.id === requestedVerseId) {
      return {
        title: `${selectedVerse.title} – Sanskrit Shloka & Meaning | SutraSparsh`.slice(0, 60),
        description: (selectedVerse.meaning || selectedVerse.commentary || "Explore sacred Sanskrit shloka recitation, word breakdown, and commentary on SutraSparsh.").slice(0, 160),
        keywords: `${selectedVerse.title}, Sanskrit shloka, verse commentary, SutraSparsh`,
        canonicalUrl: `https://sutrasparsh.in/verse/${encodeURIComponent(requestedVerseId)}`,
        ogType: "article" as const,
      };
    }
    if (activeTab === "explore" || activeTab === "explorer") {
      return {
        title: "Sacred Scriptures Library: Gita & Vedas | SutraSparsh",
        description:
          "Explore authentic verses from the Bhagavad Gita, Patanjali Yoga Sutras, Upanishads, and Vedas with Sanskrit text, commentary, and audio chants.",
        keywords: "Bhagavad Gita, Yoga Sutras, Upanishads, Sanskrit library, Vedic scriptures, sacred texts",
        canonicalUrl: "https://sutrasparsh.in/?tab=explore",
        ogType: "website" as const,
      };
    }
    if (activeTab === "search") {
      return {
        title: "Search Sanskrit Shlokas & Sacred Texts | SutraSparsh",
        description:
          "Search sacred Sanskrit shlokas by Devanagari script, IAST transliteration, or English philosophical concepts with instant commentary and recitations.",
        keywords: "search shloka, Sanskrit search, Gita search, Yoga Sutras search, dharma, karma, moksha",
        canonicalUrl: searchTerm.trim()
          ? `https://sutrasparsh.in/?tab=search&q=${encodeURIComponent(searchTerm.trim())}`
          : "https://sutrasparsh.in/?tab=search",
        ogType: "website" as const,
      };
    }
    if (activeTab === "services") {
      return {
        title: "Vedic Purohit Directory & Ritual Services | SutraSparsh",
        description:
          "Connect directly with verified Vedic Panditjis for Pujas, Griha Pravesha, Homa, and Samskaras with 100% zero platform fees and peer endorsements.",
        keywords: "Vedic Pandit, Purohit directory, Griha Pravesh puja, Satyanarayan katha, Rudrabhishek, zero fee priests",
        canonicalUrl: "https://sutrasparsh.in/?tab=services",
        ogType: "website" as const,
      };
    }
    if (activeTab === "community") {
      return {
        title: "Community Satsang & Spiritual Discussions | SutraSparsh",
        description:
          "Join respectful Satsang dialogues on the Bhagavad Gita and Yoga Sutras, ask contemplation questions, and share authentic daily sadhana insights.",
        keywords: "satsang community, spiritual discussion, Gita forum, yoga sutras Q&A, Vedic community",
        canonicalUrl: "https://sutrasparsh.in/?tab=community",
        ogType: "website" as const,
      };
    }
    if (activeTab === "my-journey" || activeTab === "journal") {
      return {
        title: "My Sadhana Journey, Study Goals & Streaks | SutraSparsh",
        description:
          "Track your 5-minute daily sanctuary pause, Brahma Muhurta sadhana streaks, bookmarked verses, and contemplative wisdom journal entries on SutraSparsh.",
        keywords: "sadhana tracker, daily study goal, 5 minute sanctuary pause, spiritual journey, meditation streak",
        canonicalUrl: "https://sutrasparsh.in/?tab=my-journey",
        ogType: "website" as const,
      };
    }
    if (activeTab === "preferences") {
      return {
        title: "TTS Recitation Studio & Sound Settings | SutraSparsh",
        description:
          "Customize sanctuary themes, 432Hz soundscapes, and synthesize spoken Sanskrit recitations safely through our server-proxied Bhashini and Google TTS.",
        keywords: "TTS studio, Bhashini Sanskrit voice, Google Neural2 TTS, sanctuary theme, 432Hz soundscape",
        canonicalUrl: "https://sutrasparsh.in/?tab=preferences",
        ogType: "website" as const,
      };
    }
    if (activeTab === "membership") {
      return {
        title: "Sadhaka Patronage & Sanctuary Support | SutraSparsh",
        description:
          "Support open Sanskrit heritage preservation, offline scripture access, and sacred voice technology while unlocking advanced contemplative tools.",
        keywords: "SutraSparsh membership, patron support, Sanskrit preservation, Vedic wisdom donation",
        canonicalUrl: "https://sutrasparsh.in/?tab=membership",
        ogType: "website" as const,
      };
    }
    return {
      title: "SutraSparsh – Daily Sanskrit Shloka & Audio Wisdom",
      description:
        "Discover today's sacred Sanskrit shloka with 432Hz audio recitation, Paninian grammar insights, and meditative sadhana tracking on SutraSparsh.",
      keywords: "SutraSparsh, daily shloka, Sanskrit wisdom, Bhagavad Gita, 432Hz audio, Brahma Muhurta",
      canonicalUrl: "https://sutrasparsh.in/",
      ogType: "website" as const,
    };
  }, [activeTab, searchTerm, isNotFoundRoute, isPrivacyRoute, isTermsRoute, isFestivalsRoute, isSandhyaAartiRoute, sandhyaAartiSlug, requestedVerseId, selectedVerse]);

  // Consent-gated Analytics page view tracking (#19)
  useEffect(() => {
    if (appMode !== "user") return;
    const virtualPath =
      routePath !== "/" && routePath !== "/index.html"
        ? routePath
        : activeTab === "today"
        ? "/"
        : `/?tab=${activeTab}`;
    analyticsService.trackPageView(virtualPath, routeMetadata.title);
  }, [appMode, routePath, activeTab, routeMetadata.title]);

  if (appMode === "admin") {
    if (!isScreenDevice) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center" style={{ backgroundColor: "var(--pc-paper)", color: "var(--pc-ink)" }}>
          <div className="pc-card pc-stack max-w-md w-full p-8 space-y-5">
            <div
              className="w-16 h-16 rounded-t-[24px] rounded-b-2xl border-2 flex items-center justify-center mx-auto text-2xl"
              style={{ backgroundColor: "var(--pc-p2)", borderColor: "var(--pc-edge)" }}
            >
              🔒
            </div>
            <h2 className="pc-display text-xl font-bold text-[var(--pc-ink)]">
              Admin Console Screen-Only
            </h2>
            <p className="text-xs leading-relaxed text-[var(--pc-ink-soft)]">
              The SutraSparsh Temple Admin Operations Console is enabled exclusively on <strong>device: screen</strong> (desktop workstations). Admin operations are disabled on mobile and handheld devices for operational security.
            </p>
            <button
              type="button"
              onClick={handleSwitchToUserApp}
              className="pc-btn w-full py-3 px-6 text-xs font-bold cursor-pointer"
            >
              Return to Sacred Temple App
            </button>
          </div>
        </div>
      );
    }
    return (
      <>
        <DynamicMetadata
          title="Admin Operations Console | SutraSparsh"
          description="SutraSparsh Temple Operations, Sanskrit Corpus Management, and Analytics Console."
          robots="noindex, nofollow"
        />
        <Suspense fallback={<div className="min-h-screen bg-stone-950 text-amber-200 flex items-center justify-center text-sm">Loading Sanctuary Console...</div>}>
          <SutraSparshAdminApp onSwitchToUserApp={handleSwitchToUserApp} />
        </Suspense>
      </>
    );
  }

  return (
    <div
      id="sutrasparsh-app-root"
      data-theme={theme}
      className={`min-h-dvh flex flex-col relative overflow-x-hidden ${
        isThemeCrossfading ? "theme-crossfade-active" : ""
      } ${
        theme === "light"
          ? "text-stone-900 selection:bg-amber-300 selection:text-stone-950 light-mode"
          : theme === "prism-pulse"
          ? "text-[#333333] selection:bg-[#936BFA] selection:text-white theme-prism-pulse"
          : theme === "festival"
          ? "text-stone-100 selection:bg-amber-500/40 selection:text-amber-100"
          : theme === "amethyst"
          ? "text-stone-100 selection:bg-amber-500/40 selection:text-amber-100"
          : theme === "golden-hour"
          ? "text-[#FFF4D8] selection:bg-[#C9822B] selection:text-[#FFF4D8] golden-hour-mode"
          : "text-stone-100 selection:bg-amber-500/40 selection:text-amber-100"
      }`}
    >
      <DynamicMetadata
        title={routeMetadata.title}
        description={routeMetadata.description}
        keywords={routeMetadata.keywords}
        canonicalUrl={routeMetadata.canonicalUrl}
        robots={routeMetadata.robots}
        ogType={routeMetadata.ogType}
      />
      {/* Ambient Dual-Layer Cross-Fade Backdrop */}
      <AtmosphereCrossfadeBackdrop theme={theme} />

      {/* Top Navigation */}
      <Header
        activeTab={activeTab}
        setActiveTab={handleSelectTab}
        savedCount={bookmarks.length}
        backendOnline={backendOnline}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenPricing={() => setIsPricingOpen(true)}
        onOpenDonation={() => setIsDonationOpen(true)}
        onOpenAdminConsole={isScreenDevice ? handleOpenAdminConsole : undefined}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenLookCloser={() => {
          setSelectedVerse(null);
          setIsLookCloserOpen(true);
        }}
        onOpenWordExplorer={openActiveVerseFirstWord}
        showLookCloserInToolbar={false}
        onManualSync={handleManualSync}
      />

      {/* Auspicious Side Corner Marigold & Mango-Leaf Garlands (Desktop Margins Only) */}
      <FestiveCornerDecor isDarkMood={theme !== "light"} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 pb-16 md:pb-8 overflow-x-hidden">
        {/* Compact Auspicious Paper-Cut Diya & Mango-Leaf Divider */}
        <FestiveSectionDivider isDarkMood={theme !== "light"} />
        {/* Offline Corpus Warning Banner with Retry Connection Action */}
        {!backendOnline && (
          <div
            role="alert"
            id="backend-offline-banner"
            className={`mb-6 p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md animate-fadeIn transition-colors ${
              theme === "light"
                ? "bg-[#FFF4E5] border-[#E8C59A] text-[#261B12]"
                : "bg-amber-950/40 border-amber-500/40 text-amber-100"
            }`}
          >
            <div className="flex items-center space-x-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  theme === "light"
                    ? "bg-[#FBEFD3] text-[#A64E04]"
                    : "bg-amber-500/20 text-amber-400"
                }`}
              >
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold font-serif-sacred">
                  Sacred Corpus Offline • Sanctuary Cache Active
                </h4>
                <p
                  className={`text-xs ${
                    theme === "light" ? "text-[#6E5C4E]" : "text-stone-300"
                  }`}
                >
                  The scripture API engine is currently offline or unreachable. You are viewing cached verses.
                </p>
              </div>
            </div>
            <button
              type="button"
              id="btn-retry-backend-connection"
              onClick={fetchContent}
              disabled={loading}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center space-x-2 flex-shrink-0 cursor-pointer active:scale-95 disabled:opacity-50 ${
                theme === "light"
                  ? "bg-gradient-to-b from-[#E66020] to-[#D44E0E] text-white hover:brightness-105"
                  : "bg-amber-500 hover:bg-amber-400 text-stone-950"
              }`}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>{loading ? "Reconnecting..." : "Retry Connection"}</span>
            </button>
          </div>
        )}

        {/* Route-Based Pages (/privacy-policy, /terms, 404) */}
        {isPrivacyRoute ? (
          <Suspense fallback={<div className="py-12 text-center text-xs opacity-70">Loading Privacy Policy...</div>}>
            <PrivacyPolicyPage
              theme={theme}
              onNavigateHome={() => navigateToRoute("/", "today")}
              onNavigateTerms={() => navigateToRoute("/terms")}
            />
          </Suspense>
        ) : isTermsRoute ? (
          <Suspense fallback={<div className="py-12 text-center text-xs opacity-70">Loading Terms of Service...</div>}>
            <TermsPage
              theme={theme}
              onNavigateHome={() => navigateToRoute("/", "today")}
              onNavigatePrivacy={() => navigateToRoute("/privacy-policy")}
            />
          </Suspense>
        ) : isFestivalsRoute ? (
          <Suspense fallback={<div className="py-12 text-center text-xs opacity-70">Loading Festival Calendar...</div>}>
            <FestivalsPage
              onBackHome={() => navigateToRoute("/", "today")}
              onExploreScriptures={() => navigateToRoute("/", "explore")}
            />
          </Suspense>
        ) : isSandhyaAartiRoute ? (
          <Suspense fallback={<div className="py-12 text-center text-xs opacity-70">Loading Sandhya Aarti...</div>}>
            <SandhyaAartiView
              initialSlug={sandhyaAartiSlug}
              onBackHome={() => navigateToRoute("/", "today")}
              onSelectSlug={(slug) => navigateToRoute(`/sandhya-aarti/${encodeURIComponent(slug)}`)}
            />
          </Suspense>
        ) : isNotFoundRoute ? (
          typeof navigator !== "undefined" && navigator.onLine === false ? (
            <OfflineFallbackView
              onRetry={() => {
                void fetchContent();
              }}
              onGoHome={() => navigateToRoute("/", "today")}
            />
          ) : (
            <Suspense fallback={<div className="py-12 text-center text-xs opacity-70">Loading...</div>}>
              <NotFoundPage
                theme={theme}
                requestedPath={routePath}
                onNavigateHome={() => navigateToRoute("/", "today")}
                onNavigateTab={(tab) => navigateToRoute("/", tab)}
              />
            </Suspense>
          )
        ) : (
        <>
        {/* 1. TODAY: Paper-Cut Kashi Ghat Home */}
        {(activeTab === "today" || activeTab === "daily-app" || activeTab === "daily") && (
          <div className="space-y-8 animate-fadeIn">
            <PaperCutHomeView
              theme={theme}
              onNavigateTab={(tab) => handleSelectTab(tab as NavTab)}
              onSearchSubmit={(query) => {
                setSearchTerm(query);
                handleSelectTab("search");
              }}
              onOpenLookCloser={(verseOverride) => {
                setSelectedVerse(null);
                setLookCloserVerseOverride(verseOverride || null);
                setIsLookCloserOpen(true);
              }}
              onReplayWelcomePopup={() => setIsDailyPromoOpen(true)}
              verses={activeVerses}
              bookmarks={bookmarks}
              onToggleBookmark={toggleBookmark}
              onOpenVerseModal={handleOpenVerse}
              onOpenWordExplorer={(surface) => wordExplorer.openWord(surface, dailyWisdom)}
              onOpenSandhyaAarti={() => navigateToRoute("/sandhya-aarti")}
            />
          </div>
        )}

        {/* 2. EXPLORE: Paper-Cut Stacked Deck, By Mood, Upcoming Tickets & Corpus */}
        {(activeTab === "explore" || activeTab === "explorer") && (
          <div className="space-y-8 animate-fadeIn">
            {/* 1-Tap Mobile Search Entry (keeps Search discoverable alongside 5 bottom tabs) */}
            <div className="md:hidden">
              <button
                type="button"
                onClick={() => handleSelectTab("search")}
                className="pc-pill w-full min-h-[48px] px-4 py-2.5 text-left text-sm text-[var(--pc-ink-soft)] border border-[var(--pc-edge)] cursor-pointer"
              >
                <Search className="w-4 h-4 text-[var(--pc-sin)] shrink-0" aria-hidden="true" />
                <span className="truncate flex-1">Search shlokas, words, mantras…</span>
                <ArrowRight className="w-4 h-4 opacity-60 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <PaperCutExploreShowcase
              onSelectTradition={(tradition) => {
                setSelectedTradition(tradition);
                const el = document.getElementById("explore-scripture-results");
                if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              onSelectCategory={(cat) => {
                setSelectedCategory(cat);
                const el = document.getElementById("explore-scripture-results");
                if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              onQuickSearch={(q) => {
                setSearchTerm(q);
                handleSelectTab("search");
              }}
            />

            {/* SutraSparsh Discovery: Look Closer Feature Banner (FR-02) */}
            <LookCloserBanner
              onOpenLookCloser={(verse) => {
                if (verse && "body" in verse) {
                  setSelectedVerse(verse as ContentItem);
                } else {
                  setSelectedVerse(null);
                }
                setIsLookCloserOpen(true);
              }}
              currentVerse={dailyWisdom}
              onOpenExplorer={openActiveVerseFirstWord}
              theme={theme}
            />

            {/* Filter Bar */}
            <div className="pc-card space-y-4 p-5 sm:p-6 transition-colors">
              {/* Traditions / Authors Filter Chips */}
              <div className="flex flex-wrap items-center gap-2 py-1 px-0.5">
                <span className="text-xs font-bold mr-2 flex items-center gap-1 text-[var(--pc-ink)]">
                  <Filter className="w-3.5 h-3.5 text-[var(--pc-saffron-deep)]" />
                  <span>Tradition:</span>
                </span>
                {TRADITIONS.map((tradition) => (
                  <Chip
                    key={tradition}
                    selected={selectedTradition === tradition}
                    onClick={() => setSelectedTradition(tradition)}
                    theme={theme}
                    variant="filter"
                    size="md"
                    dataTestId={`filter-tradition-${tradition.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    {tradition}
                  </Chip>
                ))}
              </div>

              {/* Categories Filter Chips */}
              <div className="flex flex-wrap items-center gap-2 pt-1 py-1 px-0.5">
                <span className="text-xs font-bold mr-2 flex items-center gap-1 text-[var(--pc-ink)]">
                  <Flame className="w-3.5 h-3.5 text-[var(--pc-saffron-deep)]" />
                  <span>Path / Yoga:</span>
                </span>
                {CATEGORIES.map((cat) => (
                  <Chip
                    key={cat}
                    selected={selectedCategory === cat}
                    onClick={() => setSelectedCategory(cat)}
                    theme={theme}
                    variant="filter"
                    size="md"
                    dataTestId={`filter-category-${cat.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                  >
                    {cat}
                  </Chip>
                ))}
              </div>

              {/* Quick-Filter Toggle: Bookmarked Verses Only */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t-2 border-dashed border-[var(--pc-edge)]">
                <div className="flex items-center gap-2 py-1 px-0.5">
                  <span className="text-xs font-bold mr-1 flex items-center gap-1 text-[var(--pc-ink)]">
                    <Bookmark className="w-3.5 h-3.5 text-[#d9472b]" />
                    <span>Quick Filter:</span>
                  </span>
                  <button
                    type="button"
                    id="explore-bookmarked-filter-toggle"
                    data-testid="explore-bookmarked-filter-toggle"
                    aria-pressed={showBookmarkedOnly}
                    onClick={() => setShowBookmarkedOnly((prev) => !prev)}
                    className={`pc-chip !text-xs !py-1.5 !min-h-[36px] inline-flex items-center gap-1.5 transition-all ${
                      showBookmarkedOnly
                        ? "!bg-[#d9472b] !text-[#fffaf0] !shadow-[0_3px_0_#a8341d]"
                        : "border border-[var(--pc-edge)]"
                    }`}
                  >
                    {showBookmarkedOnly ? (
                      <BookmarkCheck className="w-3.5 h-3.5" />
                    ) : (
                      <Bookmark className="w-3.5 h-3.5 text-[#d9472b]" />
                    )}
                    <span>Bookmarked Only</span>
                    <span
                      className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums ${
                        showBookmarkedOnly
                          ? "bg-white/20 text-white"
                          : "bg-[var(--pc-p2)] text-[var(--pc-ink)]"
                      }`}
                    >
                      {bookmarks.length}
                    </span>
                  </button>
                </div>

                {(showBookmarkedOnly || selectedTradition !== "All" || selectedCategory !== "All") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTradition("All");
                      setSelectedCategory("All");
                      setShowBookmarkedOnly(false);
                    }}
                    className="text-xs font-bold text-[#d9472b] hover:underline cursor-pointer bg-transparent border-0 p-0"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            </div>

            {/* Results Grid */}
            <div id="explore-scripture-results">
              <div className="flex items-center justify-between mb-6">
                <h3 className="pc-display text-xl font-bold flex items-center space-x-2 text-[var(--pc-ink)]">
                  <BookOpen className="w-5 h-5 text-[var(--pc-saffron-deep)]" />
                  <span>Sacred Scripture Verses</span>
                  <span className="text-xs font-sans font-semibold ml-2 text-[var(--pc-ink-soft)]">
                    ({filteredVerses.length} verses)
                  </span>
                </h3>

                <button
                  onClick={fetchContent}
                  title="Reload verses"
                  className={`p-2 rounded-full transition-colors cursor-pointer ${
                    theme === "light"
                      ? "text-[#55526b] hover:text-[#1b1740] hover:bg-[#efedf6]"
                      : "text-stone-500 hover:text-amber-300"
                  }`}
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-amber-400" : ""}`} />
                </button>
              </div>

              {loading ? (
                <VerseCardSkeletonGrid count={6} theme={theme} />
              ) : filteredVerses.length === 0 ? (
                <div
                  className="pc-card text-center py-16 p-8 space-y-4 border-2 border-[var(--pc-edge)]"
                  style={{ backgroundColor: "var(--pc-card)", color: "var(--pc-ink)" }}
                >
                  <BookOpen className="w-12 h-12 mx-auto text-[var(--pc-saf)]" />
                  <h4 className="pc-display text-base font-bold text-[var(--pc-ink)]">
                    {!backendOnline
                      ? "Scripture API Engine Offline"
                      : showBookmarkedOnly
                      ? "No bookmarked verses match the selected filters"
                      : "No verses found for selected criteria"}
                  </h4>
                  <p className="text-xs max-w-sm mx-auto text-[var(--pc-ink-soft)]">
                    {!backendOnline
                      ? "The connection to the scripture backend was interrupted. Tap below to reconnect."
                      : showBookmarkedOnly
                      ? "Bookmark verses you wish to return to, or turn off the Bookmarked Only quick filter."
                      : 'Try broadening your search query or choosing "All" in the filters above.'}
                  </p>
                  {showBookmarkedOnly && backendOnline && (
                    <button
                      type="button"
                      onClick={() => setShowBookmarkedOnly(false)}
                      className="pc-btn !min-h-[38px] !py-2 !px-5 !text-xs"
                    >
                      Show All Verses
                    </button>
                  )}
                  {!backendOnline && (
                    <button
                      type="button"
                      id="btn-retry-explore-empty"
                      onClick={fetchContent}
                      disabled={loading}
                      className="pc-btn px-5 py-2.5 text-xs font-bold inline-flex items-center space-x-2 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
                      />
                      <span>Retry Connection</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Contextual My Journey Personal Tracking Bridge Banner in Explore */}
                  <div
                    id="explore-my-journey-bridge"
                    className="pc-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-[var(--pc-paper-deep)] text-[var(--pc-saffron-deep)] flex items-center justify-center flex-shrink-0 border border-[var(--pc-edge)]">
                        <Compass className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-xs sm:text-sm font-bold pc-display leading-tight text-[var(--pc-ink)]">
                            Personal Study Sanctuary &amp; My Journey
                          </h4>
                          <span className="pc-tag text-[10px]">
                            {bookmarks.length} Saved Verses
                          </span>
                        </div>
                        <p className="text-[11px] leading-normal mt-0.5 text-[var(--pc-ink-soft)]">
                          Track contemplative reading streaks, habit milestones, and personal reflections across the Sanskrit corpus.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      id="btn-explore-open-journey"
                      onClick={() => setActiveTab("my-journey")}
                      className="pc-btn-indigo px-4 py-2 text-xs flex items-center space-x-1.5 flex-shrink-0 cursor-pointer"
                      aria-label="Open My Journey personal sanctuary"
                    >
                      <span>Open My Journey</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div
                    key={`explore-grid-${selectedTradition}-${selectedCategory}-${showBookmarkedOnly ? "bm" : "all"}`}
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                  >
                    {memoizedVerseCards}
                  </div>

                  {/* Virtualized / Lazy Loading Sentinel & Pagination Controls */}
                  {hasMoreVerses && (
                    <div
                      ref={loadMoreSentinelRef}
                      className="pt-6 pb-2 flex flex-col items-center justify-center space-y-2.5"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setVisibleVerseLimit((prev) => Math.min(prev + 12, filteredVerses.length))
                        }
                        className="pc-btn-secondary px-6 py-2.5 text-xs font-bold cursor-pointer flex items-center space-x-2"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>
                          Load Next Verses ({filteredVerses.length - displayedVerses.length} remaining)
                        </span>
                      </button>
                      <span className="text-[11px] text-stone-500 font-mono">
                        Showing {displayedVerses.length} of {filteredVerses.length} verses • Auto-loads on scroll
                      </span>
                    </div>
                  )}

                  {!hasMoreVerses && filteredVerses.length > 12 && (
                    <div className="py-6 text-center text-xs text-stone-500 font-mono border-t border-stone-800/60 mt-4">
                      ✨ सम्पूर्णम् • All {filteredVerses.length} sacred verses loaded in sanctuary
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. SEARCH: Intent-Driven Discovery */}
        {activeTab === "search" && (
          <SearchView
            verses={activeVerses}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            selectedTradition={selectedTradition}
            setSelectedTradition={setSelectedTradition}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            bookmarks={bookmarks}
            onToggleBookmark={toggleBookmark}
            onOpenVerseModal={handleOpenVerse}
            theme={theme}
          />
        )}

        {/* 3b. COMMUNITY: Satsang Mandali & Spiritual Discussions */}
        {activeTab === "community" && (
          <Suspense fallback={<VerseCardSkeletonGrid count={3} theme={theme} />}>
            <CommunityBoardView
              theme={theme}
              initialPostId={
                typeof window !== "undefined"
                  ? new URLSearchParams(window.location.search).get("post") || undefined
                  : undefined
              }
              onNavigateTab={(tab) => handleSelectTab(tab as NavTab)}
            />
          </Suspense>
        )}

        {/* 1b. 108 NAAM JAP: Free Ad-Free Digital Mala, Streaks, Sankalp & Pandit Funnel */}
        {activeTab === "jap" && (
          <Suspense fallback={<VerseCardSkeletonGrid count={2} theme={theme} />}>
            <NaamJapHub
              theme={theme}
              onExplorePanditServices={(filter) => {
                setPanditServicesFilter(filter);
                handleSelectTab("services");
              }}
            />
          </Suspense>
        )}

        {/* 3c. SERVICES: Zero-Fee Vedic Pandit Directory & Direct WhatsApp Connect */}
        {activeTab === "services" && (
          <Suspense fallback={<VerseCardSkeletonGrid count={3} theme={theme} />}>
            <PanditServicesView
              theme={theme}
              initialSearchQuery={panditServicesFilter.searchQuery}
              initialRitualCategory={panditServicesFilter.ritualCategory}
              onNavigateTab={(tab) => handleSelectTab(tab as NavTab)}
            />
          </Suspense>
        )}

        {/* 4. MY JOURNEY: Personal Sanctuary, Habits, Saved, Journal & Membership */}
        {(activeTab === "my-journey" || activeTab === "journal" || activeTab === "membership") && (
          <MyJourneyView
            verses={verses}
            bookmarks={bookmarks}
            journalEntries={journalEntries}
            onToggleBookmark={toggleBookmark}
            onSaveJournalNote={handleSaveJournalNote}
            onDeleteJournalEntry={handleDeleteJournalEntry}
            onOpenVerseModal={handleOpenVerse}
            onOpenPricing={() => setIsPricingOpen(true)}
            onOpenDonation={() => setIsDonationOpen(true)}
            onNavigateTab={(tab) => handleSelectTab(tab)}
            onManualSync={handleManualSync}
            theme={theme}
          />
        )}

        {/* 5. PREFERENCES & SACRED ATMOSPHERE (Accessible via More / Settings) */}
        {activeTab === "preferences" && (
          <div className="space-y-8 animate-fadeIn">
            <Suspense fallback={<div className="py-12 text-center text-xs opacity-70">Loading Studio & Preferences...</div>}>
              <MoreView
                theme={theme}
                onSelectTheme={handleSelectTheme}
                onOpenProfile={() => setIsProfileOpen(true)}
                onOpenPricing={() => setIsPricingOpen(true)}
                onOpenDonation={() => setIsDonationOpen(true)}
                onOpenAdminConsole={handleOpenAdminConsole}
                onNavigateTab={(tab) => handleSelectTab(tab as NavTab)}
                savedCount={bookmarks.length}
                journalCount={journalEntries.length}
              />
            </Suspense>
          </div>
        )}
        </>
        )}
      </main>

      {/* Daily Promo Popup ("First load of the day" across all devices — Paper-Cut Unfolding Arch) */}
      <DailyPromoPopup
        isOpen={isDailyPromoOpen}
        onClose={() => setIsDailyPromoOpen(false)}
        onExploreToday={() => {
          setIsDailyPromoOpen(false);
          handleSelectTab("today");
        }}
        onNavigateTab={(tab) => {
          setIsDailyPromoOpen(false);
          handleSelectTab(tab as NavTab);
        }}
        todayVerse={(() => {
          const currentDayShloka = getDailyShlokaForDate();
          return {
            devanagari: (currentDayShloka?.sanskrit || "").split("\n")[0] || currentDayShloka?.title || "",
            translation: currentDayShloka?.meaning || "",
            source: `${currentDayShloka?.source || "SutraSparsh"} · ${currentDayShloka?.chapterName || ""} • प्रातः स्मरण`,
          };
        })()}
      />

      {/* Sādhaka Seeker Profile Modal */}
      <SadhakaProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        savedCount={bookmarks.length}
        journalCount={journalEntries.length}
        theme={theme}
        onSelectTheme={handleSelectTheme}
        onNavigateTab={(tab) => setActiveTab(tab as NavTab)}
        onOpenPricing={() => setIsPricingOpen(true)}
        onOpenDonation={() => setIsDonationOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
      />

      {/* Seeker User Sign In & Sign Off Modal (via Gmail / Firebase & Email ID) */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        theme={theme}
        onOpenPrivacyPolicy={() => {
          setIsAuthOpen(false);
          setIsPrivacyOpen(true);
        }}
      />

      {/* Legal Privacy Policy Modal */}
      {isPrivacyOpen && (
        <Suspense fallback={null}>
          <PrivacyPolicyModal
            isOpen={isPrivacyOpen}
            onClose={() => setIsPrivacyOpen(false)}
            theme={theme}
          />
        </Suspense>
      )}

      {/* Store Assets & App Icon Showcase Modal (1024x1024 Icon & Screenshots) */}
      {isAssetsOpen && (
        <Suspense fallback={null}>
          <StoreAssetsViewer
            isOpen={isAssetsOpen}
            onClose={() => setIsAssetsOpen(false)}
            theme={theme}
          />
        </Suspense>
      )}

      {/* Verse Detail Reader Modal */}
      <VerseModal
        item={selectedVerse}
        isOpen={isModalOpen}
        isBookmarked={selectedVerse ? bookmarks.includes(selectedVerse.id) : false}
        onClose={() => {
          setIsModalOpen(false);
          if (requestedVerseId) {
            navigateToRoute("/", activeTab);
          }
        }}
        onToggleBookmark={toggleBookmark}
        onSaveJournalNote={handleSaveJournalNote}
        onOpenWord={(surface) => wordExplorer.openWord(surface)}
        wordExplorer={wordExplorer}
        theme={theme}
        verses={activeVerses}
        onSelectVerse={handleOpenVerse}
      />

      {/* SutraSparsh Word Explorer Modal / Drawer */}
      <WordExplorer
        isOpen={wordExplorer.isOpen}
        word={wordExplorer.currentWord}
        selectedComponentId={wordExplorer.selectedComponentId}
        activeTab={wordExplorer.activeTab}
        isLoading={wordExplorer.isLoading}
        searchResults={wordExplorer.searchResults}
        onClose={wordExplorer.closeWord}
        onSelectComponent={wordExplorer.selectComponent}
        onSelectWord={wordExplorer.selectWord}
        onTabChange={wordExplorer.setActiveTab}
        onSearch={wordExplorer.search}
        theme={theme}
      />

      {/* SutraSparsh 'Look Closer' Interactive Discovery Experience */}
      <LookCloserModal
        isOpen={isLookCloserOpen}
        onClose={() => {
          setIsLookCloserOpen(false);
          setLookCloserVerseOverride(null);
        }}
        verse={lookCloserVerseOverride || selectedVerse || dailyWisdom}
        theme={theme}
        onOpenWordExplorer={(word) => {
          setIsLookCloserOpen(false);
          wordExplorer.selectWord(word, lookCloserVerseOverride || selectedVerse || dailyWisdom);
        }}
      />

      {/* Global Monetization & Billing Modals (Phase 2 Features: Gated by Feature Flags) */}
      {isPricingOpen && isSadhakaEnabled && (
        <Suspense fallback={null}>
          <PricingModal
            isOpen={isPricingOpen && isSadhakaEnabled}
            onClose={() => setIsPricingOpen(false)}
            onSuccessSubscription={() => {
              handleSelectTab("my-journey");
            }}
          />
        </Suspense>
      )}

      {/* Donation Modal */}
      {isDonationOpen && isGurudakshinaEnabled && (
        <Suspense fallback={null}>
          <DonationModal
            isOpen={isDonationOpen && isGurudakshinaEnabled}
            onClose={() => setIsDonationOpen(false)}
          />
        </Suspense>
      )}

      {/* Paywall Modal */}
      <PaywallModal
        isOpen={isPaywallOpen && isSadhakaEnabled}
        onClose={() => setIsPaywallOpen(false)}
        onOpenPricing={() => {
          if (isSadhakaEnabled) setIsPricingOpen(true);
        }}
        featureTitle={paywallFeature.title}
        featureDescription={paywallFeature.description}
      />

      {/* DPDP/GDPR Cookie & Analytics Consent Banner (#4, #19) */}
      <CookieConsentBanner
        theme={theme}
        onNavigateRoute={(p) => navigateToRoute(p)}
      />

      {/* Compact, Accessible, Crawlable Paper-Cut Directory Footer (FR-F01..FR-F04) */}
      <footer
        id="main-app-footer"
        className="pc-toran-footer mt-4 sm:mt-8 transition-colors w-full max-w-full overflow-x-clip"
      >
        {/* Uncropped Compact Marigold, Mango-Leaf & Bunting Crown (16px mobile, 44px sm+) */}
        <div className="pc-toran-footer-strip" aria-hidden="true">
          <FestiveToranBackdrop variant="footer" isDarkMood={isFooterDarkMood} />
        </div>

        <div className="pc-toran-footer-overlay">
          <div className="relative z-10 max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-2.5 md:py-7 pb-[calc(74px+env(safe-area-inset-bottom,16px))]">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-8">
              {/* Brand Lockup, Blessing, Google Play & Account Action (FR-F01) */}
              <div className="md:col-span-4 flex flex-col gap-1.5 md:gap-3.5 min-w-0">
                <a
                  href="/"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    navigateToRoute("/", "today");
                  }}
                  aria-label="SutraSparsh Home"
                  className="pc-footer-focus pc-touch-target inline-flex flex-row items-center gap-2 self-start rounded-xl group min-w-0"
                >
                  <span className="w-8 h-8 md:w-10 md:h-10 rounded-xl overflow-hidden bg-[#ececec] border-2 border-white/90 shadow-[0_2px_0_var(--pc-edge),0_3px_10px_rgba(212,91,54,0.2)] flex items-center justify-center shrink-0">
                    <img
                      src="/assets/aistudio/icon_173da8aa.png"
                      alt="SutraSparsh Logo"
                      width={32}
                      height={32}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </span>
                  <span className="flex flex-row items-center gap-2 min-w-0">
                    <span className="pc-display text-[17px] md:text-[20px] font-extrabold text-[var(--pc-ink)] tracking-tight leading-none whitespace-nowrap">
                      SutraSparsh
                    </span>
                    <span
                      lang="hi"
                      className="pc-tag pc-deva text-[11px] md:text-[12px] !py-0.5 !px-2 !pl-3 shrink-0"
                    >
                      सूत्रस्पर्श
                    </span>
                  </span>
                </a>

                <p
                  lang="sa"
                  className="pc-deva pc-footer-accent text-[11.5px] md:text-[13px] font-serif font-semibold leading-tight md:leading-relaxed"
                >
                  सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः
                </p>

                {/* Primary CTAs — 2-Column Balanced Grid on Mobile (FR-F01), separated from legal links */}
                <div className="grid grid-cols-2 max-[359px]:grid-cols-1 gap-2 md:flex md:flex-wrap md:items-center md:gap-2.5 w-full md:w-auto">
                  <a
                    id="footer-google-play-btn"
                    href="https://play.google.com/store/apps/details?id=com.yds.sutrasparsh"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pc-toran-control pc-footer-focus pc-touch-target inline-flex items-center justify-center md:justify-start gap-2 min-h-[34px] md:min-h-[44px] py-1.5 md:py-2 px-2.5 md:px-3.5 rounded-xl md:rounded-2xl hover:-translate-y-0.5 active:translate-y-0.5 group cursor-pointer min-w-0"
                    aria-label="Get SutraSparsh on Google Play (opens in new tab)"
                  >
                    <span className="w-5 h-5 md:w-7 md:h-7 rounded-t-[8px] rounded-b-md md:rounded-t-[11px] md:rounded-b-lg bg-[#f2a33a] text-[#2a1305] border border-white/80 shadow-[0_1.5px_0_#c47a14] flex items-center justify-center shrink-0">
                      <Play className="w-3 h-3 md:w-3.5 md:h-3.5 ml-0.5 fill-current" aria-hidden="true" />
                    </span>
                    <span className="text-left leading-none min-w-0">
                      <span className="hidden md:block text-[11px] font-semibold text-[var(--pc-soft)]">
                        Get it on
                      </span>
                      <span className="block pc-display text-[12px] md:text-[13.5px] font-extrabold text-[var(--pc-ink)] whitespace-nowrap truncate">
                        Google Play
                      </span>
                    </span>
                  </a>

                  {currentUser ? (
                    <button
                      type="button"
                      id="footer-account-btn"
                      onClick={() => setIsProfileOpen(true)}
                      className="pc-toran-control pc-footer-focus pc-touch-target inline-flex items-center justify-center gap-1.5 md:gap-2 min-h-[34px] md:min-h-[44px] py-1.5 md:py-2 px-2.5 md:px-4 rounded-xl md:rounded-2xl text-[12px] md:text-[13px] font-bold text-[var(--pc-ink)] cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5 whitespace-nowrap min-w-0"
                    >
                      <User className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">My Profile</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      id="footer-account-btn"
                      onClick={() => setIsAuthOpen(true)}
                      className="pc-toran-control pc-footer-focus pc-touch-target inline-flex items-center justify-center gap-1.5 md:gap-2 min-h-[34px] md:min-h-[44px] py-1.5 md:py-2 px-2.5 md:px-4 rounded-xl md:rounded-2xl text-[12px] md:text-[13px] font-bold text-[var(--pc-ink)] cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5 whitespace-nowrap min-w-0"
                    >
                      <LogIn className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">Sign In</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Semantic Crawlable Directory — 2-col CSS Grid on Mobile (FR-F02), 3 columns on Desktop */}
              <div className="md:col-span-8 min-w-0">
                <p className="md:hidden text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--pc-ink)] mb-1 leading-none">
                  Discover &amp; Rituals
                </p>

                <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 md:grid-cols-3 md:gap-6">
                  {/* Column 1: Practice */}
                  <nav aria-labelledby="footer-nav-practice" className="contents md:block">
                    <h2
                      id="footer-nav-practice"
                      className="hidden md:block text-[12px] font-bold uppercase tracking-[0.08em] text-[var(--pc-ink)] mb-2.5"
                    >
                      Practice{" "}
                      <span lang="sa" className="pc-deva pc-footer-accent font-semibold normal-case tracking-normal ml-1">
                        साधना
                      </span>
                    </h2>
                    <ul className="contents md:flex md:flex-col md:gap-1">
                      <li className="hidden md:block">
                        <a
                          href="/?tab=today"
                          aria-current={
                            routePath === "/" && (activeTab === "today" || activeTab === "daily" || activeTab === "daily-app")
                              ? "page"
                              : undefined
                          }
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                            e.preventDefault();
                            handleSelectTab("today");
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="pc-footer-link pc-footer-focus inline-flex items-center min-h-[34px] text-[13.5px] font-medium rounded-md"
                        >
                          Daily Shloka
                        </a>
                      </li>
                      <li className="hidden md:block">
                        <a
                          href="/?tab=jap"
                          aria-current={routePath === "/" && activeTab === "jap" ? "page" : undefined}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                            e.preventDefault();
                            handleSelectTab("jap");
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="pc-footer-link pc-footer-focus inline-flex items-center min-h-[34px] text-[13.5px] font-medium rounded-md"
                        >
                          108 Naam Jap
                        </a>
                      </li>
                      <li className="min-w-0">
                        <a
                          id="footer-sandhya-aarti-link"
                          href="/sandhya-aarti"
                          aria-current={routePath.startsWith("/sandhya-aarti") ? "page" : undefined}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                            e.preventDefault();
                            navigateToRoute("/sandhya-aarti");
                          }}
                          className="pc-footer-link pc-footer-focus pc-touch-target-y inline-flex items-center min-h-[26px] md:min-h-[34px] text-xs md:text-[13.5px] font-medium rounded-md leading-tight"
                        >
                          Sandhya Aarti
                        </a>
                      </li>
                      <li className="hidden md:block">
                        <a
                          href="/?tab=my-journey"
                          aria-current={routePath === "/" && activeTab === "my-journey" ? "page" : undefined}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                            e.preventDefault();
                            handleSelectTab("my-journey");
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="pc-footer-link pc-footer-focus inline-flex items-center min-h-[34px] text-[13.5px] font-medium rounded-md"
                        >
                          My Journey &amp; Saved
                        </a>
                      </li>
                    </ul>
                  </nav>

                  {/* Column 2: Explore & Rituals */}
                  <nav aria-labelledby="footer-nav-explore" className="contents md:block">
                    <h2
                      id="footer-nav-explore"
                      className="hidden md:block text-[12px] font-bold uppercase tracking-[0.08em] text-[var(--pc-ink)] mb-2.5"
                    >
                      Explore &amp; Rituals{" "}
                      <span lang="sa" className="pc-deva pc-footer-accent font-semibold normal-case tracking-normal ml-1">
                        अन्वेषण
                      </span>
                    </h2>
                    <ul className="contents md:flex md:flex-col md:gap-1">
                      <li className="hidden md:block">
                        <a
                          href="/?tab=explore"
                          aria-current={routePath === "/" && (activeTab === "explore" || activeTab === "explorer") ? "page" : undefined}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                            e.preventDefault();
                            handleSelectTab("explore");
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="pc-footer-link pc-footer-focus inline-flex items-center min-h-[34px] text-[13.5px] font-medium rounded-md"
                        >
                          Explore Scriptures
                        </a>
                      </li>
                      <li className="min-w-0">
                        <a
                          href="/?tab=search"
                          aria-current={routePath === "/" && activeTab === "search" ? "page" : undefined}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                            e.preventDefault();
                            handleSelectTab("search");
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="pc-footer-link pc-footer-focus pc-touch-target-y inline-flex items-center min-h-[26px] md:min-h-[34px] text-xs md:text-[13.5px] font-medium rounded-md leading-tight"
                        >
                          Search Verses
                        </a>
                      </li>
                      <li className="min-w-0">
                        <a
                          id="footer-festivals-link"
                          href="/festivals"
                          aria-current={routePath.startsWith("/festivals") ? "page" : undefined}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                            e.preventDefault();
                            navigateToRoute("/festivals");
                          }}
                          className="pc-footer-link pc-footer-focus pc-touch-target-y inline-flex items-center min-h-[26px] md:min-h-[34px] text-xs md:text-[13.5px] font-medium rounded-md leading-tight"
                        >
                          Festival Calendar
                        </a>
                      </li>
                    </ul>
                  </nav>

                  {/* Column 3: Community & Purohits */}
                  <nav aria-labelledby="footer-nav-community" className="contents md:block">
                    <h2
                      id="footer-nav-community"
                      className="hidden md:block text-[12px] font-bold uppercase tracking-[0.08em] text-[var(--pc-ink)] mb-2.5"
                    >
                      Community &amp; Purohits{" "}
                      <span lang="sa" className="pc-deva pc-footer-accent font-semibold normal-case tracking-normal ml-1">
                        सेवा
                      </span>
                    </h2>
                    <ul className="contents md:flex md:flex-col md:gap-1">
                      <li className="min-w-0">
                        <a
                          href="/?tab=community"
                          aria-current={routePath === "/" && activeTab === "community" ? "page" : undefined}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                            e.preventDefault();
                            handleSelectTab("community");
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="pc-footer-link pc-footer-focus pc-touch-target-y inline-flex items-center min-h-[26px] md:min-h-[34px] text-xs md:text-[13.5px] font-medium rounded-md leading-tight"
                        >
                          Satsang Community
                        </a>
                      </li>
                      <li className="hidden md:block">
                        <a
                          href="/?tab=services"
                          aria-current={routePath === "/" && activeTab === "services" ? "page" : undefined}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                            e.preventDefault();
                            handleSelectTab("services");
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="pc-footer-link pc-footer-focus inline-flex items-center min-h-[34px] text-[13.5px] font-medium rounded-md"
                        >
                          Vedic Purohits &amp; Pooja
                        </a>
                      </li>
                      <li className="min-w-0">
                        <a
                          href="/?tab=preferences"
                          aria-current={routePath === "/" && activeTab === "preferences" ? "page" : undefined}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                            e.preventDefault();
                            handleSelectTab("preferences");
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="pc-footer-link pc-footer-focus pc-touch-target-y inline-flex items-center min-h-[26px] md:min-h-[34px] text-xs md:text-[13.5px] font-medium rounded-md leading-tight"
                        >
                          Preferences &amp; Audio
                        </a>
                      </li>
                    </ul>
                  </nav>
                </div>
              </div>
            </div>

            {/* Consolidated 2-Row Legal & Contact Cluster on Mobile (FR-F03) */}
            <div className="mt-2 md:mt-6 pt-1.5 md:pt-4 border-t border-dashed border-[var(--pc-edge)] flex flex-col items-center text-center lg:flex-row lg:items-center lg:justify-between lg:text-left gap-0.5 md:gap-3 text-[11px] md:text-[12px] leading-tight">
              <div className="flex flex-col items-center gap-0.5 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-3 lg:gap-y-1 text-[var(--pc-soft)] min-w-0">
                <span className="font-medium text-[var(--pc-ink)] whitespace-nowrap">
                  © 2026–2027 SutraSparsh · All rights reserved.
                </span>
                <span className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 min-w-0">
                  <a
                    href="/privacy-policy"
                    aria-current={routePath === "/privacy-policy" ? "page" : undefined}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                      e.preventDefault();
                      navigateToRoute("/privacy-policy");
                    }}
                    className="pc-footer-link pc-footer-focus pc-touch-target-y inline-flex items-center rounded-sm whitespace-nowrap"
                  >
                    Privacy Policy
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href="/terms"
                    aria-current={routePath === "/terms" ? "page" : undefined}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                      e.preventDefault();
                      navigateToRoute("/terms");
                    }}
                    className="pc-footer-link pc-footer-focus pc-touch-target-y inline-flex items-center rounded-sm whitespace-nowrap"
                  >
                    Terms
                  </a>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => consentService.openPreferencesModal()}
                    className="pc-footer-link pc-footer-focus pc-touch-target-y inline-flex items-center bg-transparent border-0 p-0 cursor-pointer rounded-sm text-[11px] md:text-[12px] whitespace-nowrap"
                  >
                    Cookies
                  </button>
                  <span aria-hidden="true">·</span>
                  <a
                    href="mailto:your.daily.shloka@gmail.com"
                    className="pc-footer-link pc-footer-focus pc-touch-target-y inline-flex items-center gap-1 rounded-sm whitespace-nowrap"
                  >
                    <Mail className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>your.daily.shloka@gmail.com</span>
                  </a>
                </span>
              </div>

              <p
                lang="hi"
                className="hidden sm:block pc-deva pc-footer-accent text-[12px] md:text-[12.5px] font-semibold lg:text-right shrink-0"
              >
                ॐ स्पर्श से संस्कार, विचार से विस्तार
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation — Fixed at viewport bottom below footer, matching Header Festive Toran format */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={handleSelectTab}
        savedCount={bookmarks.length}
        theme={theme}
      />

      {/* Global Brahma Muhurta Paper-Cut Alarm Overlay */}
      <BrahmaMuhurtaAlarmBanner
        sanskritPreview={dailyWisdom?.sanskrit || "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन ।"}
        reference={dailyWisdom?.title ? `${dailyWisdom.title} · ${dailyWisdom.chapterName || dailyWisdom.source || ""}` : "Bhagavad Gītā 2.47"}
        onOpenShloka={() => {
          setActiveTab("today");
          if (typeof window !== "undefined") {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
        onListen={() => {
          setActiveTab("today");
          if (dailyWisdom?.sanskrit) {
            void recitationEngine.play(dailyWisdom.id, dailyWisdom.sanskrit, 0.85);
          }
        }}
      />

      {/* Panchang-driven Festival Overlay (mounted once at root, pointer-events: none) */}
      <FestivalOverlay />

      {/* PWA Offline Status Pill, Install Banner & Non-Blocking SW Update Toast */}
      <OfflineIndicator />
      <PWAInstallButton variant="banner" />
      <SWUpdateToast
        needRefresh={swUpdate.needRefresh}
        offlineReady={swUpdate.offlineReady}
        onRefresh={swUpdate.updateApp}
        onDismissUpdate={swUpdate.dismissUpdate}
        onDismissOfflineReady={swUpdate.dismissOfflineReady}
      />
    </div>
  );
}
