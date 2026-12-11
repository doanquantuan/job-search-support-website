import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  RefreshCw,
  Inbox,
  ChevronLeft,
  ChevronRight,
  Wifi,
  WifiOff,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import { AppHeader } from "@/components/common/AppHeader";
import { AppFooter } from "@/components/common/AppFooter";
import { ProfileSidebar } from "@/components/common/ProfileSidebar";
import { SectionCard } from "@/components/common/SectionCard";
import { useAuthStore } from "@/store/useAuthStore";
import { useNotificationStore } from "@/store/useNotificationStore";
import { toast } from "@/store/useToastStore";
import notificationApi from "@/features/notification/services/notificationApi";
import {
  formatRelativeTime,
  getNotificationVisualMeta,
  resolveNotificationTargetUrl,
} from "@/features/notification/utils/notificationHelpers";
import {
  fadeInUp,
  staggerContainer,
  listItemEnter,
} from "@/lib/motionVariants";

const FILTER_TABS = [
  { key: "ALL", label: "Tất cả" },
  { key: "UNREAD", label: "Chưa đọc" },
  { key: "APPLICATION", label: "Hồ sơ ứng tuyển" },
  { key: "JOB", label: "Gợi ý việc làm" },
  { key: "SYSTEM", label: "Hệ thống" },
];

const PAGE_LIMIT = 10;

