import React, { useState, useEffect, useMemo } from "react";
import {
  Star,
  CheckCircle2,
  MessageSquarePlus,
  Calendar,
  ArrowLeft,
  ShieldCheck,
  Check,
  AlertCircle,
  Sparkles,
  UserCheck,
  Phone,
  Trash2,
  CloudCheck,
  Filter,
  ArrowUpDown,
} from "lucide-react";
import type { PanditProfile, PanditReview } from "../../types/pandit";
import { panditService } from "../../services/pandit.service";
import { authService } from "../../services/auth.service";
import { validateSubmissionGuard } from "../../utils/spamProtection";

export type ReviewSortOption = "recent" | "highest" | "verified";

export const REVIEW_SORT_OPTIONS: readonly {
  value: ReviewSortOption;
  label: string;
}[] = [
  { value: "recent", label: "Most Recent" },
  { value: "highest", label: "Highest Rated" },
  { value: "verified", label: "Verified First" },
];

export function sortPanditReviews(
  reviews: PanditReview[],
  sortBy: ReviewSortOption
): PanditReview[] {
  const copy = [...reviews];
  const timeOf = (r: PanditReview) => {
    const t = new Date(r.createdAt).getTime();
    return Number.isNaN(t) ? 0 : t;
  };

  if (sortBy === "highest") {
    return copy.sort((a, b) => {
      if (b.rating !== a.rating) return b.rating - a.rating;
      if (Number(b.isVerifiedYajamana) !== Number(a.isVerifiedYajamana)) {
        return Number(b.isVerifiedYajamana) - Number(a.isVerifiedYajamana);
      }
      return timeOf(b) - timeOf(a);
    });
  }

  if (sortBy === "verified") {
    return copy.sort((a, b) => {
      if (Number(b.isVerifiedYajamana) !== Number(a.isVerifiedYajamana)) {
        return Number(b.isVerifiedYajamana) - Number(a.isVerifiedYajamana);
      }
      if (b.rating !== a.rating) return b.rating - a.rating;
      return timeOf(b) - timeOf(a);
    });
  }

  // Default: "recent"
  return copy.sort((a, b) => {
    const dt = timeOf(b) - timeOf(a);
    if (dt !== 0) return dt;
    return b.rating - a.rating;
  });
}

export const RATING_LABELS: Record<number, { en: string; sa: string }> = {
  1: { en: "Needs Improvement", sa: "सुधार अपेक्षित" },
  2: { en: "Fair", sa: "साधारण" },
  3: { en: "Good", sa: "उत्तम" },
  4: { en: "Very Good", sa: "अत्युत्तम" },
  5: { en: "Ati Uttam / Exceptional", sa: "अति उत्तम" },
};

export const EXPERIENCE_TAGS = [
  "Clear Mantra Explanation",
  "Punctual & Disciplined",
  "Authentic Vidhi",
  "Calm & Guiding",
  "Samagri Guidance",
  "Devotional Atmosphere",
] as const;

export function formatInitialsPrivacyName(rawName: string): string {
  const cleaned = rawName.trim();
  if (!cleaned) return "Verified Yajamana";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return `${parts[0][0].toUpperCase()}. (Verified Yajamana)`;
  }
  const initials = parts
    .slice(0, 3)
    .map((p) => `${p[0].toUpperCase()}.`)
    .join(" ");
  return `${initials} (Verified Yajamana)`;
}

export interface DevoteeFeedbackModuleProps {
  pandit: PanditProfile;
  initialView?: "list" | "write";
  onViewChange?: (view: "list" | "write") => void;
  onFeedbackSubmitted?: (message: string, review: PanditReview) => void;
  compact?: boolean;
}

