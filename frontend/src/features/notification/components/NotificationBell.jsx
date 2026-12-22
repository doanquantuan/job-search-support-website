import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  CheckCheck,
  ChevronRight,
  Inbox,
  Loader2,
  Trash2,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useNotificationStore } from "@/store/useNotificationStore";
import {
  formatRelativeTime,
  getNotificationVisualMeta,
  resolveNotificationTargetUrl,
} from "@/features/notification/utils/notificationHelpers";

export const NotificationBell = ({ viewAllPath, variant = "light" }) => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const notifications = useNotificationStore((state) => state.notifications);
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const loading = useNotificationStore((state) => state.loading);
  const fetchRecentNotifications = useNotificationStore(
    (state) => state.fetchRecentNotifications
  );
  const markAsRead = useNotificationStore((state) => state.markAsRead);
  const markAllAsRead = useNotificationStore((state) => state.markAllAsRead);
  const deleteNotification = useNotificationStore(
    (state) => state.deleteNotification
  );

  const [open, setOpen] = useState(false);
  const [filterMode, setFilterMode] = useState("ALL"); // ALL | UNREAD
  const [markingAll, setMarkingAll] = useState(false);
  const containerRef = useRef(null);

  const targetViewAll =
    viewAllPath ||
    (user?.role === "RECRUITER" ? "/recruiter/notifications" : "/jobs/alerts");

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Tải danh sách thông báo mỗi khi mở dropdown hoặc đổi tab lọc
  useEffect(() => {
    if (!open) return;
    fetchRecentNotifications({
      limit: 8,
      isRead: filterMode === "UNREAD" ? false : undefined,
    });
  }, [open, filterMode, fetchRecentNotifications]);

  const handleToggle = () => {
    setOpen((prev) => !prev);
  };

  const handleItemClick = async (notification) => {
    setOpen(false);
    if (!notification.isRead) {
      markAsRead(notification.notificationId);
    }
    const url = resolveNotificationTargetUrl(notification, user?.role);
    navigate(url);
  };

  const handleMarkAll = async (e) => {
    e.stopPropagation();
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await markAllAsRead();
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDeleteItem = async (e, notificationId) => {
    e.stopPropagation();
    try {
      await deleteNotification(notificationId);
    } catch {
      // Lỗi đã được xử lý trong store
    }
  };

  const displayedList =
    filterMode === "UNREAD"
      ? notifications.filter((n) => !n.isRead)
      : notifications;

  const badgeLabel = unreadCount > 99 ? "99+" : unreadCount;

  return (
    <div className="relative shrink-0" ref={containerRef}>
      <button
        type="button"
        data-testid="notification-bell-button"
        onClick={handleToggle}
        className={`relative rounded-full flex items-center justify-center shrink-0 transition-colors outline-none cursor-pointer ${
          variant === "dark"
            ? open
              ? "w-9 h-9 bg-[#006D87] text-white ring-2 ring-white/25"
              : "w-9 h-9 bg-[#005F78] text-white hover:bg-[#006D87]"
            : open
            ? "w-10 h-10 bg-[#EFF6F8] text-[#005F78] ring-2 ring-[#005F78]/20"
            : "w-10 h-10 text-[#465860] hover:text-[#152329] hover:bg-[#EFF6F8]"
        }`}
        aria-label="Thông báo"
        aria-expanded={open}
        title="Thông báo"
      >
        <Bell className="w-[18px] h-[18px] stroke-[2] shrink-0" />
        {unreadCount > 0 && (
          <motion.span
            key={unreadCount}
            data-testid="notification-unread-badge"
            initial={{ scale: 0.6 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 450, damping: 20 }}
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 text-[11px] font-semibold text-[#152329] bg-[#D98218] rounded-full flex items-center justify-center ring-2 ring-[#003B4C] shadow-xs pointer-events-none z-10 leading-none"
          >
            {badgeLabel}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            className="absolute right-0 mt-2 w-[360px] sm:w-[400px] max-w-[calc(100vw-1.5rem)] bg-white text-[#152329] rounded-[4px] border border-[#D5E2E7] shadow-float z-50 overflow-hidden font-sans"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-[#D5E2E7] flex items-center justify-between gap-2 bg-[#EFF6F8]">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-[14px] text-[#152329]">Thông báo</h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-[4px] bg-[#005F78] text-white text-[11px] font-semibold">
                    {unreadCount} mới
                  </span>
                )}
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAll}
                  disabled={markingAll}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-[4px] text-[12px] font-semibold text-[#005F78] hover:bg-white/80 transition-colors cursor-pointer"
                >
                  {markingAll ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCheck className="w-3.5 h-3.5" />
                  )}
                  <span>Đọc tất cả</span>
                </button>
              )}
            </div>

            {/* Filter tabs */}
            <div className="px-4 py-2 border-b border-[#E5E9F0] flex items-center gap-1.5 bg-[#FAFBFD]">
              <button
                type="button"
                onClick={() => setFilterMode("ALL")}
                className={`px-3 py-1 rounded-[4px] text-[12px] font-semibold transition-colors cursor-pointer ${
                  filterMode === "ALL"
                    ? "bg-[#005F78] text-white"
                    : "text-[#465860] hover:bg-[#EFF6F8] hover:text-[#152329]"
                }`}
              >
                Tất cả
              </button>
              <button
                type="button"
                onClick={() => setFilterMode("UNREAD")}
                className={`px-3 py-1 rounded-[4px] text-[12px] font-semibold transition-colors cursor-pointer ${
                  filterMode === "UNREAD"
                    ? "bg-[#005F78] text-white"
                    : "text-[#465860] hover:bg-[#EFF6F8] hover:text-[#152329]"
                }`}
              >
                Chưa đọc {unreadCount > 0 ? `(${unreadCount})` : ""}
              </button>
            </div>

            {/* List */}
            <div className="max-h-[380px] overflow-y-auto divide-y divide-[#E5E9F0]">
              {loading && displayedList.length === 0 ? (
                <div className="py-10 flex flex-col items-center justify-center gap-2 text-[#4F616A]">
                  <Loader2 className="w-5 h-5 animate-spin text-[#005F78]" />
                  <span className="text-[13px]">Đang tải thông báo...</span>
                </div>
              ) : displayedList.length === 0 ? (
                <div className="py-10 px-6 flex flex-col items-center justify-center text-center gap-2">
                  <div className="w-11 h-11 rounded-[4px] bg-[#EFF6F8] flex items-center justify-center text-[#4F616A]">
                    <Inbox className="w-5 h-5" />
                  </div>
                  <p className="text-[14px] font-semibold text-[#152329]">
                    {filterMode === "UNREAD"
                      ? "Không có thông báo chưa đọc"
                      : "Chưa có thông báo nào"}
                  </p>
                  <p className="text-[12px] text-[#4F616A]">
                    Các cập nhật về hồ sơ ứng tuyển và xác thực công ty sẽ xuất hiện tại đây.
                  </p>
                </div>
              ) : (
                displayedList.map((notif) => {
                  const { Icon, iconWrapClass } = getNotificationVisualMeta(notif);
                  return (
                    <div
                      key={notif.notificationId}
                      onClick={() => handleItemClick(notif)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleItemClick(notif);
                        }
                      }}
                      className={`group px-4 py-3 flex items-start gap-3 cursor-pointer transition-colors ${
                        notif.isRead
                          ? "bg-white hover:bg-[#F7FAFB]"
                          : "bg-[#EFF6F8]/60 hover:bg-[#EFF6F8]"
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-[4px] flex items-center justify-center shrink-0 mt-0.5 ${iconWrapClass}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={`text-[13px] leading-snug line-clamp-1 ${
                              notif.isRead
                                ? "font-medium text-[#465860]"
                                : "font-semibold text-[#152329]"
                            }`}
                          >
                            {notif.title}
                          </p>
                          {!notif.isRead && (
                            <span
                              className="w-2 h-2 rounded-full bg-[#D98218] shrink-0 mt-1.5"
                              title="Chưa đọc"
                            />
                          )}
                        </div>
                        <p className="text-[12px] text-[#465860] line-clamp-2 mt-0.5 leading-relaxed">
                          {notif.content}
                        </p>
                        <div className="flex items-center justify-between mt-1.5">
                          <span className="text-[11px] text-[#4F616A] font-medium">
                            {formatRelativeTime(notif.createdAt)}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteItem(e, notif.notificationId)}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded-[4px] text-[#4F616A] hover:text-[#C83E2B] hover:bg-red-50 transition-opacity cursor-pointer"
                            title="Xóa thông báo"
                            aria-label="Xóa thông báo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="px-3 py-2.5 border-t border-[#E5E9F0] bg-[#FAFBFD]">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate(targetViewAll);
                }}
                className="w-full h-8 rounded-[4px] inline-flex items-center justify-center gap-1 text-[13px] font-semibold text-[#005F78] hover:bg-[#EFF6F8] transition-colors cursor-pointer"
              >
                <span>Xem tất cả thông báo</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationBell;
