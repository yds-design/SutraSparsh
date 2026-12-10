import React, { useState } from "react";
import {
  ShieldCheck,
  Target,
  Plus,
  Trash2,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import type { NaamEntry, SankalpEntry, SankalpPurpose } from "../../types/naamJap";
import type { AppTheme } from "../../types";
import { SANKALP_PURPOSE_RITUAL_MAP } from "../../data/naamLibrary";

const PURPOSES: SankalpPurpose[] = [
  "Health & Wellbeing",
  "New Home / Griha Pravesh",
  "Naming / Samskara",
  "Peace & Clarity",
  "Gratitude / Vrat Completion",
  "Family Harmony",
  "Spiritual Growth",
];

interface SankalpManagerProps {
  sankalps: SankalpEntry[];
  naams: NaamEntry[];
  activeNaamId: string;
  theme?: AppTheme;
  onCreateSankalp: (input: {
    purpose: SankalpPurpose;
    privateNote?: string;
    naamId: string;
    durationDays: number;
    targetRounds: number;
  }) => void;
  onDeleteSankalp: (id: string) => void;
  onDedicateSankalpWithPandit: (sankalp: SankalpEntry) => void;
}

export const SankalpManager: React.FC<SankalpManagerProps> = ({
  sankalps,
  naams,
  activeNaamId,
  theme = "light",
  onCreateSankalp,
  onDeleteSankalp,
  onDedicateSankalpWithPandit,
}) => {
  const isLight = theme === "light";
  const isPrismPulse = theme === "prism-pulse";
  const isLightCanvas = isLight || isPrismPulse;

  const [purpose, setPurpose] = useState<SankalpPurpose>("Peace & Clarity");
  const [naamId, setNaamId] = useState<string>(activeNaamId || naams[0]?.id || "");
  const [durationDays, setDurationDays] = useState<number>(21);
  const [targetRounds, setTargetRounds] = useState<number>(21);
  const [privateNote, setPrivateNote] = useState<string>("");

  const activeSankalp = sankalps.find((s) => s.status === "active") || null;

  const cardSurface = isLight
    ? "bg-white border-[#cfcbe0] text-[#1d1b2e]"
    : isPrismPulse
    ? "bg-white border-stone-200 text-[#1e1b2e]"
    : "bg-stone-900/75 border-stone-800 text-stone-100";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateSankalp({
      purpose,
      privateNote,
      naamId: naamId || activeNaamId,
      durationDays,
      targetRounds,
    });
    setPrivateNote("");
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Privacy Assurance Banner (AC-7) */}
      <div
        className={`rounded-2xl border p-4 flex items-start gap-3 text-xs ${
          isLightCanvas
            ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
            : "bg-emerald-950/30 border-emerald-500/30 text-emerald-200"
        }`}
      >
        <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="font-semibold">Your Sankalp is Strictly Private:</strong> Your personal
          intention note stays on your device and is never shared with any Panditji or third party
          unless you explicitly opt in when initiating a direct enquiry.
        </p>
      </div>

      {/* Active Sankalp Card */}
      {activeSankalp && (() => {
        const pct = Math.min(
          100,
          Math.round((activeSankalp.completedRounds / Math.max(1, activeSankalp.targetRounds)) * 100)
        );
        const naam = naams.find((n) => n.id === activeSankalp.naamId);
        const ritualHint = SANKALP_PURPOSE_RITUAL_MAP[activeSankalp.purpose];

        return (
          <div className={`rounded-3xl border p-6 space-y-4 ${cardSurface}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-500">
                  Active Sankalp
                </span>
                <h3 className="font-serif-sacred text-xl font-bold mt-0.5">
                  {activeSankalp.purpose}
                </h3>
                <p className="text-xs opacity-70 mt-0.5">
                  {naam ? `${naam.title} (${naam.devanagari})` : "Selected Naam"} ·{" "}
                  {activeSankalp.durationDays}-day resolve
                </p>
              </div>
              <span className="font-mono text-sm font-bold text-amber-500 tabular-nums">
                {activeSankalp.completedRounds} / {activeSankalp.targetRounds} rounds ({pct}%)
              </span>
            </div>

            <div className="h-2.5 rounded-full bg-current/10 overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>

            {activeSankalp.privateNote && (
              <div
                className={`p-3 rounded-xl border text-xs italic ${
                  isLightCanvas
                    ? "bg-stone-50 border-stone-200 text-stone-700"
                    : "bg-stone-950/60 border-stone-800 text-stone-300"
                }`}
              >
                Private Intention: "{activeSankalp.privateNote}"
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-current/10 text-xs">
              <span className="opacity-70">
                Traditional pairing: <strong className="font-semibold">{ritualHint.suggestedRitual}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onDedicateSankalpWithPandit(activeSankalp)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-500 font-semibold hover:bg-amber-500/25 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Explore Panditji Guidance</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSankalp(activeSankalp.id)}
                  className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  title="Remove Sankalp"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Create New Sankalp Form */}
      <form onSubmit={handleSubmit} className={`rounded-3xl border p-6 space-y-4 ${cardSurface}`}>
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-amber-500" />
          <h3 className="font-serif-sacred text-lg font-bold">
            {activeSankalp ? "Start a New Sankalp" : "Create a Personal Sankalp"}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold opacity-80" htmlFor="sankalp-purpose">
              Purpose / Occasion
            </label>
            <select
              id="sankalp-purpose"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value as SankalpPurpose)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none ${
                isLightCanvas
                  ? "bg-stone-50 border-stone-200 text-stone-900"
                  : "bg-stone-950 border-stone-700 text-stone-100"
              }`}
            >
              {PURPOSES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold opacity-80" htmlFor="sankalp-naam">
              Dedicated Naam / Mantra
            </label>
            <select
              id="sankalp-naam"
              value={naamId}
              onChange={(e) => setNaamId(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none ${
                isLightCanvas
                  ? "bg-stone-50 border-stone-200 text-stone-900"
                  : "bg-stone-950 border-stone-700 text-stone-100"
              }`}
            >
              {naams.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title} ({n.deity})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold opacity-80" htmlFor="sankalp-days">
              Duration (Days)
            </label>
            <input
              id="sankalp-days"
              type="number"
              min={1}
              max={365}
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono tabular-nums ${
                isLightCanvas
                  ? "bg-stone-50 border-stone-200 text-stone-900"
                  : "bg-stone-950 border-stone-700 text-stone-100"
              }`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold opacity-80" htmlFor="sankalp-rounds">
              Target 108-Bead Rounds
            </label>
            <input
              id="sankalp-rounds"
              type="number"
              min={1}
              max={1008}
              value={targetRounds}
              onChange={(e) => setTargetRounds(Number(e.target.value))}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono tabular-nums ${
                isLightCanvas
                  ? "bg-stone-50 border-stone-200 text-stone-900"
                  : "bg-stone-950 border-stone-700 text-stone-100"
              }`}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold opacity-80" htmlFor="sankalp-private-note">
              Private Intention Note (Optional · Never Shared Automatically)
            </label>
            <span className="text-[11px] opacity-60 tabular-nums">{privateNote.length}/280</span>
          </div>
          <textarea
            id="sankalp-private-note"
            rows={2}
            maxLength={280}
            value={privateNote}
            onChange={(e) => setPrivateNote(e.target.value)}
            placeholder="Write a personal intention or prayer for yourself..."
            className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none ${
              isLightCanvas
                ? "bg-stone-50 border-stone-200 text-stone-900 focus:border-amber-500"
                : "bg-stone-950 border-stone-700 text-stone-100 focus:border-amber-400"
            }`}
          />
        </div>

        <button
          type="submit"
          className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Save Sankalp</span>
        </button>
      </form>

      {/* Completed Sankalps History */}
      {sankalps.filter((s) => s.status === "completed").length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider opacity-70">
            Completed Sankalps
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sankalps
              .filter((s) => s.status === "completed")
              .map((s) => (
                <div key={s.id} className={`rounded-2xl border p-4 space-y-2 ${cardSurface}`}>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-500">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{s.purpose}</span>
                    </span>
                    <span className="text-[11px] font-mono tabular-nums opacity-70">
                      {s.completedRounds} rounds
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDedicateSankalpWithPandit(s)}
                    className="text-xs font-semibold text-amber-500 hover:underline cursor-pointer"
                  >
                    Dedicate completion with a verified Panditji →
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
