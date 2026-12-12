import React from "react";
import type { NavTab } from "./Header";
import type { AppTheme } from "../types";
import { communityService } from "../services/community.service";

interface MobileBottomNavProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  savedCount: number;
  theme?: AppTheme;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  setActiveTab,
}) => {
  const isTodayActive = activeTab === "today" || activeTab === "daily-app" || activeTab === "daily";
  const isExploreActive = activeTab === "explore" || activeTab === "explorer" || activeTab === "search";
  const isJapActive = activeTab === "jap";
  const isCommunityActive = activeTab === "community";
  const isServicesActive = activeTab === "services";
  const isMoreActive =
    activeTab === "my-journey" ||
    activeTab === "journal" ||
    activeTab === "membership" ||
    activeTab === "preferences";

  const unreadCommunity = communityService.getUnreadNotificationCount();

  const navItems: {
    id: NavTab;
    label: string;
    glyph: string;
    isActive: boolean;
    badge?: number | null;
  }[] = [
    {
      id: "today",
      label: "Home",
      glyph: "अ",
      isActive: isTodayActive,
    },
    {
      id: "explore",
      label: "Explore",
      glyph: "ग",
      isActive: isExploreActive,
    },
    {
      id: "jap",
      label: "Jap",
      glyph: "ॐ",
      isActive: isJapActive,
    },
    {
      id: "community",
      label: "Satsang",
      glyph: "स",
      isActive: isCommunityActive,
      badge: unreadCommunity > 0 ? unreadCommunity : null,
    },
    {
      id: "services",
      label: "Pooja",
      glyph: "प",
      isActive: isServicesActive,
    },
    {
      id: "my-journey",
      label: "Journey",
      glyph: "सा",
      isActive: isMoreActive,
    },
  ];

  return (
    <nav
      id="mobile-bottom-navigation"
      aria-label="Mobile Bottom Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 pc-nav-indigo pc-nav-scallop-top pb-[env(safe-area-inset-bottom,0.35rem)] shadow-[0_-8px_24px_rgba(22,27,69,0.35)]"
    >
      <div className="flex items-end justify-around h-[64px] max-w-lg mx-auto px-1.5 pb-1.5">
        {navItems.map((item) => (
          <button
            key={item.id}
            id={`mobile-nav-${item.id}`}
            type="button"
            onClick={() => setActiveTab(item.id)}
            aria-label={`${item.label} (${item.glyph})`}
            aria-current={item.isActive ? "page" : undefined}
            className={`relative flex flex-col items-center justify-center min-w-[48px] min-h-[46px] px-2 pt-1.5 pb-1 transition-all duration-200 cursor-pointer touch-manipulation border-0 ${
              item.isActive
                ? "bg-[var(--pc-paper)] text-[var(--pc-ink)] -translate-y-3 rounded-t-[24px] rounded-b-[12px] shadow-[0_4px_0_var(--pc-edge),0_12px_14px_-8px_rgba(0,0,0,0.45)]"
                : "bg-transparent text-[#cfc8ee] hover:text-white rounded-xl"
            }`}
          >
            <span className="pc-deva text-[18px] font-bold leading-none">{item.glyph}</span>
            <span className="text-[10px] font-semibold tracking-tight mt-0.5 whitespace-nowrap">
              {item.label}
            </span>
            {item.badge !== null && item.badge !== undefined && (
              <span className="absolute -top-1 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#f2a33a] text-[#2a1305] text-[9.5px] font-extrabold flex items-center justify-center leading-none shadow-xs">
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </div>
    </nav>
  );
};
