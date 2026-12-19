import React, { useEffect, useState } from "react";
import { AlarmClock, BellOff, BookOpen, Volume2, VolumeX, Sunrise, Clock } from "lucide-react";
import { ModalPortal } from "./ModalPortal";
import { PaperCutLandscape } from "./PaperCutLandscape";
import {
  brahmaMuhurtaAlarmService,
  formatTime12h,
  type ActiveAlarmEvent,
  type SnoozeDuration,
} from "../services/brahma-muhurta-alarm.service";

export interface BrahmaMuhurtaAlarmBannerProps {
  /** Optional Sanskrit preview text for today's shloka */
  sanskritPreview?: string;
  /** Optional reference like "Bhagavad Gita 2.47" */
  reference?: string;
  /** Triggered when user taps "Open Shloka" */
  onOpenShloka?: () => void;
  /** Triggered when user taps "Listen" */
  onListen?: () => void;
}

export const BrahmaMuhurtaAlarmBanner: React.FC<BrahmaMuhurtaAlarmBannerProps> = ({
  sanskritPreview = "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन ।",
  reference = "Bhagavad Gītā 2.47",
  onOpenShloka,
  onListen,
}) => {
  const [activeAlarm, setActiveAlarm] = useState<ActiveAlarmEvent | null>(null);
  const [chimeMuted, setChimeMuted] = useState(false);

  useEffect(() => {
    return brahmaMuhurtaAlarmService.subscribe((snap) => {
      setActiveAlarm(snap.activeAlarm);
      if (!snap.activeAlarm) {
        setChimeMuted(false);
      }
    });
  }, []);

  useEffect(() => {
    if (!activeAlarm) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        brahmaMuhurtaAlarmService.dismissActiveAlarm();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [activeAlarm]);

  if (!activeAlarm) return null;

  const isTest = activeAlarm.reason === "test";
  const snoozeMins: SnoozeDuration = activeAlarm.snoozeMinutes;

  const handleOpen = () => {
    if (onOpenShloka) {
      brahmaMuhurtaAlarmService.dismissActiveAlarm();
      onOpenShloka();
    } else {
      brahmaMuhurtaAlarmService.requestOpenTodayShloka();
    }
  };

  const handleListen = () => {
    brahmaMuhurtaAlarmService.dismissActiveAlarm();
    if (onListen) {
      onListen();
    } else if (onOpenShloka) {
      onOpenShloka();
    }
  };

  const handleToggleChime = () => {
    if (chimeMuted) {
      brahmaMuhurtaAlarmService.previewDawnChime();
      setChimeMuted(false);
    } else {
      brahmaMuhurtaAlarmService.stopDawnChime();
      setChimeMuted(true);
    }
  };

  return (
    <ModalPortal>
      <div
        id="brahma-muhurta-alarm-overlay"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="bm-alarm-title"
        aria-describedby="bm-alarm-desc"
        className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-[#1e1a36]/55 backdrop-blur-sm animate-fadeIn"
      >
        <div
          id="brahma-muhurta-alarm-card"
          className="pc-card pc-stack pc-unfold-arch relative w-full max-w-md overflow-hidden p-0 border-2 border-[var(--pc-edge)]"
          style={{
            backgroundColor: "var(--pc-card)",
            color: "var(--pc-ink)",
          }}
        >
          {/* Paper-Cut Dawn Horizon Strip */}
          <div className="relative h-32 w-full overflow-hidden border-b-2 border-[var(--pc-edge)]">
            <PaperCutLandscape
              palette="dawn"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1e1a36]/65 via-[#1e1a36]/15 to-transparent" />
            <div className="absolute top-3 left-3 flex items-center gap-2">
              <span
                className="pc-tag"
                style={{
                  backgroundColor: "var(--pc-saf)",
                  color: "#fff",
                  borderColor: "var(--pc-saf-edge)",
                }}
              >
                <Sunrise className="w-3 h-3" />
                {isTest ? "Test Alarm" : activeAlarm.reason === "snooze" ? "Snoozed Reminder" : "Brahma Muhūrta"}
              </span>
            </div>
            <button
              type="button"
              onClick={handleToggleChime}
              aria-label={chimeMuted ? "Replay dawn chime" : "Silence dawn chime"}
              className="absolute top-3 right-3 pc-chip px-2.5 py-1.5 text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: "var(--pc-card)",
                color: "var(--pc-ink)",
                borderColor: "var(--pc-edge)",
              }}
            >
              {chimeMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[var(--pc-saf)]" />}
            </button>
            <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
              <div>
                <h2
                  id="bm-alarm-title"
                  className="pc-display text-2xl font-bold leading-tight drop-shadow"
                >
                  Awaken in Stillness
                </h2>
                <p id="bm-alarm-desc" className="text-xs text-white/90 font-medium mt-0.5">
                  Daily sacred shloka practice · {formatTime12h(activeAlarm.scheduledTime)}
                </p>
              </div>
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center border-2 border-white/60 shadow-md flex-shrink-0"
                style={{ backgroundColor: "var(--pc-saf)" }}
              >
                <AlarmClock className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          {/* Today's Shloka Preview Slip */}
          <div className="p-5 space-y-4">
            <div
              className="rounded-2xl border-2 border-dashed p-4 text-center space-y-1.5"
              style={{
                backgroundColor: "var(--pc-p2)",
                borderColor: "var(--pc-edge)",
              }}
            >
              <div
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: "var(--pc-saf)" }}
              >
                Today’s Sacred Reflection
              </div>
              <p
                className="pc-deva text-lg sm:text-xl font-bold leading-relaxed"
                style={{ color: "var(--pc-ink)" }}
              >
                {sanskritPreview}
              </p>
              <p
                className="text-xs font-semibold"
                style={{ color: "var(--pc-ink-soft)" }}
              >
                {reference}
              </p>
            </div>

            {/* Tactile Paper-Cut Actions */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                id="bm-alarm-open-btn"
                type="button"
                onClick={handleOpen}
                className="pc-btn flex items-center justify-center gap-2 py-3 text-sm font-bold cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Open Shloka</span>
              </button>
              <button
                id="bm-alarm-listen-btn"
                type="button"
                onClick={handleListen}
                className="pc-btn-secondary flex items-center justify-center gap-2 py-3 text-sm font-bold cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>Listen</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                id="bm-alarm-snooze-btn"
                type="button"
                onClick={() => brahmaMuhurtaAlarmService.snoozeActiveAlarm(snoozeMins)}
                className="pc-chip flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Snooze {snoozeMins}m</span>
              </button>
              <button
                id="bm-alarm-dismiss-btn"
                type="button"
                onClick={() => brahmaMuhurtaAlarmService.dismissActiveAlarm()}
                className="pc-chip flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold cursor-pointer"
                style={{
                  color: "var(--pc-sin)",
                  borderColor: "var(--pc-edge)",
                }}
              >
                <BellOff className="w-3.5 h-3.5" />
                <span>Dismiss</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
