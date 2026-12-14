import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Search,
  Plus,
  Bell,
  ShieldCheck,
  Bookmark,
  Share2,
  MessageCircle,
  ThumbsUp,
  Heart,
  Lightbulb,
  Pin,
  MoreVertical,
  Flag,
  BookOpen,
  Filter,
  RefreshCw,
  Sun,
  Compass,
  Flame,
  Volume2,
  HelpCircle,
  X,
  UserX,
  ChevronDown,
  ChevronUp,
  CornerDownRight,
  Send,
  Sparkle,
} from "lucide-react";
import {
  communityService,
  COMMUNITY_CATEGORIES,
  type CommunityPost,
  type CommunityCategory,
  type ThreadedComment,
} from "../../services/community.service";
import { SatsangGuidelinesModal } from "./SatsangGuidelinesModal";
import { CreatePostModal } from "./CreatePostModal";
import { PostDetailModal } from "./PostDetailModal";
import { ReportModal } from "./ReportModal";
import { CommunityNotificationsModal } from "./CommunityNotificationsModal";
import { ModeratorConsoleModal } from "./ModeratorConsoleModal";
import { type AppTheme } from "../../types";
import { PaperCutDiyaIcon } from "../PaperCutLandscape";
import { FloatingPopoverPortal } from "../FloatingPopoverPortal";

export type CommunitySortFilter = "newest" | "popular" | "my_discussions";

interface CommunityBoardViewProps {
  theme?: AppTheme;
  initialPostId?: string;
  onNavigateTab?: (tab: string) => void;
}

interface OptimisticLikeData {
  isLiked: boolean;
  count: number;
  isBouncing?: boolean;
}

