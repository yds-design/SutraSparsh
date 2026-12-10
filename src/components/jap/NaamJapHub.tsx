import React, { useEffect, useState } from "react";
import {
  Flame,
  BookOpen,
  Target,
  BarChart3,
  Settings,
  Share2,
  Bell,
  X,
  ShieldCheck,
} from "lucide-react";
import type { AppTheme } from "../../types";
import type { NaamEntry, PanditFunnelPrompt, SankalpEntry } from "../../types/naamJap";
import { naamJapService, type NaamJapSnapshot } from "../../services/naam-jap.service";
import { MalaRingCounter } from "./MalaRingCounter";
import { NaamLibraryView } from "./NaamLibraryView";
import { SankalpManager } from "./SankalpManager";
import { JapStreakHistoryView } from "./JapStreakHistoryView";
import { JapShareCardModal } from "./JapShareCardModal";
import { PanditFunnelSheet } from "./PanditFunnelSheet";
import { JapSettingsPrivacyModal } from "./JapSettingsPrivacyModal";

export interface NaamJapHubProps {
  theme?: AppTheme;
  onExplorePanditServices: (filter: {
    searchQuery?: string;
    ritualCategory?: string;
  }) => void;
}

type JapSubTab = "counter" | "library" | "sankalp" | "history";

