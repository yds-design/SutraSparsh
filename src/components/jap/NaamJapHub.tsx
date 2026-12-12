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
    <div className="max-w-5xl mx-auto space-y-5 animate-fadeIn">
      {/* Top Paper-Cut Jap Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="pc-eyebrow">Free · Ad-Free · Works Offline</div>
          <h1 className="pc-display text-3xl sm:text-4xl leading-tight">
            Naam Jap
          </h1>
          <p className="text-xs sm:text-sm opacity-75">
            {snapshot.activeSession.roundTarget} beads · one tap, one sacred name
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="pc-btn pc-btn-secondary !py-2 !px-4 !min-h-[40px] text-xs"
            title="Share completion card"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">Share</span>
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="pc-btn pc-btn-secondary !py-2 !px-4 !min-h-[40px] text-xs"
            title="Reminders & Privacy Settings"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Reminders</span>
          </button>
        </div>
      </div>

      {/* Gentle In-App Reminder Banner */}
      {showInAppReminder && (
        <div className="pc-card px-4 py-3 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-[#d9472b] shrink-0" />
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
            className="p-1.5 rounded-full hover:bg-[var(--pc-p2)] cursor-pointer border-0 bg-transparent"
            aria-label="Dismiss reminder banner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Paper-Cut Sub-Navigation Chips */}
      <div className="flex flex-wrap gap-2">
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
              className={`pc-chip inline-flex items-center gap-1.5 ${active ? "pc-chip-on" : ""}`}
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
          naams={snapshot.reviewedNaams}
          session={snapshot.activeSession}
          preferences={snapshot.preferences}
          streak={snapshot.streak}
          activeSankalp={activeSankalp}
          theme={theme}
          onTap={handleTap}
          onUndo={() => naamJapService.undoLastTap()}
          onManualAdjust={(val) => naamJapService.adjustCountManually(val)}
          onSetRoundTarget={(target) => naamJapService.setRoundTarget(target)}
          onStartNextRound={() => naamJapService.startNextRound()}
          onUpdatePrefs={(patch) => naamJapService.updatePreferences(patch)}
          onSelectNaam={(id) => naamJapService.selectNaam(id)}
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
