import React, { useCallback, useEffect, useState } from "react";
import { HardDrive, Download, Trash2, Check, Loader2, Smartphone } from "lucide-react";
import {
  OFFLINE_AUDIO_PACKS,
  OFFLINE_PACKS_EVENT,
  clearAllOfflineDownloads,
  downloadAudioPack,
  estimateStorage,
  formatBytes,
  listDownloadedPacks,
  removeAudioPack,
  type OfflinePackDefinition,
  type StorageEstimateInfo,
} from "../../services/pwa-offline.service";
import type { DownloadedPackRecord } from "../../services/pwa-idb.service";
import { PWAInstallButton } from "./PWAInstallButton";

interface OfflineStoragePanelProps {
  onNotify?: (message: string) => void;
}

export const OfflineStoragePanel: React.FC<OfflineStoragePanelProps> = ({
  onNotify,
}) => {
  const [estimate, setEstimate] = useState<StorageEstimateInfo | null>(null);
  const [downloaded, setDownloaded] = useState<DownloadedPackRecord[]>([]);
  const [busyPackId, setBusyPackId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);

  const refresh = useCallback(async () => {
    const [est, packs] = await Promise.all([
      estimateStorage(),
      listDownloadedPacks(),
    ]);
    setEstimate(est);
    setDownloaded(packs);
  }, []);

  useEffect(() => {
    void refresh();
    const handler = () => {
      void refresh();
    };
    window.addEventListener(OFFLINE_PACKS_EVENT, handler);
    return () => window.removeEventListener(OFFLINE_PACKS_EVENT, handler);
  }, [refresh]);

  const handleTogglePack = async (pack: OfflinePackDefinition) => {
    if (busyPackId) return;
    const exists = downloaded.some((d) => d.id === pack.id);
    setBusyPackId(pack.id);
    try {
      if (exists) {
        await removeAudioPack(pack.id);
        onNotify?.(`Removed offline pack: ${pack.title}`);
      } else {
        await downloadAudioPack(pack);
        onNotify?.(`Saved for offline sadhana: ${pack.title}`);
      }
      await refresh();
    } catch {
      onNotify?.("Could not update offline pack right now.");
    } finally {
      setBusyPackId(null);
    }
  };

  const handleClearAll = async () => {
    if (clearing || downloaded.length === 0) return;
    setClearing(true);
    try {
      await clearAllOfflineDownloads();
      await refresh();
      onNotify?.("Cleared all offline scripture & audio downloads.");
    } finally {
      setClearing(false);
    }
  };

  const totalPackBytes = downloaded.reduce((sum, p) => sum + p.byteSize, 0);

  return (
    <section
      id="pwa-offline-storage-panel"
      className="pc-card p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-[var(--pc-edge)]">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-t-[16px] rounded-b-xl bg-[var(--pc-indigo)] text-[#f2a33a] flex items-center justify-center shadow-[0_3px_0_rgba(30,26,54,0.3)]">
            <HardDrive className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="pc-display text-base sm:text-lg font-bold text-[var(--pc-ink)] leading-tight">
              Offline App &amp; Audio Storage
            </h2>
            <p className="text-[11px] text-[var(--pc-ink-soft)]">
              Install SutraSparsh &amp; download packs for airplane-mode chanting.
            </p>
          </div>
        </div>
        <span className="pc-tag text-[10.5px]">
          {downloaded.length}/{OFFLINE_AUDIO_PACKS.length} Packs Saved
        </span>
      </div>

      {/* Install App Entry Point inside Settings */}
      <div className="p-3.5 rounded-2xl bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Smartphone
            className="w-4 h-4 text-[var(--pc-sin)] mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <div>
            <p className="text-xs font-extrabold text-[var(--pc-ink)]">
              Install to Home Screen (PWA)
            </p>
            <p className="text-[11px] text-[var(--pc-ink-soft)] leading-snug mt-0.5">
              Fast cold start, lock-screen media controls, and distraction-free full-screen mode.
            </p>
          </div>
        </div>
        <PWAInstallButton variant="inline" />
      </div>

      {/* Live Storage Quota Meter via navigator.storage.estimate() */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[var(--pc-ink)]">
            Device Offline Storage
          </span>
          <span className="font-mono text-[11px] font-bold text-[var(--pc-ink-soft)]">
            {estimate?.supported
              ? `${estimate.usedMB} MB used of ${estimate.quotaMB} MB (${estimate.percentUsed}%)`
              : `${formatBytes(totalPackBytes)} saved in offline packs`}
          </span>
        </div>
        <div className="pc-pwa-meter" role="progressbar" aria-valuenow={estimate?.percentUsed ?? 0} aria-valuemin={0} aria-valuemax={100} aria-label="Offline storage usage">
          <div
            className="pc-pwa-meter-fill"
            style={{
              width: `${Math.max(
                downloaded.length > 0 ? 4 : 0,
                Math.min(100, estimate?.percentUsed || 0)
              )}%`,
            }}
          />
        </div>
      </div>

      {/* Downloadable Offline Packs */}
      <div className="space-y-2.5">
        {OFFLINE_AUDIO_PACKS.map((pack) => {
          const savedRecord = downloaded.find((d) => d.id === pack.id);
          const isSaved = Boolean(savedRecord);
          const isBusy = busyPackId === pack.id;

          return (
            <div
              key={pack.id}
              className="p-3.5 rounded-2xl border-2 border-[var(--pc-edge)] bg-[var(--pc-paper)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs sm:text-sm font-extrabold text-[var(--pc-ink)]">
                    {pack.title}
                  </span>
                  <span className="pc-deva text-[11px] font-bold text-[var(--pc-sin)]">
                    {pack.sanskritTitle}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--pc-ink-soft)] mt-0.5 leading-snug">
                  {pack.description}
                </p>
                <p className="text-[10px] font-mono font-bold text-[var(--pc-ink-soft)] mt-1">
                  {isSaved && savedRecord
                    ? `Saved offline · ${formatBytes(savedRecord.byteSize)}`
                    : `${pack.verseIds.length} verses · ${pack.estimatedLabel}`}
                </p>
              </div>

              <button
                type="button"
                id={`btn-offline-pack-${pack.id}`}
                onClick={() => void handleTogglePack(pack)}
                disabled={isBusy}
                className={`min-h-[44px] px-4 text-xs shrink-0 ${
                  isSaved ? "pc-btn pc-btn-secondary" : "pc-btn"
                }`}
              >
                {isBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : isSaved ? (
                  <Check className="w-4 h-4" style={{ color: "var(--pc-teal)" }} aria-hidden="true" />
                ) : (
                  <Download className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{isBusy ? "Saving..." : isSaved ? "Saved Offline" : "Download"}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Clear Offline Downloads */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-dashed border-[var(--pc-edge)]">
        <span className="text-[11px] text-[var(--pc-ink-soft)]">
          Dedicated cache bucket: <code className="font-mono font-bold">sutrasparsh-audio-v1</code>
        </span>
        <button
          type="button"
          id="btn-clear-offline-downloads"
          onClick={() => void handleClearAll()}
          disabled={clearing || downloaded.length === 0}
          className="pc-btn pc-btn-secondary min-h-[44px] px-4 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Trash2 className="w-3.5 h-3.5 text-[var(--pc-sin)]" aria-hidden="true" />
          <span>{clearing ? "Clearing..." : "Clear Offline Downloads"}</span>
        </button>
      </div>
    </section>
  );
};
