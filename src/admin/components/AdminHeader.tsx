import React, { useState } from "react";
import {
  Shield,
  UserCheck,
  ChevronDown,
  Activity,
  Bell,
  Search,
  Key,
  LogOut,
  ExternalLink,
  Lock,
} from "lucide-react";
import { adminAuthService } from "../../services/admin-auth.service";
import { isIndianDomain, SUTRASPARSH_DOMAINS } from "../../config/domains";
import type { AdminRole } from "../../types/admin";

interface AdminHeaderProps {
  onToggleAuditDrawer: () => void;
  onOpenQuickSearch: () => void;
  onSwitchToUserApp?: () => void;
  onRoleChanged: () => void;
}

const ROLES_LIST: { role: AdminRole; label: string; desc: string }[] = [
  { role: "SUPER_ADMIN", label: "Super Admin", desc: "Unrestricted platform & security access" },
  { role: "CONTENT_ADMIN", label: "Content Admin", desc: "Corpus editing, approvals & publishing" },
  { role: "IMPORT_ADMIN", label: "Import Admin", desc: "Data ingestion, collectors & reconciliation" },
  { role: "OPERATIONS_ADMIN", label: "Operations Admin", desc: "SRE, telemetry, threats & backups" },
  { role: "MONETIZATION_ADMIN", label: "Monetization Admin", desc: "Subscriptions, billing & 80G seva" },
  { role: "SUPPORT_ADMIN", label: "Support Admin", desc: "User assistance, scholarships & accounts" },
];

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  onToggleAuditDrawer,
  onOpenQuickSearch,
  onSwitchToUserApp,
  onRoleChanged,
}) => {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const authSnapshot = adminAuthService.getAuthSnapshot();
  const currentUser = authSnapshot.currentUser;
  const isSuperAdminBase = authSnapshot.baseRole === "SUPER_ADMIN";

  const getRoleBadge = (role: AdminRole) => {
    switch (role) {
      case "SUPER_ADMIN":
        return {
          label: "SuperAdmin",
          classes: "bg-purple-100 text-purple-900 border-purple-300 shadow-xs font-bold",
          dot: "bg-purple-600",
        };
      case "CONTENT_ADMIN":
        return {
          label: "Editor",
          classes: "bg-blue-100 text-blue-900 border-blue-300 shadow-xs font-bold",
          dot: "bg-blue-600",
        };
      case "OPERATIONS_ADMIN":
        return {
          label: "OpsAdmin",
          classes: "bg-teal-100 text-teal-900 border-teal-300 shadow-xs font-bold",
          dot: "bg-teal-600",
        };
      case "MONETIZATION_ADMIN":
        return {
          label: "MonetizationAdmin",
          classes: "bg-amber-100 text-amber-950 border-amber-300 shadow-xs font-bold",
          dot: "bg-amber-600",
        };
      default:
        return {
          label: "Viewer",
          classes: "bg-slate-100 text-slate-800 border-slate-300 shadow-xs font-bold",
          dot: "bg-slate-500",
        };
    }
  };

  const roleBadge = getRoleBadge(currentUser.role);

  const handleSelectRole = (role: AdminRole) => {
    adminAuthService.switchAdminRole(role);
    setRoleMenuOpen(false);
    onRoleChanged();
  };

  const handleSignOut = async () => {
    await adminAuthService.signOutAdmin();
  };

  const activeHost = typeof window !== "undefined" ? window.location.hostname : "";
  const consumerDomainLabel = isIndianDomain(activeHost)
    ? SUTRASPARSH_DOMAINS.publicIndia
    : SUTRASPARSH_DOMAINS.publicGlobal;

  return (
    <header id="admin-app-header" className="admin-header min-w-0 max-w-full">
      {/* Left: Environment Marker & Fast Overview */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <span
            className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse shrink-0 lg:hidden"
            title="Firebase Secured"
            aria-hidden="true"
          />
          <span className="font-bold text-slate-900 text-xs sm:text-sm tracking-wide whitespace-nowrap">
            <span className="sm:hidden">Admin</span>
            <span className="hidden sm:inline">Platform Gateway</span>
          </span>
          <span className="hidden lg:inline text-slate-400 font-mono text-xs" aria-hidden="true">•</span>
          <span className="hidden lg:inline-flex ui-badge ui-badge-success text-[10px] whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1 inline-block animate-pulse" aria-hidden="true" />
            FIREBASE SECURED
          </span>
        </div>
      </div>

      {/* Right Controls: Compact icon-only below 1024px, full labels on desktop */}
      <div className="flex items-center gap-1 sm:gap-1.5 lg:gap-2 shrink-0 min-w-0">
        {/* User Identity & Current AdminRole Badge */}
        <div
          className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-xl bg-slate-50 border border-slate-200 max-w-[260px]"
          title={`${currentUser.email || currentUser.name} (${roleBadge.label})`}
        >
          <span className="text-xs font-bold text-slate-800 hidden xl:inline max-w-[160px] truncate">
            {currentUser.email || currentUser.name}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] lg:text-xs border whitespace-nowrap ${roleBadge.classes}`}
            title={`Current Admin Role: ${currentUser.role}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${roleBadge.dot}`} aria-hidden="true" />
            <span>{roleBadge.label}</span>
          </span>
        </div>

        {/* Quick Search Button */}
        <button
          type="button"
          onClick={onOpenQuickSearch}
          className="ui-button-secondary min-w-[36px] min-h-[36px] py-1.5 px-2 lg:px-3 text-xs flex items-center justify-center gap-1.5 shrink-0"
          title="Quick Search Command Palette (Ctrl+K)"
          aria-label="Open Command Palette"
        >
          <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
          <span className="text-xs hidden lg:inline whitespace-nowrap">Command Palette</span>
          <kbd className="hidden xl:inline text-[10px] bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-slate-600 font-mono">⌘K</kbd>
        </button>

        {/* RBAC Role Persona Selector Dropdown (Super Admin Only) */}
        {isSuperAdminBase && (
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setRoleMenuOpen(!roleMenuOpen)}
              className="ui-button-secondary min-w-[36px] min-h-[36px] py-1.5 px-2 lg:px-2.5 text-xs flex items-center justify-center gap-1"
              title={`Switch Role Persona (Current: ${roleBadge.label})`}
              aria-label="Switch Admin Role"
              aria-expanded={roleMenuOpen}
            >
              <Shield className="w-3.5 h-3.5 text-blue-600 shrink-0" aria-hidden="true" />
              <span className="font-semibold text-slate-800 hidden lg:inline whitespace-nowrap">Switch Role</span>
              <ChevronDown className="w-3 h-3 text-slate-400 shrink-0 hidden sm:inline" aria-hidden="true" />
            </button>

            {roleMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-1.5rem)] bg-white border border-slate-200 rounded-2xl shadow-xl p-2 z-50 animate-fadeIn space-y-1">
                <div className="px-3 py-1.5 border-b border-slate-100 mb-1">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider font-semibold">
                    RBAC Persona Simulation (M38.5)
                  </span>
                </div>
                {ROLES_LIST.map((item) => {
                  const isSelected = currentUser.role === item.role;
                  return (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => handleSelectRole(item.role)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-all flex flex-col ${
                        isSelected
                          ? "bg-blue-50 text-blue-700 border border-blue-200 font-bold"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{item.label}</span>
                        {isSelected && <UserCheck className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />}
                      </div>
                      <span className="text-[10px] text-slate-400 font-normal">{item.desc}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Audit Log Drawer Trigger */}
        <button
          type="button"
          onClick={onToggleAuditDrawer}
          className="ui-button-secondary min-w-[36px] min-h-[36px] py-1.5 px-2 lg:px-2.5 text-xs flex items-center justify-center gap-1.5 shrink-0"
          title="Open Audit Trails & Activity Stream"
          aria-label="Open Audit Trails"
        >
          <Activity className="w-3.5 h-3.5 text-blue-600 shrink-0" aria-hidden="true" />
          <span className="hidden lg:inline text-xs whitespace-nowrap">Audit</span>
        </button>

        {/* Sign Out of Firebase Admin Session */}
        <button
          type="button"
          onClick={handleSignOut}
          className="ui-button-secondary min-w-[36px] min-h-[36px] py-1.5 px-2 lg:px-2.5 text-xs flex items-center justify-center gap-1.5 text-rose-700 hover:bg-rose-50 hover:border-rose-200 shrink-0"
          title="Sign out of Admin Portal"
          aria-label="Sign out of Admin Portal"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden lg:inline text-xs font-semibold whitespace-nowrap">Sign Out</span>
        </button>

        {/* Switch to Consumer Web App (Host-Aware) */}
        {onSwitchToUserApp && (
          <button
            type="button"
            onClick={onSwitchToUserApp}
            className="ui-button min-w-[36px] min-h-[36px] py-1.5 px-2 sm:px-3 text-xs flex items-center justify-center gap-1.5 shadow-xs shrink-0"
            title={`Switch back to ${consumerDomainLabel} User Experience`}
            aria-label={`Open ${consumerDomainLabel}`}
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline font-semibold whitespace-nowrap">{consumerDomainLabel}</span>
          </button>
        )}
      </div>
    </header>
  );
};