export const JobAlertsPage = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const storeNotifications = useNotificationStore((state) => state.notifications);
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const isSocketConnected = useNotificationStore(
    (state) => state.isSocketConnected
  );
  const lastRealtimeNotification = useNotificationStore(
    (state) => state.lastRealtimeNotification
  );
  const storeMarkAsRead = useNotificationStore((state) => state.markAsRead);
  const storeMarkAllAsRead = useNotificationStore(
    (state) => state.markAllAsRead
  );
  const storeDeleteNotification = useNotificationStore(
    (state) => state.deleteNotification
  );
  const fetchUnreadCount = useNotificationStore(
    (state) => state.fetchUnreadCount
  );

  const [activeTab, setActiveTab] = useState("ALL");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState(() => storeNotifications || []);
  const [pagination, setPagination] = useState({
    totalCount: storeNotifications?.length || 0,
    totalPages: 1,
    currentPage: 1,
    limit: PAGE_LIMIT,
  });
  const [loading, setLoading] = useState(
    !storeNotifications || storeNotifications.length === 0
  );
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(
    async ({ targetPage = page, tab = activeTab, silent = false } = {}) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);

      try {
        const params = { page: targetPage, limit: PAGE_LIMIT };
        if (tab === "UNREAD") {
          params.isRead = false;
        } else if (tab !== "ALL") {
          params.type = tab;
        }

        const result = await notificationApi.getNotifications(params);
        const fetchedItems = Array.isArray(result.items) ? result.items : [];
        setItems(fetchedItems);
        setPagination(
          result.pagination || {
            totalCount: fetchedItems.length,
            totalPages: 1,
            currentPage: targetPage,
            limit: PAGE_LIMIT,
          }
        );

        // Đồng bộ danh sách mới nhất về store chung nếu đang tải tab Tất cả ở trang 1
        if (tab === "ALL" && targetPage === 1 && fetchedItems.length > 0) {
          useNotificationStore.setState({ notifications: fetchedItems });
        }
      } catch (err) {
        console.warn("[JobAlertsPage] Lỗi tải thông báo:", err);
        const cached = useNotificationStore.getState().notifications;
        if (cached && cached.length > 0) {
          setItems(cached);
          setPagination({
            totalCount: cached.length,
            totalPages: 1,
            currentPage: 1,
            limit: PAGE_LIMIT,
          });
        } else {
          toast.error(
            "Không thể tải thông báo",
            err.response?.data?.message || "Vui lòng thử lại sau."
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, activeTab]
  );

  useEffect(() => {
    loadNotifications({ targetPage: page, tab: activeTab });
  }, [page, activeTab, loadNotifications]);

  // Tự động chèn thông báo realtime mới vào đầu danh sách khi đang ở trang 1
  useEffect(() => {
    if (!lastRealtimeNotification) return;
    const matchesTab =
      activeTab === "ALL" ||
      (activeTab === "UNREAD" && !lastRealtimeNotification.isRead) ||
      activeTab === lastRealtimeNotification.type;

    if (page === 1 && matchesTab) {
      setItems((prev) => {
        if (
          prev.some(
            (n) => n.notificationId === lastRealtimeNotification.notificationId
          )
        ) {
          return prev;
        }
        return [lastRealtimeNotification, ...prev].slice(0, PAGE_LIMIT);
      });
      setPagination((prev) => ({
        ...prev,
        totalCount: prev.totalCount + 1,
      }));
    }
  }, [lastRealtimeNotification, page, activeTab]);

  const handleTabChange = (tabKey) => {
    setActiveTab(tabKey);
    setPage(1);
  };

  const handleRefresh = async () => {
    await Promise.all([
      loadNotifications({ targetPage: page, tab: activeTab, silent: true }),
      fetchUnreadCount(),
    ]);
  };

  const handleMarkAsRead = async (e, notif) => {
    if (e) e.stopPropagation();
    if (notif.isRead) return;

    setItems((prev) => {
      if (activeTab === "UNREAD") {
        return prev.filter((item) => item.notificationId !== notif.notificationId);
      }
      return prev.map((item) =>
        item.notificationId === notif.notificationId
          ? { ...item, isRead: true }
          : item
      );
    });

    await storeMarkAsRead(notif.notificationId);
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await storeMarkAllAsRead();
      if (activeTab === "UNREAD") {
        setItems([]);
        setPagination((prev) => ({ ...prev, totalCount: 0, totalPages: 1 }));
      } else {
        setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
      }
      toast.success("Hoàn tất", "Đã đánh dấu tất cả thông báo là đã đọc.");
    } catch {
      toast.error("Có lỗi xảy ra", "Không thể đánh dấu tất cả thông báo.");
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (e, notificationId) => {
    e.stopPropagation();
    setItems((prev) =>
      prev.filter((item) => item.notificationId !== notificationId)
    );
    setPagination((prev) => ({
      ...prev,
      totalCount: Math.max(0, prev.totalCount - 1),
    }));

    try {
      await storeDeleteNotification(notificationId);
    } catch {
      toast.error("Không thể xóa thông báo", "Vui lòng thử lại sau.");
      loadNotifications({ targetPage: page, tab: activeTab, silent: true });
    }
  };

  const handleOpenNotification = async (notif) => {
    if (!notif.isRead) {
      await handleMarkAsRead(null, notif);
    }
    const targetUrl = resolveNotificationTargetUrl(notif, user?.role);
    if (targetUrl && targetUrl !== "/jobs/alerts") {
      navigate(targetUrl);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink antialiased">
      <AppHeader />

      {/* Page Container đồng bộ 1384px với Header */}
      <main className="flex-1 max-w-[1384px] w-full mx-auto px-4 sm:px-6 py-7">
        <div className="flex flex-col lg:flex-row items-start gap-6">
          {/* Left Sidebar Menu */}
          <div className="w-full lg:w-[280px] shrink-0 lg:sticky lg:top-20">
            <ProfileSidebar />
          </div>

          {/* Right Main Content Area */}
          <div className="flex-1 min-w-0 w-full space-y-6">
            {/* Header Banner */}
            <SectionCard
              title="Thông báo việc làm & hồ sơ"
              subtitle="Cập nhật tiến trình xét duyệt hồ sơ ứng tuyển, lời mời phỏng vấn và gợi ý công việc mới nhất."
              size="md"
              bodyClassName="p-4 flex flex-wrap items-center justify-between gap-3"
              rightAction={
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="h-9 px-3 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[13px] font-medium text-[#465860] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Tải lại danh sách"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
                    <span>Làm mới</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleMarkAllAsRead}
                    disabled={unreadCount === 0 || markingAll}
                    className="h-9 px-3.5 rounded-[4px] bg-[#005F78] hover:bg-[#004457] disabled:opacity-45 text-white text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <CheckCheck className="w-4 h-4" />
                    <span>Đọc tất cả</span>
                  </button>
                </div>
              }
            >
              <div className="flex items-center gap-2 flex-wrap">
                {FILTER_TABS.map((tab) => {
                  const isActive = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => handleTabChange(tab.key)}
                      className={`h-8 px-3 rounded-[4px] text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? "bg-[#005F78] text-white"
                          : "bg-[#F7FAFB] border border-[#D5E2E7] text-[#465860] hover:border-[#005F78] hover:text-[#005F78]"
                      }`}
                    >
                      {tab.label}
                      {tab.key === "UNREAD" && unreadCount > 0 && (
                        <span
                          className={`ml-1.5 px-1.5 py-0.5 rounded-[4px] text-[12px] font-semibold tabular-nums ${
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-[#FEF5E7] text-[#9A5506]"
                          }`}
                        >
                          {unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#4F616A]">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isSocketConnected ? "bg-[#1E7B44]" : "bg-slate-400"
                  }`}
                />
                <span>{isSocketConnected ? "Đang kết nối trực tuyến" : "Ngoại tuyến"}</span>
              </span>
            </SectionCard>

            {/* Notification List Container */}
            <div className="bg-white rounded-[4px] border border-[#D5E2E7] overflow-hidden">
              {loading ? (
                <div className="p-5 space-y-3">
                  {[1, 2, 3, 4].map((idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3.5 p-3 rounded-[4px] bg-[#F7FAFB] border border-[#E5E9F0]"
                    >
                      <div className="w-10 h-10 rounded-[4px] bg-[#EFF6F8] shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3.5 bg-[#EFF6F8] rounded-[4px] w-1/3" />
                        <div className="h-3 bg-[#F4F7F9] rounded-[4px] w-3/4" />
                        <div className="h-2.5 bg-[#F4F7F9] rounded-[4px] w-1/5" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="py-16 px-6 flex flex-col items-center justify-center text-center">
                  <div className="w-14 h-14 rounded-[4px] bg-[#EFF6F8] border border-[#D5E2E7] flex items-center justify-center text-[#005F78] mb-3">
                    <Inbox className="w-7 h-7" />
                  </div>
                  <h3 className="text-[16px] font-semibold text-[#152329]">
                    {activeTab === "UNREAD"
                      ? "Bạn đã đọc hết tất cả thông báo"
                      : "Chưa có thông báo nào trong mục này"}
                  </h3>
                  <p className="text-[13px] text-[#4F616A] max-w-sm mt-1">
                    {activeTab === "UNREAD"
                      ? "Khi có cập nhật tuyển dụng hoặc gợi ý việc làm mới, hệ thống sẽ gửi thông báo đến bạn ngay."
                      : "Mọi thông báo về đơn ứng tuyển và việc làm phù hợp sẽ xuất hiện ở đây."}
                  </p>
                </div>
              ) : (
                <motion.div
                  variants={staggerContainer}
                  initial="hidden"
                  animate="visible"
                  className="divide-y divide-[#E5E9F0]"
                >
                  <AnimatePresence initial={false}>
                    {items.map((notif) => {
                      const visual = getNotificationVisualMeta(notif);
                      const Icon = visual.Icon;
                      const isUnread = !notif.isRead;

                      return (
                        <motion.div
                          key={notif.notificationId}
                          variants={listItemEnter}
                          layout
                          exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                          transition={{ duration: 0.18 }}
                          onClick={() => handleOpenNotification(notif)}
                          className={`p-4 sm:p-5 flex items-start gap-3.5 sm:gap-4 transition-colors group cursor-pointer ${
                            isUnread
                              ? "bg-[#EFF6F8]/55 hover:bg-[#EFF6F8]"
                              : "bg-white hover:bg-[#F7FAFB]"
                          }`}
                        >
                          {/* Icon Category */}
                          <div
                            className={`w-10 h-10 rounded-[4px] flex items-center justify-center shrink-0 ${visual.iconWrapClass}`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`inline-flex items-center rounded-[4px] font-semibold text-[11px] px-2 py-0.5 border ${visual.badgeClass}`}
                              >
                                {visual.label}
                              </span>
                              <span className="text-[12px] text-[#4F616A]">
                                {formatRelativeTime(notif.createdAt)}
                              </span>
                              {isUnread && (
                                <span
                                  className="w-2 h-2 rounded-full bg-[#D98218] shrink-0"
                                  title="Chưa đọc"
                                />
                              )}
                            </div>

                            <h4
                              className={`text-[14px] mt-1.5 leading-snug ${
                                isUnread
                                  ? "font-semibold text-[#152329]"
                                  : "font-medium text-[#465860]"
                              }`}
                            >
                              {notif.title}
                            </h4>

                            <p className="text-[13px] text-[#465860] mt-1 line-clamp-2 leading-relaxed">
                              {notif.content || notif.message}
                            </p>

                            {notif.targetUrl && (
                              <div className="mt-2 flex items-center gap-1 text-[12px] font-semibold text-[#005F78] opacity-0 group-hover:opacity-100 transition-opacity">
                                <span>Xem chi tiết</span>
                                <ExternalLink className="w-3 h-3" />
                              </div>
                            )}
                          </div>

                          {/* Action Buttons */}
                          <div
                            className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isUnread && (
                              <button
                                type="button"
                                onClick={(e) => handleMarkAsRead(e, notif)}
                                className="p-1.5 rounded-[4px] text-[#4F616A] hover:text-[#005F78] hover:bg-[#EFF6F8] cursor-pointer"
                                title="Đánh dấu đã đọc"
                                aria-label="Đánh dấu đã đọc"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={(e) => handleDelete(e, notif.notificationId)}
                              className="p-1.5 rounded-[4px] text-[#4F616A] hover:text-[#C83E2B] hover:bg-red-50 cursor-pointer"
                              title="Xóa thông báo"
                              aria-label="Xóa thông báo"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </motion.div>
              )}

              {/* Pagination Controls */}
              {pagination.totalPages > 1 && (
                <div className="p-4 border-t border-[#E5E9F0] bg-[#FAFBFD] flex items-center justify-between gap-4">
                  <span className="text-[13px] text-[#4F616A] tabular-nums">
                    Trang {pagination.currentPage} / {pagination.totalPages} (Tổng{" "}
                    {pagination.totalCount} thông báo)
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={page <= 1 || loading}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="h-8 w-8 rounded-[4px] border border-[#D5E2E7] bg-white text-[#465860] hover:border-[#005F78] hover:text-[#005F78] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
                      title="Trang trước"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                      .filter((p) => {
                        const cur = pagination.currentPage;
                        return p === 1 || p === pagination.totalPages || Math.abs(p - cur) <= 1;
                      })
                      .map((p, idx, arr) => {
                        const prev = arr[idx - 1];
                        return (
                          <React.Fragment key={p}>
                            {prev && p - prev > 1 && (
                              <span className="px-1 text-[12px] text-[#4F616A]">...</span>
                            )}
                            <button
                              type="button"
                              onClick={() => setPage(p)}
                              className={`h-8 w-8 rounded-[4px] text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer transition-colors ${
                                page === p
                                  ? "bg-[#005F78] text-white"
                                  : "border border-[#D5E2E7] bg-white text-[#465860] hover:border-[#005F78] hover:text-[#005F78]"
                              }`}
                            >
                              {p}
                            </button>
                          </React.Fragment>
                        );
                      })}

                    <button
                      type="button"
                      disabled={page >= pagination.totalPages || loading}
                      onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                      className="h-8 w-8 rounded-[4px] border border-[#D5E2E7] bg-white text-[#465860] hover:border-[#005F78] hover:text-[#005F78] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
                      title="Trang tiếp"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
};

export default JobAlertsPage;
