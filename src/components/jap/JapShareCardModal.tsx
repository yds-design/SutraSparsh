import React, { useEffect, useRef, useState } from "react";
import { X, Download, Share2, Check, Copy } from "lucide-react";
import { ModalPortal } from "../ModalPortal";
import type { JapStreakState, NaamEntry } from "../../types/naamJap";
import type { AppTheme } from "../../types";
import { naamJapService } from "../../services/naam-jap.service";

interface JapShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  naam: NaamEntry;
  streak: JapStreakState;
  roundTarget?: number;
  theme?: AppTheme;
}

export const JapShareCardModal: React.FC<JapShareCardModalProps> = ({
  isOpen,
  onClose,
  naam,
  streak,
  roundTarget = 108,
  theme = "light",
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showStreak, setShowStreak] = useState(true);
  const [showRounds, setShowRounds] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const isLight = theme === "light" || theme === "prism-pulse";

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 720;
    const H = 900;
    canvas.width = W;
    canvas.height = H;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    if (theme === "amethyst") {
      bg.addColorStop(0, "#1A0D2E");
      bg.addColorStop(1, "#0B0614");
    } else if (theme === "light") {
      bg.addColorStop(0, "#FBF7EE");
      bg.addColorStop(1, "#EFE8D6");
    } else {
      bg.addColorStop(0, "#231206");
      bg.addColorStop(1, "#120903");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle sacred border
    const gold = theme === "amethyst" ? "#C084FC" : theme === "light" ? "#B8801F" : "#F59E0B";
    const textPrimary = theme === "light" ? "#1B1740" : "#FDF6E3";
    const textMuted = theme === "light" ? "#55526B" : "#D6C5A5";

    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    // Decorative 108 bead arc at top
    ctx.fillStyle = gold;
    for (let i = 0; i < 27; i++) {
      const a = Math.PI + (i / 26) * Math.PI;
      const bx = W / 2 + Math.cos(a) * 190;
      const by = 210 + Math.sin(a) * 62;
      ctx.beginPath();
      ctx.arc(bx, by, i === 13 ? 5 : 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Header badge
    ctx.fillStyle = gold;
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${roundTarget} NAAM JAP · SADHANA COMPLETE`, W / 2, 118);

    // Devanagari mantra
    ctx.fillStyle = textPrimary;
    ctx.font = "bold 44px serif";
    const words = naam.devanagari.split(" ");
    const lines: string[] = [];
    let currentLine = "";
    for (const w of words) {
      const test = currentLine ? `${currentLine} ${w}` : w;
      if (ctx.measureText(test).width > W - 140 && currentLine) {
        lines.push(currentLine);
        currentLine = w;
      } else {
        currentLine = test;
      }
    }
    if (currentLine) lines.push(currentLine);

    let y = 310;
    for (const line of lines.slice(0, 3)) {
      ctx.fillText(line, W / 2, y);
      y += 58;
    }

    // Transliteration
    ctx.fillStyle = textMuted;
    ctx.font = "italic 22px serif";
    ctx.fillText(naam.transliteration.slice(0, 56), W / 2, y + 18);

    // Stats block
    const statsY = y + 108;
    if (showRounds || showStreak) {
      ctx.fillStyle = theme === "light" ? "rgba(27,23,64,0.06)" : "rgba(255,255,255,0.06)";
      ctx.beginPath();
      ctx.roundRect(96, statsY, W - 192, 130, 24);
      ctx.fill();

      ctx.fillStyle = gold;
      ctx.font = "bold 46px serif";
      const statLine = [
        showRounds ? `${Math.max(1, streak.totalLifetimeRounds)} × ${roundTarget}` : null,
        showStreak ? `${Math.max(1, streak.currentStreak)}d Streak` : null,
      ]
        .filter(Boolean)
        .join("   ·   ");
      ctx.fillText(statLine, W / 2, statsY + 68);

      ctx.fillStyle = textMuted;
      ctx.font = "18px sans-serif";
      ctx.fillText("Daily Mindfulness & Devotion", W / 2, statsY + 106);
    }

    // Footer brand & link
    ctx.fillStyle = textPrimary;
    ctx.font = "bold 26px serif";
    ctx.fillText("SutraSparsh", W / 2, H - 115);

    ctx.fillStyle = textMuted;
    ctx.font = "18px sans-serif";
    ctx.fillText("Free, ad-free Naam Jap · sutrasparsh.com", W / 2, H - 78);
  }, [isOpen, naam, streak, roundTarget, showStreak, showRounds, theme]);

  if (!isOpen) return null;

  const shareText = `Completed ${roundTarget} repetitions of ${naam.title} (${naam.devanagari}) on SutraSparsh.${
    showStreak && streak.currentStreak > 0 ? ` Current streak: ${streak.currentStreak} days.` : ""
  } Practice free & ad-free at https://sutrasparsh.com`;

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    naamJapService.recordShareClicked(naam.id);
    const link = document.createElement("a");
    link.download = `sutrasparsh-108-jap-${naam.deity.toLowerCase()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    naamJapService.recordShareCompleted(naam.id, "download_png");
    setStatusMsg("Completion card saved as PNG.");
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const handleNativeShare = async () => {
    naamJapService.recordShareClicked(naam.id);
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: `108 ${naam.title} — SutraSparsh`,
          text: shareText,
          url: "https://sutrasparsh.com",
        });
        naamJapService.recordShareCompleted(naam.id, "web_share");
        setStatusMsg("Shared successfully.");
        setTimeout(() => setStatusMsg(null), 2500);
        return;
      }
    } catch {
      // User cancelled or Web Share unsupported; fall through to clipboard
    }

    try {
      await navigator.clipboard.writeText(shareText);
      naamJapService.recordShareCompleted(naam.id, "clipboard");
      setStatusMsg("Share text copied to clipboard.");
      setTimeout(() => setStatusMsg(null), 2500);
    } catch {
      setStatusMsg("Use Download PNG to save your card.");
    }
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
        <div
          className={`w-full max-w-md rounded-3xl border p-5 space-y-4 shadow-2xl ${
            isLight
              ? "bg-white border-stone-200 text-stone-900"
              : "bg-stone-900 border-stone-700 text-stone-100"
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="font-serif-sacred text-lg font-bold">Share Completion Card</h3>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Close share modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="rounded-2xl overflow-hidden border border-current/10 bg-black/20 flex justify-center">
            <canvas ref={canvasRef} className="w-full max-w-[280px] h-auto block" />
          </div>

          {/* Privacy toggles for personal details (FR-F3) */}
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showRounds}
                onChange={(e) => setShowRounds(e.target.checked)}
                className="accent-amber-500"
              />
              <span>Show completed rounds</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showStreak}
                onChange={(e) => setShowStreak(e.target.checked)}
                className="accent-amber-500"
              />
              <span>Show streak days</span>
            </label>
          </div>

          {statusMsg && (
            <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-500 text-xs flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleNativeShare}
              className="flex-1 min-h-[44px] px-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {typeof navigator !== "undefined" && "share" in navigator ? (
                <Share2 className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              <span>Share</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className={`flex-1 min-h-[44px] px-4 rounded-2xl border font-semibold text-xs inline-flex items-center justify-center gap-2 cursor-pointer ${
                isLight
                  ? "bg-stone-50 border-stone-200 text-stone-800 hover:border-amber-400"
                  : "bg-white/5 border-white/15 text-stone-100 hover:bg-white/10"
              }`}
            >
              <Download className="w-4 h-4" />
              <span>Download PNG</span>
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
