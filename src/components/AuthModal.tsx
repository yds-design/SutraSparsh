import React, { useState, useEffect } from "react";
import {
  X,
  Mail,
  Lock,
  User,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Shield,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Globe,
  Compass,
  ExternalLink,
  Zap,
} from "lucide-react";
import { authService, type SeekerUser } from "../services/auth.service";
import { soundEngine } from "../utils/audio";
import { ModalPortal } from "./ModalPortal";
import { FestiveToranBackdrop } from "./FestiveToranBackdrop";
import type { AppTheme } from "../types";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme?: AppTheme;
  onOpenPrivacyPolicy?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  theme = "sandstone",
  onOpenPrivacyPolicy,
}) => {
  const [currentUser, setCurrentUser] = useState<SeekerUser | null>(() =>
    authService.getCurrentUser()
  );
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [traditionFocus, setTraditionFocus] = useState("Advaita Vedanta & Raja Yoga");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [showConfigDetails, setShowConfigDetails] = useState(false);

  useEffect(() => {
    const unsub = authService.subscribe((user) => {
      setCurrentUser(user);
    });
    return unsub;
  }, []);

  if (!isOpen) return null;

  const isLight = theme === "light";

  const modalBg = "var(--pc-card)";
  const modalBorder = "var(--pc-edge)";
  const textColor = "var(--pc-ink)";

  const isInIframe = typeof window !== "undefined" && window.self !== window.top;
  const currentAppUrl = typeof window !== "undefined" ? window.location.href : "https://sutrasparsh.com";
  const currentHost = typeof window !== "undefined" ? window.location.hostname : "sutrasparsh.com";

  const handleInstantSeekerSignIn = async (userEmail = "vishal.kr.gupta@gmail.com") => {
    setErrorMsg(null);
    setLoading(true);
    try {
      soundEngine.playTempleBell(261.63);
      await authService.signInWithEmail(userEmail);
      setSuccessMsg(`Welcome, Sādhaka! Signed in as ${userEmail}.`);
      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 1000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to complete instant sign-in.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      soundEngine.playTempleBell(261.63);
      await authService.signInWithGoogle();
      setSuccessMsg("Signed in successfully via Google Account.");
      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 1000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to sign in via Google.");
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !email.includes("@")) {
      setErrorMsg("Please enter a valid personal email address.");
      return;
    }

    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      soundEngine.playTempleBell(293.66);
      if (authMode === "signup") {
        await authService.registerWithEmail(
          email.trim(),
          password,
          displayName.trim(),
          traditionFocus
        );
        setSuccessMsg("Sacred seeker account created! Welcome to SutraSparsh.");
      } else {
        await authService.signInWithEmail(email.trim(), password);
        setSuccessMsg("Signed in successfully with your personal email.");
      }
      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 1000);
    } catch (err: any) {
      setErrorMsg(err.message || "Authentication error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignOff = async () => {
    setLoading(true);
    soundEngine.playTempleBell(220);
    try {
      await authService.signOut();
      setSuccessMsg("Signed off from SutraSparsh session.");
      setTimeout(() => {
        setSuccessMsg(null);
      }, 1200);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto overscroll-contain animate-fadeIn backdrop-blur-md p-0 sm:p-4 md:p-6 pb-24 sm:pb-8"
        style={{
          backgroundColor: isLight ? "rgba(30, 26, 54, 0.52)" : "rgba(11, 8, 18, 0.8)",
        }}
        onClick={onClose}
      >
        <div
          className="pc-unfold-arch w-full max-w-full sm:max-w-md min-h-dvh sm:min-h-0 sm:my-auto rounded-none sm:rounded-[30px] border-2 overflow-hidden relative transition-all flex flex-col justify-between sm:justify-start shadow-[0_10px_0_var(--pc-edge),0_24px_48px_rgba(0,0,0,0.3)]"
          style={{
            backgroundColor: modalBg,
            borderColor: modalBorder,
            color: textColor,
          }}
          onClick={(e) => e.stopPropagation()}
        >
        {/* Consistent Festive Toran Paper-Cut Header */}
        <div className="pc-toran-modal-header">
          <FestiveToranBackdrop variant="modal" isDarkMood={!isLight} />
          <div className="pc-toran-navbar-overlay px-6 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-11 h-12 rounded-t-[20px] rounded-b-xl bg-[var(--pc-saf)] text-[#2a1305] border-2 border-white/85 shadow-[0_3px_0_var(--pc-saf-edge)] flex items-center justify-center text-xl font-bold pc-deva shrink-0">
                ॐ
              </div>
              <div className="min-w-0">
                <h3 id="auth-modal-title" className="pc-display text-lg font-extrabold text-[var(--pc-ink)] truncate">
                  {currentUser ? "Sādhaka Account" : "Sacred Seeker Sign In"}
                </h3>
                <p className="text-[11px] font-medium text-[var(--pc-ink-soft)] truncate">
                  {currentUser
                    ? "Manage spiritual profile & sync"
                    : "Sync daily sadhana across all devices"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Sign In"
              className="pc-toran-control w-9 h-9 rounded-full flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Notifications */}
        {errorMsg && (
          <div
            className="mx-6 mt-4 p-3.5 rounded-2xl border-2 text-xs space-y-2.5"
            style={{
              backgroundColor: "var(--pc-p2)",
              borderColor: "var(--pc-sin)",
              color: "var(--pc-ink)",
            }}
          >
            <div className="flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-[var(--pc-sin)] shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">
                <span>{errorMsg}</span>
              </div>
            </div>

            {/* Smart Recovery Actions for Popup / Iframe blockages */}
            {(errorMsg.includes("closed") ||
              errorMsg.includes("popup") ||
              errorMsg.includes("blocked") ||
              isInIframe) && (
              <div className="pt-2 border-t border-dashed border-[var(--pc-edge)] flex flex-wrap items-center gap-2">
                <a
                  href={currentAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pc-chip px-3 py-1.5 font-bold text-[11px] flex items-center space-x-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[var(--pc-saf)]" />
                  <span>Open in Dedicated Tab ↗</span>
                </a>

                <button
                  type="button"
                  onClick={() => handleInstantSeekerSignIn("vishal.kr.gupta@gmail.com")}
                  className="pc-btn px-3 py-1.5 font-bold text-[11px] flex items-center space-x-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Instant Seeker Sign-In</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleGoogleSignIn()}
                  className="pc-chip px-2.5 py-1.5 text-[11px] font-bold cursor-pointer"
                >
                  Retry SSO
                </button>
              </div>
            )}
          </div>
        )}

        {successMsg && (
          <div
            className="mx-6 mt-4 p-3 rounded-2xl border-2 text-xs flex items-center space-x-2 font-semibold"
            style={{
              backgroundColor: "var(--pc-p2)",
              borderColor: "var(--pc-teal)",
              color: "var(--pc-teal)",
            }}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* BODY: SIGNED-IN SCREEN (SIGN OFF OPTION) */}
        {currentUser ? (
          <div className="p-6 space-y-5">
            <div
              className="p-4 rounded-2xl border space-y-3"
              style={{
                backgroundColor: isLight ? "#FAF6EE" : "rgba(255,255,255,0.03)",
                borderColor: isLight ? "#E6D7C3" : "rgba(255,255,255,0.08)",
              }}
            >
              <div className="flex items-center space-x-3.5">
                <div
                  className="w-12 h-12 rounded-t-[20px] rounded-b-xl border-2 flex items-center justify-center font-bold text-lg shadow-[0_3px_0_rgba(30,26,54,0.2)]"
                  style={{
                    backgroundColor: "var(--pc-saf)",
                    borderColor: "var(--pc-saf-edge)",
                    color: "#fff",
                  }}
                >
                  {(currentUser.displayName || currentUser.email || "S").charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <span className="font-serif-sacred font-bold text-sm truncate">
                      {currentUser.displayName || currentUser.email || "Sādhaka"}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      Active
                    </span>
                  </div>
                  <div className="text-xs opacity-75 truncate">{currentUser.email}</div>
                  <div className="text-[11px] text-amber-500 mt-0.5 flex items-center space-x-1">
                    <Sparkles className="w-3 h-3" />
                    <span>{currentUser.spiritualTitle || "Sādhaka (साधक)"}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-dashed border-stone-700/40 text-[11px] space-y-1 opacity-80">
                <div className="flex justify-between">
                  <span>Sign-in Provider:</span>
                  <span className="font-mono capitalize font-semibold text-amber-400">
                    {currentUser.provider === "google" ? "Gmail / Google" : "Personal Email ID"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Focus Tradition:</span>
                  <span className="font-semibold">{currentUser.traditionFocus}</span>
                </div>
              </div>
            </div>

            {/* Cloud Sync Benefits */}
            <div className="text-xs space-y-2 text-stone-400">
              <div className="flex items-center space-x-2 text-amber-400 font-semibold">
                <Shield className="w-4 h-4" />
                <span>Encrypted Sanctuary Cloud Sync</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Your bookmarks, reading streak, reflections, and audio playback bookmarks are
                automatically protected and synced to this account.
              </p>
            </div>

            {/* Sign Off Action Button */}
            <div className="pt-2 space-y-2">
              <button
                onClick={handleSignOff}
                disabled={loading}
                className="pc-chip w-full py-3 px-4 font-bold text-xs flex items-center justify-center space-x-2 cursor-pointer"
                style={{ color: "var(--pc-sin)", borderColor: "var(--pc-sin)" }}
              >
                {loading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <LogOut className="w-4 h-4" />
                    <span>Sign Off (साधना विश्राम)</span>
                  </>
                )}
              </button>

              <button
                onClick={onClose}
                className="w-full py-2.5 rounded-xl text-xs opacity-80 hover:opacity-100 transition-colors"
              >
                Return to Reading
              </button>
            </div>
          </div>
        ) : (
          /* BODY: SIGN IN / SIGN UP SCREEN */
          <div className="p-6 space-y-5">
            {/* 1. Google / Gmail Sign In & Instant Seeker */}
            <div className="space-y-2.5">
              {/* If in iframe, provide proactive notice with 1-click open tab */}
              {isInIframe && (
                <div
                  className="p-2.5 rounded-xl border flex items-center justify-between text-[11px] space-x-2"
                  style={{
                    backgroundColor: isLight ? "#FFFBEB" : "rgba(245, 158, 11, 0.08)",
                    borderColor: isLight ? "#FDE68A" : "rgba(245, 158, 11, 0.25)",
                    color: isLight ? "#92400E" : "#FDE68A",
                  }}
                >
                  <div className="flex items-center space-x-2 min-w-0">
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                    <span className="leading-tight">
                      Embedded preview: If Google popup closes, open in a dedicated tab.
                    </span>
                  </div>
                  <a
                    href={currentAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold underline hover:opacity-80 shrink-0 text-amber-600 dark:text-amber-400 cursor-pointer"
                  >
                    Open Tab ↗
                  </a>
                </div>
              )}

              <button
                type="button"
                onClick={() => handleGoogleSignIn()}
                disabled={loading}
                className="pc-btn-secondary w-full py-3 px-4 flex items-center justify-center space-x-3 text-xs font-extrabold cursor-pointer"
              >
                {/* Official Google G Logo */}
                <svg aria-hidden="true" className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <div className="flex flex-col items-start text-left">
                  <span className="font-extrabold text-xs">Continue with Google Account</span>
                  <span className="text-[10px] opacity-75 font-mono">Single Sign-On (SSO) • Gmail / Workspace</span>
                </div>
              </button>

              {/* Instant One-Click Seeker Sign-In */}
              <button
                type="button"
                onClick={() => handleInstantSeekerSignIn("vishal.kr.gupta@gmail.com")}
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-2xl border-2 border-[#f2a33a]/60 bg-[#f2a33a]/15 hover:bg-[#f2a33a]/25 text-[var(--pc-ink)] flex items-center justify-center space-x-2 text-xs font-extrabold transition-all shadow-[0_3px_0_var(--pc-edge)] cursor-pointer active:translate-y-0.5"
              >
                <Zap className="w-4 h-4 text-[#c66b14] fill-[#f2a33a]/40" style={{ color: isLight ? "#c66b14" : "#f2a33a" }} />
                <span>Instant Seeker Sign-In (vishal.kr.gupta@gmail.com)</span>
              </button>

              {/* SSO Configuration Status Badge & Quick Info */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowConfigDetails((prev) => !prev)}
                  className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl border border-dashed text-[10.5px] opacity-80 hover:opacity-100 transition-opacity"
                  style={{
                    borderColor: isLight ? "#D8C7B0" : "rgba(255,255,255,0.15)",
                    backgroundColor: isLight ? "#FAF4EC" : "rgba(255,255,255,0.03)",
                  }}
                >
                  <span className="flex items-center space-x-1.5">
                    <span className="w-2 h-2 rounded-full bg-[var(--pc-teal)]" />
                    <span>Firebase Google SSO: <strong>sutrasparsh-17a55</strong></span>
                  </span>
                  <span className="text-[10px] text-amber-500 font-mono">
                    {showConfigDetails ? "Hide Details ▲" : "OAuth Config ▼"}
                  </span>
                </button>

                {showConfigDetails && (
                  <div
                    className="mt-2 p-3 rounded-xl border text-[11px] font-mono space-y-1.5 animate-fadeIn"
                    style={{
                      backgroundColor: isLight ? "#F5ECE1" : "rgba(0,0,0,0.35)",
                      borderColor: isLight ? "#E2D3BE" : "rgba(255,255,255,0.1)",
                    }}
                  >
                    <div className="flex justify-between">
                      <span className="opacity-70">Project:</span>
                      <span className="font-semibold text-amber-500">sutrasparsh-17a55</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="opacity-70">Client ID:</span>
                      <span className="truncate max-w-[200px]" title="805535850231-tlainhshod83bkpakigt3qj46p3ohpvc.apps.googleusercontent.com">
                        805535850231...apps.googleusercontent.com
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="opacity-70">Android Package:</span>
                      <span>com.yds.sutrasparsh</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="opacity-70">Auth Domain:</span>
                      <span>sutrasparsh-17a55.firebaseapp.com</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="opacity-70">Current Host:</span>
                      <span className="truncate max-w-[200px]" title={currentHost}>{currentHost}</span>
                    </div>
                    <p className="text-[10px] font-sans opacity-80 pt-1 border-t border-white/10">
                      💡 <strong>Firebase Console Checklist:</strong> (1) Enable <em>Google</em> under <strong>Authentication → Sign-in method</strong>. (2) Add <code>{currentHost}</code> under <strong>Authentication → Settings → Authorized domains</strong>. (3) If running inside an embedded preview iframe, click <strong>Open Tab ↗</strong> so cross-origin OAuth popups aren&apos;t blocked by browser framing rules.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Divider */}
            <div className="relative flex items-center justify-center">
              <div
                className="w-full border-t"
                style={{ borderColor: isLight ? "#E6D7C3" : "rgba(255,255,255,0.1)" }}
              />
              <span
                className="px-3 text-[11px] uppercase tracking-wider relative font-semibold opacity-60"
                style={{ backgroundColor: modalBg }}
              >
                or personal email
              </span>
            </div>

            {/* Sub Tabs: Sign In vs Sign Up */}
            <div className="flex rounded-2xl p-1 border-2 border-[var(--pc-edge)] bg-[var(--pc-paper)] text-xs">
              <button
                type="button"
                onClick={() => setAuthMode("signin")}
                className={`flex-1 py-2 rounded-xl font-extrabold transition-all cursor-pointer ${
                  authMode === "signin"
                    ? "bg-[#f2a33a] text-[#1e1a36] shadow-[0_2px_0_#c66b14]"
                    : "text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthMode("signup")}
                className={`flex-1 py-2 rounded-xl font-extrabold transition-all cursor-pointer ${
                  authMode === "signup"
                    ? "bg-[#f2a33a] text-[#1e1a36] shadow-[0_2px_0_#c66b14]"
                    : "text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)]"
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleEmailAuth} className="space-y-3 text-xs">
              {authMode === "signup" && (
                <div>
                  <label className="block text-[11px] font-semibold opacity-80 mb-1">
                    Your Name / Spiritual Name
                  </label>
                  <div
                    className="flex items-center space-x-2 px-3 py-2.5 rounded-xl border"
                    style={{
                      backgroundColor: isLight ? "#FFFFFF" : "rgba(255,255,255,0.05)",
                      borderColor: isLight ? "#D8C7B0" : "rgba(255,255,255,0.12)",
                    }}
                  >
                    <User className="w-4 h-4 opacity-50" />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Vishal Kumar"
                      className="flex-1 bg-transparent outline-none text-xs"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold opacity-80 mb-1">
                  Personal Email Address
                </label>
                <div
                  className="flex items-center space-x-2 px-3 py-2.5 rounded-xl border"
                  style={{
                    backgroundColor: isLight ? "#FFFFFF" : "rgba(255,255,255,0.05)",
                    borderColor: isLight ? "#D8C7B0" : "rgba(255,255,255,0.12)",
                  }}
                >
                  <Mail className="w-4 h-4 opacity-50" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seeker@sutrasparsh.com"
                    required
                    className="flex-1 bg-transparent outline-none text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold opacity-80 mb-1">
                  Password
                </label>
                <div
                  className="flex items-center space-x-2 px-3 py-2.5 rounded-xl border"
                  style={{
                    backgroundColor: isLight ? "#FFFFFF" : "rgba(255,255,255,0.05)",
                    borderColor: isLight ? "#D8C7B0" : "rgba(255,255,255,0.12)",
                  }}
                >
                  <Lock className="w-4 h-4 opacity-50" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="flex-1 bg-transparent outline-none text-xs"
                  />
                </div>
              </div>

              {authMode === "signup" && (
                <div>
                  <label className="block text-[11px] font-semibold opacity-80 mb-1">
                    Primary Spiritual Focus
                  </label>
                  <select
                    value={traditionFocus}
                    onChange={(e) => setTraditionFocus(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border text-xs bg-transparent outline-none"
                    style={{
                      borderColor: isLight ? "#D8C7B0" : "rgba(255,255,255,0.12)",
                      backgroundColor: isLight ? "#FFFFFF" : "#1C120B",
                    }}
                  >
                    <option value="Advaita Vedanta & Raja Yoga">Advaita Vedanta & Raja Yoga</option>
                    <option value="Bhagavad Gita Study">Bhagavad Gita Study</option>
                    <option value="Patanjali Yoga Sutras">Patanjali Yoga Sutras</option>
                    <option value="Upanishadic Contemplation">Upanishadic Contemplation</option>
                    <option value="Daily Sādhana & Chanting">Daily Sādhana & Chanting</option>
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="pc-btn w-full mt-2 py-3 text-xs flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>{authMode === "signup" ? "Begin Sādhana Journey" : "Sign In to Sanctuary"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Legal Links footer */}
            <div className="pt-2 text-center text-[10.5px] opacity-70">
              By signing in, you agree to SutraSparsh{" "}
              <button
                type="button"
                onClick={onOpenPrivacyPolicy}
                className="underline hover:text-amber-400 cursor-pointer"
              >
                Privacy Policy
              </button>{" "}
              & Terms.
            </div>
          </div>
        )}
      </div>
    </div>
    </ModalPortal>
  );
};
