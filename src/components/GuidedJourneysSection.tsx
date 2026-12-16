import React, { useEffect, useState } from "react";
import {
  Check,
  Compass,
  Play,
  Share2,
  Sparkles,
  Award,
  Volume2,
  ArrowRight,
} from "lucide-react";
import {
  GUIDED_JOURNEYS,
  PASSPORT_MILESTONES,
  guidedJourneysService,
  type GuidedJourneyDefinition,
  type GuidedJourneyProgress,
} from "../services/guided-journeys.service";
import { getOfficeMirrorForVerse, type DetailedVerse } from "../data/scriptureCorpus";
import { dailyWisdomService } from "../services/daily-wisdom.service";
import { recitationEngine } from "../utils/recitationEngine";
import { soundEngine } from "../utils/audio";
import { progressService } from "../services/progress.service";

export interface GuidedJourneysSectionProps {
  onOpenTodayWithVerse?: () => void;
  onNotify?: (msg: string) => void;
}

export const GuidedJourneysSection: React.FC<GuidedJourneysSectionProps> = ({
  onOpenTodayWithVerse,
  onNotify,
}) => {
  const [progressMap, setProgressMap] = useState<Record<string, GuidedJourneyProgress>>(() =>
    guidedJourneysService.getAllProgress()
  );
  const [selectedJourneyId, setSelectedJourneyId] = useState<string>("gita-clarity-21");
  const [sharingPassportId, setSharingPassportId] = useState<string | null>(null);

  useEffect(() => {
    return guidedJourneysService.subscribe(() => {
      setProgressMap(guidedJourneysService.getAllProgress());
    });
  }, []);

  const activeJourney: GuidedJourneyDefinition =
    GUIDED_JOURNEYS.find((j) => j.id === selectedJourneyId) || GUIDED_JOURNEYS[0];
  const activeProg = progressMap[activeJourney.id];
  const completedCount = activeProg?.completedDays?.length || 0;
  const currentDay = guidedJourneysService.getCurrentDayNumber(activeJourney);
  const todayVerse: DetailedVerse = guidedJourneysService.getVerseForDay(
    activeJourney,
    currentDay
  );
  const mirror = getOfficeMirrorForVerse(todayVerse);
  const todayIso = new Date().toISOString().slice(0, 10);
  const completedToday = activeProg?.lastCompletedDate === todayIso;

  const handleStartOrSelect = (journeyId: string) => {
    setSelectedJourneyId(journeyId);
    if (!progressMap[journeyId]) {
      guidedJourneysService.enroll(journeyId);
      onNotify?.("Journey started. Complete 1 shloka & 5-min pause today.");
    }
  };

  const handleStampDayComplete = () => {
    guidedJourneysService.markDayComplete(activeJourney.id, currentDay);
    progressService.recordPauseCompletion(
      {
        id: todayVerse.id,
        title: todayVerse.title,
        source: todayVerse.source,
        sanskrit: todayVerse.sanskrit,
        meaning: todayVerse.meaning,
      },
      300
    );
    soundEngine.playMeditationCompleteChime();
    onNotify?.(
      `Day ${currentDay} stamped on your ${activeJourney.title} Passport.`
    );
  };

  const handleOpenDayOnHome = () => {
    dailyWisdomService.setActiveWisdom(todayVerse, 0);
    onOpenTodayWithVerse?.();
  };

  const handleSharePassport = async () => {
    setSharingPassportId(activeJourney.id);
    try {
      await guidedJourneysService.sharePassportToWhatsApp(
        activeJourney,
        Math.max(1, completedCount)
      );
      onNotify?.("Yatra Passport ready to share with friends or family.");
    } finally {
      setSharingPassportId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="pc-display text-xl sm:text-2xl font-bold text-[var(--pc-ink)]">
            Guided Micro-Journeys &amp; Yatra Passport
          </h2>
          <p className="text-xs sm:text-sm text-[var(--pc-ink-soft)] mt-0.5">
            One shloka + 5 quiet minutes a day. Collect stamped milestones and invite accountability on WhatsApp.
          </p>
        </div>
        <div className="pc-chip px-3.5 py-2 text-xs font-bold border border-[var(--pc-edge)] inline-flex items-center gap-1.5">
          <Award className="w-4 h-4 text-[var(--pc-saffron-deep)]" />
          <span>{guidedJourneysService.getTotalStampedDays()} total days stamped</span>
        </div>
      </div>

      {/* 3 Track Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {GUIDED_JOURNEYS.map((j) => {
          const prog = progressMap[j.id];
          const doneDays = prog?.completedDays?.length || 0;
          const pct = Math.min(100, Math.round((doneDays / j.durationDays) * 100));
          const isSelected = activeJourney.id === j.id;

          return (
            <button
              key={j.id}
              type="button"
              onClick={() => handleStartOrSelect(j.id)}
              className={`pc-card text-left p-5 transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                isSelected
                  ? "border-2 border-[var(--pc-saf)] ring-2 ring-[var(--pc-saf)]/30"
                  : "border border-[var(--pc-edge)] hover:border-[var(--pc-saf)]"
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <span
                    className="w-11 h-11 rounded-2xl flex items-center justify-center pc-deva font-extrabold text-xl text-white shrink-0"
                    style={{
                      background: j.accentColor,
                      boxShadow: `0 3px 0 ${j.accentEdge}`,
                    }}
                  >
                    {j.devaEmblem}
                  </span>
                  <span className="pc-tag text-[11px]">
                    {j.durationDays} Days · {j.dailyMinutes}m/day
                  </span>
                </div>

                <div>
                  <h3 className="pc-display text-lg font-bold text-[var(--pc-ink)]">
                    {j.title}
                  </h3>
                  <p className="pc-deva text-xs font-bold text-[var(--pc-teal)]">
                    {j.titleHindi}
                  </p>
                </div>

                <p className="text-xs text-[var(--pc-ink-soft)] leading-relaxed">
                  {j.subtitle}
                </p>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-dashed border-[var(--pc-edge)]">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[var(--pc-ink)]">
                    {prog ? `Day ${doneDays} of ${j.durationDays}` : "Ready to begin"}
                  </span>
                  <span className="text-[var(--pc-saffron-deep)]">{pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--pc-paper)] border border-[var(--pc-edge)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, background: j.accentColor }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Journey Workspace + Stamped Yatra Passport */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Today's Guided Step */}
        <div className="lg:col-span-7 pc-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-[var(--pc-edge)]">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-[var(--pc-teal)]" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--pc-teal)]">
                {activeJourney.title} · Day {currentDay} of {activeJourney.durationDays}
              </span>
            </div>
            <span className="pc-tag">{todayVerse.title}</span>
          </div>

          <div className="rounded-2xl bg-[var(--pc-paper)] border border-dashed border-[var(--pc-edge)] p-4 sm:p-5 text-center space-y-2.5">
            <p className="pc-deva font-bold text-xl sm:text-2xl leading-relaxed whitespace-pre-line text-[var(--pc-ink)]">
              {todayVerse.sanskrit}
            </p>
            <p className="text-xs sm:text-sm text-[var(--pc-ink-soft)] leading-relaxed">
              {todayVerse.meaning}
            </p>
            <div className="pt-2 border-t border-dashed border-[var(--pc-edge)] text-xs font-semibold text-[var(--pc-teal)]">
              For Today: {mirror.en}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => recitationEngine.toggle(todayVerse.id, todayVerse.sanskrit, 0.75)}
                className="pc-chip min-h-[44px] px-4 text-xs font-bold border border-[var(--pc-edge)] inline-flex items-center gap-1.5"
              >
                <Volume2 className="w-4 h-4 text-[var(--pc-teal)]" />
                <span>Listen (0.75×)</span>
              </button>

              <button
                type="button"
                onClick={handleOpenDayOnHome}
                className="pc-chip min-h-[44px] px-4 text-xs font-bold border border-[var(--pc-edge)] inline-flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 text-[#d9472b]" />
                <span>Open in Sanctuary</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              id="btn-stamp-journey-day"
              onClick={handleStampDayComplete}
              className={`pc-btn min-h-[46px] px-5 text-xs sm:text-sm ${
                completedToday ? "!bg-[var(--pc-leaf)] !shadow-[0_3px_0_var(--pc-leaf-edge)]" : ""
              }`}
            >
              {completedToday ? <Check className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              <span>
                {completedToday
                  ? `Day ${currentDay} Stamped`
                  : `Stamp Day ${currentDay} Complete`}
              </span>
            </button>
          </div>
        </div>

        {/* Right: Stamped Paper-Cut Yatra Passport */}
        <div className="lg:col-span-5 pc-card p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--pc-saffron-deep)]">
                  Yatra Passport · यात्रा पत्र
                </div>
                <h3 className="pc-display text-xl font-bold text-[var(--pc-ink)]">
                  {completedCount} / {activeJourney.durationDays} Days
                </h3>
              </div>
              <span
                className="w-11 h-11 rounded-full flex items-center justify-center font-extrabold text-sm border-2 border-[var(--pc-edge)] bg-[var(--pc-paper)] text-[var(--pc-ink)]"
              >
                {completedCount}d
              </span>
            </div>

            {/* Stamp Grid */}
            <div className="grid grid-cols-5 gap-2 pt-2">
              {PASSPORT_MILESTONES.filter((m) => m.days <= activeJourney.durationDays).map(
                (ms) => {
                  const unlocked = completedCount >= ms.days;
                  return (
                    <div
                      key={ms.days}
                      className={`rounded-2xl p-2 text-center border-2 transition-all ${
                        unlocked
                          ? "bg-[#3d9150]/12 border-[#3d9150] text-[var(--pc-ink)]"
                          : "bg-[var(--pc-paper)] border-dashed border-[var(--pc-edge)] text-[var(--pc-ink-soft)] opacity-75"
                      }`}
                    >
                      <div
                        className={`w-9 h-9 mx-auto rounded-full flex items-center justify-center text-xs font-extrabold border-2 ${
                          unlocked
                            ? "bg-[#3d9150] text-white border-[#162238]"
                            : "bg-transparent border-[var(--pc-edge)]"
                        }`}
                      >
                        D{ms.days}
                      </div>
                      <div className="pc-deva text-[11px] font-bold mt-1 leading-tight">
                        {ms.sanskrit}
                      </div>
                      <div className="text-[10px] font-semibold opacity-75">{ms.badge}</div>
                    </div>
                  );
                }
              )}
            </div>

            {/* Compact Day Pip Matrix */}
            <div className="pt-2">
              <div className="text-[11px] font-bold text-[var(--pc-ink-soft)] mb-1.5">
                Daily Seals ({activeJourney.durationDays}-Day Track)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Array.from({ length: activeJourney.durationDays }, (_, idx) => {
                  const dayNum = idx + 1;
                  const isDone = activeProg?.completedDays?.includes(dayNum);
                  const isNext = dayNum === currentDay && !isDone;
                  return (
                    <span
                      key={dayNum}
                      title={`Day ${dayNum}`}
                      className={`w-6 h-6 rounded-full text-[10px] font-bold inline-flex items-center justify-center border ${
                        isDone
                          ? "bg-[#3d9150] text-white border-[#162238]"
                          : isNext
                          ? "bg-[var(--pc-saf)] text-[#2a1305] border-[var(--pc-saf-edge)]"
                          : "bg-[var(--pc-paper)] text-[var(--pc-ink-soft)] border-[var(--pc-edge)]"
                      }`}
                    >
                      {dayNum}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="button"
            id="btn-share-yatra-passport"
            onClick={handleSharePassport}
            disabled={sharingPassportId === activeJourney.id}
            className="w-full min-h-[46px] py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm bg-[#3d9150] hover:bg-[#347f45] text-white shadow-[0_3px_0_#25693a] inline-flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-60"
          >
            <Share2 className="w-4 h-4" />
            <span>
              {sharingPassportId === activeJourney.id
                ? "Preparing Passport..."
                : "Share Yatra Passport on WhatsApp"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
