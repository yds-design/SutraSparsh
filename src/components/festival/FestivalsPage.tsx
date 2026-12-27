import React, { useEffect, useState } from "react";
import { Calendar, ArrowLeft, Eye, CheckCircle2, Clock, Sparkles } from "lucide-react";
import type { FestivalCalendarFile } from "../../types/festival";
import { fetchFestivalCalendarForYear, fetchFestivalConfig } from "../../services/festival.service";
import { getDualCalendarTithiLabel, resolveFestivalStatus } from "../../utils/festivalEngine";
import type { FestivalConfigFile } from "../../types/festival";
import { DEFAULT_FESTIVAL_CONFIG } from "../../data/festivalDefaults";
import { FestivalEmblemSvg } from "./FestivalOverlay";

interface FestivalsPageProps {
  onBackHome: () => void;
  onExploreScriptures: () => void;
}

export const FestivalsPage: React.FC<FestivalsPageProps> = ({
  onBackHome,
  onExploreScriptures,
}) => {
  const [calendar, setCalendar] = useState<FestivalCalendarFile | null>(null);
  const [config, setConfig] = useState<FestivalConfigFile>(DEFAULT_FESTIVAL_CONFIG);
  const [loading, setLoading] = useState(true);
  const [year] = useState(2027);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const [cfg, cal] = await Promise.all([
        fetchFestivalConfig(),
        fetchFestivalCalendarForYear(year),
      ]);
      if (!active) return;
      setConfig(cfg);
      setCalendar(cal);
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [year]);

  const nowMs = typeof window !== "undefined" ? Date.now() : 0;

  return (
    <section
      id="sutrasparsh-festivals-page"
      className="max-w-5xl mx-auto space-y-6 animate-fadeIn"
      aria-labelledby="festivals-page-title"
    >
      {/* Navigation & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="pc-toran-control inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer self-start"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Daily Shloka</span>
        </button>

        <button
          type="button"
          onClick={onExploreScriptures}
          className="pc-toran-control inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer self-start sm:self-auto"
        >
          <Sparkles className="w-3.5 h-3.5 text-[var(--pc-sin)]" aria-hidden="true" />
          <span>Explore Sacred Scriptures</span>
        </button>
      </div>

      <div className="pc-card p-6 sm:p-8 border-2 border-[var(--pc-edge)] space-y-3">
        <div className="flex items-center gap-2 text-[var(--pc-sin)] text-xs font-extrabold uppercase tracking-wider">
          <Calendar className="w-4 h-4" aria-hidden="true" />
          <span>Panchang Calendar · New Delhi (IST +05:30)</span>
        </div>
        <h1
          id="festivals-page-title"
          className="pc-display text-2xl sm:text-3xl font-extrabold text-[var(--pc-ink)]"
        >
          Sacred Hindu Festivals {year}
        </h1>
        <p className="text-sm text-[var(--pc-ink-soft)] leading-relaxed max-w-3xl">
          Lunisolar tithi and solar sankranti observances tracked with both{" "}
          <strong>Purnimanta</strong> and <strong>Amanta</strong> month references where they
          differ. Dates are maintained manually in <code>festivals-{year}.json</code> and verified
          against Drik Panchang (New Delhi, IST) before the ambient festival overlay goes live.
        </p>
        {calendar?.note && (
          <div
            className="text-xs rounded-xl p-3 border leading-relaxed"
            style={{
              backgroundColor: "var(--pc-p2)",
              borderColor: "var(--pc-edge)",
              color: "var(--pc-ink)",
            }}
          >
            <strong>Verification Note:</strong> {calendar.note}
          </div>
        )}
      </div>

      {loading ? (
        <div className="pc-card p-8 text-center text-sm text-[var(--pc-ink-soft)]">
          Loading Panchang festival calendar for {year}…
        </div>
      ) : !calendar || calendar.festivals.length === 0 ? (
        <div className="pc-card p-8 text-center space-y-2">
          <p className="pc-display text-lg font-bold text-[var(--pc-ink)]">
            No calendar file published for {year}
          </p>
          <p className="text-xs text-[var(--pc-ink-soft)]">
            Upload a verified <code>festivals-{year}.json</code> file to display observances.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {calendar.festivals.map((entry) => {
            const labels = getDualCalendarTithiLabel(entry);
            const status = resolveFestivalStatus(entry, config, nowMs);
            return (
              <article
                key={entry.id}
                className="pc-card p-4 sm:p-5 border-2 border-[var(--pc-edge)] flex flex-col gap-3"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-11 h-11 rounded-t-[16px] rounded-b-xl border flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: "var(--pc-p2)",
                      borderColor: "var(--pc-edge)",
                    }}
                  >
                    <FestivalEmblemSvg theme={entry.theme} className="w-7 h-7" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h2 className="pc-display text-base font-extrabold text-[var(--pc-ink)]">
                        {entry.nameEn}
                      </h2>
                      <span
                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border"
                        style={{
                          backgroundColor: entry.verified
                            ? "rgba(63,143,74,0.12)"
                            : "var(--pc-p2)",
                          borderColor: entry.verified ? "#3f8f4a" : "var(--pc-edge)",
                          color: entry.verified ? "#2b6e35" : "var(--pc-ink-soft)",
                        }}
                      >
                        {entry.verified ? (
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <Clock className="w-3 h-3" aria-hidden="true" />
                        )}
                        {status}
                      </span>
                    </div>
                    <p className="pc-deva text-xs font-bold text-[var(--pc-sin)] mt-0.5">
                      {entry.nameHi}
                      {entry.nameSa ? ` · ${entry.nameSa}` : ""}
                    </p>
                  </div>
                </div>

                <div className="text-xs space-y-1 text-[var(--pc-ink-soft)]">
                  <p>
                    <strong className="text-[var(--pc-ink)]">Date (IST):</strong>{" "}
                    {entry.festivalDate}
                  </p>
                  <p>
                    <strong className="text-[var(--pc-ink)]">Purnimanta:</strong>{" "}
                    {labels.purnimanta}
                  </p>
                  {labels.amanta && (
                    <p>
                      <strong className="text-[var(--pc-ink)]">Amanta:</strong> {labels.amanta}
                    </p>
                  )}
                  <p className="text-[11px] pt-1 text-[var(--pc-ink)]">
                    “{entry.greeting.en}”
                  </p>
                  <p className="pc-deva text-[11px] text-[var(--pc-sin)]">
                    “{entry.greeting.hi}”
                  </p>
                </div>

                <div className="pt-2 border-t border-dashed border-[var(--pc-edge)] flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[var(--pc-ink-soft)]">
                    {entry.calmObservance ? "Calm observance · low density" : `Visual: ${entry.theme}`}
                  </span>
                  <a
                    href={`/?festivalPreview=${encodeURIComponent(entry.id)}`}
                    className="inline-flex items-center gap-1 font-bold text-[var(--pc-sin)] hover:underline"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Preview overlay</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