export const CommunityBoardView: React.FC<CommunityBoardViewProps> = ({
  theme = "light",
  initialPostId,
  onNavigateTab,
}) => {
  const isLight = theme === "light";
  const [selectedCategory, setSelectedCategory] = useState<CommunityCategory>("all");

  // Multi-Criteria Filtering & Sorting System: Exactly 3 criteria ('newest' | 'popular' | 'my_discussions')
  const [sortOption, setSortOption] = useState<CommunitySortFilter>(() => {
    try {
      const stored = localStorage.getItem("sutrasparsh_community_active_sort");
      if (stored === "newest" || stored === "popular" || stored === "my_discussions") {
        return stored;
      }
    } catch {}
    return "newest";
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [posts, setPosts] = useState<CommunityPost[]>([]);

  // Optimistic UI state for animated Like button
  const [optimisticLikes, setOptimisticLikes] = useState<Record<string, OptimisticLikeData>>({});

  // Threaded Reply state: Set of post IDs with expanded comments/replies
  const [expandedThreadIds, setExpandedThreadIds] = useState<Set<string>>(new Set());
  // Active inline reply inputs for posts: mapping postId -> { parentCommentId?, authorName?, text }
  const [replyInputMap, setReplyInputMap] = useState<
    Record<string, { parentCommentId?: string; authorName?: string; text: string }>
  >({});
  // Set of comment IDs whose nested replies are collapsed
  const [collapsedCommentReplies, setCollapsedCommentReplies] = useState<Set<string>>(new Set());

  // Modals state
  const [isGuidelinesOpen, setIsGuidelinesOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<CommunityPost | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isModConsoleOpen, setIsModConsoleOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{ type: "post" | "comment"; id: string } | null>(null);
  const [activeMenuPostId, setActiveMenuPostId] = useState<string | null>(null);
  const [menuAnchorEl, setMenuAnchorEl] = useState<HTMLElement | null>(null);
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [hasJoinedLiveRoom, setHasJoinedLiveRoom] = useState(false);

  // Subscribe to community service changes
  useEffect(() => {
    const refresh = () => {
      const list = communityService.getPosts({
        category: selectedCategory,
        sort: sortOption,
        searchQuery,
      });
      setPosts(list);

      // Refresh selected post if open
      if (selectedPost) {
        const updated = communityService.getPostById(selectedPost.id);
        if (updated) setSelectedPost(updated);
      }
    };

    refresh();
    const unsub = communityService.subscribe(refresh);
    return unsub;
  }, [selectedCategory, sortOption, searchQuery]);

  // Handle deep-linked initial post
  useEffect(() => {
    if (initialPostId) {
      const p = communityService.getPostById(initialPostId);
      if (p) setSelectedPost(p);
    }
  }, [initialPostId]);

  // Check guidelines acceptance on initial visit
  useEffect(() => {
    if (!communityService.hasAcceptedGuidelines()) {
      setIsGuidelinesOpen(true);
    }
  }, []);

  const currentProfile = communityService.getCurrentProfile();
  const unreadNotifs = communityService.getUnreadNotificationCount();
  const isModOrAdmin = currentProfile.role === "admin" || currentProfile.role === "moderator";

  // Persistent Sort Filter Switcher
  const handleSortChange = (newSort: CommunitySortFilter) => {
    setSortOption(newSort);
    try {
      localStorage.setItem("sutrasparsh_community_active_sort", newSort);
    } catch {}
  };

  const handleCreateSuccess = () => {
    setIsCreateOpen(false);
    handleSortChange("newest");
    setActionNotice("Your reflection has been shared with the Satsang Mandali!");
    setTimeout(() => setActionNotice(null), 3500);
  };

  const handleShare = (post: CommunityPost, e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/?tab=community&post=${post.id}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setCopiedPostId(post.id);
      setTimeout(() => setCopiedPostId(null), 2500);
    }
  };

  // Helper to determine Like state (optimistic overlay on post data)
  const getPostLikeState = (post: CommunityPost): OptimisticLikeData => {
    const opt = optimisticLikes[post.id];
    if (opt !== undefined) {
      return opt;
    }
    const isLiked = communityService.isPostLikedByUser(post.id, currentProfile.id);
    return {
      isLiked,
      count: post.likesCount || 0,
      isBouncing: false,
    };
  };

  // Interactive Micro-feature: Animated Like Button with Optimistic UI Update & Spring Transition
  const handleLikePost = (post: CommunityPost, e: React.MouseEvent) => {
    e.stopPropagation();
    const current = getPostLikeState(post);
    const nextLiked = !current.isLiked;
    const nextCount = nextLiked ? current.count + 1 : Math.max(0, current.count - 1);

    // 1. Optimistic Update immediately applied to UI
    setOptimisticLikes((prev) => ({
      ...prev,
      [post.id]: { isLiked: nextLiked, count: nextCount, isBouncing: true },
    }));

    // Trigger spring animation bounce reset
    setTimeout(() => {
      setOptimisticLikes((prev) => {
        if (!prev[post.id]) return prev;
        return {
          ...prev,
          [post.id]: { ...prev[post.id], isBouncing: false },
        };
      });
    }, 450);

    // 2. Background service invocation with rollback guard
    try {
      const res = communityService.toggleLike(post.id);
      if (!res.success) {
        // Rollback
        setOptimisticLikes((prev) => ({
          ...prev,
          [post.id]: { isLiked: current.isLiked, count: current.count, isBouncing: false },
        }));
      }
    } catch {
      // Rollback on network/storage error
      setOptimisticLikes((prev) => ({
        ...prev,
        [post.id]: { isLiked: current.isLiked, count: current.count, isBouncing: false },
      }));
    }
  };

  // Threaded Comments: Toggle expand/collapse of comments directly under a main post
  const toggleThreadExpanded = (postId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setExpandedThreadIds((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) {
        next.delete(postId);
      } else {
        next.add(postId);
      }
      return next;
    });
  };

  // Threaded Comments: Toggle collapse of replies under a specific parent comment
  const toggleCollapseReplies = (commentId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedCommentReplies((prev) => {
      const next = new Set(prev);
      if (next.has(commentId)) {
        next.delete(commentId);
      } else {
        next.add(commentId);
      }
      return next;
    });
  };

  // Set reply target for inline composer
  const handleInitiateReply = (postId: string, parentCommentId: string, authorName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    // Ensure thread is expanded
    setExpandedThreadIds((prev) => new Set(prev).add(postId));
    setReplyInputMap((prev) => ({
      ...prev,
      [postId]: {
        parentCommentId,
        authorName,
        text: prev[postId]?.text || "",
      },
    }));
  };

  // Submit comment or nested reply directly from post card
  const handleSubmitInlineComment = (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const input = replyInputMap[postId];
    const text = input?.text?.trim();
    if (!text || text.length < 3) return;

    const parentId = input?.parentCommentId;
    const res = communityService.addComment(postId, text, parentId);

    if (res.success) {
      // Clear composer state for this post
      setReplyInputMap((prev) => ({
        ...prev,
        [postId]: { parentCommentId: undefined, authorName: undefined, text: "" },
      }));
      // Ensure thread is open and uncollapsed
      if (parentId) {
        setCollapsedCommentReplies((prev) => {
          const next = new Set(prev);
          next.delete(parentId);
          return next;
        });
      }
      setActionNotice(parentId ? "Reply submitted to conversation!" : "Reflection comment posted!");
      setTimeout(() => setActionNotice(null), 3000);
    }
  };

  const getCategoryIcon = (catId: CommunityCategory) => {
    switch (catId) {
      case "gita":
        return Sun;
      case "yoga_sutras":
        return Compass;
      case "upanishads":
        return BookOpen;
      case "sadhana_meditation":
        return Flame;
      case "sanskrit_chanting":
        return Volume2;
      default:
        return Sparkles;
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-16">
      {/* ACTION NOTICE TOAST */}
      {actionNotice && (
        <div className="fixed top-20 right-4 z-50 p-3.5 rounded-2xl bg-amber-500 text-stone-950 font-bold text-xs shadow-2xl flex items-center space-x-2 animate-fadeIn">
          <Sparkle className="w-4 h-4 fill-stone-950" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* 1. PAPER-CUT SATSANG HEADER, LIVE ROOM, CIRCLES & TODAY'S QUESTION */}
      <div className="space-y-5">
        {/* Top Title & Sanctuary Actions */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="pc-eyebrow text-[var(--pc-ink-soft)]">Satsang Mandali • सत्संग मण्डली</p>
            <h1 className="pc-display text-3xl sm:text-4xl font-extrabold text-[var(--pc-ink)] leading-tight">
              Satsang
            </h1>
            <p className="text-xs sm:text-sm text-[var(--pc-ink-soft)] mt-0.5">
              Respectful space for scripture reflections, Gita dialogues &amp; daily sadhana
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!communityService.hasAcceptedGuidelines()) {
                  setIsGuidelinesOpen(true);
                } else {
                  setIsCreateOpen(true);
                }
              }}
              className="pc-btn px-4 py-2.5 text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Share Reflection</span>
            </button>

            <button
              type="button"
              onClick={() => setIsNotificationsOpen(true)}
              className="relative p-2.5 rounded-full bg-[var(--pc-card)] border-2 border-[var(--pc-edge)] text-[var(--pc-ink)] hover:border-[var(--pc-saffron)] transition-all cursor-pointer"
              title="Notifications"
              aria-label="Community Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#d9472b] text-white text-[9.5px] font-bold flex items-center justify-center">
                  {unreadNotifs}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsGuidelinesOpen(true)}
              className="p-2.5 rounded-full bg-[var(--pc-card)] border-2 border-[var(--pc-edge)] text-[var(--pc-saffron-deep)] hover:border-[var(--pc-saffron)] transition-all cursor-pointer"
              title="Satsang Maryādā Guidelines"
              aria-label="Community Guidelines"
            >
              <ShieldCheck className="w-4 h-4" />
            </button>

            {isModOrAdmin && (
              <button
                type="button"
                onClick={() => setIsModConsoleOpen(true)}
                className="px-3 py-2 rounded-full bg-[var(--pc-paper-deep)] border-2 border-[var(--pc-saffron)] text-[var(--pc-ink)] text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer"
                title="Open Moderator Console"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#d9472b]" />
                <span className="hidden sm:inline">Moderator Console</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Satsang Banner (Deep Temple Indigo + Concentric Saffron Glow + Animated Equalizer) */}
        <div
          id="satsang-live-banner"
          className="relative overflow-hidden rounded-[22px] bg-[#27306b] text-[#fff6e6] p-5 sm:p-6 shadow-[0_6px_0_#161b45,0_14px_24px_-12px_rgba(39,48,107,0.45)]"
        >
          {/* Decorative concentric cut-paper glow circles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-8 w-44 h-44 rounded-full bg-[#f2a33a]/20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-2 w-24 h-24 rounded-full bg-[#f2a33a]/28"
          />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2">
                <span className="inline-flex items-end gap-[2.5px] h-3" aria-hidden="true">
                  <span className="pc-eq-bar w-[3px] rounded-full bg-[#f6c453]" />
                  <span className="pc-eq-bar w-[3px] rounded-full bg-[#f6c453]" />
                  <span className="pc-eq-bar w-[3px] rounded-full bg-[#f6c453]" />
                </span>
                <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#f6c453]">
                  Live now • Satsang Room
                </span>
              </div>

              <h2 className="pc-display text-xl sm:text-2xl font-bold text-[#fff8eb] leading-snug">
                Gita chapter 2, verse by verse
              </h2>

              <div className="flex items-center gap-2.5 pt-1">
                <div className="flex -space-x-2" aria-hidden="true">
                  {[
                    { label: "A", bg: "#f2a33a", fg: "#2a1305" },
                    { label: "R", bg: "#e98a7a", fg: "#2a1305" },
                    { label: "S", bg: "#2a8a8c", fg: "#ffffff" },
                    { label: "+", bg: "#4a5391", fg: "#fff6e6" },
                  ].map((av, i) => (
                    <span
                      key={i}
                      style={{ backgroundColor: av.bg, color: av.fg }}
                      className="w-7 h-7 rounded-t-full rounded-b-lg border-2 border-[#27306b] text-[11px] font-extrabold flex items-center justify-center shadow-xs"
                    >
                      {av.label}
                    </span>
                  ))}
                </div>
                <span className="text-xs font-semibold text-[#ffe8c2]">
                  {hasJoinedLiveRoom ? "125 listening · You joined" : "124 listening"}
                </span>
              </div>
            </div>

            <button
              type="button"
              id="btn-join-live-satsang"
              onClick={() => {
                const next = !hasJoinedLiveRoom;
                setHasJoinedLiveRoom(next);
                if (next) {
                  setSelectedCategory("gita");
                  setActionNotice("Joined Gita Chapter 2 Live Satsang — showing Gita reflections!");
                  setTimeout(() => setActionNotice(null), 3500);
                } else {
                  setActionNotice("Left the Live Satsang room.");
                  setTimeout(() => setActionNotice(null), 2500);
                }
              }}
              className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition-all active:translate-y-0.5 cursor-pointer shrink-0 ${
                hasJoinedLiveRoom
                  ? "bg-[#3f8f4a] text-white shadow-[0_4px_0_#2b6533]"
                  : "bg-[#f2a33a] text-[#2a1305] shadow-[0_4px_0_#c47a14] hover:brightness-105"
              }`}
            >
              {hasJoinedLiveRoom ? "Listening ✓" : "Join"}
            </button>
          </div>
        </div>

        {/* Circles Row (Spinning Dashed Rings Mapped to Real Community Categories) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="pc-display text-base sm:text-lg font-bold text-[var(--pc-ink)]">
              Circles
            </h2>
            {selectedCategory !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className="text-xs font-bold text-[var(--pc-teal)] hover:underline cursor-pointer"
              >
                Show all circles
              </button>
            )}
          </div>
          <div className="flex items-center gap-4 overflow-x-auto pb-2 scrollbar-none">
            {COMMUNITY_CATEGORIES.map((cat, idx) => {
              const isSelected = selectedCategory === cat.id;
              const paletteMap = [
                { bg: "#27306b", fg: "#fff6e6", glyph: "स" },
                { bg: "#f2a33a", fg: "#2a1305", glyph: "ग" },
                { bg: "#2a8a8c", fg: "#ffffff", glyph: "यो" },
                { bg: "#3f8f4a", fg: "#ffffff", glyph: "उ" },
                { bg: "#d9472b", fg: "#ffffff", glyph: "सा" },
                { bg: "#7a4fa3", fg: "#ffffff", glyph: "भ" },
              ];
              const styleToken = paletteMap[idx % paletteMap.length];
              return (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer focus:outline-hidden"
                >
                  <div className="relative w-14 h-14 flex items-center justify-center">
                    <span
                      aria-hidden="true"
                      className={`absolute inset-0 rounded-full border-2 border-dashed transition-colors ${
                        isSelected
                          ? "border-[#d9472b] pc-spin-dashed"
                          : "border-[var(--pc-edge)] group-hover:border-[#f2a33a] pc-spin-dashed"
                      }`}
                    />
                    <span
                      style={{ backgroundColor: styleToken.bg, color: styleToken.fg }}
                      className={`w-11 h-11 rounded-full flex items-center justify-center pc-deva text-lg font-bold shadow-[0_3px_0_rgba(42,31,61,0.22)] transition-transform ${
                        isSelected ? "scale-105 ring-2 ring-[#f6c453]" : "group-hover:scale-105"
                      }`}
                    >
                      {styleToken.glyph}
                    </span>
                  </div>
                  <span
                    className={`text-[11px] font-bold whitespace-nowrap ${
                      isSelected ? "text-[#d9472b]" : "text-[var(--pc-ink)]"
                    }`}
                  >
                    {cat.name.split(" ")[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Today's Question Saffron Paper-Cut Prompt Card */}
        <div className="rounded-[20px] bg-[#f2a33a] text-[#2a1305] p-5 shadow-[0_5px_0_#c47a14] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#5e2f04]">
              Today&apos;s question • चिन्तन
            </p>
            <p className="pc-display text-lg sm:text-xl font-bold leading-snug text-[#2a1305]">
              &ldquo;What does &lsquo;work without clinging&rsquo; look like in your day?&rdquo;
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!communityService.hasAcceptedGuidelines()) {
                setIsGuidelinesOpen(true);
              } else {
                setIsCreateOpen(true);
              }
            }}
            className="px-5 py-2.5 rounded-full bg-[#2a1f3d] text-[#fffaf0] text-xs font-extrabold shadow-[0_3px_0_#140d21] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer shrink-0"
          >
            Reflect
          </button>
        </div>
      </div>

      {/* 2. SEARCH & MULTI-CRITERIA FILTERING / SORTING TOOLBAR */}
      <div className="pc-card flex flex-col md:flex-row items-center justify-between gap-3 p-2.5 sm:p-3">
        {/* Instant Search Field */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--pc-ink-soft)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reflections by topic, verse (e.g. Gita 2.47), or teacher..."
            className="w-full pl-10 pr-9 py-2 rounded-full bg-[var(--pc-paper)] border-2 border-[var(--pc-edge)] focus:border-[var(--pc-saffron)] text-xs sm:text-sm text-[var(--pc-ink)] placeholder:text-[var(--pc-ink-soft)] transition-all focus:outline-hidden"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)] cursor-pointer"
              aria-label="Clear community search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Multi-Criteria Filter & Sort Toolbar: Exactly 3 Toggle Views ('Newest' | 'Popular' | 'My Discussions') */}
        <div
          role="tablist"
          aria-label="Community Feed Filter"
          className="flex items-center space-x-1 p-1 rounded-full bg-[var(--pc-paper-deep)] border border-[var(--pc-edge)] self-stretch md:self-auto overflow-x-auto shrink-0"
        >
          {/* Criterion a: Newest (नूतन) */}
          <button
            type="button"
            role="tab"
            aria-selected={sortOption === "newest"}
            onClick={() => handleSortChange("newest")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center space-x-1.5 ${
              sortOption === "newest"
                ? "bg-[#27306b] text-[#fff6e6] shadow-xs font-bold"
                : "text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)] hover:bg-[var(--pc-card)]"
            }`}
          >
            <span>Newest</span>
            <span className="text-[10px] opacity-80 pc-deva">नूतन</span>
          </button>

          {/* Criterion b: Popular (लोकप्रिय) */}
          <button
            type="button"
            role="tab"
            aria-selected={sortOption === "popular"}
            onClick={() => handleSortChange("popular")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center space-x-1.5 ${
              sortOption === "popular"
                ? "bg-[#27306b] text-[#fff6e6] shadow-xs font-bold"
                : "text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)] hover:bg-[var(--pc-card)]"
            }`}
          >
            <span>Popular</span>
            <span className="text-[10px] opacity-80 pc-deva">लोकप्रिय</span>
          </button>

          {/* Criterion c: My Discussions (मम विचार) */}
          <button
            type="button"
            role="tab"
            aria-selected={sortOption === "my_discussions"}
            onClick={() => handleSortChange("my_discussions")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center space-x-1.5 ${
              sortOption === "my_discussions"
                ? "bg-[#27306b] text-[#fff6e6] shadow-xs font-bold"
                : "text-[var(--pc-ink-soft)] hover:text-[var(--pc-ink)] hover:bg-[var(--pc-card)]"
            }`}
          >
            <span>My Discussions</span>
            <span className="text-[10px] opacity-80 pc-deva">मम विचार</span>
          </button>
        </div>
      </div>

      {/* 3. TOPIC CATEGORY PILLS */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
        {COMMUNITY_CATEGORIES.map((cat) => {
          const Icon = getCategoryIcon(cat.id);
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              type="button"
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`pc-chip text-xs whitespace-nowrap flex items-center space-x-1.5 cursor-pointer shrink-0 ${
                isSelected ? "pc-chip-active" : ""
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cat.name}</span>
              <span className="text-[10px] opacity-75 pc-deva">{cat.sanskrit}</span>
            </button>
          );
        })}
      </div>

      {/* 4. POSTS FEED WITH THREADED REPLIES & ANIMATED DIYA LIKES */}
      <div className="space-y-4">
        {posts.length === 0 ? (
          /* Tailored Empty-State Handling for Each of the 3 Criteria */
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="pc-card py-16 text-center p-8 space-y-4"
          >
            <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto border ${
              isLight ? "bg-[#fbf0d6] border-[#f0cf8a] text-[#b8801f]" : "bg-amber-500/10 border-amber-500/20 text-amber-400"
            }`}>
              {sortOption === "my_discussions" ? (
                <MessageCircle className="w-7 h-7" />
              ) : sortOption === "popular" ? (
                <Flame className="w-7 h-7" />
              ) : (
                <BookOpen className="w-7 h-7" />
              )}
            </div>

            <div className="space-y-1">
              <h3 className={`text-base sm:text-lg font-bold ${isLight ? "text-[#1b1740]" : "text-stone-200"}`}>
                {sortOption === "my_discussions"
                  ? "You haven't posted any reflections or questions yet"
                  : sortOption === "popular"
                  ? "No trending discussions in this space yet"
                  : "No recent reflections in this category"}
              </h3>
              <p className={`text-xs sm:text-sm max-w-md mx-auto leading-relaxed ${isLight ? "text-[#55526b]" : "text-stone-400"}`}>
                {sortOption === "my_discussions"
                  ? "Share a verse contemplation, ask a philosophy question on the Bhagavad Gita or Yoga Sutras, and engage with fellow seekers."
                  : sortOption === "popular"
                  ? "Be the first to share an inspiring realization or answer questions to spark a trending conversation!"
                  : "Connect with the community by sharing your daily sadhana insights or questions with fellow practitioners."}
              </p>
            </div>

            <div className="pt-2 flex justify-center gap-3">
              <button
                onClick={() => setIsCreateOpen(true)}
                className={`px-5 py-2.5 rounded-xl font-bold text-xs shadow-md transition-transform active:scale-95 cursor-pointer flex items-center space-x-1.5 ${
                  isLight
                    ? "bg-[#1b1740] hover:bg-[#2b2560] text-[#f4f2ff]"
                    : "bg-amber-500 hover:bg-amber-400 text-stone-950"
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>
                  {sortOption === "my_discussions" ? "Start Your First Discussion" : "Share First Reflection"}
                </span>
              </button>

              {sortOption !== "newest" && (
                <button
                  onClick={() => handleSortChange("newest")}
                  className={`px-4 py-2.5 rounded-xl font-semibold text-xs border transition-colors ${
                    isLight
                      ? "bg-[#efedf6] hover:bg-[#e4e1f0] text-[#1b1740] border-[#cfcbe0]"
                      : "bg-stone-800 hover:bg-stone-700 text-stone-200 border-stone-700"
                  }`}
                >
                  Browse Newest Feed
                </button>
              )}
            </div>
          </motion.div>
        ) : (
          posts.map((post) => {
            const isBookmarked = communityService.isBookmarked(post.id);
            const isMenuOpen = activeMenuPostId === post.id;
            const likeState = getPostLikeState(post);
            const isThreadExpanded = expandedThreadIds.has(post.id);
            const threadedComments: ThreadedComment[] = isThreadExpanded
              ? communityService.getThreadedComments(post.id)
              : [];
            const activeReplyInput = replyInputMap[post.id] || { text: "" };

            return (
              <article
                key={post.id}
                onClick={() => setSelectedPost(post)}
                className={`pc-card pc-card-hover p-5 sm:p-6 transition-all cursor-pointer relative group ${
                  post.isPinned ? "ring-2 ring-[#f2a33a]" : ""
                }`}
              >
                {/* Author row */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <img
                      src={post.authorAvatar}
                      alt={post.authorName}
                      className={`w-9 h-9 rounded-full object-cover border ${isLight ? "border-[#cfcbe0]" : "border-amber-500/30"}`}
                    />
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className={`text-xs sm:text-sm font-bold transition-colors ${
                          isLight ? "text-[#1b1740] group-hover:text-[#b8801f]" : "text-stone-100 group-hover:text-amber-200"
                        }`}>
                          {post.authorName}
                        </span>
                        <span className={`text-[9.5px] font-mono px-2 py-0.5 rounded-full font-semibold border ${
                          isLight
                            ? "bg-[#fbf0d6] text-[#b8801f] border-[#f0cf8a]/60"
                            : "bg-amber-500/15 text-amber-300 border-amber-500/25"
                        }`}>
                          {post.authorBadge}
                        </span>
                        {post.isPinned && (
                          <span className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full flex items-center space-x-1 border ${
                            isLight
                              ? "bg-[#fbf0d6] text-[#b8801f] border-[#d9a441]"
                              : "bg-orange-500/20 text-orange-400 border-orange-500/30"
                          }`}>
                            <Pin className="w-2.5 h-2.5" />
                            <span>Pinned</span>
                          </span>
                        )}
                      </div>
                      <span className={`text-[11px] ${isLight ? "text-[#55526b]" : "text-stone-400"}`}>
                        {new Date(post.createdAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                        {post.editedAt && " • (edited)"}
                      </span>
                    </div>
                  </div>

                  {/* Top Right Options */}
                  <div className="flex items-center space-x-1.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={(e) => handleShare(post, e)}
                      className={`p-1.5 rounded-full transition-colors ${isLight ? "text-[#55526b] hover:text-[#1b1740] hover:bg-[#efedf6]" : "text-stone-400 hover:text-stone-200"}`}
                      title={copiedPostId === post.id ? "Link copied!" : "Share"}
                    >
                      <Share2 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => communityService.toggleBookmark(post.id)}
                      className={`p-1.5 rounded-full transition-colors ${
                        isBookmarked
                          ? isLight ? "fill-[#b8801f] text-[#b8801f]" : "fill-amber-400 text-amber-400"
                          : isLight ? "text-[#55526b] hover:text-[#b8801f] hover:bg-[#efedf6]" : "text-stone-400 hover:text-amber-300"
                      }`}
                      title={isBookmarked ? "Remove bookmark" : "Bookmark"}
                    >
                      <Bookmark className={`w-4 h-4 ${isBookmarked ? "fill-current" : ""}`} />
                    </button>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={(e) => {
                          if (isMenuOpen) {
                            setActiveMenuPostId(null);
                            setMenuAnchorEl(null);
                          } else {
                            setActiveMenuPostId(post.id);
                            setMenuAnchorEl(e.currentTarget);
                          }
                        }}
                        aria-expanded={isMenuOpen}
                        aria-haspopup="menu"
                        className={`p-1.5 rounded-full cursor-pointer ${isLight ? "text-[#55526b] hover:text-[#1b1740] hover:bg-[#efedf6]" : "text-stone-400 hover:text-stone-200"}`}
                        aria-label="More options"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      <FloatingPopoverPortal
                        isOpen={isMenuOpen}
                        anchorEl={isMenuOpen ? menuAnchorEl : null}
                        onClose={() => {
                          setActiveMenuPostId(null);
                          setMenuAnchorEl(null);
                        }}
                        preferredWidth={184}
                        align="end"
                        role="menu"
                        ariaLabel="Post actions"
                        className={`rounded-2xl border p-1.5 shadow-2xl space-y-1 ${
                          isLight ? "bg-white border-[#cfcbe0] text-[#1d1b2e]" : "bg-stone-900 border-stone-800 text-stone-200"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveMenuPostId(null);
                            setMenuAnchorEl(null);
                            setReportTarget({ type: "post", id: post.id });
                          }}
                          className={`w-full px-3 py-1.5 rounded-xl text-left text-xs font-semibold flex items-center space-x-2 cursor-pointer ${
                            isLight ? "text-rose-600 hover:bg-rose-50" : "text-rose-300 hover:bg-rose-950/40"
                          }`}
                        >
                          <Flag className="w-3.5 h-3.5" />
                          <span>Report</span>
                        </button>

                        {post.authorId !== currentProfile.id && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenuPostId(null);
                              setMenuAnchorEl(null);
                              communityService.blockUser(post.authorId);
                            }}
                            className={`w-full px-3 py-1.5 rounded-xl text-left text-xs font-semibold flex items-center space-x-2 cursor-pointer ${
                              isLight ? "text-[#1d1b2e] hover:bg-[#efedf6]" : "text-stone-400 hover:bg-stone-800"
                            }`}
                          >
                            <UserX className="w-3.5 h-3.5" />
                            <span>Block User</span>
                          </button>
                        )}

                        {isModOrAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenuPostId(null);
                              setMenuAnchorEl(null);
                              communityService.togglePinPost(post.id);
                            }}
                            className={`w-full px-3 py-1.5 rounded-xl text-left text-xs font-semibold flex items-center space-x-2 cursor-pointer ${
                              isLight ? "text-[#b8801f] hover:bg-[#fbf0d6]" : "text-amber-300 hover:bg-amber-950/40"
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                            <span>{post.isPinned ? "Unpin Post" : "Pin Post"}</span>
                          </button>
                        )}
                      </FloatingPopoverPortal>
                    </div>
                  </div>
                </div>

                {/* Title */}
                <h2 className={`text-base sm:text-lg font-bold font-serif-sacred transition-colors mb-2 ${
                  isLight ? "text-[#1b1740] group-hover:text-[#b8801f]" : "text-amber-100 group-hover:text-amber-200"
                }`}>
                  {post.title}
                </h2>

                {/* Canonical Scripture Citation Quote Box (if present) */}
                {post.scriptureRef && (
                  <div className={`mb-3 p-3 rounded-xl border flex items-center justify-between ${
                    isLight ? "bg-[#efedf6] border-[#cfcbe0]" : "bg-amber-500/10 border-amber-500/25"
                  }`}>
                    <div className="flex items-center space-x-2">
                      <BookOpen className={`w-3.5 h-3.5 shrink-0 ${isLight ? "text-[#b8801f]" : "text-amber-400"}`} />
                      <span className={`text-xs font-bold font-mono ${isLight ? "text-[#b8801f]" : "text-amber-300"}`}>{post.scriptureRef.verseRef}</span>
                      {post.scriptureRef.sanskritSnippet && (
                        <span className={`text-xs font-sanskrit hidden sm:inline truncate max-w-sm ${isLight ? "text-[#1b1740] font-semibold" : "text-amber-200/80"}`}>
                          "{post.scriptureRef.sanskritSnippet}"
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Body snippet */}
                <p
                  className={`text-xs sm:text-sm line-clamp-3 leading-relaxed mb-4 ${
                    isLight ? "text-[#1d1b2e]" : "text-stone-300"
                  }`}
                >
                  {post.body}
                </p>

                {/* Tags row */}
                {post.tags && post.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {post.tags.map((t, idx) => (
                      <span
                        key={idx}
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                          isLight ? "bg-[#efedf6] border-[#cfcbe0] text-[#55526b]" : "bg-stone-900 border-stone-800 text-stone-400"
                        }`}
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}

                {/* INTERACTIVE ACTION BAR: Animated Like Button & Threaded Reply Action */}
                <div
                  className={`flex items-center justify-between pt-3 border-t ${isLight ? "border-[#efedf6]" : "border-amber-500/15"}`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center space-x-2">
                    {/* Animated Diya Reaction ('Like') Button with spring bounce and optimistic update */}
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.88 }}
                      onClick={(e) => handleLikePost(post, e)}
                      className={`px-3.5 py-1.5 rounded-full border-2 text-xs font-extrabold flex items-center space-x-1.5 transition-colors cursor-pointer ${
                        likeState.isLiked
                          ? "bg-[#ffe3a8] border-[#e09d2c] text-[#7a4300] shadow-xs"
                          : "bg-[var(--pc-paper)] border-[var(--pc-edge)] text-[var(--pc-ink)] hover:border-[#f2a33a]"
                      }`}
                      title={likeState.isLiked ? "Extinguish Diya appreciation" : "Light a Diya for this reflection"}
                    >
                      <motion.div
                        animate={
                          likeState.isBouncing
                            ? { scale: [1, 1.45, 0.9, 1.15, 1], rotate: [0, -14, 14, -6, 0] }
                            : { scale: 1, rotate: 0 }
                        }
                        transition={{ duration: 0.45, ease: "easeOut" }}
                        className="flex items-center justify-center"
                      >
                        <PaperCutDiyaIcon lit={likeState.isLiked} className="w-4 h-4" />
                      </motion.div>
                      <span>{likeState.count}</span>
                      <span className="text-[10.5px] hidden sm:inline">
                        {likeState.isLiked ? "Diya lit" : "Light Diya"}
                      </span>
                    </motion.button>

                    {/* Quick Inline Reply Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleThreadExpanded(post.id);
                      }}
                      className={`px-3.5 py-1.5 rounded-full border-2 text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                        isThreadExpanded
                          ? "bg-[#f2a33a]/20 border-[#f2a33a] text-[var(--pc-ink)]"
                          : "bg-[var(--pc-paper)] border-[var(--pc-edge)] text-[var(--pc-ink)] hover:border-[#f2a33a]"
                      }`}
                      title="View & Post Threaded Replies"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[var(--pc-saffron-deep)]" />
                      <span>{post.commentsCount || 0} Replies</span>
                      {isThreadExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {/* Open Full Dialog Detail */}
                  <button
                    onClick={() => setSelectedPost(post)}
                    className={`text-xs font-medium transition-colors flex items-center space-x-1 ${
                      isLight ? "text-[#55526b] hover:text-[#b8801f]" : "text-stone-400 hover:text-amber-300"
                    }`}
                  >
                    <span>Full Discussion</span>
                    <CornerDownRight className="w-3 h-3" />
                  </button>
                </div>

                {/* THREADED COMMENTS & NESTED REPLIES COMPONENT (INLINE ON POST CARD) */}
                <AnimatePresence>
                  {isThreadExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25 }}
                      onClick={(e) => e.stopPropagation()}
                      className={`mt-4 pt-4 border-t space-y-4 ${isLight ? "border-[#cfcbe0]" : "border-stone-800/80"}`}
                    >
                      {/* Thread Header */}
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-bold flex items-center space-x-1.5 ${isLight ? "text-[#b8801f]" : "text-amber-300"}`}>
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Threaded Discussion ({threadedComments.length} root reflections)</span>
                        </span>
                        <button
                          onClick={(e) => toggleThreadExpanded(post.id, e)}
                          className={`text-[11px] font-semibold ${isLight ? "text-[#55526b] hover:text-[#1b1740]" : "text-stone-400 hover:text-stone-200"}`}
                        >
                          Collapse thread
                        </button>
                      </div>

                      {/* Threaded Comments List */}
                      {threadedComments.length === 0 ? (
                        <div className={`py-4 text-center rounded-2xl p-4 border ${isLight ? "bg-[#f7f6fb] border-[#cfcbe0]" : "bg-stone-950/40 border-stone-800/60"}`}>
                          <p className={`text-xs ${isLight ? "text-[#55526b]" : "text-stone-400"}`}>
                            No comments yet. Share the first thoughtful answer or realization below!
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                          {threadedComments.map((rootComment) => {
                            const areRepliesCollapsed = collapsedCommentReplies.has(rootComment.id);
                            return (
                              <div
                                key={rootComment.id}
                                className={`p-3.5 rounded-2xl border space-y-2 text-xs ${isLight ? "bg-[#f7f6fb] border-[#cfcbe0]" : "bg-stone-950/60 border-stone-800/70"}`}
                              >
                                {/* Root Comment Author */}
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-2">
                                    <img
                                      src={rootComment.authorAvatar}
                                      alt={rootComment.authorName}
                                      className={`w-6 h-6 rounded-full object-cover border ${isLight ? "border-[#cfcbe0]" : "border-amber-500/20"}`}
                                    />
                                    <span className={`font-bold ${isLight ? "text-[#1b1740]" : "text-stone-200"}`}>{rootComment.authorName}</span>
                                    <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-mono border ${isLight ? "bg-[#fbf0d6] text-[#b8801f] border-[#f0cf8a]" : "bg-amber-500/10 text-amber-300"}`}>
                                      {rootComment.authorBadge}
                                    </span>
                                  </div>
                                  <span className={`text-[10px] ${isLight ? "text-[#55526b]" : "text-stone-500"}`}>
                                    {new Date(rootComment.createdAt).toLocaleTimeString([], {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </span>
                                </div>

                                <p className={`pl-8 leading-relaxed whitespace-pre-wrap ${isLight ? "text-[#1d1b2e]" : "text-stone-300"}`}>
                                  {rootComment.body}
                                </p>

                                {/* Comment Actions: Inline Reply Button & Nested Replies Toggle */}
                                <div className={`flex items-center justify-between pl-8 pt-1 text-[11px] ${isLight ? "text-[#55526b]" : "text-stone-400"}`}>
                                  <button
                                    onClick={(e) =>
                                      handleInitiateReply(post.id, rootComment.id, rootComment.authorName, e)
                                    }
                                    className={`font-bold flex items-center space-x-1 cursor-pointer ${isLight ? "text-[#b8801f] hover:text-[#8f5d07]" : "hover:text-amber-300"}`}
                                  >
                                    <CornerDownRight className="w-3 h-3" />
                                    <span>Reply</span>
                                  </button>

                                  {rootComment.replies && rootComment.replies.length > 0 && (
                                    <button
                                      onClick={(e) => toggleCollapseReplies(rootComment.id, e)}
                                      className={`font-semibold flex items-center space-x-1 cursor-pointer ${isLight ? "text-[#b8801f] hover:text-[#8f5d07]" : "text-amber-400 hover:text-amber-300"}`}
                                    >
                                      <span>
                                        {areRepliesCollapsed
                                          ? `View ${rootComment.replies.length} replies`
                                          : `Hide replies (${rootComment.replies.length})`}
                                      </span>
                                      {areRepliesCollapsed ? (
                                        <ChevronDown className="w-3 h-3" />
                                      ) : (
                                        <ChevronUp className="w-3 h-3" />
                                      )}
                                    </button>
                                  )}
                                </div>

                                {/* NESTED REPLIES TREE (parentId Relational Mapping) */}
                                {!areRepliesCollapsed &&
                                  rootComment.replies &&
                                  rootComment.replies.length > 0 && (
                                    <div className={`border-l-2 pl-4 ml-6 mt-2 space-y-2.5 ${isLight ? "border-[#d9a441]/40" : "border-amber-500/30"}`}>
                                      {rootComment.replies.map((reply) => (
                                        <div
                                          key={reply.id}
                                          className={`p-2.5 rounded-xl border space-y-1.5 ${isLight ? "bg-white border-[#cfcbe0]" : "bg-stone-900/70 border-stone-800/80"}`}
                                        >
                                          <div className="flex items-center justify-between">
                                            <div className="flex items-center space-x-2">
                                              <img
                                                src={reply.authorAvatar}
                                                alt={reply.authorName}
                                                className={`w-5 h-5 rounded-full object-cover border ${isLight ? "border-[#cfcbe0]" : "border-amber-500/20"}`}
                                              />
                                              <span className={`font-bold ${isLight ? "text-[#1b1740]" : "text-stone-200"}`}>{reply.authorName}</span>
                                              <span className={`text-[8.5px] px-1 rounded font-mono border ${isLight ? "bg-[#fbf0d6] text-[#b8801f] border-[#f0cf8a]" : "bg-stone-800 text-stone-400"}`}>
                                                {reply.authorBadge}
                                              </span>
                                            </div>
                                            <span className={`text-[9.5px] ${isLight ? "text-[#55526b]" : "text-stone-500"}`}>
                                              {new Date(reply.createdAt).toLocaleTimeString([], {
                                                hour: "2-digit",
                                                minute: "2-digit",
                                              })}
                                            </span>
                                          </div>
                                          <p className={`pl-7 leading-relaxed ${isLight ? "text-[#1d1b2e]" : "text-stone-300"}`}>{reply.body}</p>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* INLINE COMPOSER (Add Comment or Nested Reply) */}
                      <form onSubmit={(e) => handleSubmitInlineComment(post.id, e)} className="space-y-2 pt-2">
                        {activeReplyInput.parentCommentId && (
                          <div className={`flex items-center justify-between text-xs px-3 py-1 rounded-xl border ${
                            isLight ? "bg-[#fbf0d6] border-[#f0cf8a] text-[#b8801f]" : "bg-amber-500/15 border-amber-500/30 text-amber-300"
                          }`}>
                            <span className="flex items-center space-x-1.5">
                              <CornerDownRight className="w-3 h-3" />
                              <span>Replying to @{activeReplyInput.authorName}</span>
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setReplyInputMap((prev) => ({
                                  ...prev,
                                  [post.id]: { parentCommentId: undefined, authorName: undefined, text: prev[post.id]?.text || "" },
                                }));
                              }}
                              className={`transition-colors ${isLight ? "text-[#55526b] hover:text-[#1b1740]" : "text-stone-400 hover:text-white"}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={activeReplyInput.text}
                            onChange={(e) =>
                              setReplyInputMap((prev) => ({
                                ...prev,
                                [post.id]: {
                                  ...prev[post.id],
                                  text: e.target.value,
                                },
                              }))
                            }
                            placeholder={
                              activeReplyInput.parentCommentId
                                ? `Reply to ${activeReplyInput.authorName}...`
                                : "Share a thoughtful reflection or answer..."
                            }
                            className={`flex-1 px-3.5 py-2 rounded-xl border text-xs transition-all focus:outline-hidden ${
                              isLight
                                ? "bg-white border-[#cfcbe0] focus:border-[#d9a441] text-[#1d1b2e] placeholder-[#55526b]"
                                : "bg-stone-950 border-stone-800 focus:border-amber-400 text-stone-100"
                            }`}
                          />
                          <button
                            type="submit"
                            disabled={!activeReplyInput.text?.trim()}
                            className={`px-4 py-2 rounded-xl disabled:opacity-40 font-bold text-xs shadow transition-transform active:scale-95 flex items-center space-x-1.5 shrink-0 cursor-pointer ${
                              isLight
                                ? "bg-[#1b1740] hover:bg-[#2b2560] text-[#f4f2ff]"
                                : "bg-amber-500 hover:bg-amber-400 text-stone-950"
                            }`}
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{activeReplyInput.parentCommentId ? "Reply" : "Comment"}</span>
                          </button>
                        </div>
                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>
              </article>
            );
          })
        )}
      </div>

      {/* MODALS */}
      <SatsangGuidelinesModal
        isOpen={isGuidelinesOpen}
        onClose={() => setIsGuidelinesOpen(false)}
        onAccept={() => {
          communityService.acceptGuidelines();
          setIsGuidelinesOpen(false);
        }}
        isLight={isLight}
      />

      <CreatePostModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={handleCreateSuccess}
        isLight={isLight}
      />

      <PostDetailModal
        post={selectedPost}
        isOpen={Boolean(selectedPost)}
        onClose={() => setSelectedPost(null)}
        onOpenReport={(type, id) => setReportTarget({ type, id })}
        isLight={isLight}
      />

      {reportTarget && (
        <ReportModal
          isOpen={Boolean(reportTarget)}
          onClose={() => setReportTarget(null)}
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          isLight={isLight}
        />
      )}

      <CommunityNotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        onSelectPost={(postId) => {
          const p = communityService.getPostById(postId);
          if (p) setSelectedPost(p);
        }}
        isLight={isLight}
      />

      <ModeratorConsoleModal
        isOpen={isModConsoleOpen}
        onClose={() => setIsModConsoleOpen(false)}
        isLight={isLight}
      />

      {/* Floating Vermilion Paper-Cut '+' Compose FAB */}
      <button
        type="button"
        id="btn-satsang-compose-fab"
        onClick={() => {
          if (!communityService.hasAcceptedGuidelines()) {
            setIsGuidelinesOpen(true);
          } else {
            setIsCreateOpen(true);
          }
        }}
        aria-label="Share a new Satsang reflection"
        title="Share Reflection"
        className="fixed bottom-24 md:bottom-8 right-5 z-40 w-14 h-14 rounded-full bg-[#d9472b] text-white shadow-[0_5px_0_#a8341d,0_12px_20px_-4px_rgba(217,71,43,0.45)] hover:brightness-105 active:translate-y-1 transition-all flex items-center justify-center cursor-pointer"
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>
    </div>
  );
};
