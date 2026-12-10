import React, { useEffect, useState } from "react";
import {
  Flame,
  CheckCircle2,
  Clock,
  Plus,
  Edit3,
  ShieldCheck,
  TrendingUp,
  EyeOff,
  Save,
} from "lucide-react";
import { naamJapService, type NaamJapSnapshot } from "../../services/naam-jap.service";
import type { NaamDeityCategory, NaamEntry, NaamReviewStatus } from "../../types/naamJap";
import { adminAuthService } from "../../services/admin-auth.service";

const DEITIES: NaamDeityCategory[] = [
  "Ram",
  "Krishna",
  "Shiv",
  "Hanuman",
  "Durga",
  "Gayatri",
  "Ganesh",
  "Vishnu",
];

export const NaamJapAdminSection: React.FC = () => {
  const [snapshot, setSnapshot] = useState<NaamJapSnapshot>(() => naamJapService.getSnapshot());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copyDraft, setCopyDraft] = useState(() => naamJapService.getSnapshot().adminCopy);
  const [showAddForm, setShowAddForm] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newDeity, setNewDeity] = useState<NaamDeityCategory>("Ram");
  const [newDevanagari, setNewDevanagari] = useState("");
  const [newTranslit, setNewTranslit] = useState("");
  const [newMeaningEn, setNewMeaningEn] = useState("");
  const [newMeaningHi, setNewMeaningHi] = useState("");
  const [newLineage, setNewLineage] = useState("");

  useEffect(() => {
    return naamJapService.subscribe((next) => {
      setSnapshot(next);
      setCopyDraft(next.adminCopy);
    });
  }, []);

  const kpi = naamJapService.getKpiSnapshot();

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3000);
  };

  const handleReviewStatusChange = (naam: NaamEntry, status: NaamReviewStatus) => {
    naamJapService.setNaamReviewStatus(naam.id, status, "Admin Reviewer");
    adminAuthService.logAudit(
      "content",
      "UPDATE_NAAM_REVIEW_STATUS",
      `Set ${naam.title} (${naam.id}) reviewStatus -> ${status}`
    );
    notify(`Updated "${naam.title}" status to ${status}.`);
  };

  const handleAddNaam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDevanagari.trim()) return;
    const entry: NaamEntry = {
      id: `naam_custom_${Date.now()}`,
      deity: newDeity,
      title: newTitle.trim(),
      devanagari: newDevanagari.trim(),
      transliteration: newTranslit.trim() || newTitle.trim(),
      meaningEn: newMeaningEn.trim() || "Sacred devotional invocation.",
      meaningHi: newMeaningHi.trim() || "पवित्र नाम जप मंत्र।",
      sourceLineage: newLineage.trim() || "Editorial Submission (Pending Review)",
      chantText: newDevanagari.trim(),
      languages: ["sa", "hi", "en"],
      relatedPoojaTitle: `${newDeity} Sankalp Puja`,
      relatedPoojaNote: "Connect with a verified Panditji to honor this sadhana.",
      panditSearchKeyword: newDeity,
      panditRitualCategory: "Puja",
      reviewStatus: "pending_review", // Enforces FR-I2: never visible until reviewed!
    };
    naamJapService.upsertAdminNaam(entry);
    adminAuthService.logAudit("content", "CREATE_NAAM_DRAFT", `Added draft Naam: ${entry.title}`);
    setNewTitle("");
    setNewDevanagari("");
    setNewTranslit("");
    setNewMeaningEn("");
    setNewMeaningHi("");
    setNewLineage("");
    setShowAddForm(false);
    notify(`Added "${entry.title}" as Pending Review (hidden from users until marked Reviewed).`);
  };

  const handleSaveFunnelCopy = (e: React.FormEvent) => {
    e.preventDefault();
    naamJapService.updateAdminFunnelCopy(copyDraft);
    adminAuthService.logAudit(
      "journey",
      "UPDATE_JAP_FUNNEL_COPY",
      "Updated 108 Naam Jap contextual Panditji funnel copy"
    );
    notify("Saved updated Panditji funnel copy.");
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {statusMsg && (
        <div className="ui-alert ui-alert-info">
          <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Section 1.6 KPIs & Day-60 Go / Iterate / Kill Dashboard */}
      <div className="ui-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
              <Flame className="w-4 h-4" />
              <span>108 Naam Jap · Traction & Panditji Funnel KPIs (BRD Section 1.6)</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5">
              Live Telemetry & Day-60 Decision Gate
            </h2>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            100% Free · Zero-Fee Facilitator
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500">Completed Rounds</div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {kpi.totalRoundsCompleted}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              {kpi.totalLifetimeJaps.toLocaleString()} total japs
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500">Funnel Impressions</div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {kpi.funnelImpressions}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              {kpi.funnelDismissals} dismissed
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500">Pandit Funnel CTR</div>
            <div className="text-2xl font-bold text-blue-700 tabular-nums mt-1">
              {kpi.funnelCtrPercent}%
            </div>
            <div className="text-[11px] text-slate-500">Target: ≥ 8% view rate</div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500">Pandit Enquiries</div>
            <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
              {kpi.panditEnquiriesStarted}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              {kpi.panditEnquiriesSubmitted} submitted ({kpi.enquiryConversionPercent}%)
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500">Organic Shares</div>
            <div className="text-2xl font-bold text-amber-700 tabular-nums mt-1">
              {kpi.sharesCompleted}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              {kpi.sankalpsCreated} sankalps created
            </div>
          </div>
        </div>

        {/* Go / Iterate / Kill Reference Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
            <div className="font-bold flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Day-60 Scale Criteria</span>
            </div>
            <p className="mt-1 opacity-85">
              ≥ 25% Jap activation, ≥ 25% D7 retention, ≥ 8% Pandit directory visits, ≥ 2% verified
              Pandit enquiries.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
            <div className="font-bold">Iterate Trigger</div>
            <p className="mt-1 opacity-85">
              Strong Jap retention with low Pandit CTR (&lt; 4%): refine contextual pooja guidance
              without violating the 1/session &amp; 3/week cap.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
            <div className="font-bold">Editorial Guardrail (FR-I2)</div>
            <p className="mt-1 opacity-85">
              Reviewed Naams live: <strong>{kpi.reviewedNaamCount}</strong> · Pending/Hidden:{" "}
              <strong>{kpi.pendingNaamCount}</strong>. Unreviewed items never appear to devotees.
            </p>
          </div>
        </div>
      </div>

      {/* Module I: Naam Library Editorial Review Workflow */}
      <div className="ui-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Reviewed Naam &amp; Mantra Corpus (FR-I1, FR-I2)
            </h3>
            <p className="text-xs text-slate-500">
              Only entries marked <strong>reviewed</strong> are published to the 108 Naam Jap library.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Naam Draft</span>
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleAddNaam}
            className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
          >
            <input
              type="text"
              required
              placeholder="Title (e.g., Om Namo Bhagavate...)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
            />
            <select
              value={newDeity}
              onChange={(e) => setNewDeity(e.target.value as NaamDeityCategory)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
            >
              {DEITIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Devanagari Script"
              value={newDevanagari}
              onChange={(e) => setNewDevanagari(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-sanskrit"
            />
            <input
              type="text"
              placeholder="IAST Transliteration"
              value={newTranslit}
              onChange={(e) => setNewTranslit(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
            />
            <input
              type="text"
              placeholder="English Meaning"
              value={newMeaningEn}
              onChange={(e) => setNewMeaningEn(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
            />
            <input
              type="text"
              placeholder="Source / Lineage"
              value={newLineage}
              onChange={(e) => setNewLineage(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
            />
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
              >
                Save as Pending Review
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">Naam / Script</th>
                <th className="py-2 px-3">Deity</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {snapshot.allNaams.map((naam) => (
                <tr key={naam.id}>
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold text-slate-900">{naam.title}</div>
                    <div className="font-sanskrit text-slate-600">{naam.devanagari}</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700">{naam.deity}</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        naam.reviewStatus === "reviewed"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : naam.reviewStatus === "unpublished"
                          ? "bg-slate-100 text-slate-600 border border-slate-200"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}
                    >
                      {naam.reviewStatus === "reviewed" ? (
                        <ShieldCheck className="w-3 h-3" />
                      ) : naam.reviewStatus === "unpublished" ? (
                        <EyeOff className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      <span>{naam.reviewStatus}</span>
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 text-right space-x-2 whitespace-nowrap">
                    {naam.reviewStatus !== "reviewed" ? (
                      <button
                        type="button"
                        onClick={() => handleReviewStatusChange(naam, "reviewed")}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                      >
                        Approve &amp; Publish
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleReviewStatusChange(naam, "unpublished")}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 font-medium cursor-pointer"
                      >
                        Unpublish
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Module I: Contextual Funnel Copy Editor (FR-I3) */}
      <form onSubmit={handleSaveFunnelCopy} className="ui-card space-y-4">
        <div className="flex items-center gap-2">
          <Edit3 className="w-4 h-4 text-blue-600" />
          <h3 className="text-base font-bold text-slate-900">
            Panditji Funnel &amp; Milestone Copy Configuration (FR-I3)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Post-108 Round Headline</label>
            <input
              type="text"
              value={copyDraft.roundCompletedHeadline}
              onChange={(e) =>
                setCopyDraft((prev) => ({ ...prev, roundCompletedHeadline: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Zero-Fee Facilitator Disclaimer</label>
            <input
              type="text"
              value={copyDraft.facilitatorDisclaimer}
              onChange={(e) =>
                setCopyDraft((prev) => ({ ...prev, facilitatorDisclaimer: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
            />
          </div>
          <div className="space-y-1 md:col-span-2">
            <label className="font-semibold text-slate-700">Post-108 Round Body Copy</label>
            <textarea
              rows={2}
              value={copyDraft.roundCompletedBody}
              onChange={(e) =>
                setCopyDraft((prev) => ({ ...prev, roundCompletedBody: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
            />
          </div>
        </div>

        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Save Funnel Copy</span>
        </button>
      </form>
    </div>
  );
};
