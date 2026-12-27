import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Download,
  Upload,
  Eye,
  CheckCircle2,
  Clock,
  Ban,
  AlertTriangle,
  ExternalLink,
  RotateCcw,
} from "lucide-react";
import type {
  EffectiveFestival,
  FestivalCalendarFile,
  FestivalConfigFile,
  FestivalDensity,
  FestivalEntry,
  FestivalStatus,
} from "../../types/festival";
import { DEFAULT_FESTIVAL_CONFIG, createEmptyCalendarForYear } from "../../data/festivalDefaults";
import { fetchFestivalCalendarForYear, fetchFestivalConfig } from "../../services/festival.service";
import {
  applyFestivalOverride,
  getDualCalendarTithiLabel,
  resolveFestivalStatus,
  serializeDownloadJson,
  validateFestivalCalendar,
} from "../../utils/festivalEngine";
import {
  FestivalBadge,
  FestivalCanvas,
  FestivalEmblemSvg,
  getPreviewParticleCount,
} from "../../components/festival/FestivalOverlay";
import { buildPublicUrl } from "../../config/domains";
import { adminAuthService } from "../../services/admin-auth.service";

function triggerJsonDownload(filename: string, data: unknown): void {
  const blob = new Blob([serializeDownloadJson(data)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const STATUS_STYLES: Record<FestivalStatus, string> = {
  Active: "bg-emerald-100 text-emerald-800 border-emerald-300",
  Scheduled: "bg-blue-100 text-blue-800 border-blue-300",
  Expired: "bg-slate-100 text-slate-600 border-slate-300",
  Disabled: "bg-rose-100 text-rose-800 border-rose-300",
  Unverified: "bg-amber-100 text-amber-900 border-amber-300",
};

export const FestivalsView: React.FC = () => {
  const [selectedYear, setSelectedYear] = useState<number>(2027);
  const [config, setConfig] = useState<FestivalConfigFile>(DEFAULT_FESTIVAL_CONFIG);
  const [calendar, setCalendar] = useState<FestivalCalendarFile>(createEmptyCalendarForYear(2027));
  const [loading, setLoading] = useState(true);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [nowMs] = useState<number>(() => Date.now());

  const hostname = typeof window !== "undefined" ? window.location.hostname : "";

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setImportError(null);
      const [cfg, cal] = await Promise.all([
        fetchFestivalConfig(),
        fetchFestivalCalendarForYear(selectedYear),
      ]);
      if (cancelled) return;
      setConfig(cfg);
      const resolvedCal = cal || createEmptyCalendarForYear(selectedYear);
      setCalendar(resolvedCal);
      setPreviewId(resolvedCal.festivals[0]?.id || null);
      setLoading(false);
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [selectedYear]);

  const previewFestival: EffectiveFestival | null = useMemo(() => {
    if (!previewId) return null;
    const entry = calendar.festivals.find((f) => f.id === previewId);
    if (!entry) return null;
    const merged = applyFestivalOverride(entry, config, config.overrides?.[entry.id]);
    const { isDisabled: _ignored, ...clean } = merged;
    return { ...clean, isPreview: true };
  }, [calendar.festivals, config, previewId]);

  const editingEntry: FestivalEntry | null = useMemo(() => {
    if (!editingId) return null;
    return calendar.festivals.find((f) => f.id === editingId) || null;
  }, [calendar.festivals, editingId]);

  const toggleVerified = (id: string) => {
    setCalendar((prev) => ({
      ...prev,
      lastReviewedAt: new Date().toISOString(),
      festivals: prev.festivals.map((f) =>
        f.id === id ? { ...f, verified: !f.verified } : f
      ),
    }));
    adminAuthService.logAudit("festivals", "TOGGLE_VERIFIED", `Toggled verified flag for ${id}`);
  };

  const updateOverride = (
    id: string,
    patch: {
      enabled?: boolean;
      startAt?: string;
      endAt?: string;
      greeting?: { en?: string; hi?: string };
    }
  ) => {
    setConfig((prev) => {
      const existing = prev.overrides[id] || {};
      return {
        ...prev,
        overrides: {
          ...prev.overrides,
          [id]: {
            ...existing,
            ...patch,
            greeting: patch.greeting
              ? { ...existing.greeting, ...patch.greeting }
              : existing.greeting,
          },
        },
      };
    });
  };

  const resetOverride = (id: string) => {
    setConfig((prev) => {
      const nextOverrides = { ...prev.overrides };
      delete nextOverrides[id];
      return { ...prev, overrides: nextOverrides };
    });
  };

  const handleImportCalendarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setStatusMessage(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as unknown;
      const result = validateFestivalCalendar(parsed);
      if (!result.valid) {
        setImportError(result.errors.join(" "));
        return;
      }
      const validCal = parsed as FestivalCalendarFile;
      setCalendar(validCal);
      setSelectedYear(validCal.year);
      setPreviewId(validCal.festivals[0]?.id || null);
      setStatusMessage(`Loaded ${validCal.festivals.length} festivals from ${file.name}.`);
      adminAuthService.logAudit(
        "festivals",
        "IMPORT_CALENDAR_JSON",
        `Loaded ${file.name} (${validCal.year})`
      );
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Failed to parse JSON file.");
    } finally {
      e.target.value = "";
    }
  };

  const verifiedCount = calendar.festivals.filter((f) => f.verified).length;
  const activeCount = calendar.festivals.filter(
    (f) => resolveFestivalStatus(f, config, nowMs) === "Active"
  ).length;

  return (
    <div className="space-y-6">
      {/* Header & Download Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-blue-600 text-xs font-mono uppercase font-bold">
            <Calendar className="w-4 h-4" />
            <span>Panchang Festival Overlay Manager</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            Festivals &amp; Seasonal Overlay
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review New Delhi (IST +05:30) Panchang entries, edit overrides, preview live, and
            download JSON files to publish.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="ui-btn ui-btn-secondary cursor-pointer inline-flex items-center gap-1.5 text-xs">
            <Upload className="w-3.5 h-3.5" />
            <span>Import Year JSON</span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImportCalendarFile}
              className="hidden"
            />
          </label>
          <button
            type="button"
            id="btn-download-festival-config"
            onClick={() => {
              triggerJsonDownload("festival-config.json", config);
              setStatusMessage("Downloaded festival-config.json — upload to /public/ to publish.");
              adminAuthService.logAudit(
                "festivals",
                "EXPORT_FESTIVAL_CONFIG",
                "Downloaded festival-config.json"
              );
            }}
            className="ui-btn ui-btn-secondary inline-flex items-center gap-1.5 text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>festival-config.json</span>
          </button>
          <button
            type="button"
            id="btn-download-festival-year"
            onClick={() => {
              triggerJsonDownload(`festivals-${calendar.year}.json`, calendar);
              setStatusMessage(
                `Downloaded festivals-${calendar.year}.json — upload to /public/ to publish.`
              );
              adminAuthService.logAudit(
                "festivals",
                "EXPORT_FESTIVAL_CALENDAR",
                `Downloaded festivals-${calendar.year}.json`
              );
            }}
            className="ui-btn ui-btn-primary inline-flex items-center gap-1.5 text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>festivals-{calendar.year}.json</span>
          </button>
        </div>
      </div>

      {/* Publishing Notice (Never localStorage-shared) */}
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold">Static JSON Publishing Workflow</p>
          <p>
            Changes here are edited in memory and <strong>are not shared via localStorage</strong>{" "}
            between domains (<code>sutrasparsh.in</code> / <code>admin.sutrasparsh.in</code>) or
            visitors. Verify each date against <strong>Drik Panchang (New Delhi, IST)</strong>, tick{" "}
            <em>Verified</em>, download both JSON files, and upload them to <code>/public/</code>{" "}
            (or your hosting root).
          </p>
        </div>
      </div>

      {importError && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {importError}
        </div>
      )}
      {statusMessage && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          {statusMessage}
        </div>
      )}

      {/* Global Config Controls + Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="ui-card p-4 space-y-3 lg:col-span-2">
          <h2 className="text-sm font-bold text-slate-900">Global Runtime Config</h2>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) => setConfig((c) => ({ ...c, enabled: e.target.checked }))}
                className="rounded border-slate-300"
              />
              <span>Overlay Enabled</span>
            </label>

            <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.showBadge}
                onChange={(e) => setConfig((c) => ({ ...c, showBadge: e.target.checked }))}
                className="rounded border-slate-300"
              />
              <span>Show Greeting Badge</span>
            </label>

            <div className="inline-flex items-center gap-2">
              <span className="font-semibold text-slate-700">Density:</span>
              <select
                value={config.density}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, density: e.target.value as FestivalDensity }))
                }
                className="ui-input !py-1 !px-2 text-xs w-28"
              >
                <option value="low">Low (15)</option>
                <option value="medium">Medium (30)</option>
                <option value="high">High (50)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="ui-card p-4 space-y-2">
          <span className="text-xs font-semibold text-slate-500">Calendar Year</span>
          <div className="flex items-center gap-2">
            {[2027, 2028].map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`px-3 py-1 rounded-md text-xs font-bold border ${
                  selectedYear === yr
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">{calendar.region}</p>
        </div>

        <div className="ui-card p-4 space-y-1">
          <span className="text-xs font-semibold text-slate-500">Verification &amp; Status</span>
          <div className="text-xl font-bold text-slate-900">
            {verifiedCount} / {calendar.festivals.length} Verified
          </div>
          <p className="text-[11px] text-slate-500">
            {activeCount} currently Active · Unverified stay hidden
          </p>
        </div>
      </div>

      {/* Live Preview Stage */}
      {previewFestival && (
        <div className="ui-card overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-bold text-slate-900">
                Live Preview: {previewFestival.nameEn}
              </span>
              <span className="text-[11px] text-slate-500">
                ({getPreviewParticleCount(previewFestival)} particles desktop · halved below 640px)
              </span>
            </div>
            <a
              href={buildPublicUrl(`/?festivalPreview=${encodeURIComponent(previewFestival.id)}`, hostname)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
            >
              <span>Open local preview URL</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <div
            className="relative h-56 overflow-hidden flex items-end p-4"
            style={{ backgroundColor: "var(--pc-paper, #f8efdc)" }}
          >
            <FestivalCanvas
              theme={previewFestival.theme}
              particleCount={getPreviewParticleCount(previewFestival, 960)}
              paused={!config.enabled}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />
            <div className="relative z-10">
              {previewFestival.effectiveShowBadge ? (
                <FestivalBadge
                  festival={previewFestival}
                  onDismiss={() => {}}
                  inlinePreview
                />
              ) : (
                <span className="text-xs font-semibold text-slate-700 bg-white/80 px-3 py-1.5 rounded-lg border border-slate-200">
                  Badge hidden via config
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Year Festival List Table */}
      <div className="ui-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2.5 px-3 font-bold">Festival</th>
                <th className="py-2.5 px-3 font-bold">Tithi (Purnimanta / Amanta)</th>
                <th className="py-2.5 px-3 font-bold">Date &amp; IST Window</th>
                <th className="py-2.5 px-3 font-bold">Status</th>
                <th className="py-2.5 px-3 font-bold">Verified</th>
                <th className="py-2.5 px-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Loading festivals-{selectedYear}.json…
                  </td>
                </tr>
              ) : calendar.festivals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No <code>festivals-{selectedYear}.json</code> found. Public site shows nothing
                    for {selectedYear}. Import a JSON file to manage this year.
                  </td>
                </tr>
              ) : (
                calendar.festivals.map((entry) => {
                  const labels = getDualCalendarTithiLabel(entry);
                  const status = resolveFestivalStatus(entry, config, nowMs);
                  const override = config.overrides[entry.id];
                  const merged = applyFestivalOverride(entry, config, override);

                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <FestivalEmblemSvg theme={entry.theme} className="w-6 h-6 shrink-0" />
                          <div>
                            <div className="font-bold text-slate-900">{entry.nameEn}</div>
                            <div className="text-[11px] text-slate-500">{entry.nameHi}</div>
                            <div className="text-[10px] font-mono text-slate-400">
                              {entry.theme}
                              {entry.calmObservance ? " · calm" : ""}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800">{labels.purnimanta}</div>
                        {labels.amanta && (
                          <div className="text-[10.5px] text-slate-500">
                            Amanta: {labels.amanta}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-[10.5px] text-slate-600">
                        <div className="font-bold text-slate-900">{entry.festivalDate}</div>
                        <div>{merged.startAt.slice(0, 16)} →</div>
                        <div>{merged.endAt.slice(0, 16)} IST</div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${STATUS_STYLES[status]}`}
                        >
                          {status === "Active" && <CheckCircle2 className="w-3 h-3" />}
                          {status === "Scheduled" && <Clock className="w-3 h-3" />}
                          {status === "Disabled" && <Ban className="w-3 h-3" />}
                          {status}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={entry.verified}
                            onChange={() => toggleVerified(entry.id)}
                            aria-label={`Mark ${entry.nameEn} as verified against Drik Panchang`}
                          />
                          <span className="text-[11px] text-slate-700">
                            {entry.verified ? "Yes" : "No"}
                          </span>
                        </label>
                      </td>
                      <td className="py-3 px-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setPreviewId(entry.id)}
                          className="text-blue-600 hover:underline font-semibold"
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(editingId === entry.id ? null : entry.id)}
                          className="text-slate-700 hover:underline font-semibold"
                        >
                          {editingId === entry.id ? "Close" : "Override"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inline Override Editor */}
      {editingEntry && (
        <div className="ui-card p-5 space-y-4 border-2 border-blue-200 bg-blue-50/30">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Override: {editingEntry.nameEn} ({editingEntry.id})
              </h3>
              <p className="text-[11px] text-slate-500">
                Saved into <code>festival-config.json</code> under <code>overrides</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => resetOverride(editingEntry.id)}
              className="ui-btn ui-btn-secondary inline-flex items-center gap-1 text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Override</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Enabled Override</span>
              <select
                value={
                  config.overrides[editingEntry.id]?.enabled === undefined
                    ? "default"
                    : config.overrides[editingEntry.id]?.enabled
                    ? "on"
                    : "off"
                }
                onChange={(e) => {
                  const val = e.target.value;
                  updateOverride(editingEntry.id, {
                    enabled: val === "default" ? undefined : val === "on",
                  });
                }}
                className="ui-input w-full text-xs"
              >
                <option value="default">Use global setting</option>
                <option value="on">Force On</option>
                <option value="off">Disable Festival</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">startAt (ISO +05:30)</span>
                <input
                  type="text"
                  value={config.overrides[editingEntry.id]?.startAt ?? editingEntry.startAt}
                  onChange={(e) =>
                    updateOverride(editingEntry.id, { startAt: e.target.value })
                  }
                  className="ui-input w-full font-mono text-[11px]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">endAt (ISO +05:30)</span>
                <input
                  type="text"
                  value={config.overrides[editingEntry.id]?.endAt ?? editingEntry.endAt}
                  onChange={(e) =>
                    updateOverride(editingEntry.id, { endAt: e.target.value })
                  }
                  className="ui-input w-full font-mono text-[11px]"
                />
              </label>
            </div>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">English Greeting</span>
              <input
                type="text"
                value={
                  config.overrides[editingEntry.id]?.greeting?.en ?? editingEntry.greeting.en
                }
                onChange={(e) =>
                  updateOverride(editingEntry.id, { greeting: { en: e.target.value } })
                }
                className="ui-input w-full text-xs"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Hindi Greeting</span>
              <input
                type="text"
                value={
                  config.overrides[editingEntry.id]?.greeting?.hi ?? editingEntry.greeting.hi
                }
                onChange={(e) =>
                  updateOverride(editingEntry.id, { greeting: { hi: e.target.value } })
                }
                className="ui-input w-full text-xs"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
