import React, { useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  LogOut,
  RefreshCw,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  UserCheck,
} from "lucide-react";
import { adminAuthService, type AdminAuthSnapshot } from "../../services/admin-auth.service";
import { getClientBootstrapAllowlist } from "../../config/admin-allowlist";

interface AdminLoginGateProps {
  snapshot: AdminAuthSnapshot;
  onSwitchToUserApp?: () => void;
}

export const AdminLoginGate: React.FC<AdminLoginGateProps> = ({
  snapshot,
  onSwitchToUserApp,
}) => {
  const [signingIn, setSigningIn] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [showSetupChecklist, setShowSetupChecklist] = useState(false);

  const isInIframe = typeof window !== "undefined" && window.self !== window.top;
  const currentUrl = typeof window !== "undefined" ? window.location.href : "https://admin.sutrasparsh.com";
  const currentHost = typeof window !== "undefined" ? window.location.hostname : "admin.sutrasparsh.com";
  const currentPath = typeof window !== "undefined" ? window.location.pathname : "/admin";

  const combinedError = localError || snapshot.error;
  const bootstrapAdmins = getClientBootstrapAllowlist(import.meta.env.VITE_ADMIN_ALLOWED_EMAILS);

  const handleGoogleSignIn = async () => {
    setLocalError(null);
    setSigningIn(true);
    try {
      await adminAuthService.signInWithFirebaseGoogle();
    } catch (err: any) {
      setLocalError(err?.message || "Failed to complete Firebase Google Sign-In.");
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setLocalError(null);
    await adminAuthService.signOutAdmin();
  };

  const isLoading = snapshot.status === "initializing" || snapshot.status === "verifying";

  return (
    <div
      className="min-h-screen bg-slate-50 text-slate-900 flex flex-col items-center justify-center p-6"
      data-theme="admin"
    >
      <div className="max-w-lg w-full bg-white border border-slate-200 rounded-3xl shadow-xl overflow-hidden">
        {/* Top Gateway Banner */}
        <div className="bg-slate-900 text-white px-7 py-6 flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-400 flex items-center justify-center font-serif-sacred text-xl font-bold">
              ॐ
            </div>
            <div>
              <h1 className="font-bold text-base tracking-tight text-white">
                SutraSparsh Admin Gateway
              </h1>
              <p className="text-xs text-slate-300">
                Restricted Operations Console • Firebase Auth
              </p>
            </div>
          </div>
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
            <Lock className="w-3 h-3 mr-1" />
            ALLOWLISTED
          </span>
        </div>

        {/* Body */}
        <div className="p-7 space-y-5">
          {/* Active Entry Endpoint Info */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-600">
            <span>
              Host: <strong className="text-slate-900">{currentHost}{currentPath === "/admin" ? "/admin" : ""}</strong>
            </span>
            <span>
              Project: <strong className="text-blue-700">sutrasparsh-17a55</strong>
            </span>
          </div>

          {/* Embedded Frame Warning */}
          {isInIframe && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-3">
              <div className="flex items-start space-x-2">
                <ExternalLink className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  Embedded preview detected: Google OAuth popups may be blocked by browser frame policies. Open this admin URL in a dedicated tab if needed.
                </span>
              </div>
              <a
                href={currentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold text-[11px] shrink-0 transition-colors"
              >
                Open Tab ↗
              </a>
            </div>
          )}

          {/* Loading / Verifying State */}
          {isLoading ? (
            <div className="py-10 flex flex-col items-center justify-center text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-900">
                  {snapshot.status === "verifying"
                    ? "Verifying Admin Authorization..."
                    : "Connecting to Firebase Authentication..."}
                </p>
                {snapshot.firebaseUser?.email && (
                  <p className="text-xs text-slate-500 font-mono">
                    Checking allowlist for {snapshot.firebaseUser.email}
                  </p>
                )}
              </div>
            </div>
          ) : snapshot.status === "unauthorized" && snapshot.firebaseUser ? (
            /* Unauthorized Signed-In User Screen */
            <div className="space-y-4">
              <div
                role="alert"
                className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 space-y-2.5"
              >
                <div className="flex items-start space-x-2.5">
                  <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h2 className="text-sm font-bold text-rose-950">
                      Access Denied — User Not Authorized
                    </h2>
                    <p className="text-xs leading-relaxed text-rose-800">
                      {combinedError ||
                        "Your Firebase account is authenticated, but it is not permitted to access the SutraSparsh Admin Console."}
                    </p>
                  </div>
                </div>

                <div className="mt-2 p-3 rounded-xl bg-white/80 border border-rose-200 text-[11px] font-mono space-y-1 text-slate-700">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Signed-in Email:</span>
                    <span className="font-bold text-slate-900 truncate">{snapshot.firebaseUser.email || "—"}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Email Verified:</span>
                    <span className={snapshot.firebaseUser.emailVerified ? "text-emerald-700 font-semibold" : "text-rose-700 font-semibold"}>
                      {snapshot.firebaseUser.emailVerified ? "Yes" : "No (Verification Required)"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Firebase UID:</span>
                    <span className="truncate max-w-[230px]" title={snapshot.firebaseUser.uid}>
                      {snapshot.firebaseUser.uid}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={signingIn}
                  className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center justify-center space-x-2 transition-colors cursor-pointer"
                >
                  {signingIn ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <UserCheck className="w-4 h-4" />
                      <span>Switch Google Account</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center space-x-2 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            /* Unauthenticated Sign-In Prompt */
            <div className="space-y-4">
              {combinedError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-2"
                >
                  <div className="flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{combinedError}</span>
                  </div>
                  {(combinedError.includes("popup") ||
                    combinedError.includes("closed") ||
                    combinedError.includes("blocked")) && (
                    <div className="pt-1 flex flex-wrap gap-2">
                      <a
                        href={currentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center space-x-1 px-3 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Open in Dedicated Tab ↗</span>
                      </a>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <h2 className="text-base font-bold text-slate-900">
                  Authorized Operator Sign In
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Sign in with your verified Google account via Firebase Authentication. Access is verified server-side against the SutraSparsh authorized administrator roster.
                </p>
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                className="w-full py-3.5 px-5 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-bold text-sm flex items-center justify-center space-x-3 shadow-sm transition-all cursor-pointer disabled:opacity-60"
              >
                {signingIn ? (
                  <RefreshCw className="w-5 h-5 text-blue-600 animate-spin" />
                ) : (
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
                )}
                <span>
                  {signingIn ? "Completing Firebase Sign-In..." : "Sign in with Google (Firebase Auth)"}
                </span>
              </button>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Pre-authorized Primary Owners</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {bootstrapAdmins.map((entry) => (
                    <span
                      key={entry.email}
                      className="inline-flex items-center px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-mono text-slate-700"
                    >
                      <CheckCircle2 className="w-3 h-3 text-emerald-600 mr-1" />
                      {entry.email}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Expandable Firebase Console Checklist */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowSetupChecklist((prev) => !prev)}
              className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
            >
              <span>Firebase Console & Domain Checklist</span>
              {showSetupChecklist ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              )}
            </button>
            {showSetupChecklist && (
              <div className="p-3.5 bg-white border-t border-slate-200 text-[11px] text-slate-600 space-y-2 leading-relaxed">
                <p>
                  <strong>1. Authorized Domains:</strong> Under{" "}
                  <em>Firebase Console → Authentication → Settings → Authorized domains</em>, ensure{" "}
                  <code className="px-1 py-0.5 rounded bg-slate-100 text-slate-900">localhost</code>,{" "}
                  <code className="px-1 py-0.5 rounded bg-slate-100 text-slate-900">admin.sutrasparsh.com</code>, and{" "}
                  <code className="px-1 py-0.5 rounded bg-slate-100 text-slate-900">{currentHost}</code> are listed.
                </p>
                <p>
                  <strong>2. Managing Specific Users:</strong> Sign in as a primary owner and open{" "}
                  <em>Settings → Authorized Firebase Admin Users</em> to grant or revoke specific operator emails and roles, or add their Firebase UID in Firestore under{" "}
                  <code className="px-1 py-0.5 rounded bg-slate-100 text-slate-900">/admins/&lt;uid&gt;</code>.
                </p>
              </div>
            )}
          </div>

          {/* Return to Public App */}
          {onSwitchToUserApp && (
            <div className="pt-1 flex justify-center">
              <button
                type="button"
                onClick={onSwitchToUserApp}
                className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to SutraSparsh Public Sanctuary</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
