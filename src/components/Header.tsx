import React from "react";
import {
  ShieldCheck,
  Volume2,
  Music,
  Zap,
  Heart,
  Sliders,
  LogIn,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { soundEngine } from "../utils/audio";
import { authService, type SeekerUser } from "../services/auth.service";
import { communityService } from "../services/community.service";
import { useFeatureFlags } from "../services/feature-flags.service";
import { firestoreSyncService, type SyncStatus } from "../services/firestore-sync.service";
import { moodService, useSacredMood } from "../services/mood.service";
import { type AppTheme } from "../types";
import { FestiveToranBackdrop } from "./FestiveToranBackdrop";

export type NavTab =
  | "today"
  | "jap"
  | "explore"
  | "search"
  | "services"
  | "community"
  | "my-journey"
  | "preferences"
  | "daily-app"
  | "explorer"
  | "daily"
  | "journal"
  | "membership";

interface HeaderProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  savedCount: number;
  backendOnline: boolean;
  theme?: AppTheme;
  onToggleTheme?: () => void;
  onOpenProfile?: () => void;
  onOpenPricing?: () => void;
  onOpenDonation?: () => void;
  onOpenAdminConsole?: () => void;
  onOpenAuth?: () => void;
  onOpenAssets?: () => void;
  onOpenLookCloser?: () => void;
  onOpenWordExplorer?: () => void;
  onManualSync?: () => void;
  showLookCloserInToolbar?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  theme = "light",
  onOpenProfile,
  onOpenPricing,
  onOpenDonation,
  onOpenAdminConsole,
  onOpenAuth,
  onOpenLookCloser,
  onOpenWordExplorer,
  onManualSync,
  showLookCloserInToolbar = false,
}) => {
  const { isSadhakaEnabled, isGurudakshinaEnabled } = useFeatureFlags();
  const [currentUser, setCurrentUser] = React.useState<SeekerUser | null>(() =>
    authService.getCurrentUser()
  );
  const [isDroneActive, setIsDroneActive] = React.useState(false);
  const [syncStatus, setSyncStatus] = React.useState<SyncStatus>(() =>
    firestoreSyncService.getStatus()
  );
  const [isManualSyncing, setIsManualSyncing] = React.useState(false);

  React.useEffect(() => {
    const unsubAuth = authService.subscribe((user) => {
      setCurrentUser(user);
    });
    const unsubSync = firestoreSyncService.subscribeStatus((status) => {
      setSyncStatus(status);
    });
    return () => {
      unsubAuth();
      unsubSync();
    };
  }, []);

  const handleTriggerSync = async () => {
    if (isManualSyncing) return;
    setIsManualSyncing(true);
    try {
      if (onManualSync) {
        await onManualSync();
      } else {
        await firestoreSyncService.reconcileData(currentUser?.uid || "guest_seeker", [], []);
      }
    } finally {
      setTimeout(() => setIsManualSyncing(false), 600);
    }
  };

  const toggleSoundscape = () => {
    const active = soundEngine.toggleTanpuraDrone();
    setIsDroneActive(active);
  };

  const { mood: activeMood, isAuto: isAutoMood } = useSacredMood();
  const isDarkMood = theme !== "light" || activeMood.baseTheme === "golden-hour";

  const handleCycleMood = () => {
    const next = moodService.cycleMood();
    soundEngine.playTempleBell(next.mood.pitch);
  };

  const isTodayActive = activeTab === "today" || activeTab === "daily-app" || activeTab === "daily";
  const isJapActive = activeTab === "jap";
  const isExploreActive = activeTab === "explore" || activeTab === "explorer";
  const isSearchActive = activeTab === "search";
  const isCommunityActive = activeTab === "community";
  const isServicesActive = activeTab === "services";
  const isPreferencesActive = activeTab === "preferences";
  const unreadCommunityCount = communityService.getUnreadNotificationCount();

  const navItems: {
    id: string;
    tab: NavTab;
    glyph: string;
    label: string;
    isActive: boolean;
    title: string;
    badge?: number;
  }[] = [
    {
      id: "tab-today",
      tab: "today",
      glyph: "अ",
      label: "Home",
      isActive: isTodayActive,
      title: "Home — Daily Shloka & Yatra",
    },
    {
      id: "tab-explore",
      tab: "explore",
      glyph: "ग",
      label: "Explore",
      isActive: isExploreActive,
      title: "Explore Scriptures, Moods & Tithis",
    },
    {
      id: "tab-jap",
      tab: "jap",
      glyph: "ॐ",
      label: "Jap",
      isActive: isJapActive,
      title: "108 Naam Jap Digital Mala Counter",
    },
    {
      id: "tab-search",
      tab: "search",
      glyph: "ख",
      label: "Search",
      isActive: isSearchActive,
      title: "Search Verses, Words & Mantras",
    },
    {
      id: "tab-community",
      tab: "community",
      glyph: "स",
      label: "Satsang",
      isActive: isCommunityActive,
      title: "Satsang Community & Reflections",
      badge: unreadCommunityCount > 0 ? unreadCommunityCount : undefined,
    },
  ];

  const userInitial = currentUser
    ? (currentUser.displayName || currentUser.email || "S").charAt(0).toUpperCase()
    : null;

  return (
    <header id="main-app-header" className="pc-toran-header overflow-x-clip max-w-full">
      {/* Layer 1: Festive Paper-Cut Bunting, Marigold Garlands & Brass Temple Bells */}
      <FestiveToranBackdrop variant="header" isDarkMood={isDarkMood} />

      {/* Layer 2: 60% Opacity Frosted Paper-Cut Overlay housing Brand, Nav Pills & Actions */}
      <div className="pc-toran-navbar-overlay">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-4 lg:px-5 xl:px-8">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2 lg:gap-2.5 h-[56px] sm:h-[68px] lg:h-[74px] min-w-0">
            {/* Brand Lockup */}
            <button
              type="button"
              onClick={() => setActiveTab("today")}
              aria-label="SutraSparsh Home"
              className="flex items-center gap-1.5 sm:gap-2 xl:gap-2.5 cursor-pointer select-none group min-w-0 shrink-0 bg-transparent border-0 p-0 text-left focus-visible:outline-2 focus-visible:outline-[var(--pc-saf)] rounded-xl"
            >
              <span className="w-8 h-8 sm:w-10 sm:h-10 xl:w-11 xl:h-11 rounded-2xl overflow-hidden bg-[#ececec] border-2 border-white/90 shadow-[0_3px_0_var(--pc-edge),0_4px_10px_rgba(212,91,54,0.22)] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <img
                  src="/assets/aistudio/icon_173da8aa.png"
                  alt="SutraSparsh Logo"
                  className="w-full h-full object-cover"
                />
              </span>
              <span className="flex flex-col leading-none min-w-0">
                <span className="pc-display text-[15px] sm:text-[17px] xl:text-[19px] font-extrabold text-[var(--pc-ink)] whitespace-nowrap tracking-tight">
                  SutraSparsh
                </span>
                <span className="hidden sm:inline-block text-[9px] xl:text-[9.5px] font-extrabold uppercase tracking-[0.14em] xl:tracking-[0.16em] text-[var(--pc-sin)] mt-0.5 whitespace-nowrap">
                  Sacred Recitation
                </span>
              </span>
            </button>

            {/* Center Tablet/Desktop Navigation — Devanagari Alphabet Glyphs retained at >=768px; text labels shown at >=1024px */}
            <nav
              aria-label="Main Desktop Navigation"
              className="hidden md:flex items-center gap-0.5 xl:gap-1 px-1 xl:px-1.5 py-1 rounded-full pc-toran-nav-pills shrink-0"
            >
              {navItems.map((item) => (
                <button
                  key={item.id}
                  id={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.tab)}
                  title={item.title}
                  aria-label={item.label}
                  aria-current={item.isActive ? "page" : undefined}
                  className={`relative pc-touch-target flex items-center justify-center gap-1 xl:gap-1.5 px-2.5 lg:px-2.5 xl:px-3.5 py-1.5 rounded-full text-xs xl:text-[13px] font-semibold transition-all duration-180 cursor-pointer whitespace-nowrap shrink-0 border-0 ${
                    item.isActive
                      ? isDarkMood
                        ? "bg-[var(--pc-saf)] text-[#2a1305] shadow-[0_2px_0_var(--pc-saf-edge)] font-extrabold"
                        : "bg-[var(--pc-ink)] text-[#fffaf0] shadow-[0_2px_0_rgba(22,27,69,0.35)] font-bold"
                      : "bg-transparent text-[var(--pc-ink)] hover:bg-[var(--pc-saf)]/18 hover:text-[var(--pc-sin)]"
                  }`}
                >
                  <span className="pc-deva text-[15px] font-bold leading-none" lang="sa">
                    {item.glyph}
                  </span>
                  <span className="hidden lg:inline">{item.label}</span>
                  {item.badge && (
                    <span className="ml-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#f2a33a] text-[#2a1305] text-[10px] font-extrabold inline-flex items-center justify-center tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}

              {/* Verified Vedic Purohits & Pooja Services */}
              <button
                id="tab-services"
                type="button"
                onClick={() => setActiveTab("services")}
                title="Verified Vedic Purohits & Ritual Services"
                aria-label="Pooja"
                aria-current={isServicesActive ? "page" : undefined}
                className={`relative pc-touch-target flex items-center justify-center gap-1 xl:gap-1.5 px-2.5 lg:px-2.5 xl:px-3.5 py-1.5 rounded-full text-xs xl:text-[13px] font-semibold transition-all duration-180 cursor-pointer whitespace-nowrap shrink-0 border-0 ${
                  isServicesActive
                    ? isDarkMood
                      ? "bg-[var(--pc-saf)] text-[#2a1305] shadow-[0_2px_0_var(--pc-saf-edge)] font-extrabold"
                      : "bg-[var(--pc-ink)] text-[#fffaf0] shadow-[0_2px_0_rgba(22,27,69,0.35)] font-bold"
                    : "bg-transparent text-[var(--pc-ink)] hover:bg-[var(--pc-saf)]/18 hover:text-[var(--pc-sin)]"
                }`}
              >
                <span className="pc-deva text-[15px] font-bold leading-none" lang="sa">
                  प
                </span>
                <span className="hidden lg:inline">Pooja</span>
              </button>

              {/* WORD EXPLORER / LOOK CLOSER (Strictly gated to false in top toolbar) */}
              {showLookCloserInToolbar && (onOpenLookCloser || onOpenWordExplorer) && (
                <button
                  id="btn-nav-look-closer"
                  type="button"
                  onClick={() => {
                    if (onOpenLookCloser) onOpenLookCloser();
                    else if (onOpenWordExplorer) onOpenWordExplorer();
                  }}
                  title="Look Closer: Explore Sanskrit Word Components, Roots & Grammar"
                  aria-label="Look Closer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#f2a33a] text-[#2a1305] shadow-[0_2px_0_#c47a14] cursor-pointer whitespace-nowrap shrink-0 border-0"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden lg:inline">Look Closer</span>
                </button>
              )}
            </nav>

            {/* Right Utility Controls — Icon-only below 1024px so Login/Profile is never clipped */}
            <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
              {/* Global Sacred Mood Switcher (Icon-only < 1024px, Dot + Icon + Text >= 1024px) */}
              <button
                id="btn-header-mood"
                type="button"
                onClick={handleCycleMood}
                aria-label={`Sacred Mood: ${isAutoMood ? `Auto · ${activeMood.name}` : activeMood.name}. Click to cycle mood across the application.`}
                title={`Sacred Mood (${activeMood.name} — ${activeMood.subtitle}). Click to switch Pratah · Madhyahna · Sandhya · Ratri.`}
                className="pc-toran-control pc-touch-target h-10 px-2 lg:h-10 xl:h-11 lg:px-2.5 xl:px-3.5 rounded-full flex items-center justify-center gap-1 lg:gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: activeMood.dotColor }}
                  aria-hidden="true"
                />
                <span className="text-sm leading-none shrink-0" aria-hidden="true">
                  {activeMood.icon}
                </span>
                <span className="hidden xl:inline opacity-70 font-semibold">Mood:</span>
                <span className="hidden lg:inline">
                  <span className="hidden xl:inline">{isAutoMood ? "Auto · " : ""}</span>
                  {activeMood.name}
                </span>
              </button>

              {/* Ambient Tanpura Drone Toggle (Icon-only < 1024px, Icon + Text >= 1024px) */}
              <button
                id="btn-drone-soundscape"
                type="button"
                onClick={toggleSoundscape}
                aria-pressed={isDroneActive}
                aria-label={
                  isDroneActive
                    ? "Stop Tanpura Drone"
                    : "Play Tanpura Drone"
                }
                title={isDroneActive ? "Stop Tanpura Drone" : "Play 432Hz Tanpura Drone"}
                className={`pc-touch-target w-10 h-10 lg:w-auto lg:h-10 xl:h-11 lg:px-2.5 xl:px-3 rounded-full flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer transition-all shrink-0 ${
                  isDroneActive
                    ? "bg-[#f2a33a] text-[#2a1305] border-2 border-[#c47a14] shadow-[0_3px_0_#c47a14] active:translate-y-[2px]"
                    : "pc-toran-control"
                }`}
              >
                {isDroneActive ? (
                  <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Music className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span className="hidden lg:inline">
                  {isDroneActive ? (
                    <>
                      Tanpura<span className="hidden xl:inline"> On</span>
                    </>
                  ) : (
                    "Tanpura"
                  )}
                </span>
              </button>

              {/* Preferences / Settings (Tablet & Desktop) */}
              <button
                id="tab-preferences"
                type="button"
                onClick={() => setActiveTab("preferences")}
                title="Settings, Audio Studio & Preferences"
                aria-label="Settings"
                className={`hidden md:flex pc-touch-target w-9 h-9 xl:w-10 xl:h-10 rounded-full items-center justify-center cursor-pointer transition-all shrink-0 ${
                  isPreferencesActive
                    ? isDarkMood
                      ? "bg-[var(--pc-saf)] text-[#2a1305] border-2 border-[var(--pc-saf-edge)] shadow-[0_3px_0_var(--pc-saf-edge)]"
                      : "bg-[var(--pc-ink)] text-[#fffaf0] border-2 border-[var(--pc-ink)] shadow-[0_3px_0_rgba(22,27,69,0.35)]"
                    : "pc-toran-control"
                }`}
              >
                <Sliders className="w-4 h-4" aria-hidden="true" />
              </button>

              {/* Unified Account / Profile Control — Always 100% visible across all viewports */}
              {currentUser ? (
                onOpenProfile && (
                  <button
                    id="btn-open-sadhaka-profile"
                    type="button"
                    onClick={onOpenProfile}
                    className="pc-touch-target h-10 w-10 sm:w-auto sm:h-10 xl:h-11 sm:pl-1.5 sm:pr-2.5 xl:pr-3 rounded-full bg-[#d45b36] hover:brightness-105 text-[#fffaf0] border-2 border-white/90 shadow-[0_3px_0_#a8341d,0_3px_10px_rgba(212,91,54,0.28)] flex items-center justify-center gap-1.5 xl:gap-2 text-xs font-extrabold cursor-pointer active:translate-y-[2px] transition-all shrink-0"
                    title={`Signed in as ${currentUser.displayName || currentUser.email || "Seeker"} — Open Sādhaka Profile`}
                    aria-label="Open Sādhaka Profile"
                  >
                    <span className="w-7 h-7 rounded-full bg-white/25 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                      {userInitial}
                    </span>
                    <span className="hidden lg:inline truncate max-w-[76px]">
                      {(currentUser.displayName || currentUser.email || "Seeker").split(" ")[0]}
                    </span>
                  </button>
                )
              ) : (
                onOpenAuth && (
                  <button
                    type="button"
                    id="btn-header-signin"
                    onClick={onOpenAuth}
                    aria-label="Sign In"
                    className="pc-touch-target h-10 w-10 sm:w-auto sm:h-10 xl:h-11 sm:px-3 xl:px-3.5 rounded-full bg-gradient-to-br from-[#d9472b] to-[#ea8c28] hover:brightness-105 text-[#fffaf0] border border-white/75 shadow-[0_3px_0_#a8341d] active:translate-y-[2px] flex items-center justify-center gap-1.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0"
                    title="Sign In to sync your bookmarks & daily sanctuary"
                  >
                    <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">Sign In</span>
                  </button>
                )
              )}

              {/* Optional Phase 2 Feature Flags */}
              {onOpenDonation && isGurudakshinaEnabled && (
                <button
                  type="button"
                  onClick={onOpenDonation}
                  className="hidden sm:flex pc-touch-target w-9 h-9 rounded-full bg-[#d9472b] text-white border border-white/70 shadow-[0_3px_0_#a8341d] items-center justify-center cursor-pointer shrink-0"
                  title="Sacred Gurudakshina & Seva"
                  aria-label="Seva"
                >
                  <Heart className="w-4 h-4 fill-current" aria-hidden="true" />
                </button>
              )}

              {onOpenPricing && isSadhakaEnabled && (
                <button
                  type="button"
                  onClick={onOpenPricing}
                  className="hidden xl:flex h-9 px-3 rounded-full bg-[#f6c453] text-[#2a1305] shadow-[0_3px_0_#c47a14] text-xs font-bold items-center gap-1 cursor-pointer whitespace-nowrap border-0 shrink-0"
                  title="Sādhaka Membership"
                  aria-label="Sādhaka Membership"
                >
                  <Zap className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Sādhaka</span>
                </button>
              )}

              {/* Quiet Sync Refresh button when signed in */}
              {currentUser && (
                <button
                  id="firestore-sync-indicator"
                  type="button"
                  onClick={handleTriggerSync}
                  title={`Cloud sync: ${syncStatus.state} — Tap to refresh`}
                  aria-label="Refresh cloud sync"
                  className="pc-toran-control hidden lg:flex w-9 h-9 rounded-full items-center justify-center cursor-pointer shrink-0"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      isManualSyncing || syncStatus.state === "syncing"
                        ? "animate-spin text-[var(--pc-sin)]"
                        : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
              )}

              {/* Admin Console (Desktop Only) */}
              {onOpenAdminConsole && (
                <button
                  id="btn-open-admin-console"
                  type="button"
                  onClick={onOpenAdminConsole}
                  className="pc-toran-control hidden xl:flex w-9 h-9 rounded-full items-center justify-center cursor-pointer text-[var(--pc-sin)] shrink-0"
                  title="Open SutraSparsh Admin Console (Desktop Only)"
                  aria-label="Admin Console"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
