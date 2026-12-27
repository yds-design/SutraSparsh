import React, { useEffect, useState } from "react";
import {
  Flame,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Plus,
  Trash2,
} from "lucide-react";
import type { SandhyaAartiCatalogFile, SandhyaAartiItem } from "../../types/sandhyaAarti";
import { DEFAULT_SANDHYA_AARTI_CATALOG } from "../../data/sandhyaAartiDefaults";
import {
  getSandhyaTelemetry,
  loadSandhyaAartiCatalog,
  probeAudioUrlHealth,
} from "../../services/sandhya-aarti.service";
import {
  formatDuration,
  serializeAartiJson,
  validateAartiCatalog,
} from "../../utils/sandhyaAartiEngine";
import { adminAuthService } from "../../services/admin-auth.service";

function downloadCatalogJson(filename: string, data: unknown): void {
  const blob = new Blob([serializeAartiJson(data)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const SandhyaAartiAdminView: React.FC = () => {
  const [catalog, setCatalog] = useState<SandhyaAartiCatalogFile>(DEFAULT_SANDHYA_AARTI_CATALOG);
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_SANDHYA_AARTI_CATALOG.aartis[0].id);
  const [healthResult, setHealthResult] = useState<Record<string, { ok: boolean; message: string }>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [telemetry] = useState(() => getSandhyaTelemetry());

  useEffect(() => {
    let active = true;
    void loadSandhyaAartiCatalog().then((res) => {
      if (!active) return;
      setCatalog(res.catalog);
      setSelectedId(res.catalog.aartis[0]?.id || "");
    });
    return () => {
      active = false;
    };
  }, []);

  const selected = catalog.aartis.find((a) => a.id === selectedId) || catalog.aartis[0];

  const updateSelected = (patch: Partial<SandhyaAartiItem>) => {
    if (!selected) return;
    setCatalog((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      aartis: prev.aartis.map((a) =>
        a.id === selected.id ? { ...a, ...patch, updatedAt: new Date().toISOString() } : a
      ),
    }));
  };

  const handleProbeAudio = async (aarti: SandhyaAartiItem) => {
    const res = await probeAudioUrlHealth(aarti.audioUrl);
    setHealthResult((prev) => ({
      ...prev,
      [aarti.id]: { ok: res.ok, message: res.message },
    }));
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setStatusMessage(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      const result = validateAartiCatalog(parsed);
      if (!result.valid) {
        setImportError(result.errors.join(" "));
        return;
      }
      const valid = parsed as SandhyaAartiCatalogFile;
      setCatalog(valid);
      setSelectedId(valid.aartis[0]?.id || "");
      setStatusMessage(`Imported ${valid.aartis.length} Aartis from ${file.name}.`);
      adminAuthService.logAudit("sandhya-aarti", "IMPORT_AARTI_CATALOG", `Loaded ${file.name}`);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Invalid JSON file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleAddStanza = () => {
    if (!selected) return;
    const lastEnd = selected.stanzas[selected.stanzas.length - 1]?.endSec ?? 0;
    const nextIdx = selected.stanzas.length + 1;
    const nextStanzas = [
      ...selected.stanzas,
      {
        id: `${selected.id}-${nextIdx}`,
        index: nextIdx,
        startSec: lastEnd,
        endSec: lastEnd + 30,
        devanagari: "नया पद यहाँ जोड़ें॥",
        transliteration: "nayā pada yahāṁ joḍeṁ ||",
        meaningEn: "Add English meaning here.",
        meaningHi: "यहाँ हिंदी अर्थ जोड़ें।",
      },
    ];
    updateSelected({
      stanzas: nextStanzas,
      durationSeconds: Math.max(selected.durationSeconds, lastEnd + 30),
    });
  };

  const handleDeleteStanza = (stanzaId: string) => {
    if (!selected || selected.stanzas.length <= 1) return;
    const filtered = selected.stanzas
      .filter((s) => s.id !== stanzaId)
      .map((s, idx) => ({ ...s, index: idx + 1 }));
    updateSelected({ stanzas: filtered });
  };

  const completionRate =
    telemetry.totalStarts > 0
      ? Math.round((telemetry.totalCompletions / telemetry.totalStarts) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-blue-600 text-xs font-mono uppercase font-bold">
            <Flame className="w-4 h-4" />
            <span>Sandhya Aarti CMS &amp; Health Console</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            Sandhya Aarti Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Edit synchronized lyrics, attach managed HTTPS CDN audio URLs, probe link health, and
            export <code>sandhya-aarti-catalog.json</code> without an app release.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="ui-btn ui-btn-secondary cursor-pointer inline-flex items-center gap-1.5 text-xs">
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
            <input type="file" accept="application/json,.json" onChange={handleImport} className="hidden" />
          </label>
          <button
            type="button"
            id="btn-download-aarti-catalog"
            onClick={() => {
              const validation = validateAartiCatalog(catalog);
              if (!validation.valid) {
                setImportError(validation.errors.join(" "));
                return;
              }
              downloadCatalogJson("sandhya-aarti-catalog.json", catalog);
              setStatusMessage("Downloaded sandhya-aarti-catalog.json — upload to /public/ to publish.");
              adminAuthService.logAudit(
                "sandhya-aarti",
                "EXPORT_AARTI_CATALOG",
                "Exported sandhya-aarti-catalog.json"
              );
            }}
            className="ui-btn ui-btn-primary inline-flex items-center gap-1.5 text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Catalog JSON</span>
          </button>
        </div>
      </div>

      {/* KPI Health Snapshot */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="ui-card p-4">
          <div className="text-[11px] font-semibold text-slate-500">Published Aartis</div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {catalog.aartis.filter((a) => a.status === "published").length} / {catalog.aartis.length}
          </div>
        </div>
        <div className="ui-card p-4">
          <div className="text-[11px] font-semibold text-slate-500">Playback Starts</div>
          <div className="text-xl font-bold text-slate-900 mt-1">{telemetry.totalStarts}</div>
        </div>
        <div className="ui-card p-4">
          <div className="text-[11px] font-semibold text-slate-500">Completion Rate (≥80%)</div>
          <div className="text-xl font-bold text-emerald-700 mt-1">{completionRate}%</div>
        </div>
        <div className="ui-card p-4">
          <div className="text-[11px] font-semibold text-slate-500">Fallbacks / Errors</div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {telemetry.totalFallbacks} / {telemetry.totalErrors}
          </div>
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

      {/* Catalog Selector + Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="ui-card p-4 space-y-2">
          <h2 className="text-sm font-bold text-slate-900 mb-2">Catalog Entries</h2>
          {catalog.aartis.map((item) => {
            const active = selected?.id === item.id;
            const probe = healthResult[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`w-full text-left p-3 rounded-lg border text-xs transition-colors ${
                  active ? "border-blue-500 bg-blue-50" : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 truncate">{item.titleEn}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      item.status === "published"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {item.titleHi} · {formatDuration(item.durationSeconds)} · v{item.version}
                </div>
                {probe && (
                  <div
                    className={`mt-1 inline-flex items-center gap-1 text-[10px] font-semibold ${
                      probe.ok ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {probe.ok ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                    <span>{probe.message}</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {selected && (
          <div className="ui-card p-5 space-y-4 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">{selected.titleEn}</h2>
                <p className="text-[11px] text-slate-500 font-mono">slug: {selected.slug}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleProbeAudio(selected)}
                className="ui-btn ui-btn-secondary inline-flex items-center gap-1.5 text-xs"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Check Audio Health</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Title (English)</span>
                <input
                  type="text"
                  value={selected.titleEn}
                  onChange={(e) => updateSelected({ titleEn: e.target.value })}
                  className="ui-input w-full text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Title (Hindi / Devanagari)</span>
                <input
                  type="text"
                  value={selected.titleHi}
                  onChange={(e) => updateSelected({ titleHi: e.target.value })}
                  className="ui-input w-full text-xs"
                />
              </label>
              <label className="space-y-1 md:col-span-2">
                <span className="font-semibold text-slate-700">
                  Managed HTTPS Audio URL (optional CDN MP3/M4A/OGG — leave empty for Guided Chanting)
                </span>
                <input
                  type="url"
                  placeholder="https://cdn.sutrasparsh.in/audio/sandhya/om-jai-jagdish-hare.mp3"
                  value={selected.audioUrl || ""}
                  onChange={(e) => updateSelected({ audioUrl: e.target.value })}
                  className="ui-input w-full font-mono text-[11px]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Version</span>
                <input
                  type="text"
                  value={selected.version}
                  onChange={(e) => updateSelected({ version: e.target.value })}
                  className="ui-input w-full font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Status</span>
                <select
                  value={selected.status}
                  onChange={(e) =>
                    updateSelected({ status: e.target.value as "published" | "draft" })
                  }
                  className="ui-input w-full text-xs"
                >
                  <option value="published">Published (Free)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </label>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900">
                  Synchronized Stanzas ({selected.stanzas.length})
                </h3>
                <button
                  type="button"
                  onClick={handleAddStanza}
                  className="text-xs font-bold text-blue-600 inline-flex items-center gap-1 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Stanza</span>
                </button>
              </div>

              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {selected.stanzas.map((st, idx) => (
                  <div key={st.id} className="rounded-lg border border-slate-200 p-3 space-y-2 text-xs bg-slate-50">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-700">
                        Stanza {st.index} ({st.startSec}s–{st.endSec}s)
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteStanza(st.id)}
                        disabled={selected.stanzas.length <= 1}
                        className="text-rose-600 disabled:opacity-30"
                        aria-label={`Remove stanza ${st.index}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={st.devanagari}
                      onChange={(e) => {
                        const next = [...selected.stanzas];
                        next[idx] = { ...st, devanagari: e.target.value };
                        updateSelected({ stanzas: next });
                      }}
                      className="ui-input w-full text-xs"
                    />
                    <input
                      type="text"
                      value={st.meaningEn}
                      onChange={(e) => {
                        const next = [...selected.stanzas];
                        next[idx] = { ...st, meaningEn: e.target.value };
                        updateSelected({ stanzas: next });
                      }}
                      className="ui-input w-full text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
