import { Fragment } from "react";
import { useNotificationInbox } from "@/features/notification/hooks/useNotificationInbox";
import { motion, AnimatePresence } from "framer-motion";
import { AppHeader } from "@/components/common/AppHeader";
import { AppFooter } from "@/components/common/AppFooter";
import { ProfileSidebar } from "@/components/common/ProfileSidebar";
import { SectionCard } from "@/components/common/SectionCard";
import {
  formatRelativeTime,
  getNotificationVisualMeta,
} from "@/features/notification/utils/notificationHelpers";
import {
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

export const JobAlertsPage = () => {
  const {
    activeTab, page, setPage, items, pagination, loading, refreshing, markingAll, unreadCount, isSocketConnected,
    handleTabChange, handleRefresh, handleMarkAsRead, handleMarkAllAsRead, handleDelete, handleOpenNotification,
  } = useNotificationInbox({ path: "/jobs/alerts", cacheResults: true });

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
              bodyClassName="hidden"
              rightAction={
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="h-9 px-3 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] disabled:opacity-50 text-[13px] font-medium text-[#465860] inline-flex items-center transition-colors cursor-pointer"
                    title="Tải lại danh sách"
                  >
                    <span>{refreshing ? "Đang tải..." : "Làm mới"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleMarkAllAsRead}
                    disabled={unreadCount === 0 || markingAll}
                    className="h-9 px-3.5 rounded-[4px] bg-[#005F78] hover:bg-[#004457] disabled:opacity-45 text-white text-[13px] font-medium inline-flex items-center transition-colors cursor-pointer"
                  >
                    <span>Đọc tất cả</span>
                  </button>
                </div>
              }
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5E2E7] pb-2">
              <div className="flex items-center gap-2 flex-wrap">
                {FILTER_TABS.map((tab) => {
                  const isActive = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleTabChange(tab.key)}
                      className={`h-8 px-2.5 border-b-2 text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? "border-[#005F78] text-[#005F78]"
                          : "border-transparent text-[#465860] hover:text-[#005F78]"
                      }`}
                    >
                      {tab.label}
                      {tab.key === "UNREAD" && unreadCount > 0 && (
                        <span
                          className={`ml-1.5 text-[12px] tabular-nums ${
                            isActive
                              ? "text-[#005F78]"
                              : "text-[#9A5506]"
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
            </div>

            {/* Notification List Container */}
            <div className="bg-white rounded-[4px] border border-[#D5E2E7] overflow-hidden">
              {loading ? (
                <div className="p-5 space-y-3">
                  {[1, 2, 3, 4].map((idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-[4px] bg-slate-50 border border-[#E5E9F0] space-y-2"
                    >
                      <div className="h-3.5 bg-[#E5E9F0] rounded-[4px] w-1/3" />
                      <div className="h-3 bg-[#E5E9F0]/70 rounded-[4px] w-3/4" />
                      <div className="h-2.5 bg-[#E5E9F0]/50 rounded-[4px] w-1/5" />
                    </div>
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="py-16 px-6 flex flex-col items-center justify-center text-center">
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
                      const isUnread = !notif.isRead;

                      return (
                        <motion.div
                          key={notif.notificationId}
                          variants={listItemEnter}
                          layout
                          exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                          transition={{ duration: 0.18 }}
                          onClick={() => handleOpenNotification(notif)}
                          className="p-4 sm:p-5 flex items-start justify-between gap-4 transition-colors group cursor-pointer bg-white hover:bg-slate-50"
                        >
                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="inline-flex items-center rounded-[4px] font-medium text-[11px] px-2 py-0.5 bg-slate-100 text-[#465860]">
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
                              <div className="mt-2 text-[12px] font-semibold text-[#005F78] opacity-0 group-hover:opacity-100 transition-opacity">
                                Xem chi tiết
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
                                className="h-7 px-2.5 rounded-[4px] text-[12px] font-medium text-[#005F78] hover:bg-slate-100 cursor-pointer"
                                title="Đánh dấu đã đọc"
                                aria-label="Đánh dấu đã đọc"
                              >
                                Đã đọc
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={(e) => handleDelete(e, notif.notificationId)}
                              className="h-7 px-2.5 rounded-[4px] text-[12px] font-medium text-[#4F616A] hover:text-[#C83E2B] hover:bg-red-50 cursor-pointer"
                              title="Xóa thông báo"
                              aria-label="Xóa thông báo"
                            >
                              Xóa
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
                <div className="p-4 border-t border-[#E5E9F0] bg-white flex items-center justify-between gap-4">
                  <span className="text-[13px] text-[#4F616A] tabular-nums">
                    Trang {pagination.currentPage} / {pagination.totalPages} (Tổng{" "}
                    {pagination.totalCount} thông báo)
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={page <= 1 || loading}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="h-8 px-2.5 rounded-[4px] border border-[#D5E2E7] bg-white text-[12px] font-medium text-[#465860] hover:border-[#005F78] hover:text-[#005F78] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
                      title="Trang trước"
                    >
                      Trước
                    </button>

                    {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                      .filter((p) => {
                        const cur = pagination.currentPage;
                        return p === 1 || p === pagination.totalPages || Math.abs(p - cur) <= 1;
                      })
                      .map((p, idx, arr) => {
                        const prev = arr[idx - 1];
                        return (
                          <Fragment key={p}>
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
                          </Fragment>
                        );
                      })}

                    <button
                      type="button"
                      disabled={page >= pagination.totalPages || loading}
                      onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                      className="h-8 px-2.5 rounded-[4px] border border-[#D5E2E7] bg-white text-[12px] font-medium text-[#465860] hover:border-[#005F78] hover:text-[#005F78] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
                      title="Trang tiếp"
                    >
                      Sau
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
