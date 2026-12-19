import React, { useState, useId, useRef, useEffect } from "react";
import { ChevronDown, ChevronRight, Star, MessageSquarePlus } from "lucide-react";
import type { PanditProfile } from "../../types/pandit";
import { PanditTrustBadges } from "./PanditTrustBadges";
import {
  createWhatsAppDeepLink,
  triggerWhatsAppConnect,
  formatWhatsAppPhoneNumber,
} from "../../utils/whatsapp-deep-link";
import { type AppTheme } from "../../types";

export interface PanditProfileCardProps {
  pandit: PanditProfile;
  theme?: AppTheme;
  onOpenDetails?: (pandit: PanditProfile) => void;
  onOpenReviews?: (pandit: PanditProfile) => void;
  onOpenWriteReview?: (pandit: PanditProfile) => void;
  onNotify?: (message: string) => void;
  defaultRitualId?: string;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  defaultExpanded?: boolean;
}

export const PanditProfileCard: React.FC<PanditProfileCardProps> = ({
  pandit,
  theme = "light",
  onOpenDetails,
  onOpenReviews,
  onOpenWriteReview,
  onNotify,
  defaultRitualId,
  isExpanded,
  onToggleExpand,
  defaultExpanded = false,
}) => {
  const archGradId = useId().replace(/:/g, "");
  const copyResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [copied, setCopied] = useState(false);
  const [internalExpanded, setInternalExpanded] = useState<boolean>(defaultExpanded);

  const expanded = isExpanded !== undefined ? isExpanded : internalExpanded;

  const handleToggleExpand = () => {
    if (onToggleExpand) {
      onToggleExpand();
    } else {
      setInternalExpanded((prev) => !prev);
    }
  };

  // Selected ritual for devotee direct inquiry
  const [selectedRitualId, setSelectedRitualId] = useState<string>(() => {
    if (defaultRitualId && pandit.rituals.some((r) => r.id === defaultRitualId)) {
      return defaultRitualId;
    }
    return pandit.rituals[0]?.id || "general";
  });

  useEffect(() => {
    return () => {
      if (copyResetRef.current) clearTimeout(copyResetRef.current);
    };
  }, []);

  const selectedRitual =
    pandit.rituals.find((r) => r.id === selectedRitualId) ||
    pandit.rituals[0] || {
      id: "general",
      name: "Vedic Puja Consultation",
      duration: "2 hours",
      description: "Consultation and planning for home or temple rituals",
    };

  // WhatsApp deep-link generation
  const whatsAppInfo = createWhatsAppDeepLink({
    phone: pandit.phone,
    panditName: pandit.name,
    ritualName: selectedRitual.name,
  });

  const handleWhatsAppClick = (e: React.MouseEvent) => {
    e.preventDefault();
    onNotify?.(`Opening WhatsApp with your pre-filled inquiry to ${pandit.name}...`);
    triggerWhatsAppConnect({
      phone: pandit.phone,
      panditName: pandit.name,
      ritualName: selectedRitual.name,
    });
  };

  const handleCopyInquiry = async () => {
    const text = whatsAppInfo.rawMessage;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error("Clipboard API unavailable");
      }
    } catch {
      // iFrame-safe textarea fallback
      const tempInput = document.createElement("textarea");
      tempInput.value = text;
      tempInput.style.position = "fixed";
      tempInput.style.opacity = "0";
      document.body.appendChild(tempInput);
      tempInput.select();
      try {
        document.execCommand("copy");
      } catch {
        // ignore fallback failure
      }
      document.body.removeChild(tempInput);
    }

    setCopied(true);
    onNotify?.("WhatsApp inquiry message copied to clipboard!");
    if (copyResetRef.current) clearTimeout(copyResetRef.current);
    copyResetRef.current = setTimeout(() => setCopied(false), 2200);
  };

  // Avatar monogram initials
  const initials = (pandit?.name || "Pandit")
    .replace(/^Pandit\s+|^Acharya\s+|^Pt\.?\s+|^Vidwan\s+|^Vidvān\s+/i, "")
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const reviewCount = pandit.reviewCount ?? 0;
  const detailsPanelId = `pandit-details-${pandit.id}`;

  return (
    <article
      className="pandit-profile-card pc-card vc-card-stack flex flex-col"
      data-expanded={expanded ? "true" : "false"}
      aria-label={`Priest profile for ${pandit.name}`}
    >
      {/* ════════════ SHEET 1 (s1): Header, Temple Arch Mandala Avatar & Expand Toggle ════════════ */}
      <header
        className={`vc-sheet vc-s1 ${expanded ? "" : "vc-card-header-compact"}`}
      >
        <div
          className="vc-paper vc-card-header-toggle"
          onClick={handleToggleExpand}
        >
          <div className="flex items-start gap-3 sm:gap-3.5">
            {/* Temple Arch Mandala Avatar + Offset Terracotta Shadow Cutout */}
            <div className="vc-arch-avatar" aria-hidden="true">
              <div className="vc-arch-shadow-cutout" />
              <svg className="vc-arch-front-svg" viewBox="0 0 86 96" fill="none">
                <defs>
                  <linearGradient
                    id={`saffronArchGrad-${archGradId}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="96"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#F7B856" />
                    <stop offset="100%" stopColor="#DF912E" />
                  </linearGradient>
                </defs>
                {/* Outer Pointed Temple Arch */}
                <path
                  d="M43 2C22 14 6 31 6 52V88C6 92.4 9.6 96 14 96H72C76.4 96 80 92.4 80 88V52C80 31 64 14 43 2Z"
                  fill={`url(#saffronArchGrad-${archGradId})`}
                  stroke="#FFF8EA"
                  strokeWidth="2"
                />
                {/* Inner Recessed Arch Trim */}
                <path
                  d="M43 10C26 20 13 34 13 53V87C13 88.7 14.3 90 16 90H70C71.7 90 73 88.7 73 87V53C73 34 60 20 43 10Z"
                  fill="#ECA03B"
                  stroke="#9C570A"
                  strokeWidth="1"
                  strokeOpacity="0.35"
                />
                {/* Lotus Mandala Concentric Rings */}
                <circle
                  cx="43"
                  cy="54"
                  r="22"
                  stroke="#FFF8EA"
                  strokeWidth="1.2"
                  strokeDasharray="3 2.5"
                  opacity="0.78"
                />
                <circle
                  cx="43"
                  cy="54"
                  r="16.5"
                  fill="#E2932D"
                  stroke="#8F4E08"
                  strokeWidth="1"
                  strokeOpacity="0.34"
                />
                {/* Bold Fraunces Serif Monogram */}
                <text
                  x="43"
                  y="61"
                  textAnchor="middle"
                  fontFamily="'Fraunces', Georgia, serif"
                  fontWeight="900"
                  fontSize="21"
                  fill="#FFF8EA"
                >
                  {initials || "ॐ"}
                </text>
              </svg>

              {/* Overlapping Scalloped Green Verified Seal */}
              <svg
                className="vc-verified-seal"
                viewBox="0 0 28 28"
                fill="none"
                aria-label={pandit.isAvailable ? "Verified & Available Scholar" : "Verified Scholar"}
              >
                <path
                  d="M14 1.5L17 3.5L20.6 3.2L22.2 6.5L25.5 8.1L25.2 11.7L27.2 14.7L25.2 17.7L25.5 21.3L22.2 22.9L20.6 26.2L17 25.9L14 27.9L11 25.9L7.4 26.2L5.8 22.9L2.5 21.3L2.8 17.7L0.8 14.7L2.8 11.7L2.5 8.1L5.8 6.5L7.4 3.2L11 3.5L14 1.5Z"
                  fill={pandit.isAvailable ? "#3d9150" : "#7a6a58"}
                  stroke="#fff8ea"
                  strokeWidth="1.8"
                />
                <path
                  d="M9.5 14.8L12.5 17.8L18.8 11.5"
                  stroke="#ffffff"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Header Identity, Role Subtitle, Toggle Button & Compact Summary */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <h3 className={`pc-display vc-title break-words ${expanded ? "" : "!text-[1.06rem] sm:!text-[1.14rem]"}`}>
                      {pandit.name}
                    </h3>
                    {expanded && pandit.sanskritName && (
                      <span className="vc-deva whitespace-nowrap" lang="sa">
                        ({pandit.sanskritName})
                      </span>
                    )}
                  </div>

                  {/* Role Subtitle */}
                  <p className={`vc-role line-clamp-1 ${expanded ? "" : "!text-[0.78rem]"}`}>
                    {pandit.title}
                  </p>
                </div>

                {/* Paper-Cut Collapse / Expand Pill Toggle */}
                <button
                  id={`pandit-toggle-${pandit.id}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleExpand();
                  }}
                  aria-expanded={expanded}
                  aria-controls={detailsPanelId}
                  aria-label={
                    expanded
                      ? `Collapse details for ${pandit.name}`
                      : `Expand details for ${pandit.name}`
                  }
                  className="vc-expand-pill cursor-pointer mt-0.5"
                >
                  <span>{expanded ? "Hide" : "Details"}</span>
                  <ChevronDown
                    className="w-3.5 h-3.5 vc-card-chevron"
                    data-expanded={expanded ? "true" : "false"}
                    aria-hidden="true"
                  />
                </button>
              </div>

              {/* Tactile 3D Paper-Cut Credential Pills */}
              <div
                className={`flex flex-wrap items-center gap-1.5 ${
                  expanded ? "mt-2.5 mb-2.5" : "mt-2 mb-1.5"
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                {onOpenReviews ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenReviews(pandit);
                    }}
                    className="vc-paper-pill vc-pill-gold cursor-pointer hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-[#2a2150]/50"
                    title="View verified devotee reviews and ratings"
                  >
                    <span>★ {(pandit.rating || 5.0).toFixed(1)}</span>
                    <span className="font-semibold opacity-80">({reviewCount})</span>
                  </button>
                ) : (
                  <span className="vc-paper-pill vc-pill-gold" title="Devotee Rating">
                    <span>★ {(pandit.rating || 5.0).toFixed(1)}</span>
                    <span className="font-semibold opacity-80">({reviewCount})</span>
                  </span>
                )}

                <PanditTrustBadges
                  isVerified={pandit.isVerified}
                  verificationDetails={pandit.verificationDetails}
                  peerEndorsements={pandit.peerEndorsements}
                  panditName={pandit.name}
                  theme={theme}
                />
              </div>

              {/* Compact Summary Line (Collapsed) vs Full Metadata & Language Strip (Expanded) */}
              {!expanded ? (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] font-bold text-[var(--vc-ink-secondary)]">
                  <span>{pandit.location.city}</span>
                  <span aria-hidden="true" className="opacity-50">·</span>
                  <span>{pandit.experienceYears} yrs</span>
                  <span aria-hidden="true" className="opacity-50">·</span>
                  <span className={pandit.isAvailable ? "text-[#25693a]" : "text-[#9c4c18]"}>
                    {pandit.isAvailable ? "Available" : "By Appt."}
                  </span>
                  <span aria-hidden="true" className="opacity-50">·</span>
                  <span className="truncate max-w-[140px] opacity-85">{pandit.tradition}</span>
                </div>
              ) : (
                <>
                  {/* Metadata Strip (Location, Experience, Sampradaya) */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] font-bold text-[var(--vc-ink-secondary)] mb-2.5">
                    <span className="inline-flex items-center gap-1.5">
                      <svg
                        className="w-3.5 h-3.5 flex-none"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="var(--vc-paper-terracotta)"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
                        <circle cx="12" cy="10" r="2.5" />
                      </svg>
                      <span>
                        {pandit.location.city}, {pandit.location.state}
                      </span>
                    </span>

                    <span className="inline-flex items-center gap-1.5">
                      <svg
                        className="w-3.5 h-3.5 flex-none"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="var(--vc-paper-terracotta)"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                      <span>{pandit.experienceYears} Years Experience</span>
                    </span>

                    <span className="inline-flex items-center gap-1.5">
                      <svg
                        className="w-3.5 h-3.5 flex-none"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="var(--vc-paper-terracotta)"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z" />
                      </svg>
                      <span>{pandit.tradition}</span>
                    </span>

                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={
                          pandit.isAvailable
                            ? "text-[#25693a]"
                            : "text-[#9c4c18]"
                        }
                      >
                        {pandit.isAvailable ? "Available Now" : "By Appointment"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {pandit.location.willingToTravel ? "Outstation Travel" : "Local City"}
                      </span>
                    </span>
                  </div>

                  {/* Raised Paper-Cut Language Strip */}
                  <div className="vc-lang-pill max-w-full">
                    <svg
                      className="w-3.5 h-3.5 flex-none"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="var(--vc-paper-terracotta)"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 6h9M8.5 4v2M6 6c1 4 3 6 6 7M11 6c-1 4-3 6-6 7M14 20l4-9 4 9M15.5 17h5" />
                    </svg>
                    <span className="truncate">{pandit.languages.join(" · ")}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ════════════ COLLAPSIBLE ACCORDION (s2 + s3) ════════════ */}
      <div
        id={detailsPanelId}
        className="vc-card-collapse-body"
        data-expanded={expanded ? "true" : "false"}
        aria-hidden={!expanded}
      >
        <div className="vc-card-collapse-inner flex flex-col">
          {/* ════════════ SHEET 2 (s2): Warm Ochre Bio & Recessed Paper Ritual Selector ════════════ */}
          <section className="vc-sheet vc-s2 flex-1 flex flex-col">
            <div className="vc-paper flex-1 flex flex-col justify-between">
              <p className="text-[13.5px] leading-relaxed text-[var(--vc-ink-secondary)] mb-4 line-clamp-3">
                {pandit.bio}
              </p>

              <div>
                <label
                  htmlFor={`ritual-select-${pandit.id}`}
                  className="vc-ritual-label"
                >
                  Select Requested Ritual:
                </label>
                <div className="vc-select-wrapper">
                  <select
                    id={`ritual-select-${pandit.id}`}
                    value={selectedRitualId}
                    onChange={(e) => {
                      setSelectedRitualId(e.target.value);
                      setCopied(false);
                    }}
                    className="vc-ritual-select"
                  >
                    {pandit.rituals.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.duration})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedRitual?.description && (
                  <p className="mt-2.5 text-[13px] italic text-[var(--vc-ink-muted)] leading-snug line-clamp-2">
                    {selectedRitual.description}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* ════════════ SHEET 3 (s3): WhatsApp Inquiry Preview, 3D Push-Buttons & Footer ════════════ */}
      <footer className="vc-sheet vc-s3">
        <div className="vc-paper">
          {/* Interactive Click-to-Copy Preview Slip */}
          <div
            className="vc-preview-slip"
            role="button"
            tabIndex={0}
            onClick={handleCopyInquiry}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleCopyInquiry();
              }
            }}
            title="Click to copy WhatsApp inquiry message"
            aria-label="Copy pre-filled WhatsApp inquiry message"
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11.5px] font-extrabold uppercase tracking-wider text-[#2f7a45] dark:text-emerald-400">
                WhatsApp Inquiry Preview:
              </span>
              <span className="vc-copy-pill">
                {copied ? "Copied ✓" : "Tap to Copy"}
              </span>
            </div>
            <p className="text-[13px] leading-snug text-[#3f3834] dark:text-emerald-100/90 line-clamp-2">
              &ldquo;{whatsAppInfo.rawMessage}&rdquo;
            </p>
          </div>

          {/* Tactile 3D Paper-Cut Action Buttons */}
          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 gap-3 mt-4">
            <a
              href={whatsAppInfo.url}
              onClick={handleWhatsAppClick}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Connect via WhatsApp with ${pandit.name} regarding ${selectedRitual.name}`}
              className="vc-btn-cutout vc-btn-wa"
            >
              <svg
                className="w-[18px] h-[18px] fill-current flex-shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
              </svg>
              <span>WhatsApp</span>
            </a>

            <a
              href={`tel:${formatWhatsAppPhoneNumber(pandit.phone)}`}
              onClick={() =>
                onNotify?.(`Initiating direct call to ${pandit.name} (${pandit.phone})...`)
              }
              aria-label={`Call Pandit ${pandit.name} directly at ${pandit.phone}`}
              className="vc-btn-cutout vc-btn-call"
            >
              <svg
                className="w-[18px] h-[18px] flex-shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
              </svg>
              <span>Direct Call</span>
            </a>
          </div>

          {/* Footer Links: Full Credentials, Devotee Reviews & Quick Rate Trigger */}
          <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-1 text-[13px] font-extrabold text-[var(--vc-ink-navy)]">
            {onOpenDetails && (
              <button
                type="button"
                onClick={() => onOpenDetails(pandit)}
                className="inline-flex items-center gap-0.5 py-1 hover:text-[var(--vc-paper-terracotta)] transition-colors cursor-pointer"
              >
                <span>Full Credentials</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}

            <div className="flex items-center gap-3 ml-auto">
              {onOpenReviews && (
                <button
                  type="button"
                  onClick={() => onOpenReviews(pandit)}
                  className="inline-flex items-center gap-1 py-1 hover:text-[var(--vc-paper-terracotta)] transition-colors cursor-pointer"
                >
                  <Star
                    className="w-3.5 h-3.5 fill-[#e08e24] text-[#e08e24]"
                    aria-hidden="true"
                  />
                  <span>Devotee Reviews ({reviewCount})</span>
                </button>
              )}

              {(onOpenWriteReview || onOpenReviews) && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenWriteReview
                      ? onOpenWriteReview(pandit)
                      : onOpenReviews?.(pandit)
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-extrabold bg-[#f6e4c2] text-[#7a3e00] border border-[#dcb878] hover:bg-[#ffd98a] transition-colors cursor-pointer"
                  title={`Share your experience or rate ${pandit.name}`}
                >
                  <MessageSquarePlus className="w-3 h-3" aria-hidden="true" />
                  <span>Rate</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>
        </div>
      </div>
    </article>
  );
};
