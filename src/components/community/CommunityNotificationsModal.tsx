import React from "react";
import { Bell, CheckCheck, X, Sparkles, MessageCircle, Heart, ShieldAlert } from "lucide-react";
import { ModalPortal } from "../ModalPortal";
import { communityService, type CommunityNotification } from "../../services/community.service";

interface CommunityNotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPost?: (postId: string) => void;
  isLight?: boolean;
}

export const CommunityNotificationsModal: React.FC<CommunityNotificationsModalProps> = ({
  isOpen,
  onClose,
  onSelectPost,
  isLight = false,
}) => {
  if (!isOpen) return null;

  const notifications = communityService.getNotifications();
  const unreadCount = communityService.getUnreadNotificationCount();

  const handleMarkAllRead = () => {
    communityService.markNotificationsRead();
  };

  const getNotifIcon = (type: CommunityNotification["type"]) => {
    switch (type) {
      case "reaction":
        return Heart;
      case "comment":
      case "reply":
        return MessageCircle;
      case "badge":
        return Sparkles;
      case "moderator_notice":
        return ShieldAlert;
      default:
        return Bell;
    }
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notif-modal-title"
      >
        <div className="pc-unfold-arch w-full max-w-md max-h-[85vh] flex flex-col rounded-[28px] border-2 border-[var(--pc-edge)] bg-[var(--pc-card)] text-[var(--pc-ink)] shadow-[0_8px_0_var(--pc-edge),0_24px_48px_rgba(0,0,0,0.3)] overflow-hidden transition-all">
          {/* Header */}
          <div className="flex items-center justify-between p-4 sm:p-5 bg-[var(--pc-paper)] border-b-2 border-dashed border-[var(--pc-edge)]">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-10 rounded-t-[18px] rounded-b-xl bg-[var(--pc-indigo)] text-[#f2a33a] shadow-[0_3px_0_rgba(30,26,54,0.3)] flex items-center justify-center">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h2 id="notif-modal-title" className="pc-display text-base font-bold text-[var(--pc-ink)]">
                  Satsang Notifications
                </h2>
                <span className="text-[11px] text-[var(--pc-ink-soft)] font-mono">
                  {unreadCount > 0 ? `${unreadCount} unread update${unreadCount > 1 ? "s" : ""}` : "All updates read"}
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="pc-chip text-xs flex items-center space-x-1 py-1 px-2.5"
                  title="Mark all as read"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark read</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[var(--pc-card)] border border-[var(--pc-edge)] text-[var(--pc-ink)] hover:border-[#f2a33a] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {notifications.length === 0 ? (
              <div className="py-12 text-center text-xs text-[var(--pc-ink-soft)] pc-display">
                No notifications yet. When members react or reply to your reflections, they will appear here! 🙏
              </div>
            ) : (
              notifications.map((n) => {
                const Icon = getNotifIcon(n.type);
                return (
                  <div
                    key={n.id}
                    onClick={() => {
                      if (n.targetPostId && onSelectPost) {
                        onSelectPost(n.targetPostId);
                        onClose();
                      }
                    }}
                    className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                      !n.read
                        ? "bg-[#f2a33a]/15 border-[#f2a33a]"
                        : "bg-[var(--pc-paper)] border-[var(--pc-edge)] hover:border-[#f2a33a]"
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-stone-100 truncate">{n.title}</span>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0 ml-1.5" />}
                        </div>
                        <p className="text-xs text-stone-300 mt-0.5 leading-relaxed">{n.message}</p>
                        <span className="text-[10px] text-stone-500 font-mono mt-1 block">
                          {new Date(n.createdAt).toLocaleDateString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
