import React from "react";
import { Home, Compass, Flame, Landmark, Bookmark } from "lucide-react";
import type { NavTab } from "./Header";
import type { AppTheme } from "../types";
import { FestiveToranBackdrop } from "./FestiveToranBackdrop";
import { useSacredMood } from "../services/mood.service";

interface MobileBottomNavProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  savedCount: number;
  theme?: AppTheme;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  setActiveTab,
  savedCount,
  theme = "light",
}) => {
  const { mood: activeMood } = useSacredMood();
  const isDarkMood = theme !== "light" || activeMood.baseTheme === "golden-hour";

  const isTodayActive =
    activeTab === "today" || activeTab === "daily-app" || activeTab === "daily";
  const isExploreActive =
    activeTab === "explore" || activeTab === "explorer" || activeTab === "search";
  const isJapActive = activeTab === "jap";
  const isServicesActive = activeTab === "services";
  const isSavedActive =
    activeTab === "my-journey" ||
    activeTab === "journal" ||
    activeTab === "membership" ||
    activeTab === "community" ||
    activeTab === "preferences";

  const navItems: {
    id: NavTab;
    label: string;
    icon: React.ReactNode;
    isActive: boolean;
    badge?: number | null;
  }[] = [
    {
      id: "today",
      label: "Today",
      icon: <Home className="w-[18px] h-[18px]" aria-hidden="true" />,
      isActive: isTodayActive,
    },
    {
      id: "explore",
      label: "Explore",
      icon: <Compass className="w-[18px] h-[18px]" aria-hidden="true" />,
      isActive: isExploreActive,
    },
    {
      id: "jap",
      label: "Jap",
      icon: <Flame className="w-[18px] h-[18px]" aria-hidden="true" />,
      isActive: isJapActive,
    },
    {
      id: "services",
      label: "Pooja",
      icon: <Landmark className="w-[18px] h-[18px]" aria-hidden="true" />,
      isActive: isServicesActive,
    },
    {
      id: "my-journey",
      label: "Saved",
      icon: <Bookmark className="w-[18px] h-[18px]" aria-hidden="true" />,
      isActive: isSavedActive,
      badge: savedCount > 0 ? savedCount : null,
    },
  ];

  return (
    <nav
      id="mobile-bottom-navigation"
      aria-label="Mobile Bottom Navigation"
      className="md:hidden pc-toran-bottom-nav"
    >
      {/* Layer 1: Matching Festive Paper-Cut Toran Backdrop (Mirrors Header) */}
      <FestiveToranBackdrop
        variant="footer"
        isDarkMood={isDarkMood}
        className="!h-full !opacity-65"
      />

      {/* Layer 2: Frosted Paper-Cut Overlay matching Top Navbar Glass & Pill Dock */}
      <div className="pc-toran-bottom-nav-overlay pb-[env(safe-area-inset-bottom,0.35rem)]">
        <div className="max-w-lg mx-auto px-2.5 py-1.5">
          <div className="grid grid-cols-5 items-center gap-1 p-1 rounded-full pc-toran-nav-pills">
            {navItems.map((item) => (
              <button
                key={item.id}
                id={`mobile-nav-${item.id}`}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-label={item.label}
                aria-current={item.isActive ? "page" : undefined}
                className={`relative flex flex-col items-center justify-center min-h-[46px] px-1 py-1 rounded-full transition-all duration-180 cursor-pointer touch-manipulation border-0 ${
                  item.isActive
                    ? isDarkMood
                      ? "bg-[var(--pc-saf)] text-[#2a1305] shadow-[0_2px_0_var(--pc-saf-edge)] font-extrabold"
                      : "bg-[var(--pc-ink)] text-[#fffaf0] shadow-[0_2px_0_rgba(22,27,69,0.35)] font-bold"
                    : "bg-transparent text-[var(--pc-ink)] hover:bg-[var(--pc-saf)]/18 hover:text-[var(--pc-sin)] font-semibold"
                }`}
              >
                {item.icon}
                <span className="text-[11px] tracking-tight mt-0.5 leading-none whitespace-nowrap">
                  {item.label}
                </span>
                {item.badge !== null && item.badge !== undefined && (
                  <span className="absolute -top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#f2a33a] text-[#2a1305] text-[9.5px] font-extrabold flex items-center justify-center leading-none shadow-xs">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
};
