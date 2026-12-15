import React from "react";
import { Home, Compass, Flame, Landmark, Bookmark } from "lucide-react";
import type { NavTab } from "./Header";
import type { AppTheme } from "../types";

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
}) => {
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
      icon: <Home className="w-5 h-5" aria-hidden="true" />,
      isActive: isTodayActive,
    },
    {
      id: "explore",
      label: "Explore",
      icon: <Compass className="w-5 h-5" aria-hidden="true" />,
      isActive: isExploreActive,
    },
    {
      id: "jap",
      label: "Jap",
      icon: <Flame className="w-5 h-5" aria-hidden="true" />,
      isActive: isJapActive,
    },
    {
      id: "services",
      label: "Pooja",
      icon: <Landmark className="w-5 h-5" aria-hidden="true" />,
      isActive: isServicesActive,
    },
    {
      id: "my-journey",
      label: "Saved",
      icon: <Bookmark className="w-5 h-5" aria-hidden="true" />,
      isActive: isSavedActive,
      badge: savedCount > 0 ? savedCount : null,
    },
  ];

  return (
    <nav
      id="mobile-bottom-navigation"
      aria-label="Mobile Bottom Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 pc-nav-indigo pc-nav-scallop-top pb-[env(safe-area-inset-bottom,0.4rem)] shadow-[0_-8px_24px_rgba(22,27,69,0.35)]"
    >
      <div className="grid grid-cols-5 items-end h-[68px] max-w-lg mx-auto px-2 pb-1.5 gap-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            id={`mobile-nav-${item.id}`}
            type="button"
            onClick={() => setActiveTab(item.id)}
            aria-label={item.label}
            aria-current={item.isActive ? "page" : undefined}
            className={`relative flex flex-col items-center justify-center min-h-[50px] px-1.5 pt-1.5 pb-1 transition-all duration-200 cursor-pointer touch-manipulation border-0 ${
              item.isActive
                ? "bg-[var(--pc-paper)] text-[var(--pc-ink)] -translate-y-2.5 rounded-t-[20px] rounded-b-[12px] shadow-[0_4px_0_var(--pc-edge),0_10px_14px_-8px_rgba(0,0,0,0.45)] font-bold"
                : "bg-transparent text-[#ded8f7] hover:text-white rounded-xl"
            }`}
          >
            {item.icon}
            <span className="text-[11.5px] font-bold tracking-tight mt-0.5 leading-none whitespace-nowrap">
              {item.label}
            </span>
            {item.badge !== null && item.badge !== undefined && (
              <span className="absolute -top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#f2a33a] text-[#2a1305] text-[10px] font-extrabold flex items-center justify-center leading-none shadow-xs">
                {item.badge > 99 ? "99+" : item.badge}
              </span>
            )}
          </button>
        ))}
      </div>
    </nav>
  );
};