export const DevoteeFeedbackModule: React.FC<DevoteeFeedbackModuleProps> = ({
  pandit,
  initialView = "list",
  onViewChange,
  onFeedbackSubmitted,
  compact = false,
}) => {
  const [viewMode, setViewMode] = useState<"list" | "write">(initialView);
  const [reviews, setReviews] = useState<PanditReview[]>(() =>
    panditService.getReviewsForPandit(pandit.id)
  );
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<ReviewSortOption>("recent");
  const [justSubmittedId, setJustSubmittedId] = useState<string | null>(null);

  const currentSeeker = authService.getCurrentUser();
  const currentFirebaseUid = authService.getFirebaseUid();

  // Feedback form state (volumetric constraints synced with firebase-blueprint.json)
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [ritualName, setRitualName] = useState<string>(
    pandit.rituals[0]?.name || "Vedic Puja Consultation"
  );
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [title, setTitle] = useState<string>("");
  const [comment, setComment] = useState<string>("");
  const [yajamanaName, setYajamanaName] = useState<string>(
    currentSeeker?.displayName && currentSeeker.displayName !== "Sādhaka"
      ? currentSeeker.displayName
      : ""
  );
  const [displayAsInitials, setDisplayAsInitials] = useState<boolean>(false);
  const [contactMobile, setContactMobile] = useState<string>("");
  const [confirmedConsultation, setConfirmedConsultation] = useState<boolean>(false);
  const [honeypot, setHoneypot] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const switchView = (next: "list" | "write") => {
    setViewMode(next);
    onViewChange?.(next);
  };

  useEffect(() => {
    setViewMode(initialView);
  }, [initialView, pandit.id]);

  useEffect(() => {
    setReviews(panditService.getReviewsForPandit(pandit.id));
    setRitualName(pandit.rituals[0]?.name || "Vedic Puja Consultation");
    setStarFilter(null);
    setTagFilter(null);
    setSortBy("recent");
    setFormError(null);

    const unsub = panditService.subscribe(() => {
      setReviews(panditService.getReviewsForPandit(pandit.id));
    });
    return unsub;
  }, [pandit.id]);

  const summary = useMemo(
    () => panditService.getRatingSummary(pandit.id),
    [pandit.id, reviews]
  );

  const filteredReviews = useMemo(() => {
    const filtered = reviews.filter((rev) => {
      if (starFilter !== null && Math.round(rev.rating) !== starFilter) {
        return false;
      }
      if (tagFilter && (!rev.tags || !rev.tags.includes(tagFilter))) {
        return false;
      }
      return true;
    });
    return sortPanditReviews(filtered, sortBy);
  }, [reviews, starFilter, tagFilter, sortBy]);

  const topTags = useMemo(() => {
    return Object.entries(summary.tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [summary.tagCounts]);

  const activeStarDisplay = hoverRating || rating;
  const activeRatingLabel = RATING_LABELS[activeStarDisplay] || RATING_LABELS[5];

  const mobileDigits = contactMobile.replace(/\D/g, "");
  const hasLightweightVerification =
    mobileDigits.length >= 10 || confirmedConsultation;
  const canSubmitFeedback =
    rating >= 1 &&
    rating <= 5 &&
    yajamanaName.trim().length >= 2 &&
    comment.trim().length >= 8 &&
    hasLightweightVerification &&
    !isSubmitting;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) => {
      if (prev.includes(tag)) return prev.filter((t) => t !== tag);
      if (prev.length >= 6) return prev; // Enforce firebase-blueprint.json maxLength: 6
      return [...prev, tag];
    });
  };

  const resetForm = () => {
    setRating(5);
    setHoverRating(0);
    setSelectedTags([]);
    setTitle("");
    setComment("");
    setDisplayAsInitials(false);
    setContactMobile("");
    setConfirmedConsultation(false);
    setFormError(null);
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const guard = validateSubmissionGuard({
      actionKey: `pandit_feedback_${pandit.id}`,
      honeypotValue: honeypot,
      text: `${yajamanaName} ${title} ${comment}`,
    });
    if (!guard.ok) {
      setFormError(guard.error || "Please wait a moment and try submitting again.");
      return;
    }

    if (!yajamanaName.trim() || yajamanaName.trim().length < 2) {
      setFormError("Please enter your name (at least 2 characters).");
      return;
    }
    if (!comment.trim() || comment.trim().length < 8) {
      setFormError("Please share a brief reflection (at least 8 characters).");
      return;
    }
    if (!hasLightweightVerification) {
      setFormError(
        "Please enter a 10-digit mobile number or confirm that you consulted this Vidvān via sutraSparsh."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const displayName = displayAsInitials
        ? formatInitialsPrivacyName(yajamanaName)
        : yajamanaName.trim().slice(0, 80);

      const created = panditService.submitReview({
        panditId: pandit.id,
        userId:
          currentFirebaseUid ||
          (mobileDigits.length >= 10
            ? `yajamana_${mobileDigits.slice(-4)}`
            : "yajamana_verified"),
        userName: displayName,
        bookingId: `direct-feedback-${Date.now()}`,
        ritualName: (ritualName || pandit.rituals[0]?.name || "Vedic Ritual").slice(0, 140),
        rating,
        title: title.trim() ? title.trim().slice(0, 120) : undefined,
        comment: comment.trim().slice(0, 400),
        tags: selectedTags.length > 0 ? selectedTags.slice(0, 6) : undefined,
        displayAsInitials,
      });

      setReviews(panditService.getReviewsForPandit(pandit.id));
      setJustSubmittedId(created.id);
      setStarFilter(null);
      setTagFilter(null);
      resetForm();
      switchView("list");
      onFeedbackSubmitted?.(
        `Dhanyavaad! Your feedback for ${pandit.name} has been recorded.`,
        created
      );
    } catch {
      setFormError("Could not save your feedback right now. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteOwnReview = (reviewId: string) => {
    panditService.deleteReview(reviewId);
    setReviews(panditService.getReviewsForPandit(pandit.id));
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  if (viewMode === "write") {
    return (
      <form
        onSubmit={handleSubmitFeedback}
        className="space-y-4"
        aria-label={`Submit feedback for ${pandit.name}`}
      >
        {/* Top Back Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => switchView("list")}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--vc-paper-terracotta)] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Devotee Reviews ({reviews.length})</span>
          </button>

          {currentFirebaseUid && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-[#e5f2e8] text-[#25693a] border border-[#3d9150]/30">
              <CloudCheck className="w-3 h-3" />
              <span>Cloud Verified Session</span>
            </span>
          )}
        </div>

        {/* Anti-spam invisible honeypot */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor={`feedback-hp-${pandit.id}`}>Website</label>
          <input
            id={`feedback-hp-${pandit.id}`}
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        {formError && (
          <div
            role="alert"
            className="p-3 rounded-2xl bg-[#fdeae5] border-2 border-[#d8452c]/50 text-[#9c2916] text-xs font-bold flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* 1. Interactive 5-Star Paper-Cut Selector with Smooth Hover Scale & Color Transition */}
        <div className="vc-form-sheet-ochre text-center space-y-2.5">
          <label className="block text-xs font-extrabold uppercase tracking-wider text-[var(--vc-paper-terracotta)]">
            Overall Vedic Experience Rating *
          </label>
          <div
            className="flex items-center justify-center gap-2.5 py-1"
            role="radiogroup"
            aria-label="Select star rating from 1 to 5"
            onMouseLeave={() => setHoverRating(0)}
          >
            {[1, 2, 3, 4, 5].map((starVal) => {
              const isFilled = starVal <= activeStarDisplay;
              const isHoveredTarget = hoverRating > 0 && starVal === hoverRating;
              const starState = isHoveredTarget
                ? "hovered"
                : isFilled
                  ? "filled"
                  : "empty";
              const waveClass =
                hoverRating > 0 && isFilled ? `vc-star-wave-${starVal}` : "";
              return (
                <button
                  key={starVal}
                  type="button"
                  role="radio"
                  aria-checked={rating === starVal}
                  aria-label={`${starVal} star - ${RATING_LABELS[starVal].en}`}
                  data-state={starState}
                  onClick={() => setRating(starVal)}
                  onMouseEnter={() => setHoverRating(starVal)}
                  onFocus={() => setHoverRating(starVal)}
                  onBlur={() => setHoverRating(0)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                      e.preventDefault();
                      const next = Math.min(5, starVal + 1);
                      setRating(next);
                      setHoverRating(next);
                    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                      e.preventDefault();
                      const prev = Math.max(1, starVal - 1);
                      setRating(prev);
                      setHoverRating(prev);
                    }
                  }}
                  className={`vc-star-btn ${waveClass}`}
                >
                  <Star className="vc-star-icon" aria-hidden="true" />
                </button>
              );
            })}
          </div>
          <div
            className={`vc-rating-descriptor inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-xs font-extrabold ${
              activeStarDisplay >= 5
                ? "bg-[#fff1cc] border-[#d8452c]/55 text-[#5a1c0c]"
                : activeStarDisplay >= 3
                  ? "bg-[#fffcf4] border-[#c9861f]/65 text-[var(--vc-ink-navy)]"
                  : "bg-[#fdeee8] border-[#c47a5e]/60 text-[#6e2a18]"
            }`}
          >
            <span className="tabular-nums">
              {activeStarDisplay}/5 — {activeRatingLabel.en}
            </span>
            <span className="vc-deva text-[11px] text-[var(--vc-paper-terracotta)]">
              ({activeRatingLabel.sa})
            </span>
          </div>
        </div>

        {/* 2. Ritual Dropdown, Experience Tags & Written Review */}
        <div className="vc-form-sheet space-y-3.5">
          <div>
            <label
              htmlFor={`feedback-ritual-select-${pandit.id}`}
              className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-1.5"
            >
              Ritual / Samskara Performed *
            </label>
            <div className="vc-select-wrapper">
              <select
                id={`feedback-ritual-select-${pandit.id}`}
                value={ritualName}
                onChange={(e) => setRitualName(e.target.value)}
                className="vc-ritual-select"
              >
                {pandit.rituals.map((r) => (
                  <option key={r.id} value={r.name}>
                    {r.name}
                  </option>
                ))}
                <option value="General Vedic Consultation / Muhurta">
                  General Vedic Consultation / Muhurta
                </option>
              </select>
            </div>
          </div>

          {/* Structured Ritual & Experience Tags */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold text-[var(--vc-ink-navy)]">
                Ritual &amp; Seva Highlights (Optional)
              </span>
              <span className="text-[11px] font-bold text-[var(--vc-ink-muted)]">
                {selectedTags.length}/6 selected
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {EXPERIENCE_TAGS.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    data-selected={isSelected}
                    aria-pressed={isSelected}
                    onClick={() => toggleTag(tag)}
                    className="vc-toggle-pill !py-1.5 !px-3 !rounded-full !text-xs"
                  >
                    {isSelected && (
                      <span className="w-4 h-4 rounded-full bg-[#3d9150] text-white inline-flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Headline */}
          <div>
            <label
              htmlFor={`feedback-title-${pandit.id}`}
              className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-1.5"
            >
              Short Headline (Optional)
            </label>
            <input
              id={`feedback-title-${pandit.id}`}
              type="text"
              maxLength={120}
              placeholder="e.g. Serene Griha Pravesha with clear mantra meanings"
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, 120))}
              className="vc-input !py-2.5"
            />
          </div>

          {/* Written Review Textarea (maxLength 400 synced with firebase-blueprint.json) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor={`feedback-comment-${pandit.id}`}
                className="text-xs font-extrabold text-[var(--vc-ink-navy)]"
              >
                Your Experience &amp; Reflections *
              </label>
              <span
                className={`text-[11px] font-extrabold ${
                  comment.length >= 380
                    ? "text-[var(--vc-paper-terracotta)]"
                    : "text-[var(--vc-ink-muted)]"
                }`}
              >
                {comment.length}/400
              </span>
            </div>
            <textarea
              id={`feedback-comment-${pandit.id}`}
              rows={3}
              maxLength={400}
              required
              placeholder="Share how Pandit Ji guided the sankalpa, mantra pronunciation, punctuality, and family experience..."
              value={comment}
              onChange={(e) => setComment(e.target.value.slice(0, 400))}
              className="vc-input resize-none leading-relaxed"
            />
          </div>
        </div>

        {/* 3. Yajamana Identity, Privacy Initials Toggle & Verification */}
        <div className="vc-form-sheet-ochre space-y-3.5">
          <div>
            <label
              htmlFor={`feedback-yajamana-name-${pandit.id}`}
              className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-1.5"
            >
              <UserCheck className="w-3.5 h-3.5 inline mr-1 text-[var(--vc-paper-terracotta)]" />
              Yajamana Name *
            </label>
            <input
              id={`feedback-yajamana-name-${pandit.id}`}
              type="text"
              required
              maxLength={80}
              placeholder="e.g. Vishal Gupta"
              value={yajamanaName}
              onChange={(e) => setYajamanaName(e.target.value.slice(0, 80))}
              className="vc-input"
            />
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={displayAsInitials}
            data-selected={displayAsInitials}
            onClick={() => setDisplayAsInitials((prev) => !prev)}
            className="vc-toggle-pill w-full justify-between !py-2.5"
          >
            <span className="text-xs">
              Display as{" "}
              <strong className="text-[var(--vc-ink-navy)]">
                {yajamanaName.trim()
                  ? formatInitialsPrivacyName(yajamanaName)
                  : "Verified Yajamana (Initials)"}
              </strong>
            </span>
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                displayAsInitials
                  ? "bg-[#3d9150] border-[#25693a] text-white"
                  : "bg-white border-[#dcb878] text-transparent"
              }`}
              aria-hidden="true"
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </span>
          </button>

          {/* Lightweight Verification: 10-Digit Mobile OR Consultation Confirmation */}
          <div className="pt-2 border-t border-dashed border-[#c99e57]/60 space-y-2.5">
            <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--vc-paper-terracotta)]">
              Yajamana Verification (Either option required) *
            </span>

            <div className="relative">
              <Phone
                className="w-4 h-4 text-[var(--vc-paper-terracotta)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id={`feedback-mobile-${pandit.id}`}
                type="tel"
                placeholder="10-digit mobile number (kept private on device, never published)"
                value={contactMobile}
                onChange={(e) => setContactMobile(e.target.value)}
                className="vc-input !pl-10 !text-xs"
              />
            </div>

            <button
              type="button"
              role="checkbox"
              aria-checked={confirmedConsultation}
              data-selected={confirmedConsultation}
              onClick={() => setConfirmedConsultation((prev) => !prev)}
              className="vc-toggle-pill w-full justify-between !py-2.5"
            >
              <span className="text-xs leading-snug">
                I confirm I consulted or booked this Vidvān via sutraSparsh
              </span>
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                  confirmedConsultation
                    ? "bg-[#3d9150] border-[#25693a] text-white"
                    : "bg-white border-[#dcb878] text-transparent"
                }`}
                aria-hidden="true"
              >
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            </button>
          </div>
        </div>

        {/* Tactile 3D Paper-Cut Form Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={() => switchView("list")}
            className="vc-btn-cutout vc-btn-parchment !text-sm !py-2.5 !px-5"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={!canSubmitFeedback}
            className="vc-btn-cutout vc-btn-saffron !text-sm !py-2.5 !px-6"
          >
            <Star className="w-4 h-4 fill-current shrink-0" />
            <span>{isSubmitting ? "Recording..." : "Submit Feedback"}</span>
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      {/* 1. Aggregate Rating Summary & 5★–1★ Distribution Bars */}
      <div className="vc-form-sheet-ochre space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="px-3.5 py-2 rounded-2xl bg-[#ffd98a] text-[#6b3900] shadow-[0_3px_0_rgba(120,70,20,0.24)] text-center shrink-0">
              <div className="pc-display text-2xl sm:text-3xl font-black leading-none">
                {(summary.count > 0 ? summary.average : pandit.rating || 5.0).toFixed(1)}
              </div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider opacity-80 mt-0.5">
                out of 5
              </div>
            </div>

            <div>
              <div className="flex items-center gap-0.5" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${
                      s <= Math.round(summary.count > 0 ? summary.average : pandit.rating || 5)
                        ? "fill-[#e08e24] text-[#c26e0c]"
                        : "text-[#d5be95]"
                    }`}
                  />
                ))}
              </div>
              <div className="text-xs font-extrabold text-[var(--vc-ink-navy)] mt-1">
                {summary.count === 0
                  ? "Peer-Verified Baseline • Be the first Yajamana to review"
                  : `Based on ${summary.count} verified devotee ${
                      summary.count === 1 ? "review" : "reviews"
                    }`}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => switchView("write")}
            className="vc-btn-cutout vc-btn-saffron !text-xs sm:!text-sm !py-2.5 !px-4"
          >
            <MessageSquarePlus className="w-4 h-4 shrink-0" />
            <span>+ Share Experience / Rate</span>
          </button>
        </div>

        {/* 5★–1★ Interactive Breakdown Bars */}
        {summary.count > 0 && !compact && (
          <div className="grid grid-cols-5 gap-1.5 pt-2 border-t border-dashed border-[#c99e57]/55">
            {[5, 4, 3, 2, 1].map((starNum) => {
              const countForStar = summary.starsBreakdown[starNum] || 0;
              const pct = summary.count > 0 ? Math.round((countForStar / summary.count) * 100) : 0;
              const isSelected = starFilter === starNum;
              return (
                <button
                  key={starNum}
                  type="button"
                  onClick={() => setStarFilter(isSelected ? null : starNum)}
                  aria-pressed={isSelected}
                  className={`p-1.5 rounded-xl text-left transition-all cursor-pointer border ${
                    isSelected
                      ? "bg-[#ffd98a] border-[#c9861f] shadow-[0_2px_0_rgba(120,70,20,0.2)]"
                      : "bg-[#fffcf4]/85 border-[#dcb878]/60 hover:bg-[#fffcf4]"
                  }`}
                  title={`Filter by ${starNum}-star reviews (${countForStar})`}
                >
                  <div className="flex items-center justify-between text-[10.5px] font-extrabold text-[var(--vc-ink-navy)]">
                    <span>{starNum}★</span>
                    <span className="opacity-75">{countForStar}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#e8d5b0] overflow-hidden mt-1">
                    <div
                      className="h-full rounded-full bg-[#d8452c]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Top Ritual / Experience Tag Filter Chips */}
        {topTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--vc-ink-muted)] inline-flex items-center gap-1 mr-1">
              <Filter className="w-3 h-3" />
              Highlights:
            </span>
            {topTags.map(([tag, count]) => {
              const active = tagFilter === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setTagFilter(active ? null : tag)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#ffd98a] text-[#4a2600] border-[#c9861f]"
                      : "bg-[#fffcf4] text-[#5a3b0c] border-[#dcb878]/80 hover:bg-[#ffe9a8]"
                  }`}
                >
                  <span>{tag}</span>
                  <span className="opacity-70">({count})</span>
                </button>
              );
            })}
            {(starFilter !== null || tagFilter !== null) && (
              <button
                type="button"
                onClick={() => {
                  setStarFilter(null);
                  setTagFilter(null);
                }}
                className="text-[11px] font-extrabold text-[var(--vc-paper-terracotta)] hover:underline ml-1 cursor-pointer"
              >
                Reset Filter
              </button>
            )}
          </div>
        )}
      </div>

      {/* 2. Review Sorting Controls Bar */}
      {reviews.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--vc-ink-muted)] tabular-nums">
            <ArrowUpDown className="w-3.5 h-3.5 text-[var(--vc-paper-terracotta)] shrink-0" aria-hidden="true" />
            <span>
              Showing <strong className="text-[var(--vc-ink-navy)]">{filteredReviews.length}</strong> of{" "}
              {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
            </span>
          </div>

          <div
            role="group"
            aria-label="Sort devotee reviews"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#f3e1bc] border border-[#dcb878]/80 overflow-x-auto max-w-full"
          >
            {REVIEW_SORT_OPTIONS.map((option) => {
              const isActive = sortBy === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setSortBy(option.value)}
                  aria-pressed={isActive}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                    isActive
                      ? "bg-[#2a2150] text-[#fff8ea] shadow-[0_2px_0_#15102b]"
                      : "text-[#5a4a3c] hover:bg-[#fffcf4]/80 hover:text-[#2a2150]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Verified Devotee Reviews Feed */}
      {filteredReviews.length === 0 ? (
        <div className="vc-form-sheet py-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-[#ffd98a] text-[#7a4300] mx-auto flex items-center justify-center shadow-[0_3px_0_rgba(120,70,20,0.2)]">
            <Sparkles className="w-6 h-6" />
          </div>
          <p className="text-sm font-extrabold text-[var(--vc-ink-navy)]">
            {reviews.length === 0
              ? `No devotee reviews submitted yet for ${pandit.name}.`
              : "No reviews match the selected rating or highlight filter."}
          </p>
          <p className="text-xs text-[var(--vc-ink-secondary)] max-w-xs mx-auto leading-relaxed">
            {reviews.length === 0
              ? `Did you consult or perform a puja with this Vidvān? Share your experience to guide fellow families in ${pandit.location.city}.`
              : "Try clearing the filter or add your own verified Yajamana reflection."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {(starFilter !== null || tagFilter !== null) && (
              <button
                type="button"
                onClick={() => {
                  setStarFilter(null);
                  setTagFilter(null);
                }}
                className="vc-btn-cutout vc-btn-parchment !text-xs !py-2 !px-4"
              >
                Show All Reviews ({reviews.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => switchView("write")}
              className="vc-btn-cutout vc-btn-saffron !text-xs !py-2 !px-5"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>{reviews.length === 0 ? "Write the First Review" : "Share Experience"}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredReviews.map((rev) => {
            const isOwnReview =
              (currentFirebaseUid && rev.authorUid === currentFirebaseUid) ||
              rev.id === justSubmittedId;
            return (
              <article
                key={rev.id}
                className={`vc-form-sheet space-y-2.5 transition-all ${
                  rev.id === justSubmittedId
                    ? "!border-[#3d9150] ring-2 ring-[#3d9150]/20"
                    : ""
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-sm text-[var(--vc-ink-navy)]">
                        {rev.userName}
                      </span>
                      {rev.isVerifiedYajamana && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#e5f2e8] text-[#25693a] border border-[#3d9150]/30">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Verified Yajamana</span>
                        </span>
                      )}
                      {rev.id === justSubmittedId && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#ffd98a] text-[#6b3900]">
                          Just Recorded
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[var(--vc-ink-muted)] mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(rev.createdAt)}
                      </span>
                      <span>•</span>
                      <span className="font-extrabold text-[var(--vc-paper-terracotta)]">
                        {rev.ritualName}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <div
                      className="vc-paper-pill vc-pill-gold !py-0.5 !px-2.5 !text-xs"
                      aria-label={`Rated ${rev.rating} out of 5 stars`}
                    >
                      <span>★ {rev.rating}.0</span>
                    </div>

                    {isOwnReview && (
                      <button
                        type="button"
                        onClick={() => handleDeleteOwnReview(rev.id)}
                        title="Remove your review"
                        aria-label="Remove your review"
                        className="p-1.5 rounded-full text-[var(--vc-ink-muted)] hover:text-[#d8452c] hover:bg-[#fdeae5] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {rev.tags && rev.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {rev.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#f6e4c2] text-[#5a3b0c] border border-[#dcb878]/80"
                      >
                        <Check className="w-2.5 h-2.5 text-[#3d9150] stroke-[3]" />
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {rev.title && (
                  <h4 className="font-extrabold text-xs sm:text-sm text-[var(--vc-ink-navy)]">
                    &ldquo;{rev.title}&rdquo;
                  </h4>
                )}

                <p className="text-xs sm:text-[13.5px] leading-relaxed text-[var(--vc-ink-secondary)]">
                  {rev.comment}
                </p>
              </article>
            );
          })}
        </div>
      )}

      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--vc-ink-muted)] pt-1">
        <ShieldCheck className="w-3.5 h-3.5 text-[#3d9150] shrink-0" />
        <span>
          Zero-commission Yajamana trust reviews • Personal contact numbers are never published
        </span>
      </div>
    </div>
  );
};