export const NaamJapHub: React.FC<NaamJapHubProps> = ({
  theme = "light",
  onExplorePanditServices,
}) => {
  const [snapshot, setSnapshot] = useState<NaamJapSnapshot>(() => naamJapService.getSnapshot());
  const [subTab, setSubTab] = useState<JapSubTab>("counter");
  const [shareOpen, setShareOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeFunnelPrompt, setActiveFunnelPrompt] = useState<PanditFunnelPrompt | null>(null);
  const [showInAppReminder, setShowInAppReminder] = useState<boolean>(() =>
    naamJapService.shouldShowInAppReminderBanner()
  );

  useEffect(() => {
    naamJapService.recordHubOpened();
    const unsub = naamJapService.subscribe((next) => {
      setSnapshot(next);
      setShowInAppReminder(naamJapService.shouldShowInAppReminderBanner());
    });
    return unsub;
  }, []);

  const isLight = theme === "light";
  const isPrismPulse = theme === "prism-pulse";
  const isLightCanvas = isLight || isPrismPulse;

  const activeNaam: NaamEntry =
    snapshot.reviewedNaams.find((n) => n.id === snapshot.activeSession.naamId) ||
    snapshot.reviewedNaams[0];

  const activeSankalp: SankalpEntry | null =
    snapshot.sankalps.find((s) => s.status === "active") || null;

  const handleTap = () => {
    const result = naamJapService.incrementTap();
    if (result.suggestedFunnelPrompt) {
      setActiveFunnelPrompt(result.suggestedFunnelPrompt);
    }
  };

  const handleLearnRelatedPooja = (naam: NaamEntry) => {
    const prompt = naamJapService.evaluateFunnelPrompt("naam_detail_pooja", {
      naamId: naam.id,
    });
    if (prompt) setActiveFunnelPrompt(prompt);
  };

  const handleDedicateSankalp = (sankalp: SankalpEntry) => {
    const prompt = naamJapService.evaluateFunnelPrompt("sankalp_purpose", {
      sankalp,
    });
    if (prompt) {
      setActiveFunnelPrompt(prompt);
    } else {
      // If session cap already triggered, allow direct user click to browse matching Panditjis cleanly
      onExplorePanditServices({ searchQuery: sankalp.purpose });
    }
  };

  const handleMilestoneDedicate = (milestoneDay: number) => {
    const prompt = naamJapService.evaluateFunnelPrompt("streak_milestone", {
      milestoneDay,
    });
    if (prompt) {
      setActiveFunnelPrompt(prompt);
    } else {
      onExplorePanditServices({ ritualCategory: "Homa" });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Top Sanctuary Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-500">
            <ShieldCheck className="w-4 h-4" />
            <span>Free · Ad-Free · Works Offline Without Login</span>
          </div>
          <h1
            className={`font-serif-sacred text-2xl sm:text-3xl font-bold ${
              isLight ? "text-[#1b1740]" : isLightCanvas ? "text-stone-900" : "text-amber-100"
            }`}
          >
            108 Naam Jap · नाम जप साधना
          </h1>
          <p className="text-xs sm:text-sm opacity-75 max-w-xl">
            Count your daily {snapshot.activeSession.roundTarget}-bead mala in calm focus. Every tap
            saves instantly so you never lose your place.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            className={`px-3.5 py-2 rounded-2xl border text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums ${
              isLightCanvas
                ? "bg-white border-stone-200 text-stone-800"
                : "bg-stone-900/70 border-stone-800 text-amber-200"
            }`}
          >
            <Flame className="w-4 h-4 text-amber-500" />
            <span>{snapshot.streak.currentStreak}d Streak</span>
          </div>
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className={`min-h-[44px] px-3.5 rounded-2xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              isLightCanvas
                ? "bg-white border-stone-200 text-stone-700 hover:border-amber-400"
                : "bg-stone-900/70 border-stone-800 text-stone-200 hover:border-amber-500/40"
            }`}
            title="Share completion card"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">Share</span>
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className={`min-h-[44px] px-3.5 rounded-2xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              isLightCanvas
                ? "bg-white border-stone-200 text-stone-700 hover:border-amber-400"
                : "bg-stone-900/70 border-stone-800 text-stone-200 hover:border-amber-500/40"
            }`}
            title="Reminders & Privacy Settings"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Reminders & Data</span>
          </button>
        </div>
      </div>

      {/* Gentle In-App Reminder Banner (AC-6 non-nagging fallback) */}
      {showInAppReminder && (
        <div
          className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 text-xs ${
            isLightCanvas
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-amber-500/10 border-amber-500/30 text-amber-200"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              Gentle Sadhana Reminder ({snapshot.reminder.timeHHMM}): Whenever you are ready, a few
              peaceful minutes of {activeNaam.title} await.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              naamJapService.dismissInAppReminderBanner();
              setShowInAppReminder(false);
            }}
            className="p-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer"
            aria-label="Dismiss reminder banner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Sub-Navigation Tabs */}
      <div
        className={`flex flex-wrap gap-1.5 p-1.5 rounded-2xl border ${
          isLightCanvas
            ? "bg-stone-100/90 border-stone-200"
            : "bg-stone-900/75 border-stone-800"
        }`}
      >
        {[
          {
            id: "counter" as const,
            label: `${snapshot.activeSession.roundTarget} Mala Counter`,
            icon: Flame,
          },
          {
            id: "library" as const,
            label: `Naam Library (${snapshot.reviewedNaams.length})`,
            icon: BookOpen,
          },
          { id: "sankalp" as const, label: "Sankalp", icon: Target },
          { id: "history" as const, label: "Streaks & History", icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`flex-1 min-w-[130px] min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                active
                  ? isLight
                    ? "bg-[#1b1740] text-white shadow-xs"
                    : "bg-amber-500 text-stone-950 shadow-xs"
                  : isLightCanvas
                  ? "text-stone-700 hover:bg-white/70"
                  : "text-stone-300 hover:bg-white/5"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Sub-View */}
      {subTab === "counter" && activeNaam && (
        <MalaRingCounter
          naam={activeNaam}
          session={snapshot.activeSession}
          preferences={snapshot.preferences}
          activeSankalp={activeSankalp}
          theme={theme}
          onTap={handleTap}
          onUndo={() => naamJapService.undoLastTap()}
          onManualAdjust={(val) => naamJapService.adjustCountManually(val)}
          onSetRoundTarget={(target) => naamJapService.setRoundTarget(target)}
          onStartNextRound={() => naamJapService.startNextRound()}
          onUpdatePrefs={(patch) => naamJapService.updatePreferences(patch)}
          onOpenShareCard={() => setShareOpen(true)}
          onOpenNaamPicker={() => setSubTab("library")}
        />
      )}

      {subTab === "library" && (
        <NaamLibraryView
          naams={snapshot.reviewedNaams}
          activeNaamId={snapshot.activeSession.naamId}
          defaultNaamId={snapshot.preferences.defaultNaamId}
          favouriteIds={snapshot.preferences.favouriteNaamIds}
          theme={theme}
          onSelectNaam={(id) => {
            naamJapService.selectNaam(id);
            setSubTab("counter");
          }}
          onToggleFavourite={(id) => naamJapService.toggleFavouriteNaam(id)}
          onSetDefault={(id) => naamJapService.setDefaultNaam(id)}
          onLearnRelatedPooja={handleLearnRelatedPooja}
        />
      )}

      {subTab === "sankalp" && (
        <SankalpManager
          sankalps={snapshot.sankalps}
          naams={snapshot.reviewedNaams}
          activeNaamId={snapshot.activeSession.naamId}
          theme={theme}
          onCreateSankalp={(input) => naamJapService.createSankalp(input)}
          onDeleteSankalp={(id) => naamJapService.deleteSankalp(id)}
          onDedicateSankalpWithPandit={handleDedicateSankalp}
        />
      )}

      {subTab === "history" && (
        <JapStreakHistoryView
          streak={snapshot.streak}
          theme={theme}
          onMilestoneDedicate={handleMilestoneDedicate}
        />
      )}

      {/* Modals & Sheets */}
      {activeNaam && (
        <JapShareCardModal
          isOpen={shareOpen}
          onClose={() => setShareOpen(false)}
          naam={activeNaam}
          streak={snapshot.streak}
          roundTarget={snapshot.activeSession.roundTarget}
          theme={theme}
        />
      )}

      {activeNaam && (
        <PanditFunnelSheet
          prompt={activeFunnelPrompt}
          activeNaam={activeNaam}
          activeSankalp={activeSankalp}
          adminCopy={snapshot.adminCopy}
          theme={theme}
          onDismiss={() => setActiveFunnelPrompt(null)}
          onExplorePanditServices={onExplorePanditServices}
        />
      )}

      <JapSettingsPrivacyModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        reminder={snapshot.reminder}
        privacy={snapshot.privacy}
        theme={theme}
      />
    </div>
  );
};
