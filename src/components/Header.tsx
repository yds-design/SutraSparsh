import React from "react";
import {
  ShieldCheck,
  Volume2,
  VolumeX,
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
import { type AppTheme } from "../types";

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
  onToggleTheme,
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

  const isLight = theme === "light";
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

  return (
    <header
      id="main-app-header"
      className="sticky top-0 z-40 pc-nav-indigo pc-nav-scallop-bottom transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-15 sm:h-16">
          {/* Brand Identity */}
          <button
            type="button"
            onClick={() => setActiveTab("today")}
            aria-label="SutraSparsh Home"
            className="flex items-center gap-2.5 cursor-pointer select-none group shrink-0 bg-transparent border-0 p-0 text-left focus-visible:outline-2 focus-visible:outline-amber-300 rounded-xl"
          >
            <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl overflow-hidden bg-[#ececec] border-2 border-[#f8efdc]/90 shadow-[0_3px_0_#161b45] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
              <img
                src="/assets/aistudio/icon_173da8aa.png"
                alt="SutraSparsh Logo"
                className="w-full h-full object-cover"
              />
            </span>
            <span className="pc-display text-lg sm:text-xl text-[#fffaf0] whitespace-nowrap">
              SutraSparsh
            </span>
          </button>

          {/* Desktop Navigation Tabs — Scalloped Paper-Cut Pill Tabs */}
          <nav
            aria-label="Main Desktop Navigation"
            className="hidden md:flex items-center gap-1 lg:gap-2 shrink-0"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                id={item.id}
                type="button"
                onClick={() => setActiveTab(item.tab)}
                title={item.title}
                aria-current={item.isActive ? "page" : undefined}
                className={`relative flex items-center gap-1.5 px-3 lg:px-3.5 py-1.5 rounded-full text-xs lg:text-[13px] font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                  item.isActive
                    ? "bg-[var(--pc-paper)] text-[var(--pc-ink)] shadow-[0_3px_0_var(--pc-edge)] font-bold"
                    : "text-[#dcd6f7] hover:text-[#fffaf0] hover:bg-white/10"
                }`}
              >
                <span className="pc-deva text-sm lg:text-base font-bold leading-none">
                  {item.glyph}
                </span>
                <span>{item.label}</span>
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
              aria-current={isServicesActive ? "page" : undefined}
              className={`relative flex items-center gap-1.5 px-3 lg:px-3.5 py-1.5 rounded-full text-xs lg:text-[13px] font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                isServicesActive
                  ? "bg-[var(--pc-paper)] text-[var(--pc-ink)] shadow-[0_3px_0_var(--pc-edge)] font-bold"
                  : "text-[#dcd6f7] hover:text-[#fffaf0] hover:bg-white/10"
              }`}
            >
              <span className="pc-deva text-sm lg:text-base font-bold leading-none">
                प
              </span>
              <span>Pooja</span>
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
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#f2a33a] text-[#2a1305] shadow-[0_3px_0_#c47a14] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Look Closer</span>
              </button>
            )}
          </nav>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Theme Toggle */}
            {onToggleTheme && (
              <button
                id="btn-toggle-theme"
                type="button"
                onClick={onToggleTheme}
                aria-label={`Atmosphere: ${isLight ? "Parchment Dawn" : "Golden Hour"}. Click to toggle sacred theme.`}
                title={`Switch Atmosphere (${isLight ? "Parchment Dawn" : "Golden Hour"})`}
                className="w-9 h-9 rounded-full bg-white/12 hover:bg-white/20 text-[#fffaf0] border border-white/15 flex items-center justify-center transition-all cursor-pointer active:scale-95"
              >
                <span className="text-sm leading-none" aria-hidden="true">
                  {isLight ? "☀️" : "🌅"}
                </span>
              </button>
            )}

            {/* Ambient Tanpura Drone */}
            <button
              id="btn-drone-soundscape"
              type="button"
              onClick={toggleSoundscape}
              aria-label={isDroneActive ? "Mute Ambient Soundscape" : "Play Meditative Ambient Soundscape"}
              title={isDroneActive ? "Mute Tanpura Drone" : "Play Tanpura Drone"}
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                isDroneActive
                  ? "bg-[#f2a33a] text-[#2a1305] border-[#f6c453] shadow-[0_3px_0_#c47a14]"
                  : "bg-white/12 hover:bg-white/20 text-[#fffaf0] border-white/15"
              }`}
            >
              {isDroneActive ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            {/* Preferences / Settings (Desktop) */}
            <button
              id="tab-preferences"
              type="button"
              onClick={() => setActiveTab("preferences")}
              title="Settings, Audio Studio & Preferences"
              aria-label="Settings"
              className={`hidden md:flex w-9 h-9 rounded-full border items-center justify-center transition-all cursor-pointer active:scale-95 ${
                isPreferencesActive
                  ? "bg-[var(--pc-paper)] text-[var(--pc-ink)] border-transparent shadow-[0_3px_0_var(--pc-edge)]"
                  : "bg-white/12 hover:bg-white/20 text-[#fffaf0] border-white/15"
              }`}
            >
              <Sliders className="w-4 h-4" />
            </button>

            {/* Auth Sign In / User Account */}
            {onOpenAuth && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="h-9 px-3 rounded-full bg-[#f2a33a] hover:brightness-105 text-[#2a1305] shadow-[0_3px_0_#c47a14] active:translate-y-[2px] flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0"
                title={
                  currentUser
                    ? `Signed in as ${currentUser.displayName || currentUser.email || "Seeker"}`
                    : "Sign In or Sync Journey"
                }
              >
                {currentUser ? (
                  <>
                    <span className="w-5 h-5 rounded-full bg-[#27306b] text-[#fffaf0] font-bold text-[10px] flex items-center justify-center">
                      {(currentUser.displayName || currentUser.email || "S").charAt(0).toUpperCase()}
                    </span>
                    <span className="hidden sm:inline truncate max-w-[82px]">
                      {(currentUser.displayName || currentUser.email || "Seeker").split(" ")[0]}
                    </span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Sign In</span>
                  </>
                )}
              </button>
            )}

            {/* Sādhaka Profile */}
            {onOpenProfile && (
              <button
                id="btn-open-sadhaka-profile"
                type="button"
                onClick={onOpenProfile}
                className="w-9 h-9 rounded-full bg-[var(--pc-paper)] text-[var(--pc-ink)] shadow-[0_3px_0_var(--pc-edge)] flex items-center justify-center text-sm font-bold cursor-pointer hover:scale-105 active:scale-95 transition-all"
                title="Sādhaka Profile & Sacred Streaks"
                aria-label="Open Sādhaka Profile"
              >
                <span className="pc-deva">ॐ</span>
              </button>
            )}

            {/* Optional Phase 2 Feature Flags */}
            {onOpenDonation && isGurudakshinaEnabled && (
              <button
                type="button"
                onClick={onOpenDonation}
                className="w-9 h-9 rounded-full bg-[#d9472b] text-white shadow-[0_3px_0_#a8341d] flex items-center justify-center cursor-pointer"
                title="Sacred Gurudakshina & Seva"
                aria-label="Seva"
              >
                <Heart className="w-4 h-4 fill-current" />
              </button>
            )}

            {onOpenPricing && isSadhakaEnabled && (
              <button
                type="button"
                onClick={onOpenPricing}
                className="hidden lg:flex h-9 px-3 rounded-full bg-[#f6c453] text-[#2a1305] shadow-[0_3px_0_#c47a14] text-xs font-bold items-center gap-1 cursor-pointer whitespace-nowrap"
                title="Sādhaka Membership"
                aria-label="Sādhaka Membership"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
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
                className="hidden sm:flex w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-[#fffaf0] border border-white/15 items-center justify-center cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    isManualSyncing || syncStatus.state === "syncing" ? "animate-spin text-[#f6c453]" : ""
                  }`}
                />
              </button>
            )}

            {/* Admin Console (Desktop Only) */}
            {onOpenAdminConsole && (
              <button
                id="btn-open-admin-console"
                type="button"
                onClick={onOpenAdminConsole}
                className="hidden xl:flex w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-[#f6c453] border border-white/15 items-center justify-center transition-colors cursor-pointer"
                title="Open SutraSparsh Admin Console (Desktop Only)"
                aria-label="Admin Console"
              >
                <ShieldCheck className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
